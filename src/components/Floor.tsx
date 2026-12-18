import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  ApplicationStepId,
  CLEANING_CHECK_THROTTLE_SEC,
  CLEANING_COMPLETION_THRESHOLD_PERCENT,
  CORNER_EDGE_THRESHOLD_UV,
  DEFAULT_VACUUM_NOZZLE_RADIUS_PX,
  DIRT_MASK_RESOLUTION,
  EXPANDED_CORNER_VACUUM_NOZZLE_RADIUS_PX,
  computeCornerAdaptedCleaning,
  eraseDirtAtUV,
  evaluateCleaningCompletion,
  getSharedDirtMaskCanvasTexture,
  lerpVacuumNozzlePosition,
  sampleCanvasCleanedPercentage,
} from '../scene/floorCleaning.ts';
import type { GameplayViewMode } from '../types.ts';

export interface FloorProps {
  /** Estado atual da máquina de estados da obra ('CLEANING' | 'MIXING' | 'APPLICATION' | 'COMPLETED') */
  currentStep: ApplicationStepId;
  /** Modo de câmera atual ('dialogue' 3ªP ou 'first_person_application' 1ªP) — o chão usa a mesma CanvasTexture em ambos */
  cameraMode?: GameplayViewMode;
  /** Dispara automaticamente quando a área aspirada ultrapassar 95% (> 95%) para avançar para 'MIXING' */
  onStepComplete: () => void;
  /** Callback opcional para atualizar a barra de progresso de limpeza na UI */
  onCleaningProgress?: (percentage: number) => void;
  /** Textura do piso limpo (base subjacente revelada conforme a poeira é aspirada) */
  cleanFloorTexture?: THREE.Texture | null;
  /** Raio do bocal de sucção em pixels no Canvas 512x512 (padrão: 20px) */
  nozzleRadiusPx?: number;
  /** Dimensões do plano do piso em metros */
  width?: number;
  depth?: number;
}

/**
 * Controlador unificado do Chão (Floor) e Raycasting a 60fps para a ETAPA 1 (CLEANING).
 * Utiliza rigorosamente a MESMA `CanvasTexture` (`getSharedDirtMaskCanvasTexture`) tanto no
 * Modo Diálogo (3ªP) quanto no Modo Aplicação (1ªP), mantendo o estado real da limpeza em tempo real.
 */
