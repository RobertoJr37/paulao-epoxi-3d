import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, Smartphone } from 'lucide-react';
import type { SceneEngine } from '../scene/engine.ts';
import type { TouchControlsPreset } from './ControlsSettingsModal.tsx';
import { ToolThumbnail } from './ToolThumbnail.tsx';

// #region Hotbar Constants & Helpers
const HOTBAR_SLOT_INDICES = [0, 1, 2, 3, 4] as const;

const TOOL_FRIENDLY_NAMES: Record<string, string> = {
  manual_tape: 'Trena Manual',
  laser_meter: 'Trena Laser',
  spirit_level: 'Régua de Nível',
  desempenadeira: 'Desempenadeira',
  desempenadeira_manual: 'Desemp. Manual',
  rodo_dentado: 'Rodo Dentado',
  rodo_nivelador: 'Rodo Nivelador',
  rolo_quebra_bolhas: 'Rolo Quebra-Bolhas',
  soprador_termico: 'Soprador Térmico',
  orbital_sander: 'Lixadeira Orbital',
  rubber_mallet: 'Martelo Borracha',
  degreaser_bottle: 'Desengraxante',
  primer_gallon: 'Galão Primer',
  espatula_acabamento: 'Espátula Acabamento',
};

function getToolFriendlyName(id: string): string {
  return TOOL_FRIENDLY_NAMES[id] || id;
}
// #endregion

export interface QuickHotbarHudProps {
  isHotbarVisible: boolean;
  isEtapa5: boolean;
  beltSlots: (string | null)[];
  unlockedSlotsCount: number;
  equippedTool: string;
  currentTool: string;
  isSpikedShoesEquipped: boolean;
  onSelectBeltSlot: (slotIndex: number) => void;
  onToggleSpikedShoes: () => void;
  isTouchHudVisible: boolean;
  touchPreset: TouchControlsPreset;
  engineRef: React.RefObject<SceneEngine | null>;
  isTouchSprintActiveRef: React.MutableRefObject<boolean>;
  onTogglePhone: () => void;
  showToast: (msg: string) => void;
}

