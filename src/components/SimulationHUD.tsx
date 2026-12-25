import React from 'react';
import { X, Play, CheckCircle2 } from 'lucide-react';
import { StepInfo } from '../types.ts';

export const SIMULATION_STEPS: StepInfo[] = [
  {
    step: 1,
    title: 'Primer Selante',
    tool: 'roller',
    description: 'Selamento da base cerâmica para criar ponte de ancoragem e evitar porosidades.',
    progress: 25,
  },
  {
    step: 2,
    title: 'Rodo Dentado 3mm',
    tool: 'squeegee',
    description: 'Despejo da resina autonivelante e espalhamento com o rodo dentado na espessura de 3mm.',
    progress: 50,
  },
  {
    step: 3,
    title: 'Rolo Fura-Bolhas',
    tool: 'roller',
    description: 'Desaeração da resina com rolo de pontas plásticas para eliminar microbolhas de ar.',
    progress: 75,
  },
  {
    step: 4,
    title: 'Topcoat Vitrificado',
    tool: 'squeegee',
    description: 'Acabamento final de alto brilho monolítico com cura completa e reflexo espelhado.',
    progress: 100,
  },
];

interface SimulationHUDProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
  onExecuteStep: () => void;
  onClose: () => void;
}

export const SimulationHUD: React.FC<SimulationHUDProps> = ({
  currentStep,
  onSelectStep,
  onExecuteStep,
  onClose,
}) => {
  const activeStep = SIMULATION_STEPS.find((s) => s.step === currentStep) || SIMULATION_STEPS[0];

  return (
    <div
      role="region"
      aria-label="Simulador de Obra"
      className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-3xl z-40 bg-slate-900/85 border border-slate-700/60 rounded-2xl p-3.5 sm:p-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-xl flex flex-col gap-3 select-none animate-in fade-in slide-in-from-bottom-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🍄🛠️</span>
          <b className="text-sm font-black text-white">
            Simulação de Obra Real: Paulão Epóxi 3D
          </b>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          title="Fechar Simulação"
          aria-label="Fechar Simulação"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Steps Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {SIMULATION_STEPS.map((s) => {
          const isActive = s.step === currentStep;
          const isPassed = s.step < currentStep;
          return (
            <button
              key={s.step}
              onClick={() => onSelectStep(s.step)}
              className={`p-2 rounded-xl border text-left flex flex-col gap-0.5 transition-all ${
                isActive
                  ? 'bg-amber-500/15 border-amber-400/80 shadow-[0_0_16px_rgba(245,158,11,0.18)]'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider">
                  Etapa {s.step}
                </span>
                {isPassed && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
              </div>
              <span className="text-xs font-bold text-white truncate">{s.title}</span>
            </button>
          );
        })}
      </div>

      {/* Progress Track */}
      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-cyan-500 via-amber-400 to-emerald-400 transition-all duration-500"
          style={{ width: `${activeStep.progress}%` }}
        />
      </div>

      {/* Footer Info & Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="text-xs text-slate-300 max-w-xl">
          <span className="text-amber-400 font-bold">Instrução técnica: </span>
          {activeStep.description}
        </div>

        <button
          onClick={onExecuteStep}
          className="flex-shrink-0 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>Executar Esta Etapa</span>
        </button>
      </div>
    </div>
  );
};
