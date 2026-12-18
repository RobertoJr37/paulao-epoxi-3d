import React, { useRef, useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { CareerLevel, CareerTitle, DefectState, MeasurementMode, SubstrateType } from '../types.ts';

interface BeforeAfterSliderProps {
  splitRatio: number;
  onSplitChange: (ratio: number) => void;
  activeSubstrate: SubstrateType;
  measurementMode: MeasurementMode;
  measuredDistance: number;
  targetDistance: number;
  topNotificationText: string | null;
  onDismissTopNotification: () => void;
  dinheiro: number;
  experiencia: number;
  nivelProfissional: CareerLevel;
  tituloProfissional: CareerTitle;
  activeToolsCount: number;
  defectState: DefectState;
  contractInProgress: boolean;
  onStartNewContract: () => void;
  onFinishContract: () => void;
  onPanoramicView?: () => void;
  onBackToMenu?: () => void;
  isRoomCleared?: boolean;
  onToggleClearRoom?: () => void;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  splitRatio,
  onSplitChange,
  measurementMode,
  measuredDistance,
  targetDistance,
  topNotificationText,
  onDismissTopNotification,
}) => {
  const isDraggingRef = useRef(false);
  const [isHovered, setIsHovered] = useState(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const ratio = Math.max(0, Math.min(1, e.clientX / window.innerWidth));
      onSplitChange(ratio);
    },
    [onSplitChange]
  );

  const handlePointerUp = useCallback((e: PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement)?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if not captured
    }
  }, []);

  useEffect(() => {
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [handlePointerMove, handlePointerUp]);

  return (
    <>
      {/* Draggable Divider Line (exibido apenas quando em modo dividido) */}
      {splitRatio > 0.01 && splitRatio < 0.99 && (
        <div
          role="slider"
          aria-label="Divisor Antes e Depois"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(splitRatio * 100)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') onSplitChange(Math.max(0, splitRatio - 0.05));
            if (e.key === 'ArrowRight') onSplitChange(Math.min(1, splitRatio + 0.05));
          }}
          onPointerDown={handlePointerDown}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="absolute top-0 bottom-0 z-30 w-1.5 -ml-[3px] bg-white cursor-ew-resize touch-none select-none shadow-[0_0_16px_rgba(0,0,0,0.8),0_0_8px_rgba(255,255,255,0.7)]"
          style={{ left: `${splitRatio * 100}%` }}
        >
          <div
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white text-slate-900 font-black text-xs flex items-center justify-center shadow-2xl transition-transform ${
              isHovered ? 'scale-110' : 'scale-100'
            }`}
          >
            ❮ ❯
          </div>
        </div>
      )}

      {/* Notificação transitória exibida apenas durante medições ativas */}
      {(topNotificationText || measurementMode !== 'none') && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center max-w-[96vw]">
          <button
            type="button"
            data-testid="top-measurement-notification"
            onClick={onDismissTopNotification}
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-slate-950/95 hover:bg-slate-900 border border-amber-400/60 text-amber-200 text-xs font-bold shadow-xl transition-all cursor-pointer"
            title="Clique para fechar a notificação"
          >
            <span data-testid="measurement-distance-text" className="font-mono tracking-tight">
              {topNotificationText
                ? topNotificationText
                : measurementMode === 'wall_ladder'
                ? `📐 Subindo Escada e Medindo Parede: ${measuredDistance.toFixed(2)} m / ${targetDistance.toFixed(2)} m — Clique para fechar [X]`
                : `📏 Medindo Piso Autonomamente: ${measuredDistance.toFixed(2)} m² / ${targetDistance.toFixed(2)} m² — Clique para fechar [X]`}
            </span>
            <X className="w-3.5 h-3.5 text-slate-400 hover:text-white flex-shrink-0" />
          </button>
        </div>
      )}
    </>
  );
};
