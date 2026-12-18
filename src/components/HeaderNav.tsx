import React, { useState } from 'react';
import {
  Wrench,
  Sun,
  Moon,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Home,
  Layers,
} from 'lucide-react';
import { EnvironmentId, SubstrateType } from '../types.ts';
import { ENVIRONMENTS_LIST, SUBSTRATES_LIST } from '../utils/pricing.ts';
import { HelmetLogo3D } from './HelmetLogo3D.tsx';

interface HeaderNavProps {
  activeEnvironment: EnvironmentId;
  onSelectEnvironment: (envId: EnvironmentId) => void;
  activeSubstrate: SubstrateType;
  onSelectSubstrate: (substrate: SubstrateType) => void;
  isSimActive: boolean;
  onToggleSim: () => void;
  isNight: boolean;
  onToggleNight: () => void;
  onSetNightMode?: (isNight: boolean) => void;
  isRoomCleared: boolean;
  onToggleClearRoom: () => void;
  onResetCamera: () => void;
  toastMessage: string | null;
  onBackToMenu?: () => void;
  onSwitchToCampaign?: () => void;
  onTriggerSqueegeeLeveling?: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeEnvironment,
  onSelectEnvironment,
  activeSubstrate,
  onSelectSubstrate,
  isSimActive,
  onToggleSim,
  isNight,
  onToggleNight,
  onSetNightMode,
  isRoomCleared,
  onToggleClearRoom,
  onResetCamera,
  toastMessage,
  onBackToMenu,
  onSwitchToCampaign,
  onTriggerSqueegeeLeveling,
}) => {
  // Painel Retrátil Superior Esquerdo: "Controle de Obras"
  const [isExpanded, setIsExpanded] = useState(true);

  const currentEnvSpec =
    ENVIRONMENTS_LIST.find((e) => e.id === activeEnvironment) || ENVIRONMENTS_LIST[0];

  return (
    <>
      <aside
        data-testid="controle-obras-panel"
        data-expanded={isExpanded ? 'true' : 'false'}
        className="fixed top-3 left-3 z-50 w-72 sm:w-80 epoxi-glass-panel rounded-2xl overflow-hidden pointer-events-auto select-none transition-all"
      >
        {/* Barra Superior do Painel Retrátil EPOXI PRO 3D */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-white/[0.03] border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <HelmetLogo3D size={30} className="w-7 h-7 flex-shrink-0" />

            <div className="flex flex-col min-w-0">
              <div className="font-epoxi-display flex items-center gap-1 leading-none font-extrabold text-xs tracking-[0.12em] uppercase text-white">
                <span>EPOXI PRO</span>
                <span className="text-[#00A2FF]">3D</span>
              </div>
              <span className="text-[10px] font-medium text-slate-300 mt-1 flex items-center gap-1 truncate">
                <Home className="w-3 h-3 text-[#00A2FF] shrink-0" />
                <span className="truncate">
                  Ambiente Atual: {currentEnvSpec.shortLabel} ({currentEnvSpec.areaM2} m²)
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="clear-room-btn"
              onClick={onToggleClearRoom}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                isRoomCleared
                  ? 'bg-emerald-600 text-white border border-emerald-300'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
              }`}
              title="Limpar ou restaurar móveis do ambiente"
            >
              <Sparkles className="w-3 h-3" />
              <span>{isRoomCleared ? 'Restaurar' : 'Limpar Ambiente'}</span>
            </button>

            <button
              type="button"
              data-testid="toggle-controle-obras-btn"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              title={isExpanded ? 'Recolher Controle de Obras' : 'Expandir Controle de Obras'}
              aria-label={isExpanded ? 'Recolher Controle de Obras' : 'Expandir Controle de Obras'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Conteúdo Retrátil do Painel Controle de Obras */}
        {isExpanded && (
          <div className="p-3 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
            {/* 1. Seletor de Ambientes (5 Cenários Interativos) */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                <span className="flex items-center gap-1">
                  <Home className="w-3 h-3 text-amber-400" />
                  <span>Ambiente 3D (Cenário)</span>
                </span>
                <span className="text-amber-300 font-bold">{currentEnvSpec.areaM2} m²</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {ENVIRONMENTS_LIST.map((env) => {
                  const isActive = env.id === activeEnvironment;
                  return (
                    <button
                      key={env.id}
                      type="button"
                      data-testid={`env-btn-${env.id}`}
                      onClick={() => onSelectEnvironment(env.id)}
                      className={`px-2 py-1.5 rounded-xl text-[10.5px] font-extrabold transition-all truncate border ${
                        isActive
                          ? 'bg-amber-500 text-slate-950 border-amber-200 shadow-md'
                          : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                      }`}
                      title={`${env.name} (${env.areaM2} m²)`}
                    >
                      {env.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Seletor de Piso Base / Substrato (Antes do Epóxi) */}
            <div className="pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                <span className="flex items-center gap-1">
                  <Layers className="w-3 h-3 text-rose-400" />
                  <span>Substrato (Piso Base)</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {SUBSTRATES_LIST.map((sub) => {
                  const isActive = sub.id === activeSubstrate;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      data-testid={`substrate-btn-${sub.id}`}
                      onClick={() => onSelectSubstrate(sub.id)}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl text-[10.5px] font-bold transition-all border text-left ${
                        isActive
                          ? 'bg-rose-600 text-white border-rose-300 shadow-sm'
                          : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/40 flex-shrink-0"
                        style={{ backgroundColor: sub.swatch }}
                      />
                      <span className="truncate">{sub.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Iluminação: Dia / Noite */}
            <div className="pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                <span className="flex items-center gap-1">
                  {isNight ? (
                    <Moon className="w-3 h-3 text-indigo-300" />
                  ) : (
                    <Sun className="w-3 h-3 text-[#D4AF37]" />
                  )}
                  <span>Iluminação</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="lighting-day-btn"
                  onClick={() => (onSetNightMode ? onSetNightMode(false) : isNight && onToggleNight())}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-[10.5px] font-bold transition-all border cursor-pointer whitespace-nowrap ${
                    !isNight
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/60 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Dia</span>
                </button>
                <button
                  type="button"
                  data-testid="lighting-night-btn"
                  onClick={() => (onSetNightMode ? onSetNightMode(true) : !isNight && onToggleNight())}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-[10.5px] font-bold transition-all border cursor-pointer whitespace-nowrap ${
                    isNight
                      ? 'bg-indigo-600/80 text-white border-indigo-300 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 text-indigo-200" />
                  <span>Noite</span>
                </button>
              </div>
            </div>

            {/* 4. Controles Rápidos da Obra (Modo Obra, Resetar Câmera) */}
            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={onToggleSim}
                className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl text-[10.5px] font-bold transition-all border cursor-pointer whitespace-nowrap ${
                  isSimActive
                    ? 'bg-red-600 text-white border-red-300'
                    : 'bg-white/5 hover:bg-red-900/50 text-red-200 border-red-500/30'
                }`}
                title="Simulação passo a passo da obra"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Modo Obra</span>
              </button>

              <button
                type="button"
                onClick={onResetCamera}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/15 transition-all cursor-pointer"
                title="Resetar ângulo original da câmera"
                aria-label="Resetar câmera"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 5. Navegação entre Menu Principal e Modo Campanha */}
            {(onBackToMenu || onSwitchToCampaign) && (
              <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-1.5">
                {onBackToMenu && (
                  <button
                    type="button"
                    data-testid="sandbox-back-to-menu-btn"
                    onClick={onBackToMenu}
                    className="py-1.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 text-[10px] font-extrabold uppercase tracking-wide transition-colors cursor-pointer"
                  >
                    ← Menu Principal
                  </button>
                )}
                {onSwitchToCampaign && (
                  <button
                    type="button"
                    data-testid="sandbox-switch-to-campaign-btn"
                    onClick={onSwitchToCampaign}
                    className="py-1.5 px-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border border-amber-400/40 text-[10px] font-extrabold uppercase tracking-wide transition-colors cursor-pointer"
                  >
                    🎮 Modo Campanha
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Toast sutil no rodapé para ações gerais */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 border border-sky-400/70 text-white px-4 py-1.5 rounded-full text-xs font-semibold shadow-xl pointer-events-none transition-all"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
};
