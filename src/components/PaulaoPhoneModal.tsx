import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  CheckCircle2,
  Smartphone,
  ShieldCheck,
  AlertTriangle,
  Wifi,
  BatteryFull,
  Signal,
  Sparkles,
  Flame,
  Droplets,
  Bluetooth,
  Play,
  Pause,
  SkipForward,
  Volume2,
  VolumeX,
  Music2,
  Package,
  ShoppingCart,
  Truck,
  ClipboardList,
  Minus,
  Plus,
  FileCheck2,
  Upload,
  Disc3,
  RotateCcw,
  AlertCircle,
  Trash2,
  Radio,
  ChevronDown,
  ChevronUp,
  Wallet,
  Lock,
  Check,
  Zap,
} from 'lucide-react';
import type {
  PreparationState,
  SubstrateAdhesionReport,
  SubstrateCareStepId,
  SubstrateType,
  TechnicalWorkReport,
} from '../types.ts';
import type { getSubstrateTechProfile } from '../utils/substratePrep.ts';
import {
  bluetoothSpeakerAudio,
  type BluetoothSpeakerState,
} from '../utils/bluetoothSpeakerAudio.ts';
import {
  parseStreamingUrl,
  STREAMING_JOBSITE_PRESETS,
  type StreamingEmbedResult,
} from '../utils/streamingEmbed.ts';
import {
  loadCampaignCareerState,
  saveCampaignCareerState,
  formatCampaignBRL,
  type CampaignCareerStateV2,
} from '../utils/campaignV2.ts';

type SubstrateTechProfile = ReturnType<typeof getSubstrateTechProfile>;

const STREAMING_STORAGE_KEY = 'epoxipro_bt_streaming_v1';

function getSavedStreamingLink(): { rawInput: string; result: StreamingEmbedResult } | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = localStorage.getItem(STREAMING_STORAGE_KEY);
    if (!saved) return null;
    let rawInput = saved;
    try {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed.rawInput === 'string') {
        rawInput = parsed.rawInput;
      }
    } catch {
      // String crua salva anteriormente
    }
    const result = parseStreamingUrl(rawInput);
    if (result) {
      return { rawInput, result };
    }
  } catch (err) {
    console.warn('Erro ao carregar link de streaming do localStorage:', err);
  }
  return null;
}

export interface PhoneBluetoothTrack {
  id: string;
  title: string;
  artist: string;
  bpm: number;
}

export type SupplyOrderItemId =
  | 'resin_a'
  | 'hardener_b'
  | 'primer'
  | 'degreaser'
  | 'pigment_white'
  | 'pigment_gray'
  | 'pigment_black'
  | 'pigment_beige'
  | 'pigment_metallic';

export interface SupplyOrderLine {
  itemId: SupplyOrderItemId;
  quantity: number;
}

export const MAX_QTY_PER_SUPPLY_ITEM = 6;

export interface SupplyCatalogItem {
  id: SupplyOrderItemId;
  name: string;
  spec: string;
  boxSizeLabel: string;
  swatch: string;
}

export const SUPPLY_CATALOG: SupplyCatalogItem[] = [
  {
    id: 'resin_a',
    name: 'Resina Epóxi (Comp. A)',
    spec: 'Galão 12 kg · Base estrutural 2:1',
    boxSizeLabel: 'Caixa Grande',
    swatch: '#f59e0b',
  },
  {
    id: 'hardener_b',
    name: 'Endurecedor (Comp. B)',
    spec: 'Galão 6 kg · Catalisador 2:1',
    boxSizeLabel: 'Caixa Média',
    swatch: '#38bdf8',
  },
  {
    id: 'primer',
    name: 'Primer / Selador Epóxi',
    spec: 'Galão selador de aderência',
    boxSizeLabel: 'Caixa Média',
    swatch: '#a78bfa',
  },
  {
    id: 'degreaser',
    name: 'Desengraxante Alcalino',
    spec: 'Refil concentrado para limpeza',
    boxSizeLabel: 'Caixa Compacta',
    swatch: '#22d3ee',
  },
  {
    id: 'pigment_white',
    name: 'Pigmento Branco',
    spec: 'Pote 200g · Alta opacidade',
    boxSizeLabel: 'Caixa Compacta',
    swatch: '#ffffff',
  },
  {
    id: 'pigment_gray',
    name: 'Pigmento Cinza',
    spec: 'Pote 200g · Concreto queimado',
    boxSizeLabel: 'Caixa Compacta',
    swatch: '#6b7280',
  },
  {
    id: 'pigment_black',
    name: 'Pigmento Preto',
    spec: 'Pote 200g · Fundo profundo',
    boxSizeLabel: 'Caixa Compacta',
    swatch: '#111827',
  },
  {
    id: 'pigment_beige',
    name: 'Pigmento Bege',
    spec: 'Pote 200g · Tom neutro quente',
    boxSizeLabel: 'Caixa Compacta',
    swatch: '#d4b996',
  },
  {
    id: 'pigment_metallic',
    name: 'Pigmento Metálico',
    spec: 'Pote 150g · Efeito marmorizado 3D',
    boxSizeLabel: 'Caixa Compacta',
    swatch: '#38bdf8',
  },
];

interface PaulaoPhoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeEnvironmentName: string;
  areaM2: number;
  activeSubstrate: SubstrateType;
  substrateProfile: SubstrateTechProfile;
  adhesionReport: SubstrateAdhesionReport;
  prepState: PreparationState;
  isKneePadsEquipped: boolean;
  isSpikedShoesEquipped: boolean;
  isSafetyGlassesEquipped: boolean;
  canRequestDoorDelivery?: boolean;
  isGamepadConnected?: boolean;
  onToggleKneePads: () => void;
  onToggleSpikedShoes: () => void;
  onToggleSubstrateCareStep: (stepId: SubstrateCareStepId) => void;
  onTriggerCeramicDrying: () => void;
  onRefillDegreaserBottle: () => void;
  onSubmitSupplyOrder?: (items: SupplyOrderLine[]) => void;
  technicalReport?: TechnicalWorkReport | null;
  onFinalizeWork?: () => TechnicalWorkReport | null | void;
  bluetoothTracks?: PhoneBluetoothTrack[];
  bluetoothPlaying?: boolean;
  bluetoothTrackIndex?: number;
  bluetoothVolume?: number;
  onToggleBluetooth?: () => void;
  onSelectBluetoothTrack?: (index: number) => void;
  onPrevBluetoothTrack?: () => void;
  onNextBluetoothTrack?: () => void;
  onChangeBluetoothVolume?: (volume01: number) => void;
  onOpenCoatings3d?: () => void;
  requestedTab?: 'stages' | 'supply' | 'coatings3d' | 'report' | null;
  onConsumeRequestedTab?: () => void;
  // #region Tool Belt Upgrades Props
  careerCashBRL?: number;
  beltUpgradeLevel?: number;
  onBuyBeltUpgrade?: (level: 1 | 2, priceBRL: number) => boolean;
  // #endregion
}

interface PracticalStageItem {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  done: boolean;
  progressLabel?: string;
}