export function useFloorCleaningController({
  currentStep,
  cameraMode = 'dialogue',
  onStepComplete,
  onCleaningProgress,
  nozzleRadiusPx = DEFAULT_VACUUM_NOZZLE_RADIUS_PX,
}: {
  currentStep: ApplicationStepId;
  cameraMode?: GameplayViewMode;
  onStepComplete: () => void;
  onCleaningProgress?: (percentage: number) => void;
  nozzleRadiusPx?: number;
}) {
  const dirtMeshRef = useRef<THREE.Mesh | null>(null);
  const isPointerDownRef = useRef<boolean>(false);
  const prevCanvasPtRef = useRef<{ x: number; y: number } | null>(null);
  const throttleTimerRef = useRef<number>(0);
  const hasCompletedRef = useRef<boolean>(false);

  // 1. MÁSCARA DE SUJEIRA COMPARTILHADA (Mesma CanvasTexture 512x512 em 1ªP e 3ªP, nunca descartada ao trocar de câmera)
  const dirtMask = useMemo(
    () => getSharedDirtMaskCanvasTexture(DIRT_MASK_RESOLUTION, '#4a4e54'),
    []
  );

  useEffect(() => {
    if (currentStep === 'CLEANING') {
      hasCompletedRef.current = false;
      throttleTimerRef.current = 0;
    }
  }, [currentStep]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent | MouseEvent) => {
      if ('button' in e && e.button !== 0) return;
      isPointerDownRef.current = true;
    };
    const handlePointerUp = () => {
      isPointerDownRef.current = false;
      prevCanvasPtRef.current = null;
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('blur', handlePointerUp);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('blur', handlePointerUp);
      // Nota: NUNCA chamamos dirtMask.texture.dispose() ao alternar entre 1ªP e 3ªP para preservar a poeira!
    };
  }, []);

  /**
   * 2. RAIO DE AÇÃO E RAYCASTING (60fps no loop useFrame / requestAnimationFrame):
   * Quando o usuário segura o clique do mouse no Modo Aplicação (1ªP) e `currentStep === 'CLEANING'`,
   * obtém `raycastIntersection.uv`, converte UV (0..1) para pixels (0..512),
   * apaga a poeira com `destination-out` na `CanvasTexture` compartilhada e calcula a % limpa com throttle de 0.5s.
   */
  const processCleaningFrame = (
    raycaster: THREE.Raycaster,
    pointerNdc: THREE.Vector2,
    camera: THREE.Camera,
    deltaSec: number,
    targetMesh?: THREE.Mesh | null
  ): number | null => {
    if (
      currentStep !== 'CLEANING' ||
      cameraMode !== 'first_person_application' ||
      hasCompletedRef.current
    ) {
      prevCanvasPtRef.current = null;
      return null;
    }

    const meshToTest = targetMesh ?? dirtMeshRef.current;
    if (!meshToTest || !dirtMask.ctx) return null;

    if (!isPointerDownRef.current) {
      prevCanvasPtRef.current = null;
      return null;
    }

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(meshToTest, false);

    if (hits.length > 0 && hits[0].uv) {
      const raycastIntersection = hits[0];
      // 1. CORREÇÃO DE ALCANCE ULTRA NAS QUINAS (PAREDE ADJACENTE):
      // Quando currentStep === 'CLEANING' e o clique estiver ativo,
      // se a interseção UV atingir as margens perimétricas (UV < 0.12 ou UV > 0.88),
      // aplica uma força de atração vetorial que empurra as coordenadas de limpeza (U, V)
      // diretamente para o limite extremo correspondente (0.0 ou 1.0).
      const adapted = computeCornerAdaptedCleaning(
        raycastIntersection.uv!,
        nozzleRadiusPx,
        CORNER_EDGE_THRESHOLD_UV,
        EXPANDED_CORNER_VACUUM_NOZZLE_RADIUS_PX
      );

      const drawnPt = eraseDirtAtUV(
        dirtMask.ctx,
        dirtMask.texture,
        adapted.uv,
        adapted.radius,
        prevCanvasPtRef.current,
        false // já adaptado
      );
      prevCanvasPtRef.current = drawnPt;

      // 3. CÁLCULO OTIMIZADO DE ÁREA LIMPA (Throttle a cada 0.5s + Grid Sample)
      throttleTimerRef.current += deltaSec;
      if (throttleTimerRef.current >= CLEANING_CHECK_THROTTLE_SEC) {
        throttleTimerRef.current = 0;
        const cleanedPct = sampleCanvasCleanedPercentage(dirtMask.ctx, 32);
        onCleaningProgress?.(cleanedPct);

        const evaluation = evaluateCleaningCompletion(
          cleanedPct,
          currentStep,
          CLEANING_COMPLETION_THRESHOLD_PERCENT
        );
        if (evaluation.isComplete) {
          hasCompletedRef.current = true;
          onStepComplete();
        }
        return cleanedPct;
      }
    } else {
      prevCanvasPtRef.current = null;
    }

    return null;
  };

  return {
    dirtMeshRef,
    dirtMaskCanvas: dirtMask.canvas,
    dirtMaskCtx: dirtMask.ctx,
    dirtMaskTexture: dirtMask.texture,
    isPointerDownRef,
    processCleaningFrame,
  };
}

/**
 * 4. AMBIENTE DOS BRAÇOS (1ªP):
 * Quando `currentStep === 'CLEANING'`, renderiza o bocal do aspirador fazendo `lerp` suave
 * atrás do mouse (com efeito visual de sucção quando o botão do mouse está pressionado).
 * Nas etapas de aplicação de resina, exibe as mãos segurando o rodo dentado.
 */
export interface FirstPersonArmsOverlayProps {
  currentStep: ApplicationStepId;
  screenX: number;
  screenY: number;
  scale: number;
  isVacuumingActive?: boolean;
  cleanedPercentage?: number;
  equippedTool?: string;
  onExitFirstPerson?: () => void;
}