// #region QuickHotbarHud Component (Hybrid Hotbar + Spiked Shoes Pill + Touch HUD)
export const QuickHotbarHud: React.FC<QuickHotbarHudProps> = React.memo(
  ({
    isHotbarVisible,
    isEtapa5,
    beltSlots,
    unlockedSlotsCount,
    equippedTool,
    currentTool,
    isSpikedShoesEquipped,
    onSelectBeltSlot,
    onToggleSpikedShoes,
    isTouchHudVisible,
    touchPreset,
    engineRef,
    isTouchSprintActiveRef,
    onTogglePhone,
    showToast,
  }) => {
    const [isTouchSprintActive, setIsTouchSprintActive] = useState<boolean>(false);
    const [touchKnobOffset, setTouchKnobOffset] = useState<{ x: number; y: number }>({
      x: 0,
      y: 0,
    });

    const touchJoystickRef = useRef<{
      activePointerId: number | null;
      centerX: number;
      centerY: number;
      normX: number;
      normZ: number;
    }>({
      activePointerId: null,
      centerX: 0,
      centerY: 0,
      normX: 0,
      normZ: 0,
    });

    const touchStowTimerRef = useRef<number | null>(null);

    useEffect(() => {
      isTouchSprintActiveRef.current = isTouchSprintActive;
    }, [isTouchSprintActive, isTouchSprintActiveRef]);

    useEffect(() => {
      return () => {
        if (touchStowTimerRef.current !== null) {
          window.clearTimeout(touchStowTimerRef.current);
          touchStowTimerRef.current = null;
        }
      };
    }, []);

    const isLarge = touchPreset === 'botoes_grandes';
    const isLeftHanded = touchPreset === 'canhoto_invertido';
    const joyRadius = isLarge ? 65 : 48;

    // #region Touch Virtual Controls Callbacks
    const handlePointerDownJoy = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        touchJoystickRef.current.activePointerId = e.pointerId;
        touchJoystickRef.current.centerX = cx;
        touchJoystickRef.current.centerY = cy;
        e.currentTarget.setPointerCapture(e.pointerId);

        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const clampedDist = Math.min(dist, joyRadius);
        const angle = Math.atan2(dy, dx);
        const kx = Math.cos(angle) * clampedDist;
        const ky = Math.sin(angle) * clampedDist;
        setTouchKnobOffset({ x: kx, y: ky });

        const nx = kx / joyRadius;
        const nz = ky / joyRadius;
        touchJoystickRef.current.normX = nx;
        touchJoystickRef.current.normZ = nz;

        engineRef.current?.setKeyboardDirection(nx, nz, isTouchSprintActiveRef.current);
        engineRef.current
          ?.getUnifiedInputManager()
          ?.setTouchMove(nx, nz, isTouchSprintActiveRef.current);
      },
      [engineRef, isTouchSprintActiveRef, joyRadius]
    );

    const handlePointerMoveJoy = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (touchJoystickRef.current.activePointerId !== e.pointerId) return;
        e.preventDefault();
        const cx = touchJoystickRef.current.centerX;
        const cy = touchJoystickRef.current.centerY;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const clampedDist = Math.min(dist, joyRadius);
        const angle = Math.atan2(dy, dx);
        const kx = Math.cos(angle) * clampedDist;
        const ky = Math.sin(angle) * clampedDist;
        setTouchKnobOffset({ x: kx, y: ky });

        const nx = kx / joyRadius;
        const nz = ky / joyRadius;
        touchJoystickRef.current.normX = nx;
        touchJoystickRef.current.normZ = nz;

        engineRef.current?.setKeyboardDirection(nx, nz, isTouchSprintActiveRef.current);
        engineRef.current
          ?.getUnifiedInputManager()
          ?.setTouchMove(nx, nz, isTouchSprintActiveRef.current);
      },
      [engineRef, isTouchSprintActiveRef, joyRadius]
    );

    const handlePointerUpJoy = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (touchJoystickRef.current.activePointerId !== e.pointerId) return;
        e.preventDefault();
        touchJoystickRef.current.activePointerId = null;
        touchJoystickRef.current.normX = 0;
        touchJoystickRef.current.normZ = 0;
        setTouchKnobOffset({ x: 0, y: 0 });

        engineRef.current?.setKeyboardDirection(0, 0, false);
        engineRef.current?.getUnifiedInputManager()?.setTouchMove(0, 0, false);
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // no-op
        }
      },
      [engineRef]
    );

    const handleTouchUseStart = useCallback(() => {
      engineRef.current?.getUnifiedInputManager()?.setTouchUse(true, 1);
      if (equippedTool === 'aspirador' || currentTool === 'aspirador') {
        engineRef.current?.setFirstPersonVacuumHold(true);
      } else if (equippedTool === 'laser_meter' || equippedTool === 'manual_tape') {
        engineRef.current?.setLaserMeasureHoldActive(true);
      } else if (
        equippedTool === 'spirit_level' ||
        equippedTool === 'desempenadeira' ||
        equippedTool === 'desempenadeira_manual' ||
        equippedTool === 'masking_tape' ||
        equippedTool === 'primer_gallon'
      ) {
        engineRef.current?.tryInteractSpiritLevelOnTapA();
      } else {
        engineRef.current?.setFloorToolActionHold(true);
      }
    }, [engineRef, equippedTool, currentTool]);

    const handleTouchUseEnd = useCallback(() => {
      engineRef.current?.getUnifiedInputManager()?.setTouchUse(false, 0);
      engineRef.current?.setLaserMeasureHoldActive(false);
      engineRef.current?.setFloorToolActionHold(false);
      engineRef.current?.setFirstPersonVacuumHold(false);
    }, [engineRef]);

    const handleTouchStowStart = useCallback(() => {
      touchStowTimerRef.current = window.setTimeout(() => {
        engineRef.current?.getUnifiedInputManager()?.triggerTouchDropOrExit();
        showToast('📦 Item largado no chão!');
        touchStowTimerRef.current = null;
      }, 450);
    }, [engineRef, showToast]);

    const handleTouchStowEnd = useCallback(() => {
      if (touchStowTimerRef.current !== null) {
        window.clearTimeout(touchStowTimerRef.current);
        touchStowTimerRef.current = null;
        engineRef.current?.getUnifiedInputManager()?.triggerTouchStowTap();
      }
    }, [engineRef]);

    const handleToggleTouchSprint = useCallback(() => {
      setIsTouchSprintActive((prev) => {
        const next = !prev;
        isTouchSprintActiveRef.current = next;
        const nx = touchJoystickRef.current.normX;
        const nz = touchJoystickRef.current.normZ;
        engineRef.current?.setKeyboardDirection(nx, nz, next);
        engineRef.current?.getUnifiedInputManager()?.setTouchMove(nx, nz, next);
        return next;
      });
    }, [engineRef, isTouchSprintActiveRef]);

    const handleTouchCameraToggle = useCallback(() => {
      engineRef.current?.getUnifiedInputManager()?.triggerTouchToggleCameraView();
      if (
        (equippedTool && equippedTool !== 'none') ||
        (currentTool && currentTool !== 'none')
      ) {
        engineRef.current?.toggleToolFirstPersonMode();
      } else {
        engineRef.current?.panoramicView();
      }
    }, [engineRef, equippedTool, currentTool]);

    const handleTouchPhoneToggle = useCallback(() => {
      engineRef.current?.getUnifiedInputManager()?.triggerTouchTogglePhone();
      onTogglePhone();
    }, [engineRef, onTogglePhone]);

    const handleTouchInteract = useCallback(() => {
      engineRef.current?.getUnifiedInputManager()?.triggerTouchInteract();
    }, [engineRef]);
    // #endregion

    if (!isHotbarVisible && !isTouchHudVisible) {
      return null;
    }

    const joyPosClass = isLeftHanded ? 'right-4 bottom-6' : 'left-4 bottom-6';
    const btnPosClass = isLeftHanded ? 'left-4 bottom-6' : 'right-4 bottom-6';
    const joySizeClass = isLarge ? 'w-44 h-44' : 'w-34 h-34';
    const knobSizeClass = isLarge ? 'w-18 h-18 text-xs' : 'w-14 h-14 text-[11px]';
    const btnBaseClass = isLarge
      ? 'w-16 h-16 sm:w-18 sm:h-18 text-xs font-black'
      : 'w-13 h-13 sm:w-14 sm:h-14 text-[10px] font-bold';

    return (
      <>
        {/* #region Hybrid Hotbar UI */}
        {isHotbarVisible && (
          <div
            data-testid="hybrid-hotbar-container"
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-2 select-none pointer-events-auto max-w-[calc(100vw-32px)]"
          >
            {/* Barra compacta de 5 slots */}
            <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-900/92 md:bg-slate-900/75 md:backdrop-blur-xl border border-slate-700/60 shadow-[0_16px_44px_rgba(0,0,0,0.65)] ring-1 ring-white/5">
              {HOTBAR_SLOT_INDICES.map((slotIdx) => {
                const isSlotLocked = slotIdx >= unlockedSlotsCount;
                const toolId = beltSlots[slotIdx];
                const isEquipped = Boolean(toolId && equippedTool === toolId);
                const hasTool = Boolean(toolId);

                // Estado 1: LOCKED (Padlock / Bloqueado no Nível 0)
                if (isSlotLocked) {
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      data-testid={`hotbar-slot-${slotIdx}-locked`}
                      onClick={() => onSelectBeltSlot(slotIdx)}
                      title="🔒 Slot Bloqueado — Nível 0 ('Bolso de Obra' possui 2 slots)"
                      aria-label={`Slot ${slotIdx + 1} bloqueado`}
                      className="relative min-w-[48px] min-h-[48px] w-12 h-12 sm:w-14 sm:h-14 rounded-xl border border-dashed border-slate-700/50 bg-slate-950/35 text-slate-500/80 hover:text-slate-400 hover:border-slate-600 flex flex-col items-center justify-center cursor-pointer transition-colors"
                    >
                      <Lock className="w-4 h-4 opacity-60" aria-hidden="true" />
                      <span className="text-[9px] font-black opacity-50 mt-0.5 leading-none">
                        {slotIdx + 1}
                      </span>
                    </button>
                  );
                }

                // Estado 2: EQUIPPED (Ferramenta ativa nas mãos do Paulão)
                if (isEquipped && toolId) {
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      data-testid={`hotbar-slot-${slotIdx}-equipped`}
                      onClick={() => onSelectBeltSlot(slotIdx)}
                      title={`${getToolFriendlyName(toolId)} (Equipada nas Mãos — Clique ou [${slotIdx + 1}] para guardar)`}
                      aria-label={`Slot ${slotIdx + 1}: ${getToolFriendlyName(toolId)}, equipada nas mãos`}
                      className="relative min-w-[48px] min-h-[48px] w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 border-amber-400 bg-amber-950/70 shadow-[0_0_16px_rgba(245,158,11,0.5)] ring-2 ring-amber-400/50 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
                    >
                      <ToolThumbnail
                        toolId={toolId}
                        className="w-8 h-8 sm:w-9 sm:h-9 object-contain"
                      />
                      <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black leading-none shadow">
                        {slotIdx + 1}
                      </span>
                      <span className="absolute -bottom-1 px-1 py-0.2 rounded bg-emerald-500 text-slate-950 text-[7.5px] font-black uppercase tracking-wider leading-none shadow">
                        USO
                      </span>
                    </button>
                  );
                }

                // Estado 3: IN_BELT (Ferramenta guardada no cinto, pronta para sacar)
                if (hasTool && toolId) {
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      data-testid={`hotbar-slot-${slotIdx}-in-belt`}
                      onClick={() => onSelectBeltSlot(slotIdx)}
                      title={`${getToolFriendlyName(toolId)} (No Cinto — Clique ou [${slotIdx + 1}] para equipar)`}
                      aria-label={`Slot ${slotIdx + 1}: ${getToolFriendlyName(toolId)}, guardada no cinto`}
                      className="relative min-w-[48px] min-h-[48px] w-12 h-12 sm:w-14 sm:h-14 rounded-xl border border-white/20 hover:border-sky-400/70 bg-slate-900/90 hover:bg-slate-800/95 flex items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-md"
                    >
                      <ToolThumbnail
                        toolId={toolId}
                        className="w-8 h-8 sm:w-9 sm:h-9 object-contain opacity-90 hover:opacity-100"
                      />
                      <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-slate-800 border border-white/20 text-slate-200 text-[9px] font-extrabold leading-none">
                        {slotIdx + 1}
                      </span>
                    </button>
                  );
                }

                // Estado 4: ON_TARP (Slot desbloqueado mas vazio — esperando primeira pegada na lona/maleta)
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    data-testid={`hotbar-slot-${slotIdx}-on-tarp`}
                    onClick={() => onSelectBeltSlot(slotIdx)}
                    title={`Slot ${slotIdx + 1} Vazio — Pegue uma ferramenta na lona ou maleta para colocar no cinto`}
                    aria-label={`Slot ${slotIdx + 1} vazio, pegue na lona`}
                    className="relative min-w-[48px] min-h-[48px] w-12 h-12 sm:w-14 sm:h-14 rounded-xl border border-dashed border-white/25 hover:border-amber-400/50 bg-slate-950/50 hover:bg-slate-900/60 flex flex-col items-center justify-center cursor-pointer transition-colors"
                  >
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                      Lona
                    </span>
                    <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-slate-800/90 text-slate-400 text-[9px] font-black leading-none">
                      {slotIdx + 1}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Etapa 5: Micro-pílula contextual do Sapato Prego */}
            {isEtapa5 && (
              <button
                type="button"
                data-testid="hotbar-spiked-shoes-pill"
                onClick={onToggleSpikedShoes}
                title={
                  isSpikedShoesEquipped
                    ? 'Sapato Prego: CALÇADO nos pés (Clique para descalçar)'
                    : 'Sapato Prego: DESCALÇO! Calce antes de pisar na resina fresca'
                }
                aria-label={
                  isSpikedShoesEquipped
                    ? 'Sapato Prego calçado nos pés, clique para descalçar'
                    : 'Sapato Prego descalço, clique para calçar'
                }
                className={`min-h-[48px] px-3.5 py-1.5 rounded-2xl border flex items-center gap-2.5 transition-all duration-200 cursor-pointer shadow-xl backdrop-blur-md active:scale-95 ${
                  isSpikedShoesEquipped
                    ? 'bg-emerald-950/90 border-emerald-400 text-emerald-100 shadow-emerald-950/60 ring-2 ring-emerald-500/40'
                    : 'bg-amber-950/90 border-amber-400 text-amber-100 shadow-amber-950/60 ring-2 ring-amber-500/50 animate-pulse'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-slate-900/90 border border-white/10 flex items-center justify-center shrink-0">
                  <ToolThumbnail toolId="spiked_shoes" className="w-6 h-6 object-contain" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300">
                    EPI Piso Fresco
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black tracking-tight leading-none text-white">
                      Sapato Prego
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider leading-none ${
                        isSpikedShoesEquipped
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {isSpikedShoesEquipped ? 'Calçado ✓' : 'Calçar !'}
                    </span>
                  </div>
                </div>
              </button>
            )}
          </div>
        )}
        {/* #endregion */}

        {/* #region Touch Virtual Controls HUD Overlay */}
        {isTouchHudVisible && (
          <div
            data-testid="touch-virtual-controls-hud"
            className="fixed inset-0 pointer-events-none z-[62] select-none touch-none"
          >
            {/* Analógico Virtual (Joystick) */}
            <div
              className={`absolute ${joyPosClass} pointer-events-auto flex items-center justify-center`}
            >
              <div
                data-testid="touch-virtual-joystick-base"
                onPointerDown={handlePointerDownJoy}
                onPointerMove={handlePointerMoveJoy}
                onPointerUp={handlePointerUpJoy}
                onPointerCancel={handlePointerUpJoy}
                className={`${joySizeClass} rounded-full border-2 border-white/30 bg-slate-950/60 backdrop-blur-md relative flex items-center justify-center shadow-[0_8px_30px_rgba(0,0,0,0.6)] cursor-grab active:cursor-grabbing`}
              >
                <div className="absolute inset-3 rounded-full border border-dashed border-white/20 pointer-events-none flex items-center justify-center">
                  <span className="text-[10px] font-black uppercase tracking-wider text-white/30">
                    Mover
                  </span>
                </div>
                {/* Knob do Joystick */}
                <div
                  data-testid="touch-virtual-joystick-knob"
                  style={{
                    transform: `translate(${touchKnobOffset.x}px, ${touchKnobOffset.y}px)`,
                    transition:
                      touchJoystickRef.current.activePointerId !== null
                        ? 'none'
                        : 'transform 0.15s ease-out',
                  }}
                  className={`${knobSizeClass} rounded-full bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-amber-200 text-slate-950 font-black shadow-[0_0_15px_rgba(245,158,11,0.5)] flex items-center justify-center pointer-events-none`}
                >
                  🕹️
                </div>
              </div>
            </div>

            {/* Cluster de Botões de Ação */}
            <div
              data-testid="touch-virtual-actions-cluster"
              className={`absolute ${btnPosClass} pointer-events-auto flex flex-col items-end gap-2.5`}
            >
              {/* Linha Superior: Auxiliares (Corrida, Câmera, Celular) */}
              <div className="flex items-center gap-2">
                {/* Botão Corrida / Sprint */}
                <button
                  type="button"
                  data-testid="touch-btn-sprint"
                  onClick={handleToggleTouchSprint}
                  className={`rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer shadow-lg backdrop-blur-md ${
                    isLarge ? 'w-14 h-14 text-[10px]' : 'w-11 h-11 text-[9px]'
                  } ${
                    isTouchSprintActive
                      ? 'bg-amber-500/90 border-amber-300 text-slate-950 font-black shadow-[0_0_12px_rgba(245,158,11,0.6)]'
                      : 'bg-slate-950/75 border-white/25 text-slate-200 hover:text-white font-bold'
                  }`}
                  title="Alternar Corrida"
                >
                  <span>⚡</span>
                  <span>{isTouchSprintActive ? 'CORRENDO' : 'CORRER'}</span>
                </button>

                {/* Botão Alternar Câmera 1P / 3P */}
                <button
                  type="button"
                  data-testid="touch-btn-camera"
                  onClick={handleTouchCameraToggle}
                  className={`rounded-2xl border border-white/25 bg-slate-950/75 text-slate-200 hover:text-white flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer shadow-lg backdrop-blur-md font-bold ${
                    isLarge ? 'w-14 h-14 text-[10px]' : 'w-11 h-11 text-[9px]'
                  }`}
                  title="Alternar Câmera"
                >
                  <span>👁️</span>
                  <span>1P / 3P</span>
                </button>

                {/* Botão Celular do Paulão */}
                <button
                  type="button"
                  data-testid="touch-btn-phone"
                  onClick={handleTouchPhoneToggle}
                  className={`rounded-2xl border border-cyan-400/50 bg-slate-950/75 text-cyan-200 flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer shadow-lg backdrop-blur-md font-bold ${
                    isLarge ? 'w-14 h-14 text-[10px]' : 'w-11 h-11 text-[9px]'
                  }`}
                  title="Abrir Celular do Paulão"
                >
                  <Smartphone className={isLarge ? 'w-5 h-5' : 'w-4 h-4'} />
                  <span>CELULAR</span>
                </button>
              </div>

              {/* Linha Principal de Ações: Guardar, Interagir, Usar */}
              <div className="flex items-center gap-2.5">
                {/* Botão Guardar / Largar */}
                <button
                  type="button"
                  data-testid="touch-btn-stow"
                  onPointerDown={handleTouchStowStart}
                  onPointerUp={handleTouchStowEnd}
                  onPointerCancel={handleTouchStowEnd}
                  className={`${btnBaseClass} rounded-2xl border border-violet-400/60 bg-violet-950/80 hover:bg-violet-900/90 text-violet-100 flex flex-col items-center justify-center transition-transform active:scale-90 cursor-pointer shadow-xl backdrop-blur-md`}
                  title="Toque rápido para guardar na bancada/bolso, segure para largar no chão"
                >
                  <span>🎒</span>
                  <span>GUARDAR</span>
                </button>

                {/* Botão Interagir / Pegar */}
                <button
                  type="button"
                  data-testid="touch-btn-interact"
                  onClick={handleTouchInteract}
                  className={`${btnBaseClass} rounded-2xl border border-cyan-400/70 bg-cyan-950/85 hover:bg-cyan-900/90 text-cyan-100 flex flex-col items-center justify-center transition-transform active:scale-90 cursor-pointer shadow-xl backdrop-blur-md`}
                  title="Interagir com Bancada, Galões, Paletes ou Ferramentas"
                >
                  <span>✋</span>
                  <span>PEGAR</span>
                </button>

                {/* Botão USAR / AÇÃO (Principal) */}
                <button
                  type="button"
                  data-testid="touch-btn-use"
                  onPointerDown={handleTouchUseStart}
                  onPointerUp={handleTouchUseEnd}
                  onPointerCancel={handleTouchUseEnd}
                  className={`${btnBaseClass} rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-500 to-amber-700 text-slate-950 font-black flex flex-col items-center justify-center transition-transform active:scale-90 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.5)] backdrop-blur-md`}
                  title="Segure para usar a ferramenta equipada"
                >
                  <span>⚡</span>
                  <span>USAR</span>
                </button>
              </div>
            </div>
          </div>
        )}
        {/* #endregion */}
      </>
    );
  }
);

QuickHotbarHud.displayName = 'QuickHotbarHud';
// #endregion