export const PaulaoPhoneModal: React.FC<PaulaoPhoneModalProps> = ({
  isOpen,
  onClose,
  activeEnvironmentName,
  areaM2,
  activeSubstrate,
  substrateProfile,
  adhesionReport,
  prepState,
  isKneePadsEquipped,
  isSpikedShoesEquipped,
  isSafetyGlassesEquipped,
  canRequestDoorDelivery = true,
  isGamepadConnected = false,
  onToggleKneePads,
  onToggleSpikedShoes,
  onToggleSubstrateCareStep,
  onTriggerCeramicDrying,
  onRefillDegreaserBottle,
  onSubmitSupplyOrder,
  technicalReport = null,
  onFinalizeWork,
  bluetoothTracks = [],
  bluetoothPlaying = false,
  bluetoothTrackIndex = 0,
  bluetoothVolume = 0.72,
  onToggleBluetooth,
  onSelectBluetoothTrack,
  onPrevBluetoothTrack,
  onNextBluetoothTrack,
  onChangeBluetoothVolume,
  onOpenCoatings3d,
  requestedTab = null,
  onConsumeRequestedTab,
  careerCashBRL,
  beltUpgradeLevel,
  onBuyBeltUpgrade,
}) => {
  const [activeTab, setActiveTab] = useState<'stages' | 'supply' | 'coatings3d' | 'report'>('stages');

  // #region Tool Belt Upgrades State & Logic
  const BELT_UPGRADE_STORAGE_KEY = 'epoxipro_campaign_belt_level';

  const [localBeltLevel, setLocalBeltLevel] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const val = localStorage.getItem(BELT_UPGRADE_STORAGE_KEY);
      return val ? Math.min(2, Math.max(0, parseInt(val, 10) || 0)) : 0;
    } catch {
      return 0;
    }
  });

  const [localCareerState, setLocalCareerState] = useState<CampaignCareerStateV2>(() => {
    return loadCampaignCareerState();
  });

  const [storeSubTab, setStoreSubTab] = useState<'belt' | 'supplies'>('belt');
  const [beltPurchaseFeedback, setBeltPurchaseFeedback] = useState<string | null>(null);

  // Sincronização contínua com estado de Carreira e Cinto
  useEffect(() => {
    const syncState = () => {
      setLocalCareerState(loadCampaignCareerState());
      try {
        const val = localStorage.getItem(BELT_UPGRADE_STORAGE_KEY);
        setLocalBeltLevel(val ? Math.min(2, Math.max(0, parseInt(val, 10) || 0)) : 0);
      } catch {
        // ignore
      }
    };
    if (isOpen) {
      syncState();
    }
    window.addEventListener('epoxipro:campaign-updated', syncState);
    window.addEventListener('epoxipro:belt-upgrade', syncState);
    return () => {
      window.removeEventListener('epoxipro:campaign-updated', syncState);
      window.removeEventListener('epoxipro:belt-upgrade', syncState);
    };
  }, [isOpen]);

  const effectiveCashBRL =
    careerCashBRL !== undefined ? careerCashBRL : localCareerState.cashBRL;
  const effectiveBeltLevel =
    beltUpgradeLevel !== undefined ? beltUpgradeLevel : localBeltLevel;

  const handleBuyBeltTier = useCallback(
    (targetLevel: 1 | 2) => {
      const priceBRL = targetLevel === 1 ? 280 : 650;
      const upgradeName = targetLevel === 1 ? 'Cinto de Ferramentas Raiz' : 'Cinto Tático Epóxi Pro';
      const newSlots = targetLevel === 1 ? 4 : 5;

      if (effectiveBeltLevel >= targetLevel) {
        setBeltPurchaseFeedback(`⚠️ Você já possui o ${upgradeName}!`);
        return;
      }

      if (targetLevel === 2 && effectiveBeltLevel < 1) {
        setBeltPurchaseFeedback('🔒 Compre o Cinto Raiz (Nível 1) antes de desbloquear o Cinto Tático!');
        return;
      }

      if (effectiveCashBRL < priceBRL) {
        const missing = priceBRL - effectiveCashBRL;
        setBeltPurchaseFeedback(`❌ Saldo insuficiente! Faltam ${formatCampaignBRL(missing)}.`);
        return;
      }

      // Se existir prop callback externa, executa
      if (onBuyBeltUpgrade) {
        const ok = onBuyBeltUpgrade(targetLevel, priceBRL);
        if (ok) {
          setLocalBeltLevel(targetLevel);
          setBeltPurchaseFeedback(
            `🎉 Parabéns! ${upgradeName} adquirido por ${formatCampaignBRL(priceBRL)}! Hotbar expandida para ${newSlots} slots.`
          );
          return;
        }
      }

      // Persistência autoritativa no localStorage e Carreira v2
      const liveCareer = loadCampaignCareerState();
      const upgradeId = targetLevel === 1 ? 'cinto_raiz' : 'cinto_tatico';
      const updatedCareer: CampaignCareerStateV2 = {
        ...liveCareer,
        cashBRL: Math.max(0, liveCareer.cashBRL - priceBRL),
        unlockedUpgradeIds: Array.from(
          new Set([...liveCareer.unlockedUpgradeIds, upgradeId as any])
        ),
      };

      saveCampaignCareerState(updatedCareer);
      if (typeof window !== 'undefined') {
        localStorage.setItem(BELT_UPGRADE_STORAGE_KEY, String(targetLevel));
        window.dispatchEvent(
          new CustomEvent('epoxipro:belt-upgrade', { detail: { level: targetLevel } })
        );
        window.dispatchEvent(new CustomEvent('epoxipro:campaign-updated'));
      }

      setLocalCareerState(updatedCareer);
      setLocalBeltLevel(targetLevel);
      setBeltPurchaseFeedback(
        `🎉 Parabéns! ${upgradeName} adquirido por ${formatCampaignBRL(priceBRL)}! Hotbar expandida para ${newSlots} slots.`
      );
    },
    [effectiveBeltLevel, effectiveCashBRL, onBuyBeltUpgrade]
  );
  // #endregion

  useEffect(() => {
    if (isOpen && requestedTab) {
      setActiveTab(requestedTab);
      onConsumeRequestedTab?.();
    }
  }, [isOpen, requestedTab, onConsumeRequestedTab]);
  const [supplyQuantities, setSupplyQuantities] = useState<Record<SupplyOrderItemId, number>>({
    resin_a: 0,
    hardener_b: 0,
    primer: 0,
    degreaser: 0,
    pigment_white: 0,
    pigment_gray: 0,
    pigment_black: 0,
    pigment_beige: 0,
    pigment_metallic: 0,
  });
  const [focusedSupplyIdx, setFocusedSupplyIdx] = useState<number>(0);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  // Estado reativo da Caixinha Bluetooth (exclusivamente Streaming + MP3 Local)
  const [btState, setBtState] = useState<BluetoothSpeakerState>(() =>
    bluetoothSpeakerAudio.getState()
  );
  const [savedStreamingData] = useState(() => getSavedStreamingLink());
  const [streamingResult, setStreamingResult] = useState<StreamingEmbedResult | null>(
    () => savedStreamingData?.result || null
  );
  const [streamingInput, setStreamingInput] = useState<string>(
    () => savedStreamingData?.rawInput || ''
  );
  const [streamingError, setStreamingError] = useState<string | null>(null);
  const [isChangingStreaming, setIsChangingStreaming] = useState(false);
  const [isAudioPanelOpen, setIsAudioPanelOpen] = useState(false);
  const [audioSourceTab, setAudioSourceTab] = useState<'streaming' | 'mp3'>(() =>
    savedStreamingData?.result ? 'streaming' : 'mp3'
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = bluetoothSpeakerAudio.subscribe((nextState) => {
      setBtState(nextState);
    });
    return unsub;
  }, []);

  // Restaura automaticamente o link de streaming salvo no localStorage
  useEffect(() => {
    if (savedStreamingData?.result && !bluetoothSpeakerAudio.getState().spotifyEmbedUrl) {
      bluetoothSpeakerAudio.loadSpotify(
        savedStreamingData.rawInput,
        savedStreamingData.result.src,
        savedStreamingData.result.provider
      );
    }
  }, [savedStreamingData]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      bluetoothSpeakerAudio.loadLocalAudioFiles(e.target.files);
      setAudioSourceTab('mp3');
      setIsAudioPanelOpen(true);
      e.target.value = '';
    }
  };

  const handleLoadStreaming = (urlToLoad?: string) => {
    const targetUrl = (urlToLoad ?? streamingInput).trim();
    const result = parseStreamingUrl(targetUrl);

    if (!result) {
      setStreamingError(
        'Link ou código <iframe> não reconhecido. Suporta Spotify, YouTube, Amazon Music, Deezer, SoundCloud, Apple Music, Tidal, MP3 direto ou <iframe>.'
      );
      return;
    }

    setStreamingError(null);
    setIsChangingStreaming(false);
    setStreamingResult(result);
    setStreamingInput(targetUrl);
    setAudioSourceTab('streaming');

    try {
      localStorage.setItem(
        STREAMING_STORAGE_KEY,
        JSON.stringify({
          rawInput: targetUrl,
          provider: result.provider,
          kind: result.kind,
          src: result.src,
          height: result.height,
          savedAt: Date.now(),
        })
      );
    } catch (err) {
      console.warn('Erro ao salvar link de streaming no localStorage:', err);
    }

    bluetoothSpeakerAudio.loadSpotify(result.rawInput, result.src, result.provider);
    setIsAudioPanelOpen(true);
  };

  const handleDeleteStreaming = () => {
    try {
      localStorage.removeItem(STREAMING_STORAGE_KEY);
    } catch (err) {
      console.warn('Erro ao remover link de streaming do localStorage:', err);
    }
    setStreamingResult(null);
    setStreamingInput('');
    setStreamingError(null);
    setIsChangingStreaming(false);
    bluetoothSpeakerAudio.clearSpotify();
  };

  const totalSelectedBoxes =
    (supplyQuantities.resin_a || 0) +
    (supplyQuantities.hardener_b || 0) +
    (supplyQuantities.primer || 0) +
    (supplyQuantities.degreaser || 0) +
    (supplyQuantities.pigment_white || 0) +
    (supplyQuantities.pigment_gray || 0) +
    (supplyQuantities.pigment_black || 0) +
    (supplyQuantities.pigment_beige || 0) +
    (supplyQuantities.pigment_metallic || 0);

  const adjustSupplyQty = (id: SupplyOrderItemId, delta: number) => {
    setSupplyQuantities((prev) => {
      const next = Math.max(0, Math.min(MAX_QTY_PER_SUPPLY_ITEM, (prev[id] ?? 0) + delta));
      if (next === prev[id]) return prev;
      return { ...prev, [id]: next };
    });
  };

  const confirmSupplyOrder = () => {
    const orderLines: SupplyOrderLine[] = SUPPLY_CATALOG.map((item) => ({
      itemId: item.id,
      quantity: supplyQuantities[item.id] ?? 0,
    })).filter((line) => line.quantity > 0);
    if (orderLines.length === 0) return;

    onSubmitSupplyOrder?.(orderLines);
    const totalBoxes = orderLines.reduce((acc, l) => acc + l.quantity, 0);
    const orderedSummary = orderLines
      .map((l) => {
        const cat = SUPPLY_CATALOG.find((c) => c.id === l.itemId);
        return `${l.quantity}x ${cat?.name ?? l.itemId}`;
      })
      .join(', ');
    setOrderFeedback(
      `Pedido enviado (${totalBoxes} ${totalBoxes === 1 ? 'caixa' : 'caixas'}): ${orderedSummary}`
    );
    setSupplyQuantities({
      resin_a: 0,
      hardener_b: 0,
      primer: 0,
      degreaser: 0,
      pigment_white: 0,
      pigment_gray: 0,
      pigment_black: 0,
      pigment_beige: 0,
      pigment_metallic: 0,
    });
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setOrderFeedback(null);
      feedbackTimerRef.current = null;
    }, 3800);
  };

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  // Navegação completa dentro do Celular via controle de PS4
  useEffect(() => {
    if (!isOpen) return;
    const tabOrder: Array<'stages' | 'supply' | 'coatings3d' | 'report'> = [
      'stages',
      'supply',
      'coatings3d',
      'report',
    ];
    const totalSupplyFocusSlots = SUPPLY_CATALOG.length + 1;
    const handlePhoneGamepad = (ev: Event) => {
      const action = (ev as CustomEvent<{ action?: string }>).detail?.action;
      if (!action) return;
      if (action === 'tab_prev') {
        setActiveTab((prev) => {
          const idx = tabOrder.indexOf(prev);
          return tabOrder[(idx - 1 + tabOrder.length) % tabOrder.length];
        });
        return;
      }
      if (action === 'tab_next') {
        setActiveTab((prev) => {
          const idx = tabOrder.indexOf(prev);
          return tabOrder[(idx + 1) % tabOrder.length];
        });
        return;
      }
      if (activeTab === 'stages') {
        if (action === 'up') {
          scrollContainerRef.current?.scrollBy({ top: -140, behavior: 'smooth' });
        } else if (action === 'down') {
          scrollContainerRef.current?.scrollBy({ top: 140, behavior: 'smooth' });
        } else if (action === 'left') {
          setActiveTab('report');
        } else if (action === 'right') {
          setActiveTab('supply');
        }
        return;
      }
      if (activeTab === 'report') {
        if (action === 'up') {
          scrollContainerRef.current?.scrollBy({ top: -140, behavior: 'smooth' });
        } else if (action === 'down') {
          scrollContainerRef.current?.scrollBy({ top: 140, behavior: 'smooth' });
        } else if (action === 'confirm') {
          onFinalizeWork?.();
        }
        return;
      }
      if (action === 'up') {
        setFocusedSupplyIdx((prev) => (prev - 1 + totalSupplyFocusSlots) % totalSupplyFocusSlots);
      } else if (action === 'down') {
        setFocusedSupplyIdx((prev) => (prev + 1) % totalSupplyFocusSlots);
      } else if (action === 'left') {
        if (focusedSupplyIdx < SUPPLY_CATALOG.length) {
          const item = SUPPLY_CATALOG[focusedSupplyIdx];
          if (item) adjustSupplyQty(item.id, -1);
        }
      } else if (action === 'right') {
        if (focusedSupplyIdx < SUPPLY_CATALOG.length) {
          const item = SUPPLY_CATALOG[focusedSupplyIdx];
          if (item) adjustSupplyQty(item.id, 1);
        }
      } else if (action === 'confirm') {
        if (focusedSupplyIdx < SUPPLY_CATALOG.length) {
          const item = SUPPLY_CATALOG[focusedSupplyIdx];
          if (item) adjustSupplyQty(item.id, 1);
        } else {
          confirmSupplyOrder();
        }
      }
    };
    window.addEventListener('epoxipro:phone-gamepad', handlePhoneGamepad);
    return () => window.removeEventListener('epoxipro:phone-gamepad', handlePhoneGamepad);
  });

  const isStreamingMode = btState.mode === 'spotify';
  const hasStreamingLoaded = Boolean(streamingResult) || Boolean(btState.spotifyEmbedUrl);
  const hasMp3Loaded = btState.mp3Playlist.length > 0;
  const hasAnyAudioSource = hasStreamingLoaded || hasMp3Loaded;
  const activeMp3Track = hasMp3Loaded
    ? btState.mp3Playlist[btState.trackIndex % btState.mp3Playlist.length] ?? btState.mp3Playlist[0]
    : null;
  const currentProviderName = streamingResult?.provider || btState.spotifyItemType || 'Streaming';
  const streamingHeight = streamingResult?.height || (btState.spotifyItemType === 'track' ? 80 : 152);
  const isBtPlaying = Boolean(btState.isPlaying || bluetoothPlaying);
  const effectiveVolume = typeof btState.volume === 'number' ? btState.volume : bluetoothVolume;
  const volumePct = Math.round(Math.max(0, Math.min(1, effectiveVolume)) * 100);
  const compactAudioLabel =
    isStreamingMode && hasStreamingLoaded
      ? `${currentProviderName} · Streaming`
      : activeMp3Track
        ? activeMp3Track.name
        : hasStreamingLoaded
          ? `${currentProviderName} · Streaming`
          : 'Sem áudio — toque em Streaming / MP3';

  // Status prático das 6 Etapas Profissionais Reais
  const isSanded = Boolean(prepState.isFloorSanded);
  const isClean = Boolean(prepState.isFloorClean);
  const isLeveled = Boolean(prepState.isFloorLeveled);
  const isPrimer = Boolean(prepState.isPrimerApplied);
  const isCeramicWet = activeSubstrate === 'ceramic' && (prepState.ceramicMoisturePct ?? 0) > 0;
  const hollowTotal = prepState.ceramicHollowTotalCount ?? 0;
  const hollowFixed = prepState.ceramicHollowFixedCount ?? 0;
  const isHollowCheckDone =
    activeSubstrate !== 'ceramic' ||
    Boolean(prepState.substrateCare?.hollow_tile_check) ||
    hollowTotal === 0 ||
    hollowFixed >= hollowTotal;
  const greaseTotal = prepState.ceramicGreaseTotalCount ?? 0;
  const greaseDegreased = prepState.ceramicGreaseDegreasedCount ?? 0;
  const greaseWashed = prepState.ceramicGreaseWashedCount ?? 0;
  const isDegreaseDone =
    activeSubstrate !== 'ceramic' ||
    Boolean(prepState.substrateCare?.chemical_degrease) ||
    greaseTotal === 0 ||
    Math.max(greaseDegreased, greaseWashed) >= greaseTotal;

  // Etapa 1 — Medição, Diagnóstico e Reparo (0% -> 100%)
  const step1Done = Boolean(prepState.isRoomMeasured && isLeveled && isHollowCheckDone);
  const stage1Pct = step1Done
    ? 100
    : Math.min(99, Math.max(0, Math.round(prepState.stage1Pct ?? (prepState.isRoomMeasured ? 35 : 0))));

  // Etapa 2 — Limpeza, Secagem e Lixamento (0% -> 100%)
  const step2Done = Boolean(isClean && isSanded && isDegreaseDone && !isCeramicWet);
  const stage2Pct = step2Done
    ? 100
    : Math.min(99, Math.max(0, Math.round(prepState.stage2Pct ?? 0)));

  // Etapa 3 — Vedação e Primer (0% -> 100%)
  const step3Done = Boolean(isPrimer);
  const stage3Pct = step3Done
    ? 100
    : Math.min(99, Math.max(0, Math.round(prepState.stage3Pct ?? prepState.primerPct ?? 0)));

  // Etapa 4 — Mistura 2:1, Pigmento e Double Potting
  const b2State = prepState.bucket2State ?? 'vazio';
  const mixingDone = Boolean(prepState.isStage2Complete || b2State === 'misturado_pronto');
  const step4Done = mixingDone;

  // Etapa 5 — Aplicação e Acabamento
  const s3Spread = Boolean(prepState.isResinSpread);
  const s3Bubbles = Boolean(prepState.isBubblesPopped);
  const s3Heat = Boolean(prepState.isHeatGunFinished);
  const applicationDone = Boolean(prepState.isStage3Complete || (s3Spread && s3Bubbles && s3Heat));
  const step5Done = applicationDone;

  // Etapa 6 — Cura e Laudo Técnico
  const curingDone = Boolean(prepState.isWorkCompleted);
  const step6Done = curingDone;

  const stages: PracticalStageItem[] = [
    {
      id: 'stage-1',
      stepNumber: 1,
      title: 'Medição, Diagnóstico e Reparo',
      subtitle: 'Medir sala (trena), martelo de borracha (peças ocas), recolher cortina e espátula.',
      done: step1Done,
      progressLabel: step1Done ? 'Concluída' : `${stage1Pct}%`,
    },
    {
      id: 'stage-2',
      stepNumber: 2,
      title: 'Limpeza, Secagem e Lixamento',
      subtitle: 'Desengraxante, WAP/enxágue, secar 100%, lixar esmalte e aspirar poeira.',
      done: step2Done,
      progressLabel: step2Done ? 'Concluída' : `${stage2Pct}%`,
    },
    {
      id: 'stage-3',
      stepNumber: 3,
      title: 'Vedação e Primer',
      subtitle: 'Isolar rodapés com fita crepe e aplicar primer epóxi + avançar cura.',
      done: step3Done,
      progressLabel: step3Done ? 'Concluída' : `${stage3Pct}%`,
    },
    {
      id: 'stage-4',
      stepNumber: 4,
      title: 'Mistura 2:1, Pigmento e Double Potting',
      subtitle: 'Pesar Resina A + Endurecedor B na faixa verde, pigmento e 2º balde.',
      done: step4Done,
      progressLabel: step4Done ? 'OK' : mixingDone ? 'Pronto' : 'Dosagem',
    },
    {
      id: 'stage-5',
      stepNumber: 5,
      title: 'Aplicação e Acabamento',
      subtitle: 'Sapato Prego, derramar resina, rodo nivelador OU dentado 2mm, fura-bolhas e soprador.',
      done: step5Done,
      progressLabel: step5Done ? 'OK' : applicationDone ? 'Aplicado' : 'Espalhando',
    },
    {
      id: 'stage-6',
      stepNumber: 6,
      title: 'Cura e Laudo Técnico',
      subtitle: 'Aguardar cura final, retirar fita crepe e emitir laudo de obra (0 a 100%).',
      done: step6Done,
      progressLabel: step6Done ? 'Concluído' : 'Aguardando',
    },
  ];

  const completedStagesCount = stages.filter((s) => s.done).length;
  const currentActiveStage = stages.find((s) => !s.done) ?? stages[stages.length - 1];

  const riskBadgeClass =
    adhesionReport.riskLevel === 'otimo'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
      : adhesionReport.riskLevel === 'bom'
        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
        : adhesionReport.riskLevel === 'atencao'
          ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
          : 'bg-rose-500/20 text-rose-200 border-rose-400/40';

  return (
    <div
      data-testid={isOpen ? 'paulao-phone-overlay' : 'paulao-phone-overlay-hidden'}
      aria-hidden={!isOpen}
      style={
        isOpen
          ? undefined
          : {
              position: 'fixed',
              left: '-9999px',
              top: '-9999px',
              opacity: 0,
              pointerEvents: 'none',
            }
      }
      className={
        isOpen
          ? 'fixed inset-0 z-[100] flex items-center justify-center md:justify-end md:pr-8 lg:pr-14 p-3 sm:p-5 bg-slate-950/30 backdrop-blur-[2px] pointer-events-auto'
          : 'pointer-events-none'
      }
      onClick={(e) => {
        if (isOpen && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="audio/*"
        multiple
        className="hidden"
      />
      {/* Moldura realista de Smartphone */}
      <div
        data-testid="paulao-phone-modal"
        className="relative w-full max-w-[362px] max-h-[88vh] flex flex-col rounded-[38px] p-[9px] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 shadow-[0_28px_80px_rgba(0,0,0,0.78)] border border-slate-500/40 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Botões laterais físicos do smartphone */}
        <div className="hidden sm:block absolute -left-[3px] top-24 w-[3px] h-9 rounded-l bg-slate-600/80" />
        <div className="hidden sm:block absolute -left-[3px] top-36 w-[3px] h-12 rounded-l bg-slate-600/80" />
        <div className="hidden sm:block absolute -right-[3px] top-28 w-[3px] h-14 rounded-r bg-slate-600/80" />

        {/* Tela interna */}
        <div className="flex flex-col flex-1 min-h-0 rounded-[30px] bg-slate-950 text-slate-100 overflow-hidden border border-white/10">
          {/* Barra de status + Dynamic Island */}
          <div className="relative flex items-center justify-between px-5 pt-2.5 pb-1.5 text-[11px] font-semibold text-slate-300 bg-slate-950">
            <span className="tabular-nums">09:42</span>
            <div className="absolute left-1/2 -translate-x-1/2 top-2 w-24 h-[18px] rounded-full bg-black border border-white/10 flex items-center justify-end pr-2">
              <span className="w-2 h-2 rounded-full bg-cyan-950 border border-cyan-500/40" />
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <BatteryFull className="w-3.5 h-3.5 text-emerald-400" />
            </div>
          </div>

          {/* Cabeçalho do App no Celular */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-gradient-to-r from-slate-900 via-slate-900/95 to-cyan-950/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-amber-400 p-[1.5px] shrink-0 shadow-md">
                <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center">
                  <Smartphone className="w-4 h-4 text-cyan-300" />
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold tracking-wide text-white truncate">
                  Celular do Paulão
                </div>
                <div className="text-[10px] text-cyan-300/90 font-medium truncate">
                  {activeEnvironmentName} · {areaM2} m²
                </div>
              </div>
            </div>
            <button
              type="button"
              data-testid="paulao-phone-close-btn"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-rose-500/25 text-slate-200 hover:text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Guardar Celular (ESC ou C)"
              aria-label="Fechar celular do Paulão"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Barra de Abas / Aplicativos do Celular (Etapas · Reposição · 3D · Laudo) */}
          <div
            data-testid="phone-tab-bar"
            className="grid grid-cols-4 gap-1 px-3 py-2 border-b border-white/10 bg-slate-950/90"
          >
            <button
              type="button"
              data-testid="phone-tab-stages"
              onClick={() => setActiveTab('stages')}
              className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-[10px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'stages'
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-sm'
                  : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <ClipboardList className="w-3 h-3 shrink-0" />
              <span>Etapas</span>
            </button>
            <button
              type="button"
              data-testid="phone-tab-supply"
              onClick={() => setActiveTab('supply')}
              className={`relative flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-[10px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'supply'
                  ? 'bg-amber-500/20 border-amber-400/65 text-amber-200 shadow-sm'
                  : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <ShoppingCart className="w-3 h-3 shrink-0" />
              <span>Loja</span>
              {prepState.hasPendingDoorDelivery && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
            <button
              type="button"
              data-testid="phone-tab-3d"
              onClick={() => setActiveTab('coatings3d')}
              className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-[10px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'coatings3d'
                  ? 'bg-sky-500/20 border-sky-400/65 text-sky-200 shadow-sm'
                  : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>3D</span>
            </button>
            <button
              type="button"
              data-testid="phone-tab-report"
              onClick={() => setActiveTab('report')}
              className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-[10px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'report'
                  ? 'bg-emerald-500/20 border-emerald-400/65 text-emerald-200 shadow-sm'
                  : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <FileCheck2 className="w-3 h-3 shrink-0" />
              <span>Laudo</span>
            </button>
          </div>

          {/* Conteúdo rolável da tela do smartphone */}
          <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
            {activeTab === 'report' && (
              <div data-testid="phone-report-app" className="space-y-3">
                <div className="rounded-2xl bg-slate-900/95 border border-white/10 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">
                        Laudo Técnico da Obra
                      </div>
                      <div className="text-[10px] text-slate-400 font-medium truncate">
                        Malha de diagnóstico · {activeEnvironmentName} · {areaM2} m²
                      </div>
                    </div>
                    <FileCheck2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  </div>

                  <button
                    type="button"
                    data-testid="finalize-and-evaluate-work-btn"
                    onClick={() => onFinalizeWork?.()}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-2 transition-colors cursor-pointer bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300 shadow-md ${
                      isGamepadConnected
                        ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-slate-950'
                        : ''
                    }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Finalizar e Avaliar Obra</span>
                  </button>
                </div>

                {technicalReport ? (
                  <>
                    <div
                      data-testid="technical-report-score-card"
                      className="rounded-2xl bg-slate-900/95 border border-white/10 p-3 space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                            Nota Geral da Obra
                          </div>
                          <div className="text-[11px] font-semibold text-slate-300 mt-0.5">
                            Cobertura medida: <span className="font-mono tabular-nums text-white">{technicalReport.coveragePct}%</span> · Malha {technicalReport.gridCols}×{technicalReport.gridRows}
                          </div>
                        </div>
                        <div className="text-right">
                          <div
                            data-testid="technical-report-overall-score"
                            className={`text-2xl font-mono font-extrabold tabular-nums leading-none ${
                              technicalReport.overallScore >= 85
                                ? 'text-emerald-300'
                                : technicalReport.overallScore >= 65
                                  ? 'text-amber-300'
                                  : 'text-rose-300'
                            }`}
                          >
                            {technicalReport.overallScore}%
                          </div>
                          <div
                            data-testid="technical-report-status-label"
                            className={`text-[10.5px] font-bold mt-0.5 ${
                              technicalReport.overallScore >= 85
                                ? 'text-emerald-400'
                                : technicalReport.overallScore >= 65
                                  ? 'text-amber-400'
                                  : 'text-rose-400'
                            }`}
                          >
                            {technicalReport.statusLabel}
                          </div>
                        </div>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            technicalReport.overallScore >= 85
                              ? 'bg-emerald-400'
                              : technicalReport.overallScore >= 65
                                ? 'bg-amber-400'
                                : 'bg-rose-400'
                          }`}
                          style={{ width: `${technicalReport.overallScore}%` }}
                        />
                      </div>
                    </div>

                    <div
                      data-testid="technical-report-criteria-list"
                      className="rounded-2xl bg-slate-900/95 border border-white/10 p-3 space-y-2.5"
                    >
                      <div className="text-[10.5px] uppercase tracking-wider font-bold text-slate-400">
                        Avaliação por Critério (5 Pilares)
                      </div>
                      <div className="space-y-2">
                        {technicalReport.criteria.map((crit) => (
                          <div
                            key={crit.id}
                            data-testid={`report-criterion-${crit.id}`}
                            className="rounded-xl bg-slate-950/75 border border-white/8 px-2.5 py-2 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11.5px] font-bold text-slate-100">
                                {crit.label}
                              </span>
                              <span
                                className={`text-xs font-mono font-extrabold tabular-nums ${
                                  crit.score >= 85
                                    ? 'text-emerald-300'
                                    : crit.score >= 65
                                      ? 'text-amber-300'
                                      : 'text-rose-300'
                                }`}
                              >
                                {crit.score}%
                              </span>
                            </div>
                            <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full ${
                                  crit.score >= 85
                                    ? 'bg-emerald-400'
                                    : crit.score >= 65
                                      ? 'bg-amber-400'
                                      : 'bg-rose-400'
                                }`}
                                style={{ width: `${crit.score}%` }}
                              />
                            </div>
                            <div className="text-[10px] text-slate-400 leading-snug">
                              {crit.summary}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      data-testid="technical-report-strengths"
                      className="rounded-2xl bg-slate-900/95 border border-white/10 p-3 space-y-1.5"
                    >
                      <div className="text-[10.5px] uppercase tracking-wider font-bold text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Acertos Registrados</span>
                      </div>
                      {technicalReport.strengths.length > 0 ? (
                        <ul className="space-y-1 text-[11px] text-slate-200 leading-snug">
                          {technicalReport.strengths.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-emerald-400 font-bold">·</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-[10.5px] text-slate-400">
                          Nenhum critério atingiu excelência técnica nesta avaliação.
                        </div>
                      )}
                    </div>

                    <div
                      data-testid="technical-report-defects"
                      className="rounded-2xl bg-slate-900/95 border border-white/10 p-3 space-y-1.5"
                    >
                      <div className="text-[10.5px] uppercase tracking-wider font-bold text-amber-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Defeitos Encontrados</span>
                      </div>
                      {technicalReport.defects.length > 0 ? (
                        <ul className="space-y-1 text-[11px] text-slate-200 leading-snug">
                          {technicalReport.defects.map((defect, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-amber-400 font-bold">·</span>
                              <span>{defect}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-[11px] text-emerald-300 font-semibold">
                          Zero defeitos detectados na malha de {areaM2} m² — acabamento vítreo de alto padrão.
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-3 text-[11px] text-slate-300 leading-relaxed">
                    Toque em <span className="text-emerald-300 font-bold">Finalizar e Avaliar Obra</span> (ou aperte <span className="font-mono text-white">✕</span> no controle) para inspecionar a malha de {areaM2} m² e emitir o laudo técnico com nota de 0 a 100%.
                  </div>
                )}

                <div className="pt-1.5 border-t border-white/10 text-center text-[9.5px] font-medium tracking-wide text-slate-400/90">
                  Sistema EpóxiPro 3D · Desenvolvido por Paulo Roberto · <span className="whitespace-nowrap">(11) 92510-2051</span>
                </div>
              </div>
            )}

            {activeTab === 'supply' && (
              <div data-testid="phone-supply-app" className="space-y-3">
                {/* #region Tool Belt Upgrades & Store Header */}
                <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/60 border border-amber-400/35 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
                        <ShoppingCart className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          Loja Oficial do Paulão
                        </div>
                        <div className="text-[10px] text-amber-300/90 font-medium truncate">
                          Upgrades de Cinto & Insumos de Obra
                        </div>
                      </div>
                    </div>
                    {/* Badge de Saldo da Carreira */}
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-amber-400/40 text-amber-300 shrink-0 shadow-inner">
                      <Wallet className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-[11px] font-black tabular-nums">
                        {formatCampaignBRL(effectiveCashBRL)}
                      </span>
                    </div>
                  </div>

                  {/* Seletor de Sub-abas da Loja: [Cinto & Hotbar] vs [Insumos de Obra] */}
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-slate-950/90 border border-white/10">
                    <button
                      type="button"
                      data-testid="store-subtab-belt"
                      onClick={() => setStoreSubTab('belt')}
                      className={`py-1.5 px-2 rounded-lg text-[10.5px] font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        storeSubTab === 'belt'
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Zap className="w-3 h-3 text-amber-400" />
                      <span>Cinto & Hotbar</span>
                    </button>
                    <button
                      type="button"
                      data-testid="store-subtab-supplies"
                      onClick={() => setStoreSubTab('supplies')}
                      className={`relative py-1.5 px-2 rounded-lg text-[10.5px] font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        storeSubTab === 'supplies'
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Truck className="w-3 h-3 text-sky-400" />
                      <span>Insumos ({SUPPLY_CATALOG.length})</span>
                      {prepState.hasPendingDoorDelivery && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Feedback de Compra de Cinto */}
                {beltPurchaseFeedback && (
                  <div
                    data-testid="belt-purchase-feedback"
                    className="rounded-xl bg-emerald-950/70 border border-emerald-400/50 px-3 py-2 text-[10.5px] text-emerald-200 font-semibold leading-snug flex items-center justify-between gap-2 shadow-md"
                  >
                    <span>{beltPurchaseFeedback}</span>
                    <button
                      type="button"
                      onClick={() => setBeltPurchaseFeedback(null)}
                      className="text-emerald-400 hover:text-white text-xs cursor-pointer ml-1"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Sub-Aba 1: UPGRADES DO CINTO DE FERRAMENTAS */}
                {storeSubTab === 'belt' && (
                  <div data-testid="store-belt-upgrades-section" className="space-y-2.5">
                    {/* Status Atual do Cinto / Preview dos 5 Slots */}
                    <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-extrabold text-slate-300">Capacidade da Hotbar:</span>
                        <span className="font-black text-amber-300">
                          {effectiveBeltLevel === 0 && 'Nível 0 — Bolso de Obra (2 slots)'}
                          {effectiveBeltLevel === 1 && 'Nível 1 — Cinto Raiz (4 slots)'}
                          {effectiveBeltLevel >= 2 && 'Nível 2 — Cinto Tático Pro (5 slots)'}
                        </span>
                      </div>
                      {/* Mini visualizador dos 5 slots */}
                      <div className="flex items-center gap-1.5 justify-center py-1 bg-slate-950/70 rounded-lg border border-white/5">
                        {Array.from({ length: 5 }).map((_, slotIdx) => {
                          const maxUnlocked = effectiveBeltLevel >= 2 ? 5 : effectiveBeltLevel >= 1 ? 4 : 2;
                          const isUnlocked = slotIdx < maxUnlocked;
                          return (
                            <div
                              key={slotIdx}
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center text-[10px] font-black transition-all ${
                                isUnlocked
                                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 shadow-sm'
                                  : 'bg-slate-900/60 border-dashed border-slate-700/60 text-slate-600'
                              }`}
                              title={isUnlocked ? `Slot ${slotIdx + 1}: Ativo` : `Slot ${slotIdx + 1}: Bloqueado`}
                            >
                              {isUnlocked ? slotIdx + 1 : <Lock className="w-3 h-3 opacity-60" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* CARD UPGRADE 1: Cinto de Ferramentas Raiz (~R$ 280) */}
                    <div
                      data-testid="belt-upgrade-tier-1"
                      className={`rounded-2xl p-3 border transition-all ${
                        effectiveBeltLevel >= 1
                          ? 'bg-emerald-950/30 border-emerald-500/40 text-slate-200'
                          : 'bg-slate-900/95 border-amber-400/35 text-white shadow-lg'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-amber-300">
                              Nível 1 — Cinto de Ferramentas Raiz
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/40 text-[9px] font-extrabold text-amber-200">
                              4 SLOTS
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-300 leading-snug">
                            Expande a Hotbar da Campanha de 2 para 4 slots com bolsos reforçados para ferramentas de medição e nivelamento.
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-amber-400">R$ 280</span>
                        </div>
                      </div>

                      <div className="mt-2.5">
                        {effectiveBeltLevel >= 1 ? (
                          <div className="w-full py-1.5 px-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                            <span>Desbloqueado ✓ (4 slots ativos)</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            data-testid="buy-belt-tier-1-btn"
                            disabled={effectiveCashBRL < 280}
                            onClick={() => handleBuyBeltTier(1)}
                            className={`w-full py-2 px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 transition-all shadow-md ${
                              effectiveCashBRL >= 280
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 cursor-pointer active:scale-95'
                                : 'bg-slate-900/80 text-slate-500 border-white/10 cursor-not-allowed'
                            }`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>
                              {effectiveCashBRL >= 280
                                ? 'Comprar Cinto Raiz (R$ 280)'
                                : `Saldo insuficiente (Faltam ${formatCampaignBRL(280 - effectiveCashBRL)})`}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* CARD UPGRADE 2: Cinto Tático Epóxi Pro (~R$ 650) */}
                    <div
                      data-testid="belt-upgrade-tier-2"
                      className={`rounded-2xl p-3 border transition-all ${
                        effectiveBeltLevel >= 2
                          ? 'bg-emerald-950/30 border-emerald-500/40 text-slate-200'
                          : effectiveBeltLevel < 1
                            ? 'bg-slate-950/60 border-slate-800 text-slate-500'
                            : 'bg-slate-900/95 border-amber-400/35 text-white shadow-lg'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-amber-300">
                              Nível 2 — Cinto Tático Epóxi Pro
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/40 text-[9px] font-extrabold text-amber-200">
                              5 SLOTS (MÁX)
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-300 leading-snug">
                            Expande a Hotbar da Campanha de 4 para 5 slots (capacidade máxima total com coldres balísticos de engate rápido).
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-amber-400">R$ 650</span>
                        </div>
                      </div>

                      <div className="mt-2.5">
                        {effectiveBeltLevel >= 2 ? (
                          <div className="w-full py-1.5 px-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                            <span>Desbloqueado ✓ (Capacidade Máxima 5 slots)</span>
                          </div>
                        ) : effectiveBeltLevel < 1 ? (
                          <div className="w-full py-1.5 px-2 rounded-xl bg-slate-950/80 border border-white/5 text-slate-500 text-xs font-bold flex items-center justify-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 opacity-60" />
                            <span>Requer Cinto Raiz (Nível 1)</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            data-testid="buy-belt-tier-2-btn"
                            disabled={effectiveCashBRL < 650}
                            onClick={() => handleBuyBeltTier(2)}
                            className={`w-full py-2 px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 transition-all shadow-md ${
                              effectiveCashBRL >= 650
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 cursor-pointer active:scale-95'
                                : 'bg-slate-900/80 text-slate-500 border-white/10 cursor-not-allowed'
                            }`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>
                              {effectiveCashBRL >= 650
                                ? 'Comprar Cinto Tático (R$ 650)'
                                : `Saldo insuficiente (Faltam ${formatCampaignBRL(650 - effectiveCashBRL)})`}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                {/* #endregion */}

                {/* Sub-Aba 2: REPOSIÇÃO DE INSUMOS DE OBRA */}
                {storeSubTab === 'supplies' && (
                  <div className="space-y-3">
                    {prepState.hasPendingDoorDelivery && (
                      <div
                        data-testid="phone-supply-pending-banner"
                        className="rounded-xl bg-emerald-950/50 border border-emerald-400/45 px-3 py-2 text-[11px] text-emerald-200 font-semibold flex items-center gap-2"
                      >
                        <Truck className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Entrega aguardando na porta! Desembale com R2.</span>
                      </div>
                    )}

                    <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1">
                      {SUPPLY_CATALOG.map((item, idx) => {
                        const qty = supplyQuantities[item.id] ?? 0;
                        const isSelected = qty > 0;
                        const isFocused = isGamepadConnected && focusedSupplyIdx === idx;

                        return (
                          <div
                            key={item.id}
                            data-testid={`supply-item-${item.id}`}
                            onMouseEnter={() => setFocusedSupplyIdx(idx)}
                            className={`w-full rounded-xl px-2.5 py-2 border transition-colors flex items-center justify-between gap-2 ${
                              isSelected
                                ? 'bg-amber-500/15 border-amber-400/65 text-white'
                                : 'bg-slate-900/90 border-white/10 text-slate-200'
                            } ${isFocused ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-950' : ''}`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                                style={{ backgroundColor: item.swatch }}
                              />
                              <div className="min-w-0">
                                <div className="text-[11.5px] font-bold leading-tight truncate">
                                  {item.name}
                                </div>
                                <div className="text-[9.5px] text-slate-400 truncate mt-0.5">
                                  {item.boxSizeLabel} · {item.spec}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                data-testid={`supply-qty-dec-${item.id}`}
                                aria-label={`Diminuir quantidade de ${item.name}`}
                                disabled={qty <= 0}
                                onClick={() => adjustSupplyQty(item.id, -1)}
                                className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
                                  qty > 0
                                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-white/15 cursor-pointer'
                                    : 'bg-slate-950/60 text-slate-600 border-white/5 cursor-not-allowed'
                                }`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span
                                data-testid={`supply-qty-value-${item.id}`}
                                className={`w-6 text-center text-xs font-mono font-extrabold tabular-nums ${
                                  qty > 0 ? 'text-amber-300' : 'text-slate-400'
                                }`}
                              >
                                {qty}
                              </span>
                              <button
                                type="button"
                                data-testid={`supply-qty-inc-${item.id}`}
                                aria-label={`Aumentar quantidade de ${item.name}`}
                                disabled={qty >= MAX_QTY_PER_SUPPLY_ITEM}
                                onClick={() => adjustSupplyQty(item.id, 1)}
                                className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
                                  qty < MAX_QTY_PER_SUPPLY_ITEM
                                    ? 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border-amber-400/50 cursor-pointer'
                                    : 'bg-slate-950/60 text-slate-600 border-white/5 cursor-not-allowed'
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      data-testid="supply-confirm-order-btn"
                      disabled={totalSelectedBoxes === 0}
                      onMouseEnter={() => setFocusedSupplyIdx(SUPPLY_CATALOG.length)}
                      onClick={confirmSupplyOrder}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-2 transition-colors ${
                        totalSelectedBoxes > 0
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 shadow-lg cursor-pointer'
                          : 'bg-slate-900/80 text-slate-500 border-white/10 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        {totalSelectedBoxes > 0
                          ? `Confirmar Pedido (${totalSelectedBoxes} ${
                              totalSelectedBoxes === 1 ? 'caixa' : 'caixas'
                            })`
                          : 'Escolha as quantidades'}
                      </span>
                    </button>

                    {orderFeedback && (
                      <div
                        data-testid="phone-supply-feedback"
                        className="rounded-xl bg-emerald-500/15 border border-emerald-400/45 px-3 py-2 text-[10.5px] text-emerald-200 font-semibold leading-snug"
                      >
                        {orderFeedback}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'coatings3d' && (
              <div data-testid="phone-coatings3d-app" className="space-y-3 py-2">
                <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/60 border border-sky-400/40 p-3.5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center text-sky-300 shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-white">
                        Revestimentos 3D (Parede · Piso)
                      </div>
                      <div className="text-[10px] text-sky-300/90 font-medium">
                        Personalize painéis de parede e efeitos de piso 3D
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Abra o painel interativo de acabamentos de parede e piso para escolher padrões geométricos, texturas de madeira, mármores e resinas 3D de alta definição.
                  </p>

                  <button
                    type="button"
                    data-testid="phone-open-coatings3d-drawer-btn"
                    onClick={() => {
                      onClose();
                      onOpenCoatings3d?.();
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold border border-sky-300 flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Abrir Painel de Revestimentos 3D</span>
                  </button>
                </div>
              </div>
            )}

            {/* Aba Etapas (mantida montada offscreen nas demais abas para nunca pausar o iframe de Streaming) */}
            <div
              data-testid="phone-stages-tab-panel"
              aria-hidden={activeTab !== 'stages'}
              style={
                activeTab === 'stages'
                  ? undefined
                  : {
                      position: 'fixed',
                      left: '-9999px',
                      top: '-9999px',
                      opacity: 0,
                      pointerEvents: 'none',
                      width: '310px',
                    }
              }
              className={activeTab === 'stages' ? 'space-y-3' : 'pointer-events-none'}
            >
              {/* 1. Caixa Bluetooth Compacta (1 Linha) + Painel Expansível Streaming / MP3 Local */}
              <div
                data-testid="phone-bluetooth-wrapper"
                className={isAudioPanelOpen ? 'space-y-2' : ''}
              >
                <div
                  data-testid="phone-bluetooth-card"
                  className="rounded-xl bg-slate-900/90 border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-1.5"
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 ${
                        isBtPlaying && isStreamingMode
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : isBtPlaying
                            ? 'bg-sky-500/20 border-sky-400/50 text-sky-300 animate-pulse'
                            : 'bg-slate-800 border-white/10 text-slate-400'
                      }`}
                    >
                      {isStreamingMode && hasStreamingLoaded ? (
                        <Disc3
                          className={`w-3 h-3 ${isBtPlaying ? 'animate-spin' : ''}`}
                          style={{ animationDuration: '4s' }}
                        />
                      ) : (
                        <Bluetooth className="w-3 h-3" />
                      )}
                    </div>
                    <span
                      className={`text-[10.5px] font-bold truncate ${
                        hasAnyAudioSource ? 'text-white' : 'text-slate-400'
                      }`}
                      title={compactAudioLabel}
                    >
                      {compactAudioLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid="phone-bluetooth-play-btn"
                      onClick={() => {
                        if (!hasAnyAudioSource) {
                          setIsAudioPanelOpen(true);
                          return;
                        }
                        if (onToggleBluetooth) {
                          onToggleBluetooth();
                        } else {
                          bluetoothSpeakerAudio.togglePlay();
                        }
                      }}
                      className={`w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                        isBtPlaying
                          ? isStreamingMode
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                            : 'bg-sky-500 text-slate-950 border-sky-300'
                          : 'bg-slate-700 hover:bg-slate-600 text-white border-white/15'
                      }`}
                      title={
                        !hasAnyAudioSource
                          ? 'Abrir Streaming / MP3'
                          : isBtPlaying
                            ? 'Pausar'
                            : 'Tocar'
                      }
                      aria-label={isBtPlaying ? 'Pausar áudio' : 'Tocar áudio'}
                    >
                      {isBtPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    </button>

                    {hasMp3Loaded && (
                      <button
                        type="button"
                        data-testid="phone-bluetooth-next-btn"
                        onClick={() => {
                          if (onNextBluetoothTrack) {
                            onNextBluetoothTrack();
                          } else {
                            bluetoothSpeakerAudio.nextTrack();
                          }
                        }}
                        className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 flex items-center justify-center cursor-pointer"
                        title="Próxima faixa MP3"
                        aria-label="Próxima faixa MP3"
                      >
                        <SkipForward className="w-3 h-3" />
                      </button>
                    )}

                    <div
                      className="flex items-center gap-1 px-1 py-0.5 rounded-md bg-slate-950/70 border border-white/10"
                      title={`Volume: ${volumePct}%`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const nextVol = effectiveVolume > 0 ? 0 : 0.75;
                          if (onChangeBluetoothVolume) {
                            onChangeBluetoothVolume(nextVol);
                          } else {
                            bluetoothSpeakerAudio.setVolume(nextVol);
                          }
                        }}
                        className="text-slate-400 hover:text-white cursor-pointer flex items-center justify-center"
                        title={effectiveVolume > 0 ? 'Mutar' : 'Restaurar volume'}
                        aria-label={effectiveVolume > 0 ? 'Mutar áudio' : 'Restaurar volume'}
                      >
                        {effectiveVolume === 0 ? (
                          <VolumeX className="w-3 h-3 text-rose-400" />
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.02"
                        value={effectiveVolume}
                        aria-label="Volume da Caixa Bluetooth"
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (onChangeBluetoothVolume) {
                            onChangeBluetoothVolume(v);
                          } else {
                            bluetoothSpeakerAudio.setVolume(v);
                          }
                        }}
                        className="w-10 h-1 accent-sky-400 bg-slate-800 rounded-lg cursor-pointer"
                      />
                    </div>

                    <button
                      type="button"
                      data-testid="phone-bluetooth-source-toggle"
                      onClick={() => setIsAudioPanelOpen((prev) => !prev)}
                      className={`h-6 px-1.5 rounded-md border text-[9.5px] font-extrabold flex items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isAudioPanelOpen
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                          : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-200'
                      }`}
                      title="Abrir opções de Link de Streaming e MP3 Local"
                    >
                      <span>URL / MP3</span>
                      {isAudioPanelOpen ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Painel Expansível: Link de Streaming & MP3 Local (sempre montado offscreen quando recolhido para manter iframe ativo) */}
                <div
                  data-testid="phone-bluetooth-panel"
                  aria-hidden={!isAudioPanelOpen}
                  style={
                    isAudioPanelOpen
                      ? undefined
                      : {
                          position: 'fixed',
                          left: '-9999px',
                          top: '-9999px',
                          opacity: 0,
                          pointerEvents: 'none',
                          width: '310px',
                        }
                  }
                  className={
                    isAudioPanelOpen
                      ? 'rounded-2xl bg-slate-900/95 border border-white/10 p-2.5 space-y-2.5'
                      : 'pointer-events-none'
                  }
                >
                  {/* Seletor de Fonte: exclusivamente Streaming | MP3 Local */}
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950/90 border border-white/10">
                    <button
                      type="button"
                      data-testid="phone-audio-tab-streaming"
                      onClick={() => {
                        setAudioSourceTab('streaming');
                        if (hasStreamingLoaded) {
                          bluetoothSpeakerAudio.setMode('spotify');
                        }
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        audioSourceTab === 'streaming'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-emerald-300 hover:bg-white/5'
                      }`}
                    >
                      <Disc3 className="w-3 h-3 shrink-0" />
                      <span>Link de Streaming</span>
                    </button>
                    <button
                      type="button"
                      data-testid="phone-audio-tab-mp3"
                      onClick={() => {
                        setAudioSourceTab('mp3');
                        if (hasMp3Loaded) {
                          bluetoothSpeakerAudio.setMode('mp3');
                        }
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        audioSourceTab === 'mp3'
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-sky-300 hover:bg-white/5'
                      }`}
                    >
                      <Music2 className="w-3 h-3 shrink-0" />
                      <span>MP3 Local</span>
                    </button>
                  </div>

                  {/* Fonte 1: Link de Streaming (mantido no DOM offscreen quando na aba MP3 para nunca recarregar) */}
                  <div
                    aria-hidden={audioSourceTab !== 'streaming'}
                    style={
                      audioSourceTab === 'streaming'
                        ? undefined
                        : {
                            position: 'fixed',
                            left: '-9999px',
                            top: '-9999px',
                            opacity: 0,
                            pointerEvents: 'none',
                            width: '310px',
                          }
                    }
                    className="space-y-2"
                  >
                    {hasStreamingLoaded && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between px-0.5 text-[10.5px]">
                          <div className="flex items-center gap-1.5 font-bold text-emerald-400 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                            <span className="truncate">Player · {currentProviderName}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setIsChangingStreaming((prev) => !prev)}
                              className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-emerald-300 hover:underline cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{isChangingStreaming ? 'Ocultar' : 'Trocar'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleDeleteStreaming}
                              className="flex items-center gap-1 text-[10px] text-rose-400 hover:text-rose-300 hover:underline font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Excluir</span>
                            </button>
                          </div>
                        </div>

                        {streamingResult?.kind === 'audio' ? (
                          <div className="p-2.5 rounded-xl bg-slate-950/90 border border-emerald-500/30 space-y-1.5">
                            <div className="text-[10.5px] font-bold text-emerald-300 flex items-center gap-1.5">
                              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                              <span>Transmissão de Áudio Direto</span>
                            </div>
                            <audio
                              controls
                              src={streamingResult.src}
                              className="w-full h-9 rounded-lg accent-emerald-500"
                              autoPlay
                            />
                          </div>
                        ) : (
                          <div
                            className="relative rounded-xl overflow-hidden bg-black/80 border border-emerald-500/30 shadow-lg"
                            style={{ height: `${streamingHeight}px` }}
                          >
                            <iframe
                              src={streamingResult?.src || btState.spotifyEmbedUrl || ''}
                              width="100%"
                              height={streamingHeight}
                              frameBorder="0"
                              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                              loading="lazy"
                              title={`${currentProviderName} Player`}
                              className="w-full h-full rounded-xl"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {(!hasStreamingLoaded || isChangingStreaming) && (
                      <div className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-2">
                        <div className="text-[10.5px] font-bold text-slate-200 flex items-center justify-between">
                          <span>Link de Streaming ou &lt;iframe&gt;</span>
                          {hasStreamingLoaded && (
                            <button
                              type="button"
                              onClick={() => setIsChangingStreaming(false)}
                              className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
                            >
                              Voltar
                            </button>
                          )}
                        </div>

                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            data-testid="phone-streaming-url-input"
                            value={streamingInput}
                            onChange={(e) => {
                              setStreamingInput(e.target.value);
                              if (streamingError) setStreamingError(null);
                            }}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === 'Enter') handleLoadStreaming();
                            }}
                            placeholder="Spotify, YouTube, Deezer, SoundCloud, MP3 ou <iframe>..."
                            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 focus:border-emerald-500 focus:outline-none text-[11px] text-white placeholder-slate-500"
                          />
                          <button
                            type="button"
                            data-testid="phone-streaming-load-btn"
                            onClick={() => handleLoadStreaming()}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold shrink-0 cursor-pointer"
                          >
                            Carregar
                          </button>
                        </div>

                        {streamingError && (
                          <div className="flex items-start gap-1.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10.5px]">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                            <span>{streamingError}</span>
                          </div>
                        )}

                        <div className="pt-1.5 border-t border-white/10 space-y-1">
                          <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider block">
                            Sugestões Rápidas para a Obra:
                          </span>
                          <div className="grid grid-cols-1 gap-1">
                            {STREAMING_JOBSITE_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => {
                                  setStreamingInput(preset.url);
                                  handleLoadStreaming(preset.url);
                                }}
                                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/5 hover:border-emerald-500/40 text-left text-[11px] transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Disc3 className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <span className="font-semibold text-slate-200 truncate">
                                    {preset.title}
                                  </span>
                                </div>
                                <span className="text-[9.5px] text-slate-400 shrink-0">
                                  {preset.subtitle}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Fonte 2: MP3 Local do Computador */}
                  {audioSourceTab === 'mp3' && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        data-testid="phone-mp3-upload-btn"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-2 px-3 rounded-xl bg-slate-950 hover:bg-sky-950/60 border border-sky-500/40 hover:border-sky-400/70 text-sky-200 text-[11px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-sky-400" />
                        <span>Carregar MP3 do Computador</span>
                      </button>

                      {hasMp3Loaded ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between px-0.5 text-[10px] text-slate-400">
                            <span>{btState.mp3Playlist.length} faixa(s) carregada(s)</span>
                            <button
                              type="button"
                              onClick={() => bluetoothSpeakerAudio.clearMp3Playlist()}
                              className="text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
                            >
                              Limpar lista
                            </button>
                          </div>
                          <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
                            {btState.mp3Playlist.map((item, idx) => {
                              const isCurrentMp3 =
                                btState.mode === 'mp3' && btState.trackIndex === idx;
                              return (
                                <button
                                  key={`${item.name}-${idx}`}
                                  type="button"
                                  onClick={() => {
                                    bluetoothSpeakerAudio.setMode('mp3');
                                    if (onSelectBluetoothTrack) {
                                      onSelectBluetoothTrack(idx);
                                    } else {
                                      bluetoothSpeakerAudio.selectTrack(idx);
                                    }
                                    if (!btState.isPlaying) {
                                      if (onToggleBluetooth) {
                                        onToggleBluetooth();
                                      } else {
                                        bluetoothSpeakerAudio.play();
                                      }
                                    }
                                  }}
                                  className={`w-full px-2 py-1.5 rounded-lg border text-left text-[10.5px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                    isCurrentMp3
                                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-100 font-bold'
                                      : 'bg-slate-950/75 border-white/5 text-slate-300 hover:bg-slate-800/80'
                                  }`}
                                >
                                  <span className="truncate">
                                    {idx + 1}. {item.name}
                                  </span>
                                  {isCurrentMp3 && isBtPlaying && (
                                    <span className="text-[9px] text-sky-300 font-mono shrink-0">
                                      TOCANDO
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl bg-slate-950/75 border border-white/5 px-2.5 py-2 text-[10.5px] text-slate-400 leading-snug">
                          Selecione arquivos <span className="text-slate-200 font-semibold">.mp3, .wav, .ogg ou .m4a</span> do seu computador para tocar na obra com som espacial.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Etapa Atual em Destaque no Topo */}
                <div
                  data-testid="phone-current-stage-card"
                  className="rounded-2xl bg-gradient-to-br from-cyan-950/90 via-slate-900 to-slate-900 border border-cyan-400/50 p-3 space-y-1.5 shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-[10px] font-extrabold text-cyan-300 flex items-center justify-center shrink-0">
                        {currentActiveStage.stepNumber}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider font-extrabold text-cyan-300 truncate">
                        Etapa Atual em Destaque
                      </span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-300 shrink-0">
                      {completedStagesCount}/{stages.length}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-white leading-snug">
                    {currentActiveStage.title}
                  </div>
                  <div className="text-[10.5px] text-slate-300 leading-snug">
                    {currentActiveStage.subtitle}
                  </div>
                </div>

                {/* 3. Lista das 6 Etapas Profissionais Reais */}
                <div
                  data-testid="phone-stages-list"
                  className="rounded-2xl bg-slate-900/90 border border-white/10 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-xs font-extrabold text-white">
                        Guia Completo da Obra
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-cyan-300 font-bold tabular-nums">
                      {completedStagesCount}/6 Concluídas
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {stages.map((stage) => {
                      const isCurrent = stage.stepNumber === currentActiveStage.stepNumber && !stage.done;
                      return (
                        <div
                          key={stage.id}
                          className={`rounded-xl px-2.5 py-2 border transition-colors ${
                            stage.done
                              ? 'bg-emerald-950/35 border-emerald-500/35'
                              : isCurrent
                                ? 'bg-cyan-950/40 border-cyan-400/50'
                                : 'bg-slate-950/75 border-white/8'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2 min-w-0">
                              {stage.done ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <span
                                  className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                                    isCurrent
                                      ? 'bg-cyan-500 text-slate-950 font-extrabold'
                                      : 'bg-slate-800 border border-slate-600 text-cyan-300'
                                  }`}
                                >
                                  {stage.stepNumber}
                                </span>
                              )}
                              <div className="min-w-0">
                                <div
                                  className={`text-[11.5px] font-bold leading-snug ${
                                    stage.done
                                      ? 'text-emerald-200'
                                      : isCurrent
                                        ? 'text-cyan-200 font-extrabold'
                                        : 'text-slate-100'
                                  }`}
                                >
                                  {stage.title}
                                </div>
                                <div className="text-[10px] text-slate-400 leading-snug mt-0.5">
                                  {stage.subtitle}
                                </div>
                              </div>
                            </div>
                            {stage.progressLabel && (
                              <span
                                className={`text-[9.5px] font-mono px-1.5 py-0.5 rounded-md shrink-0 ${
                                  stage.done
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : isCurrent
                                      ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                                      : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {stage.progressLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Indicadores Somente Leitura de EPIs (Joelheira, Sapato Prego e Óculos) */}
                <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Proteção & EPIs (Status)</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] py-0.5 border-b border-white/5">
                    <span className="text-slate-300">🦵 Joelheira em Gel</span>
                    <span className={isKneePadsEquipped ? 'text-emerald-300 font-bold' : 'text-slate-500 font-medium'}>
                      {isKneePadsEquipped ? 'Equipada' : 'Na Caixa'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] py-0.5 border-b border-white/5">
                    <span className="text-slate-300">🥾 Sapato Prego</span>
                    <span className={isSpikedShoesEquipped ? 'text-emerald-300 font-bold' : 'text-slate-500 font-medium'}>
                      {isSpikedShoesEquipped ? 'Equipado' : 'Na Caixa'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] py-0.5">
                    <span className="text-slate-300">🥽 Óculos de Proteção</span>
                    <span className={isSafetyGlassesEquipped ? 'text-emerald-300 font-bold' : 'text-slate-500 font-medium'}>
                      {isSafetyGlassesEquipped ? 'Equipado' : 'Na Caixa'}
                    </span>
                  </div>
                </div>

                {/* Substrato & Ações da Base */}
                <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/50 shrink-0 shadow-inner"
                        style={{ backgroundColor: substrateProfile.swatch }}
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                          Substrato Atual
                        </div>
                        <div className="text-xs font-bold text-white truncate">
                          {substrateProfile.title}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 tabular-nums ${riskBadgeClass}`}
                    >
                      Aderência {adhesionReport.adhesionIndex}%
                    </span>
                  </div>

                  {adhesionReport.steps.some((s) => s.source === 'care' && s.careStepId) && (
                    <div className="pt-1.5 border-t border-white/10 space-y-1">
                      {adhesionReport.steps
                        .filter((step) => step.source === 'care' && step.careStepId)
                        .map((step) => (
                          <div
                            key={step.id}
                            className="flex items-center justify-between gap-2 py-1 px-2 rounded-xl bg-slate-950/75 border border-white/8"
                          >
                            <span className="text-[10.5px] text-slate-200 truncate">
                              {step.done ? '✓' : '○'} {step.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleSubstrateCareStep(step.careStepId!)}
                              className={`px-2 py-0.5 rounded-md text-[9.5px] font-extrabold shrink-0 border cursor-pointer ${
                                step.done
                                  ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50'
                                  : 'bg-amber-500/25 text-amber-200 border-amber-400/50'
                              }`}
                            >
                              {step.done ? 'Feito' : 'Executar'}
                            </button>
                          </div>
                        ))}
                    </div>
                  )}

                  {isCeramicWet && (
                    <button
                      type="button"
                      disabled={Boolean(prepState.isCeramicDryingActive)}
                      onClick={onTriggerCeramicDrying}
                      className="w-full py-1.5 px-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>Secar Cerâmica ({prepState.ceramicMoisturePct}%)</span>
                    </button>
                  )}
                </div>
            </div>
          </div>

          {/* Rodapé do Smartphone */}
          <div className="px-4 pt-2 pb-2.5 border-t border-white/10 bg-slate-950/95 flex flex-col items-center gap-2">
            <div className="text-[10px] text-slate-400 font-medium text-center">
              <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-200 font-mono text-[9px]">ESC</kbd> / <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-200 font-mono text-[9px]">C</kbd> para guardar o celular
            </div>
            <div className="w-28 h-1 rounded-full bg-slate-600/70" />
          </div>
        </div>
      </div>
    </div>
  );
};
