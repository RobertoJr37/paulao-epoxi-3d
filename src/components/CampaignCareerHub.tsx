import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  BatteryFull,
  Briefcase,
  CheckCircle2,
  Coins,
  Info,
  Lock,
  MessageCircle,
  MessageSquare,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Signal,
  Smartphone,
  Star,
  Store,
  Trophy,
  Wifi,
  X,
} from 'lucide-react';
import {
  CAMPAIGN_CONTRACTS_V2,
  CAMPAIGN_UPGRADES_V2,
  canAcceptContract,
  deriveCampaignStats,
  formatCampaignBRL,
  getCampaignClientReaction,
  isContractCompleted,
  isContractUnlocked,
  type CampaignCareerStateV2,
  type CampaignContractV2,
  type CampaignUpgradeId,
  type CampaignUpgradeSpec,
} from '../utils/campaignV2';
import { useGamepadMenuNavigation } from '../utils/useGamepadMenuNavigation';
import {
  CampaignClientAvatar,
  CampaignClientPortraitModal,
  ShopCatalogItemVisual,
} from './CampaignClientAvatar';

export interface CampaignCareerHubProps {
  careerState: CampaignCareerStateV2;
  activeJobContractId: string | null;
  onAcceptContract: (contract: CampaignContractV2) => void;
  onResumeActiveJob: () => void;
  onBuyUpgrade: (upgradeId: CampaignUpgradeId) => void;
  onReplayPrologue: () => void;
  onResetCareer: () => void;
  onBackToMainMenu: () => void;
}

type ShopCategoryFilter = 'Todos' | CampaignUpgradeSpec['category'];

const SHOP_CATEGORIES: ShopCategoryFilter[] = [
  'Todos',
  'Medição',
  'Aplicação',
  'Qualidade',
  'Acabamento',
];