export const FirstPersonArmsOverlay: React.FC<FirstPersonArmsOverlayProps> = ({
  currentStep,
  screenX,
  screenY,
  scale,
  isVacuumingActive = false,
  cleanedPercentage = 0,
  equippedTool = 'aspirador',
  onExitFirstPerson,
}) => {
  const smoothPosRef = useRef({ x: screenX, y: screenY });
  smoothPosRef.current = lerpVacuumNozzlePosition(
    smoothPosRef.current,
    { x: screenX, y: screenY },
    0.22
  );

  const isCleaning = currentStep === 'CLEANING' || equippedTool === 'aspirador';

  return (
    <div
      data-testid="first-person-mode-overlay"
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
    >
      {/* Botão de Saída para Terceira Pessoa [Q ou ESC] */}
      {onExitFirstPerson && (
        <button
          data-testid="exit-first-person-btn"
          onClick={onExitFirstPerson}
          className="fixed top-4 right-4 pointer-events-auto z-50 px-4 py-2.5 bg-slate-900/95 hover:bg-slate-800 text-amber-400 hover:text-amber-300 font-black text-xs uppercase tracking-wider rounded-2xl border-2 border-amber-500/60 shadow-2xl flex items-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          title="Guardar Ferramenta e Voltar para 3ª Pessoa (Q ou ESC)"
        >
          <span className="text-sm">🔙</span>
          <span>[Q ou ESC] Guardar Ferramenta / Voltar 3ªP</span>
        </button>
      )}

      {/* Indicador de Progresso da Etapa 1 (CLEANING) no topo */}
      {isCleaning && (
        <div
          data-testid="cleaning-progress-hud"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 border-2 border-sky-400/70 rounded-2xl px-5 py-2.5 shadow-2xl flex items-center gap-4"
        >
          <div className="flex items-center gap-2">
            <span className="text-base">🧹</span>
            <span className="text-xs font-black uppercase tracking-wider text-sky-300">
              Etapa 1: Aspiração do Piso (Segure o Clique)
            </span>
          </div>
          <div className="w-44 h-3 bg-slate-800 rounded-full overflow-hidden border border-white/10 p-0.5">
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-400 rounded-full transition-all duration-200"
              style={{ width: `${Math.min(100, Math.round(cleanedPercentage))}%` }}
            />
          </div>
          <span
            data-testid="cleaning-progress-value"
            className="text-xs font-black tabular-nums text-emerald-300 px-2 py-0.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30"
          >
            {Math.min(100, Math.round(cleanedPercentage))}% / 95%
          </span>
        </div>
      )}

      {/* View-model da Ferramenta em 1ª Pessoa */}
      {isCleaning ? (
        <div
          data-testid="first-person-vacuum-overlay"
          style={{
            transform: `translate3d(calc(${smoothPosRef.current.x}px - 50%), calc(${smoothPosRef.current.y}px - 18%), 0) scale(${scale})`,
            transformOrigin: '50% 18%',
          }}
          className="fixed top-0 left-0 flex flex-col items-center select-none pointer-events-none"
        >
          {/* Efeito sutil de sucção visual quando o mouse estiver pressionado */}
          {isVacuumingActive && (
            <div className="w-32 h-10 rounded-full bg-cyan-400/20 blur-md -mb-6 animate-pulse" />
          )}

          {/* Bocal Industrial + Tubo Metálico + Mangueira Corrugada em 1ªP */}
          <svg
            width="260"
            height="360"
            viewBox="0 0 240 340"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`drop-shadow-[0_20px_32px_rgba(0,0,0,0.85)] transition-transform duration-75 ${
              isVacuumingActive ? 'scale-[1.02] translate-y-1' : ''
            }`}
          >
            {/* Bocal Largo de Sucção no Chão (Nozzle Head) */}
            <path
              d="M28 42 C28 28, 212 28, 212 42 L226 70 C226 80, 14 80, 14 70 Z"
              fill="#1e293b"
              stroke="#475569"
              strokeWidth="3"
            />
            <rect x="24" y="64" width="192" height="12" rx="6" fill="#0f172a" />
            <rect x="46" y="46" width="148" height="8" rx="4" fill="#334155" stroke="#475569" strokeWidth="1" />
            {/* Junta Giratória do Bocal */}
            <ellipse cx="120" cy="84" rx="26" ry="14" fill="#334155" stroke="#64748b" strokeWidth="2" />
            {/* Tubo Metálico Telescópico Inclinado */}
            <path d="M104 84 L136 84 L154 340 L86 340 Z" fill="url(#tubeGrad)" />
            {/* Mangueira Corrugada Preta Acima da Empunhadura */}
            <path
              d="M92 175 C92 170, 148 170, 148 175 L156 340 L84 340 Z"
              fill="#0f172a"
              stroke="#334155"
              strokeWidth="2"
            />
            <defs>
              <linearGradient id="tubeGrad" x1="86" y1="84" x2="154" y2="84" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="50%" stopColor="#cbd5e1" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      ) : equippedTool === 'rodo_dentado' ? (
        <div
          data-testid="first-person-notched-squeegee-overlay"
          style={{
            transform: `translate3d(calc(${screenX}px - 50%), calc(${screenY}px - 82%), 0) scale(${scale})`,
            transformOrigin: '50% 82%',
          }}
          className="fixed top-0 left-0 flex flex-col items-center select-none pointer-events-none drop-shadow-2xl"
        >
          <svg width="420" height="340" viewBox="0 0 420 340" fill="none">
            {/* Lâmina de Aço Inox Serrilhada com dentes triangulares */}
            <rect x="30" y="240" width="360" height="28" rx="3" fill="#cbd5e1" stroke="#334155" strokeWidth="2.5" />
            <rect x="35" y="244" width="350" height="6" rx="2" fill="#f1f5f9" />
            {/* Dentes triangulares no bordo inferior */}
            <path
              d="M35 268 L42 278 L49 268 L56 278 L63 268 L70 278 L77 268 L84 278 L91 268 L98 278 L105 268 L112 278 L119 268 L126 278 L133 268 L140 278 L147 268 L154 278 L161 268 L168 278 L175 268 L182 278 L189 268 L196 278 L203 268 L210 278 L217 268 L224 278 L231 268 L238 278 L245 268 L252 278 L259 268 L266 278 L273 268 L280 278 L287 268 L294 278 L301 268 L308 278 L315 268 L322 278 L329 268 L336 278 L343 268 L350 278 L357 268 L364 278 L371 268 L378 278 L385 268"
              fill="#94a3b8"
              stroke="#1e293b"
              strokeWidth="1.5"
            />
            {/* Base larga de alumínio */}
            <rect x="40" y="210" width="340" height="30" rx="4" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
            {/* Suporte central com borboletas de aperto */}
            <rect x="180" y="180" width="60" height="30" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
            <circle cx="192" cy="195" r="7" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
            <circle cx="228" cy="195" r="7" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
            {/* Cabo telescópico de alumínio em perspectiva */}
            <path d="M195 180 L225 180 L235 20 L185 20 Z" fill="url(#squeegeeTube)" stroke="#334155" strokeWidth="2" />
            <defs>
              <linearGradient id="squeegeeTube" x1="185" y1="20" x2="235" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#64748b" />
                <stop offset="50%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      ) : equippedTool === 'rodo_nivelador' ? (
        <div
          data-testid="first-person-leveler-squeegee-overlay"
          style={{
            transform: `translate3d(calc(${screenX}px - 50%), calc(${screenY}px - 82%), 0) scale(${scale})`,
            transformOrigin: '50% 82%',
          }}
          className="fixed top-0 left-0 flex flex-col items-center select-none pointer-events-none drop-shadow-2xl"
        >
          <svg width="440" height="340" viewBox="0 0 440 340" fill="none">
            {/* Lâmina espessa de borracha EPDM preta/azulada */}
            <rect x="20" y="242" width="400" height="32" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="2.5" />
            <rect x="25" y="246" width="390" height="8" rx="2" fill="#1e293b" />
            {/* Base retangular de alumínio */}
            <rect x="30" y="210" width="380" height="32" rx="5" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
            {/* Grampos metálicos de fixação */}
            {[-120, -40, 40, 120].map((off, i) => (
              <rect key={i} x={220 + off - 12} y="206" width="24" height="40" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
            ))}
            {/* Encaixe central do cabo */}
            <path d="M190 210 L250 210 L238 170 L202 170 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
            {/* Cabo alongado de alumínio */}
            <path d="M205 170 L235 170 L245 20 L195 20 Z" fill="url(#levelerTube)" stroke="#334155" strokeWidth="2" />
            <defs>
              <linearGradient id="levelerTube" x1="195" y1="20" x2="245" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="50%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      ) : equippedTool === 'rolo_quebra_bolhas' ? (
        <div
          data-testid="first-person-spiked-roller-overlay"
          style={{
            transform: `translate3d(calc(${screenX}px - 50%), calc(${screenY}px - 80%), 0) scale(${scale})`,
            transformOrigin: '50% 80%',
          }}
          className="fixed top-0 left-0 flex flex-col items-center select-none pointer-events-none drop-shadow-2xl"
        >
          <svg width="380" height="340" viewBox="0 0 380 340" fill="none">
            {/* Cilindro central branco cravejado com espinhos */}
            <rect x="50" y="210" width="280" height="65" rx="32" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
            {/* Fileiras verticais de espinhos triangulares afiados */}
            {[-110, -85, -60, -35, -10, 15, 40, 65, 90, 115].map((off, rIdx) => (
              <g key={rIdx} transform={`translate(${190 + off}, 210)`}>
                <polygon points="0,0 -4,-14 4,-14" fill="#0f172a" />
                <polygon points="0,65 -4,79 4,79" fill="#0f172a" />
                <rect x="-2" y="5" width="4" height="55" fill="#e2e8f0" />
              </g>
            ))}
            {/* Garfo/Suporte metálico cromado em "U" */}
            <path d="M40 242 L30 242 L30 190 L170 190 L170 150 M340 242 L350 242 L350 190 L210 190 L210 150" stroke="#e2e8f0" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Cabo longo de madeira */}
            <path d="M175 150 L205 150 L215 20 L165 20 Z" fill="url(#rollerWoodHandle)" stroke="#78350f" strokeWidth="2.5" />
            <defs>
              <linearGradient id="rollerWoodHandle" x1="165" y1="20" x2="215" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#92400e" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      ) : equippedTool === 'soprador_termico' ? (
        <div
          data-testid="first-person-heatgun-overlay"
          style={{
            transform: `translate3d(calc(${smoothPosRef.current.x}px - 50%), calc(${smoothPosRef.current.y}px - 60%), 0) scale(${scale * 0.95})`,
            transformOrigin: '50% 60%',
          }}
          className="fixed top-0 left-0 flex flex-col items-center select-none pointer-events-none"
        >
          {/* Brilho térmico do ar quente */}
          <div className="w-24 h-24 rounded-full bg-orange-500/25 blur-lg -mb-8 animate-pulse" />
          <svg width="220" height="240" viewBox="0 0 220 240" fill="none">
            <path d="M40 80 L140 80 L180 65 L180 120 L140 120 L115 130 L95 230 L55 230 L70 130 L40 130 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="4" />
            <rect x="180" y="80" width="28" height="24" rx="3" fill="#475569" stroke="#0f172a" strokeWidth="2" />
            <circle cx="110" cy="100" r="14" fill="#0f172a" />
            <path d="M190 75 Q210 92 190 108" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>
      ) : equippedTool === 'desempenadeira_manual' ? (
        <div
          data-testid="first-person-trowel-overlay"
          style={{
            transform: `translate3d(calc(${screenX}px - 50%), calc(${screenY}px - 70%), 0) scale(${scale * 0.9})`,
            transformOrigin: '50% 70%',
          }}
          className="fixed top-0 left-0 flex flex-col items-center select-none pointer-events-none"
        >
          <svg width="340" height="260" viewBox="0 0 340 260" fill="none" className="drop-shadow-2xl">
            {/* Lâmina retangular de inox */}
            <rect x="30" y="140" width="280" height="50" rx="6" fill="#e2e8f0" stroke="#475569" strokeWidth="3" />
            <rect x="35" y="145" width="270" height="8" rx="2" fill="#f8fafc" />
            {/* Haste metálica do cabo */}
            <path d="M80 140 L100 85 L240 85 L260 140" stroke="#334155" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Cabo ergonômico em madeira/borracha */}
            <rect x="110" y="70" width="120" height="30" rx="8" fill="#f59e0b" stroke="#78350f" strokeWidth="3" />
            <rect x="125" y="76" width="90" height="6" rx="3" fill="#fbbf24" />
          </svg>
        </div>
      ) : (
        <div
          data-testid="first-person-hands-overlay"
          className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
        >
          <img
            src="/assets/aistudio/rodo_dentado_a91afa2d.png"
            alt="Mãos segurando o rodo dentado"
            className="fixed top-0 left-0 w-[64vw] min-w-[500px] max-w-[850px] h-auto select-none pointer-events-none drop-shadow-2xl"
            style={{
              transformOrigin: '50% 83%',
              transform: `translate3d(calc(${screenX}px - 50%), calc(${screenY}px - 83%), 0) scale(${scale})`,
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 75%, rgba(0,0,0,0) 98%)',
              maskImage:
                'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 75%, rgba(0,0,0,0) 98%)',
            }}
          />
        </div>
      )}
    </div>
  );
};

/**
 * Componente do Chão (Floor) para renderização e sincronização da máscara de sujeira dinâmica.
 */
export const Floor: React.FC<FloorProps> = (props) => {
  const controller = useFloorCleaningController(props);

  return (
    <div
      data-testid="floor-cleaning-container"
      data-step={props.currentStep}
      data-camera-mode={props.cameraMode}
      className="contents pointer-events-none"
    >
      <canvas
        ref={(el) => {
          if (el && controller.dirtMaskCanvas && el !== controller.dirtMaskCanvas) {
            // sincronização de referência
          }
        }}
        className="hidden"
        width={DIRT_MASK_RESOLUTION}
        height={DIRT_MASK_RESOLUTION}
        aria-hidden="true"
      />
    </div>
  );
};

export default Floor;

