import React from 'react';
import { Compass, Eye, EyeOff, Wrench } from 'lucide-react';
import type { GuidedNextStepInfo } from '../utils/guidedStepResolver.ts';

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
          className="px-3 py-1.5 rounded-xl bg-slate-900/75 hover:bg-slate-800/85 border border-slate-700/60 ring-1 ring-white/5 text-slate-200 hover:text-cyan-200 text-[11px] font-bold shadow-[0_12px_30px_rgba(0,0,0,0.55)] backdrop-blur-xl flex items-center gap-1.5 cursor-pointer transition-all"
        >
          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
          <span>Guia OFF</span>
          <span className="text-[9.5px] font-mono text-slate-400 bg-slate-800/90 px-1 py-0.2 rounded">
            H
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="guided-next-step-card"
      className="fixed top-3 left-14 z-[58] pointer-events-auto select-none w-[300px] max-w-[calc(100vw-110px)] rounded-2xl bg-slate-900/92 md:bg-slate-900/75 md:backdrop-blur-xl border border-slate-700/60 ring-1 ring-white/5 shadow-[0_16px_44px_rgba(0,0,0,0.65)] px-3.5 py-2.5 text-slate-100 space-y-1.5"
    >
      {/* Linha 1: Etapa atual + Progresso + Toggle Guia ON/OFF [H] */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300 truncate">
            Etapa {step.stageNumber} · {step.stageTitle} ({step.stagePct}%)
          </span>
        </div>
        <button
          type="button"
          data-testid="guided-next-step-toggle"
          onClick={onToggle}
          title="Ocultar Guia e marcadores 3D (tecla H)"
          className="shrink-0 px-1.5 py-0.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-[9.5px] font-bold text-cyan-200 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Eye className="w-3 h-3" />
          <span>ON [H]</span>
        </button>
      </div>

      {/* Linha 2: Ação exata agora */}
      <p
        data-testid="guided-next-step-action"
        className="text-xs font-semibold text-white/95 leading-snug line-clamp-2"
      >
        {step.actionText}
      </p>

      {/* Linha 3: Ferramenta recomendada + Comando (Mouse/KB & PS4) */}
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-700/50 text-[10.5px]">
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
            onClick={onOpenToolbox}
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
