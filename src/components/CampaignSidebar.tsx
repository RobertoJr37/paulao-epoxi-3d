import React, { useState } from 'react';
import {
  ClipboardList,
  ShoppingBag,
  Wallet,
  Lock,
  CheckCircle2,
  Circle,
  Clock,
  Play,
  Ruler,
  Wrench,
  Coins,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Home,
  Sun,
  Moon,
} from 'lucide-react';
import {
  CampaignContractSpec,
  CampaignTabId,
  CareerLevel,
  CareerTitle,
  DefectState,
  MeasurementMode,
  PorcelainFinish,
  PreparationState,
  ToolType,
} from '../types.ts';
import {
  CAMPAIGN_CONTRACTS,
  ENVIRONMENTS_MAP,
  SHOWROOM_BRANDING,
  TOAD_INITIAL_DEBT,
  TOOL_REQUIRED_LEVEL,
  calculateBudget,
  formatCurrencyBRL,
  isToolUnlockedForLevel,
} from '../utils/pricing.ts';
import { PORCELAIN_FINISHES, WORK_TOOLS_LIST } from './DraggableMenu.tsx';

interface CampaignSidebarProps {
  activeTab: CampaignTabId;
  onSelectTab: (tab: CampaignTabId) => void;
  activeContract: CampaignContractSpec;
  onSelectContract: (contract: CampaignContractSpec) => void;
  contractInProgress: boolean;
  onStartContractWork: () => void;
  onFinishContractWork: () => void;
  completedContractsCount: number;
  currentFinish: PorcelainFinish;
  onSelectFinish: (finish: PorcelainFinish) => void;
  dinheiro: number;
  dividaToad: number;
  onPayToadDebt: (amount: number) => void;
  onOpenToadCutscene: () => void;
  experiencia: number;
  nivelProfissional: CareerLevel;
  tituloProfissional: CareerTitle;
  purchasedToolIds: string[];
  onBuyTool: (toolId: string) => void;
  currentTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  isSpikedShoesEquipped: boolean;
  onToggleSpikedShoes: (equipped: boolean) => void;
  isKneePadsEquipped: boolean;
  onToggleKneePads: (equipped: boolean) => void;
  isPainterSuitEquipped: boolean;
  onTogglePainterSuit: (equipped: boolean) => void;
  defectState: DefectState;
  measurementMode: MeasurementMode;
  onStartMeasurement: (mode: MeasurementMode) => void;
  prepState?: PreparationState;
  isNight?: boolean;
  onSetNightMode?: (isNight: boolean) => void;
  hasGraduatedSchool?: boolean;
  onGraduateSchool?: () => void;
  onTriggerSqueegeeLeveling?: () => void;
}

type ChecklistStageStatus = 'done' | 'active' | 'pending';

interface WorkOrderStageItem {
  id: 'preparacao' | 'lixamento' | 'mistura' | 'aplicacao' | 'cura';
  label: string;
  detail: string;
  status: ChecklistStageStatus;
}

