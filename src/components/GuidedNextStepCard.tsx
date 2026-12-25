import React, { useCallback } from 'react';
import { Compass, Eye, EyeOff, Wrench } from 'lucide-react';
import type { GuidedNextStepInfo } from '../utils/guidedStepResolver.ts';

const COMPACT_TOUCH_OR_SHORT_MEDIA = '(max-width: 767px), (max-height: 520px), (pointer: coarse)';

export interface GuidedNextStepCardProps {
  enabled: boolean;
  step: GuidedNextStepInfo;
  onToggle: () => void;
  onOpenToolbox?: () => void;
}

export const GuidedNextStepCard: React.FC<GuidedNextStepCardProps> = ({
  enabled,
  step,
  onToggle,
  onOpenToolbox,
}) => {
  const handleCompactCardClick = useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia(COMPACT_TOUCH_OR_SHORT_MEDIA).matches
    ) {
      onToggle();
    }
  }, [onToggle]);

  if (!enabled) {
    return (
      <div
        data-testid="guided-next-step-collapsed"
        className="fixed top-3 left-14 z-[58] pointer-events-auto select-none"
      >
        <button
          type="button"
          data-testid="guided-next-step-toggle"
          onClick={onToggle}
          title="Ativar Guia Próximo Passo e marcadores 3D (tecla H)"
          className="px-2.5 py-1 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:px-3 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:py-1.5 rounded-xl bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-900/75 hover:bg-slate-800/85 border border-slate-700/60 ring-1 ring-white/5 text-slate-200 hover:text-cyan-200 text-[11px] font-bold shadow-[0_12px_30px_rgba(0,0,0,0.55)] [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-xl flex items-center gap-1.5 cursor-pointer transition-all"
        >
          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
          <span>Guia OFF</span>
          <span className="hidden [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:inline text-[9.5px] font-mono text-slate-400 bg-slate-800/90 px-1 py-0.2 rounded">
            H
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="guided-next-step-card"
      onClick={handleCompactCardClick}
      className="fixed top-3 left-14 z-[58] pointer-events-auto select-none w-[220px] [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:w-[300px] max-w-[calc(100vw-110px)] rounded-xl [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:rounded-2xl bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-900/75 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-xl border border-slate-700/60 ring-1 ring-white/5 shadow-[0_16px_44px_rgba(0,0,0,0.65)] px-2.5 py-1.5 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:px-3.5 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:py-2.5 text-slate-100 space-y-0.5 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:space-y-1.5 [@media(pointer:coarse)]:cursor-pointer [@media(max-height:520px)]:cursor-pointer"
    >
      {/* Linha 1: Etapa atual + Progresso + Toggle Guia ON/OFF [H] (oculto em touch/altura curta) */}
      <div className="flex items-center justify-between gap-1.5 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:gap-2">
        <div className="flex items-center gap-1 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:gap-1.5 min-w-0">
          <Compass className="w-3 h-3 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:w-3.5 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:h-3.5 text-cyan-400 shrink-0" />
          <span className="text-[9.5px] [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:text-[10px] font-extrabold uppercase tracking-wider text-cyan-300 truncate">
            Etapa {step.stageNumber} · {step.stageTitle} ({step.stagePct}%)
          </span>
        </div>

        {/* Botão compacto sem atalho de teclado caso a etapa exija abrir a Caixa no touch */}
        {step.commandHint.includes('Caixa [') && onOpenToolbox && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenToolbox();
            }}
            title="Abrir Maleta / Caixa de Ferramentas"
            className="[@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:hidden shrink-0 font-bold text-[9px] text-amber-200 bg-amber-500/20 active:scale-95 border border-amber-400/45 px-1.5 py-0.5 rounded cursor-pointer"
          >
            Caixa
          </button>
        )}

        <Eye
          aria-hidden="true"
          className="w-3 h-3 text-slate-400/80 shrink-0 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:hidden"
        />

        <button
          type="button"
          data-testid="guided-next-step-toggle"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          title="Ocultar Guia e marcadores 3D (tecla H)"
          className="hidden [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:flex shrink-0 px-1.5 py-0.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-[9.5px] font-bold text-cyan-200 items-center gap-1 cursor-pointer transition-colors"
        >
          <Eye className="w-3 h-3" />
          <span>ON [H]</span>
        </button>
      </div>

      {/* Linha 2: Ação exata agora (máx. 2 linhas compactas) */}
      <p
        data-testid="guided-next-step-action"
        className="text-[11px] leading-tight [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:text-xs font-semibold text-white/95 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:leading-snug line-clamp-2"
      >
        {step.actionText}
      </p>

      {/* Linha 3 (apenas Desktop pointer:fine + altura normal): Ferramenta recomendada + Atalho Mouse/KB & PS4 */}
      <div className="hidden [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:flex items-center justify-between gap-2 pt-1.5 border-t border-slate-700/50 text-[10.5px]">
        <span
          data-testid="guided-next-step-tool"
          className="flex items-center gap-1 font-bold text-amber-300 truncate min-w-0"
        >
          <Wrench className="w-3 h-3 shrink-0" />
          <span className="truncate">{step.toolName}</span>
        </span>
        {step.commandHint.includes('Caixa [') ? (
          <button
            type="button"
            data-testid="guided-next-step-toolbox-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenToolbox?.();
            }}
            disabled={!onOpenToolbox}
            title="Abrir Maleta / Caixa de Ferramentas [E]"
            className="shrink-0 font-mono font-bold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 active:scale-95 border border-amber-400/40 px-2 py-0.5 rounded-md cursor-pointer transition-all disabled:cursor-default"
          >
            Caixa [E]
          </button>
        ) : (
          <span className="shrink-0 font-mono font-bold text-cyan-200 bg-cyan-500/10 border border-cyan-400/30 px-2 py-0.5 rounded-md">
            {step.commandHint}
          </span>
        )}
      </div>
    </div>
  );
};

export default GuidedNextStepCard;
