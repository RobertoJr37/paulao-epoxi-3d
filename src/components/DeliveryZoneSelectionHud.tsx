import React, { useEffect } from 'react';
import { DoorOpen, MapPin } from 'lucide-react';
import type {
  DeliveryDropZoneId,
  DeliveryZoneSelectionHudState,
} from '../scene/doorDeliveryActor3D.ts';

export interface DeliveryZoneSelectionHudProps {
  state: DeliveryZoneSelectionHudState | null;
  onSelectZone: (zoneId: DeliveryDropZoneId) => void;
  onHoverZone?: (zoneId: DeliveryDropZoneId | null) => void;
}

export const DeliveryZoneSelectionHud: React.FC<DeliveryZoneSelectionHudProps> = ({
  state,
  onSelectZone,
  onHoverZone,
}) => {
  const isVisible = Boolean(state?.visible && state.zones.length > 0);

  // Atalhos de teclado 1, 2 e 3 enquanto o entregador aguarda na porta
  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '1' || e.code === 'Digit1' || e.code === 'Numpad1') {
        e.preventDefault();
        e.stopPropagation();
        onSelectZone('door');
      } else if (e.key === '2' || e.code === 'Digit2' || e.code === 'Numpad2') {
        e.preventDefault();
        e.stopPropagation();
        onSelectZone('workbench');
      } else if (e.key === '3' || e.code === 'Digit3' || e.code === 'Numpad3') {
        e.preventDefault();
        e.stopPropagation();
        onSelectZone('storage');
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isVisible, onSelectZone]);

  if (!isVisible || !state) return null;

  const boxCountLabel =
    state.boxCount === 1 ? '1 caixa na porta' : `${state.boxCount} caixas na porta`;

  return (
    <div
      role="region"
      aria-label="Escolher local de entrega das caixas"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 max-w-[94vw] pointer-events-auto select-none"
    >
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 px-3 py-2 rounded-2xl bg-slate-950/94 border border-emerald-500/45 shadow-2xl text-slate-100">
        {/* Título enxuto e contagem sem pílulas decorativas */}
        <div className="flex items-center gap-2 pr-1">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 shrink-0">
            <MapPin className="w-4 h-4" />
          </span>
          <div className="leading-tight whitespace-nowrap">
            <div className="text-xs font-semibold text-white">Onde deixar as caixas?</div>
            <div className="text-[10px] text-slate-400 tabular-nums">
              {boxCountLabel} · clique no chão ou 1–3
            </div>
          </div>
        </div>

        <div className="hidden sm:block w-px h-7 bg-slate-800 shrink-0" />

        {/* Botões de escolha rápida 1 / 2 / 3 */}
        <div className="flex items-center gap-1.5">
          {state.zones.map((zone) => {
            const isHovered = state.hoveredZoneId === zone.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => onSelectZone(zone.id)}
                onMouseEnter={() => onHoverZone?.(zone.id)}
                onMouseLeave={() => onHoverZone?.(null)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isHovered
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                    : 'bg-slate-900 hover:bg-emerald-500/20 border-slate-700 hover:border-emerald-400 text-slate-100'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold tabular-nums ${
                    isHovered
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-amber-400/20 text-amber-300'
                  }`}
                >
                  {zone.keyNumber}
                </span>
                <span>{zone.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden sm:block w-px h-7 bg-slate-800 shrink-0" />

        {/* Ação rápida: Deixar na Porta */}
        <button
          type="button"
          onClick={() => onSelectZone('door')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Encerrar escolha deixando as caixas na entrada da porta"
        >
          <DoorOpen className="w-3.5 h-3.5 text-emerald-400" />
          Deixar na Porta
        </button>
      </div>
    </div>
  );
};