export const CampaignSidebar: React.FC<CampaignSidebarProps> = ({
  activeTab,
  onSelectTab,
  activeContract,
  onSelectContract,
  contractInProgress,
  onStartContractWork,
  onFinishContractWork,
  completedContractsCount,
  currentFinish,
  dinheiro,
  dividaToad,
  onPayToadDebt,
  onOpenToadCutscene,
  experiencia,
  nivelProfissional,
  tituloProfissional,
  purchasedToolIds,
  onBuyTool,
  currentTool,
  onSelectTool,
  isSpikedShoesEquipped,
  onToggleSpikedShoes,
  isKneePadsEquipped,
  onToggleKneePads,
  isPainterSuitEquipped,
  onTogglePainterSuit,
  defectState,
  measurementMode,
  onStartMeasurement,
  prepState,
  isNight = false,
  onSetNightMode,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isContractsListOpen, setIsContractsListOpen] = useState(false);

  const envSpec = ENVIRONMENTS_MAP[activeContract.environmentId];
  const missionFinish =
    PORCELAIN_FINISHES.find((f) => f.id === activeContract.preferredFinishId) || currentFinish;

  const baseBudget = calculateBudget(envSpec.areaM2, missionFinish.id);
  const totalContractValue = baseBudget.totalCost + activeContract.prestigeBonusBRL;
  const estimatedPaulaoPayout =
    Math.round(totalContractValue * (defectState.payoutPercentage / 100) * 100) / 100;

  const debtPaidRatio = Math.max(
    0,
    Math.min(100, Math.round(((TOAD_INITIAL_DEBT - dividaToad) / TOAD_INITIAL_DEBT) * 100))
  );

  // Calcula o progresso real das 5 etapas do cronograma da Ordem de Serviço
  const prepDone = Boolean(prepState?.isRoomMeasured && prepState?.isPrimerApplied);
  const prepActive = Boolean(
    !prepDone &&
      (prepState?.isRoomMeasured ||
        (prepState?.primerPct ?? 0) > 0 ||
        measurementMode !== 'none' ||
        contractInProgress)
  );
  const sandingDone = Boolean(prepState?.isFloorSanded && !prepState?.hasSandingDust);
  const sandingActive = Boolean(
    !sandingDone && ((prepState?.sandingPct ?? 0) > 0 || prepState?.hasSandingDust)
  );
  const mixDone = Boolean(
    prepState?.isStage2Complete || prepState?.bucket2State === 'misturado_pronto'
  );
  const mixActive = Boolean(
    !mixDone &&
      (prepState?.bucket2State === 'resina_adicionada' ||
        prepState?.bucket2State === 'catalisador_adicionado' ||
        prepState?.bucket2State === 'misturando')
  );
  const applyDone = Boolean(
    prepState?.isStage3Complete || (prepState?.isResinSpread && prepState?.isBubblesPopped)
  );
  const applyActive = Boolean(
    !applyDone && (prepState?.isFloorEpoxyPoured || prepState?.isResinSpread || contractInProgress)
  );
  const cureDone = Boolean(applyDone && !contractInProgress && completedContractsCount > 0);
  const cureActive = Boolean(applyDone && !cureDone);

  const checklistStages: WorkOrderStageItem[] = [
    {
      id: 'preparacao',
      label: 'Preparação',
      detail: 'Medição da área, limpeza técnica e primer',
      status: prepDone ? 'done' : prepActive ? 'active' : 'pending',
    },
    {
      id: 'lixamento',
      label: 'Lixamento',
      detail: 'Abertura de porosidade e aspiração do pó',
      status: sandingDone ? 'done' : sandingActive ? 'active' : 'pending',
    },
    {
      id: 'mistura',
      label: 'Mistura',
      detail: 'Dosagem 2:1 na balança e homogeneização',
      status: mixDone ? 'done' : mixActive ? 'active' : 'pending',
    },
    {
      id: 'aplicacao',
      label: 'Aplicação',
      detail: 'Derramamento, rodo dentado e fura-bolhas',
      status: applyDone ? 'done' : applyActive ? 'active' : 'pending',
    },
    {
      id: 'cura',
      label: 'Cura',
      detail: 'Nivelamento final e entrega vitrificada',
      status: cureDone ? 'done' : cureActive ? 'active' : 'pending',
    },
  ];

  const completedStagesCount = checklistStages.filter((s) => s.status === 'done').length;
  const stageProgressPct = Math.round((completedStagesCount / checklistStages.length) * 100);

  const requiredMissionTools = [
    { id: 'rodo-40', label: 'Rodo Dentado 40cm', role: 'Nivelamento 2mm' },
    { id: 'rolo-23', label: 'Rolo Fura-Bolhas 23cm', role: 'Desairação' },
    { id: 'sapato-prego', label: 'Sapato de Prego', role: 'Trânsito sem marcas' },
  ];

  return (
    <aside
      data-testid="campaign-sidebar"
      className="fixed top-3 right-3 z-40 w-[375px] sm:w-[412px] max-w-[95vw] epoxi-glass-panel rounded-2xl overflow-hidden pointer-events-auto select-none flex flex-col max-h-[calc(100vh-24px)]"
    >
      {/* Cabeçalho Profissional EPOXI PRO 3D — ORDEM DE SERVIÇO / CRONOGRAMA */}
      <header className="flex-shrink-0 px-4 pt-3.5 pb-3 bg-white/[0.03] border-b border-white/10">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-epoxi-display text-sm font-extrabold tracking-[0.12em] uppercase text-white leading-none flex items-center gap-1.5">
              <span>{SHOWROOM_BRANDING.brandPrimary}</span>
              <span className="text-[#D4AF37]">{SHOWROOM_BRANDING.brandAccent}</span>
            </div>
            <h2
              data-testid="campaign-panel-title"
              className="text-[10.5px] font-bold tracking-[0.12em] uppercase text-[#00A2FF] mt-1"
            >
              {SHOWROOM_BRANDING.campaignTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onSetNightMode && (
              <div
                role="group"
                aria-label="Iluminação Dia e Noite"
                className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-950/70 border border-white/10"
              >
                <button
                  type="button"
                  data-testid="campaign-lighting-day-btn"
                  onClick={() => onSetNightMode(false)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    !isNight
                      ? 'bg-[#D4AF37] text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                  }`}
                  title="Iluminação Diurna"
                >
                  <Sun className="w-3 h-3" />
                  <span>Dia</span>
                </button>
                <button
                  type="button"
                  data-testid="campaign-lighting-night-btn"
                  onClick={() => onSetNightMode(true)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    isNight
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                  }`}
                  title="Iluminação Noturna"
                >
                  <Moon className="w-3 h-3" />
                  <span>Noite</span>
                </button>
              </div>
            )}
            <button
              type="button"
              data-testid="toggle-campaign-sidebar-btn"
              onClick={() => setIsCollapsed((prev) => !prev)}
              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-slate-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
              title={isCollapsed ? 'Expandir Ordem de Serviço' : 'Recolher Ordem de Serviço'}
              aria-label={isCollapsed ? 'Expandir Ordem de Serviço' : 'Recolher Ordem de Serviço'}
            >
              {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Identificação do Ambiente Atual + Prestígio */}
        <div className="mt-2.5 pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <Home className="w-3.5 h-3.5 text-[#00A2FF] shrink-0" />
            <span className="text-slate-400">Ambiente Atual:</span>
            <span className="font-bold text-white truncate">
              {envSpec.shortLabel} ({envSpec.areaM2} m²)
            </span>
          </div>
          <span className="text-[10px] font-semibold text-[#D4AF37] whitespace-nowrap">
            Nv. 0{nivelProfissional} · {tituloProfissional}
          </span>
        </div>
      </header>

      {/* Navegação por Abas */}
      <div
        role="tablist"
        aria-label="Abas do Modo Campanha"
        className="flex-shrink-0 grid grid-cols-3 gap-1 p-1.5 bg-slate-950/65 border-b border-white/10"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'contracts'}
          data-testid="campaign-tab-contracts"
          onClick={() => {
            onSelectTab('contracts');
            setIsCollapsed(false);
          }}
          className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-xl text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'contracts'
              ? 'bg-[#D4AF37] text-slate-950 shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5 mb-0.5" />
          <span className="truncate max-w-full">Ordem de Serviço</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'store'}
          data-testid="campaign-tab-store"
          onClick={() => {
            onSelectTab('store');
            setIsCollapsed(false);
          }}
          className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-xl text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'store'
              ? 'bg-[#D4AF37] text-slate-950 shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5 mb-0.5" />
          <span className="truncate max-w-full">Ferramentas</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'wallet'}
          data-testid="campaign-tab-wallet"
          onClick={() => {
            onSelectTab('wallet');
            setIsCollapsed(false);
          }}
          className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-xl text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'wallet'
              ? 'bg-[#D4AF37] text-slate-950 shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <Wallet className="w-3.5 h-3.5 mb-0.5" />
          <span className="truncate max-w-full">Carteira</span>
        </button>
      </div>

      {/* Conteúdo das Abas */}
      {!isCollapsed && (
        <div className="flex-1 min-h-0 p-4 overflow-y-auto epoxi-scroll space-y-4 text-xs">
          {/* =====================================================================
              ABA 1: ORDEM DE SERVIÇO / CRONOGRAMA (CATÁLOGO TRANCADO PELA MISSÃO)
             ===================================================================== */}
          {activeTab === 'contracts' && (
            <div data-testid="campaign-contracts-view" className="space-y-4">
              {/* 1. Requisitos do Cliente + Acabamento Definido (Trancado) */}
              <section
                data-testid="campaign-client-requirements"
                className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#D4AF37]">
                    Requisitos do Cliente
                  </span>
                  <button
                    type="button"
                    data-testid="campaign-toggle-contracts-list-btn"
                    onClick={() => setIsContractsListOpen((prev) => !prev)}
                    className="text-[10.5px] font-semibold text-[#00A2FF] hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    {isContractsListOpen ? 'Ocultar Contratos' : 'Trocar Missão'}
                  </button>
                </div>

                <div>
                  <div className="text-xs font-bold text-white leading-snug">
                    Aplicação: {missionFinish.name} — {envSpec.shortLabel} ({envSpec.areaM2} m²)
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {activeContract.clientName} · {activeContract.clientRole}
                  </div>
                  <p className="text-[10.5px] text-slate-400 leading-relaxed mt-1.5">
                    {activeContract.briefing}
                  </p>
                </div>

                {/* Acabamento Trancado pela Missão (Catálogo Livre bloqueado na Campanha) */}
                <div
                  data-testid="campaign-locked-finish-card"
                  className="p-2.5 rounded-xl bg-slate-950/75 border border-white/10 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg border border-white/25 shrink-0 shadow-inner"
                      style={{ backgroundColor: missionFinish.swatch }}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-white truncate">
                        {missionFinish.name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        Definido pelo cliente · Catálogo livre no Modo Portfólio
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-[10px] font-semibold text-slate-300 shrink-0">
                    <Lock className="w-3 h-3 text-[#D4AF37]" />
                    <span>Trancado</span>
                  </span>
                </div>

                {/* Seletor Expansível de Missões/Contratos */}
                {isContractsListOpen && (
                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    {CAMPAIGN_CONTRACTS.map((contract) => {
                      const cEnv = ENVIRONMENTS_MAP[contract.environmentId];
                      const isUnlocked = nivelProfissional >= contract.requiredLevel;
                      const isSelected = activeContract.id === contract.id;

                      return (
                        <button
                          key={contract.id}
                          type="button"
                          data-testid={`contract-card-${contract.id}`}
                          disabled={!isUnlocked}
                          onClick={() => {
                            onSelectContract(contract);
                            setIsContractsListOpen(false);
                          }}
                          className={`w-full text-left py-2 px-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                            !isUnlocked
                              ? 'bg-slate-950/50 border-white/5 opacity-55 cursor-not-allowed'
                              : isSelected
                              ? 'bg-[#D4AF37]/15 border-[#D4AF37]/70 cursor-pointer'
                              : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/10 cursor-pointer'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-bold text-white truncate">
                              {contract.clientName}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {cEnv.shortLabel} ({cEnv.areaM2} m²)
                            </div>
                          </div>
                          {isUnlocked ? (
                            <span className="text-[10px] font-semibold text-emerald-400 whitespace-nowrap">
                              Nv. 0{contract.requiredLevel}
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-rose-400 flex items-center gap-1 whitespace-nowrap">
                              <Lock className="w-3 h-3" /> Nv. 0{contract.requiredLevel}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 2. Checklist de Etapas (Preparação > Lixamento > Mistura > Aplicação > Cura) */}
              <section
                data-testid="campaign-stage-checklist"
                className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white">
                    Checklist de Etapas
                  </span>
                  <span className="font-epoxi-mono text-[10.5px] font-semibold text-[#00A2FF]">
                    {completedStagesCount}/{checklistStages.length} · {stageProgressPct}%
                  </span>
                </div>

                {/* Barra de Progresso */}
                <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#00A2FF] transition-all duration-300"
                    style={{ width: `${stageProgressPct}%` }}
                  />
                </div>

                <ol className="space-y-1.5">
                  {checklistStages.map((stage, idx) => {
                    const isDone = stage.status === 'done';
                    const isActive = stage.status === 'active';

                    return (
                      <li
                        key={stage.id}
                        data-testid={`campaign-stage-${stage.id}`}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border ${
                          isDone
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : isActive
                            ? 'bg-[#00A2FF]/12 border-[#00A2FF]/45'
                            : 'bg-slate-950/50 border-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : isActive ? (
                            <Clock className="w-3.5 h-3.5 text-[#00A2FF] shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-white truncate">
                              {idx + 1}. {stage.label}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {stage.detail}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                            isDone
                              ? 'text-emerald-300'
                              : isActive
                              ? 'text-[#00A2FF]'
                              : 'text-slate-500'
                          }`}
                        >
                          {isDone ? 'Concluído' : isActive ? 'Em andamento' : 'Pendente'}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {/* 3. Ferramentas Necessárias & Status de Progresso */}
              <section
                data-testid="campaign-contract-budget"
                className="p-3.5 rounded-xl bg-slate-950/75 border border-white/10 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white">
                    Ferramentas Necessárias &amp; Progresso
                  </span>
                  <span className="font-epoxi-mono text-[11px] font-bold text-emerald-400">
                    Qualidade {defectState.payoutPercentage}%
                  </span>
                </div>

                <div className="space-y-1.5">
                  {requiredMissionTools.map((reqTool) => {
                    const owned = purchasedToolIds.includes(reqTool.id);
                    return (
                      <div
                        key={reqTool.id}
                        className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06]"
                      >
                        <span className="text-slate-200 font-medium truncate">
                          {reqTool.label}{' '}
                          <span className="text-slate-500">· {reqTool.role}</span>
                        </span>
                        <span
                          className={`text-[10px] font-bold whitespace-nowrap ${
                            owned ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          {owned ? 'Disponível' : 'Falta na Loja'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                    <span className="text-[10px] text-slate-400 block">Valor do Contrato</span>
                    <span className="font-epoxi-mono font-bold text-white">
                      {formatCurrencyBRL(totalContractValue)}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                    <span className="text-[10px] text-slate-400 block">Repasse Previsto</span>
                    <span className="font-epoxi-mono font-bold text-[#D4AF37]">
                      {formatCurrencyBRL(estimatedPaulaoPayout)}
                    </span>
                  </div>
                </div>

                {defectState.payoutPercentage < 100 && (
                  <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/35 text-[10.5px] text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span>
                      Adquira Rodo Dentado, Rolo Fura-Bolhas e Sapato de Prego na aba{' '}
                      <strong>Ferramentas</strong> para atingir 100% de pagamento.
                    </span>
                  </div>
                )}

                {/* Botões de Ação Bem Delimitados */}
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="campaign-measure-laser-btn"
                      onClick={() => onStartMeasurement('laser_meter')}
                      className={`py-2 px-2.5 rounded-xl font-semibold text-[11px] flex items-center justify-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                        measurementMode === 'laser_meter'
                          ? 'bg-rose-600 text-white border-rose-300'
                          : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 border-white/12'
                      }`}
                    >
                      <Ruler className="w-3.5 h-3.5 text-rose-400" />
                      <span>Medir Laser</span>
                    </button>

                    <button
                      type="button"
                      data-testid="campaign-measure-tape-btn"
                      onClick={() => onStartMeasurement('tape_measure')}
                      className={`py-2 px-2.5 rounded-xl font-semibold text-[11px] flex items-center justify-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                        measurementMode === 'tape_measure'
                          ? 'bg-[#D4AF37] text-slate-950 border-amber-200'
                          : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 border-white/12'
                      }`}
                    >
                      <Ruler className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Medir Fita</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="campaign-start-work-btn"
                      onClick={onStartContractWork}
                      className="py-2.5 px-3 rounded-xl bg-[#00A2FF] hover:bg-[#1bb0ff] text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Iniciar Obra</span>
                    </button>

                    <button
                      type="button"
                      data-testid="campaign-finish-work-btn"
                      onClick={onFinishContractWork}
                      className={`py-2.5 px-3 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        contractInProgress
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-emerald-600/80 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Entregar ({defectState.payoutPercentage}%)</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* =====================================================================
              ABA 2: LOJA DE FERRAMENTAS E EPIs
             ===================================================================== */}
          {activeTab === 'store' && (
            <div data-testid="campaign-store-view" className="space-y-3">
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">Saldo Disponível</span>
                  <span className="font-epoxi-mono text-sm font-bold text-emerald-400">
                    {formatCurrencyBRL(dinheiro)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">Prestígio</span>
                  <span className="text-xs font-bold text-[#D4AF37]">
                    Nível 0{nivelProfissional} · {tituloProfissional}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                {WORK_TOOLS_LIST.map((item) => {
                  const reqLevel = TOOL_REQUIRED_LEVEL[item.id] ?? 1;
                  const isUnlocked = isToolUnlockedForLevel(item.id, nivelProfissional);
                  const isOwned = purchasedToolIds.includes(item.id);

                  const isEquipped =
                    (item.toolType && currentTool === item.toolType) ||
                    (item.epiType === 'boots' && isSpikedShoesEquipped) ||
                    (item.epiType === 'kneepads' && isKneePadsEquipped) ||
                    (item.epiType === 'paintersuit' && isPainterSuitEquipped);

                  const handleEquipToggle = () => {
                    if (item.toolType) {
                      onSelectTool(isEquipped ? 'none' : item.toolType);
                    } else if (item.epiType === 'boots') {
                      onToggleSpikedShoes(!isSpikedShoesEquipped);
                    } else if (item.epiType === 'kneepads') {
                      onToggleKneePads(!isKneePadsEquipped);
                    } else if (item.epiType === 'paintersuit') {
                      onTogglePainterSuit(!isPainterSuitEquipped);
                    }
                  };

                  return (
                    <div
                      key={item.id}
                      data-testid={`campaign-store-item-${item.id}`}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                        !isUnlocked
                          ? 'bg-slate-950/45 border-white/[0.06] opacity-60'
                          : isOwned
                          ? 'bg-emerald-950/25 border-emerald-500/35'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm leading-none">{item.icon}</span>
                          <span className="font-bold text-white text-[11px] truncate">
                            {item.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                          <span className="font-epoxi-mono font-bold text-[#D4AF37]">
                            {formatCurrencyBRL(item.price)}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-400">Nível 0{reqLevel}</span>
                        </div>
                      </div>

                      <div className="flex-shrink-0">
                        {!isUnlocked ? (
                          <span className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-rose-500/30 text-rose-400 font-bold text-[10px] flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            <span>Nv. 0{reqLevel}</span>
                          </span>
                        ) : !isOwned ? (
                          <button
                            type="button"
                            data-testid={`campaign-buy-${item.id}`}
                            onClick={() => onBuyTool(item.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-amber-400 text-slate-950 font-bold text-[10.5px] transition-colors cursor-pointer"
                          >
                            Comprar
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid={`campaign-equip-${item.id}`}
                            onClick={handleEquipToggle}
                            className={`px-3 py-1.5 rounded-lg font-bold text-[10.5px] transition-colors cursor-pointer ${
                              isEquipped
                                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            }`}
                          >
                            {isEquipped ? 'Remover' : 'Equipar'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =====================================================================
              ABA 3: CARTEIRA / DÍVIDA E CARREIRA
             ===================================================================== */}
          {activeTab === 'wallet' && (
            <div data-testid="campaign-wallet-view" className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-white/[0.04] border border-emerald-500/35">
                  <span className="text-[10px] text-slate-400 block">Saldo na Carteira</span>
                  <span
                    data-testid="wallet-balance-value"
                    className="font-epoxi-mono text-base font-bold text-emerald-400 mt-0.5 block"
                  >
                    {formatCurrencyBRL(dinheiro)}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Obras entregues: {completedContractsCount}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.04] border border-rose-500/35">
                  <span className="text-[10px] text-slate-400 block">Dívida c/ o Toad</span>
                  <span
                    data-testid="wallet-debt-value"
                    className={`font-epoxi-mono text-base font-bold mt-0.5 block ${
                      dividaToad === 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatCurrencyBRL(dividaToad)}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {dividaToad === 0 ? '100% Quitada' : `Quitado: ${debtPaidRatio}%`}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#D4AF37] flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-[#D4AF37]" />
                    <span>Financiamento — Banco Cogumelo</span>
                  </span>
                  <span className="font-epoxi-mono text-[10.5px] font-bold text-slate-300">
                    {debtPaidRatio}%
                  </span>
                </div>

                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${debtPaidRatio}%` }}
                  />
                </div>

                {dividaToad > 0 ? (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      data-testid="pay-toad-installment-btn"
                      disabled={dinheiro <= 0}
                      onClick={() => onPayToadDebt(150)}
                      className={`py-2 px-3 rounded-xl font-bold text-[10.5px] transition-colors ${
                        dinheiro > 0
                          ? 'bg-[#D4AF37] hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Amortizar (R$ 150)
                    </button>

                    <button
                      type="button"
                      data-testid="pay-toad-full-btn"
                      disabled={dinheiro < dividaToad}
                      onClick={() => onPayToadDebt(dividaToad)}
                      className={`py-2 px-3 rounded-xl font-bold text-[10.5px] transition-colors ${
                        dinheiro >= dividaToad
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Quitar ({formatCurrencyBRL(dividaToad)})
                    </button>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-400/40 text-emerald-200 font-semibold text-[11px] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Empréstimo 100% quitado!</span>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#00A2FF] flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4" />
                    <span>Evolução Profissional</span>
                  </span>
                  <span className="font-epoxi-mono text-[10.5px] font-bold text-[#D4AF37]">
                    {experiencia} XP
                  </span>
                </div>

                <ul className="space-y-1.5 text-[10.5px] text-slate-300">
                  <li className="flex items-center justify-between">
                    <span>Nível 01 · Aprendiz</span>
                    <span className="text-emerald-400 font-semibold">Ativo</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Nível 02 · Aplicador Autônomo</span>
                    <span className={nivelProfissional >= 2 ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                      {nivelProfissional >= 2 ? 'Desbloqueado' : '30 XP'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Nível 03 · Engenheiro Mestre</span>
                    <span className={nivelProfissional >= 3 ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                      {nivelProfissional >= 3 ? 'Desbloqueado' : '90 XP'}
                    </span>
                  </li>
                </ul>

                <button
                  type="button"
                  data-testid="replay-toad-cutscene-btn"
                  onClick={onOpenToadCutscene}
                  className="w-full mt-1 py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 border border-white/12 font-semibold text-[10.5px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Rever Contrato do Banco Cogumelo</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
