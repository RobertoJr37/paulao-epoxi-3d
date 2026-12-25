import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, Lock, Smartphone } from 'lucide-react';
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
  /** Estado consolidado indicando se o Paulão está segurando ferramenta ou item nas mãos */
  isHoldingItem?: boolean;
  /** Slot DOM ao lado da pílula Obra / Pausa no topo direito para ícones compactos 1P/3P e Celular */
  topRightSlotEl?: HTMLElement | null;
  /** Oculta o botão extra de Celular quando o modo atual (ex.: Campanha) já exibe o ícone w-9 h-9 no topo direito */
  hideTopPhoneButton?: boolean;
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
    isHoldingItem,
    topRightSlotEl = null,
    hideTopPhoneButton = false,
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

    const autoSprintPrevRef = useRef<boolean>(false);
    const touchStowTimerRef = useRef<number | null>(null);
    const touchContextDroppedRef = useRef<boolean>(false);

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
    const joyRadius = isLarge ? 60 : 46;
    const AUTO_SPRINT_RADIUS_RATIO = 0.75;

    const isHoldingToolOrItem =
      typeof isHoldingItem === 'boolean'
        ? isHoldingItem
        : Boolean(
            (equippedTool && equippedTool !== 'none') ||
              (currentTool && currentTool !== 'none')
          );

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
        const shouldAutoSprint = clampedDist / joyRadius >= AUTO_SPRINT_RADIUS_RATIO;
        touchJoystickRef.current.normX = nx;
        touchJoystickRef.current.normZ = nz;

        if (autoSprintPrevRef.current !== shouldAutoSprint) {
          autoSprintPrevRef.current = shouldAutoSprint;
          isTouchSprintActiveRef.current = shouldAutoSprint;
          setIsTouchSprintActive(shouldAutoSprint);
        }

        engineRef.current?.setKeyboardDirection(nx, nz, shouldAutoSprint);
        engineRef.current
          ?.getUnifiedInputManager()
          ?.setTouchMove(nx, nz, shouldAutoSprint);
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
        const shouldAutoSprint = clampedDist / joyRadius >= AUTO_SPRINT_RADIUS_RATIO;
        touchJoystickRef.current.normX = nx;
        touchJoystickRef.current.normZ = nz;

        if (autoSprintPrevRef.current !== shouldAutoSprint) {
          autoSprintPrevRef.current = shouldAutoSprint;
          isTouchSprintActiveRef.current = shouldAutoSprint;
          setIsTouchSprintActive(shouldAutoSprint);
        }

        engineRef.current?.setKeyboardDirection(nx, nz, shouldAutoSprint);
        engineRef.current
          ?.getUnifiedInputManager()
          ?.setTouchMove(nx, nz, shouldAutoSprint);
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

        if (autoSprintPrevRef.current) {
          autoSprintPrevRef.current = false;
          isTouchSprintActiveRef.current = false;
          setIsTouchSprintActive(false);
        }

        engineRef.current?.setKeyboardDirection(0, 0, false);
        engineRef.current?.getUnifiedInputManager()?.setTouchMove(0, 0, false);
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // no-op
        }
      },
      [engineRef, isTouchSprintActiveRef]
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

    const handleTouchContextActionStart = useCallback(() => {
      touchContextDroppedRef.current = false;
      if (!isHoldingToolOrItem) {
        return;
      }
      touchStowTimerRef.current = window.setTimeout(() => {
        touchContextDroppedRef.current = true;
        engineRef.current?.getUnifiedInputManager()?.triggerTouchDropOrExit();
        showToast('📦 Item largado no chão!');
        touchStowTimerRef.current = null;
      }, 450);
    }, [engineRef, isHoldingToolOrItem, showToast]);

    const handleTouchContextActionEnd = useCallback(() => {
      if (touchStowTimerRef.current !== null) {
        window.clearTimeout(touchStowTimerRef.current);
        touchStowTimerRef.current = null;
        engineRef.current?.getUnifiedInputManager()?.triggerTouchStowTap();
        return;
      }
      if (touchContextDroppedRef.current) {
        touchContextDroppedRef.current = false;
        return;
      }
      if (!isHoldingToolOrItem) {
        engineRef.current?.getUnifiedInputManager()?.triggerTouchInteract();
      }
    }, [engineRef, isHoldingToolOrItem]);

    const handleTouchContextActionCancel = useCallback(() => {
      if (touchStowTimerRef.current !== null) {
        window.clearTimeout(touchStowTimerRef.current);
        touchStowTimerRef.current = null;
      }
      touchContextDroppedRef.current = false;
    }, []);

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
    // #endregion

    if (!isHotbarVisible && !isTouchHudVisible) {
      return null;
    }

    const joyPosClass = isLeftHanded
      ? 'right-4 bottom-5 [@media(max-height:520px)]:bottom-3'
      : 'left-4 bottom-5 [@media(max-height:520px)]:bottom-3';
    const btnPosClass = isLeftHanded
      ? 'left-4 bottom-5 [@media(max-height:520px)]:bottom-3'
      : 'right-4 bottom-5 [@media(max-height:520px)]:bottom-3';
    const joySizeClass = isLarge
      ? 'w-40 h-40 [@media(max-height:520px)]:w-32 [@media(max-height:520px)]:h-32'
      : 'w-32 h-32 [@media(max-height:520px)]:w-28 [@media(max-height:520px)]:h-28';
    const knobSizeClass = isLarge
      ? 'w-16 h-16 [@media(max-height:520px)]:w-13 [@media(max-height:520px)]:h-13 text-xs'
      : 'w-13 h-13 [@media(max-height:520px)]:w-11 [@media(max-height:520px)]:h-11 text-[11px]';
    const btnBaseClass = isLarge
      ? 'w-16 h-16 [@media(max-height:520px)]:w-14 [@media(max-height:520px)]:h-14 text-[11px] font-black'
      : 'w-14 h-14 [@media(max-height:520px)]:w-12 [@media(max-height:520px)]:h-12 text-[10px] font-extrabold';
    const hotbarSlotSizeClass =
      'min-w-[48px] min-h-[48px] w-12 h-12 sm:w-14 sm:h-14 [@media(max-height:520px)]:min-w-[38px] [@media(max-height:520px)]:min-h-[38px] [@media(max-height:520px)]:w-[38px] [@media(max-height:520px)]:h-[38px]';
    const hotbarThumbSizeClass =
      'w-8 h-8 sm:w-9 sm:h-9 [@media(max-height:520px)]:w-6 [@media(max-height:520px)]:h-6';

    const topRightCompactButtons = (
      <>
        <button
          type="button"
          data-testid="touch-btn-camera"
          onClick={handleTouchCameraToggle}
          className="w-9 h-9 rounded-full border border-white/25 bg-slate-900/92 hover:bg-slate-800 text-slate-100 flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer shrink-0 pointer-events-auto"
          title="Alternar Câmera (1P / 3P)"
          aria-label="Alternar Câmera 1P ou 3P"
        >
          <Eye className="w-4 h-4 text-amber-200" />
        </button>

        {!hideTopPhoneButton && (
          <button
            type="button"
            data-testid="touch-btn-phone"
            onClick={handleTouchPhoneToggle}
            className="w-9 h-9 rounded-full border border-cyan-400/55 bg-slate-900/92 hover:bg-slate-800 text-cyan-200 flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer shrink-0 pointer-events-auto"
            title="Abrir Celular do Paulão"
            aria-label="Abrir Celular do Paulão"
          >
            <Smartphone className="w-4 h-4" />
          </button>
        )}
      </>
    );

    return (
      <>
        {/* #region Hybrid Hotbar UI */}
        {isHotbarVisible && (
          <div
            data-testid="hybrid-hotbar-container"
            className="fixed bottom-4 [@media(max-height:520px)]:bottom-2 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-2 [@media(max-height:520px)]:gap-1.5 select-none pointer-events-auto max-w-[calc(100vw-32px)]"
          >
            {/* Barra compacta de 5 slots (zero blur em touch / max-height 520px) */}
            <div className="flex items-center gap-1.5 p-1.5 [@media(max-height:520px)]:gap-1 [@media(max-height:520px)]:p-1 rounded-2xl [@media(max-height:520px)]:rounded-xl bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-900/75 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-xl border border-slate-700/60 shadow-[0_16px_44px_rgba(0,0,0,0.65)] ring-1 ring-white/5">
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
                      className={`relative ${hotbarSlotSizeClass} rounded-xl [@media(max-height:520px)]:rounded-lg border border-dashed border-slate-700/50 bg-slate-950/35 text-slate-500/80 hover:text-slate-400 hover:border-slate-600 flex flex-col items-center justify-center cursor-pointer transition-colors`}
                    >
                      <Lock className="w-4 h-4 [@media(max-height:520px)]:w-3.5 [@media(max-height:520px)]:h-3.5 opacity-60" aria-hidden="true" />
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
                      className={`relative ${hotbarSlotSizeClass} rounded-xl [@media(max-height:520px)]:rounded-lg border-2 border-amber-400 bg-amber-950/70 shadow-[0_0_16px_rgba(245,158,11,0.5)] ring-2 ring-amber-400/50 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95`}
                    >
                      <ToolThumbnail
                        toolId={toolId}
                        className={`${hotbarThumbSizeClass} object-contain`}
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
                      className={`relative ${hotbarSlotSizeClass} rounded-xl [@media(max-height:520px)]:rounded-lg border border-white/20 hover:border-sky-400/70 bg-slate-900/90 hover:bg-slate-800/95 flex items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-md`}
                    >
                      <ToolThumbnail
                        toolId={toolId}
                        className={`${hotbarThumbSizeClass} object-contain opacity-90 hover:opacity-100`}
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
                    className={`relative ${hotbarSlotSizeClass} rounded-xl [@media(max-height:520px)]:rounded-lg border border-dashed border-white/25 hover:border-amber-400/50 bg-slate-950/50 hover:bg-slate-900/60 flex flex-col items-center justify-center cursor-pointer transition-colors`}
                  >
                    <span className="text-[9px] [@media(max-height:520px)]:text-[8px] font-bold text-slate-400 uppercase tracking-tighter">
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
                className={`min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-3.5 [@media(max-height:520px)]:px-2.5 py-1.5 [@media(max-height:520px)]:py-1 rounded-2xl [@media(max-height:520px)]:rounded-xl border flex items-center gap-2.5 [@media(max-height:520px)]:gap-1.5 transition-all duration-200 cursor-pointer shadow-xl [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md active:scale-95 ${
                  isSpikedShoesEquipped
                    ? 'bg-emerald-950/92 border-emerald-400 text-emerald-100 shadow-emerald-950/60 ring-2 ring-emerald-500/40'
                    : 'bg-amber-950/92 border-amber-400 text-amber-100 shadow-amber-950/60 ring-2 ring-amber-500/50 animate-pulse'
                }`}
              >
                <div className="w-8 h-8 [@media(max-height:520px)]:w-6 [@media(max-height:520px)]:h-6 rounded-xl [@media(max-height:520px)]:rounded-lg bg-slate-900/90 border border-white/10 flex items-center justify-center shrink-0">
                  <ToolThumbnail toolId="spiked_shoes" className="w-6 h-6 [@media(max-height:520px)]:w-4 [@media(max-height:520px)]:h-4 object-contain" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[9px] [@media(max-height:520px)]:hidden font-bold uppercase tracking-wider text-slate-300">
                    EPI Piso Fresco
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs [@media(max-height:520px)]:text-[10px] font-black tracking-tight leading-none text-white">
                      Sapato Prego
                    </span>
                    <span
                      className={`text-[9px] [@media(max-height:520px)]:text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider leading-none ${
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
          <>
            {/* Ícones compactos (w-9 h-9) 1P/3P e CELULAR ao lado da pílula Obra / Pausa no topo direito */}
            {topRightSlotEl
              ? createPortal(topRightCompactButtons, topRightSlotEl)
              : (
                <div
                  data-testid="touch-top-right-fallback"
                  className="fixed top-3 right-36 z-[61] flex items-center gap-1.5 select-none pointer-events-auto"
                >
                  {topRightCompactButtons}
                </div>
              )}

            <div
              data-testid="touch-virtual-controls-hud"
              className="fixed inset-0 pointer-events-none z-[62] select-none touch-none"
            >
              {/* Analógico Virtual (Joystick com corrida automática acima de 75% do raio) */}
              <div
                className={`absolute ${joyPosClass} pointer-events-auto flex flex-col items-center justify-center`}
              >
                {isTouchSprintActive && (
                  <div
                    data-testid="touch-joystick-autosprint-indicator"
                    className="mb-1 px-2 py-0.5 rounded-full bg-slate-900/92 border border-amber-400/70 text-amber-300 text-[9px] font-black uppercase tracking-wider shadow-md pointer-events-none"
                  >
                    ⚡ Correndo
                  </div>
                )}
                <div
                  data-testid="touch-virtual-joystick-base"
                  onPointerDown={handlePointerDownJoy}
                  onPointerMove={handlePointerMoveJoy}
                  onPointerUp={handlePointerUpJoy}
                  onPointerCancel={handlePointerUpJoy}
                  className={`${joySizeClass} rounded-full border-2 ${
                    isTouchSprintActive
                      ? 'border-amber-400/80 shadow-[0_0_18px_rgba(245,158,11,0.45)]'
                      : 'border-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.6)]'
                  } bg-slate-900/88 relative flex items-center justify-center cursor-grab active:cursor-grabbing transition-colors`}
                >
                  <div className="absolute inset-3 rounded-full border border-dashed border-white/18 pointer-events-none flex items-center justify-center">
                    <span className="text-[9px] font-black uppercase tracking-wider text-white/30">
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
                    className={`${knobSizeClass} rounded-full bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-amber-200 text-slate-950 font-black shadow-[0_0_14px_rgba(245,158,11,0.5)] flex items-center justify-center pointer-events-none`}
                  >
                    {isTouchSprintActive ? '⚡' : '🕹️'}
                  </div>
                </div>
              </div>

              {/* Cluster Enxuto de 2 Botões Contextuais no Canto Inferior Direito */}
              <div
                data-testid="touch-virtual-actions-cluster"
                className={`absolute ${btnPosClass} pointer-events-auto flex items-center gap-2.5`}
              >
                {/* 1. Botão Dinâmico Único: PEGAR (mão vazia) / GUARDAR (segurando ferramenta ou item) */}
                <button
                  type="button"
                  data-testid={isHoldingToolOrItem ? 'touch-btn-stow' : 'touch-btn-interact'}
                  data-action-mode={isHoldingToolOrItem ? 'stow' : 'interact'}
                  onPointerDown={handleTouchContextActionStart}
                  onPointerUp={handleTouchContextActionEnd}
                  onPointerCancel={handleTouchContextActionCancel}
                  className={`${btnBaseClass} rounded-2xl border flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-90 cursor-pointer shadow-xl ${
                    isHoldingToolOrItem
                      ? 'border-violet-400/70 bg-violet-950/92 hover:bg-violet-900/95 text-violet-100'
                      : 'border-cyan-400/75 bg-cyan-950/92 hover:bg-cyan-900/95 text-cyan-100'
                  }`}
                  title={
                    isHoldingToolOrItem
                      ? 'Toque rápido para guardar na bancada/bolso, segure para largar no chão'
                      : 'Interagir ou pegar ferramentas, galões e itens da bancada'
                  }
                >
                  <span className="text-sm leading-none">{isHoldingToolOrItem ? '🎒' : '✋'}</span>
                  <span className="leading-none">{isHoldingToolOrItem ? 'GUARDAR' : 'PEGAR'}</span>
                </button>

                {/* 2. Botão Principal de Ação: USAR (Destaque Âmbar) */}
                <button
                  type="button"
                  data-testid="touch-btn-use"
                  onPointerDown={handleTouchUseStart}
                  onPointerUp={handleTouchUseEnd}
                  onPointerCancel={handleTouchUseEnd}
                  className={`${btnBaseClass} rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-black flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-90 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.5)]`}
                  title="Segure para usar a ferramenta equipada"
                >
                  <span className="text-sm leading-none">⚡</span>
                  <span className="leading-none">USAR</span>
                </button>
              </div>
            </div>
          </>
        )}
        {/* #endregion */}
      </>
    );
  }
);

QuickHotbarHud.displayName = 'QuickHotbarHud';
// #endregion