function formatPhoneClock(date: Date): string {
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

let hasAcceptedInitialContractIn3D = false;

export const CampaignCareerHub: React.FC<CampaignCareerHubProps> = ({
  careerState,
  activeJobContractId,
  onAcceptContract,
  onResumeActiveJob,
  onBuyUpgrade,
  onReplayPrologue,
  onResetCareer,
  onBackToMainMenu,
}) => {
  const [activeTab, setActiveTab] = useState<'contracts' | 'shop'>('contracts');
  const [shopCategory, setShopCategory] = useState<ShopCategoryFilter>('Todos');
  const [inspectedUpgradeId, setInspectedUpgradeId] = useState<CampaignUpgradeId | null>(null);
  const [previewClientContractId, setPreviewClientContractId] = useState<string | null>(null);
  const [phoneClock, setPhoneClock] = useState<string>(() => formatPhoneClock(new Date()));
  const [selectedContractId, setSelectedContractId] = useState<string>(() => {
    if (activeJobContractId) return activeJobContractId;
    const stats = deriveCampaignStats(careerState);
    return stats.nextContractId ?? CAMPAIGN_CONTRACTS_V2[0].id;
  });
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [optionsMenuOpen, setOptionsMenuOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const optionsMenuRef = useRef<HTMLDivElement>(null);

  const isInitialContractUnstarted = useMemo(() => {
    const firstContractId = CAMPAIGN_CONTRACTS_V2[0].id;
    const firstRec = careerState.contractRecords[firstContractId];
    const hasAnyFirstContractHistory =
      (firstRec?.completionsCount ?? 0) > 0 ||
      (firstRec?.bestStars ?? 0) > 0 ||
      (firstRec?.bestOverallScore ?? 0) > 0;
    return (
      careerState.totalJobsDelivered === 0 &&
      careerState.cashBRL === 0 &&
      careerState.unlockedUpgradeIds.length === 0 &&
      !hasAnyFirstContractHistory
    );
  }, [careerState]);

  const [initialContractAccepted, setInitialContractAccepted] = useState<boolean>(() =>
    isInitialContractUnstarted ? hasAcceptedInitialContractIn3D : true
  );

  useEffect(() => {
    if (!careerState.prologueSeen) {
      hasAcceptedInitialContractIn3D = false;
      setInitialContractAccepted(false);
    } else if (!isInitialContractUnstarted) {
      hasAcceptedInitialContractIn3D = true;
      setInitialContractAccepted(true);
    }
  }, [careerState.prologueSeen, isInitialContractUnstarted]);

  const effectiveActiveJobContractId = useMemo(() => {
    if (!activeJobContractId) return null;
    if (
      activeJobContractId === CAMPAIGN_CONTRACTS_V2[0].id &&
      isInitialContractUnstarted &&
      !initialContractAccepted
    ) {
      return null;
    }
    return activeJobContractId;
  }, [activeJobContractId, isInitialContractUnstarted, initialContractAccepted]);

  const activeJobContract = useMemo(
    () =>
      effectiveActiveJobContractId
        ? CAMPAIGN_CONTRACTS_V2.find((c) => c.id === effectiveActiveJobContractId) ?? null
        : null,
    [effectiveActiveJobContractId]
  );
  const validActiveJobContractId = activeJobContract?.id ?? null;

  useEffect(() => {
    const updateClock = () => setPhoneClock(formatPhoneClock(new Date()));
    const intervalId = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!optionsMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        optionsMenuRef.current &&
        !optionsMenuRef.current.contains(event.target as Node)
      ) {
        setOptionsMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOptionsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [optionsMenuOpen]);

  const stats = useMemo(() => deriveCampaignStats(careerState), [careerState]);

  const selectedContract = useMemo(
    () =>
      CAMPAIGN_CONTRACTS_V2.find((c) => c.id === selectedContractId) ??
      CAMPAIGN_CONTRACTS_V2[0],
    [selectedContractId]
  );

  const selectedEligibility = useMemo(
    () => canAcceptContract(careerState, selectedContract),
    [careerState, selectedContract]
  );

  const selectedRecord = careerState.contractRecords[selectedContract.id];
  const selectedUnlocked = isContractUnlocked(careerState, selectedContract.id);
  const selectedCompleted = isContractCompleted(careerState, selectedContract.id);
  const selectedHasRequiredUpgrade =
    !selectedContract.requiredUpgradeId ||
    careerState.unlockedUpgradeIds.includes(selectedContract.requiredUpgradeId);
  const isSelectedActiveJob = validActiveJobContractId === selectedContract.id;

  const selectedReaction = useMemo(
    () =>
      getCampaignClientReaction({
        contract: selectedContract,
        record: selectedRecord,
        isUnlocked: selectedUnlocked,
        isActiveJob: isSelectedActiveJob,
        hasRequiredUpgrade: selectedHasRequiredUpgrade,
      }),
    [
      selectedContract,
      selectedRecord,
      selectedUnlocked,
      isSelectedActiveJob,
      selectedHasRequiredUpgrade,
    ]
  );

  const previewClientContract = useMemo(
    () =>
      previewClientContractId
        ? CAMPAIGN_CONTRACTS_V2.find((c) => c.id === previewClientContractId) ?? null
        : null,
    [previewClientContractId]
  );

  const previewClientReaction = useMemo(() => {
    if (!previewClientContract) return null;
    const unlocked = isContractUnlocked(careerState, previewClientContract.id);
    const hasReq =
      !previewClientContract.requiredUpgradeId ||
      careerState.unlockedUpgradeIds.includes(previewClientContract.requiredUpgradeId);
    return getCampaignClientReaction({
      contract: previewClientContract,
      record: careerState.contractRecords[previewClientContract.id],
      isUnlocked: unlocked,
      isActiveJob: validActiveJobContractId === previewClientContract.id,
      hasRequiredUpgrade: hasReq,
    });
  }, [previewClientContract, careerState, validActiveJobContractId]);

  const filteredUpgrades = useMemo(
    () =>
      shopCategory === 'Todos'
        ? CAMPAIGN_UPGRADES_V2
        : CAMPAIGN_UPGRADES_V2.filter((u) => u.category === shopCategory),
    [shopCategory]
  );

  const inspectedUpgrade = useMemo(
    () =>
      inspectedUpgradeId
        ? CAMPAIGN_UPGRADES_V2.find((u) => u.id === inspectedUpgradeId) ?? null
        : null,
    [inspectedUpgradeId]
  );

  useEffect(() => {
    if (!inspectedUpgradeId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setInspectedUpgradeId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [inspectedUpgradeId]);

  const modalLayerKey = previewClientContract
    ? `portrait-${previewClientContract.id}`
    : inspectedUpgrade
      ? `catalog-detail-${inspectedUpgrade.id}`
      : confirmingReset
        ? 'reset'
        : `main-${activeTab}-${shopCategory}`;

  useGamepadMenuNavigation({
    enabled: true,
    containerRef,
    onBack: () => {
      if (previewClientContractId) {
        setPreviewClientContractId(null);
        return;
      }
      if (inspectedUpgradeId) {
        setInspectedUpgradeId(null);
        return;
      }
      if (optionsMenuOpen) {
        setOptionsMenuOpen(false);
        return;
      }
      if (confirmingReset) {
        setConfirmingReset(false);
        return;
      }
      if (validActiveJobContractId) {
        onResumeActiveJob();
      } else {
        onBackToMainMenu();
      }
    },
    allowStartAsBack: true,
    focusResetKey: `career-hub-${modalLayerKey}`,
  });

  const reactionTextTone =
    selectedReaction.tone === 'positive'
      ? 'text-emerald-300'
      : selectedReaction.tone === 'warning'
        ? 'text-amber-300'
        : selectedReaction.tone === 'locked'
          ? 'text-slate-400'
          : 'text-sky-300';

  const phoneNotificationLabel = validActiveJobContractId
    ? 'Obra ativa'
    : stats.nextContractId
      ? 'Nova Proposta'
      : 'Tudo em dia';

  return (
    <div
      ref={containerRef}
      data-testid="campaign-career-hub"
      className="fixed inset-0 z-[105] flex items-center justify-center p-2 sm:p-4 bg-slate-950/92 overflow-y-auto"
    >
      {/* Moldura externa de smartphone (ampla e legível para desktop/mobile) */}
      <div
        data-testid="career-hub-phone-frame"
        className="relative w-full max-w-[66rem] rounded-[2rem] bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 p-2 sm:p-2.5 border border-slate-600/80 ring-1 ring-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.78)]"
      >
        {/* Botões laterais discretos da carcaça */}
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-24 w-[3px] h-10 rounded-l bg-slate-600/90"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-36 w-[3px] h-10 rounded-l bg-slate-600/90"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -right-[3px] top-28 w-[3px] h-14 rounded-r bg-slate-600/90"
        />

        {/* Tela interna do aparelho */}
        <div className="w-full rounded-[1.45rem] bg-slate-950 border border-slate-800/90 overflow-hidden flex flex-col max-h-[90vh]">
          {/* Barra de Status do Smartphone */}
          <div
            data-testid="career-hub-phone-status-bar"
            className="shrink-0 px-4 sm:px-5 py-1.5 bg-slate-950 border-b border-slate-800/85 flex items-center justify-between gap-3 text-[11px] font-semibold text-slate-300 select-none"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-bold text-slate-100 tabular-nums">{phoneClock}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span
                className={`inline-flex items-center gap-1 truncate ${
                  validActiveJobContractId
                    ? 'text-emerald-300/95'
                    : stats.nextContractId
                      ? 'px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/40 text-[10px] font-extrabold uppercase tracking-wider'
                      : 'text-emerald-300/95'
                }`}
              >
                <MessageCircle className="w-3 h-3 shrink-0" />
                <span className="truncate">{phoneNotificationLabel}</span>
              </span>
            </div>

            {/* Alto-falante / câmera frontal minimalista */}
            <div
              aria-hidden="true"
              className="hidden sm:flex items-center gap-2 px-3 py-0.5 rounded-full bg-slate-900 border border-slate-800/90"
            >
              <span className="w-10 h-1 rounded-full bg-slate-700/80" />
              <span className="w-2 h-2 rounded-full bg-slate-800 ring-1 ring-slate-600/80" />
            </div>

            <div className="flex items-center gap-2 text-slate-300 shrink-0 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Signal className="w-3.5 h-3.5 text-slate-200" />
                <span className="text-[10px] font-bold tracking-tight text-slate-300">4G</span>
              </span>
              <Wifi className="w-3.5 h-3.5 text-slate-200" />
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <span className="text-[10.5px] font-bold text-slate-200">88%</span>
                <BatteryFull className="w-4 h-4 text-emerald-400" />
              </span>
            </div>
          </div>

          {/* Cabeçalho Superior: Escritório / Celular do Paulão + Métricas */}
          <header className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400 shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                Central de Carreira · Epóxi Pro
              </div>
              <h1 className="text-base sm:text-lg font-extrabold text-white truncate">
                Celular &amp; Escritório do Paulão
              </h1>
            </div>
          </div>

          {/* Barra de Status da Empresa */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <div
              data-testid="career-hub-cash"
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/35 flex items-center gap-1.5"
            >
              <Coins className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-400">Caixa:</span>
              <strong className="text-emerald-300 font-extrabold tabular-nums">
                {formatCampaignBRL(careerState.cashBRL)}
              </strong>
            </div>

            <div
              data-testid="career-hub-reputation"
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-400/35 flex items-center gap-1.5"
            >
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span className="text-slate-400">Reputação:</span>
              <strong className="text-amber-300 font-extrabold tabular-nums">
                {stats.reputationStars.toFixed(1).replace('.', ',')} / 5,0
              </strong>
            </div>

            <div
              data-testid="career-hub-tier"
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-sky-400/35 flex items-center gap-1.5"
            >
              <Trophy className="w-3.5 h-3.5 text-sky-400" />
              <strong className="text-sky-200 font-bold">{stats.tier.title}</strong>
              <span className="text-slate-400 tabular-nums">
                ({stats.completedUniqueCount}/{stats.totalContractsCount})
              </span>
            </div>
          </div>
        </header>

        {/* Barra de Abas e Ações Rápidas */}
        <div className="relative px-5 py-2.5 bg-slate-900/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="career-tab-contracts"
              onClick={() => setActiveTab('contracts')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer border min-h-[38px] ${
                activeTab === 'contracts'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Conversas ({stats.completedUniqueCount}/{stats.totalContractsCount})</span>
            </button>

            <button
              type="button"
              data-testid="career-tab-shop"
              onClick={() => setActiveTab('shop')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer border min-h-[38px] ${
                activeTab === 'shop'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>
                Catálogo da Loja ({careerState.unlockedUpgradeIds.length}/
                {CAMPAIGN_UPGRADES_V2.length})
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {validActiveJobContractId && (
              <button
                type="button"
                data-testid="career-resume-job-btn"
                onClick={onResumeActiveJob}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer min-h-[38px]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Voltar para Obra Atual</span>
              </button>
            )}

            <div ref={optionsMenuRef} className="relative">
              <button
                type="button"
                data-testid="career-options-menu-btn"
                aria-expanded={optionsMenuOpen}
                aria-haspopup="menu"
                onClick={() => setOptionsMenuOpen((prev) => !prev)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer min-h-[38px] ${
                  optionsMenuOpen
                    ? 'bg-slate-800 text-white border-slate-600'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Opções</span>
              </button>

              {optionsMenuOpen && (
                <div
                  role="menu"
                  data-testid="career-options-dropdown"
                  className="absolute right-0 top-full mt-1.5 w-48 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 z-30 flex flex-col gap-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOptionsMenuOpen(false);
                      onReplayPrologue();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Rever Prólogo
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    data-testid="career-reset-btn"
                    onClick={() => {
                      setOptionsMenuOpen(false);
                      setConfirmingReset(true);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-slate-200 hover:bg-rose-950/60 hover:text-rose-200 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Reiniciar</span>
                  </button>

                  <div className="my-0.5 border-t border-slate-800" />

                  <button
                    type="button"
                    role="menuitem"
                    data-testid="career-back-menu-btn"
                    onClick={() => {
                      setOptionsMenuOpen(false);
                      onBackToMainMenu();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold text-slate-100 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                    <span>Menu Inicial</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Corpo Principal */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 epoxi-scroll">
          {activeTab === 'contracts' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Lista de Conversas WhatsApp / Contratos (Esquerda) */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Conversas · Clientes do Bairro
                  </span>
                  <span className="text-[11px] text-slate-500">Toque na foto para ampliar</span>
                </div>

                {CAMPAIGN_CONTRACTS_V2.map((contract) => {
                  const unlocked = isContractUnlocked(careerState, contract.id);
                  const completed = isContractCompleted(careerState, contract.id);
                  const rec = careerState.contractRecords[contract.id];
                  const isSelected = contract.id === selectedContract.id;
                  const isActiveJob = validActiveJobContractId === contract.id;
                  const hasReq =
                    !contract.requiredUpgradeId ||
                    careerState.unlockedUpgradeIds.includes(contract.requiredUpgradeId);
                  const reaction = getCampaignClientReaction({
                    contract,
                    record: rec,
                    isUnlocked: unlocked,
                    isActiveJob,
                    hasRequiredUpgrade: hasReq,
                  });
                  const previewText = unlocked
                    ? contract.messagePreview
                    : contract.lockedPreview ??
                      '🔒 Conclua o contrato anterior para desbloquear novos clientes no bairro.';

                  return (
                    <div
                      key={contract.id}
                      data-testid={`contract-card-${contract.id}`}
                      className={`w-full p-3 rounded-xl border transition-colors flex items-start gap-3 ${
                        isSelected
                          ? 'bg-slate-900 border-emerald-400/75'
                          : unlocked
                            ? 'bg-slate-900/55 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
                            : 'bg-slate-950/80 border-slate-800/70 opacity-80'
                      }`}
                    >
                      <CampaignClientAvatar
                        contract={contract}
                        size="md"
                        locked={!unlocked}
                        completed={completed}
                        onClick={() => setPreviewClientContractId(contract.id)}
                      />

                      <button
                        type="button"
                        onClick={() => setSelectedContractId(contract.id)}
                        className="min-w-0 flex-1 text-left cursor-pointer focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-white truncate">
                            {contract.order}. {contract.clientName}
                          </span>
                          <span
                            className={`shrink-0 tabular-nums ${
                              isActiveJob
                                ? 'text-[10.5px] font-semibold text-emerald-300'
                                : completed
                                  ? 'text-[10.5px] font-semibold text-amber-300'
                                  : unlocked
                                    ? 'inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/40 text-[10px] font-extrabold uppercase tracking-wider'
                                    : 'text-[10.5px] font-semibold text-slate-500'
                            }`}
                          >
                            {isActiveJob
                              ? 'Em andamento'
                              : completed
                                ? `★ ${(rec?.bestStars ?? 0).toFixed(1).replace('.', ',')}`
                                : unlocked
                                  ? 'Nova Proposta'
                                  : 'Bloqueado'}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {reaction.label}
                        </div>

                        <p
                          className={`text-[11px] line-clamp-1 mt-1 ${
                            unlocked ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          {previewText}
                        </p>

                        <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums">
                          <span className="text-slate-400 truncate pr-2">
                            {unlocked
                              ? `${contract.shortTitle} · ${contract.environmentLabel}`
                              : `Contrato 0${contract.order} · Requisito pendente`}
                          </span>
                          <span className="font-bold text-emerald-400 shrink-0">
                            {unlocked ? `${formatCampaignBRL(contract.basePayoutBRL)}+` : '🔒'}
                          </span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Detalhe da Conversa / Ordem de Serviço (Direita) */}
              <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
                <div className="space-y-4">
                  {/* Cabeçalho estilo perfil de conversa WhatsApp */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-slate-800">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <CampaignClientAvatar
                        contract={selectedContract}
                        size="lg"
                        locked={!selectedUnlocked}
                        completed={selectedCompleted}
                        showZoomCue={selectedUnlocked}
                        onClick={() => setPreviewClientContractId(selectedContract.id)}
                      />

                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-400 truncate">
                          {selectedUnlocked
                            ? `Contrato 0${selectedContract.order} · ${selectedContract.clientRoleLabel}`
                            : `Contrato 0${selectedContract.order} · Contato bloqueado`}
                        </div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-white leading-tight mt-0.5">
                          {selectedContract.clientName}
                        </h2>
                        {selectedUnlocked && (
                          <p className="text-xs text-slate-300 mt-0.5 truncate">
                            Recado:{' '}
                            <span className="text-slate-400">
                              {selectedContract.clientStatusText}
                            </span>
                          </p>
                        )}
                        <div className={`text-[11.5px] font-bold mt-1 ${reactionTextTone}`}>
                          {selectedReaction.label}
                        </div>
                      </div>
                    </div>

                    {selectedUnlocked && (
                      <div className="text-right tabular-nums shrink-0">
                        <div className="text-[11px] text-slate-400">Orçamento previsto</div>
                        <div className="text-lg font-extrabold text-emerald-400">
                          {formatCampaignBRL(selectedContract.basePayoutBRL)}
                        </div>
                        <div className="text-[11px] text-amber-300">
                          + até {formatCampaignBRL(selectedContract.maxExcellenceBonusBRL)} bônus
                        </div>
                      </div>
                    )}
                  </div>

                  {!selectedUnlocked ? (
                    <div
                      data-testid="locked-contract-details"
                      className="rounded-xl bg-slate-950/90 border border-slate-800 p-5 flex flex-col items-center text-center justify-center space-y-3 min-h-[220px]"
                    >
                      <div className="w-11 h-11 rounded-full bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300">
                        <Lock className="w-5 h-5" />
                      </div>
                      <div className="space-y-1.5 max-w-md">
                        <h3 className="text-sm font-extrabold text-white">
                          Conversa ainda bloqueada
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {selectedContract.lockedPreview ??
                            '🔒 Conclua o contrato anterior para desbloquear novos clientes no bairro.'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Balão de Mensagem do Cliente */}
                      <div className="rounded-xl rounded-tl-sm bg-slate-950 border border-slate-800 p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <strong className="text-emerald-300 font-bold">
                            {selectedContract.title}
                          </strong>
                          <span className="text-slate-500">
                            {selectedContract.receivedTimeLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          “{selectedContract.clientBriefing}”
                        </p>
                      </div>

                      {/* Ficha Técnica do Contrato */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800">
                          <div className="text-[10.5px] text-slate-400 uppercase font-semibold">
                            Ambiente &amp; Base
                          </div>
                          <div className="font-bold text-white mt-1">
                            {selectedContract.environmentLabel}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {selectedContract.substrateLabel}
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800">
                          <div className="text-[10.5px] text-slate-400 uppercase font-semibold">
                            Acabamento Pedido
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className="w-3.5 h-3.5 rounded border border-white/30 shrink-0"
                              style={{ backgroundColor: selectedContract.finishSwatch }}
                            />
                            <span className="font-bold text-white truncate">
                              {selectedContract.finishLabel}
                            </span>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 col-span-2 sm:col-span-1 tabular-nums">
                          <div className="text-[10.5px] text-slate-400 uppercase font-semibold">
                            Referência 2:1
                          </div>
                          {(selectedRecord?.completionsCount ?? 0) > 0 ? (
                            <>
                              <div className="font-bold text-sky-300 mt-1">
                                ~{selectedContract.estimatedResinTotalKg.toFixed(1).replace('.', ',')} kg
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {selectedContract.expectedBatches} batida(s) · 1,2 kg/m²
                              </div>
                            </>
                          ) : (
                            <>
                              <div
                                className="font-bold text-amber-300 mt-1"
                                style={{
                                  fontFamily:
                                    'inherit, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"',
                                }}
                              >
                                Aguardando medição na obra 📏
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Rend.: 1,2 kg/m² na proporção 2:1 (meça com a trena no 3D)
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Checklist Técnico do Briefing */}
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Pontos-chave avaliados na entrega
                        </div>
                        <ul className="space-y-1.5 text-xs text-slate-300">
                          {selectedContract.technicalHighlights.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Histórico caso já concluído */}
                      {selectedRecord && selectedRecord.completionsCount > 0 && (
                        <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/35 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                          <span className="text-emerald-300 font-bold flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              Obra concluída {selectedRecord.completionsCount}x · Melhor nota:{' '}
                              {selectedRecord.bestStars.toFixed(1).replace('.', ',')} ★ (
                              {selectedRecord.bestOverallScore}%)
                            </span>
                          </span>
                          <span className="text-slate-300">
                            Repetir obra rende 75% para reforçar o caixa
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Botão de Ação do Contrato */}
                <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {!selectedEligibility.allowed ? (
                    <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-amber-500/40 text-xs">
                      <div className="flex items-center gap-2 text-amber-300 font-semibold">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>{selectedEligibility.reason}</span>
                      </div>
                      {selectedContract.requiredUpgradeId && (
                        <button
                          type="button"
                          onClick={() => {
                            setShopCategory('Todos');
                            setActiveTab('shop');
                          }}
                          className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shrink-0 cursor-pointer min-h-[38px]"
                        >
                          Abrir Catálogo da Loja
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            data-testid="contract-proposal-status"
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-extrabold uppercase tracking-wider border ${
                              isSelectedActiveJob
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                                : 'bg-amber-500/15 text-amber-300 border-amber-400/40'
                            }`}
                          >
                            {isSelectedActiveJob ? 'Em andamento' : 'Nova Proposta'}
                          </span>
                          {selectedCompleted && !isSelectedActiveJob && (
                            <span className="text-[11px] font-semibold text-emerald-300">
                              Repetição disponível
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {isSelectedActiveJob
                            ? 'Você já está com esta obra aberta no ambiente 3D.'
                            : 'Ao aceitar, você entra direto no ambiente 3D preparado para este cliente.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="accept-selected-contract-btn"
                        data-gp-autofocus="true"
                        onClick={() => {
                          if (isSelectedActiveJob) {
                            onResumeActiveJob();
                          } else {
                            hasAcceptedInitialContractIn3D = true;
                            setInitialContractAccepted(true);
                            onAcceptContract(selectedContract);
                          }
                        }}
                        className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 min-h-[44px]"
                      >
                        <Briefcase className="w-4 h-4" />
                        <span>
                          {isSelectedActiveJob
                            ? 'CONTINUAR OBRA 3D'
                            : selectedCompleted
                              ? 'Repetir Obra no 3D'
                              : '✓ ACEITAR SERVIÇO E IR PRA OBRA'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Aba 2: Catálogo Comercial estilo WhatsApp Business */
            <div data-testid="whatsapp-business-catalog" className="space-y-4">
              {/* Cabeçalho Comercial WhatsApp Business */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/15 border-2 border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0">
                    <Store className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="text-base font-extrabold text-white">
                        EpóxiPro Supply
                      </h2>
                      <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-[11px] font-semibold text-emerald-300">
                        Conta Comercial
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Catálogo online de equipamentos e upgrades profissionais para obras 3D.
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Entrega imediata na Caixa de Ferramentas e Bancada · Toque em um item para ver a utilidade técnica
                    </p>
                  </div>
                </div>

                <div className="sm:text-right shrink-0 p-3 rounded-xl bg-slate-950 border border-emerald-500/35 tabular-nums">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Saldo em caixa
                  </div>
                  <div className="text-lg font-extrabold text-emerald-300 leading-tight mt-0.5">
                    {formatCampaignBRL(careerState.cashBRL)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {careerState.unlockedUpgradeIds.length} de {CAMPAIGN_UPGRADES_V2.length} ativos na empresa
                  </div>
                </div>
              </div>

              {/* Filtros de Categoria do Catálogo */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {SHOP_CATEGORIES.map((category) => {
                    const isActive = shopCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setShopCategory(category)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border min-h-[34px] ${
                          isActive
                            ? 'bg-slate-100 text-slate-950 border-white'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-slate-400">
                  No Simulador Livre todos os itens seguem liberados.
                </span>
              </div>

              {/* Grade de Produtos do Catálogo */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredUpgrades.map((upgrade, index) => {
                  const isOwned = careerState.unlockedUpgradeIds.includes(upgrade.id);
                  const canAfford = careerState.cashBRL >= upgrade.priceBRL;
                  const missingBRL = Math.max(0, upgrade.priceBRL - careerState.cashBRL);

                  return (
                    <article
                      key={upgrade.id}
                      data-testid={`upgrade-card-${upgrade.id}`}
                      className={`p-4 rounded-2xl border flex flex-col justify-between gap-3.5 transition-colors ${
                        isOwned
                          ? 'bg-emerald-950/20 border-emerald-500/45'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {/* Área clicável superior do card abre detalhe técnico */}
                      <div className="space-y-3">
                        <button
                          type="button"
                          onClick={() => setInspectedUpgradeId(upgrade.id)}
                          data-testid={`inspect-upgrade-card-${upgrade.id}`}
                          className="w-full text-left flex items-start gap-3.5 cursor-pointer group focus:outline-none"
                        >
                          <ShopCatalogItemVisual
                            upgradeId={upgrade.id}
                            catalogCode={upgrade.catalogCode}
                            itemName={upgrade.name}
                            owned={isOwned}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-slate-400 font-semibold">
                                {upgrade.catalogCode} · {upgrade.category}
                              </span>
                              <span
                                className={`font-extrabold tabular-nums ${
                                  isOwned ? 'text-emerald-300' : 'text-amber-300 text-sm'
                                }`}
                              >
                                {isOwned ? 'Adquirido' : formatCampaignBRL(upgrade.priceBRL)}
                              </span>
                            </div>

                            <h3 className="text-sm font-extrabold text-white group-hover:text-emerald-300 transition-colors mt-0.5 leading-snug">
                              {upgrade.name}
                            </h3>

                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                              {upgrade.gameplayEffect}
                            </p>
                          </div>
                        </button>

                        {/* Status claro e requisito/indicação */}
                        <div className="pt-2.5 border-t border-slate-800/90 space-y-1 text-[11.5px]">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-bold flex items-center gap-1.5 ${
                                isOwned
                                  ? 'text-emerald-300'
                                  : canAfford
                                    ? 'text-emerald-300'
                                    : 'text-amber-300'
                              }`}
                            >
                              {isOwned ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>Adquirido e ativo nas obras</span>
                                </>
                              ) : canAfford ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>Disponível para compra</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3.5 h-3.5 shrink-0" />
                                  <span className="tabular-nums">
                                    Faltam {formatCampaignBRL(missingBRL)} no caixa
                                  </span>
                                </>
                              )}
                            </span>

                            <button
                              type="button"
                              data-testid={`detail-upgrade-btn-${upgrade.id}`}
                              onClick={() => setInspectedUpgradeId(upgrade.id)}
                              className="text-[11px] font-bold text-sky-300 hover:text-sky-200 flex items-center gap-1 cursor-pointer shrink-0 py-1 px-1.5 rounded-lg hover:bg-slate-800 transition-colors"
                            >
                              <Info className="w-3.5 h-3.5" />
                              <span>Utilidade técnica</span>
                            </button>
                          </div>

                          <div className="text-[11px] text-slate-400">
                            {upgrade.requirementLabel}
                          </div>
                        </div>
                      </div>

                      {/* Ação de compra */}
                      <button
                        type="button"
                        data-testid={`buy-upgrade-btn-${upgrade.id}`}
                        data-gp-autofocus={index === 0 ? 'true' : undefined}
                        disabled={isOwned || !canAfford}
                        onClick={() => onBuyUpgrade(upgrade.id)}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 min-h-[44px] ${
                          isOwned
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-default'
                            : canAfford
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800/90 text-slate-400 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        {isOwned ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Ativo na Empresa</span>
                          </>
                        ) : canAfford ? (
                          <>
                            <ShoppingBag className="w-4 h-4" />
                            <span className="tabular-nums">
                              Comprar agora · {formatCampaignBRL(upgrade.priceBRL)}
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span className="tabular-nums">
                              Faltam {formatCampaignBRL(missingBRL)}
                            </span>
                          </>
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>

          {/* Barra inferior sutil de gesto do smartphone */}
          <div
            aria-hidden="true"
            className="shrink-0 py-1.5 bg-slate-950 border-t border-slate-800/70 flex items-center justify-center"
          >
            <span className="w-28 h-1 rounded-full bg-slate-700/70" />
          </div>
        </div>
      </div>

      {/* Folha de Detalhe Técnico do Produto (estilo WhatsApp Business) */}
        {inspectedUpgrade && (() => {
          const isOwned = careerState.unlockedUpgradeIds.includes(inspectedUpgrade.id);
          const canAfford = careerState.cashBRL >= inspectedUpgrade.priceBRL;
          const missingBRL = Math.max(0, inspectedUpgrade.priceBRL - careerState.cashBRL);

          return (
            <div
              data-testid="catalog-item-detail-modal"
              onClick={() => setInspectedUpgradeId(null)}
              className="fixed inset-0 z-[116] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xs"
            >
              <div
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      EpóxiPro Supply · {inspectedUpgrade.catalogCode} · {inspectedUpgrade.technicalStage}
                    </div>
                    <h3 className="text-base font-extrabold text-white truncate mt-0.5">
                      {inspectedUpgrade.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    data-testid="close-catalog-detail-btn"
                    data-gp-autofocus="true"
                    onClick={() => setInspectedUpgradeId(null)}
                    aria-label="Fechar detalhes do item"
                    className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-start gap-4">
                    <ShopCatalogItemVisual
                      upgradeId={inspectedUpgrade.id}
                      catalogCode={inspectedUpgrade.catalogCode}
                      itemName={inspectedUpgrade.name}
                      owned={isOwned}
                      size="detail"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 tabular-nums">
                        <span className="text-xs font-semibold text-slate-400">Preço de catálogo</span>
                        <strong className="text-lg font-extrabold text-amber-300">
                          {formatCampaignBRL(inspectedUpgrade.priceBRL)}
                        </strong>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed">
                        {inspectedUpgrade.description}
                      </p>
                      <div className="text-[11px] text-slate-400">
                        {inspectedUpgrade.requirementLabel}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                      Utilidade técnica na obra · {inspectedUpgrade.technicalStage}
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {inspectedUpgrade.worksiteUtilitySummary}
                    </p>
                    <p className="text-[11.5px] text-emerald-300 pt-1 border-t border-slate-800/80">
                      Dica prática: {inspectedUpgrade.worksiteChecklistTip}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <div className="text-xs text-slate-300 tabular-nums">
                      Caixa atual:{' '}
                      <strong className="text-emerald-300 font-extrabold">
                        {formatCampaignBRL(careerState.cashBRL)}
                      </strong>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectedUpgradeId(null)}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer min-h-[42px]"
                      >
                        Fechar
                      </button>

                      <button
                        type="button"
                        disabled={isOwned || !canAfford}
                        onClick={() => {
                          onBuyUpgrade(inspectedUpgrade.id);
                          setInspectedUpgradeId(null);
                        }}
                        className={`px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 min-h-[42px] ${
                          isOwned
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-default'
                            : canAfford
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        {isOwned ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Já adquirido</span>
                          </>
                        ) : canAfford ? (
                          <>
                            <ShoppingBag className="w-4 h-4" />
                            <span>Comprar ({formatCampaignBRL(inspectedUpgrade.priceBRL)})</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>Faltam {formatCampaignBRL(missingBRL)}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Visualizador ampliado da foto de perfil do cliente */}
        {previewClientContract && previewClientReaction && (
          <CampaignClientPortraitModal
            contract={previewClientContract}
            reaction={previewClientReaction}
            locked={!isContractUnlocked(careerState, previewClientContract.id)}
            zIndexClass="z-[118]"
            onClose={() => setPreviewClientContractId(null)}
          />
        )}

        {/* Diálogo de Confirmação de Reinício de Carreira */}
        {confirmingReset && (
          <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-slate-950/85">
            <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/50 p-5 space-y-4 shadow-2xl">
              <h3 className="text-base font-extrabold text-white">
                Reiniciar Carreira da Campanha?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Isso zera o saldo em caixa, a reputação, os upgrades comprados e o progresso dos 5
                contratos, iniciando novamente pelo Prólogo. O Simulador Livre e o Showroom não são
                afetados.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  data-gp-autofocus="true"
                  onClick={() => setConfirmingReset(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  data-testid="confirm-reset-career-btn"
                  onClick={() => {
                    hasAcceptedInitialContractIn3D = false;
                    setInitialContractAccepted(false);
                    setConfirmingReset(false);
                    onResetCareer();
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold cursor-pointer"
                >
                  Sim, Reiniciar Carreira
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default CampaignCareerHub;
