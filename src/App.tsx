import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  DoorOpen,
  Settings,
  ChevronDown,
  ChevronUp,
  Smartphone,
  Droplets,
  Gamepad2,
  Sliders,
  // #region Free Sim Configurator Import
  Building2,
  // #endregion
  // #region Before/After Photo Modal Import
  Camera,
  // #endregion
  Lock,
  // #region Streamlined Pause Panel & Top Right HUD Icons
  Play,
  RotateCcw,
  Sparkles,
  ArrowUpRight,
  Pause,
  Home,
  LogOut,
  Briefcase,
  Volume2,
  VolumeX,
  // #endregion
} from 'lucide-react';
import {
  initSceneEngine,
  SceneEngine,
  GraphicsQualityPreset,
  ToolboxInventorySnapshot,
  // #region Free Sim Configurator Engine Types
  type SandboxCustomRoomSelectionId,
  // #endregion
} from './scene/engine.ts';
import {
  getRealismMode,
  setRealismMode,
  type RealismMode,
} from './scene/workstation/mixingStation.ts';
// #region Dynamic Belt Dual-Hand Snapshot Type Import
import type { DualHandHudSnapshot } from './utils/dualHandSystem.ts';
// #endregion
// #region Free Sim Configurator Modal & Custom Room Types
import type { CoberturaDuplexVinyl3DPresetId } from './scene/customRooms.ts';
const FreeSimConfiguratorModal = React.lazy(() =>
  import('./components/FreeSimConfiguratorModal.tsx').then((m) => ({
    default: m.FreeSimConfiguratorModal,
  }))
);
// #endregion
// #region Before/After Photo Modal Component Import
const BeforeAfterPhotoModal = React.lazy(() =>
  import('./components/BeforeAfterPhotoModal.tsx').then((m) => ({
    default: m.BeforeAfterPhotoModal,
  }))
);
// #endregion
import { BeforeAfterSlider } from './components/BeforeAfterSlider.tsx';
import {
  DraggableMenu,
  PORCELAIN_FINISHES,
  WALL_FINISHES,
  WORK_TOOLS_LIST,
} from './components/DraggableMenu.tsx';
import { SimulationHUD, SIMULATION_STEPS } from './components/SimulationHUD.tsx';
import { MainMenuScreen } from './components/MainMenuScreen.tsx';
// #region Portfolio Showcase Bar (Showroom / Catalogo) Lazy Import
import type { PortfolioCameraPreset } from './components/PortfolioShowcaseBar.tsx';
const PortfolioShowcaseBar = React.lazy(() =>
  import('./components/PortfolioShowcaseBar.tsx').then((m) => ({
    default: m.PortfolioShowcaseBar,
  }))
);
// #endregion
// #region Campaign Modals Lazy Imports (Prologue, CareerHub, DeliveryReport)
const CampaignPrologueModal = React.lazy(() =>
  import('./components/CampaignPrologueModal.tsx').then((m) => ({
    default: m.CampaignPrologueModal,
  }))
);
const CampaignCareerHub = React.lazy(() =>
  import('./components/CampaignCareerHub.tsx').then((m) => ({
    default: m.CampaignCareerHub,
  }))
);
const CampaignDeliveryReportModal = React.lazy(() =>
  import('./components/CampaignDeliveryReportModal.tsx').then((m) => ({
    default: m.CampaignDeliveryReportModal,
  }))
);
// #endregion
import { CampaignJobChecklistHud } from './components/CampaignJobChecklistHud.tsx';
import {
  ChemistryTelemetryHud,
  resolveTecnopoxiPotLifeDisplaySec,
} from './components/ChemistryTelemetryHud.tsx';
import { FirstPersonArmsOverlay } from './components/Floor.tsx';
// #region Paulao Phone Modal (Celular / WhatsApp) Lazy Import
import type { SupplyOrderLine } from './components/PaulaoPhoneModal.tsx';
const PaulaoPhoneModal = React.lazy(() =>
  import('./components/PaulaoPhoneModal.tsx').then((m) => ({
    default: m.PaulaoPhoneModal,
  }))
);
// #endregion
import { SimulationViewport } from './components/SimulationViewport.tsx';
import { TapeMeasurementHud } from './components/TapeMeasurementHud.tsx';
import { SurfaceCoatingsHud } from './components/SurfaceCoatingsHud.tsx';
import type {
  WallApplicationConfig,
  WallApplicationHudState,
  WallSideId,
} from './scene/wallApplication3D.ts';
import type {
  FloorWallpaperConfig,
  FloorWallpaperHudState,
} from './scene/floorWallpaper3D.ts';
import { DeliveryZoneSelectionHud } from './components/DeliveryZoneSelectionHud.tsx';
// #region Toolbox Inventory Modal Lazy Import
const ToolboxInventoryModal = React.lazy(() =>
  import('./components/ToolboxInventoryModal.tsx').then((m) => ({
    default: m.ToolboxInventoryModal,
  }))
);
// #endregion
import { QuickHotbarHud } from './components/QuickHotbarHud.tsx';
import { ToolThumbnail } from './components/ToolThumbnail.tsx';
// #region Controls Settings Modal Lazy Import
import type {
  TouchControlsPreset,
  TouchPresetConfig,
  KeyBindingConfig,
} from './components/ControlsSettingsModal.tsx';
const ControlsSettingsModal = React.lazy(() =>
  import('./components/ControlsSettingsModal.tsx').then((m) => ({
    default: m.ControlsSettingsModal,
  }))
);
// #endregion
import { GuidedNextStepCard } from './components/GuidedNextStepCard.tsx';
import { resolveGuidedNextStep } from './utils/guidedStepResolver.ts';
import type {
  DeliveryDropZoneId,
  DeliveryZoneSelectionHudState,
} from './scene/doorDeliveryActor3D.ts';
import { globalStartButtonGate } from './utils/gamepadNavigation.ts';
import { bluetoothSpeakerAudio } from './utils/bluetoothSpeakerAudio.ts';
import { menuMusic } from './utils/menuMusic.ts';
import {
  adaptiveAudioManager,
  unlockAdaptiveAudio,
  setAudioSceneMode,
  setToolDucking,
  playStageTransitionStinger,
  setAudioMuted,
  isAudioMuted,
  type AdaptiveAudioSceneMode,
} from './utils/adaptiveAudioManager.ts';
import {
  createDefaultCustomTextureSettings,
  hydrateShowroomImagesFromIdb,
  loadShowroomStateSync,
  saveShowroomState,
  SHOWROOM_ROOM_PRESETS,
  type ShowroomCustomSurfaceTarget,
  type ShowroomCustomTextureSettings,
  type ShowroomLightingPreset,
  type ShowroomPersistedState,
  type ShowroomRoomPresetId,
} from './utils/showroomCustomUpload.ts';
// #region DevCalibrationPanel Lazy Import
const DevCalibrationPanel = React.lazy(() =>
  import('./components/DevCalibrationPanel.tsx').then((m) => ({
    default: m.DevCalibrationPanel,
  }))
);
// #endregion
import {
  getUniversalCalibratorState,
  subscribeDevCalibration,
} from './scene/devCalibration.ts';
import type { ApplicationStepId } from './scene/floorCleaning.ts';
import {
  saveBucketBlueGlbToIndexedDB,
  saveBucketYellowGlbToIndexedDB,
  saveGallonHardenerGlbToIndexedDB,
  saveGallonResinGlbToIndexedDB,
  savePaulaoGlbToIndexedDB,
  saveMisturadorGlbToIndexedDB,
  saveToolboxGlbToIndexedDB,
  saveVacuumGlbToIndexedDB,
  saveVapoGlbToIndexedDB,
} from './utils/paulaoGlbStorage.ts';
import {
  AppMode,
  GameplayViewMode,
  PorcelainFinish,
  PortfolioViewMode,
  WallFinish,
  ToolType,
  MeasurementMode,
  EnvironmentId,
  SubstrateType,
  CareerLevel,
  CareerTitle,
  PaulaoPowerUp,
  PaulaoSkinPreset,
  PaulaoState,
  PreparationState,
  LevelingHudState,
  SubstrateCareStepId,
  TechnicalWorkReport,
  VapoPressureMode,
  VapoNozzleAngle,
} from './types.ts';
import {
  ENVIRONMENTS_MAP,
  formatMeasurementBanner,
  TOOL_PRICES,
  isToolUnlockedForLevel,
  calculateBudget,
  calculateCareerLevel,
  evaluateFloorQuality,
  calculateContractPayout,
} from './utils/pricing.ts';
import {
  canAcceptContract,
  computeCampaignEngineModifiers,
  deriveCampaignStats,
  evaluateCampaignContractDelivery,
  getCampaignContractById,
  isContractCompleted,
  loadCampaignCareerState,
  purchaseCampaignUpgrade,
  recordCampaignContractCompletion,
  resetCampaignCareerState,
  saveCampaignCareerState,
  type CampaignCareerStateV2,
  type CampaignContractV2,
  type CampaignDeliveryEvaluation,
  type CampaignUpgradeId,
} from './utils/campaignV2.ts';
import { toolSfx } from './utils/toolAudio.ts';
import {
  createDefaultSubstrateCareState,
  evaluateSubstrateAdhesion,
  getSubstrateSelectionToast,
  getSubstrateTechProfile,
} from './utils/substratePrep.ts';

// #region Controls Settings Types & Default Bindings (Decoupled for Lazy Chunk Splitting)
const TOUCH_PRESETS: Record<TouchControlsPreset, TouchPresetConfig> = {
  destro_padrao: {
    id: 'destro_padrao',
    label: 'Destro Padrão',
    description: 'Analógico na esquerda, botões de ação na direita. Ergonomia ideal para destros.',
    joystickPosition: 'left',
    buttonsPosition: 'right',
    scale: 'normal',
  },
  canhoto_invertido: {
    id: 'canhoto_invertido',
    label: 'Canhoto Invertido',
    description: 'Analógico na direita, botões de ação na esquerda. Ergonomia espelhada para canhotos.',
    joystickPosition: 'right',
    buttonsPosition: 'left',
    scale: 'normal',
  },
  botoes_grandes: {
    id: 'botoes_grandes',
    label: 'Botões Grandes',
    description: 'Botões e analógico com escala ampliada (+30%) e maior área de toque para máxima acessibilidade.',
    joystickPosition: 'left',
    buttonsPosition: 'right',
    scale: 'large',
  },
};

const DEFAULT_KEY_BINDINGS: Record<string, KeyBindingConfig> = {
  move_forward: {
    actionId: 'move_forward',
    name: 'Avançar (Frente)',
    category: 'Movimentação',
    key: 'KeyW',
    label: 'W',
    secondaryKey: 'ArrowUp',
    secondaryLabel: '↑',
  },
  move_backward: {
    actionId: 'move_backward',
    name: 'Recuar (Trás)',
    category: 'Movimentação',
    key: 'KeyS',
    label: 'S',
    secondaryKey: 'ArrowDown',
    secondaryLabel: '↓',
  },
  move_left: {
    actionId: 'move_left',
    name: 'Mover Esquerda (Strafe)',
    category: 'Movimentação',
    key: 'KeyA',
    label: 'A',
    secondaryKey: 'ArrowLeft',
    secondaryLabel: '←',
  },
  move_right: {
    actionId: 'move_right',
    name: 'Mover Direita (Strafe)',
    category: 'Movimentação',
    key: 'KeyD',
    label: 'D',
    secondaryKey: 'ArrowRight',
    secondaryLabel: '→',
  },
  sprint: {
    actionId: 'sprint',
    name: 'Correr / Acelerar',
    category: 'Movimentação',
    key: 'ShiftLeft',
    label: 'Shift',
    secondaryKey: 'ShiftRight',
    secondaryLabel: 'Shift Dir',
  },
  strafe_lock: {
    actionId: 'strafe_lock',
    name: 'Travar Strafe Lateral',
    category: 'Movimentação',
    key: 'KeyR',
    label: 'R',
    secondaryKey: 'AltLeft',
    secondaryLabel: 'Alt',
  },
  interact: {
    actionId: 'interact',
    name: 'Interagir / Pegar Item',
    category: 'Ações Principais',
    key: 'KeyE',
    label: 'E',
  },
  action_use: {
    actionId: 'action_use',
    name: 'Usar Ferramenta / Aplicar',
    category: 'Ações Principais',
    key: 'KeyX',
    label: 'X',
    secondaryKey: 'Space',
    secondaryLabel: 'Espaço',
  },
  stow_tool: {
    actionId: 'stow_tool',
    name: 'Guardar / Colocar na Bancada',
    category: 'Ações Principais',
    key: 'KeyQ',
    label: 'Q',
  },
  lower_shelf: {
    actionId: 'lower_shelf',
    name: 'Guardar Prateleira Baixa',
    category: 'Ações Principais',
    key: 'KeyB',
    label: 'B',
  },
  camera_view: {
    actionId: 'camera_view',
    name: 'Alternar Câmera 1P / 3P',
    category: 'Visão & HUD',
    key: 'KeyV',
    label: 'V',
  },
  phone: {
    actionId: 'phone',
    name: 'Celular do Paulão',
    category: 'Visão & HUD',
    key: 'KeyC',
    label: 'C',
    secondaryKey: 'Tab',
    secondaryLabel: 'Tab',
  },
  guide_toggle: {
    actionId: 'guide_toggle',
    name: 'Guia Próximo Passo',
    category: 'Visão & HUD',
    key: 'KeyH',
    label: 'H',
  },
  vapo_pressure: {
    actionId: 'vapo_pressure',
    name: 'Pressão Lavadora Vapo',
    category: 'Visão & HUD',
    key: 'KeyF',
    label: 'F',
  },
  slot_1: {
    actionId: 'slot_1',
    name: 'Cinto: Slot 1',
    category: 'Cinto Rápido',
    key: 'Digit1',
    label: '1',
  },
  slot_2: {
    actionId: 'slot_2',
    name: 'Cinto: Slot 2',
    category: 'Cinto Rápido',
    key: 'Digit2',
    label: '2',
  },
  slot_3: {
    actionId: 'slot_3',
    name: 'Cinto: Slot 3',
    category: 'Cinto Rápido',
    key: 'Digit3',
    label: '3',
  },
  slot_4: {
    actionId: 'slot_4',
    name: 'Cinto: Slot 4',
    category: 'Cinto Rápido',
    key: 'Digit4',
    label: '4',
  },
  slot_5: {
    actionId: 'slot_5',
    name: 'Cinto: Slot 5',
    category: 'Cinto Rápido',
    key: 'Digit5',
    label: '5',
  },
};

export {
  TOUCH_PRESETS,
  DEFAULT_KEY_BINDINGS,
  type TouchControlsPreset,
  type TouchPresetConfig,
  type KeyBindingConfig,
};
// #endregion

// #region DevCalibrationPanel F9 Auto-Open Mount Helper
function DevCalibrationPanelAutoOpenMount() {
  const hasDispatchedInitialF9Ref = useRef(false);
  useEffect(() => {
    if (hasDispatchedInitialF9Ref.current) return;
    hasDispatchedInitialF9Ref.current = true;
    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'F9',
        code: 'F9',
        bubbles: true,
        cancelable: true,
      })
    );
  }, []);
  return <DevCalibrationPanel />;
}
// #endregion

// Initialize global JS progression variables at module load
if (typeof window !== 'undefined') {
  window.dinheiro = 0;
  window.experiencia = 0;
  window.nivelProfissional = 1;
}

export const TECNOPOXI_EDITION =
  import.meta.env.VITE_EDITION === 'tecnopoxi_demo' ||
  (import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('edition') === 'tecnopoxi_demo');

const PARTNER_SCHOOL_ACCESS_STORAGE_KEY = 'epoxi_partner_school_access';
const PRO_UNLOCKED_STORAGE_KEY = 'epoxi_pro_unlocked';
const TECNOPOXI_CLASS_CODES = new Set(['TECNO-1912', 'TECNO1226']);
const TECNOPOXI_CLASS_CODE_EXPIRY_MS = new Date(2026, 11, 26, 23, 59, 59, 999).getTime();

export interface PartnerClassCodeValidationResult {
  valid: boolean;
  code: string;
  message?: string;
}

export function validateTecnopoxiClassCode(
  rawCode: string,
  now: Date = new Date()
): PartnerClassCodeValidationResult {
  const normalized = rawCode.trim().toUpperCase();
  if (!TECNOPOXI_CLASS_CODES.has(normalized)) {
    return { valid: false, code: normalized, message: 'Código de turma inválido' };
  }
  if (now.getTime() > TECNOPOXI_CLASS_CODE_EXPIRY_MS) {
    return { valid: false, code: normalized, message: 'Código de turma expirado' };
  }
  return { valid: true, code: normalized };
}

function getInitialAppMode(): AppMode {
  if (typeof window === 'undefined') return 'menu';
  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get('mode');
  if (modeParam === 'sandbox') return 'sandbox';
  if (!TECNOPOXI_EDITION && modeParam === 'campaign') return 'campaign';
  if (params.get('autostart') === '1') return 'sandbox';
  return 'menu';
}

// #region Top Central Hotbar Helpers & Consumed Materials Card
type HotbarStageGroup = 'stage_1_2' | 'stage_3' | 'stage_4_5';

interface HotbarContextualSlotDef {
  slotKey: string;
  label: string;
  shortLabel: string;
  toolId: string;
  thumbnailToolId?: string;
  matchToolIds: string[];
  kind: 'tool' | 'heavy_floor' | 'action';
  isOneClickCombo?: boolean;
  comboBadge?: string;
  actionId?: 'store_or_discard' | 'clean_solvent';
}

const HOTBAR_TOOL_NAMES: Record<string, string> = {
  manual_tape: 'Trena Manual',
  laser_meter: 'Trena Laser',
  trena: 'Trena',
  spirit_level: 'Régua de Nível',
  regua_nivel: 'Régua de Nível',
  desempenadeira: 'Desempenadeira',
  desempenadeira_manual: 'Desemp. Manual',
  rodo_dentado: 'Rodo Dentado',
  rodo_nivelador: 'Rodo Nivelador',
  rolo_quebra_bolhas: 'Rolo Fura-Bolhas',
  rolo_fura_bolhas: 'Rolo Fura-Bolhas',
  rolo_primer: 'Rolo + Primer Selador',
  soprador_termico: 'Soprador Térmico',
  orbital_sander: 'Lixadeira Orbital',
  lixadeira: 'Lixadeira Orbital',
  aspirador: 'Aspirador Industrial',
  pressure_washer: 'Lavadora WAP',
  rubber_mallet: 'Martelo de Borracha',
  martelo_borracha: 'Martelo de Borracha',
  degreaser_bottle: 'Desengraxante',
  desengraxante: 'Desengraxante',
  masking_tape: 'Fita Crepe',
  fita_crepe: 'Fita Crepe',
  primer_gallon: 'Primer Epóxi (Selador de Ancoragem — 100% do Piso)',
  primer_putty: 'Desempenadeira + Massa',
  espatula_acabamento: 'Espátula',
  espatula: 'Espátula',
};

function getHotbarToolName(id: string): string {
  if (id === 'primer_putty') return 'Desempenadeira + Massa';
  return HOTBAR_TOOL_NAMES[id] || id;
}

function sanitizeTechnicalReport(report: TechnicalWorkReport | null): TechnicalWorkReport | null {
  if (!report) return null;
  const defects = report.defects.map((msg) => {
    if (
      /sem primer/i.test(msg) ||
      (/primer/i.test(msg) && (/cobertura/i.test(msg) || /selador/i.test(msg) || /aplicad/i.test(msg) || /desplacamento/i.test(msg) || /ancoragem/i.test(msg)))
    ) {
      return 'Falha de Ancoragem (risco de desplacamento): Primer Epóxi deve cobrir 100% da área preparada';
    }
    return msg;
  });
  return {
    ...report,
    defects,
  };
}

interface ConsumedMaterialsSummaryData {
  items: Array<{
    id: string;
    name: string;
    detail: string;
    qtyLabel: string;
    unitCostLabel: string;
    totalCostBRL: number;
    badge: string;
    icon: string;
  }>;
  totalCostBRL: number;
  areaUsedM2: number;
  isRealDataFromWorkstation: boolean;
}

function computeConsumedMaterialsBreakdown(
  areaM2: number,
  wsSummary?: {
    fitaCrepeMetros?: number;
    discosLixaQtd?: number;
    rolosAntiGotaQtd?: number;
    baldesGraduadosQtd?: number;
    solventeLitros?: number;
    kitsEpiLuvasPff2?: number;
  } | null
): ConsumedMaterialsSummaryData {
  const safeArea = Math.max(8, areaM2 || 16);
  const perimeterEst = Number((Math.sqrt(safeArea) * 4 * 1.15).toFixed(1));
  const hasRealData = Boolean(
    wsSummary &&
      ((wsSummary.fitaCrepeMetros ?? 0) > 0 ||
        (wsSummary.discosLixaQtd ?? 0) > 0 ||
        (wsSummary.rolosAntiGotaQtd ?? 0) > 0 ||
        (wsSummary.baldesGraduadosQtd ?? 0) > 0 ||
        (wsSummary.solventeLitros ?? 0) > 0 ||
        (wsSummary.kitsEpiLuvasPff2 ?? 0) > 0)
  );

  // 1. Fita Crepe Automotiva 48mm (isolamento de rodapés e bordas)
  const fitaMetros = wsSummary?.fitaCrepeMetros && wsSummary.fitaCrepeMetros > 0
    ? wsSummary.fitaCrepeMetros
    : Math.max(16, Math.round(perimeterEst));
  const fitaRolos = Math.max(1, Math.ceil(fitaMetros / 50));
  const fitaUnitCost = 18.5;
  const fitaCost = fitaRolos * fitaUnitCost;

  // 2. Discos de Lixa (#36 / #60 / #120) (preparo mecânico do substrato)
  const lixaQtd = wsSummary?.discosLixaQtd && wsSummary.discosLixaQtd > 0
    ? wsSummary.discosLixaQtd
    : Math.max(3, Math.ceil(safeArea / 6));
  const lixaUnitCost = 12.0;
  const lixaCost = lixaQtd * lixaUnitCost;

  // 3. Rolos Epóxi Anti-Gota 23cm / 9cm (aplicação descartável de Primer / PU)
  const rolosQtd = wsSummary?.rolosAntiGotaQtd && wsSummary.rolosAntiGotaQtd > 0
    ? wsSummary.rolosAntiGotaQtd
    : Math.max(1, Math.ceil(safeArea / 25));
  const roloUnitCost = 28.0;
  const roloCost = rolosQtd * roloUnitCost;

  // 4. Baldes Plásticos Graduados (10L/20L) (mistura e Double Potting)
  const baldesQtd = wsSummary?.baldesGraduadosQtd && wsSummary.baldesGraduadosQtd > 0
    ? wsSummary.baldesGraduadosQtd
    : Math.max(2, Math.ceil(safeArea / 16) * 2);
  const baldeUnitCost = 22.0;
  const baldeCost = baldesQtd * baldeUnitCost;

  // 5. Thinner / Acetona Industrial (limpeza química de rodo, fura-bolhas e haste)
  const solventeL = wsSummary?.solventeLitros && wsSummary.solventeLitros > 0
    ? wsSummary.solventeLitros
    : Number((Math.max(0.7, 0.5 + safeArea * 0.045)).toFixed(2));
  const solventeUnitCost = 24.0;
  const solventeCost = Number((solventeL * solventeUnitCost).toFixed(2));

  // 6. Kit EPI Descartável (Luvas Nitrílicas, Máscara PFF2 / Filtro Químico e Pró-pés)
  const kitsEpiQtd = wsSummary?.kitsEpiLuvasPff2 && wsSummary.kitsEpiLuvasPff2 > 0
    ? wsSummary.kitsEpiLuvasPff2
    : Math.max(1, Math.ceil(safeArea / 20));
  const epiUnitCost = 35.0;
  const epiCost = kitsEpiQtd * epiUnitCost;

  const items = [
    {
      id: 'fita_crepe_48mm',
      name: 'Fita Crepe Automotiva 48mm',
      detail: 'Isolamento de rodapés, portas e contenção perimetral',
      qtyLabel: `${fitaMetros}m (${fitaRolos} rolo${fitaRolos > 1 ? 's' : ''} 50m)`,
      unitCostLabel: `R$ ${fitaUnitCost.toFixed(2)}/un`,
      totalCostBRL: fitaCost,
      badge: 'Contenção',
      icon: '🎗️',
    },
    {
      id: 'discos_lixa',
      name: 'Discos de Lixa (#36 / #60 / #120)',
      detail: 'Preparo mecânico e micro-ranhuras para ancoragem do primer',
      qtyLabel: `${lixaQtd} discos`,
      unitCostLabel: `R$ ${lixaUnitCost.toFixed(2)}/un`,
      totalCostBRL: lixaCost,
      badge: 'Desbaste',
      icon: '💿',
    },
    {
      id: 'rolos_anti_gota',
      name: 'Rolos Epóxi Anti-Gota 23cm / 9cm',
      detail: 'Aplicação descartável de Primer Epóxi (Selador de Ancoragem — 100% do Piso) e PU',
      qtyLabel: `${rolosQtd} rolo${rolosQtd > 1 ? 's' : ''}`,
      unitCostLabel: `R$ ${roloUnitCost.toFixed(2)}/un`,
      totalCostBRL: roloCost,
      badge: 'Descartável',
      icon: '🖌️',
    },
    {
      id: 'baldes_graduados',
      name: 'Baldes Plásticos Graduados (10L/20L)',
      detail: 'Fracionamento 2:1 preciso e transferência Double Potting',
      qtyLabel: `${baldesQtd} baldes`,
      unitCostLabel: `R$ ${baldeUnitCost.toFixed(2)}/un`,
      totalCostBRL: baldeCost,
      badge: 'Double Pot',
      icon: '🪣',
    },
    {
      id: 'thinner_industrial',
      name: 'Thinner / Acetona Industrial',
      detail: 'Limpeza química de rodo dentado, rolo fura-bolhas e haste',
      qtyLabel: `${solventeL.toFixed(2)} L`,
      unitCostLabel: `R$ ${solventeUnitCost.toFixed(2)}/L`,
      totalCostBRL: solventeCost,
      badge: 'Limpeza',
      icon: '🧪',
    },
    {
      id: 'kit_epi_descartavel',
      name: 'Kit EPI Descartável',
      detail: 'Luvas Nitrílicas, Máscara PFF2 carvão ativado e Pró-pés',
      qtyLabel: `${kitsEpiQtd} kit${kitsEpiQtd > 1 ? 's' : ''}`,
      unitCostLabel: `R$ ${epiUnitCost.toFixed(2)}/kit`,
      totalCostBRL: epiCost,
      badge: 'Proteção',
      icon: '🧤',
    },
  ];

  const totalCostBRL = items.reduce((acc, it) => acc + it.totalCostBRL, 0);

  return {
    items,
    totalCostBRL,
    areaUsedM2: safeArea,
    isRealDataFromWorkstation: hasRealData,
  };
}

function ConsumedMaterialsBreakdownCard({
  areaM2,
  summary,
  defaultExpanded = false,
  variant = 'modal',
}: {
  areaM2: number;
  summary?: any;
  defaultExpanded?: boolean;
  variant?: 'modal' | 'floating';
}) {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const data = useMemo(
    () => computeConsumedMaterialsBreakdown(areaM2, summary),
    [areaM2, summary]
  );

  const formattedTotal = data.totalCostBRL.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  return (
    <div
      data-testid="consumed-materials-card"
      className={`rounded-2xl border transition-all ${
        variant === 'floating'
          ? 'bg-slate-950/95 backdrop-blur-xl border-amber-400/50 shadow-2xl text-slate-100 p-3'
          : 'bg-slate-900/90 border-amber-400/40 text-slate-100 p-3.5 space-y-2.5'
      }`}
    >
      {/* Header com Toggle Expansível */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex-1 flex items-center justify-between gap-2 text-left cursor-pointer group"
          aria-expanded={isExpanded}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-sm shrink-0">
              📦
            </span>
            <div className="min-w-0">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 block truncate">
                Materiais de Consumo &amp; EPIs (Incluído no Custo)
              </span>
              <span className="text-[10px] text-slate-400 block truncate">
                {data.items.length} itens ({data.areaUsedM2} m²) ·{' '}
                <strong className="text-white font-semibold font-epoxi-mono">{formattedTotal}</strong>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-amber-300 transition-colors">
            <span className="text-[10px] font-bold hidden sm:inline">
              {isExpanded ? 'Recolher' : 'Ver Detalhes'}
            </span>
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>
      </div>

      {/* Conteúdo Expansível: Lista dos 6 Insumos */}
      {isExpanded && (
        <div className="space-y-2 pt-2 border-t border-white/10 text-xs">
          <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto epoxi-scroll pr-1">
            {data.items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 p-2 rounded-xl bg-slate-950/70 border border-white/[0.08] hover:border-amber-400/30 transition-colors"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span className="text-sm shrink-0 leading-none mt-0.5">{item.icon}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-200 text-[11px] truncate">
                        {item.name}
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full bg-amber-500/15 border border-amber-400/30 text-[8.5px] font-black uppercase tracking-wider text-amber-300 shrink-0">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5 truncate">
                      {item.detail}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[11px] font-bold text-white font-epoxi-mono">
                    {item.qtyLabel}
                  </div>
                  <div className="text-[9.5px] text-slate-400 font-epoxi-mono">
                    {item.totalCostBRL.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Subtotal e Identificação de Origem */}
          <div className="flex items-center justify-between px-1 text-[10.5px] text-slate-400">
            <span>
              {data.isRealDataFromWorkstation
                ? '✅ Consumíveis registrados em tempo real na obra'
                : '📐 Estimativa técnica proporcional por m²'}
            </span>
            <span className="font-bold text-amber-300 font-epoxi-mono">
              Total Insumos: {formattedTotal}
            </span>
          </div>

          {/* Dica Técnica do Paulão (Educativo para iniciantes) */}
          <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-400/30 text-[10.5px] text-amber-200 leading-snug flex items-start gap-2">
            <span className="text-sm shrink-0 leading-none">💡</span>
            <p className="italic">
              <strong>Dica do Paulão:</strong> Epóxi polimeriza em ~40 min — rolos de primer, lixas e luvas são 100% descartáveis e devem entrar no orçamento para não corroer sua margem.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
// #endregion

function useModalTopPortalSlot(
  isActive: boolean,
  options?: { safeViewportTopFlow?: boolean }
) {
  const safeViewportTopFlow = Boolean(options?.safeViewportTopFlow);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [slotEl, setSlotEl] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isActive) {
      setSlotEl(null);
      return;
    }

    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    let rafId: number | null = null;

    const applySafeViewportTopFlow = (
      modalRoot: HTMLElement,
      innerPanel: HTMLElement,
      host: HTMLElement
    ) => {
      if (!safeViewportTopFlow) return;

      const rootStyle = window.getComputedStyle(modalRoot);
      modalRoot.style.overflowY = 'auto';
      modalRoot.style.overflowX = 'hidden';

      const padTop = parseFloat(rootStyle.paddingTop) || 0;
      const padBottom = parseFloat(rootStyle.paddingBottom) || 0;
      if (padTop < 16) {
        modalRoot.style.paddingTop = 'max(1rem, env(safe-area-inset-top))';
      }
      if (padBottom < 16) {
        modalRoot.style.paddingBottom = 'max(1rem, env(safe-area-inset-bottom))';
      }

      const flowChildren = Array.from(modalRoot.children).filter((child): child is HTMLElement => {
        if (!(child instanceof HTMLElement)) return false;
        const pos = window.getComputedStyle(child).position;
        return pos !== 'absolute' && pos !== 'fixed';
      });

      if (rootStyle.display.includes('flex')) {
        if (rootStyle.flexDirection.startsWith('column')) {
          modalRoot.style.justifyContent = 'flex-start';
          if (flowChildren.length === 1) {
            flowChildren[0].style.marginTop = 'auto';
            flowChildren[0].style.marginBottom = 'auto';
          } else if (flowChildren.length >= 2) {
            flowChildren[0].style.marginTop = 'auto';
            flowChildren[flowChildren.length - 1].style.marginBottom = 'auto';
          }
        } else {
          modalRoot.style.alignItems = 'flex-start';
          flowChildren.forEach((child) => {
            child.style.marginTop = 'auto';
            child.style.marginBottom = 'auto';
          });
        }
      } else if (rootStyle.display.includes('grid')) {
        modalRoot.style.alignItems = 'start';
        modalRoot.style.alignContent = 'start';
        if (flowChildren.length === 1) {
          flowChildren[0].style.marginTop = 'auto';
          flowChildren[0].style.marginBottom = 'auto';
        }
      }

      let ancestor: HTMLElement | null = innerPanel.parentElement;
      while (ancestor && ancestor !== modalRoot) {
        const ancestorStyle = window.getComputedStyle(ancestor);
        if (ancestorStyle.display.includes('flex')) {
          if (
            ancestorStyle.flexDirection.startsWith('column') &&
            ancestorStyle.justifyContent === 'center'
          ) {
            ancestor.style.justifyContent = 'flex-start';
          } else if (
            !ancestorStyle.flexDirection.startsWith('column') &&
            ancestorStyle.alignItems === 'center'
          ) {
            ancestor.style.alignItems = 'flex-start';
          }
        }
        ancestor = ancestor.parentElement;
      }

      if (host.parentElement === modalRoot && host.nextElementSibling instanceof HTMLElement) {
        const cardEl = host.nextElementSibling;
        const cardStyle = window.getComputedStyle(cardEl);
        if (cardStyle.maxWidth && cardStyle.maxWidth !== 'none') {
          host.style.maxWidth = cardStyle.maxWidth;
          host.style.marginLeft = 'auto';
          host.style.marginRight = 'auto';
        }
        const parsedMaxH = parseFloat(cardStyle.maxHeight);
        if (Number.isFinite(parsedMaxH) && parsedMaxH > window.innerHeight - 108) {
          cardEl.style.maxHeight = 'max(460px, calc(100dvh - 108px))';
        }
      }

      modalRoot.scrollTop = 0;
    };

    const attachSlot = (): boolean => {
      const topChildren = Array.from(wrapper.children).filter(
        (el): el is HTMLElement =>
          el instanceof HTMLElement && el.dataset.realismPortalHost !== 'true'
      );
      if (topChildren.length === 0) return false;

      const modalRoot =
        topChildren.find((el) => Boolean(el.querySelector('button, h1, h2, h3'))) ??
        topChildren[0];
      if (!modalRoot) return false;

      const existing = wrapper.querySelector<HTMLDivElement>('[data-realism-portal-host="true"]');
      if (existing) {
        const existingParent = existing.parentElement ?? modalRoot;
        applySafeViewportTopFlow(modalRoot, existingParent, existing);
        setSlotEl((prev) => (prev === existing ? prev : existing));
        return true;
      }

      let innerPanel: HTMLElement = modalRoot;
      for (let depth = 0; depth < 3; depth += 1) {
        if (
          innerPanel.children.length === 1 &&
          innerPanel.firstElementChild instanceof HTMLElement
        ) {
          innerPanel = innerPanel.firstElementChild;
        } else {
          break;
        }
      }

      const panelStyle = window.getComputedStyle(innerPanel);
      if (panelStyle.display.includes('flex') && panelStyle.flexDirection === 'row' && innerPanel.children.length >= 2) {
        const rightPane = innerPanel.children[1];
        if (rightPane instanceof HTMLElement) {
          innerPanel = rightPane;
        }
      }

      const refreshedStyle = window.getComputedStyle(innerPanel);
      const hasHorizontalPad = parseFloat(refreshedStyle.paddingLeft) >= 8;

      const host = document.createElement('div');
      host.dataset.realismPortalHost = 'true';
      host.className = `w-full col-span-full shrink-0 ${
        safeViewportTopFlow
          ? hasHorizontalPad
            ? 'mt-1 mb-2'
            : 'px-3 sm:px-5 pt-2 pb-1.5'
          : hasHorizontalPad
            ? 'mt-2 mb-1'
            : 'px-3 sm:px-5 pt-2.5 pb-1'
      }`;

      const headerChild = Array.from(innerPanel.children).find(
        (child): child is HTMLElement =>
          child instanceof HTMLElement &&
          (child.tagName === 'HEADER' || Boolean(child.querySelector('h1, h2, h3, button')))
      );

      if (headerChild && headerChild.nextElementSibling) {
        innerPanel.insertBefore(host, headerChild.nextElementSibling);
      } else if (innerPanel.children.length >= 2) {
        innerPanel.insertBefore(host, innerPanel.children[1]);
      } else {
        innerPanel.prepend(host);
      }

      applySafeViewportTopFlow(modalRoot, innerPanel, host);
      if (safeViewportTopFlow) {
        rafId = window.requestAnimationFrame(() => {
          applySafeViewportTopFlow(modalRoot, innerPanel, host);
        });
      }

      setSlotEl(host);
      return true;
    };

    if (attachSlot()) {
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    const observer = new MutationObserver(() => {
      if (attachSlot()) {
        observer.disconnect();
      }
    });
    observer.observe(wrapper, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isActive, safeViewportTopFlow]);

  return { wrapperRef, slotEl };
}

// #region Toolbox Contextual Inventory Enhancer (USAR AGORA / ✓ FEITO / Kits / Dica Técnica)
interface ToolboxTechnicalTipEntry {
  label: string;
  tip: string;
}

const TOOLBOX_TECHNICAL_TIPS: Record<string, ToolboxTechnicalTipEntry> = {
  rubber_mallet: {
    label: 'Martelo de Borracha',
    tip: 'Teste de percussão: identifica peças ocas e soltas antes do reparo.',
  },
  spirit_level: {
    label: 'Régua de Nível',
    tip: 'Verifica planicidade do piso e demarca depressões e calombos com giz.',
  },
  primer_putty: {
    label: 'Kit Reparo (3×1)',
    tip: 'Remove placas ocas em 4 estocadas e nivela cavidades/depressões com Massa Epóxi.',
  },
  espatula_acabamento: {
    label: 'Kit Reparo (3×1)',
    tip: 'Remove placas ocas em 4 estocadas e nivela cavidades/depressões com Massa Epóxi.',
  },
  desempenadeira: {
    label: 'Kit Reparo (3×1)',
    tip: 'Remove placas ocas em 4 estocadas e nivela cavidades/depressões com Massa Epóxi.',
  },
  orbital_sander: {
    label: 'Lixadeira Orbital',
    tip: 'Desbasta calombos demarcados e abre porosidade para ancoragem do primer.',
  },
  primer_gallon: {
    label: 'Kit Primer (2×1)',
    tip: 'Sela a porosidade do substrato e garante aderência da resina epóxi.',
  },
  rolo_primer: {
    label: 'Kit Primer (2×1)',
    tip: 'Sela a porosidade do substrato e garante aderência da resina epóxi.',
  },
  manual_tape: {
    label: 'Trena Manual',
    tip: 'Mede comprimento e largura do ambiente para calcular área (m²) e consumo de resina.',
  },
  laser_meter: {
    label: 'Trena Laser',
    tip: 'Medição digital instantânea do ambiente para dosagem exata do porcelanato líquido.',
  },
  masking_tape: {
    label: 'Fita Crepe',
    tip: 'Isola rodapés, soleiras e bordas evitando respingos e escorrimentos de resina.',
  },
  degreaser_bottle: {
    label: 'Desengraxante',
    tip: 'Remove óleos, ceras e contaminantes que comprometem a ancoragem química do primer.',
  },
  aspirador: {
    label: 'Aspirador Industrial',
    tip: 'Remove o pó fino do lixamento para evitar bolhas e falhas de aderência na resina.',
  },
  pressure_washer: {
    label: 'Lavadora de Pressão',
    tip: 'Higieniza sujeira incrustada e resíduos pesados antes da secagem e preparação.',
  },
  rodo_dentado: {
    label: 'Rodo Dentado',
    tip: 'Espalha a resina epóxi em espessura calibrada controlando o consumo por m².',
  },
  rodo_nivelador: {
    label: 'Rodo Nivelador',
    tip: 'Regulariza o espalhamento inicial da camada autonivelante de porcelanato líquido.',
  },
  rolo_quebra_bolhas: {
    label: 'Rolo Fura-Bolhas',
    tip: 'Rompe microbolhas de ar aprisionadas na resina antes do início da gelificação.',
  },
  soprador_termico: {
    label: 'Soprador Térmico',
    tip: 'Elimina bolhas superficiais finais com calor suave para acabamento espelhado.',
  },
  spiked_shoes: {
    label: 'Sapato Prego',
    tip: 'Permite caminhar sobre a resina fresca sem deixar pegadas nem marcas no nivelamento.',
  },
  knee_pads: {
    label: 'Joelheira em Gel',
    tip: 'Protege os joelhos em reparos e acabamentos rente ao piso com maior resistência.',
  },
  oculos_protecao: {
    label: 'Óculos de Proteção',
    tip: 'Protege os olhos contra poeira do lixamento, respingos químicos e estilhaços.',
  },
  misturador: {
    label: 'Misturador Epóxi',
    tip: 'Homogeneíza Resina (A) + Endurecedor (B) na proporção 2:1 sem incorporar ar.',
  },
  escada: {
    label: 'Escada',
    tip: 'Garante acesso seguro na preparação e aplicação de revestimento em paredes altas.',
  },
};

const TOOLBOX_KIT_SLOT_META: Record<
  string,
  {
    tag: string;
    iconPath: string;
    accent: 'amber' | 'cyan';
    kind: 'reparo' | 'primer';
  }
> = {
  primer_putty: {
    tag: 'KIT 3×1',
    iconPath: '/assets/icons/kit_reparo_triplo.webp',
    accent: 'amber',
    kind: 'reparo',
  },
  primer_gallon: {
    tag: 'KIT 2×1',
    iconPath: '/assets/icons/kit_primer_rolo.webp',
    accent: 'cyan',
    kind: 'primer',
  },
  rolo_primer: {
    tag: 'KIT 2×1',
    iconPath: '/assets/icons/kit_primer_rolo.webp',
    accent: 'cyan',
    kind: 'primer',
  },
};

function createToolboxKitFallbackSvg(kind: 'reparo' | 'primer'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.9');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  if (kind === 'reparo') {
    for (const d of ['M4 19h16', 'M6 15l4-9 4 9', 'M14 7h5v6h-5z']) {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
  } else {
    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', '3');
    rect.setAttribute('y', '4');
    rect.setAttribute('width', '13');
    rect.setAttribute('height', '6');
    rect.setAttribute('rx', '1.5');
    svg.appendChild(rect);

    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M16 7h3v5l-7 2v6');
    svg.appendChild(p);

    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', '12');
    c.setAttribute('cy', '20');
    c.setAttribute('r', '1');
    svg.appendChild(c);
  }
  return svg;
}

function deriveToolboxContextualStatus(
  prepState: PreparationState,
  guidedStep: {
    recommendedToolboxItemIds: string[];
    actionText: string;
    stageNumber: number;
    waypointKind?: string;
  },
  hasLaserMeter: boolean
): {
  activeToolIds: string[];
  primaryActiveToolId: string | null;
  completedToolIds: string[];
} {
  const totalHollow = prepState.ceramicHollowTotalCount ?? 0;
  const foundHollow = prepState.ceramicHollowFoundCount ?? 0;
  const fixedHollow = prepState.ceramicHollowFixedCount ?? 0;
  const spiritChecked = prepState.spiritLevelCheckedCount ?? 0;
  const spiritTotal =
    (prepState.spiritLevelTotalCount ?? 0) > 0
      ? (prepState.spiritLevelTotalCount ?? 0)
      : (prepState.totalSpotsCount ?? 0);
  const leveledSpots = prepState.leveledSpotsCount ?? 0;
  const totalSpots = prepState.totalSpotsCount ?? 0;

  const isMeasured = Boolean(prepState.isRoomMeasured);
  const isMalletDone =
    (totalHollow > 0 && foundHollow >= totalHollow) ||
    (isMeasured && Boolean(prepState.isFloorLeveled));
  const isSpiritLevelDone =
    Boolean(prepState.isFloorFlatnessChecked) ||
    (spiritTotal > 0 && spiritChecked >= spiritTotal) ||
    (isMeasured && Boolean(prepState.isFloorLeveled));
  const hasHollowToFix = totalHollow > 0 && fixedHollow < totalHollow;
  const hasSpotsToFix =
    totalSpots > 0 && !prepState.isFloorLeveled && leveledSpots < totalSpots;
  const isRedBumpStep =
    isSpiritLevelDone &&
    !hasHollowToFix &&
    hasSpotsToFix &&
    (guidedStep.recommendedToolboxItemIds.includes('orbital_sander') ||
      /Lixadeira|calombo|vermelh|desbast/i.test(guidedStep.actionText));
  const isPuttyKitRetired = Boolean(
    (prepState as { puttyKitRetiredInJob?: boolean } | null | undefined)
      ?.puttyKitRetiredInJob
  );
  const isRepairKitDone =
    isPuttyKitRetired ||
    (isSpiritLevelDone &&
      !hasHollowToFix &&
      (Boolean(prepState.isFloorLeveled) ||
        isRedBumpStep ||
        Boolean(prepState.isFloorSanded)));
  const isMaskingDone =
    Boolean(prepState.isPerimeterMasked) ||
    (prepState.perimeterMaskingPct ?? 0) >= 99;
  const isSandingDone =
    Boolean(prepState.isFloorSanded) || (prepState.sandingPct ?? 0) >= 99;
  const isPrimerDone =
    Boolean(prepState.isPrimerApplied) || (prepState.primerPct ?? 0) >= 99;
  const isResinSpreadDone =
    Boolean(prepState.isResinSpread) ||
    (prepState.squeegeeSpreadPct ?? 0) >= 99;
  const isBubblesPoppedDone =
    Boolean(prepState.isBubblesPopped) ||
    (prepState.rollerBubblesPct ?? 0) >= 99;
  const isHeatGunDone =
    Boolean(prepState.isHeatGunFinished) ||
    (prepState.heatGunFinishPct ?? 0) >= 99;

  // Ordem real: (Trena) -> Martelo -> Régua -> Kit Reparo (primer_putty) -> Lixadeira -> Kit Primer (primer_gallon) -> Resina/Rodo/Soprador
  let activeToolIds: string[] = [];
  if (!isMeasured) {
    activeToolIds = [hasLaserMeter ? 'laser_meter' : 'manual_tape'];
  } else if (totalHollow > 0 && foundHollow < totalHollow) {
    activeToolIds = ['rubber_mallet'];
  } else if (
    spiritTotal > 0 &&
    !prepState.isFloorLeveled &&
    spiritChecked < spiritTotal
  ) {
    activeToolIds = ['spirit_level'];
  } else if (!isPuttyKitRetired && (hasHollowToFix || (hasSpotsToFix && !isRedBumpStep))) {
    activeToolIds = ['primer_putty', 'espatula_acabamento', 'desempenadeira'];
  } else if (isRedBumpStep) {
    activeToolIds = ['orbital_sander'];
  } else if (
    !isMaskingDone &&
    guidedStep.recommendedToolboxItemIds.includes('masking_tape')
  ) {
    activeToolIds = ['masking_tape'];
  } else if (!isSandingDone) {
    if (guidedStep.recommendedToolboxItemIds.includes('degreaser_bottle')) {
      activeToolIds = ['degreaser_bottle'];
    } else {
      activeToolIds = ['orbital_sander'];
    }
  } else if (
    prepState.hasSandingDust ||
    guidedStep.recommendedToolboxItemIds.includes('aspirador')
  ) {
    activeToolIds = ['aspirador'];
  } else if (!isPrimerDone) {
    activeToolIds = ['primer_gallon', 'rolo_primer'];
  } else if (prepState.isFloorEpoxyPoured || prepState.isStage2Complete) {
    if (!isResinSpreadDone) {
      activeToolIds = guidedStep.recommendedToolboxItemIds.includes(
        'rodo_nivelador'
      )
        ? ['rodo_nivelador']
        : ['rodo_dentado'];
    } else if (!isBubblesPoppedDone) {
      activeToolIds = ['rolo_quebra_bolhas'];
    } else if (!isHeatGunDone) {
      activeToolIds = ['soprador_termico'];
    }
  } else if (guidedStep.recommendedToolboxItemIds.length > 0) {
    activeToolIds = [...guidedStep.recommendedToolboxItemIds];
  }

  const completedSet = new Set<string>();
  if (isMeasured) {
    completedSet.add('manual_tape');
    completedSet.add('laser_meter');
  }
  if (isMalletDone) completedSet.add('rubber_mallet');
  if (isSpiritLevelDone) completedSet.add('spirit_level');
  if (isRepairKitDone) {
    completedSet.add('primer_putty');
    completedSet.add('espatula_acabamento');
    completedSet.add('desempenadeira');
  }
  if (isMaskingDone) completedSet.add('masking_tape');
  if (isSandingDone) completedSet.add('orbital_sander');
  if (isSandingDone && !prepState.hasSandingDust && prepState.isFloorClean) {
    completedSet.add('aspirador');
  }
  if (isPrimerDone) {
    completedSet.add('primer_gallon');
    completedSet.add('rolo_primer');
  }
  if (isResinSpreadDone) {
    completedSet.add('rodo_dentado');
    completedSet.add('rodo_nivelador');
  }
  if (isBubblesPoppedDone) completedSet.add('rolo_quebra_bolhas');
  if (isHeatGunDone) completedSet.add('soprador_termico');

  const activeSet = new Set(activeToolIds);
  const completedToolIds = Array.from(completedSet).filter(
    (id) => !activeSet.has(id)
  );

  return {
    activeToolIds,
    primaryActiveToolId: activeToolIds[0] ?? null,
    completedToolIds,
  };
}

function normalizeToolboxText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveToolboxCardToolId(el: HTMLElement): string | null {
  const directAttr =
    el.getAttribute('data-tool-id') ||
    el.getAttribute('data-item-id') ||
    el.getAttribute('data-slot-id') ||
    el.getAttribute('data-testid') ||
    '';

  const img = el.querySelector<HTMLImageElement>('img');
  const imgHints = `${img?.getAttribute('src') || ''} ${img?.getAttribute('alt') || ''}`;

  const rawTextParts: string[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const parentEl = node.parentElement;
    if (
      !parentEl?.closest(
        '[data-toolbox-ctx-badge], [data-toolbox-ctx-fallback]'
      )
    ) {
      if (node.textContent) rawTextParts.push(node.textContent);
    }
    node = walker.nextNode();
  }

  const combined = normalizeToolboxText(
    `${directAttr} ${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''} ${imgHints} ${rawTextParts.join(' ')}`
  );

  if (!combined) return null;
  if (
    /^(fechar|close|voltar|sair|cancelar|guardar tudo|devolver|x)$/.test(
      combined
    )
  ) {
    return null;
  }

  if (
    combined.includes('kit_reparo_triplo') ||
    combined.includes('primer_putty') ||
    combined.includes('kit reparo') ||
    combined.includes('massa epoxi') ||
    (combined.includes('desempenadeira') && combined.includes('massa'))
  ) {
    return 'primer_putty';
  }
  if (
    combined.includes('kit_primer_rolo') ||
    combined.includes('primer_gallon') ||
    combined.includes('rolo_primer') ||
    combined.includes('kit primer') ||
    combined.includes('galao de primer') ||
    combined.includes('rolo + primer') ||
    combined.includes('primer epoxi') ||
    combined.includes('selador')
  ) {
    return 'primer_gallon';
  }
  if (combined.includes('rubber_mallet') || combined.includes('martelo')) {
    return 'rubber_mallet';
  }
  if (
    combined.includes('spirit_level') ||
    combined.includes('regua_nivel') ||
    combined.includes('regua de nivel') ||
    (combined.includes('regua') && combined.includes('nivel'))
  ) {
    return 'spirit_level';
  }
  if (
    combined.includes('orbital_sander') ||
    combined.includes('lixadeira') ||
    combined.includes('orbital')
  ) {
    return 'orbital_sander';
  }
  if (combined.includes('espatula')) return 'espatula_acabamento';
  if (combined.includes('desempenadeira')) return 'desempenadeira';
  if (
    combined.includes('laser_meter') ||
    combined.includes('trena laser') ||
    (combined.includes('trena') && combined.includes('laser'))
  ) {
    return 'laser_meter';
  }
  if (combined.includes('manual_tape') || combined.includes('trena')) {
    return 'manual_tape';
  }
  if (combined.includes('masking_tape') || combined.includes('fita crepe')) {
    return 'masking_tape';
  }
  if (
    combined.includes('degreaser_bottle') ||
    combined.includes('desengraxante')
  ) {
    return 'degreaser_bottle';
  }
  if (combined.includes('aspirador')) return 'aspirador';
  if (
    combined.includes('pressure_washer') ||
    combined.includes('lavadora') ||
    combined.includes('vapo') ||
    combined.includes('wap')
  ) {
    return 'pressure_washer';
  }
  if (
    combined.includes('rodo_dentado') ||
    combined.includes('rodo dentado')
  ) {
    return 'rodo_dentado';
  }
  if (
    combined.includes('rodo_nivelador') ||
    combined.includes('rodo nivelador')
  ) {
    return 'rodo_nivelador';
  }
  if (
    combined.includes('rolo_quebra_bolhas') ||
    combined.includes('fura-bolhas') ||
    combined.includes('fura bolhas') ||
    combined.includes('quebra-bolhas') ||
    combined.includes('quebra bolhas')
  ) {
    return 'rolo_quebra_bolhas';
  }
  if (combined.includes('soprador')) return 'soprador_termico';
  if (combined.includes('spiked_shoes') || combined.includes('sapato')) {
    return 'spiked_shoes';
  }
  if (combined.includes('knee_pads') || combined.includes('joelheira')) {
    return 'knee_pads';
  }
  if (combined.includes('oculos_protecao') || combined.includes('oculos')) {
    return 'oculos_protecao';
  }
  if (
    combined.includes('misturador') ||
    combined.includes('furadeira') ||
    combined.includes('batedor')
  ) {
    return 'misturador';
  }
  if (combined.includes('escada')) return 'escada';
  return null;
}

function isLikelyDpadFocusedCard(el: HTMLElement): boolean {
  if (document.activeElement === el) return true;
  if (
    el.getAttribute('data-focused') === 'true' ||
    el.getAttribute('data-dpad-focused') === 'true' ||
    el.getAttribute('data-selected') === 'true' ||
    el.getAttribute('aria-selected') === 'true' ||
    el.getAttribute('aria-current') === 'true'
  ) {
    return true;
  }
  const cls = typeof el.className === 'string' ? el.className : '';
  return /\bring-(?:2|4)\b/.test(cls) && /\bring-(?:amber|yellow|cyan|sky|white)\b/.test(cls);
}

function ToolboxContextualInventoryEnhancer({
  isOpen,
  prepState,
  guidedStep,
  hasLaserMeter,
  children,
}: {
  isOpen: boolean;
  prepState: PreparationState;
  guidedStep: {
    recommendedToolboxItemIds: string[];
    actionText: string;
    stageNumber: number;
    waypointKind?: string;
  };
  hasLaserMeter: boolean;
  children: React.ReactNode;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const isApplyingRef = useRef<boolean>(false);
  const [tipHostEl, setTipHostEl] = useState<HTMLDivElement | null>(null);
  const [focusedToolId, setFocusedToolId] = useState<string | null>(null);

  const ctxStatus = useMemo(
    () => deriveToolboxContextualStatus(prepState, guidedStep, hasLaserMeter),
    [prepState, guidedStep, hasLaserMeter]
  );

  useEffect(() => {
    if (!isOpen) {
      setTipHostEl(null);
      setFocusedToolId(null);
      return;
    }

    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const activeSet = new Set(ctxStatus.activeToolIds);
    const completedSet = new Set(ctxStatus.completedToolIds);
    const isRetiredPuttyTool = (id: string) =>
      Boolean(
        (prepState as { puttyKitRetiredInJob?: boolean } | null | undefined)
          ?.puttyKitRetiredInJob
      ) &&
      (id === 'primer_putty' ||
        id === 'desempenadeira' ||
        id === 'espatula_acabamento');

    const ensureKitImageFallback = (
      card: HTMLElement,
      meta: (typeof TOOLBOX_KIT_SLOT_META)[string]
    ) => {
      const img = card.querySelector<HTMLImageElement>('img');
      if (!img) return;

      const applyFallbackVisual = () => {
        if (img.dataset.toolboxCtxFallbackApplied === 'true') return;
        img.dataset.toolboxCtxFallbackApplied = 'true';
        img.style.display = 'none';
        const parent = img.parentElement;
        if (!parent || parent.querySelector('[data-toolbox-ctx-fallback="true"]')) {
          return;
        }
        const fb = document.createElement('div');
        fb.dataset.toolboxCtxFallback = 'true';
        fb.className =
          meta.accent === 'amber'
            ? 'w-11 h-11 rounded-lg bg-amber-500/15 border border-amber-400/45 text-amber-200 flex items-center justify-center shrink-0 pointer-events-none'
            : 'w-11 h-11 rounded-lg bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 flex items-center justify-center shrink-0 pointer-events-none';
        fb.appendChild(createToolboxKitFallbackSvg(meta.kind));
        parent.insertBefore(fb, img);
      };

      if (img.dataset.toolboxCtxErrBound !== 'true') {
        img.dataset.toolboxCtxErrBound = 'true';
        img.addEventListener('error', applyFallbackVisual, { once: true });
      }
      if (img.complete && img.naturalWidth === 0) {
        applyFallbackVisual();
      }
    };

    const resolveModalSearchRoot = (): HTMLElement => {
      if (wrapper.querySelector('button, [role="button"]')) {
        return wrapper;
      }
      const bodyChildren = Array.from(document.body.children).filter(
        (el): el is HTMLElement => el instanceof HTMLElement && el !== wrapper
      );
      for (let i = bodyChildren.length - 1; i >= 0; i -= 1) {
        const el = bodyChildren[i];
        const txt = normalizeToolboxText(el.textContent || '');
        if (
          txt.includes('caixa de ferramentas') ||
          (txt.includes('martelo') && txt.includes('lixadeira'))
        ) {
          return el;
        }
      }
      return wrapper;
    };

    let createdHostRef: HTMLDivElement | null = null;
    let observer: MutationObserver | null = null;
    let pendingMutationRafId: number | null = null;

    const decorateAll = () => {
      if (isApplyingRef.current) return;
      isApplyingRef.current = true;
      try {
        const root = resolveModalSearchRoot();
        const candidates = Array.from(
          root.querySelectorAll<HTMLElement>('button, [role="button"]')
        );
        const matchedCards: Array<{ el: HTMLElement; toolId: string }> = [];

        for (const el of candidates) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && (rect.width < 68 || rect.height < 44)) {
            continue;
          }
          const toolId = resolveToolboxCardToolId(el);
          if (!toolId) continue;

          matchedCards.push({ el, toolId });
          if (el.dataset.toolboxCtxTool !== toolId) {
            el.dataset.toolboxCtxTool = toolId;
          }

          const isRetired = isRetiredPuttyTool(toolId);
          const isActive = !isRetired && activeSet.has(toolId);
          const isDone = !isRetired && !isActive && completedSet.has(toolId);
          const nextState = isRetired ? 'retired' : isActive ? 'active' : isDone ? 'done' : 'normal';
          if (el.dataset.toolboxCtxState !== nextState) {
            el.dataset.toolboxCtxState = nextState;
          }

          if (isRetired) {
            if (el instanceof HTMLButtonElement && !el.disabled) {
              el.disabled = true;
            }
            if (el.getAttribute('aria-disabled') !== 'true') {
              el.setAttribute('aria-disabled', 'true');
            }
            if (!el.classList.contains('opacity-45')) el.classList.add('opacity-45');
            if (!el.classList.contains('cursor-not-allowed')) el.classList.add('cursor-not-allowed');
            if (!el.classList.contains('line-through')) el.classList.add('line-through');
            if (el.dataset.toolboxOrigTitle === undefined) {
              el.dataset.toolboxOrigTitle = el.title || '';
            }
            const retiredTitle = el.dataset.toolboxOrigTitle
              ? `${el.dataset.toolboxOrigTitle} — No papelão ✓`
              : 'No papelão ✓';
            if (el.title !== retiredTitle) {
              el.title = retiredTitle;
            }
          } else if (el.dataset.toolboxOrigTitle !== undefined) {
            if (el instanceof HTMLButtonElement && el.disabled) {
              el.disabled = false;
            }
            if (el.getAttribute('aria-disabled') === 'true') {
              el.removeAttribute('aria-disabled');
            }
            if (el.classList.contains('opacity-45')) el.classList.remove('opacity-45');
            if (el.classList.contains('cursor-not-allowed')) el.classList.remove('cursor-not-allowed');
            if (el.classList.contains('line-through')) el.classList.remove('line-through');
            if (el.title !== el.dataset.toolboxOrigTitle) {
              el.title = el.dataset.toolboxOrigTitle;
            }
          }

          // Evita colisão de selo antigo "Recomendado" no mesmo canto quando aplicamos USAR AGORA
          if (isActive) {
            const existingBadges = Array.from(
              el.querySelectorAll<HTMLElement>('span, div')
            );
            for (const badge of existingBadges) {
              if (badge.dataset.toolboxCtxBadge) continue;
              if (badge.children.length > 0) continue;
              const txt = normalizeToolboxText(badge.textContent || '');
              if (txt === 'recomendado' || txt === 'proximo' || txt === 'usar') {
                if (badge.style.display !== 'none') {
                  badge.style.display = 'none';
                }
              }
            }
          }

          // Selo superior direito: No papelão ✓, USAR AGORA ou ✓ FEITO
          let statusBadge = el.querySelector<HTMLSpanElement>(
            ':scope > [data-toolbox-ctx-badge="status"]'
          );
          if (isRetired || isActive || isDone) {
            if (!statusBadge) {
              statusBadge = document.createElement('span');
              statusBadge.dataset.toolboxCtxBadge = 'status';
              el.appendChild(statusBadge);
            }
            const nextText = isRetired
              ? 'No papelão ✓'
              : isActive
                ? 'USAR AGORA'
                : '✓ FEITO';
            const nextClass = isRetired
              ? 'pointer-events-none absolute top-1.5 right-1.5 z-20 px-1.5 py-0.5 rounded-md bg-emerald-950/95 text-emerald-300 text-[8.5px] font-black uppercase tracking-wider leading-none border border-emerald-400/55 shadow-sm'
              : isActive
                ? 'pointer-events-none absolute top-1.5 right-1.5 z-20 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-cyan-500/95 to-amber-400/95 text-slate-950 text-[8.5px] font-black uppercase tracking-wider leading-none shadow-md border border-white/30'
                : 'pointer-events-none absolute top-1.5 right-1.5 z-20 px-1.5 py-0.5 rounded-md bg-emerald-950/90 text-emerald-300 text-[8.5px] font-black uppercase tracking-wider leading-none border border-emerald-400/55 shadow-sm';
            if (statusBadge.textContent !== nextText) {
              statusBadge.textContent = nextText;
            }
            if (statusBadge.className !== nextClass) {
              statusBadge.className = nextClass;
            }
          } else if (statusBadge) {
            statusBadge.remove();
          }

          // Micro-etiqueta superior esquerda dos kits combinados (KIT 3×1 / KIT 2×1) + fallback de ícone
          const kitMeta = TOOLBOX_KIT_SLOT_META[toolId];
          let kitBadge = el.querySelector<HTMLSpanElement>(
            ':scope > [data-toolbox-ctx-badge="kit"]'
          );
          if (kitMeta) {
            if (!kitBadge) {
              kitBadge = document.createElement('span');
              kitBadge.dataset.toolboxCtxBadge = 'kit';
              el.appendChild(kitBadge);
            }
            const nextKitClass =
              kitMeta.accent === 'amber'
                ? 'pointer-events-none absolute top-1.5 left-1.5 z-20 px-1.5 py-0.5 rounded-md bg-amber-950/90 text-amber-200 text-[8.5px] font-black uppercase tracking-wider leading-none border border-amber-400/60 shadow-sm'
                : 'pointer-events-none absolute top-1.5 left-1.5 z-20 px-1.5 py-0.5 rounded-md bg-cyan-950/90 text-cyan-200 text-[8.5px] font-black uppercase tracking-wider leading-none border border-cyan-400/60 shadow-sm';
            if (kitBadge.textContent !== kitMeta.tag) {
              kitBadge.textContent = kitMeta.tag;
            }
            if (kitBadge.className !== nextKitClass) {
              kitBadge.className = nextKitClass;
            }
            ensureKitImageFallback(el, kitMeta);
          } else if (kitBadge) {
            kitBadge.remove();
          }
        }

        // Sincroniza foco D-Pad atual se algum card estiver destacado
        const dpadFocused = matchedCards.find(({ el }) =>
          isLikelyDpadFocusedCard(el)
        );
        if (dpadFocused) {
          setFocusedToolId((prev) =>
            prev === dpadFocused.toolId ? prev : dpadFocused.toolId
          );
        }

        // Anexa host de rodapé para a faixa fixa de dica técnica de 1 linha (preservando assinatura oficial)
        if (matchedCards.length > 0) {
          const existingHost = root.querySelector<HTMLDivElement>(
            '[data-toolbox-ctx-tip-host="true"]'
          );
          if (existingHost) {
            setTipHostEl((prev) => (prev === existingHost ? prev : existingHost));
          } else {
            // Encontra o ancestral comum mais próximo de todos os cards (o painel interno do modal)
            let dialogPanel: HTMLElement | null = matchedCards[0].el.parentElement;
            while (dialogPanel && dialogPanel !== root) {
              const containsAll = matchedCards.every(({ el }) =>
                dialogPanel!.contains(el)
              );
              const style = window.getComputedStyle(dialogPanel);
              const isCardPanel =
                containsAll &&
                (style.borderRadius !== '0px' ||
                  dialogPanel.className.includes('rounded-') ||
                  dialogPanel.className.includes('max-w-'));
              if (isCardPanel) break;
              dialogPanel = dialogPanel.parentElement;
            }

            if (dialogPanel && dialogPanel !== root) {
              const host = document.createElement('div');
              host.dataset.toolboxCtxTipHost = 'true';
              host.className = 'w-full shrink-0';

              const childrenEls = Array.from(dialogPanel.children).filter(
                (c): c is HTMLElement => c instanceof HTMLElement
              );
              const lastChild = childrenEls[childrenEls.length - 1] ?? null;
              const isFooterLike =
                lastChild &&
                (lastChild.tagName === 'FOOTER' ||
                  /paulo roberto|epoxipro|92510-2051|d-pad|esc|fechar/i.test(
                    lastChild.textContent || ''
                  ));

              if (isFooterLike && lastChild) {
                dialogPanel.insertBefore(host, lastChild);
              } else {
                dialogPanel.appendChild(host);
              }
              createdHostRef = host;
              setTipHostEl(host);
            }
          }
        }
      } finally {
        observer?.takeRecords();
        isApplyingRef.current = false;
      }
    };

    const scheduleDecorate = () => {
      if (isApplyingRef.current || pendingMutationRafId !== null) return;
      pendingMutationRafId = window.requestAnimationFrame(() => {
        pendingMutationRafId = null;
        decorateAll();
      });
    };

    const handlePointerOrFocus = (evt: Event) => {
      const target = evt.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>('[data-toolbox-ctx-tool]');
      if (!card) return;
      const toolId = card.dataset.toolboxCtxTool;
      if (toolId) {
        setFocusedToolId((prev) => (prev === toolId ? prev : toolId));
      }
    };

    const handleKeyNav = () => {
      window.requestAnimationFrame(() => {
        const activeEl = document.activeElement as HTMLElement | null;
        const card = activeEl?.closest<HTMLElement>('[data-toolbox-ctx-tool]');
        if (card?.dataset.toolboxCtxTool) {
          const toolId = card.dataset.toolboxCtxTool;
          setFocusedToolId((prev) => (prev === toolId ? prev : toolId));
          return;
        }
        decorateAll();
      });
    };

    decorateAll();
    const rafInitial = window.requestAnimationFrame(decorateAll);
    const gamepadPollId = window.setInterval(scheduleDecorate, 240);

    observer = new MutationObserver(() => {
      scheduleDecorate();
    });
    observer.observe(wrapper, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        'class',
        'data-focused',
        'data-dpad-focused',
        'data-selected',
        'aria-selected',
        'aria-current',
      ],
    });

    document.addEventListener('pointerover', handlePointerOrFocus, true);
    document.addEventListener('focusin', handlePointerOrFocus, true);
    window.addEventListener('keydown', handleKeyNav, true);

    return () => {
      if (pendingMutationRafId !== null) {
        window.cancelAnimationFrame(pendingMutationRafId);
        pendingMutationRafId = null;
      }
      window.cancelAnimationFrame(rafInitial);
      window.clearInterval(gamepadPollId);
      if (observer) {
        observer.takeRecords();
        observer.disconnect();
        observer = null;
      }
      isApplyingRef.current = false;
      document.removeEventListener('pointerover', handlePointerOrFocus, true);
      document.removeEventListener('focusin', handlePointerOrFocus, true);
      window.removeEventListener('keydown', handleKeyNav, true);
      if (createdHostRef && createdHostRef.parentElement) {
        createdHostRef.remove();
      }
    };
  }, [
    isOpen,
    ctxStatus,
    (prepState as { puttyKitRetiredInJob?: boolean } | null | undefined)
      ?.puttyKitRetiredInJob,
  ]);

  const resolvedTipToolId = focusedToolId ?? ctxStatus.primaryActiveToolId;
  const activeTipEntry = resolvedTipToolId
    ? TOOLBOX_TECHNICAL_TIPS[resolvedTipToolId] ?? null
    : null;

  return (
    <div ref={wrapperRef} data-toolbox-ctx-wrapper="true" className="contents">
      <style>{`
        [data-toolbox-ctx-tool] {
          position: relative;
        }
        [data-toolbox-ctx-state="active"] {
          border-color: rgba(34, 211, 238, 0.85) !important;
          box-shadow: 0 0 0 1px rgba(251, 191, 36, 0.45), 0 0 18px rgba(34, 211, 238, 0.22);
        }
        [data-toolbox-ctx-state="done"] {
          opacity: 0.75;
          transition: opacity 150ms ease;
        }
        [data-toolbox-ctx-state="done"]:hover,
        [data-toolbox-ctx-state="done"]:focus-visible {
          opacity: 0.96;
        }
      `}</style>
      {children}
      {isOpen &&
        tipHostEl &&
        createPortal(
          <div
            data-testid="toolbox-technical-tip-bar"
            className="w-full px-3 sm:px-4 py-1.5 bg-slate-900/95 border-t border-cyan-400/25 flex items-center gap-2 text-[11px] leading-tight text-slate-200 overflow-hidden"
          >
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-[9.5px] font-black uppercase tracking-wider">
              {activeTipEntry ? activeTipEntry.label : 'Dica Técnica'}
            </span>
            <span className="min-w-0 flex-1 truncate text-slate-300 font-medium">
              {activeTipEntry
                ? activeTipEntry.tip
                : 'Foque um item pelo D-Pad ou mouse para ver a função técnica na preparação e aplicação.'}
            </span>
          </div>,
          tipHostEl
        )}
    </div>
  );
}
// #endregion

export function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SceneEngine | null>(null);

  // Navigation Mode: 'menu' (Tela Inicial) | 'portfolio' (Portfólio 3D) | 'sandbox' (Simulador Livre) | 'campaign' (Modo Campanha)
  const [appMode, setAppMode] = useState<AppMode>(getInitialAppMode);
  const [isMenuTransitioning, setIsMenuTransitioning] = useState<boolean>(false);
  const menuTransitionTimerRef = useRef<number | null>(null);
  const [portfolioFinish, setPortfolioFinish] = useState<PorcelainFinish>(PORCELAIN_FINISHES[0]);
  const [portfolioWall, setPortfolioWall] = useState<WallFinish>(
    WALL_FINISHES.find((w) => w.id === 'wood-slats') || WALL_FINISHES[0]
  );
  const [showroomState, setShowroomState] = useState<ShowroomPersistedState>(() =>
    loadShowroomStateSync()
  );
  const [isPortfolioHudHidden, setIsPortfolioHudHidden] = useState<boolean>(false);
  const [portfolioAreaM2, setPortfolioAreaM2] = useState<number>(() => {
    const initial = loadShowroomStateSync();
    const matchedPreset = SHOWROOM_ROOM_PRESETS.find((r) => r.id === initial.roomPreset);
    return matchedPreset ? matchedPreset.defaultAreaM2 : ENVIRONMENTS_MAP.living_room.areaM2;
  });
  const [portfolioViewMode, setPortfolioViewMode] = useState<PortfolioViewMode>('model3d');
  const [portfolioPhotoPresetId, setPortfolioPhotoPresetId] = useState<string>('sala-estar-moderna');
  const [portfolioSplitRatio, setPortfolioSplitRatio] = useState<number>(0);
  const [portfolioCameraPreset, setPortfolioCameraPreset] =
    useState<PortfolioCameraPreset>('overview');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityPreset>(() => {
    if (typeof window === 'undefined') return 'high';
    try {
      const saved = window.localStorage.getItem('porcelanato3d_graphics_quality');
      if (saved === 'high' || saved === 'medium' || saved === 'low') return saved;
    } catch {
      // Fallback seguro
    }
    // #region MOBILE_DEFAULT_LOW_QUALITY
    const isMobileDevice =
      (typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '')) ||
      window.innerWidth <= 920;
    return isMobileDevice ? 'low' : 'high';
    // #endregion MOBILE_DEFAULT_LOW_QUALITY
  });

  // Environment & Substrate States
  const [activeEnvironment, setActiveEnvironment] = useState<EnvironmentId>('living_room');
  const [areaM2, setAreaM2] = useState<number>(ENVIRONMENTS_MAP.living_room.areaM2);
  const [activeSubstrate, setActiveSubstrate] = useState<SubstrateType>('ceramic');

  // Visual & Coating States (100% de largura / tela cheia por padrão: splitRatio = 0.0)
  const [splitRatio, setSplitRatio] = useState(0.0);
  const [currentFinish, setCurrentFinish] = useState<PorcelainFinish>(PORCELAIN_FINISHES[0]);
  const [currentWall, setCurrentWall] = useState<WallFinish>(WALL_FINISHES[0]);
  const [isWallPorcelainEnabled, setIsWallPorcelainEnabled] = useState(false);

  // Gamification & Campaign v2 Career States
  const [dinheiro, setDinheiro] = useState<number>(0);
  const [campaignCareer, setCampaignCareer] = useState<CampaignCareerStateV2>(() =>
    loadCampaignCareerState()
  );
  const [campaignPhase, setCampaignPhase] = useState<'prologue' | 'hub' | 'in_job' | 'report'>(
    'hub'
  );
  const campaignPhaseRef = useRef<'prologue' | 'hub' | 'in_job' | 'report'>('hub');
  const [campaignDeliveryEval, setCampaignDeliveryEval] =
    useState<CampaignDeliveryEvaluation | null>(null);
  const isCampaignOverlayOpen = appMode === 'campaign' && campaignPhase !== 'in_job';

  useEffect(() => {
    campaignPhaseRef.current = campaignPhase;
  }, [campaignPhase]);

  useEffect(() => {
    saveCampaignCareerState(campaignCareer);
  }, [campaignCareer]);

  const activeCampaignContractV2 = getCampaignContractById(campaignCareer.activeContractId);
  const campaignDerivedStats = deriveCampaignStats(campaignCareer);

  const [experiencia, setExperiencia] = useState<number>(0);
  const [nivelProfissional, setNivelProfissional] = useState<CareerLevel>(1);
  const [tituloProfissional, setTituloProfissional] = useState<CareerTitle>('Aprendiz');
  const [activeSkinPreset, setActiveSkinPreset] = useState<PaulaoSkinPreset>('classic');
  const [activePowerUp, setActivePowerUp] = useState<PaulaoPowerUp>('none');
  const [paulaoState, setPaulaoState] = useState<PaulaoState>('idle');
  const [isToolboxDropped, setIsToolboxDropped] = useState<boolean>(false);
  const [purchasedToolIds, setPurchasedToolIds] = useState<string[]>([]);
  const [contractInProgress, setContractInProgress] = useState<boolean>(false);
  const [contractCount, setContractCount] = useState<number>(0);

  // Tool & EPI States
  const [currentTool, setCurrentTool] = useState<ToolType>('none');
  const [isSpikedShoesEquipped, setIsSpikedShoesEquipped] = useState(false);
  const [isKneePadsEquipped, setIsKneePadsEquipped] = useState(false);
  const [isSafetyGlassesEquipped, setIsSafetyGlassesEquipped] = useState(false);
  const [isPainterSuitEquipped, setIsPainterSuitEquipped] = useState(false);

  // Room & Measurement States (Ambientes iniciam 100% limpos por padrão)
  const [isRoomCleared, setIsRoomCleared] = useState(true);
  const [bluetoothState, setBluetoothState] = useState<{
    isPlaying: boolean;
    trackIndex: number;
    volume: number;
  }>(() => {
    const s = bluetoothSpeakerAudio.getState();
    return { isPlaying: s.isPlaying, trackIndex: s.trackIndex, volume: s.volume };
  });
  const [wallAppState, setWallAppState] = useState<WallApplicationHudState | null>(null);
  const [floorWallpaperState, setFloorWallpaperState] =
    useState<FloorWallpaperHudState | null>(null);
  const [deliveryZoneSelectionState, setDeliveryZoneSelectionState] =
    useState<DeliveryZoneSelectionHudState | null>(null);

  useEffect(() => {
    const unsub = bluetoothSpeakerAudio.subscribe((s) => {
      setBluetoothState({
        isPlaying: s.isPlaying,
        trackIndex: s.trackIndex,
        volume: s.volume,
      });
    });
    return unsub;
  }, []);

  // Trilha sonora de abertura e menu (/audio/abertura.mp3)
  // Toca no Menu e Showroom; pausa automaticamente nos modos de trabalho ou se a Caixinha Bluetooth for ligada
  useEffect(() => {
    const isMenuOrShowroom = appMode === 'menu' || appMode === 'portfolio';
    const isBluetoothActive = bluetoothState.isPlaying;

    if (isMenuOrShowroom && !isBluetoothActive) {
      menuMusic.play(true);
    } else {
      menuMusic.pause(true);
    }
  }, [appMode, bluetoothState.isPlaying]);

  // #region Adaptive Audio: Unlock & Bidirectional Mute Sync
  const [isAppAudioMuted, setIsAppAudioMuted] = useState<boolean>(() => isAudioMuted());

  // Desbloqueio imediato da Web Audio API no primeiro gesto do usuário
  useEffect(() => {
    const handleFirstUserInteraction = () => {
      unlockAdaptiveAudio().catch(() => {});
      window.removeEventListener('pointerdown', handleFirstUserInteraction);
      window.removeEventListener('touchstart', handleFirstUserInteraction);
      window.removeEventListener('keydown', handleFirstUserInteraction);
      window.removeEventListener('click', handleFirstUserInteraction);
    };

    window.addEventListener('pointerdown', handleFirstUserInteraction, { passive: true, once: true });
    window.addEventListener('touchstart', handleFirstUserInteraction, { passive: true, once: true });
    window.addEventListener('keydown', handleFirstUserInteraction, { passive: true, once: true });
    window.addEventListener('click', handleFirstUserInteraction, { passive: true, once: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstUserInteraction);
      window.removeEventListener('touchstart', handleFirstUserInteraction);
      window.removeEventListener('keydown', handleFirstUserInteraction);
      window.removeEventListener('click', handleFirstUserInteraction);
    };
  }, []);

  // Sincronização bidirecional de mudo entre adaptiveAudioManager, menuMusic e toolSfx
  useEffect(() => {
    toolSfx.setMuted(isAudioMuted());

    const unsubAdaptive = adaptiveAudioManager.subscribe((state) => {
      setIsAppAudioMuted(state.isMuted);
      toolSfx.setMuted(state.isMuted);
      if (menuMusic.isAudioMuted() !== state.isMuted) {
        menuMusic.setMuted(state.isMuted);
      }
    });

    const unsubMenu = menuMusic.subscribe((state) => {
      setIsAppAudioMuted(state.isMuted);
      toolSfx.setMuted(state.isMuted);
      if (isAudioMuted() !== state.isMuted) {
        setAudioMuted(state.isMuted);
      }
    });

    return () => {
      unsubAdaptive();
      unsubMenu();
    };
  }, []);

  const handleToggleAppAudio = useCallback(() => {
    const nextMuted = !isAudioMuted();
    setAudioMuted(nextMuted);
    menuMusic.setMuted(nextMuted);
    toolSfx.setMuted(nextMuted);
    setIsAppAudioMuted(nextMuted);
  }, []);
  // #endregion

  const [measurementMode, setMeasurementMode] = useState<MeasurementMode>('none');
  const [measuredDistance, setMeasuredDistance] = useState(45.0);
  const [targetDistance, setTargetDistance] = useState(45.0);
  const [topNotificationText, setTopNotificationText] = useState<string | null>(null);

  const [isNight, setIsNight] = useState(false);
  const [isLaserOn, setIsLaserOn] = useState(false);
  const [isSweeping, setIsSweeping] = useState(false);
  const [squeegeePos, setSqueegeePos] = useState({
    screenX: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 640,
    screenY: typeof window !== 'undefined' ? window.innerHeight * 0.72 : 520,
    scale: 1,
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Simulation HUD States
  const [isSimActive, setIsSimActive] = useState(false);
  const [isSimPlaying, setIsSimPlaying] = useState(false);
  const [simStepIdx, setSimStepIdx] = useState(0);

  // Sistema de Alternância de Modos de Jogo Baseado em Estados
  const [gameplayViewMode, setGameplayViewMode] = useState<GameplayViewMode>('dialogue');
  const [currentStep, setCurrentStep] = useState<ApplicationStepId>('CLEANING');
  const [cleanedPercentage, setCleanedPercentage] = useState<number>(0);
  const [isFloorClean, setIsFloorClean] = useState<boolean>(false);
  const [isVacuumingActive, setIsVacuumingActive] = useState<boolean>(false);
  const [isToolboxInspectOpen, setIsToolboxInspectOpen] = useState<boolean>(false);
  const [toolboxInventorySnapshot, setToolboxInventorySnapshot] =
    useState<ToolboxInventorySnapshot>({
      rightItemId: null,
      leftItemId: null,
      isBimanual: false,
      hasSpikedShoes: false,
      hasKneePads: false,
      hasSafetyGlasses: false,
      lockedToolIds: [],
      isDrillStoredInToolbox: false,
    });
  const [isDrillStoredInToolbox, setIsDrillStoredInToolbox] = useState<boolean>(false);
  const [spikedShoesAlertVisible, setSpikedShoesAlertVisible] = useState<boolean>(false);
  const [isGuideEnabled, setIsGuideEnabled] = useState<boolean>(true);
  const [proximityActionPrompt, setProximityActionPrompt] = useState<string | null>(null);
  const [equippedTool, setEquippedTool] = useState<string>('none');
  const [prepState, setPrepState] = useState<PreparationState>({
    isRoomMeasured: false,
    measuredAxisX: null,
    measuredAxisZ: null,
    measuredAreaM2: null,
    targetResinLiters: 12,
    targetCatalystLiters: 6,
    targetTotalLiters: 18,
    isFloorLeveled: false,
    leveledSpotsCount: 0,
    totalSpotsCount: 0,
    hasCurtainInRoom: false,
    isCurtainRetracted: false,
    isFloorFlatnessChecked: false,
    spiritLevelCheckedCount: 0,
    spiritLevelTotalCount: 0,
    isPerimeterMasked: false,
    perimeterMaskingPct: 0,
    isFloorSanded: false,
    sandingPct: 0,
    hasSandingDust: false,
    isPrimerApplied: false,
    primerPct: 0,
    isFloorClean: false,
    isAllPrepComplete: false,
    mixingBucketState: 'vazio',
    bucket2State: 'vazio',
    doublePottingPhase: 'vazio',
    isStage2Complete: false,
    isFloorEpoxyPoured: false,
    levelingSqueegeePct: 0,
    isBatchLevelingSpreadDone: false,
    squeegeeSpreadPct: 0,
    rollerBubblesPct: 0,
    heatGunFinishPct: 0,
    isResinSpread: false,
    isBubblesPopped: false,
    isHeatGunFinished: false,
    isStage3Complete: false,
    isWorkCompleted: false,
    potLifeRemainingSec: 0,
    usedDoublePotting: false,
    ratio2to1Accurate: true,
    currentBatchNumber: 1,
    totalBatchesNeeded: 3,
    completedBatchesCount: 0,
    batchWeightKg: 18,
    currentBatchCoveragePct: 0,
    totalRoomSpreadPct: 0,
    needsNextBatch: false,
  });
  const [completionModalDismissed, setCompletionModalDismissed] = useState<boolean>(false);
  const [hasPartnerSchoolAccess, setHasPartnerSchoolAccess] = useState<boolean>(() => {
    if (typeof window === 'undefined') return TECNOPOXI_EDITION;
    try {
      const saved = window.localStorage.getItem(PARTNER_SCHOOL_ACCESS_STORAGE_KEY);
      if (saved === 'true' || saved === 'false') return saved === 'true';
    } catch {
      // Ignora erro de storage em ambiente restrito
    }
    return TECNOPOXI_EDITION;
  });
  const [isProUnlocked, setIsProUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return TECNOPOXI_EDITION;
    try {
      const saved = window.localStorage.getItem(PRO_UNLOCKED_STORAGE_KEY);
      if (saved === 'true' || saved === 'false') return saved === 'true';
    } catch {
      // Ignora erro de storage em ambiente restrito
    }
    return TECNOPOXI_EDITION;
  });
  const [isTecnopoxiSettingsOpen, setIsTecnopoxiSettingsOpen] = useState<boolean>(false);
  const [isTecnopoxiExitConfirmOpen, setIsTecnopoxiExitConfirmOpen] = useState<boolean>(false);
  const [isTecnopoxiSessionExited, setIsTecnopoxiSessionExited] = useState<boolean>(false);
  const [tecnopoxiClassCodeInput, setTecnopoxiClassCodeInput] = useState<string>('');
  const [tecnopoxiClassCodeFeedback, setTecnopoxiClassCodeFeedback] = useState<{
    valid: boolean;
    text: string;
  } | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        PARTNER_SCHOOL_ACCESS_STORAGE_KEY,
        hasPartnerSchoolAccess ? 'true' : 'false'
      );
      window.localStorage.setItem(PRO_UNLOCKED_STORAGE_KEY, isProUnlocked ? 'true' : 'false');
    } catch {
      // Ignora erro de storage em ambiente restrito
    }
  }, [hasPartnerSchoolAccess, isProUnlocked]);
  const [realismMode, setRealismModeState] = useState<RealismMode>(() => {
    let resolved: RealismMode = 'guided';
    if (!TECNOPOXI_EDITION) {
      try {
        const saved = window.localStorage.getItem('epoxi_realism_mode');
        if (saved === 'guided' || saved === 'real_job') {
          resolved = saved;
        } else {
          const current = getRealismMode();
          resolved = current === 'guided' ? 'guided' : 'guided';
        }
      } catch {
        const current = getRealismMode();
        resolved = current === 'guided' || current === 'real_job' ? current : 'guided';
      }
      try {
        window.localStorage.setItem('epoxi_realism_mode', resolved);
      } catch {
        // Ignora erro de storage em ambiente restrito
      }
    }
    setRealismMode(resolved);
    return resolved;
  });
  const handleChangeRealismMode = useCallback((mode: RealismMode) => {
    setRealismMode(mode);
    try {
      window.localStorage.setItem('epoxi_realism_mode', mode);
    } catch {
      // Ignora erro de storage em ambiente restrito
    }
    setRealismModeState(mode);
  }, []);
  const [, setRealismScaleHudTick] = useState<number>(0);
  const lastRealismScaleHudRef = useRef({
    bucketOnScale: false,
    displayTenths: 0,
    pouring: false,
    mixing: false,
    dosageZone: 'green' as 'green' | 'amber' | 'red',
    pourAccuracy: 100,
    rpmPct: 0,
    bubbleScore: 100,
    scrapedPct: 0,
  });
  const [livePotLifeSec, setLivePotLifeSec] = useState<number>(0);
  const lastPotLifeSecRef = useRef<number>(-1);
  const [liveTecnopoxiPotLifeSec, setLiveTecnopoxiPotLifeSec] = useState<number>(1500);
  const lastTecnopoxiPotLifeSecRef = useRef<number>(-1);
  const [liveDosingKg, setLiveDosingKg] = useState<number>(0);
  const lastDosingTenthsRef = useRef<number>(0);
  const [isPhoneOpen, setIsPhoneOpen] = useState<boolean>(false);
  const glbFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedPaulaoGlbName, setLoadedPaulaoGlbName] = useState<string | null>(null);
  const [isLoadingPaulaoGlb, setIsLoadingPaulaoGlb] = useState<boolean>(false);
  const misturadorFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastMisturadorGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedMisturadorGlbName, setLoadedMisturadorGlbName] = useState<string | null>(null);
  const [isLoadingMisturadorGlb, setIsLoadingMisturadorGlb] = useState<boolean>(false);
  const garageSuvFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastGarageSuvGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedGarageSuvGlbName, setLoadedGarageSuvGlbName] = useState<string | null>(null);
  const [isLoadingGarageSuvGlb, setIsLoadingGarageSuvGlb] = useState<boolean>(false);
  const vapoFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastVapoGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedVapoGlbName, setLoadedVapoGlbName] = useState<string | null>(null);
  const [isLoadingVapoGlb, setIsLoadingVapoGlb] = useState<boolean>(false);
  const toolboxFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastToolboxGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedToolboxGlbName, setLoadedToolboxGlbName] = useState<string | null>(null);
  const [isLoadingToolboxGlb, setIsLoadingToolboxGlb] = useState<boolean>(false);
  const bucketYellowFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastBucketYellowGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedBucketYellowGlbName, setLoadedBucketYellowGlbName] = useState<string | null>(null);
  const [isLoadingBucketYellowGlb, setIsLoadingBucketYellowGlb] = useState<boolean>(false);
  const bucketBlueFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastBucketBlueGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedBucketBlueGlbName, setLoadedBucketBlueGlbName] = useState<string | null>(null);
  const [isLoadingBucketBlueGlb, setIsLoadingBucketBlueGlb] = useState<boolean>(false);
  const gallonResinFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastGallonResinGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedGallonResinGlbName, setLoadedGallonResinGlbName] = useState<string | null>(null);
  const [isLoadingGallonResinGlb, setIsLoadingGallonResinGlb] = useState<boolean>(false);
  const gallonHardenerFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastGallonHardenerGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedGallonHardenerGlbName, setLoadedGallonHardenerGlbName] = useState<string | null>(null);
  const [isLoadingGallonHardenerGlb, setIsLoadingGallonHardenerGlb] = useState<boolean>(false);
  const vacuumFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastVacuumGlbObjectUrlRef = useRef<string | null>(null);
  const [loadedVacuumGlbName, setLoadedVacuumGlbName] = useState<string | null>(null);
  const [isLoadingVacuumGlb, setIsLoadingVacuumGlb] = useState<boolean>(false);
  const [isGlbToolsMenuOpen, setIsGlbToolsMenuOpen] = useState<boolean>(false);
  const [isExtraGlbMenuOpen, setIsExtraGlbMenuOpen] = useState<boolean>(false);
  const [isGamepadConnected, setIsGamepadConnected] = useState<boolean>(false);
  const [isDropMenuOpen, setIsDropMenuOpen] = useState<boolean>(false);

  // #region Controls Settings State & Hydration
  const [touchPreset, setTouchPreset] = useState<TouchControlsPreset>(() => {
    if (typeof window === 'undefined') return 'destro_padrao';
    const saved = window.localStorage.getItem('epoxipro_touch_preset') as TouchControlsPreset;
    return saved && TOUCH_PRESETS[saved] ? saved : 'destro_padrao';
  });

  const [keyBindings, setKeyBindings] = useState<Record<string, KeyBindingConfig>>(() => {
    if (typeof window === 'undefined') return DEFAULT_KEY_BINDINGS;
    try {
      const raw = window.localStorage.getItem('epoxipro_key_bindings');
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_KEY_BINDINGS, ...parsed };
      }
    } catch (err) {
      console.warn('Erro ao carregar key bindings do localStorage:', err);
    }
    return DEFAULT_KEY_BINDINGS;
  });

  const [isControlsSettingsOpen, setIsControlsSettingsOpen] = useState<boolean>(false);
  const [showTouchHud, setShowTouchHud] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('epoxipro_touch_hud_visible');
    if (saved !== null) return saved === 'true';
    return 'ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  });

  const keyBindingsRef = useRef<Record<string, KeyBindingConfig>>(keyBindings);
  useEffect(() => {
    keyBindingsRef.current = keyBindings;
  }, [keyBindings]);

  const isTouchSprintActiveRef = useRef<boolean>(false);
  const [topRightTouchSlotEl, setTopRightTouchSlotEl] = useState<HTMLDivElement | null>(null);
  // #endregion

  // #region Free Sim Configurator State
  const [isFreeSimConfigOpen, setIsFreeSimConfigOpen] = useState<boolean>(false);
  const [freeSimRoomId, setFreeSimRoomId] =
    useState<SandboxCustomRoomSelectionId>('classic_loft');
  const [freeSimSubstrate, setFreeSimSubstrate] = useState<SubstrateType | undefined>(undefined);
  const [freeSimPreppedBaseOnly, setFreeSimPreppedBaseOnly] = useState<boolean>(false);
  const [freeSimVinyl3DPreset, setFreeSimVinyl3DPreset] =
    useState<CoberturaDuplexVinyl3DPresetId>('ocean_reef_3d');
  // #endregion

  const {
    wrapperRef: campaignHubSlotWrapperRef,
    slotEl: campaignHubRealismSlotEl,
  } = useModalTopPortalSlot(appMode === 'campaign' && campaignPhase === 'hub', {
    safeViewportTopFlow: true,
  });
  const {
    wrapperRef: freeSimSlotWrapperRef,
    slotEl: freeSimRealismSlotEl,
  } = useModalTopPortalSlot(appMode === 'sandbox' && isFreeSimConfigOpen);
  const renderRealismModeSelector = (context: 'campaign' | 'sandbox') => (
    <div
      data-testid="realism-mode-selector"
      data-context={context}
      className={`w-full shrink-0 rounded-xl bg-slate-950/92 border border-white/15 shadow-xl ${
        context === 'campaign' ? 'p-1.5 sm:px-2.5 sm:py-1.5' : 'p-1.5 sm:p-2'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
        <div className="px-1 flex items-center justify-between sm:justify-start gap-2 shrink-0">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
            Modalidade da Obra
          </span>
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${
              realismMode === 'real_job'
                ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                : 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
            }`}
          >
            {realismMode === 'real_job' ? '+15% Bônus' : 'Assistência 2:1'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto sm:min-w-[350px]">
          <button
            type="button"
            data-testid="realism-mode-guided-btn"
            aria-pressed={realismMode === 'guided'}
            onClick={() => handleChangeRealismMode('guided')}
            className={`${
              context === 'campaign' ? 'min-h-[40px] py-1' : 'min-h-[42px] py-1.5'
            } px-2.5 rounded-lg border text-left transition-all cursor-pointer touch-manipulation ${
              realismMode === 'guided'
                ? 'bg-cyan-500/20 border-cyan-400/80 text-cyan-100 shadow-sm'
                : 'bg-slate-900/75 border-white/10 text-slate-300 hover:bg-slate-800/85 hover:text-white'
            }`}
          >
            <div className="text-[11px] font-extrabold leading-tight">Modo Guiado</div>
            <div className="text-[9.5px] opacity-80 leading-tight mt-0.5">
              Treino e assistência 2:1
            </div>
          </button>
          <button
            type="button"
            data-testid="realism-mode-real-job-btn"
            aria-pressed={realismMode === 'real_job'}
            onClick={() => handleChangeRealismMode('real_job')}
            className={`${
              context === 'campaign' ? 'min-h-[40px] py-1' : 'min-h-[42px] py-1.5'
            } px-2.5 rounded-lg border text-left transition-all cursor-pointer touch-manipulation ${
              realismMode === 'real_job'
                ? 'bg-amber-500/20 border-amber-400/85 text-amber-100 shadow-sm'
                : 'bg-slate-900/75 border-white/10 text-slate-300 hover:bg-slate-800/85 hover:text-white'
            }`}
          >
            <div className="text-[11px] font-extrabold leading-tight">Modo Obra Real</div>
            <div className="text-[9.5px] opacity-85 leading-tight mt-0.5">
              Controle manual · +15% bônus
            </div>
          </button>
        </div>
      </div>
    </div>
  );

  // #region Before/After Photo Modal State & Snapshot Capture
  const [isBeforeAfterPhotoOpen, setIsBeforeAfterPhotoOpen] = useState<boolean>(false);
  const [beforePhotoDataUrl, setBeforePhotoDataUrl] = useState<string | null>(null);
  const [afterPhotoDataUrl, setAfterPhotoDataUrl] = useState<string | null>(null);
  const beforeSnapshotTimerRef = useRef<number | null>(null);
  const afterSnapshotTimerRef = useRef<number | null>(null);
  const prevWorkCompletedForPhotoRef = useRef<boolean>(false);

  // #region Sprint D3 Synchronous Anti-Black-Screen Snapshot Capture
  const captureViewportSnapshotJpeg = useCallback((): string | null => {
    try {
      return engineRef.current?.captureSnapshotDataUrl(1280, 0.82) ?? null;
    } catch {
      return null;
    }
  }, []);
  // #endregion

  const scheduleBeforeSnapshotCapture = useCallback(
    (force = false) => {
      if (typeof window === 'undefined') return;
      if (beforeSnapshotTimerRef.current !== null) {
        window.clearTimeout(beforeSnapshotTimerRef.current);
      }
      beforeSnapshotTimerRef.current = window.setTimeout(() => {
        beforeSnapshotTimerRef.current = null;
        const snap = captureViewportSnapshotJpeg();
        if (snap) {
          setBeforePhotoDataUrl((prev) => (force || prev === null ? snap : prev));
        }
      }, 180);
    },
    [captureViewportSnapshotJpeg]
  );

  const scheduleAfterSnapshotCapture = useCallback(
    (force = true) => {
      if (typeof window === 'undefined') return;
      if (afterSnapshotTimerRef.current !== null) {
        window.clearTimeout(afterSnapshotTimerRef.current);
      }
      afterSnapshotTimerRef.current = window.setTimeout(() => {
        afterSnapshotTimerRef.current = null;
        const snap = captureViewportSnapshotJpeg();
        if (snap) {
          setAfterPhotoDataUrl((prev) => (force || prev === null ? snap : prev));
        }
      }, 150);
    },
    [captureViewportSnapshotJpeg]
  );

  const handleOpenBeforeAfterPhotoModal = useCallback(() => {
    const liveSnap = captureViewportSnapshotJpeg();
    if (liveSnap) {
      setAfterPhotoDataUrl((prev) => prev ?? liveSnap);
    }
    setIsDropMenuOpen(false);
    setIsPhoneOpen(false);
    setIsBeforeAfterPhotoOpen(true);
  }, [captureViewportSnapshotJpeg]);

  useEffect(() => {
    return () => {
      if (beforeSnapshotTimerRef.current !== null) {
        window.clearTimeout(beforeSnapshotTimerRef.current);
      }
      if (afterSnapshotTimerRef.current !== null) {
        window.clearTimeout(afterSnapshotTimerRef.current);
      }
    };
  }, []);

  // Captura pontual de fallback para ANTES caso ainda não exista no início da obra
  useEffect(() => {
    const isInActiveJob =
      appMode === 'sandbox' || (appMode === 'campaign' && campaignPhase === 'in_job');
    if (
      isInActiveJob &&
      !isFreeSimConfigOpen &&
      !beforePhotoDataUrl &&
      !prepState.isFloorEpoxyPoured &&
      !prepState.isWorkCompleted
    ) {
      scheduleBeforeSnapshotCapture(false);
    }
  }, [
    appMode,
    campaignPhase,
    isFreeSimConfigOpen,
    beforePhotoDataUrl,
    prepState.isFloorEpoxyPoured,
    prepState.isWorkCompleted,
    scheduleBeforeSnapshotCapture,
  ]);

  // Captura pontual automática para DEPOIS quando a cura final for concluída
  useEffect(() => {
    const wasCompleted = prevWorkCompletedForPhotoRef.current;
    prevWorkCompletedForPhotoRef.current = Boolean(prepState.isWorkCompleted);
    if (!wasCompleted && prepState.isWorkCompleted) {
      scheduleAfterSnapshotCapture(true);
    }
  }, [prepState.isWorkCompleted, scheduleAfterSnapshotCapture]);
  // #endregion

  const [isPointerLocked, setIsPointerLocked] = useState<boolean>(false);
  const [isFirstPersonHudActive, setIsFirstPersonHudActive] = useState<boolean>(false);
  const appModeRef = useRef<AppMode>(appMode);
  const equippedToolRef = useRef<string>(equippedTool);

  useEffect(() => {
    appModeRef.current = appMode;
  }, [appMode]);

  // #region Dynamic Belt Synchronization Refs
  const freeSimRoomIdRef = useRef<SandboxCustomRoomSelectionId>(freeSimRoomId);
  freeSimRoomIdRef.current = freeSimRoomId;

  const currentToolRef = useRef<ToolType>(currentTool);
  currentToolRef.current = currentTool;

  const registerToolInBeltRef = useRef<(rawTool: string | null | undefined) => void>(() => {});
  const clearBeltSlotsRef = useRef<() => void>(() => {});
  const prevDualHandSyncKeyRef = useRef<string>('');
  // #endregion

  // #region Android Back Button & Gesture Interceptor State
  const [isBackExitConfirmOpen, setIsBackExitConfirmOpen] = useState<boolean>(false);
  const ignoreNextPopStateRef = useRef<boolean>(false);
  // #endregion

  // #region Free Sim Ambient Audio Suppression
  useEffect(() => {
    const shouldSuppressAmbient =
      appMode === 'menu' ||
      appMode === 'portfolio' ||
      isDropMenuOpen ||
      isPhoneOpen ||
      isToolboxInspectOpen ||
      isCampaignOverlayOpen ||
      isFreeSimConfigOpen ||
      isBeforeAfterPhotoOpen;
    engineRef.current?.setAmbientAudioSuppressed(shouldSuppressAmbient);
  }, [
    appMode,
    isDropMenuOpen,
    isPhoneOpen,
    isToolboxInspectOpen,
    isCampaignOverlayOpen,
    isFreeSimConfigOpen,
    isBeforeAfterPhotoOpen,
  ]);
  // #endregion

  useEffect(() => {
    equippedToolRef.current = equippedTool;
  }, [equippedTool]);

  useEffect(() => {
    const handleGlbRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      const restoredName = custom.detail?.fileName || 'paulao_3d.glb';
      setLoadedPaulaoGlbName(restoredName);
    };
    const handleMisturadorRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      const restoredName = custom.detail?.fileName || 'misturador_3d.glb';
      setLoadedMisturadorGlbName(restoredName);
    };
    const handleGarageSuvRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      const restoredName = custom.detail?.fileName || 'suv_garagem_3d.glb';
      setLoadedGarageSuvGlbName(restoredName);
    };
    const handleVapoRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      const restoredName = custom.detail?.fileName || 'vapo_3d.glb';
      setLoadedVapoGlbName(restoredName);
    };
    const handleToolboxRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      const restoredName = custom.detail?.fileName || 'caixa_ferramentas_3d.glb';
      setLoadedToolboxGlbName(restoredName);
    };
    const handleBucketYellowRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      setLoadedBucketYellowGlbName(custom.detail?.fileName || 'balde_amarelo_3d.glb');
    };
    const handleBucketBlueRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      setLoadedBucketBlueGlbName(custom.detail?.fileName || 'balde_azul_3d.glb');
    };
    const handleGallonResinRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      setLoadedGallonResinGlbName(custom.detail?.fileName || 'galao_resina_a_3d.glb');
    };
    const handleGallonHardenerRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      setLoadedGallonHardenerGlbName(custom.detail?.fileName || 'galao_endurecedor_b_3d.glb');
    };
    const handleVacuumRestored = (e: Event) => {
      const custom = e as CustomEvent<{ fileName?: string }>;
      setLoadedVacuumGlbName(custom.detail?.fileName || 'aspirador_industrial_3d.glb');
    };
    window.addEventListener('epoxipro:paulao-glb-restored', handleGlbRestored);
    window.addEventListener('epoxipro:misturador-glb-restored', handleMisturadorRestored);
    window.addEventListener('epoxipro:garage-suv-glb-restored', handleGarageSuvRestored);
    window.addEventListener('epoxipro:vapo-glb-restored', handleVapoRestored);
    window.addEventListener('epoxipro:toolbox-glb-restored', handleToolboxRestored);
    window.addEventListener('epoxipro:bucket-yellow-glb-restored', handleBucketYellowRestored);
    window.addEventListener('epoxipro:bucket-blue-glb-restored', handleBucketBlueRestored);
    window.addEventListener('epoxipro:gallon-resin-glb-restored', handleGallonResinRestored);
    window.addEventListener('epoxipro:gallon-hardener-glb-restored', handleGallonHardenerRestored);
    window.addEventListener('epoxipro:vacuum-glb-restored', handleVacuumRestored);
    return () => {
      window.removeEventListener('epoxipro:paulao-glb-restored', handleGlbRestored);
      window.removeEventListener('epoxipro:misturador-glb-restored', handleMisturadorRestored);
      window.removeEventListener('epoxipro:garage-suv-glb-restored', handleGarageSuvRestored);
      window.removeEventListener('epoxipro:vapo-glb-restored', handleVapoRestored);
      window.removeEventListener('epoxipro:toolbox-glb-restored', handleToolboxRestored);
      window.removeEventListener('epoxipro:bucket-yellow-glb-restored', handleBucketYellowRestored);
      window.removeEventListener('epoxipro:bucket-blue-glb-restored', handleBucketBlueRestored);
      window.removeEventListener('epoxipro:gallon-resin-glb-restored', handleGallonResinRestored);
      window.removeEventListener('epoxipro:gallon-hardener-glb-restored', handleGallonHardenerRestored);
      window.removeEventListener('epoxipro:vacuum-glb-restored', handleVacuumRestored);
      if (lastGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastGlbObjectUrlRef.current);
        lastGlbObjectUrlRef.current = null;
      }
      if (lastMisturadorGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastMisturadorGlbObjectUrlRef.current);
        lastMisturadorGlbObjectUrlRef.current = null;
      }
      if (lastGarageSuvGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastGarageSuvGlbObjectUrlRef.current);
        lastGarageSuvGlbObjectUrlRef.current = null;
      }
      if (lastVapoGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastVapoGlbObjectUrlRef.current);
        lastVapoGlbObjectUrlRef.current = null;
      }
      if (lastToolboxGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastToolboxGlbObjectUrlRef.current);
        lastToolboxGlbObjectUrlRef.current = null;
      }
      if (lastBucketYellowGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastBucketYellowGlbObjectUrlRef.current);
        lastBucketYellowGlbObjectUrlRef.current = null;
      }
      if (lastBucketBlueGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastBucketBlueGlbObjectUrlRef.current);
        lastBucketBlueGlbObjectUrlRef.current = null;
      }
      if (lastGallonResinGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastGallonResinGlbObjectUrlRef.current);
        lastGallonResinGlbObjectUrlRef.current = null;
      }
      if (lastGallonHardenerGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastGallonHardenerGlbObjectUrlRef.current);
        lastGallonHardenerGlbObjectUrlRef.current = null;
      }
      if (lastVacuumGlbObjectUrlRef.current) {
        URL.revokeObjectURL(lastVacuumGlbObjectUrlRef.current);
        lastVacuumGlbObjectUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!prepState.isWorkCompleted) {
      setCompletionModalDismissed(false);
    }
  }, [prepState.isWorkCompleted]);

  // Sincroniza a animação 3D do Paulão puxando/guardando o celular com o estado do modal
  useEffect(() => {
    const activeInGame = isPhoneOpen && appMode !== 'menu' && appMode !== 'portfolio';
    engineRef.current?.setPhoneConsultationActive(activeInGame);
  }, [isPhoneOpen, appMode]);

  // Atalho Select / Share (buttons[8]) e Círculo no controle de PS4 para abrir/fechar o Celular do Paulão
  useEffect(() => {
    const handleTogglePhone = () => {
      if (appModeRef.current === 'menu' || appModeRef.current === 'portfolio') return;
      if (engineRef.current?.getGameplayViewMode() === 'first_person_application') return;
      setIsPhoneOpen((prev) => !prev);
    };
    const handleClosePhone = () => {
      setIsPhoneOpen(false);
      engineRef.current?.setPhoneConsultationActive(false);
    };
    window.addEventListener('epoxipro:toggle-phone', handleTogglePhone);
    window.addEventListener('epoxipro:close-phone', handleClosePhone);
    return () => {
      window.removeEventListener('epoxipro:toggle-phone', handleTogglePhone);
      window.removeEventListener('epoxipro:close-phone', handleClosePhone);
    };
  }, []);

  const handleSubmitSupplyOrder = useCallback(
    (orderLines: SupplyOrderLine[]) => {
      if (!engineRef.current || orderLines.length === 0) return;
      const validLines = orderLines.filter((line) => line.quantity > 0);
      if (validLines.length === 0) return;

      const ok = engineRef.current.requestSupplyOrder(validLines);
      setPrepState(engineRef.current.getPreparationState());
      if (ok) {
        setIsPhoneOpen(false);
        engineRef.current.setPhoneConsultationActive(false);
      }
    },
    []
  );

  const [technicalReport, setTechnicalReport] = useState<TechnicalWorkReport | null>(null);
  const [phoneRequestedTab, setPhoneRequestedTab] = useState<
    'stages' | 'supply' | 'coatings3d' | 'report' | null
  >(null);

  const handleFinalizeAndEvaluateWork = useCallback(() => {
    if (!engineRef.current) return null;
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    const rawReport = engineRef.current.finalizeAndEvaluateWork();
    const report = sanitizeTechnicalReport(rawReport);
    setTechnicalReport(report);
    if (report && report.statusLabel !== 'Reprovado') {
      playStageTransitionStinger('laudo_approved');
    }
    setPrepState(engineRef.current.getPreparationState());
    // #region Before/After Photo Capture on Report Eval
    scheduleAfterSnapshotCapture(true);
    // #endregion
    return report;
  }, [scheduleAfterSnapshotCapture]);

  const handleAdvanceFinalCureAndEmitReport = useCallback(() => {
    if (!engineRef.current) return;
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    const rawReport = engineRef.current.advanceFinalCureAndEmitReport();
    const report = sanitizeTechnicalReport(rawReport);
    setTechnicalReport(report);
    if (report && report.statusLabel !== 'Reprovado') {
      playStageTransitionStinger('laudo_approved');
    }
    setPrepState(engineRef.current.getPreparationState());
    setCompletionModalDismissed(true);
    // #region Before/After Photo Capture on Final Cure
    scheduleAfterSnapshotCapture(true);
    // #endregion
    setPhoneRequestedTab('report');
    setIsPhoneOpen(true);
    engineRef.current.setPhoneConsultationActive(true);
  }, [scheduleAfterSnapshotCapture]);

  useEffect(() => {
    const onAdvanceCureShortcut = () => {
      handleAdvanceFinalCureAndEmitReport();
    };
    window.addEventListener('epoxipro:advance-final-cure', onAdvanceCureShortcut);
    return () => {
      window.removeEventListener('epoxipro:advance-final-cure', onAdvanceCureShortcut);
    };
  }, [handleAdvanceFinalCureAndEmitReport]);

  const handleResetRoomClean = useCallback(() => {
    if (!engineRef.current) return;
    setIsPhoneOpen(false);
    engineRef.current.setPhoneConsultationActive(false);
    setTechnicalReport(null);
    setCompletionModalDismissed(false);
    setSpikedShoesAlertVisible(false);
    setIsSpikedShoesEquipped(false);
    setIsKneePadsEquipped(false);
    setIsSafetyGlassesEquipped(false);
    // #region Dynamic Belt Reset on Clean Room Reset
    setEquippedTool('none');
    equippedToolRef.current = 'none';
    setCurrentTool('none');
    clearBeltSlotsRef.current();
    prevDualHandSyncKeyRef.current = '';
    // #endregion
    engineRef.current.resetMatch();
    setPrepState(engineRef.current.getPreparationState());
    // #region Before/After Photo Reset & Recapture on Room Reset
    setIsBeforeAfterPhotoOpen(false);
    setBeforePhotoDataUrl(null);
    setAfterPhotoDataUrl(null);
    scheduleBeforeSnapshotCapture(true);
    // #endregion
  }, [scheduleBeforeSnapshotCapture]);

  const [levelingHud, setLevelingHud] = useState<LevelingHudState>({
    active: false,
    overDefect: false,
    nearestSpotDistance: null,
    remainingSpots: 0,
    totalSpots: 0,
  });
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  // #region Controls Settings Memoized Callbacks
  const handleCloseControlsSettings = useCallback(() => {
    setIsControlsSettingsOpen(false);
  }, []);

  const handleSelectTouchPreset = useCallback(
    (presetId: TouchControlsPreset) => {
      setTouchPreset(presetId);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('epoxipro_touch_preset', presetId);
      }
      showToast(`📱 Preset Touch ativado: ${TOUCH_PRESETS[presetId].label}`);
    },
    [showToast]
  );

  const handleToggleTouchHud = useCallback(() => {
    setShowTouchHud((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('epoxipro_touch_hud_visible', String(next));
      }
      showToast(next ? '📱 Controles Touch ativados na tela' : '📱 Controles Touch ocultos');
      return next;
    });
  }, [showToast]);

  const handleRemapKeyBinding = useCallback(
    (actionId: string, keyCode: string, displayLabel: string) => {
      setKeyBindings((prev) => {
        const next = {
          ...prev,
          [actionId]: {
            ...prev[actionId],
            key: keyCode,
            label: displayLabel,
          },
        };
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('epoxipro_key_bindings', JSON.stringify(next));
        }
        return next;
      });
    },
    []
  );

  const handleRestoreDefaultBindings = useCallback(() => {
    setKeyBindings(DEFAULT_KEY_BINDINGS);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('epoxipro_key_bindings');
    }
    showToast('⌨️ Teclas restauradas para o padrão de fábrica!');
  }, [showToast]);

  const handleTogglePhoneFromTouch = useCallback(() => {
    setIsPhoneOpen((prev) => !prev);
  }, []);
  // #endregion

  const handleSetGameplayViewMode = useCallback((mode: GameplayViewMode) => {
    setGameplayViewMode(mode);
    engineRef.current?.setGameplayViewMode(mode);
  }, []);

  // #region Dynamic Belt Tool Normalization & Eligibility
  const normalizeBeltToolId = useCallback((rawTool: string | null | undefined): string => {
    if (!rawTool) return 'none';
    const trimmed = rawTool.trim();
    if (!trimmed || trimmed === 'none') return 'none';
    switch (trimmed) {
      case 'leveling_squeegee':
      case 'eva_spatula':
        return 'rodo_nivelador';
      case 'squeegee':
        return 'rodo_dentado';
      case 'roller':
      case 'rolo_fura_bolhas':
        return 'rolo_quebra_bolhas';
      case 'rolo_anti_gota':
      case 'primer_roller':
      case 'rolo_primer':
        return 'rolo_primer';
      case 'spatu10':
      case 'spatu20':
      case 'espatula':
        return 'espatula_acabamento';
      case 'manual_spatula':
      case 'desempenadeira_manual':
        return 'desempenadeira';
      case 'trena':
      case 'trena_manual':
        return 'manual_tape';
      case 'martelo_borracha':
        return 'rubber_mallet';
      case 'regua_nivel':
        return 'spirit_level';
      case 'fita_crepe':
        return 'masking_tape';
      case 'desengraxante':
        return 'degreaser_bottle';
      case 'vassoura':
      case 'broom':
        return 'aspirador';
      case 'taco_lixador':
      case 'sanding_block':
      case 'lixadeira':
        return 'orbital_sander';
      default:
        return trimmed;
    }
  }, []);

  const isBroomModeActive = useCallback((): boolean => {
    const profileKey = engineRef.current?.getWorkstationDiagnostics()?.roomProfileKey as
      | string
      | undefined;
    if (profileKey) {
      return profileKey === 'dona_marta_sala' || profileKey === 'banheiro_suite';
    }
    const roomId = freeSimRoomIdRef.current;
    return (
      roomId === 'dona_marta' ||
      roomId === 'dona_marta_sala' ||
      roomId === 'banheiro_suite_16m2'
    );
  }, []);

  const isHeavyTool = useCallback(
    (rawTool: string | null | undefined): boolean => {
      const tool = normalizeBeltToolId(rawTool);
      if (tool === 'none') return false;
      if (tool === 'aspirador') {
        return !isBroomModeActive();
      }
      return (
        tool === 'pressure_washer' ||
        tool === 'balde' ||
        tool === 'balde_resina' ||
        tool === 'resin_bucket' ||
        tool === 'mixing_bucket' ||
        tool === 'bucket_2' ||
        tool === 'catalyst_bottle' ||
        tool === 'drill_mixer' ||
        tool === 'furadeira' ||
        tool === 'haste_misturador' ||
        tool === 'misturador_espiral' ||
        tool === 'mixer' ||
        tool === 'primer_gallon' ||
        tool === 'escada'
      );
    },
    [normalizeBeltToolId, isBroomModeActive]
  );

  const isLightBeltEligibleTool = useCallback(
    (rawTool: string | null | undefined): boolean => {
      const tool = normalizeBeltToolId(rawTool);
      if (tool === 'none') return false;
      if (isHeavyTool(tool)) return false;
      if (
        tool === 'spiked_shoes' ||
        tool === 'knee_pads' ||
        tool === 'oculos_protecao' ||
        tool === 'safety_glasses' ||
        tool === 'estilete' ||
        tool === 'toolbox' ||
        tool === 'workbench' ||
        tool === 'pallet_gallons' ||
        tool === 'digital_scale' ||
        tool === 'jobsite_radio' ||
        tool === 'trash_bag_200l' ||
        tool.startsWith('arch_')
      ) {
        return false;
      }
      return true;
    },
    [normalizeBeltToolId, isHeavyTool]
  );
  // #endregion

  const isPuttyKitRetiredInState = Boolean(
    (prepState as { puttyKitRetiredInJob?: boolean } | null | undefined)
      ?.puttyKitRetiredInJob
  );
  const isPuttyKitRetiredRef = useRef(isPuttyKitRetiredInState);
  isPuttyKitRetiredRef.current = isPuttyKitRetiredInState;

  const isRetiredPuttyTool = useCallback(
    (id: string | null | undefined) =>
      Boolean(
        id &&
          id !== 'none' &&
          (isPuttyKitRetiredRef.current ||
            (
              engineRef.current?.getPreparationState() as
                | { puttyKitRetiredInJob?: boolean }
                | null
                | undefined
            )?.puttyKitRetiredInJob) &&
          (id === 'primer_putty' ||
            id === 'desempenadeira' ||
            id === 'espatula_acabamento')
      ),
    []
  );

  // #region Dynamic Belt Workstation Equip Sync
  const handleEquipWorkstationTool = useCallback((toolId: string) => {
    if (toolId && toolId !== 'none' && isRetiredPuttyTool(toolId)) {
      return;
    }
    if (toolId === 'spiked_shoes' || toolId === 'sapato_prego') {
      if (
        (isQuickHotbarEtapa3Ref.current || equippedToolRef.current === 'rolo_primer') &&
        !isQuickHotbarEtapa5Ref.current &&
        !isSpikedShoesEquippedRef.current
      ) {
        showToast(
          'Sapato prego nao e usado no Primer — aplique da extremidade recuando ate a saida'
        );
        return;
      }
      setIsSpikedShoesEquipped((prev) => {
        const next = !prev;
        if (next) {
          setSpikedShoesAlertVisible(false);
        }
        engineRef.current?.setSpikedShoesEquipped(next);
        if (engineRef.current) {
          setPaulaoState(engineRef.current.getPaulaoState());
        }
        showToast(
          next
            ? '🥾 Sapato Prego: CALÇADO! Pinos metálicos equipados nos pés (ferramenta das mãos mantida).'
            : '🥾 Sapato Prego removido dos pés.'
        );
        return next;
      });
      return;
    }

    if (toolId === 'knee_pads') {
      setIsKneePadsEquipped((prev) => {
        const next = !prev;
        engineRef.current?.setKneePadsEquipped(next);
        if (engineRef.current) {
          setPaulaoState(engineRef.current.getPaulaoState());
          setPrepState(engineRef.current.getPreparationState());
        }
        showToast(
          next
            ? '🦵 Joelheira em Gel: EQUIPADA! Proteção nos joelhos ativada (+3.5x resistência em tarefas ajoelhado).'
            : '🦵 Joelheira em Gel removida dos joelhos.'
        );
        return next;
      });
      return;
    }

    const resolvedToolId = normalizeBeltToolId(toolId);
    if (isRetiredPuttyTool(resolvedToolId)) {
      return;
    }
    equippedToolRef.current = resolvedToolId;
    setEquippedTool(resolvedToolId);
    if (isLightBeltEligibleTool(resolvedToolId)) {
      registerToolInBeltRef.current(resolvedToolId);
    }
    engineRef.current?.setFloorToolActionHold(false);
    engineRef.current?.setFirstPersonVacuumHold(false);
    // Ao pegar ou guardar qualquer item na Estação de Trabalho ([P]), permanece estritamente em 3ª Pessoa (2.5D)
    engineRef.current?.setPersistentFirstPersonMode(false);

    if (resolvedToolId === 'none') {
      setCurrentTool('none');
      setPaulaoState('idle');
      engineRef.current?.setTool('none');
      engineRef.current?.setThirdPersonVacuumingActive(false);
      return;
    }
    if (resolvedToolId === 'primer_putty') {
      // Combo dual-hand em 1 clique: Desempenadeira + Massa Epóxi Niveladora
      engineRef.current?.equipWorkstationItem('desempenadeira');
      engineRef.current?.equipWorkstationItem('primer_putty');
      registerToolInBeltRef.current('desempenadeira');
      registerToolInBeltRef.current('primer_putty');
    } else {
      engineRef.current?.equipWorkstationItem(resolvedToolId);
    }
    if (resolvedToolId === 'aspirador') {
      setCurrentTool('aspirador');
      setPaulaoState('idle');
      engineRef.current?.setTool('aspirador');
      setCurrentStep('CLEANING');
      engineRef.current?.setApplicationStep('CLEANING');
      showToast(
        isBroomModeActive()
          ? '🧹 Vassoura equipada | [A] Alternar 1ª Pessoa · Segure [X] (ou clique) para varrer · [P] Guardar'
          : '🧹 Aspirador equipado | [A] Alternar 1ª Pessoa · Segure [X] (ou clique) para aspirar · [P] Guardar'
      );
    } else if (resolvedToolId === 'manual_tape') {
      setCurrentTool('manual_tape');
      setPaulaoState('idle');
      engineRef.current?.setTool('manual_tape');
      showToast('📏 Trena Manual | [E / □ / Clique] Prender Fita Crepe no zero e esticar fita 3D • [A] 1ªP • [P] Guardar');
    } else if (resolvedToolId === 'laser_meter') {
      setCurrentTool('laser_meter');
      setPaulaoState('idle');
      engineRef.current?.setTool('laser_meter');
      showToast('📐 Trena a Laser | 1º [E / □ / Clique] Ligar feixe • 2º [E / □ / Clique] Bip e gravar • [P] Guardar');
    } else if (resolvedToolId === 'orbital_sander') {
      setCurrentTool('orbital_sander');
      setPaulaoState('idle');
      engineRef.current?.setTool('orbital_sander');
      setCurrentStep((prev) => {
        if (prev !== 'CLEANING') {
          engineRef.current?.setApplicationStep('CLEANING');
        }
        return 'CLEANING';
      });
      showToast('🌀 Lixadeira Orbital | [A] 1ª Pessoa · Segure [X] (ou clique) para lixar · [P] Guardar');
    } else if (resolvedToolId === 'primer_putty') {
      setCurrentTool('desempenadeira');
      setPaulaoState('idle');
      showToast('🧱 Combo Desempenadeira + Massa equipado (2 mãos) | [A] 1ª Pessoa · [X] Preencher e nivelar cavidades · [P] Guardar');
    } else if (resolvedToolId === 'desempenadeira') {
      setCurrentTool('desempenadeira');
      setPaulaoState('idle');
      showToast('🧱 Desempenadeira | [A] 1ª Pessoa · [X] Preencha e nivele as cavidades das peças removidas com Massa Epóxi e Desempenadeira · [P] Guardar');
    } else if (resolvedToolId === 'espatula_acabamento') {
      setCurrentTool('none');
      setPaulaoState('idle');
      showToast('🛠️ Espátula de Acabamento | [A] 1ª Pessoa · [X] (ou clique) para acabamento fino · [P] Guardar');
    } else if (resolvedToolId === 'masking_tape') {
      setCurrentTool('masking_tape');
      setPaulaoState('idle');
      showToast('🩹 Fita Crepe | [A] 1ª Pessoa · [X] (ou clique) para isolar rodapés e bordas · [P] Guardar');
    } else if (resolvedToolId === 'spirit_level') {
      setCurrentTool('spirit_level');
      setPaulaoState('nivelando');
      showToast('📏 Régua de Nível | [A] 1ª Pessoa · [X] (ou clique) sobre o desnível para nivelar · [P] Guardar');
    } else if (resolvedToolId === 'rubber_mallet') {
      setCurrentTool('none');
      setPaulaoState('idle');
      showToast('🔨 Martelo de Borracha | [A] 1ª Pessoa · [X] (ou clique) para testar o som oco · [P] Guardar');
    } else if (resolvedToolId === 'degreaser_bottle') {
      setCurrentTool('none');
      setPaulaoState('idle');
      showToast('🧴 Desengraxante | [A] 1ª Pessoa · Segure [X] (ou clique) para borrifar · [P] Guardar');
    } else if (resolvedToolId === 'pressure_washer') {
      setCurrentTool('none');
      showToast('💦 Lavadora Vapo | [F] Pressão · [A] 1ª Pessoa · Segure [X] (ou clique) para lavar · [P] Guardar');
    } else if (resolvedToolId === 'balde_resina' || resolvedToolId === 'resin_bucket') {
      setPaulaoState('carregando_galao');
      showToast('🧴 Galão Comp. A — Resina Epóxi | [X] ou Clique no Recipiente 1 para dosar · [A] 1ªP · [P] Soltar');
    } else if (resolvedToolId === 'mixing_bucket') {
      setPaulaoState('carregando_recipiente');
      showToast('🧪 Recipiente 1 Graduado | [X] Transferir p/ Recipiente 2 · [A] 1ªP · [P] Soltar');
    } else if (resolvedToolId === 'bucket_2') {
      setPaulaoState('carregando_recipiente');
      showToast('🧪 Recipiente 2 (Double Potting) | [X] Despejar no Piso · [A] 1ªP · [P] Soltar');
    } else if (resolvedToolId === 'catalyst_bottle') {
      setPaulaoState('carregando_galao');
      showToast('🧴 Componente B — Galão Catalisador | [X] ou Clique no Recipiente 1 para dosar · [A] 1ªP · [P] Soltar');
    } else if (
      resolvedToolId === 'drill_mixer' ||
      resolvedToolId === 'furadeira' ||
      resolvedToolId === 'haste_misturador' ||
      resolvedToolId === 'misturador_espiral'
    ) {
      setPaulaoState('carregando_misturador' as PaulaoState);
      setCurrentStep('MIXING');
      engineRef.current?.setApplicationStep('MIXING');
      showToast('🌀 Misturador Mecânico equipado | Aproxime-se do balde e pressione [X] para misturar · [A] 1ªP · [P] Guardar');
    } else if (resolvedToolId === 'rodo_nivelador') {
      setCurrentTool('rodo_nivelador');
      setPaulaoState('idle');
      engineRef.current?.setTool('rodo_nivelador');
      setCurrentStep('APPLICATION');
      engineRef.current?.setApplicationStep('APPLICATION');
      showToast('📏 1º Passo — Rodo Nivelador | Segure Clique Esquerdo ou [X / R2] e deslize sobre a poça');
    } else if (resolvedToolId === 'rodo_dentado') {
      setCurrentTool('rodo_dentado');
      setPaulaoState('idle');
      engineRef.current?.setTool('rodo_dentado');
      setCurrentStep('APPLICATION');
      engineRef.current?.setApplicationStep('APPLICATION');
      showToast('🦷 1º Passo — Rodo Dentado 2mm | Segure Clique Esquerdo ou [X / R2] e espalhe a resina');
    } else if (resolvedToolId === 'rolo_quebra_bolhas') {
      setCurrentTool('rolo_quebra_bolhas');
      setPaulaoState('idle');
      engineRef.current?.setTool('rolo_quebra_bolhas');
      setCurrentStep('APPLICATION');
      engineRef.current?.setApplicationStep('APPLICATION');
      showToast('🪡 2º Passo — Rolo Fura-Bolhas | Segure Clique Esquerdo ou [X / R2] para desaerar a resina');
    } else if (resolvedToolId === 'rolo_primer') {
      setCurrentTool('rolo_primer' as ToolType);
      setPaulaoState('idle');
      engineRef.current?.setTool('rolo_primer' as ToolType);
      setCurrentStep('CLEANING');
      showToast('🖌️ Primer Epóxi (Selador de Ancoragem — 100% do Piso) | [X] Aplique o Primer Epóxi em 100% do piso lixado para selar a base e garantir aderência máxima · Descarte na Lixeira [E] após o uso');
    } else if (resolvedToolId === 'soprador_termico') {
      setCurrentTool('soprador_termico');
      setPaulaoState('idle');
      engineRef.current?.setTool('soprador_termico');
      setCurrentStep('APPLICATION');
      engineRef.current?.setApplicationStep('APPLICATION');
      showToast('🔥 3º Passo — Soprador Térmico | Segure Clique Esquerdo ou [X / R2] em movimento (não pare >3s)');
    } else if (resolvedToolId === 'escada') {
      showToast('🪜 Escada (Paredes) | [A] 1ª Pessoa · [X] Aplicar na Parede · [P] Soltar');
    } else {
      showToast(`🛠️ ${resolvedToolId} | [A] 1ª Pessoa · [X] Executar · [P] Soltar`);
    }
  }, [normalizeBeltToolId, isLightBeltEligibleTool, isBroomModeActive, isRetiredPuttyTool, showToast]);
  // #endregion

  const refreshToolboxInventorySnapshot = useCallback(() => {
    const snap = engineRef.current?.getToolboxInventorySnapshot();
    if (snap) {
      setToolboxInventorySnapshot(snap);
      setIsDrillStoredInToolbox(snap.isDrillStoredInToolbox);
    }
  }, []);

  const handleEquipFromToolboxInventory = useCallback(
    (toolId: string) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (isRetiredPuttyTool(toolId)) {
        return;
      }
      if (toolId === 'spiked_shoes' || toolId === 'sapato_prego') {
        if (
          (isQuickHotbarEtapa3Ref.current || equippedToolRef.current === 'rolo_primer') &&
          !isQuickHotbarEtapa5Ref.current &&
          !isSpikedShoesEquippedRef.current
        ) {
          showToast(
            'Sapato prego nao e usado no Primer — aplique da extremidade recuando ate a saida'
          );
          return;
        }
        if (!eng.isSpikedShoesEquipped()) {
          eng.setSpikedShoesEquipped(true);
          setIsSpikedShoesEquipped(true);
          setSpikedShoesAlertVisible(false);
          eng.playToolboxUiGrabSfx(false);
          setPaulaoState(eng.getPaulaoState());
          showToast(
            '🥾 Sapato Prego: CALÇADO! Pinos metálicos equipados nos pés (ferramenta das mãos mantida).'
          );
        }
        refreshToolboxInventorySnapshot();
        return;
      }
      if (toolId === 'knee_pads') {
        if (!eng.isKneePadsEquipped()) {
          eng.setKneePadsEquipped(true);
          setIsKneePadsEquipped(true);
          eng.playToolboxUiGrabSfx(false);
          setPaulaoState(eng.getPaulaoState());
          setPrepState(eng.getPreparationState());
          showToast(
            '🦵 Joelheira em Gel: EQUIPADA! Proteção nos joelhos ativada (+3.5x resistência em tarefas ajoelhado).'
          );
        }
        refreshToolboxInventorySnapshot();
        return;
      }
      if (toolId === 'oculos_protecao') {
        if (!eng.isSafetyGlassesEquipped()) {
          eng.setSafetyGlassesEquipped(true);
          setIsSafetyGlassesEquipped(true);
          eng.playToolboxUiGrabSfx(false);
          setPaulaoState(eng.getPaulaoState());
          showToast(
            '🥽 Óculos de Proteção: EQUIPADOS! Proteção ocular ativada contra poeira e respingos.'
          );
        }
        refreshToolboxInventorySnapshot();
        return;
      }
      handleEquipWorkstationTool(toolId);
      eng.playToolboxUiGrabSfx(false);
      refreshToolboxInventorySnapshot();
    },
    [handleEquipWorkstationTool, isRetiredPuttyTool, refreshToolboxInventorySnapshot, showToast]
  );

  const handleStoreFromToolboxInventory = useCallback(
    (toolId: string) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (!eng.storeToolboxItem(toolId)) return;
      if (toolId === 'spiked_shoes') {
        setIsSpikedShoesEquipped(false);
        setPaulaoState(eng.getPaulaoState());
        showToast('🥾 Sapato Prego guardado na Caixa de Ferramentas!');
      } else if (toolId === 'knee_pads') {
        setIsKneePadsEquipped(false);
        setPaulaoState(eng.getPaulaoState());
        setPrepState(eng.getPreparationState());
        showToast('🦵 Joelheira em Gel guardada na Caixa de Ferramentas!');
      } else if (toolId === 'oculos_protecao') {
        setIsSafetyGlassesEquipped(false);
        setPaulaoState(eng.getPaulaoState());
        showToast('🥽 Óculos de Proteção guardados na Caixa de Ferramentas!');
      } else if (toolId === 'rolo_primer') {
        const snap = eng.getToolboxInventorySnapshot();
        const remaining = snap.rightItemId ?? snap.leftItemId ?? 'none';
        setEquippedTool(remaining);
        setCurrentTool(remaining === 'none' ? 'none' : (remaining as ToolType));
        setPaulaoState(eng.getPaulaoState());
        showToast('🖌️ Primer Epóxi (Selador de Ancoragem — 100% do Piso) guardado na Caixa de Ferramentas!');
      } else {
        const snap = eng.getToolboxInventorySnapshot();
        const remaining = snap.rightItemId ?? snap.leftItemId ?? 'none';
        setEquippedTool(remaining);
        setCurrentTool(remaining === 'none' ? 'none' : (remaining as ToolType));
        setPaulaoState(eng.getPaulaoState());
      }
      refreshToolboxInventorySnapshot();
    },
    [refreshToolboxInventorySnapshot, showToast]
  );

  const handleUpdatePaulaoState = useCallback((newState: string) => {
    const resolved = engineRef.current?.updatePaulaoState(newState) ?? ('idle' as PaulaoState);
    setPaulaoState(resolved);
    if (resolved === 'cleaning') {
      setCurrentStep('CLEANING');
      engineRef.current?.setApplicationStep('CLEANING');
    } else if (resolved === 'mixing') {
      setCurrentStep('MIXING');
      engineRef.current?.setApplicationStep('MIXING');
    } else if (
      resolved === 'applying_squeegee' ||
      resolved === 'applying_roller' ||
      resolved === 'applying_trowel_standing' ||
      resolved === 'applying_trowel_kneeling'
    ) {
      setCurrentStep('APPLICATION');
      engineRef.current?.setApplicationStep('APPLICATION');
    }
  }, []);

  const handleDropToolbox = useCallback(() => {
    engineRef.current?.dropToolbox();
    setIsToolboxDropped(true);
    setPaulaoState('idle');
  }, []);

  const handleCollectToolbox = useCallback(() => {
    const ok = engineRef.current?.collectDroppedToolbox();
    if (ok) {
      setIsToolboxDropped(false);
      setPaulaoState('carrying_toolbox');
    }
  }, []);

  const handleReturnToMainMenu = useCallback(() => {
    engineRef.current?.setKeyboardDirection(0, 0);
    engineRef.current?.stopMeasurement();
    engineRef.current?.setPhoneConsultationActive(false);
    engineRef.current?.setCampaignConfig(computeCampaignEngineModifiers(false, []));
    engineRef.current?.resetMatch();
    setCampaignDeliveryEval(null);
    setIsSimActive(false);
    setIsSimPlaying(false);
    setSimStepIdx(0);
    globalStartButtonGate.notifyToggle();
    setIsDropMenuOpen(false);
    setIsPhoneOpen(false);
    // #region Free Sim Config Reset on Menu
    setIsFreeSimConfigOpen(false);
    // #endregion
    // #region Before/After Photo Reset on Menu
    setIsBeforeAfterPhotoOpen(false);
    setBeforePhotoDataUrl(null);
    setAfterPhotoDataUrl(null);
    // #endregion
    setGameplayViewMode('dialogue');
    setCurrentStep('CLEANING');
    setCleanedPercentage(0);
    setIsFloorClean(false);
    setIsVacuumingActive(false);
    setIsToolboxInspectOpen(false);
    setIsToolboxDropped(false);
    setIsDrillStoredInToolbox(false);
    setSpikedShoesAlertVisible(false);
    // #region Dynamic Belt Reset on Return to Main Menu
    setEquippedTool('none');
    equippedToolRef.current = 'none';
    setCurrentTool('none');
    clearBeltSlotsRef.current();
    prevDualHandSyncKeyRef.current = '';
    // #endregion
    setPaulaoState('idle');
    setIsSpikedShoesEquipped(false);
    setIsKneePadsEquipped(false);
    setIsPainterSuitEquipped(false);
    setIsLaserOn(false);
    setIsSweeping(false);
    setMeasurementMode('none');
    setCompletionModalDismissed(false);
    setTechnicalReport(null);
    setToastMessage(null);
    setTopNotificationText(null);
    if (engineRef.current) {
      setPrepState(engineRef.current.getPreparationState());
    }
    // #region Android Back Exit Confirm Reset on Menu
    setIsBackExitConfirmOpen(false);
    // #endregion
    toolSfx.stopAll();
    setBluetoothState((prev) => ({ ...prev, isPlaying: false }));
    setAppMode('menu');
  }, []);

  // Hidrata imagens salvas no IndexedDB para o Showroom ("Meu Ambiente" + Upload 3D)
  useEffect(() => {
    let mounted = true;
    hydrateShowroomImagesFromIdb(showroomState).then((hydrated) => {
      if (!mounted) return;
      if (
        hydrated.floorUpload.dataUrl !== showroomState.floorUpload.dataUrl ||
        hydrated.wallUpload.dataUrl !== showroomState.wallUpload.dataUrl
      ) {
        setShowroomState(hydrated);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sincroniza o estado do Showroom com o motor 3D sempre que showroomState mudar
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setPortfolioRoomPreset(showroomState.roomPreset);
    engine.setPortfolioLightingPreset(showroomState.lightingPreset);
    engine.setPortfolioResinGloss(showroomState.glossLevel);
    engine.setPortfolioCustomTexture('floor', showroomState.floorUpload);
    engine.setPortfolioCustomTexture('wall', showroomState.wallUpload);
  }, [showroomState]);

  // Tecla ESC ou botão O / B do controle no Portfólio:
  // - Se o HUD estiver oculto (Modo Apresentação), restaura o HUD
  // - Caso contrário, volta ao Menu Principal
  useEffect(() => {
    if (appMode !== 'portfolio') return;
    const onPortfolioKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isPortfolioHudHidden) {
          setIsPortfolioHudHidden(false);
        } else {
          handleReturnToMainMenu();
        }
      }
    };
    window.addEventListener('keydown', onPortfolioKeyDown);

    let rafId = 0;
    let prevCirclePressed = true; // evita disparo imediato caso botão já venha pressionado
    const pollPortfolioGamepad = () => {
      const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
      let circlePressed = false;
      for (let i = 0; i < pads.length; i++) {
        const gp = pads[i];
        if (gp && gp.connected && gp.buttons[1]?.pressed) {
          circlePressed = true;
          break;
        }
      }
      if (circlePressed && !prevCirclePressed) {
        if (isPortfolioHudHidden) {
          setIsPortfolioHudHidden(false);
        } else {
          handleReturnToMainMenu();
        }
      }
      prevCirclePressed = circlePressed;
      rafId = window.requestAnimationFrame(pollPortfolioGamepad);
    };
    rafId = window.requestAnimationFrame(pollPortfolioGamepad);

    return () => {
      window.removeEventListener('keydown', onPortfolioKeyDown);
      window.cancelAnimationFrame(rafId);
    };
  }, [appMode, isPortfolioHudHidden, handleReturnToMainMenu]);

  // #region Hybrid Hotbar State & Logic
  const isCarryingHeavyLoad = useMemo(() => {
    return (
      isHeavyTool(equippedTool) ||
      isHeavyTool(currentTool) ||
      paulaoState === 'transporting_material' ||
      paulaoState === 'carrying_ladder' ||
      paulaoState === 'carrying_toolbox' ||
      paulaoState === 'carregando_recipiente' ||
      paulaoState === 'carregando_misturador' ||
      paulaoState === 'carregando_galao' ||
      Boolean(prepState.isCarryingDeliveryGallon) ||
      Boolean(toolboxInventorySnapshot.isBimanual)
    );
  }, [
    isHeavyTool,
    equippedTool,
    currentTool,
    paulaoState,
    prepState.isCarryingDeliveryGallon,
    toolboxInventorySnapshot.isBimanual,
  ]);

  // #region Hybrid Hotbar Belt Level Sync
  const [beltUpgradeLevel, setBeltUpgradeLevel] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const val = localStorage.getItem('epoxipro_campaign_belt_level');
      return val ? Math.min(2, Math.max(0, parseInt(val, 10) || 0)) : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const handleBeltUpgrade = (e: Event) => {
      const custom = e as CustomEvent<{ level?: number }>;
      if (typeof custom.detail?.level === 'number') {
        setBeltUpgradeLevel(custom.detail.level);
      } else {
        const val = localStorage.getItem('epoxipro_campaign_belt_level');
        setBeltUpgradeLevel(val ? Math.min(2, Math.max(0, parseInt(val, 10) || 0)) : 0);
      }
    };
    const handleCampaignSync = () => {
      setCampaignCareer(loadCampaignCareerState());
    };
    window.addEventListener('epoxipro:belt-upgrade', handleBeltUpgrade);
    window.addEventListener('epoxipro:campaign-updated', handleCampaignSync);
    return () => {
      window.removeEventListener('epoxipro:belt-upgrade', handleBeltUpgrade);
      window.removeEventListener('epoxipro:campaign-updated', handleCampaignSync);
    };
  }, []);
  // #endregion

  // #region F9 Dev Calibration Panel Open State Tracking & On-Demand Lazy Trigger
  const [isDevCalibrationMounted, setIsDevCalibrationMounted] = useState<boolean>(false);
  const [isDevCalibrationOpen, setIsDevCalibrationOpen] = useState<boolean>(
    () => getUniversalCalibratorState().panelOpen
  );
  useEffect(() => {
    return subscribeDevCalibration(() => {
      const st = getUniversalCalibratorState();
      setIsDevCalibrationOpen(st.panelOpen);
    });
  }, []);
  useEffect(() => {
    if (isDevCalibrationMounted) return;
    const onFirstF9KeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault();
        e.stopPropagation();
        setIsDevCalibrationMounted(true);
      }
    };
    window.addEventListener('keydown', onFirstF9KeyDown, true);
    return () => window.removeEventListener('keydown', onFirstF9KeyDown, true);
  }, [isDevCalibrationMounted]);
  // #endregion

  // 5 Slots do Cinto de Ferramentas / Hotbar Híbrida Contextual
  const [beltSlots, setBeltSlots] = useState<(string | null)[]>([null, null, null, null, null]);
  const [collectedBeltTools, setCollectedBeltTools] = useState<string[]>([]);

  // Na Campanha: Iniciar com 2 slots ativos (Nível 0 — "Bolso de Obra");
  // Nível 1 (Cinto Raiz): 4 slots; Nível 2 (Cinto Tático): 5 slots. No Simulador Livre: 5 slots
  const unlockedSlotsCount = useMemo(() => {
    if (appMode === 'campaign') {
      if (beltUpgradeLevel >= 2) return 5;
      if (beltUpgradeLevel >= 1) return 4;
      return 2;
    }
    return 5;
  }, [appMode, beltUpgradeLevel]);

  // Refs de sincronização para atalhos de teclado e callbacks estáveis (Zero-GC / sem recriação de listeners)
  const beltSlotsRef = useRef(beltSlots);
  beltSlotsRef.current = beltSlots;

  const collectedBeltToolsRef = useRef<string[]>(collectedBeltTools);
  collectedBeltToolsRef.current = collectedBeltTools;

  const contextualHotbarSlotsRef = useRef<HotbarContextualSlotDef[]>([]);
  const isQuickHotbarEtapa3Ref = useRef<boolean>(false);
  const isQuickHotbarEtapa5Ref = useRef<boolean>(false);
  const realismModeRef = useRef<RealismMode>(realismMode);
  realismModeRef.current = realismMode;
  const isSpikedShoesEquippedRef = useRef<boolean>(isSpikedShoesEquipped);
  isSpikedShoesEquippedRef.current = isSpikedShoesEquipped;
  const toolboxInventorySnapshotRef = useRef(toolboxInventorySnapshot);
  toolboxInventorySnapshotRef.current = toolboxInventorySnapshot;

  const unlockedSlotsCountRef = useRef(unlockedSlotsCount);
  unlockedSlotsCountRef.current = unlockedSlotsCount;

  const isCarryingHeavyLoadRef = useRef(isCarryingHeavyLoad);
  isCarryingHeavyLoadRef.current = isCarryingHeavyLoad;

  const registerToolInBelt = useCallback(
    (rawTool: string | null | undefined) => {
      const toolId = normalizeBeltToolId(rawTool);
      if (!isLightBeltEligibleTool(toolId)) return;

      setCollectedBeltTools((prev) => {
        if (prev.includes(toolId)) return prev;
        const next = [...prev, toolId];
        collectedBeltToolsRef.current = next;
        return next;
      });

      setBeltSlots((prev) => {
        if (prev.includes(toolId)) return prev;
        const limit = unlockedSlotsCountRef.current;
        const emptyIndex = prev.findIndex((slot, idx) => idx < limit && slot === null);
        if (emptyIndex === -1) return prev;
        const next = [...prev];
        next[emptyIndex] = toolId;
        beltSlotsRef.current = next;
        return next;
      });
    },
    [normalizeBeltToolId, isLightBeltEligibleTool]
  );

  registerToolInBeltRef.current = registerToolInBelt;

  const clearBeltSlots = useCallback(() => {
    const empty: (string | null)[] = [null, null, null, null, null];
    beltSlotsRef.current = empty;
    setBeltSlots(empty);
    collectedBeltToolsRef.current = [];
    setCollectedBeltTools([]);
  }, []);

  clearBeltSlotsRef.current = clearBeltSlots;

  // Regra Hotbar Híbrida: toda ferramenta leve equipada entra no cinto
  useEffect(() => {
    if (equippedTool && equippedTool !== 'none') {
      registerToolInBelt(equippedTool);
    }
    if (currentTool && currentTool !== 'none') {
      registerToolInBelt(currentTool);
    }
  }, [equippedTool, currentTool, unlockedSlotsCount, registerToolInBelt]);

  // Reset do cinto ao trocar de modo de jogo ou iniciar novo contrato
  useEffect(() => {
    clearBeltSlots();
  }, [appMode, campaignCareer.activeContractId, clearBeltSlots]);

  const handleSelectBeltSlot = useCallback(
    (slotIndex: number) => {
      if (slotIndex < 0 || slotIndex >= 5) return;
      const unlocked = unlockedSlotsCountRef.current;
      if (slotIndex >= unlocked) {
        showToast(
          unlocked <= 2
            ? '🔒 Slot bloqueado! Nível 0 ("Bolso de Obra") possui 2 slots.'
            : '🔒 Slot bloqueado! Evolua seu cinto na Campanha para liberar todos os 5 slots.'
        );
        return;
      }
      if (isCarryingHeavyLoadRef.current) {
        showToast('⚠️ Solte a carga pesada antes de trocar de ferramenta!');
        return;
      }

      const slotDef = contextualHotbarSlotsRef.current[slotIndex];
      const eng = engineRef.current;
      const activeEquipped = normalizeBeltToolId(equippedToolRef.current);
      const activeCurrent = normalizeBeltToolId(currentToolRef.current);

      // Ações contextuais do Slot 5 (Etapa 3: Guardar / Descartar; Etapas 4–5: Limpar no Solvente)
      if (slotDef?.kind === 'action') {
        if (slotDef.actionId === 'store_or_discard') {
          const snap = eng?.getToolboxInventorySnapshot();
          const heldIds = Array.from(
            new Set(
              [snap?.rightItemId, snap?.leftItemId, activeEquipped !== 'none' ? activeEquipped : null]
                .filter((id): id is string => Boolean(id && id !== 'none'))
                .map((id) => normalizeBeltToolId(id))
            )
          );
          if (heldIds.length === 0) {
            showToast(
              '🎒 Mãos vazias — selecione uma ferramenta para guardar ou descartar na lixeira [E].'
            );
            return;
          }
          const isDisposable = heldIds.some(
            (id) => id === 'rolo_primer' || id === 'masking_tape' || id === 'primer_putty'
          );
          if (eng) {
            eng.setFloorToolActionHold(false);
            eng.setFirstPersonVacuumHold(false);
            eng.setThirdPersonVacuumingActive(false);
            let needsFallbackClear = false;
            for (const heldId of heldIds) {
              if (!eng.storeToolboxItem(heldId)) {
                needsFallbackClear = true;
              }
            }
            if (needsFallbackClear) {
              eng.storeHeldItemOnLowerShelf();
              eng.setTool('none');
            }
            equippedToolRef.current = 'none';
            setEquippedTool('none');
            setCurrentTool('none');
            setPaulaoState(eng.getPaulaoState());
            setPrepState(eng.getPreparationState());
            refreshToolboxInventorySnapshot();
          } else {
            handleEquipWorkstationTool('none');
          }
          showToast(
            isDisposable
              ? '🗑️ Consumível guardado/pronto para descarte! Aproxime-se da Lixeira [E] para descartar rolos e fitas.'
              : '🎒 Ferramenta guardada com segurança no cinto/maleta!'
          );
          return;
        }

        if (slotDef.actionId === 'clean_solvent') {
          const resinTools = [
            'rodo_dentado',
            'rodo_nivelador',
            'rolo_quebra_bolhas',
            'soprador_termico',
            'desempenadeira',
            'espatula_acabamento',
            'rolo_primer',
          ];
          const heldTool = activeEquipped !== 'none' ? activeEquipped : activeCurrent;
          if (!heldTool || heldTool === 'none') {
            showToast(
              '🧼 Segure um Rodo, Rolo Fura-Bolhas ou Soprador para higienizar no Solvente antes que o epóxi cure!'
            );
            return;
          }
          eng?.rinsePaulao();
          const toolLabel = getHotbarToolName(heldTool);
          showToast(
            resinTools.includes(heldTool)
              ? `🧼 ${toolLabel} higienizado no Solvente! Ferramenta limpa antes da polimerização do epóxi.`
              : `🧼 ${toolLabel} higienizado no Solvente e pronto para uso.`
          );
          return;
        }
      }

      const resolvedSlotToolId = slotDef ? normalizeBeltToolId(slotDef.toolId) : null;
      const matchIds = slotDef?.matchToolIds ?? (resolvedSlotToolId ? [resolvedSlotToolId] : []);
      const isAlreadyEquipped =
        matchIds.includes(activeEquipped) ||
        matchIds.includes(activeCurrent) ||
        (slotDef?.slotKey === 'primer_putty' &&
          (toolboxInventorySnapshotRef.current.leftItemId === 'primer_putty' ||
            activeEquipped === 'desempenadeira'));
      const isRetiredPuttySlot =
        slotDef?.kind !== 'action' &&
        Boolean(
          (resolvedSlotToolId && isRetiredPuttyTool(resolvedSlotToolId)) ||
            matchIds.some((id) => isRetiredPuttyTool(id))
        );
      if (isRetiredPuttySlot && !isAlreadyEquipped) {
        return;
      }

      if (isAlreadyEquipped) {
        if (eng) {
          eng.setFloorToolActionHold(false);
          eng.setFirstPersonVacuumHold(false);
          eng.setThirdPersonVacuumingActive(false);
          const snap = eng.getToolboxInventorySnapshot();
          const heldToStore = Array.from(
            new Set(
              [snap.rightItemId, snap.leftItemId, activeEquipped !== 'none' ? activeEquipped : null]
                .filter((id): id is string => Boolean(id && id !== 'none'))
            )
          );
          let anyStored = false;
          for (const heldId of heldToStore) {
            if (eng.storeToolboxItem(heldId)) {
              anyStored = true;
            }
          }
          if (anyStored) {
            const nextSnap = eng.getToolboxInventorySnapshot();
            const remainingRaw = nextSnap.rightItemId ?? nextSnap.leftItemId ?? 'none';
            const remaining = remainingRaw === 'none' ? 'none' : normalizeBeltToolId(remainingRaw);
            equippedToolRef.current = remaining;
            setEquippedTool(remaining);
            setCurrentTool(remaining === 'none' ? 'none' : (remaining as ToolType));
            setPaulaoState(eng.getPaulaoState());
            refreshToolboxInventorySnapshot();
            return;
          }
        }
        handleEquipWorkstationTool('none');
        refreshToolboxInventorySnapshot();
        return;
      }

      const collectedMatch = matchIds.find((id) => collectedBeltToolsRef.current.includes(id)) ?? null;
      const isInBelt = Boolean(collectedMatch);

      // Preserva estado ON_TARP para ferramentas ainda na lona/piso (exceto Combos 1-clique que equipam direto)
      if (!isInBelt && !slotDef?.isOneClickCombo) {
        if (slotDef?.kind === 'heavy_floor') {
          showToast(
            `🚧 ${slotDef.label} está no piso/lona — aproxime-se e pressione [E] para operar.`
          );
          return;
        }
        showToast(
          slotDef
            ? `🎒 ${slotDef.label} está na lona ou maleta. Pegue na obra [E] para colocar no cinto.`
            : '🎒 Slot vazio. Pegue uma ferramenta na lona ou maleta para colocar no cinto.'
        );
        return;
      }

      const toolId = slotDef?.isOneClickCombo
        ? resolvedSlotToolId
        : collectedMatch || resolvedSlotToolId;
      if (!toolId) return;

      if (eng) {
        const snap = eng.getToolboxInventorySnapshot();
        const heldIds = Array.from(
          new Set(
            [snap.rightItemId, snap.leftItemId, activeEquipped !== 'none' ? activeEquipped : null]
              .filter((id): id is string => Boolean(id && id !== 'none'))
              .map((id) => normalizeBeltToolId(id))
          )
        );
        let needsFallbackClear = false;
        for (const heldId of heldIds) {
          if (heldId === toolId) continue;
          const stowed = eng.storeToolboxItem(heldId);
          if (!stowed) {
            needsFallbackClear = true;
          }
        }
        if (needsFallbackClear) {
          eng.setTool('none');
        }
      }

      handleEquipWorkstationTool(toolId);
      refreshToolboxInventorySnapshot();
    },
    [
      normalizeBeltToolId,
      handleEquipWorkstationTool,
      isRetiredPuttyTool,
      refreshToolboxInventorySnapshot,
      showToast,
    ]
  );

  // Atalhos 1–5 em fase de captura para interceptar antes do engine.ts quando o slot está preenchido, é combo/ação contextual ou bloqueado
  useEffect(() => {
    if (appMode === 'menu' || appMode === 'portfolio') return;

    const matchesBeltSlotKey = (e: KeyboardEvent, actionId: string, digitNum: string): boolean => {
      if (e.code === `Digit${digitNum}` || e.key === digitNum) return true;
      const binding = keyBindingsRef.current[actionId];
      if (!binding) return false;
      if (binding.key && e.code === binding.key) return true;
      if (binding.secondaryKey && e.code === binding.secondaryKey) return true;
      const k = e.key.toLowerCase();
      if (binding.label && k === binding.label.toLowerCase()) return true;
      if (binding.secondaryLabel && k === binding.secondaryLabel.toLowerCase()) return true;
      return false;
    };

    const handleBeltHotbarKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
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

      let slotIdx = -1;
      if (matchesBeltSlotKey(e, 'slot_1', '1')) slotIdx = 0;
      else if (matchesBeltSlotKey(e, 'slot_2', '2')) slotIdx = 1;
      else if (matchesBeltSlotKey(e, 'slot_3', '3')) slotIdx = 2;
      else if (matchesBeltSlotKey(e, 'slot_4', '4')) slotIdx = 3;
      else if (matchesBeltSlotKey(e, 'slot_5', '5')) slotIdx = 4;

      if (slotIdx === -1) return;

      const isHotbarSuppressed =
        appModeRef.current === 'menu' ||
        appModeRef.current === 'portfolio' ||
        isDropMenuOpen ||
        isPhoneOpen ||
        isToolboxInspectOpen ||
        isControlsSettingsOpen ||
        isFreeSimConfigOpen ||
        isBeforeAfterPhotoOpen ||
        isBackExitConfirmOpen ||
        (appModeRef.current === 'campaign' && campaignPhaseRef.current !== 'in_job') ||
        Boolean(engineRef.current?.getWorkstationDiagnostics()?.activeEpoxyMiniGame !== 'none');

      if (isHotbarSuppressed) return;

      const isLockedSlot = slotIdx >= unlockedSlotsCountRef.current;
      const contextualSlot = contextualHotbarSlotsRef.current[slotIdx];
      const hasCollectedForSlot = Boolean(
        contextualSlot?.matchToolIds.some((id) => collectedBeltToolsRef.current.includes(id))
      );
      const canInvokeContextual = Boolean(
        contextualSlot && (contextualSlot.isOneClickCombo || contextualSlot.kind === 'action')
      );

      if (!isLockedSlot && !hasCollectedForSlot && !canInvokeContextual) {
        return;
      }

      e.preventDefault();
      e.stopImmediatePropagation();

      if (!isLockedSlot && (hasCollectedForSlot || canInvokeContextual) && !isCarryingHeavyLoadRef.current) {
        engineRef.current?.getUnifiedInputManager()?.triggerTouchHotbar(slotIdx);
      }
      handleSelectBeltSlot(slotIdx);
    };

    window.addEventListener('keydown', handleBeltHotbarKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleBeltHotbarKeyDown, true);
    };
  }, [
    appMode,
    isDropMenuOpen,
    isPhoneOpen,
    isToolboxInspectOpen,
    isControlsSettingsOpen,
    isFreeSimConfigOpen,
    isBeforeAfterPhotoOpen,
    isBackExitConfirmOpen,
    handleSelectBeltSlot,
  ]);

  const handleToggleHotbarSpikedShoes = useCallback(() => {
    if (
      (isQuickHotbarEtapa3Ref.current || equippedToolRef.current === 'rolo_primer') &&
      !isQuickHotbarEtapa5Ref.current &&
      !isSpikedShoesEquippedRef.current
    ) {
      showToast(
        'Sapato prego nao e usado no Primer — aplique da extremidade recuando ate a saida'
      );
      return;
    }
    handleEquipWorkstationTool('spiked_shoes');
  }, [handleEquipWorkstationTool, showToast]);
  // #endregion

  // #region Synchronized Key Remapping & Directional Movement
  // Controle por teclado com suporte a remapeamento dinâmico e sincronização Zero-GC:
  // - Movimentação configurável (Padrão WASD / Setas direcionais)
  // - Alternar modo 1ª Pessoa contínuo ao carregar ferramenta ou via atalho de câmera
  // - Execução de ação da ferramenta (Padrão X / Espaço)
  // - Sincronização direta com UnifiedInputManager do SceneEngine
  useEffect(() => {
    if (appMode === 'menu' || appMode === 'portfolio') return;

    const pressedKeys = new Set<string>();

    const isCarryingAnyItem =
      (equippedTool && equippedTool !== 'none') || (currentTool && currentTool !== 'none');
    const isStage3FloorTool =
      equippedTool === 'rodo_dentado' ||
      equippedTool === 'rodo_nivelador' ||
      equippedTool === 'rolo_quebra_bolhas' ||
      equippedTool === 'rolo_primer' ||
      equippedTool === 'soprador_termico';
    const isHoldFloorActionTool =
      isStage3FloorTool ||
      equippedTool === 'orbital_sander' ||
      equippedTool === 'pressure_washer' ||
      equippedTool === 'degreaser_bottle' ||
      equippedTool === 'rubber_mallet';

    const isActionActive = (actionId: string): boolean => {
      const binding = keyBindingsRef.current[actionId];
      if (!binding) return false;
      const keyLower = binding.key ? binding.key.toLowerCase() : '';
      const secKeyLower = binding.secondaryKey ? binding.secondaryKey.toLowerCase() : '';
      const lblLower = binding.label ? binding.label.toLowerCase() : '';
      const secLblLower = binding.secondaryLabel ? binding.secondaryLabel.toLowerCase() : '';
      return (
        (keyLower ? pressedKeys.has(keyLower) : false) ||
        (secKeyLower ? pressedKeys.has(secKeyLower) : false) ||
        (lblLower ? pressedKeys.has(lblLower) : false) ||
        (secLblLower ? pressedKeys.has(secLblLower) : false)
      );
    };

    const isActionMatch = (e: KeyboardEvent, actionId: string): boolean => {
      const binding = keyBindingsRef.current[actionId];
      if (!binding) return false;
      if (binding.key && e.code === binding.key) return true;
      if (binding.secondaryKey && e.code === binding.secondaryKey) return true;
      const k = e.key.toLowerCase();
      if (binding.label && k === binding.label.toLowerCase()) return true;
      if (binding.secondaryLabel && k === binding.secondaryLabel.toLowerCase()) return true;
      return false;
    };

    const syncDirectionalMovement = () => {
      let dirX = 0;
      let dirZ = 0;
      const isStrafeModifierHeld =
        pressedKeys.has('r') ||
        pressedKeys.has('alt') ||
        pressedKeys.has('altleft') ||
        pressedKeys.has('keyr') ||
        isActionActive('strafe_lock');

      const isLeft =
        pressedKeys.has('arrowleft') ||
        pressedKeys.has('keya') ||
        isActionActive('move_left') ||
        (pressedKeys.has('a') && (!isCarryingAnyItem || isStrafeModifierHeld));

      const isRight =
        pressedKeys.has('arrowright') ||
        pressedKeys.has('keyd') ||
        pressedKeys.has('d') ||
        isActionActive('move_right');

      const isForward =
        pressedKeys.has('arrowup') ||
        pressedKeys.has('keyw') ||
        pressedKeys.has('w') ||
        isActionActive('move_forward');

      const isBackward =
        pressedKeys.has('arrowdown') ||
        pressedKeys.has('keys') ||
        pressedKeys.has('s') ||
        isActionActive('move_backward');

      if (isLeft) dirX -= 1;
      if (isRight) dirX += 1;
      if (isForward) dirZ -= 1;
      if (isBackward) dirZ += 1;

      const isRunning =
        (pressedKeys.has('shift') ||
          pressedKeys.has('shiftleft') ||
          pressedKeys.has('shiftright') ||
          isActionActive('sprint') ||
          isTouchSprintActiveRef.current) &&
        !isStrafeModifierHeld;

      engineRef.current?.setKeyboardDirection(dirX, dirZ, isRunning);

      // Sincroniza estado de movimentação com o UnifiedInputManager Zero-GC
      const uim = engineRef.current?.getUnifiedInputManager();
      if (uim) {
        uim.setTouchMove(dirX, dirZ, isRunning);
      }
    };

    const isEditableElement = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return;
      // #region Android Back Exit Confirm Keyboard Guard
      if (isBackExitConfirmOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setIsBackExitConfirmOpen(false);
        }
        return;
      }
      // #endregion
      // #region Free Sim Configurator & Before/After Photo Keyboard Guard
      if (
        isToolboxInspectOpen ||
        isControlsSettingsOpen ||
        isFreeSimConfigOpen ||
        isBeforeAfterPhotoOpen
      ) {
        return;
      }
      // #endregion

      if (e.key === 'Escape') {
        if (e.defaultPrevented || engineRef.current?.cancelActiveManualTape()) {
          e.preventDefault();
          return;
        }
        if (engineRef.current?.consumeRecentPointerLockExit()) {
          e.preventDefault();
          return;
        }
        if (appModeRef.current === 'campaign' && campaignPhaseRef.current !== 'in_job') {
          return;
        }
        e.preventDefault();
        if (isPhoneOpen) {
          setIsPhoneOpen(false);
          return;
        }
        if (isDropMenuOpen) {
          globalStartButtonGate.notifyToggle();
          setIsDropMenuOpen(false);
          return;
        }
        pressedKeys.clear();
        engineRef.current?.setActionLocked(false);
        engineRef.current?.setFloorToolActionHold(false);
        engineRef.current?.setFirstPersonVacuumHold(false);
        engineRef.current?.setLaserMeasureHoldActive(false);
        engineRef.current?.setKeyboardDirection(0, 0, false);
        engineRef.current?.setThirdPersonVacuumingActive(false);
        const isInAnyFp =
          gameplayViewMode === 'first_person_application' ||
          Boolean(engineRef.current?.isPersistentFirstPersonActive());
        if (isInAnyFp) {
          engineRef.current?.setPersistentFirstPersonMode(false);
          if (gameplayViewMode === 'first_person_application') {
            handleSetGameplayViewMode('dialogue');
          }
          setIsFirstPersonHudActive(false);
          showToast('🔙 Retornando para visão em 3ª pessoa (2.5D).');
          return;
        }
        handleReturnToMainMenu();
        return;
      }

      if (isDropMenuOpen || (appModeRef.current === 'campaign' && campaignPhaseRef.current !== 'in_job')) {
        return;
      }

      const keyLower = e.key.toLowerCase();
      const codeLower = e.code.toLowerCase();

      // Celular do Paulão (C / Tab / Ação remapeada)
      if (
        (isActionMatch(e, 'phone') || keyLower === 'c') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        setIsPhoneOpen((prev) => !prev);
        engineRef.current?.getUnifiedInputManager()?.triggerTouchTogglePhone();
        return;
      }

      // Alternar Visão Panorâmica / Câmera (V / Ação remapeada)
      if (
        (isActionMatch(e, 'camera_view') || keyLower === 'v') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        engineRef.current?.panoramicView();
        engineRef.current?.getUnifiedInputManager()?.triggerTouchToggleCameraView();
        return;
      }

      // Nível de força/pressão da Lavadora Vapo (F / Ação remapeada)
      if (
        (isActionMatch(e, 'vapo_pressure') || keyLower === 'f') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        equippedTool === 'pressure_washer'
      ) {
        e.preventDefault();
        const nextMode = engineRef.current?.cycleVapoPressureMode();
        engineRef.current?.getUnifiedInputManager()?.triggerTouchPressureCycle();
        if (nextMode) {
          const labelMap: Record<VapoPressureMode, string> = {
            low: '💧 Pressão da Vapo: Baixa',
            medium: '💦 Pressão da Vapo: Média',
            high: '⚡ Pressão da Vapo: Alta',
          };
          showToast(labelMap[nextMode]);
        }
        return;
      }

      // Tecla 'A' (ou atalho alternar 1P): com ferramenta nas mãos sem strafe
      const isStrafeActiveNow =
        pressedKeys.has('r') ||
        pressedKeys.has('alt') ||
        pressedKeys.has('altleft') ||
        pressedKeys.has('keyr') ||
        isActionActive('strafe_lock');

      if (
        (isActionMatch(e, 'toggle_fp') || (keyLower === 'a' && isCarryingAnyItem && !isStrafeActiveNow)) &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        const wsDiag = engineRef.current?.getWorkstationDiagnostics();
        const isInMiniGameOrMixing =
          wsDiag?.activeEpoxyMiniGame && wsDiag.activeEpoxyMiniGame !== 'none';
        if (isInMiniGameOrMixing) {
          pressedKeys.clear();
          engineRef.current?.setKeyboardDirection(0, 0, false);
          return;
        }
        if (isCarryingAnyItem) {
          e.preventDefault();
          pressedKeys.delete('a');
          pressedKeys.delete('keya');
          syncDirectionalMovement();
          if (!e.repeat) {
            if (equippedTool === 'aspirador' || currentTool === 'aspirador') {
              if (gameplayViewMode === 'first_person_application') {
                engineRef.current?.setPersistentFirstPersonMode(false);
                handleSetGameplayViewMode('dialogue');
              } else {
                handleSetGameplayViewMode('first_person_application');
                engineRef.current?.setPersistentFirstPersonMode(true);
              }
            } else {
              engineRef.current?.toggleToolFirstPersonMode();
            }
          }
          return;
        }
      }

      // Tecla 'X' ou Ação Usar Ferramenta
      if (
        (isActionMatch(e, 'action_use') || keyLower === 'x') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        if (isToolboxInspectOpen) {
          return;
        }
        const wsDiag = engineRef.current?.getWorkstationDiagnostics();
        const isInMiniGameOrMixing =
          wsDiag?.activeEpoxyMiniGame && wsDiag.activeEpoxyMiniGame !== 'none';
        if (isInMiniGameOrMixing) {
          return;
        }
        engineRef.current?.getUnifiedInputManager()?.setTouchUse(true, 1);
        if (!isCarryingAnyItem) {
          if (!e.repeat) {
            engineRef.current?.tryInteractSpiritLevelOnTapA();
          }
          return;
        }
        if (equippedTool === 'aspirador' || currentTool === 'aspirador') {
          e.preventDefault();
          engineRef.current?.setFirstPersonVacuumHold(true);
          return;
        }
        if (equippedTool === 'laser_meter' || equippedTool === 'manual_tape') {
          e.preventDefault();
          if (!e.repeat) {
            engineRef.current?.setLaserMeasureHoldActive(true);
          }
          return;
        }
        if (
          equippedTool === 'spirit_level' ||
          equippedTool === 'desempenadeira' ||
          equippedTool === 'desempenadeira_manual' ||
          equippedTool === 'masking_tape' ||
          equippedTool === 'primer_gallon'
        ) {
          e.preventDefault();
          if (!e.repeat) {
            engineRef.current?.tryInteractSpiritLevelOnTapA();
          }
          return;
        }
        if (isHoldFloorActionTool) {
          e.preventDefault();
          engineRef.current?.setFloorToolActionHold(true);
          return;
        }
        if (equippedTool === 'escada' && !e.repeat) {
          e.preventDefault();
          setIsWallPorcelainEnabled(true);
          engineRef.current?.setWallPorcelainMode(true, currentFinish);
          showToast('🪜 Aplicação na parede ativada com a escada!');
          return;
        }
      }

      // Guardar / Colocar na Bancada (Q / Ação remapeada)
      if (
        (isActionMatch(e, 'stow_tool') || keyLower === 'q') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        engineRef.current?.getUnifiedInputManager()?.triggerTouchStowTap();
      }

      // Interagir / Pegar (E / Ação remapeada)
      if (
        (isActionMatch(e, 'interact') || keyLower === 'e') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        engineRef.current?.getUnifiedInputManager()?.triggerTouchInteract();
        return;
      }

      // Guia Próximo Passo (H / Ação remapeada)
      if (
        (isActionMatch(e, 'guide_toggle') || keyLower === 'h') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !isPhoneOpen &&
        !isDropMenuOpen &&
        !isToolboxInspectOpen
      ) {
        e.preventDefault();
        setIsGuideEnabled((prev) => !prev);
        return;
      }

      // Prateleira Inferior (B / Ação remapeada)
      if (
        (isActionMatch(e, 'lower_shelf') || keyLower === 'b') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        if (engineRef.current?.storeHeldItemOnLowerShelf()) {
          e.preventDefault();
          setPrepState(engineRef.current.getPreparationState());
          return;
        }
      }

      // #region Dynamic Belt Hotbar 1-5 Delegated to Capture-Phase Listener
      // Seleção de Hotbar 1–5 é tratada em fase de captura em `#region Hybrid Hotbar State & Logic`
      // #endregion

      // Registro de teclas contínuas (movimento, strafe, corrida)
      pressedKeys.add(keyLower);
      pressedKeys.add(codeLower);

      if (keyLower.startsWith('arrow')) {
        e.preventDefault();
      }

      syncDirectionalMovement();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keyLower = e.key.toLowerCase();
      const codeLower = e.code.toLowerCase();

      pressedKeys.delete(keyLower);
      pressedKeys.delete(codeLower);
      if (keyLower === 'a' || codeLower === 'keya') {
        pressedKeys.delete('a');
        pressedKeys.delete('keya');
      }

      syncDirectionalMovement();

      if ((isActionMatch(e, 'action_use') || keyLower === 'x') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        engineRef.current?.setLaserMeasureHoldActive(false);
        engineRef.current?.setFloorToolActionHold(false);
        engineRef.current?.setFirstPersonVacuumHold(false);
        engineRef.current?.getUnifiedInputManager()?.setTouchUse(false, 0);
      }
    };

    const handleClearKeysPressed = () => {
      pressedKeys.clear();
      engineRef.current?.setFloorToolActionHold(false);
      engineRef.current?.setFirstPersonVacuumHold(false);
      engineRef.current?.setLaserMeasureHoldActive(false);
      engineRef.current?.setKeyboardDirection(0, 0, false);
      engineRef.current?.getUnifiedInputManager()?.setTouchMove(0, 0, false);
      engineRef.current?.getUnifiedInputManager()?.setTouchUse(false, 0);
    };

    const handleWindowBlur = () => {
      engineRef.current?.setThirdPersonVacuumingActive(false);
      engineRef.current?.setFloorToolActionHold(false);
      engineRef.current?.setFirstPersonVacuumHold(false);
      engineRef.current?.setLaserMeasureHoldActive(false);
      engineRef.current?.getUnifiedInputManager()?.setTouchUse(false, 0);
      if (pressedKeys.size > 0) {
        pressedKeys.clear();
        engineRef.current?.setKeyboardDirection(0, 0, false);
        engineRef.current?.getUnifiedInputManager()?.setTouchMove(0, 0, false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('epoxipro:clear-keys-pressed', handleClearKeysPressed);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('epoxipro:clear-keys-pressed', handleClearKeysPressed);
      engineRef.current?.setKeyboardDirection(0, 0, false);
      engineRef.current?.getUnifiedInputManager()?.setTouchMove(0, 0, false);
      engineRef.current?.getUnifiedInputManager()?.setTouchUse(false, 0);
    };
  }, [
    appMode,
    gameplayViewMode,
    equippedTool,
    currentTool,
    currentFinish,
    isPhoneOpen,
    isDropMenuOpen,
    isToolboxInspectOpen,
    isControlsSettingsOpen,
    // #region Free Sim Configurator & Before/After Key Effect Deps
    isFreeSimConfigOpen,
    isBeforeAfterPhotoOpen,
    // #endregion
    // #region Android Back Exit Confirm Key Effect Dep
    isBackExitConfirmOpen,
    // #endregion
    handleReturnToMainMenu,
    handleSetGameplayViewMode,
    handleCollectToolbox,
    showToast,
  ]);
  // #endregion

  // #region Free Sim Configurator & Before/After Photo Pause Sync
  // Sincroniza estado de pausa do motor 3D quando o Menu da Gota, Celular, Configurador Livre, Comparativo Antes/Depois, Confirmação de Saída ou overlays da Campanha estiverem abertos
  useEffect(() => {
    const isWorkingMode = appMode === 'sandbox' || appMode === 'campaign';
    const paused =
      isWorkingMode &&
      (isDropMenuOpen ||
        isCampaignOverlayOpen ||
        isPhoneOpen ||
        isFreeSimConfigOpen ||
        isBeforeAfterPhotoOpen ||
        isBackExitConfirmOpen);
    engineRef.current?.setSimulationPaused(paused);
    if (paused && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('epoxipro:clear-keys-pressed'));
    }
  }, [
    appMode,
    isDropMenuOpen,
    isCampaignOverlayOpen,
    isPhoneOpen,
    isFreeSimConfigOpen,
    isBeforeAfterPhotoOpen,
    isBackExitConfirmOpen,
  ]);
  // #endregion

  // Sincroniza Pointer Lock e estado de câmera em 1ª pessoa para o retículo discreto de mira
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const syncFpAndLock = () => {
      setIsPointerLocked(document.pointerLockElement !== null);
      const fpActive =
        gameplayViewMode === 'first_person_application' ||
        Boolean(engineRef.current?.isPersistentFirstPersonActive());
      setIsFirstPersonHudActive(fpActive);
    };
    const handleFpEvent = (ev: Event) => {
      const custom = ev as CustomEvent<{ active?: boolean }>;
      if (typeof custom.detail?.active === 'boolean') {
        setIsFirstPersonHudActive(custom.detail.active);
      } else {
        syncFpAndLock();
      }
      setIsPointerLocked(document.pointerLockElement !== null);
    };
    syncFpAndLock();
    document.addEventListener('pointerlockchange', syncFpAndLock);
    window.addEventListener('epoxipro:fp-state-change', handleFpEvent);
    return () => {
      document.removeEventListener('pointerlockchange', syncFpAndLock);
      window.removeEventListener('epoxipro:fp-state-change', handleFpEvent);
    };
  }, [appMode, gameplayViewMode]);

  // Sync global JavaScript progression variables (`dinheiro`, `experiencia`, `nivelProfissional`)
  useEffect(() => {
    window.dinheiro = dinheiro;
    window.experiencia = experiencia;
    window.nivelProfissional = nivelProfissional;
  }, [dinheiro, experiencia, nivelProfissional]);

  // Sync body dataset for accessibility & testability
  useEffect(() => {
    const isMenuOrPortfolio = appMode === 'menu' || appMode === 'portfolio';
    if (typeof document !== 'undefined') {
      document.body.dataset.mode = appMode;
      document.body.dataset.state = isMenuOrPortfolio ? 'title' : 'playing';
    }
    engineRef.current?.setGameMode(appMode);
    if (appMode !== 'sandbox') {
      engineRef.current?.setWallModeEnabled(false);
      engineRef.current?.setFloorWallpaperModeEnabled(false);
    }
    if (isMenuOrPortfolio) {
      toolSfx.stopAll();
      setBluetoothState((prev) => ({ ...prev, isPlaying: false }));
    }
  }, [appMode]);

  // #region Dynamic Belt Dual-Hand Sync Callback
  const handleDualHandHudChange = useCallback(
    (snapshot: DualHandHudSnapshot) => {
      const rightId = snapshot.right.itemId ?? null;
      const leftId = snapshot.left.itemId ?? null;
      const activeId = snapshot.activeActionItemId ?? rightId ?? leftId ?? null;
      const isBimanual = Boolean(snapshot.right.isBimanual || snapshot.left.isBimanual);
      const handKey = `${leftId ?? ''}|${rightId ?? ''}|${activeId ?? ''}|${isBimanual ? '1' : '0'}`;
      if (handKey === prevDualHandSyncKeyRef.current) return;
      prevDualHandSyncKeyRef.current = handKey;

      setToolboxInventorySnapshot((prev) => {
        if (
          prev.rightItemId === rightId &&
          prev.leftItemId === leftId &&
          prev.isBimanual === isBimanual
        ) {
          return prev;
        }
        return {
          ...prev,
          rightItemId: rightId,
          leftItemId: leftId,
          isBimanual,
        };
      });

      if (rightId && isLightBeltEligibleTool(rightId)) {
        registerToolInBeltRef.current(rightId);
      }
      if (leftId && isLightBeltEligibleTool(leftId)) {
        registerToolInBeltRef.current(leftId);
      }

      const resolvedActive = activeId ? normalizeBeltToolId(activeId) : 'none';
      if (resolvedActive !== 'none' && isLightBeltEligibleTool(resolvedActive)) {
        registerToolInBeltRef.current(resolvedActive);
      }

      if (resolvedActive !== equippedToolRef.current) {
        equippedToolRef.current = resolvedActive;
        setEquippedTool(resolvedActive);
      }
      if (resolvedActive === 'none' && currentToolRef.current !== 'none') {
        setCurrentTool('none');
      }
    },
    [normalizeBeltToolId, isLightBeltEligibleTool]
  );
  // #endregion

  const showToastLatestRef = useRef(showToast);
  showToastLatestRef.current = showToast;
  const handleEquipWorkstationToolLatestRef = useRef(handleEquipWorkstationTool);
  handleEquipWorkstationToolLatestRef.current = handleEquipWorkstationTool;
  const refreshToolboxSnapshotLatestRef = useRef(refreshToolboxInventorySnapshot);
  refreshToolboxSnapshotLatestRef.current = refreshToolboxInventorySnapshot;
  const handleDualHandHudChangeLatestRef = useRef(handleDualHandHudChange);
  handleDualHandHudChangeLatestRef.current = handleDualHandHudChange;

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = initSceneEngine(
      mountRef.current,
      (text) => showToastLatestRef.current(text),
      (screenX, screenY, scale) => setSqueegeePos({ screenX, screenY, scale }),
      (dropped) => setIsToolboxDropped(dropped),
      ({ step, cleanedPct, isMouseDown }) => {
        setCurrentStep(step);
        setCleanedPercentage(cleanedPct);
        setIsFloorClean(step !== 'CLEANING' || cleanedPct >= 100);
        setIsVacuumingActive(isMouseDown);
        if (step === 'MIXING') {
          setPaulaoState('mixing');
        }
      },
      undefined,
      (toolId) => handleEquipWorkstationToolLatestRef.current(toolId),
      (nextPrep) => setPrepState(nextPrep),
      (nextLeveling) => setLevelingHud(nextLeveling),
      (stored) => setIsDrillStoredInToolbox(stored),
      () => setSpikedShoesAlertVisible(true),
      (connected) => {
        setIsGamepadConnected(connected);
      },
      undefined,
      (active) => {
        if (appModeRef.current === 'menu' || appModeRef.current === 'portfolio') return;
        const eq = equippedToolRef.current;
        if (eq === 'aspirador') {
          engineRef.current?.setFirstPersonVacuumHold(active);
        }
      },
      (playing) => {
        setBluetoothState((prev) => ({ ...prev, isPlaying: playing }));
      },
      (nextBt) => {
        setBluetoothState(nextBt);
      },
      () => {
        setIsPhoneOpen(true);
        engineRef.current?.setPhoneConsultationActive(true);
      },
      (active) => {
        setIsToolboxInspectOpen(active);
        if (active) {
          refreshToolboxSnapshotLatestRef.current();
        }
      },
      undefined,
      // #region Dynamic Belt Engine Dual-Hand Wiring
      (hudState) => handleDualHandHudChangeLatestRef.current(hudState),
      // #endregion
      () => {
        if (
          appModeRef.current === 'sandbox' ||
          (appModeRef.current === 'campaign' && campaignPhaseRef.current === 'in_job')
        ) {
          globalStartButtonGate.notifyToggle();
          setIsDropMenuOpen((prev) => !prev);
        }
      },
      (prompt) => {
        const currentPrep = engineRef.current?.getPreparationState();
        const totalHollowSpots = currentPrep?.ceramicHollowTotalCount ?? 0;
        const hollowDetectedCount = currentPrep?.ceramicHollowFoundCount ?? 0;
        const spiritLevelCheckedCount = currentPrep?.spiritLevelCheckedCount ?? 0;
        const totalFloorDefects =
          (currentPrep?.spiritLevelTotalCount ?? 0) > 0
            ? (currentPrep?.spiritLevelTotalCount ?? 0)
            : (currentPrep?.totalSpotsCount ?? 0);
        const mustUseSpiritLevelBeforeRepair =
          totalHollowSpots > 0 &&
          hollowDetectedCount >= totalHollowSpots &&
          totalFloorDefects > 0 &&
          !currentPrep?.isFloorLeveled &&
          spiritLevelCheckedCount < totalFloorDefects;

        if (!prompt) {
          setProximityActionPrompt(
            mustUseSpiritLevelBeforeRepair
              ? `Apoie a Régua de Nível nas marcas de giz (X) para detectar desníveis (${spiritLevelCheckedCount}/${totalFloorDefects})`
              : null
          );
          return;
        }
        let cleanPrompt = prompt;
        if (
          mustUseSpiritLevelBeforeRepair &&
          /(Espátula|Kit Reparo|placas ocas|peças ocas|cavidades|Massa Epóxi|Desempenadeira|regulariz|Régua de Nível|desníve)/i.test(
            cleanPrompt
          )
        ) {
          cleanPrompt = `Apoie a Régua de Nível nas marcas de giz (X) para detectar desníveis (${spiritLevelCheckedCount}/${totalFloorDefects})`;
        } else {
          if (/Remova as placas ocas com a Espátula/i.test(cleanPrompt)) {
            cleanPrompt = cleanPrompt.replace(
              /Remova as placas ocas com a Espátula/gi,
              'Use o Kit Reparo (Espátula) para remover as placas ocas'
            );
          }
          if (/Nivele com Massa Epóxi|regulariz/i.test(cleanPrompt)) {
            cleanPrompt = cleanPrompt.replace(
              /Nivele com Massa Epóxi usando a Desempenadeira/g,
              'Use o Kit Reparo (Massa + Desempenadeira) para preencher cavidades e depressões azuis'
            );
          }
        }
        if (/Primer/i.test(cleanPrompt) && /100%|selado|piso/i.test(cleanPrompt)) {
          cleanPrompt = cleanPrompt.replace(
            /Primer Epóxi 100% selado/g,
            'Primer Epóxi (Selador de Ancoragem — 100% do Piso) selado'
          );
        }
        setProximityActionPrompt(cleanPrompt);
      }
    );
    engineRef.current = engine;
    engine.setGraphicsQuality(graphicsQuality);
    engine.setGameMode(appModeRef.current);
    setIsDrillStoredInToolbox(engine.isDrillStoredInToolbox());
    engine.setGuideWaypointsEnabled(isGuideEnabled);
    setPrepState(engine.getPreparationState());
    setIsGamepadConnected(engine.isGamepadConnected());
    const unsubscribeWallApp = engine.subscribeWallAppState(setWallAppState);
    const unsubscribeFloorWallpaper = engine.subscribeFloorWallpaperState(setFloorWallpaperState);
    const unsubscribeDeliveryZones = engine.subscribeDeliveryZoneSelectionState(
      setDeliveryZoneSelectionState
    );

    return () => {
      unsubscribeWallApp();
      unsubscribeFloorWallpaper();
      unsubscribeDeliveryZones();
      if (menuTransitionTimerRef.current !== null) {
        window.clearTimeout(menuTransitionTimerRef.current);
        menuTransitionTimerRef.current = null;
      }
      engine.dispose();
      engineRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setGuideWaypointsEnabled(isGuideEnabled);
  }, [isGuideEnabled]);

  useEffect(() => {
    if (
      realismMode !== 'real_job' ||
      (appMode !== 'sandbox' && !(appMode === 'campaign' && campaignPhase === 'in_job'))
    ) {
      return;
    }
    let lastScaleHudSig = '';
    const intervalId = window.setInterval(() => {
      const eng = engineRef.current as
        | (SceneEngine & {
            getScaleState?: () => {
              isBucketOnScale?: boolean;
              displayKg?: number;
              isPouring?: boolean;
              isMixing?: boolean;
              dosageZone?: 'green' | 'amber' | 'red';
              pourAccuracyScore?: number;
              mixerRpmPct?: number;
              mixerBubbleScore?: number;
              bucketWallScrapedPct?: number;
            };
          })
        | null;
      const snap = eng?.getScaleState?.();
      const nextScaleHudSig = snap
        ? `${snap.isBucketOnScale ? 1 : 0}|${Math.round((snap.displayKg ?? 0) * 100)}|${snap.isPouring ? 1 : 0}|${snap.isMixing ? 1 : 0}|${snap.dosageZone ?? ''}|${Math.round(snap.pourAccuracyScore ?? 0)}|${Math.round(snap.mixerRpmPct ?? 0)}|${Math.round(snap.mixerBubbleScore ?? 0)}|${Math.round(snap.bucketWallScrapedPct ?? 0)}`
        : 'none';
      if (nextScaleHudSig === lastScaleHudSig) return;
      lastScaleHudSig = nextScaleHudSig;
      if (!snap) return;
      const prev = lastRealismScaleHudRef.current;
      const bucketOnScale = Boolean(snap.isBucketOnScale);
      const displayTenths = Math.round((snap.displayKg ?? 0) * 10);
      const pouring = Boolean(snap.isPouring);
      const mixing = Boolean(snap.isMixing);
      const dosageZone: 'green' | 'amber' | 'red' =
        snap.dosageZone === 'red'
          ? 'red'
          : snap.dosageZone === 'amber'
            ? 'amber'
            : 'green';
      const pourAccuracy = Math.round(snap.pourAccuracyScore ?? 100);
      const rpmPct = Math.round(snap.mixerRpmPct ?? 0);
      const bubbleScore = Math.round(snap.mixerBubbleScore ?? 100);
      const scrapedPct = Math.round(snap.bucketWallScrapedPct ?? 0);
      if (
        prev.bucketOnScale !== bucketOnScale ||
        prev.displayTenths !== displayTenths ||
        prev.pouring !== pouring ||
        prev.mixing !== mixing ||
        prev.dosageZone !== dosageZone ||
        prev.pourAccuracy !== pourAccuracy ||
        prev.rpmPct !== rpmPct ||
        prev.bubbleScore !== bubbleScore ||
        prev.scrapedPct !== scrapedPct
      ) {
        prev.bucketOnScale = bucketOnScale;
        prev.displayTenths = displayTenths;
        prev.pouring = pouring;
        prev.mixing = mixing;
        prev.dosageZone = dosageZone;
        prev.pourAccuracy = pourAccuracy;
        prev.rpmPct = rpmPct;
        prev.bubbleScore = bubbleScore;
        prev.scrapedPct = scrapedPct;
        setRealismScaleHudTick((t) => (t + 1) & 0xffff);
      }
    }, 120);
    return () => window.clearInterval(intervalId);
  }, [realismMode, appMode, campaignPhase]);

  // Sincronização leve (Zero-GC) do cronômetro de Pot Life para o badge agrupado no Topo Esquerdo
  const isPotLifeRelevantNow =
    prepState.mixingBucketState === 'misturado_pronto' ||
    prepState.bucket2State === 'transferido' ||
    prepState.bucket2State === 'misturado_pronto' ||
    Boolean(prepState.isFloorEpoxyPoured);
  const isStage5DoneNow = Boolean(
    prepState.isStage3Complete ||
      (prepState.isResinSpread && prepState.isBubblesPopped && prepState.isHeatGunFinished)
  );
  useEffect(() => {
    const syncPotLifeSec = () => {
      const wsDiag = engineRef.current?.getWorkstationDiagnostics();
      const rawSec =
        wsDiag?.potLifeRemainingSec ??
        prepState.potLifeRemainingSec ??
        0;
      const nextSec = Math.max(0, Math.ceil(rawSec));
      if (lastPotLifeSecRef.current !== nextSec) {
        lastPotLifeSecRef.current = nextSec;
        setLivePotLifeSec(nextSec);
      }
      const nextTecnopoxiSec = resolveTecnopoxiPotLifeDisplaySec(rawSec);
      if (lastTecnopoxiPotLifeSecRef.current !== nextTecnopoxiSec) {
        lastTecnopoxiPotLifeSecRef.current = nextTecnopoxiSec;
        setLiveTecnopoxiPotLifeSec(nextTecnopoxiSec);
      }
      const rawDosingKg = Math.max(
        0,
        Number(wsDiag?.dosageGraduatedLevel ?? wsDiag?.scaleKg ?? 0)
      );
      const nextTenths = Math.round(rawDosingKg * 10);
      if (lastDosingTenthsRef.current !== nextTenths) {
        lastDosingTenthsRef.current = nextTenths;
        setLiveDosingKg(nextTenths / 10);
      }
    };
    syncPotLifeSec();
    const shouldPollBenchOrPotLife =
      isPotLifeRelevantNow ||
      Boolean(prepState.isPrimerApplied) ||
      Boolean(prepState.hasMixingActivity) ||
      (prepState.mixingBucketState !== undefined && prepState.mixingBucketState !== 'vazio');
    if (
      !shouldPollBenchOrPotLife ||
      isStage5DoneNow ||
      prepState.isWorkCompleted ||
      (appMode !== 'sandbox' && !(appMode === 'campaign' && campaignPhase === 'in_job'))
    ) {
      return;
    }
    const intervalId = window.setInterval(syncPotLifeSec, 250);
    return () => window.clearInterval(intervalId);
  }, [
    isPotLifeRelevantNow,
    isStage5DoneNow,
    prepState.isPrimerApplied,
    prepState.hasMixingActivity,
    prepState.mixingBucketState,
    prepState.isWorkCompleted,
    prepState.potLifeRemainingSec,
    appMode,
    campaignPhase,
  ]);

  const lastKnownRemovedHollowRef = useRef<number>(0);

  useEffect(() => {
    const totalHollowSpots = prepState.ceramicHollowTotalCount ?? 0;
    const hollowDetectedCount = prepState.ceramicHollowFoundCount ?? 0;
    const spiritLevelCheckedCount = prepState.spiritLevelCheckedCount ?? 0;
    const spiritLevelTotal = prepState.spiritLevelTotalCount ?? 0;
    const totalFloorDefects =
      spiritLevelTotal > 0 ? spiritLevelTotal : (prepState.totalSpotsCount ?? 0);
    const mustUseSpiritLevelBeforeRepair =
      totalHollowSpots > 0 &&
      hollowDetectedCount >= totalHollowSpots &&
      totalFloorDefects > 0 &&
      !prepState.isFloorLeveled &&
      spiritLevelCheckedCount < totalFloorDefects;

    setProximityActionPrompt((prev) => {
      if (mustUseSpiritLevelBeforeRepair) {
        if (
          !prev ||
          /(Espátula|Kit Reparo|placas ocas|peças ocas|cavidades|Massa Epóxi|Desempenadeira|regulariz|Régua de Nível|desníve)/i.test(
            prev
          )
        ) {
          const nextText = `Apoie a Régua de Nível nas marcas de giz (X) para detectar desníveis (${spiritLevelCheckedCount}/${totalFloorDefects})`;
          return prev === nextText ? prev : nextText;
        }
        return prev;
      }
      if (
        prev &&
        prev.startsWith('Apoie a Régua de Nível nas marcas de giz (X) para detectar desníveis')
      ) {
        return null;
      }
      return prev;
    });
  }, [
    prepState.ceramicHollowTotalCount,
    prepState.ceramicHollowFoundCount,
    prepState.spiritLevelCheckedCount,
    prepState.spiritLevelTotalCount,
    prepState.totalSpotsCount,
    prepState.isFloorLeveled,
  ]);

  const guidedNextStep = useMemo(() => {
    const hasLaserMeter =
      appMode !== 'campaign' || campaignCareer.unlockedUpgradeIds.includes('laser_meter');
    const baseStep = resolveGuidedNextStep(prepState, equippedTool, hasLaserMeter);
    let step = { ...baseStep };

    // 1. Ordem estrita da preparação: Martelo -> Régua de Nível (X) -> Kit Reparo (Espátula + Massa/Desempenadeira) -> Lixadeira (calombos + lixamento final)
    const totalHollowSpots = prepState.ceramicHollowTotalCount ?? 0;
    const hollowDetectedCount = prepState.ceramicHollowFoundCount ?? 0;
    const leveledHollowCount = prepState.ceramicHollowFixedCount ?? 0;
    const hasHollowCavitiesToLevel = totalHollowSpots > 0 && leveledHollowCount < totalHollowSpots;
    const spiritLevelCheckedCount = prepState.spiritLevelCheckedCount ?? 0;
    const spiritLevelTotal = prepState.spiritLevelTotalCount ?? 0;
    const totalFloorDefects =
      spiritLevelTotal > 0 ? spiritLevelTotal : (prepState.totalSpotsCount ?? 0);
    const isSpiritLevelPending =
      totalFloorDefects > 0 &&
      !prepState.isFloorLeveled &&
      spiritLevelCheckedCount < totalFloorDefects;
    const isSpiritLevelComplete = !isSpiritLevelPending;
    const leveledSpotsCount = prepState.leveledSpotsCount ?? 0;
    const totalSpotsCount = prepState.totalSpotsCount ?? 0;
    const hasFloorDefectsToFix =
      totalSpotsCount > 0 && !prepState.isFloorLeveled && leveledSpotsCount < totalSpotsCount;

    if (totalHollowSpots === 0 || (hollowDetectedCount === 0 && leveledHollowCount === 0)) {
      lastKnownRemovedHollowRef.current = 0;
    }

    const spatulaHollowMatch = proximityActionPrompt?.match(
      /(?:Remova as placas ocas com a Espátula|remover as placas ocas)\s*\((\d+)\s*\/\s*(\d+)\)/i
    );
    const puttyHollowMatch = proximityActionPrompt?.match(
      /(?:Preencha e nivele as cavidades|preencher cavidades e depressões azuis|Nivele com Massa Epóxi)[^()]*\((\d+)\s*\/\s*(\d+)\)/i
    );

    if (isSpiritLevelComplete && spatulaHollowMatch) {
      lastKnownRemovedHollowRef.current = Math.min(
        hollowDetectedCount,
        totalHollowSpots,
        Math.max(leveledHollowCount, Number(spatulaHollowMatch[1]))
      );
    } else if (isSpiritLevelComplete && puttyHollowMatch) {
      lastKnownRemovedHollowRef.current = Math.min(
        hollowDetectedCount,
        totalHollowSpots,
        Math.max(hollowDetectedCount, leveledHollowCount, lastKnownRemovedHollowRef.current)
      );
    }

    const removedHollowCount = Math.min(
      hollowDetectedCount,
      totalHollowSpots,
      Math.max(leveledHollowCount, lastKnownRemovedHollowRef.current)
    );
    lastKnownRemovedHollowRef.current = removedHollowCount;

    const isSpiritLevelStepActive =
      isSpiritLevelPending &&
      ((totalHollowSpots > 0 && hollowDetectedCount >= totalHollowSpots) ||
        step.waypointKind === 'floor_defects' ||
        (step.stageNumber === 1 && step.actionText.includes('desníveis')));

    const isHollowRepairSubstepActive =
      isSpiritLevelComplete &&
      hasHollowCavitiesToLevel &&
      (step.waypointKind === 'hollow_tiles' ||
        step.waypointKind === 'floor_defects' ||
        step.actionText.includes('peças ocas')) &&
      (hollowDetectedCount >= totalHollowSpots ||
        Boolean(spatulaHollowMatch) ||
        Boolean(puttyHollowMatch));

    const isRedBumpGrindStep =
      isSpiritLevelComplete &&
      !hasHollowCavitiesToLevel &&
      hasFloorDefectsToFix &&
      (step.waypointKind === 'floor_defects' || step.stageNumber === 1) &&
      (step.recommendedToolboxItemIds.includes('orbital_sander') ||
        /Lixadeira|calombo|vermelh|desbast/i.test(step.actionText) ||
        /Lixadeira|calombo|vermelh|desbast/i.test(proximityActionPrompt ?? ''));

    const isBlueDepressionPuttyStep =
      isSpiritLevelComplete &&
      !hasHollowCavitiesToLevel &&
      !isRedBumpGrindStep &&
      (step.waypointKind === 'floor_defects' ||
        (step.stageNumber === 1 &&
          hasFloorDefectsToFix &&
          (equippedTool === 'desempenadeira' ||
            equippedTool === 'primer_putty' ||
            step.actionText.includes('desníveis') ||
            step.actionText.includes('Massa') ||
            step.actionText.includes('Desempenadeira'))));

    if (isSpiritLevelStepActive) {
      const holdingSpiritLevel =
        equippedTool === 'spirit_level' || equippedTool === 'regua_nivel';
      step.actionText = `Apoie a Régua de Nível nas marcas de giz (X) para detectar desníveis (${spiritLevelCheckedCount}/${totalFloorDefects})`;
      step.toolName = 'Régua de Nível';
      step.commandHint = holdingSpiritLevel
        ? 'Clique / X / R2 nas marcas de giz (X)'
        : 'Caixa [E] → Régua de Nível';
      step.recommendedToolboxItemIds = ['spirit_level'];
    } else if (isHollowRepairSubstepActive) {
      const holdingRepairKit =
        equippedTool === 'espatula_acabamento' ||
        equippedTool === 'desempenadeira' ||
        equippedTool === 'primer_putty';
      const isPuttySubstepNow =
        removedHollowCount >= totalHollowSpots ||
        (hollowDetectedCount < totalHollowSpots && Boolean(puttyHollowMatch));

      if (!isPuttySubstepNow && removedHollowCount < totalHollowSpots) {
        step.actionText = `Use o Kit Reparo (Espátula) para remover as placas ocas (${removedHollowCount}/${totalHollowSpots})`;
        step.toolName = 'Kit Reparo (Espátula)';
        step.commandHint = holdingRepairKit
          ? 'Clique / X / R2 nas peças ocas'
          : 'Caixa [E] → Kit Reparo';
        step.recommendedToolboxItemIds = step.recommendedToolboxItemIds.includes('espatula_acabamento')
          ? step.recommendedToolboxItemIds
          : ['espatula_acabamento'];
      } else if (leveledHollowCount < totalHollowSpots) {
        step.actionText = `Use o Kit Reparo (Massa + Desempenadeira) para preencher cavidades e depressões azuis (${leveledHollowCount}/${totalHollowSpots})`;
        step.toolName = 'Kit Reparo (Massa + Desempenadeira)';
        step.commandHint = holdingRepairKit
          ? 'Clique / X / R2 nas cavidades e depressões azuis'
          : 'Caixa [E] → Kit Reparo';
        step.recommendedToolboxItemIds = step.recommendedToolboxItemIds.includes('desempenadeira')
          ? step.recommendedToolboxItemIds
          : ['desempenadeira', 'primer_putty'];
      }
    } else if (isBlueDepressionPuttyStep) {
      const holdingRepairKit =
        equippedTool === 'desempenadeira' ||
        equippedTool === 'primer_putty' ||
        equippedTool === 'espatula_acabamento';
      step.toolName = 'Kit Reparo (Massa + Desempenadeira)';
      step.actionText =
        totalSpotsCount > 0
          ? `Use o Kit Reparo (Massa + Desempenadeira) para preencher cavidades e depressões azuis (${leveledSpotsCount}/${totalSpotsCount})`
          : 'Use o Kit Reparo (Massa + Desempenadeira) para preencher cavidades e depressões azuis';
      step.commandHint = holdingRepairKit
        ? 'Clique / X / R2 nas depressões azuis'
        : 'Caixa [E] → Kit Reparo';
      step.recommendedToolboxItemIds = ['desempenadeira', 'primer_putty'];
    } else if (isRedBumpGrindStep) {
      const holdingSander =
        equippedTool === 'orbital_sander' || equippedTool === 'lixadeira';
      step.toolName = 'Lixadeira Orbital';
      step.actionText =
        totalSpotsCount > 0
          ? `Use a Lixadeira para desbastar calombos vermelhos e fazer o lixamento final (${leveledSpotsCount}/${totalSpotsCount})`
          : 'Use a Lixadeira para desbastar calombos vermelhos e fazer o lixamento final';
      step.commandHint = holdingSander
        ? 'Segure Clique / X / R2 nos calombos vermelhos'
        : 'Caixa [E] → Lixadeira Orbital';
      step.recommendedToolboxItemIds = ['orbital_sander'];
    }

    // 2. Textos visíveis referentes a aplicação de Primer com Rolo Anti-Gota no cômodo todo (0% -> 100%)
    if (
      step.waypointKind === 'primer_or_floor' ||
      (step.stageNumber === 3 &&
        (step.actionText.includes('Primer') ||
          equippedTool === 'rolo_primer' ||
          equippedTool === 'primer_gallon'))
    ) {
      step.toolName = 'Primer Epóxi (Selador de Ancoragem — 100% do Piso)';
      step.actionText = 'Aplique o Primer Epóxi em 100% do piso lixado para selar a base e garantir aderência máxima';
    }

    const isObra01Campaign =
      appMode === 'campaign' &&
      campaignPhase === 'in_job' &&
      (activeCampaignContractV2.order === 1 || !hasLaserMeter);
    if (!isObra01Campaign) {
      return step;
    }
    let actionText = step.actionText;
    if (actionText.includes('Gaveta 5 ou Bancada')) {
      actionText =
        step.waypointKind === 'measure_width_L'
          ? 'Pegue a Trena Manual na lona ou na Maleta [E] e grave a Largura (L) na parede lateral'
          : 'Pegue a Trena Manual na lona ou na Maleta [E] e meça o Comprimento (C)';
    }
    const commandHint = step.commandHint.includes('Caixa [')
      ? 'Caixa [E]'
      : step.commandHint;
    return { ...step, actionText, commandHint };
  }, [
    prepState,
    equippedTool,
    proximityActionPrompt,
    appMode,
    campaignPhase,
    activeCampaignContractV2.order,
    campaignCareer.unlockedUpgradeIds,
  ]);

  // #region Adaptive Audio: Macro Scene Sync, Tool Ducking & Stage Transition Stingers
  // 1. Sincronização da trilha por contexto macro:
  //    * Menu Principal / Vitrine / Prólogo -> 'jobsite' (silêncio no adaptiveAudioManager para não conflitar com a música de abertura/prólogo)
  //    * Menus do Simulador Livre (Configurador) e Campanha (Hub / Escritório / Celular fora da obra ativa) -> 'menu'
  //    * Etapa 6 / Modal de Laudo Técnico / Modo Foto -> 'laudo'
  //    * Obra ativa (Etapas 1 a 5 no Modo Campanha, Livre ou Tecnopoxi) -> 'jobsite'
  const targetAudioSceneMode: AdaptiveAudioSceneMode = useMemo(() => {
    const isLaudoMode =
      isBeforeAfterPhotoOpen ||
      campaignPhase === 'report' ||
      (technicalReport !== null && isPhoneOpen && phoneRequestedTab === 'report') ||
      guidedNextStep.stageNumber === 6 ||
      prepState.isWorkCompleted;

    if (isLaudoMode) {
      return 'laudo';
    }

    const isMenuMode =
      (appMode === 'sandbox' && isFreeSimConfigOpen) ||
      (appMode === 'campaign' && campaignPhase === 'hub');

    if (isMenuMode) {
      return 'menu';
    }

    return 'jobsite';
  }, [
    isBeforeAfterPhotoOpen,
    campaignPhase,
    technicalReport,
    isPhoneOpen,
    phoneRequestedTab,
    guidedNextStep.stageNumber,
    prepState.isWorkCompleted,
    appMode,
    isFreeSimConfigOpen,
  ]);

  useEffect(() => {
    setAudioSceneMode(targetAudioSceneMode);
  }, [targetAudioSceneMode]);

  // 2. Ducking suave de 25% na música ao operar ferramentas ASMR (lixadeira, soprador, rodo, etc.)
  useEffect(() => {
    const isToolInUse = isVacuumingActive && Boolean(equippedTool && equippedTool !== 'none');
    setToolDucking(isToolInUse);
  }, [isVacuumingActive, equippedTool]);

  // 3. Stinger automático ao avançar a etapa guiada da obra (1->2, 2->3, 3->4, 4->5, 5->6)
  const prevGuidedStageRef = useRef<number>(guidedNextStep.stageNumber);
  const isFirstGuidedMountRef = useRef<boolean>(true);

  useEffect(() => {
    if (appMode === 'menu' || appMode === 'portfolio') {
      prevGuidedStageRef.current = guidedNextStep.stageNumber;
      isFirstGuidedMountRef.current = true;
      return;
    }

    if (isFirstGuidedMountRef.current) {
      isFirstGuidedMountRef.current = false;
      prevGuidedStageRef.current = guidedNextStep.stageNumber;
      return;
    }

    const prevStage = prevGuidedStageRef.current;
    const currentStage = guidedNextStep.stageNumber;

    if (currentStage > prevStage && prevStage >= 1 && currentStage <= 6) {
      playStageTransitionStinger('step_complete');
    }

    prevGuidedStageRef.current = currentStage;
  }, [guidedNextStep.stageNumber, appMode]);

  // 4. Stinger de fanfarra elegante ao abrir / emitir Laudo Técnico aprovado
  const lastLaudoStingerRef = useRef<unknown>(null);

  useEffect(() => {
    const isApprovedTechReport =
      technicalReport !== null &&
      technicalReport.statusLabel !== 'Reprovado' &&
      isPhoneOpen &&
      phoneRequestedTab === 'report';

    const isApprovedCampaignDelivery =
      campaignDeliveryEval !== null &&
      campaignDeliveryEval.passed &&
      campaignPhase === 'report';

    if (isApprovedTechReport || isApprovedCampaignDelivery) {
      const targetObj = isApprovedTechReport ? technicalReport : campaignDeliveryEval;
      if (lastLaudoStingerRef.current !== targetObj) {
        lastLaudoStingerRef.current = targetObj;
        playStageTransitionStinger('laudo_approved');
      }
    }
  }, [technicalReport, isPhoneOpen, phoneRequestedTab, campaignDeliveryEval, campaignPhase]);
  // #endregion

  const handleChangeGraphicsQuality = useCallback((preset: GraphicsQualityPreset) => {
    setGraphicsQuality(preset);
    engineRef.current?.setGraphicsQuality(preset);
    try {
      window.localStorage.setItem('porcelanato3d_graphics_quality', preset);
    } catch {
      // Ignora restrições de armazenamento
    }
  }, []);

  // Handlers
  const handleSplitChange = useCallback((ratio: number) => {
    setSplitRatio(ratio);
    engineRef.current?.setSplitRatio(ratio);
  }, []);

  const runMenuZoomTransition = useCallback((onEntered: () => void) => {
    if (menuTransitionTimerRef.current !== null) {
      window.clearTimeout(menuTransitionTimerRef.current);
    }
    setIsMenuTransitioning(true);
    engineRef.current?.playMenuZoomTransition(320);
    menuTransitionTimerRef.current = window.setTimeout(() => {
      onEntered();
      menuTransitionTimerRef.current = window.setTimeout(() => {
        setIsMenuTransitioning(false);
        menuTransitionTimerRef.current = null;
      }, 140);
    }, 300);
  }, []);

  const handleEnterPortfolio = useCallback(() => {
    if (TECNOPOXI_EDITION) return;
    setAppMode('portfolio');
    setIsPortfolioHudHidden(false);
    setPortfolioSplitRatio(0);
    setPortfolioCameraPreset('overview');
    const engineWithHybrid = engineRef.current as
      | (SceneEngine & {
          setPortfolioViewMode?: (mode: PortfolioViewMode) => void;
          setPortfolioPhotoPreset?: (id: string) => void;
        })
      | null;
    engineWithHybrid?.setPortfolioViewMode?.(portfolioViewMode);
    engineWithHybrid?.setPortfolioPhotoPreset?.(portfolioPhotoPresetId);
    engineRef.current?.setPortfolioFinish(portfolioFinish);
    engineRef.current?.setPortfolioWall(portfolioWall);
    engineRef.current?.setPortfolioSplitRatio(0);
    engineRef.current?.setPortfolioRoomPreset(showroomState.roomPreset);
    engineRef.current?.setPortfolioLightingPreset(showroomState.lightingPreset);
    engineRef.current?.setPortfolioResinGloss(showroomState.glossLevel);
    engineRef.current?.setPortfolioCustomTexture('floor', showroomState.floorUpload);
    engineRef.current?.setPortfolioCustomTexture('wall', showroomState.wallUpload);
  }, [
    portfolioFinish,
    portfolioPhotoPresetId,
    portfolioViewMode,
    portfolioWall,
    showroomState,
  ]);

  const handleSelectPortfolioRoomPreset = useCallback((preset: ShowroomRoomPresetId) => {
    const matchedRoom = SHOWROOM_ROOM_PRESETS.find((r) => r.id === preset);
    if (matchedRoom) {
      setPortfolioAreaM2(matchedRoom.defaultAreaM2);
    }
    setShowroomState((prev) => {
      const next: ShowroomPersistedState = { ...prev, roomPreset: preset };
      void saveShowroomState(next);
      return next;
    });
    engineRef.current?.setPortfolioRoomPreset(preset);
  }, []);

  const handleSelectPortfolioLightingPreset = useCallback((preset: ShowroomLightingPreset) => {
    setShowroomState((prev) => {
      const next: ShowroomPersistedState = { ...prev, lightingPreset: preset };
      void saveShowroomState(next);
      return next;
    });
    engineRef.current?.setPortfolioLightingPreset(preset);
  }, []);

  const handleChangePortfolioGlossLevel = useCallback((gloss01: number) => {
    setShowroomState((prev) => {
      const next: ShowroomPersistedState = { ...prev, glossLevel: gloss01 };
      void saveShowroomState(next);
      return next;
    });
    engineRef.current?.setPortfolioResinGloss(gloss01);
  }, []);

  const handleUpdatePortfolioCustomUpload = useCallback(
    (target: ShowroomCustomSurfaceTarget, patch: Partial<ShowroomCustomTextureSettings>) => {
      setShowroomState((prev) => {
        const currentTarget = target === 'floor' ? prev.floorUpload : prev.wallUpload;
        const updatedTarget: ShowroomCustomTextureSettings = {
          ...currentTarget,
          ...patch,
        };
        const next: ShowroomPersistedState =
          target === 'floor'
            ? { ...prev, floorUpload: updatedTarget }
            : { ...prev, wallUpload: updatedTarget };
        void saveShowroomState(next);
        engineRef.current?.setPortfolioCustomTexture(target, updatedTarget);
        return next;
      });
    },
    []
  );

  const handleClearPortfolioCustomUpload = useCallback((target: ShowroomCustomSurfaceTarget) => {
    const cleared = createDefaultCustomTextureSettings();
    setShowroomState((prev) => {
      const next: ShowroomPersistedState =
        target === 'floor' ? { ...prev, floorUpload: cleared } : { ...prev, wallUpload: cleared };
      void saveShowroomState(next);
      return next;
    });
    engineRef.current?.setPortfolioCustomTexture(target, cleared);
  }, []);

  const handleCapturePortfolioPhoto = useCallback(() => {
    if (portfolioSplitRatio > 0) {
      engineRef.current?.setPortfolioSplitRatio(0);
    }
    const dataUrl = engineRef.current?.capturePortfolioScreenshotPng();
    if (portfolioSplitRatio > 0) {
      engineRef.current?.setPortfolioSplitRatio(portfolioSplitRatio);
    }
    if (!dataUrl) {
      showToast('Não foi possível capturar a foto do Showroom 3D.');
      return;
    }
    const link = document.createElement('a');
    const roomSlug =
      portfolioViewMode === 'photo2d'
        ? portfolioPhotoPresetId
        : showroomState.roomPreset.replace(/_/g, '-');
    link.download = `showroom-epoxi-3d-${roomSlug}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('📸 Foto .PNG do ambiente 3D salva com sucesso!');
  }, [
    portfolioPhotoPresetId,
    portfolioSplitRatio,
    portfolioViewMode,
    showroomState.roomPreset,
    showToast,
  ]);

  const syncCampaignEngineConfig = useCallback(
    (
      isCampaign: boolean,
      unlockedUpgrades: CampaignUpgradeId[],
      activeContractIdOverride?: string | null
    ) => {
      const mods = computeCampaignEngineModifiers(isCampaign, unlockedUpgrades);
      const activeContractId =
        activeContractIdOverride !== undefined
          ? activeContractIdOverride
          : (campaignCareer.activeContractId ??
             (campaignCareer.totalJobsDelivered === 0 ? 'c1_solid_room' : null));

      const lockedItems: string[] = [];

      if (isCampaign) {
        // Regra existente: Trena a Laser bloqueada enquanto não adquirida na Loja
        if (!unlockedUpgrades.includes('laser_meter')) {
          lockedItems.push('laser_meter');
        }

        // 1. Carrinho gigante "PAULAO" vs. Maleta Preta Simples:
        // Se isCampaignMode && unlockedUpgradeIds.length === 0, inclua 'pro_toolbox_cart' em lockedItems
        if (unlockedUpgrades.length === 0) {
          lockedItems.push('pro_toolbox_cart');
        }

        // 2. Lixadeira pesada e Aspirador industrial na Obra 01:
        // Se isCampaignMode && activeContractId === 'c1_solid_room' && unlockedUpgradeIds.length === 0, inclua 'orbital_sander' e 'aspirador'
        if (activeContractId === 'c1_solid_room' && unlockedUpgrades.length === 0) {
          lockedItems.push('orbital_sander', 'aspirador');
        }
      }

      engineRef.current?.setCampaignConfig({
        isCampaignMode: mods.isCampaignMode,
        lockedItems: lockedItems as unknown as Parameters<
          SceneEngine['setCampaignConfig']
        >[0]['lockedItems'],
        spreadEfficiencyMult: mods.spreadEfficiencyMult,
        finishEfficiencyMult: mods.finishEfficiencyMult,
        dustPenaltyMult: mods.dustPenaltyMult,
      });
    },
    [campaignCareer.activeContractId, campaignCareer.totalJobsDelivered]
  );

  // ===========================================================================
  // FLUXO DE NAVEGAÇÃO ENTRE OS DOIS MODOS PRINCIPAIS: SANDBOX vs CAMPANHA v2
  // ===========================================================================
  const handleEnterSandbox = useCallback(() => {
    setAppMode('sandbox');
    globalStartButtonGate.notifyToggle();
    setIsDropMenuOpen(false);
    setCampaignDeliveryEval(null);
    setContractInProgress(false);
    setIsSweeping(false);
    engineRef.current?.setSweeping(false);
    syncCampaignEngineConfig(false, []);

    // Abre automaticamente em 100% de largura (tela cheia) e libera todas as ferramentas e brilho espelhado 100%
    handleSplitChange(0.0);
    const allToolIds = WORK_TOOLS_LIST.map((t) => t.id);
    setPurchasedToolIds(allToolIds);
    const sandboxPerfectQuality = evaluateFloorQuality(
      ['rodo-40', 'rolo-23', 'sapato-prego'],
      3
    );
    engineRef.current?.setFloorDefects(sandboxPerfectQuality);
    setActiveSkinPreset('classic');
    engineRef.current?.setSkinPreset('classic');

    // #region Dynamic Belt Reset on Sandbox Entry
    setCurrentTool('none');
    setEquippedTool('none');
    equippedToolRef.current = 'none';
    clearBeltSlotsRef.current();
    prevDualHandSyncKeyRef.current = '';
    // #endregion
    engineRef.current?.setTool('none');
    setIsSpikedShoesEquipped(false);
    engineRef.current?.setSpikedShoesEquipped(false);
    setIsKneePadsEquipped(false);
    engineRef.current?.setKneePadsEquipped(false);
    setIsPainterSuitEquipped(false);
    engineRef.current?.setPainterSuitEquipped(false);
    setPaulaoState('idle');
    engineRef.current?.updatePaulaoState('idle');

    // #region Free Sim Configurator Auto-Open on Sandbox Entry
    setFreeSimSubstrate(undefined);
    if (!TECNOPOXI_EDITION) {
      setIsFreeSimConfigOpen(true);
    }
    // #endregion
  }, [handleSplitChange, syncCampaignEngineConfig]);

  // #region Free Sim Configurator Handlers
  const handleOpenFreeSimConfig = useCallback(() => {
    if (TECNOPOXI_EDITION) return;
    if (appModeRef.current !== 'sandbox') return;
    setIsDropMenuOpen(false);
    setIsPhoneOpen(false);
    setIsFreeSimConfigOpen(true);
  }, []);

  const handleCloseFreeSimConfig = useCallback(() => {
    setIsFreeSimConfigOpen(false);
  }, []);

  const handleConfirmFreeSimConfig = useCallback(
    (config: {
      roomId: SandboxCustomRoomSelectionId;
      substrate: SubstrateType;
      preppedBaseOnlyResin: boolean;
      initialVinyl3DPreset: CoberturaDuplexVinyl3DPresetId;
    }) => {
      const eng = engineRef.current;
      setFreeSimRoomId(config.roomId);
      setFreeSimSubstrate(config.substrate);
      setActiveSubstrate(config.substrate);
      setFreeSimPreppedBaseOnly(config.preppedBaseOnlyResin);
      setFreeSimVinyl3DPreset(config.initialVinyl3DPreset);

      // #region Apply Chosen Free Sim Substrate Before Room Load
      eng?.setSubstrate(config.substrate);
      // #endregion

      const layout = eng?.loadCustomRoom(config.roomId, {
        mode: 'sandbox',
        preppedBaseOnlyResin: config.preppedBaseOnlyResin,
        initialVinyl3DPreset:
          config.roomId === 'cobertura_duplex_45m2_piso_3d'
            ? config.initialVinyl3DPreset
            : undefined,
      });

      const envByRoom: Record<SandboxCustomRoomSelectionId, EnvironmentId> = {
        dona_marta: 'living_room',
        dona_marta_sala: 'living_room',
        banheiro_suite_16m2: 'bathroom',
        cozinha_gourmet_ilha_24m2: 'kitchen',
        oficina_garagem_35m2: 'garage',
        cobertura_duplex_45m2_piso_3d: 'living_room',
        classic_loft: 'living_room',
        default: 'living_room',
      };
      const resolvedEnvId = envByRoom[config.roomId] ?? 'living_room';
      setActiveEnvironment(resolvedEnvId);
      setAreaM2(
        layout?.netAreaM2 ??
          (config.roomId === 'classic_loft' || config.roomId === 'default'
            ? ENVIRONMENTS_MAP.living_room.areaM2
            : 19.2)
      );

      // #region Dynamic Belt Reset on Free Sim Room Confirm
      setCurrentTool('none');
      setEquippedTool('none');
      equippedToolRef.current = 'none';
      clearBeltSlotsRef.current();
      prevDualHandSyncKeyRef.current = '';
      // #endregion
      setIsSpikedShoesEquipped(false);
      setIsKneePadsEquipped(false);
      setIsPainterSuitEquipped(false);
      setSpikedShoesAlertVisible(false);
      setPaulaoState('idle');
      setCompletionModalDismissed(false);
      setTechnicalReport(null);
      setIsPhoneOpen(false);
      setIsDropMenuOpen(false);
      setMeasurementMode('none');
      setTopNotificationText(null);
      setCurrentStep(config.preppedBaseOnlyResin ? 'MIXING' : 'CLEANING');
      setIsFloorClean(config.preppedBaseOnlyResin);
      setCleanedPercentage(config.preppedBaseOnlyResin ? 100 : 0);

      if (eng) {
        const nextPrep = eng.getPreparationState();
        setPrepState(nextPrep);
        setActiveSubstrate(nextPrep.activeSubstrate ?? config.substrate);
      }

      setIsFreeSimConfigOpen(false);

      // #region Before/After Photo Initial Capture on Free Sim Room Confirm
      setIsBeforeAfterPhotoOpen(false);
      setBeforePhotoDataUrl(null);
      setAfterPhotoDataUrl(null);
      scheduleBeforeSnapshotCapture(true);
      // #endregion

      const roomLabelMap: Record<SandboxCustomRoomSelectionId, string> = {
        dona_marta: 'Sala Dona Marta (19,2 m²)',
        dona_marta_sala: 'Sala Dona Marta (19,2 m²)',
        banheiro_suite_16m2: 'Banheiro Suíte (16 m²)',
        cozinha_gourmet_ilha_24m2: 'Cozinha Gourmet (24 m²)',
        oficina_garagem_35m2: 'Oficina & Garagem (35 m²)',
        cobertura_duplex_45m2_piso_3d: 'Cobertura Duplex Piso 3D (45 m²)',
        classic_loft: 'Loft Clássico (45 m²)',
        default: 'Loft Clássico (45 m²)',
      };
      const substrateShortLabel = getSubstrateTechProfile(config.substrate).shortLabel;
      const modeDesc = config.preppedBaseOnlyResin
        ? 'Base Pronta (Etapa 4 · Bancada 2:1)'
        : 'Fluxo Completo (Etapas 1 a 6)';
      showToast(
        TECNOPOXI_EDITION
          ? `🎓 Box de Prática Tecnopoxi (35 m²) · ${substrateShortLabel} · ${modeDesc}`
          : `🏠 ${roomLabelMap[config.roomId]} · ${substrateShortLabel} · ${modeDesc}`
      );
    },
    [scheduleBeforeSnapshotCapture, showToast]
  );

  const handleStartTecnopoxiTraining = useCallback(() => {
    handleEnterSandbox();
    handleConfirmFreeSimConfig({
      roomId: 'oficina_garagem_35m2',
      substrate: 'concrete',
      preppedBaseOnlyResin: false,
      initialVinyl3DPreset: 'ocean_reef_3d',
    });
  }, [handleConfirmFreeSimConfig, handleEnterSandbox]);
  // #endregion

  const handleEnterCampaign = useCallback(() => {
    if (TECNOPOXI_EDITION) return;
    setAppMode('campaign');
    globalStartButtonGate.notifyToggle();
    setIsDropMenuOpen(false);
    setIsPhoneOpen(false);
    setIsSimActive(false);
    setIsSimPlaying(false);
    setMeasurementMode('none');
    setCampaignDeliveryEval(null);
    engineRef.current?.stopMeasurement();

    handleSplitChange(0.0);
    if (isNight) {
      engineRef.current?.setNightMode(false);
      setIsNight(false);
    }

    const statsNow = deriveCampaignStats(campaignCareer);
    setActiveSkinPreset(statsNow.tier.skinPreset);
    engineRef.current?.setSkinPreset(statsNow.tier.skinPreset);

    if (!campaignCareer.prologueSeen) {
      setCampaignPhase('prologue');
    } else {
      setCampaignPhase('hub');
    }
  }, [campaignCareer, handleSplitChange, isNight, syncCampaignEngineConfig]);

  const handleFinishOrSkipPrologue = useCallback(() => {
    setCampaignCareer((prev) => ({
      ...prev,
      prologueSeen: true,
    }));
    setCampaignPhase('hub');
  }, []);

  // #region Android Back Button & Gesture Interceptor Logic
  const backInterceptorStateRef = useRef({
    appMode,
    campaignPhase,
    isBackExitConfirmOpen,
    isBeforeAfterPhotoOpen,
    isControlsSettingsOpen,
    isFreeSimConfigOpen,
    isPhoneOpen,
    isToolboxInspectOpen,
    isDropMenuOpen,
    isGlbToolsMenuOpen,
    isPortfolioHudHidden,
    gameplayViewMode,
    isWorkCompleted: Boolean(prepState.isWorkCompleted),
    completionModalDismissed,
    hasCampaignReport: Boolean(campaignDeliveryEval),
  });

  useEffect(() => {
    backInterceptorStateRef.current = {
      appMode,
      campaignPhase,
      isBackExitConfirmOpen,
      isBeforeAfterPhotoOpen,
      isControlsSettingsOpen,
      isFreeSimConfigOpen,
      isPhoneOpen,
      isToolboxInspectOpen,
      isDropMenuOpen,
      isGlbToolsMenuOpen,
      isPortfolioHudHidden,
      gameplayViewMode,
      isWorkCompleted: Boolean(prepState.isWorkCompleted),
      completionModalDismissed,
      hasCampaignReport: Boolean(campaignDeliveryEval),
    };
  }, [
    appMode,
    campaignPhase,
    isBackExitConfirmOpen,
    isBeforeAfterPhotoOpen,
    isControlsSettingsOpen,
    isFreeSimConfigOpen,
    isPhoneOpen,
    isToolboxInspectOpen,
    isDropMenuOpen,
    isGlbToolsMenuOpen,
    isPortfolioHudHidden,
    gameplayViewMode,
    prepState.isWorkCompleted,
    completionModalDismissed,
    campaignDeliveryEval,
  ]);

  const handleAndroidBackAction = useCallback((): 'stay' | 'exit_to_menu' | 'unhandled_menu' => {
    const s = backInterceptorStateRef.current;

    if (s.isBackExitConfirmOpen) {
      setIsBackExitConfirmOpen(false);
      return 'stay';
    }

    if (s.isBeforeAfterPhotoOpen) {
      setIsBeforeAfterPhotoOpen(false);
      return 'stay';
    }

    if (s.isControlsSettingsOpen) {
      setIsControlsSettingsOpen(false);
      return 'stay';
    }

    if (s.appMode === 'sandbox' && s.isFreeSimConfigOpen) {
      setIsFreeSimConfigOpen(false);
      return 'stay';
    }

    if (
      s.appMode !== 'menu' &&
      s.appMode !== 'portfolio' &&
      s.isPhoneOpen &&
      s.gameplayViewMode !== 'first_person_application'
    ) {
      setIsPhoneOpen(false);
      engineRef.current?.setPhoneConsultationActive(false);
      return 'stay';
    }

    if (
      s.appMode !== 'menu' &&
      s.appMode !== 'portfolio' &&
      s.isToolboxInspectOpen &&
      !(s.appMode === 'campaign' && s.campaignPhase !== 'in_job') &&
      !s.isDropMenuOpen
    ) {
      engineRef.current?.closeToolboxInspect();
      setIsToolboxInspectOpen(false);
      return 'stay';
    }

    if (s.appMode === 'sandbox' && s.isWorkCompleted && !s.completionModalDismissed) {
      setCompletionModalDismissed(true);
      return 'stay';
    }

    if (s.appMode === 'campaign' && s.campaignPhase === 'report' && s.hasCampaignReport) {
      setCampaignDeliveryEval(null);
      setCampaignPhase('hub');
      return 'stay';
    }

    if (s.appMode === 'campaign' && s.campaignPhase === 'prologue') {
      handleFinishOrSkipPrologue();
      return 'stay';
    }

    if (s.appMode !== 'menu' && s.appMode !== 'portfolio') {
      const wsDiag = engineRef.current?.getWorkstationDiagnostics();
      if (wsDiag?.activeEpoxyMiniGame && wsDiag.activeEpoxyMiniGame !== 'none') {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'Escape',
              code: 'Escape',
              bubbles: true,
              cancelable: true,
            })
          );
        }
        return 'stay';
      }

      if (s.isGlbToolsMenuOpen) {
        setIsGlbToolsMenuOpen(false);
        return 'stay';
      }

      if (s.isDropMenuOpen && !(s.appMode === 'campaign' && s.campaignPhase !== 'in_job')) {
        globalStartButtonGate.notifyToggle();
        setIsDropMenuOpen(false);
        return 'stay';
      }
    }

    if (s.appMode === 'menu') {
      return 'unhandled_menu';
    }

    if (s.appMode === 'portfolio') {
      if (s.isPortfolioHudHidden) {
        setIsPortfolioHudHidden(false);
        return 'stay';
      }
      handleReturnToMainMenu();
      return 'exit_to_menu';
    }

    if (s.appMode === 'campaign' && s.campaignPhase === 'hub') {
      handleReturnToMainMenu();
      return 'exit_to_menu';
    }

    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('epoxipro:clear-keys-pressed'));
    }
    setIsBackExitConfirmOpen(true);
    return 'stay';
  }, [handleFinishOrSkipPrologue, handleReturnToMainMenu]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const shouldTrapBack =
      appMode !== 'menu' || isControlsSettingsOpen || isBeforeAfterPhotoOpen;
    const stateObj = window.history.state as { epoxiproBackTrap?: boolean } | null;

    if (shouldTrapBack) {
      if (!stateObj?.epoxiproBackTrap) {
        try {
          window.history.pushState({ epoxiproBackTrap: true }, '');
        } catch {
          // Ignora restrições de history em contextos isolados
        }
      }
    } else if (stateObj?.epoxiproBackTrap) {
      ignoreNextPopStateRef.current = true;
      try {
        window.history.back();
      } catch {
        ignoreNextPopStateRef.current = false;
      }
    }
  }, [appMode, isControlsSettingsOpen, isBeforeAfterPhotoOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let isDisposed = false;
    let capListenerHandle: { remove?: () => void | Promise<void> } | null = null;

    const handlePopState = () => {
      if (ignoreNextPopStateRef.current) {
        ignoreNextPopStateRef.current = false;
        return;
      }
      const outcome = handleAndroidBackAction();
      if (outcome === 'stay') {
        const stateObj = window.history.state as { epoxiproBackTrap?: boolean } | null;
        if (!stateObj?.epoxiproBackTrap) {
          try {
            window.history.pushState({ epoxiproBackTrap: true }, '');
          } catch {
            // Ignora restrições de history
          }
        }
      }
    };

    window.addEventListener('popstate', handlePopState);

    const capApp = (
      window as unknown as {
        Capacitor?: {
          Plugins?: {
            App?: {
              addListener?: (eventName: string, cb: () => void) => unknown;
              exitApp?: () => void;
            };
          };
        };
      }
    ).Capacitor?.Plugins?.App;

    if (typeof capApp?.addListener === 'function') {
      try {
        const maybeHandle = capApp.addListener('backButton', () => {
          const outcome = handleAndroidBackAction();
          if (outcome === 'unhandled_menu') {
            try {
              capApp.exitApp?.();
            } catch {
              // Ignora caso exitApp não esteja disponível
            }
          }
        });
        if (maybeHandle && typeof (maybeHandle as Promise<unknown>).then === 'function') {
          (maybeHandle as Promise<{ remove?: () => void | Promise<void> }>)
            .then((resolved) => {
              if (isDisposed) {
                void resolved?.remove?.();
              } else {
                capListenerHandle = resolved;
              }
            })
            .catch(() => {
              // Ignora falha na inicialização opcional do listener nativo
            });
        } else if (maybeHandle && typeof maybeHandle === 'object') {
          capListenerHandle = maybeHandle as { remove?: () => void | Promise<void> };
        }
      } catch {
        // Ignora caso plugin Capacitor App não esteja disponível
      }
    }

    return () => {
      isDisposed = true;
      window.removeEventListener('popstate', handlePopState);
      if (capListenerHandle && typeof capListenerHandle.remove === 'function') {
        try {
          void capListenerHandle.remove();
        } catch {
          // Ignora falha ao remover listener nativo
        }
      }
    };
  }, [handleAndroidBackAction]);
  // #endregion

  const handleAcceptCampaignV2Contract = useCallback(
    (contract: CampaignContractV2) => {
      const eligibility = canAcceptContract(campaignCareer, contract);
      if (!eligibility.allowed) {
        showToast(eligibility.reason ?? 'Contrato indisponível no momento.');
        return;
      }

      setIsDropMenuOpen(false);
      setIsPhoneOpen(false);
      setCampaignDeliveryEval(null);
      setIsSweeping(false);
      setMeasurementMode('none');
      engineRef.current?.setSweeping(false);
      engineRef.current?.stopMeasurement();
      engineRef.current?.resetMatch();

      const envSpec = ENVIRONMENTS_MAP[contract.environmentId];
      setActiveEnvironment(contract.environmentId);
      setAreaM2(envSpec.areaM2);
      setActiveSubstrate(contract.substrateId);
      syncCampaignEngineConfig(true, campaignCareer.unlockedUpgradeIds);
      syncCampaignEngineConfig(true, campaignCareer.unlockedUpgradeIds);
      engineRef.current?.setEnvironment(contract.environmentId, contract.environmentId === 'living_room' ? { customRoomId: 'dona_marta_sala', mode: 'campaign' } : { mode: 'campaign' });
      engineRef.current?.setSubstrate(contract.substrateId);

      const contractFinish =
        PORCELAIN_FINISHES.find((f) => f.id === contract.finishId) || PORCELAIN_FINISHES[0];
      setCurrentFinish(contractFinish);
      engineRef.current?.setFinish(contractFinish);

      const statsNow = deriveCampaignStats(campaignCareer);
      setActiveSkinPreset(statsNow.tier.skinPreset);
      engineRef.current?.setSkinPreset(statsNow.tier.skinPreset);

      // #region Dynamic Belt Reset on Campaign Contract Start
      setCurrentTool('none');
      setEquippedTool('none');
      equippedToolRef.current = 'none';
      clearBeltSlotsRef.current();
      prevDualHandSyncKeyRef.current = '';
      // #endregion
      engineRef.current?.setTool('none');
      setIsSpikedShoesEquipped(false);
      engineRef.current?.setSpikedShoesEquipped(false);
      setIsKneePadsEquipped(false);
      engineRef.current?.setKneePadsEquipped(false);
      setIsPainterSuitEquipped(false);
      engineRef.current?.setPainterSuitEquipped(false);
      setPaulaoState('idle');
      engineRef.current?.updatePaulaoState('idle');
      handleSplitChange(0.0);

      setCampaignCareer((prev) => ({
        ...prev,
        prologueSeen: true,
        activeContractId: contract.id,
      }));
      setCampaignPhase('in_job');
      if (engineRef.current) {
        setPrepState(engineRef.current.getPreparationState());
      }
      // #region Before/After Photo Initial Capture on Campaign Job Start
      setIsBeforeAfterPhotoOpen(false);
      setBeforePhotoDataUrl(null);
      setAfterPhotoDataUrl(null);
      scheduleBeforeSnapshotCapture(true);
      // #endregion
      showToast(
        `📋 Obra iniciada: ${contract.title} (${contract.clientName}) — comece medindo o ambiente com a trena!`
      );
    },
    [
      campaignCareer,
      handleSplitChange,
      scheduleBeforeSnapshotCapture,
      showToast,
      syncCampaignEngineConfig,
    ]
  );

  const handleBuyCampaignV2Upgrade = useCallback(
    (upgradeId: CampaignUpgradeId) => {
      const result = purchaseCampaignUpgrade(campaignCareer, upgradeId);
      if (!result.ok) {
        showToast(result.message);
        return;
      }
      setCampaignCareer(result.state);
      syncCampaignEngineConfig(true, result.state.unlockedUpgradeIds);
      showToast(`✅ ${result.message}`);
    },
    [campaignCareer, showToast, syncCampaignEngineConfig]
  );

  const handleDeliverCampaignV2Job = useCallback(() => {
    const activeContract = getCampaignContractById(campaignCareer.activeContractId);
    const livePrep = engineRef.current?.getPreparationState() ?? prepState;
    const techReport = engineRef.current?.getTechnicalWorkReport() ?? null;
    const isFirst = !isContractCompleted(campaignCareer, activeContract.id);

    const evaluation = evaluateCampaignContractDelivery(
      activeContract,
      livePrep,
      techReport,
      campaignCareer.unlockedUpgradeIds,
      isFirst
    );

    const nextCareer = recordCampaignContractCompletion(campaignCareer, evaluation);
    setCampaignCareer(nextCareer);
    const nextStats = deriveCampaignStats(nextCareer);
    setActiveSkinPreset(nextStats.tier.skinPreset);
    engineRef.current?.setSkinPreset(nextStats.tier.skinPreset);

    // #region Before/After Photo Capture on Campaign Delivery
    const immediateAfter = captureViewportSnapshotJpeg();
    if (immediateAfter) {
      setAfterPhotoDataUrl(immediateAfter);
    }
    scheduleAfterSnapshotCapture(true);
    // #endregion

    setIsDropMenuOpen(false);
    setIsPhoneOpen(false);
    setToastMessage(null);
    setCampaignDeliveryEval(evaluation);
    setCampaignPhase('report');
    if (evaluation && evaluation.passed) {
      playStageTransitionStinger('laudo_approved');
    }
  }, [campaignCareer, captureViewportSnapshotJpeg, prepState, scheduleAfterSnapshotCapture]);

  const handleResetCampaignV2Career = useCallback(() => {
    const fresh = resetCampaignCareerState();
    setCampaignCareer(fresh);
    setCampaignDeliveryEval(null);
    setActiveSkinPreset('level1');
    engineRef.current?.setSkinPreset('level1');
    syncCampaignEngineConfig(true, []);
    try {
      localStorage.removeItem('epoxipro_campaign_belt_level');
    } catch {
      // Ignorar indisponibilidade em ambientes restritos
    }
    setBeltUpgradeLevel(0);
    // #region Dynamic Belt Reset on Campaign Career Reset
    setEquippedTool('none');
    equippedToolRef.current = 'none';
    clearBeltSlotsRef.current();
    prevDualHandSyncKeyRef.current = '';
    // #endregion
    setCampaignPhase('prologue');
    showToast('Carreira da Campanha reiniciada.');
  }, [showToast, syncCampaignEngineConfig]);

  const handleTriggerSqueegeeLeveling = useCallback(() => {
    engineRef.current?.triggerSqueegeeLeveling(() => {
      showToast('✨ Nivelamento concluído com sucesso pelo Rodo Dentado de Alumínio! Piso 100% vitrificado!');
    });
  }, [showToast]);

  const handleSelectEnvironment = useCallback(
    (envId: EnvironmentId) => {
      const envSpec = ENVIRONMENTS_MAP[envId];
      setActiveEnvironment(envId);
      setAreaM2(envSpec.areaM2);
      setMeasurementMode('none');
      setTopNotificationText(null);
      setIsSweeping(false);
      // #region Dynamic Belt Reset on Environment Switch
      setCurrentTool('none');
      setEquippedTool('none');
      equippedToolRef.current = 'none';
      clearBeltSlotsRef.current();
      prevDualHandSyncKeyRef.current = '';
      engineRef.current?.setTool('none');
      // #endregion
      engineRef.current?.setEnvironment(envId);

      const recommendedFinish = PORCELAIN_FINISHES.find((f) => f.id === envSpec.defaultFinishId);
      if (recommendedFinish) {
        setCurrentFinish(recommendedFinish);
        engineRef.current?.setFinish(recommendedFinish);
      }
      const currentSubProfile = getSubstrateTechProfile(activeSubstrate);
      showToast(
        `🏠 ${envSpec.name} (${envSpec.areaM2} m²) · Piso atual: ${currentSubProfile.title} · [C] Celular`
      );
    },
    [activeSubstrate, showToast]
  );

  // #region Manual Substrate Selection Handler (Syncs Free Sim Draft)
  const handleSelectSubstrate = useCallback(
    (substrate: SubstrateType) => {
      setActiveSubstrate(substrate);
      if (appModeRef.current === 'sandbox') {
        setFreeSimSubstrate(substrate);
      }
      engineRef.current?.setSubstrate(substrate);
      engineRef.current?.setFloorState(
        currentStep === 'CLEANING' ? 'CERAMICA_SUJA' : 'CERAMICA_LIMPA'
      );
      if (engineRef.current) {
        setPrepState(engineRef.current.getPreparationState());
      }
      showToast(getSubstrateSelectionToast(substrate));
    },
    [currentStep, showToast]
  );
  // #endregion

  const handleToggleSubstrateCareStep = useCallback((stepId: SubstrateCareStepId) => {
    const nextPrep = engineRef.current?.toggleSubstrateCareStep(stepId);
    if (nextPrep) {
      setPrepState(nextPrep);
    }
  }, []);

  const handleSelectFinish = useCallback(
    (finish: PorcelainFinish) => {
      if (appMode === 'campaign' && finish.id !== activeCampaignContractV2.finishId) {
        showToast(
          '🔒 No Modo Campanha o revestimento é definido pelo contrato do cliente. Use o Showroom ou Simulador Livre para testar cores livremente.'
        );
        return;
      }
      setCurrentFinish(finish);
      engineRef.current?.setFinish(finish);
      engineRef.current?.setFloorState('RESINA_APLICADA');
      if (appMode === 'sandbox' && splitRatio > 0.85) {
        handleSplitChange(0.0);
      }
    },
    [appMode, activeCampaignContractV2.finishId, splitRatio, handleSplitChange, showToast]
  );

  const handleSelectWall = useCallback((wall: WallFinish) => {
    setCurrentWall(wall);
    engineRef.current?.setWall(wall);
  }, []);

  const handleToggleWallPorcelain = useCallback(
    (enabled: boolean) => {
      setIsWallPorcelainEnabled(enabled);
      engineRef.current?.setWallPorcelainMode(enabled, currentFinish);
      showToast(
        enabled
          ? `✨ Porcelanato Líquido aplicado verticalmente nas paredes (${currentFinish.name})!`
          : '🧱 Paredes restauradas para o revestimento tradicional.'
      );
    },
    [currentFinish, showToast]
  );

  // #region Dynamic Belt Sync on Direct Tool Select
  const handleSelectTool = useCallback(
    (tool: ToolType) => {
      const normalized = normalizeBeltToolId(tool);
      setCurrentTool(tool);
      equippedToolRef.current = normalized;
      setEquippedTool(normalized);
      if (isLightBeltEligibleTool(normalized)) {
        registerToolInBeltRef.current(normalized);
      }
      setMeasurementMode('none');
      engineRef.current?.setTool(tool);
      if (engineRef.current) {
        setPaulaoState(engineRef.current.getPaulaoState());
      }
    },
    [normalizeBeltToolId, isLightBeltEligibleTool]
  );
  // #endregion

  const handleToggleSpikedShoes = useCallback((equipped: boolean) => {
    setIsSpikedShoesEquipped(equipped);
    if (equipped) {
      setSpikedShoesAlertVisible(false);
    }
    engineRef.current?.setSpikedShoesEquipped(equipped);
    if (engineRef.current) {
      setPaulaoState(engineRef.current.getPaulaoState());
    }
  }, []);

  const handleToggleKneePads = useCallback((equipped: boolean) => {
    setIsKneePadsEquipped(equipped);
    engineRef.current?.setKneePadsEquipped(equipped);
    if (engineRef.current) {
      setPaulaoState(engineRef.current.getPaulaoState());
    }
  }, []);

  const handleTogglePainterSuit = useCallback((equipped: boolean) => {
    setIsPainterSuitEquipped(equipped);
    engineRef.current?.setPainterSuitEquipped(equipped);
    if (engineRef.current) {
      setPaulaoState(engineRef.current.getPaulaoState());
    }
  }, []);

  // Tool Store Purchase Logic & Automatic Skin/Quality Progression
  const handleBuyTool = useCallback(
    (toolId: string) => {
      if (!isToolUnlockedForLevel(toolId, nivelProfissional)) {
        showToast('🔒 Este equipamento requer um Nível de Prestígio superior!');
        return;
      }
      const price = TOOL_PRICES[toolId] ?? 100;
      if (purchasedToolIds.includes(toolId)) return;
      if (dinheiro < price) {
        showToast(
          `⚠️ Saldo insuficiente! Você precisa de R$ ${price.toLocaleString(
            'pt-BR'
          )} para comprar este item.`
        );
        return;
      }

      const nextDinheiro = Math.round((dinheiro - price) * 100) / 100;
      const nextPurchased = [...purchasedToolIds, toolId];
      const nextXp = experiencia + 25;
      const { level: nextLevel, title: nextTitle } = calculateCareerLevel(nextPurchased, nextXp);
      const nextDefectState = evaluateFloorQuality(nextPurchased, nextLevel);

      setDinheiro(nextDinheiro);
      setPurchasedToolIds(nextPurchased);
      setExperiencia(nextXp);
      setNivelProfissional(nextLevel);
      setTituloProfissional(nextTitle);

      // Update 3D scene defects and character skin in real time
      engineRef.current?.setFloorDefects(nextDefectState);
      engineRef.current?.setSkinLevel(nextLevel);
      setActiveSkinPreset(nextLevel === 1 ? 'level1' : nextLevel === 2 ? 'level2' : 'level3');

      // Auto-equip the newly purchased tool or EPI
      const catalogItem = WORK_TOOLS_LIST.find((t) => t.id === toolId);
      if (catalogItem) {
        if (catalogItem.toolType) {
          // #region Dynamic Belt Sync on Store Tool Purchase
          const normalizedPurchasedTool = normalizeBeltToolId(catalogItem.toolType);
          setCurrentTool(catalogItem.toolType);
          equippedToolRef.current = normalizedPurchasedTool;
          setEquippedTool(normalizedPurchasedTool);
          if (isLightBeltEligibleTool(normalizedPurchasedTool)) {
            registerToolInBeltRef.current(normalizedPurchasedTool);
          }
          // #endregion
          engineRef.current?.setTool(catalogItem.toolType);
        } else if (catalogItem.epiType === 'boots') {
          setIsSpikedShoesEquipped(true);
          engineRef.current?.setSpikedShoesEquipped(true);
        } else if (catalogItem.epiType === 'kneepads') {
          setIsKneePadsEquipped(true);
          engineRef.current?.setKneePadsEquipped(true);
        } else if (catalogItem.epiType === 'paintersuit') {
          setIsPainterSuitEquipped(true);
          engineRef.current?.setPainterSuitEquipped(true);
        }
      }

      if (nextLevel > nivelProfissional) {
        const promoBanner =
          nextLevel === 3
            ? `🏆 PROMOÇÃO NÍVEL 3 (${nextTitle}): Capacete Amarelo, Camisa Branca + Gravata Vermelha e Efeito Espelho 100% desbloqueados!`
            : `⭐ PROMOÇÃO NÍVEL 2 (${nextTitle}): Macacão Azul Limpo, Novos Contratos e Resinas Nível 2 desbloqueados!`;
        setTopNotificationText(promoBanner);
        showToast(promoBanner);
      } else {
        showToast(
          `🛠️ ${catalogItem?.name ?? 'Ferramenta'} adquirida! Qualidade do piso subiu para ${
            nextDefectState.payoutPercentage
          }%.`
        );
      }
    },
    // #region Dynamic Belt Deps for Store Tool Purchase
    [
      dinheiro,
      purchasedToolIds,
      experiencia,
      nivelProfissional,
      showToast,
      normalizeBeltToolId,
      isLightBeltEligibleTool,
    ]
    // #endregion
  );

  // Gameplay Loop: Start Construction Contract Work (Simulador Livre / Demo)
  const handleStartNewContract = useCallback(() => {
    const targetEnvId: EnvironmentId = activeEnvironment;
    const envSpec = ENVIRONMENTS_MAP[targetEnvId];

    setContractCount((c) => c + 1);
    setContractInProgress(true);
    setMeasurementMode('none');

    const currentDefects = evaluateFloorQuality(purchasedToolIds, nivelProfissional);
    engineRef.current?.setFloorDefects(currentDefects);

    if (purchasedToolIds.includes('rodo-40')) {
      setCurrentTool('squeegee');
      engineRef.current?.setTool('squeegee');
    } else if (purchasedToolIds.includes('rolo-23')) {
      setCurrentTool('roller');
      engineRef.current?.setTool('roller');
    } else if (purchasedToolIds.includes('espatula-10')) {
      setCurrentTool('spatu10');
      engineRef.current?.setTool('spatu10');
    } else if (purchasedToolIds.includes('espatula-20')) {
      setCurrentTool('spatu20');
      engineRef.current?.setTool('spatu20');
    } else {
      setCurrentTool('none');
      engineRef.current?.setTool('none');
    }

    engineRef.current?.walkPaulaoTo(-0.2, 0.4, () => {
      setIsSweeping(true);
      engineRef.current?.setSweeping(true);
    });
    setIsSweeping(true);
    engineRef.current?.setSweeping(true);

    handleSetGameplayViewMode('first_person_application');
    handleSplitChange(0.0);

    const modeDesc =
      purchasedToolIds.length === 0
        ? 'Espalhando resina com as mãos nuas em 1ª Pessoa... Mova o mouse para direcionar o rodo!'
        : `Aplicando ${currentFinish.name} em 1ª Pessoa (${envSpec.name} — ${envSpec.areaM2} m²)... Mova o mouse para guiar o rodo!`;

    setTopNotificationText(
      `📋 OBRA EM EXECUÇÃO (${envSpec.name} — ${envSpec.areaM2} m²): ${modeDesc}`
    );
  }, [
    activeEnvironment,
    purchasedToolIds,
    nivelProfissional,
    currentFinish.name,
    handleSetGameplayViewMode,
    handleSplitChange,
  ]);

  // Gameplay Loop: Finish Service & Collect Payout (Simulador Livre / Demo)
  const handleFinishContract = useCallback(() => {
    const targetEnvSpec = ENVIRONMENTS_MAP[activeEnvironment];
    const baseBudget = calculateBudget(targetEnvSpec.areaM2, currentFinish.id);
    const totalContractCost = baseBudget.totalCost;

    const finalAdhesionReport =
      engineRef.current?.getSubstrateAdhesionReport() ??
      prepState.substrateAdhesion ??
      evaluateSubstrateAdhesion(activeSubstrate, {
        isFloorSanded: Boolean(prepState.isFloorSanded),
        sandingPct: prepState.sandingPct ?? 0,
        isFloorClean: Boolean(prepState.isFloorClean),
        isPrimerApplied: Boolean(prepState.isPrimerApplied),
        primerPct: prepState.primerPct ?? 0,
        isFloorLeveled: Boolean(prepState.isFloorLeveled),
        leveledSpotsCount: prepState.leveledSpotsCount,
        totalSpotsCount: prepState.totalSpotsCount,
        care: prepState.substrateCare ?? createDefaultSubstrateCareState(),
      });

    const { payoutBRL, xpEarned, defectState } = calculateContractPayout(
      totalContractCost,
      purchasedToolIds,
      nivelProfissional,
      finalAdhesionReport
    );

    const nextDinheiro = Math.round((dinheiro + payoutBRL) * 100) / 100;
    const nextXp = experiencia + xpEarned;
    const { level: nextLevel, title: nextTitle } = calculateCareerLevel(purchasedToolIds, nextXp);

    setDinheiro(nextDinheiro);
    setExperiencia(nextXp);
    setNivelProfissional(nextLevel);
    setTituloProfissional(nextTitle);
    setContractInProgress(false);
    setIsSweeping(false);
    engineRef.current?.setSweeping(false);
    engineRef.current?.setFloorDefects(defectState);
    engineRef.current?.setSkinLevel(nextLevel);
    setActiveSkinPreset(nextLevel === 1 ? 'level1' : nextLevel === 2 ? 'level2' : 'level3');

    handleSetGameplayViewMode('dialogue');
    handleSplitChange(0.0);

    const formattedPayout = payoutBRL.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    const summaryBanner = `💰 OBRA CONCLUÍDA (+R$ ${formattedPayout} | +${xpEarned} XP — ${defectState.payoutPercentage}% do orçamento): ${defectState.clientFeedback}`;
    setTopNotificationText(summaryBanner);
    showToast(`💰 Você recebeu R$ ${formattedPayout} (+${xpEarned} XP)!`);
    // #region Before/After Photo Capture on Contract Finish
    scheduleAfterSnapshotCapture(true);
    // #endregion
  }, [
    activeEnvironment,
    activeSubstrate,
    prepState,
    currentFinish.id,
    purchasedToolIds,
    nivelProfissional,
    dinheiro,
    experiencia,
    handleSetGameplayViewMode,
    handleSplitChange,
    scheduleAfterSnapshotCapture,
    showToast,
  ]);

  const handleToggleClearRoom = useCallback(() => {
    setIsRoomCleared((prev) => {
      const next = !prev;
      engineRef.current?.setRoomCleared(next);
      return next;
    });
  }, []);

  const handleStartMeasurement = useCallback(
    (mode: MeasurementMode) => {
      const envSpec = ENVIRONMENTS_MAP[activeEnvironment];
      setIsSweeping(false);
      setCurrentTool('none');
      setMeasurementMode(mode);
      setTopNotificationText(null);

      const initialTarget = mode === 'wall_ladder' ? envSpec.wallHeightM : envSpec.areaM2;
      setTargetDistance(initialTarget);
      setMeasuredDistance(0);

      engineRef.current?.startMeasurement(
        mode,
        (currentVal, targetVal) => {
          setMeasuredDistance(currentVal);
          setTargetDistance(targetVal);
        },
        () => {
          const banner = formatMeasurementBanner(mode, envSpec);
          setTopNotificationText(banner);
        }
      );
    },
    [activeEnvironment]
  );

  const handleDismissTopNotification = useCallback(() => {
    setTopNotificationText(null);
    if (measurementMode !== 'none') {
      setMeasurementMode('none');
      engineRef.current?.stopMeasurement();
      const fallbackTool: ToolType = purchasedToolIds.includes('rodo-40') ? 'squeegee' : 'none';
      setCurrentTool(fallbackTool);
      engineRef.current?.setTool(fallbackTool);
    }
  }, [measurementMode, purchasedToolIds]);

  const handleSetNightMode = useCallback((night: boolean) => {
    setIsNight(night);
    engineRef.current?.setNightMode(night);
  }, []);

  const handleToggleNight = useCallback(() => {
    if (!engineRef.current) return;
    const next = engineRef.current.toggleNight();
    setIsNight(next);
  }, []);

  const handleToggleLaser = useCallback(() => {
    if (!engineRef.current) return;
    const next = engineRef.current.toggleLaser();
    setIsLaserOn(next);
  }, []);

  const handleToggleSweep = useCallback(() => {
    if (!engineRef.current) return;
    setMeasurementMode('none');
    const next = engineRef.current.toggleSweep();
    setIsSweeping(next);
  }, []);

  const handleFocusFace = useCallback(() => {
    engineRef.current?.focusPaulaoFace();
  }, []);

  const handleSelectSkinPreset = useCallback((preset: PaulaoSkinPreset) => {
    setActiveSkinPreset(preset);
    engineRef.current?.setSkinPreset(preset);
  }, []);

  const handleSelectPowerUp = useCallback((powerUp: PaulaoPowerUp) => {
    setActivePowerUp(powerUp);
    engineRef.current?.setPowerUp(powerUp);
  }, []);

  const handleMovePaulao = useCallback(
    (preset: 'center' | 'deck' | 'face' | 'boots' | 'profile' | 'fullbody') => {
      if (!engineRef.current) return;
      setMeasurementMode('none');
      if (preset === 'face') {
        engineRef.current.focusPaulaoFace();
      } else if (preset === 'profile') {
        engineRef.current.focusPaulaoProfile();
      } else if (preset === 'fullbody') {
        engineRef.current.focusPaulaoFullBody();
      } else if (preset === 'boots') {
        engineRef.current.focusPaulaoBoots();
      } else if (preset === 'center') {
        engineRef.current.walkPaulaoTo(-0.2, 0.4, () => {
          setIsSweeping(true);
        });
      } else if (preset === 'deck') {
        engineRef.current.walkPaulaoTo(-6.2, 0.2, () => {
          setIsSweeping(false);
        });
      }
    },
    []
  );

  const handleDropWine = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.toggleWine();
  }, []);

  const handleCleanWine = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.toggleWine();
  }, []);

  const handleResetCamera = useCallback(() => {
    engineRef.current?.resetView();
  }, []);

  const handleLoadPaulaoGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;

      const objectUrl = URL.createObjectURL(file);
      setIsLoadingPaulaoGlb(true);
      try {
        await engineRef.current.loadPaulaoGLB(objectUrl);
        if (lastGlbObjectUrlRef.current && lastGlbObjectUrlRef.current !== objectUrl) {
          URL.revokeObjectURL(lastGlbObjectUrlRef.current);
        }
        lastGlbObjectUrlRef.current = objectUrl;
        setLoadedPaulaoGlbName(file.name);
        let savedLocally = false;
        try {
          await savePaulaoGlbToIndexedDB(file, file.name);
          savedLocally = true;
        } catch {
          // Segue operando normalmente na sessão atual mesmo se IndexedDB estiver bloqueado
        }
        showToast(
          savedLocally
            ? `📦 Paulão 3D (.GLB) carregado e salvo no navegador: ${file.name}`
            : `📦 Paulão 3D (.GLB) carregado: ${file.name} — movimentação 360° ativa!`
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o arquivo .GLB/.GLTF selecionado.');
      } finally {
        setIsLoadingPaulaoGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadMisturadorGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;

      const objectUrl = URL.createObjectURL(file);
      setIsLoadingMisturadorGlb(true);
      try {
        await engineRef.current.loadMisturadorGLB(objectUrl);
        if (
          lastMisturadorGlbObjectUrlRef.current &&
          lastMisturadorGlbObjectUrlRef.current !== objectUrl
        ) {
          URL.revokeObjectURL(lastMisturadorGlbObjectUrlRef.current);
        }
        lastMisturadorGlbObjectUrlRef.current = objectUrl;
        setLoadedMisturadorGlbName(file.name);
        let savedLocally = false;
        try {
          await saveMisturadorGlbToIndexedDB(file, file.name);
          savedLocally = true;
        } catch {
          // Segue operando normalmente na sessão atual mesmo se IndexedDB estiver bloqueado
        }
        showToast(
          savedLocally
            ? `🎛️ Misturador 3D (.GLB) carregado na bancada e salvo: ${file.name}`
            : `🎛️ Misturador 3D (.GLB) carregado na bancada: ${file.name}`
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o arquivo .GLB/.GLTF do Misturador.');
      } finally {
        setIsLoadingMisturadorGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadVapoGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;

      const objectUrl = URL.createObjectURL(file);
      setIsLoadingVapoGlb(true);
      try {
        await engineRef.current.loadVapoGLB(objectUrl);
        if (
          lastVapoGlbObjectUrlRef.current &&
          lastVapoGlbObjectUrlRef.current !== objectUrl
        ) {
          URL.revokeObjectURL(lastVapoGlbObjectUrlRef.current);
        }
        lastVapoGlbObjectUrlRef.current = objectUrl;
        setLoadedVapoGlbName(file.name);
        let savedLocally = false;
        try {
          await saveVapoGlbToIndexedDB(file, file.name);
          savedLocally = true;
        } catch {
          // Segue operando normalmente na sessão atual mesmo se IndexedDB estiver bloqueado
        }
        showToast(
          savedLocally
            ? `💦 Lavadora Vapo 3D (.GLB) carregada e salva: ${file.name}`
            : `💦 Lavadora Vapo 3D (.GLB) carregada: ${file.name}`
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o arquivo .GLB/.GLTF da Lavadora Vapo.');
      } finally {
        setIsLoadingVapoGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadToolboxGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;

      const objectUrl = URL.createObjectURL(file);
      setIsLoadingToolboxGlb(true);
      try {
        await engineRef.current.loadToolboxGLB(objectUrl);
        if (
          lastToolboxGlbObjectUrlRef.current &&
          lastToolboxGlbObjectUrlRef.current !== objectUrl
        ) {
          URL.revokeObjectURL(lastToolboxGlbObjectUrlRef.current);
        }
        lastToolboxGlbObjectUrlRef.current = objectUrl;
        setLoadedToolboxGlbName(file.name);
        let savedLocally = false;
        try {
          await saveToolboxGlbToIndexedDB(file, file.name);
          savedLocally = true;
        } catch {
          // Segue operando normalmente na sessão atual mesmo se IndexedDB estiver bloqueado
        }
        showToast(
          savedLocally
            ? `🧰 Caixa de Ferramentas 3D (.GLB) carregada e salva: ${file.name}`
            : `🧰 Caixa de Ferramentas 3D (.GLB) carregada: ${file.name}`
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o arquivo .GLB/.GLTF da Caixa de Ferramentas.');
      } finally {
        setIsLoadingToolboxGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadBucketYellowGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;
      const objectUrl = URL.createObjectURL(file);
      setIsLoadingBucketYellowGlb(true);
      try {
        await engineRef.current.loadBucketYellowGLB(objectUrl);
        if (lastBucketYellowGlbObjectUrlRef.current && lastBucketYellowGlbObjectUrlRef.current !== objectUrl) {
          URL.revokeObjectURL(lastBucketYellowGlbObjectUrlRef.current);
        }
        lastBucketYellowGlbObjectUrlRef.current = objectUrl;
        setLoadedBucketYellowGlbName(file.name);
        try {
          await saveBucketYellowGlbToIndexedDB(file, file.name);
        } catch {
          // Segue na sessão atual
        }
        showToast(`🪣 Balde Amarelo 3D (.GLB) carregado e salvo: ${file.name}`);
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o .GLB do Balde Amarelo.');
      } finally {
        setIsLoadingBucketYellowGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadBucketBlueGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;
      const objectUrl = URL.createObjectURL(file);
      setIsLoadingBucketBlueGlb(true);
      try {
        await engineRef.current.loadBucketBlueGLB(objectUrl);
        if (lastBucketBlueGlbObjectUrlRef.current && lastBucketBlueGlbObjectUrlRef.current !== objectUrl) {
          URL.revokeObjectURL(lastBucketBlueGlbObjectUrlRef.current);
        }
        lastBucketBlueGlbObjectUrlRef.current = objectUrl;
        setLoadedBucketBlueGlbName(file.name);
        try {
          await saveBucketBlueGlbToIndexedDB(file, file.name);
        } catch {
          // Segue na sessão atual
        }
        showToast(`🪣 Balde Azul 3D (.GLB) carregado e salvo: ${file.name}`);
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o .GLB do Balde Azul.');
      } finally {
        setIsLoadingBucketBlueGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadGallonResinGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;
      const objectUrl = URL.createObjectURL(file);
      setIsLoadingGallonResinGlb(true);
      try {
        await engineRef.current.loadGallonResinGLB(objectUrl);
        if (lastGallonResinGlbObjectUrlRef.current && lastGallonResinGlbObjectUrlRef.current !== objectUrl) {
          URL.revokeObjectURL(lastGallonResinGlbObjectUrlRef.current);
        }
        lastGallonResinGlbObjectUrlRef.current = objectUrl;
        setLoadedGallonResinGlbName(file.name);
        try {
          await saveGallonResinGlbToIndexedDB(file, file.name);
        } catch {
          // Segue na sessão atual
        }
        showToast(`🧴 Galão Resina Comp. A (.GLB) carregado e salvo: ${file.name}`);
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o .GLB do Galão de Resina A.');
      } finally {
        setIsLoadingGallonResinGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadGallonHardenerGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;
      const objectUrl = URL.createObjectURL(file);
      setIsLoadingGallonHardenerGlb(true);
      try {
        await engineRef.current.loadGallonHardenerGLB(objectUrl);
        if (lastGallonHardenerGlbObjectUrlRef.current && lastGallonHardenerGlbObjectUrlRef.current !== objectUrl) {
          URL.revokeObjectURL(lastGallonHardenerGlbObjectUrlRef.current);
        }
        lastGallonHardenerGlbObjectUrlRef.current = objectUrl;
        setLoadedGallonHardenerGlbName(file.name);
        try {
          await saveGallonHardenerGlbToIndexedDB(file, file.name);
        } catch {
          // Segue na sessão atual
        }
        showToast(`🧴 Galão Endurecedor Comp. B (.GLB) carregado e salvo: ${file.name}`);
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o .GLB do Galão Endurecedor B.');
      } finally {
        setIsLoadingGallonHardenerGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadVacuumGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;
      const objectUrl = URL.createObjectURL(file);
      setIsLoadingVacuumGlb(true);
      try {
        await engineRef.current.loadVacuumGLB(objectUrl);
        if (lastVacuumGlbObjectUrlRef.current && lastVacuumGlbObjectUrlRef.current !== objectUrl) {
          URL.revokeObjectURL(lastVacuumGlbObjectUrlRef.current);
        }
        lastVacuumGlbObjectUrlRef.current = objectUrl;
        setLoadedVacuumGlbName(file.name);
        try {
          await saveVacuumGlbToIndexedDB(file, file.name);
        } catch {
          // Segue na sessão atual
        }
        showToast(`🧹 Aspirador Industrial 3D (.GLB) carregado com mangueira corrugada e salvo: ${file.name}`);
      } catch {
        URL.revokeObjectURL(objectUrl);
        showToast('❌ Não foi possível carregar o .GLB do Aspirador Industrial.');
      } finally {
        setIsLoadingVacuumGlb(false);
      }
    },
    [showToast]
  );

  const handleLoadGarageSuvGlbFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !engineRef.current) return;

      const objectUrl = URL.createObjectURL(file);
      setIsLoadingGarageSuvGlb(true);
      try {
        await engineRef.current.loadGarageSuvGLB(objectUrl);
        if (
          lastGarageSuvGlbObjectUrlRef.current &&
          lastGarageSuvGlbObjectUrlRef.current !== objectUrl
        ) {
          URL.revokeObjectURL(lastGarageSuvGlbObjectUrlRef.current);
        }
        lastGarageSuvGlbObjectUrlRef.current = objectUrl;
        setLoadedGarageSuvGlbName(file.name);
        showToast(
          `🚙 Veículo 3D (.GLB) aplicado opcionalmente na Garagem nesta sessão: ${file.name}`
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        console.error('[Garagem .GLB] Erro ao carregar/decodificar veículo 3D (.GLB/.GLTF):', err);
        showToast('❌ Não foi possível carregar o arquivo .GLB/.GLTF do veículo. Veja o console para detalhes.');
      } finally {
        setIsLoadingGarageSuvGlb(false);
      }
    },
    [showToast]
  );

  // Simulation Mode Step synchronization (Sandbox)
  const applySimStep = useCallback(
    (idx: number) => {
      const step = SIMULATION_STEPS[idx];
      if (!step || !engineRef.current) return;

      handleSelectTool(step.tool);

      if (idx === 0) {
        handleSplitChange(0.95);
        setIsSweeping(false);
        handleUpdatePaulaoState('cleaning');
      } else if (idx === 1) {
        handleSplitChange(0.75);
        setIsSweeping(true);
        handleUpdatePaulaoState('applying_squeegee');
      } else if (idx === 2) {
        handleSplitChange(0.5);
        setIsSweeping(true);
        handleUpdatePaulaoState('applying_roller');
      } else if (idx === 3) {
        handleSplitChange(0.25);
        setIsSweeping(true);
        handleUpdatePaulaoState('applying_trowel_kneeling');
      } else if (idx === 4) {
        handleSplitChange(0.0);
        setIsSweeping(false);
        handleUpdatePaulaoState('idle');
      }
    },
    [handleSelectTool, handleSplitChange, handleUpdatePaulaoState]
  );

  const handleToggleSim = useCallback(() => {
    setIsSimActive((prev) => {
      const next = !prev;
      if (next) {
        setSimStepIdx(0);
        applySimStep(0);
      } else {
        setIsSimPlaying(false);
      }
      return next;
    });
  }, [applySimStep]);

  useEffect(() => {
    if (!isSimActive || !isSimPlaying) return;
    const timer = window.setInterval(() => {
      setSimStepIdx((prev) => {
        if (prev < SIMULATION_STEPS.length - 1) {
          const next = prev + 1;
          applySimStep(next);
          return next;
        } else {
          setIsSimPlaying(false);
          return prev;
        }
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isSimActive, isSimPlaying, applySimStep]);

  const activeToolsCount = purchasedToolIds.length;
  const activeSubstrateProfile = getSubstrateTechProfile(activeSubstrate);
  const activeAdhesionReport =
    prepState.substrateAdhesion && prepState.activeSubstrate === activeSubstrate
      ? prepState.substrateAdhesion
      : evaluateSubstrateAdhesion(activeSubstrate, {
          isFloorSanded: Boolean(prepState.isFloorSanded),
          sandingPct: prepState.sandingPct ?? 0,
          isFloorClean: Boolean(prepState.isFloorClean),
          isPrimerApplied: Boolean(prepState.isPrimerApplied),
          primerPct: prepState.primerPct ?? 0,
          isFloorLeveled: Boolean(prepState.isFloorLeveled),
          leveledSpotsCount: prepState.leveledSpotsCount,
          totalSpotsCount: prepState.totalSpotsCount,
          care: prepState.substrateCare ?? createDefaultSubstrateCareState(),
        });
  const currentDefectState = evaluateFloorQuality(
    purchasedToolIds,
    nivelProfissional,
    activeAdhesionReport
  );

  // #region QuickHotbarHud Visibility Flags
  const isGameplayActiveForHotbar = appMode === 'sandbox' || appMode === 'campaign';
  const activeEpoxyMiniGameForHotbar = isGameplayActiveForHotbar
    ? engineRef.current?.getWorkstationDiagnostics()?.activeEpoxyMiniGame
    : undefined;
  const isMixingStationActiveForHotbar = Boolean(
    activeEpoxyMiniGameForHotbar && activeEpoxyMiniGameForHotbar !== 'none'
  );
  const isQuickHotbarVisible =
    isGameplayActiveForHotbar &&
    !isDevCalibrationOpen &&
    !isDropMenuOpen &&
    !isPhoneOpen &&
    !isToolboxInspectOpen &&
    !isCampaignOverlayOpen &&
    !isFreeSimConfigOpen &&
    !isBeforeAfterPhotoOpen &&
    !isBackExitConfirmOpen &&
    !(prepState.isWorkCompleted && !completionModalDismissed) &&
    !isMixingStationActiveForHotbar;
  const isQuickHotbarEtapa5 =
    currentStep === 'APPLICATION' ||
    guidedNextStep.stageNumber >= 5 ||
    Boolean(prepState.isFloorEpoxyPoured) ||
    Boolean(prepState.isBatchLevelingSpreadDone) ||
    Boolean(prepState.isResinSpread);
  const isQuickHotbarEtapa4 =
    !isQuickHotbarEtapa5 &&
    (guidedNextStep.stageNumber === 4 ||
      currentStep === 'MIXING' ||
      Boolean(prepState.isStage2Complete) ||
      Boolean(prepState.isAllPrepComplete));
  const isQuickHotbarEtapa3 =
    !isQuickHotbarEtapa5 &&
    !isQuickHotbarEtapa4 &&
    (guidedNextStep.stageNumber === 3 ||
      equippedTool === 'rolo_primer' ||
      (currentTool as string) === 'rolo_primer');
  const hotbarStageGroup: HotbarStageGroup =
    isQuickHotbarEtapa5 || isQuickHotbarEtapa4
      ? 'stage_4_5'
      : isQuickHotbarEtapa3
        ? 'stage_3'
        : 'stage_1_2';

  const hasLaserMeterForHotbar =
    appMode !== 'campaign' || campaignCareer.unlockedUpgradeIds.includes('laser_meter');
  const stage12HeavyToolId =
    equippedTool === 'pressure_washer' ||
    equippedTool === 'aspirador' ||
    equippedTool === 'orbital_sander'
      ? equippedTool
      : !prepState.isFloorSanded
        ? 'orbital_sander'
        : guidedNextStep.recommendedToolboxItemIds?.includes('pressure_washer')
          ? 'pressure_washer'
          : 'aspirador';
  const stage12HeavyShort =
    stage12HeavyToolId === 'pressure_washer'
      ? 'WAP'
      : stage12HeavyToolId === 'aspirador'
        ? isBroomModeActive()
          ? 'Vassoura'
          : 'Aspirador'
        : 'Lixadeira';
  const stage3Slot4ToolId =
    equippedTool === 'orbital_sander' ||
    (!prepState.isFloorSanded && equippedTool !== 'degreaser_bottle')
      ? 'orbital_sander'
      : 'degreaser_bottle';

  const contextualHotbarSlots: HotbarContextualSlotDef[] =
    hotbarStageGroup === 'stage_4_5'
      ? [
          {
            slotKey: 'rodo_dentado',
            label: 'Rodo Dentado',
            shortLabel: 'Dentado',
            toolId: 'rodo_dentado',
            matchToolIds: ['rodo_dentado'],
            kind: 'tool',
          },
          {
            slotKey: 'rodo_nivelador',
            label: 'Rodo Nivelador',
            shortLabel: 'Nivelador',
            toolId: 'rodo_nivelador',
            matchToolIds: ['rodo_nivelador'],
            kind: 'tool',
          },
          {
            slotKey: 'rolo_fura_bolhas',
            label: 'Rolo Fura-Bolhas',
            shortLabel: 'Fura-Bolhas',
            toolId: 'rolo_quebra_bolhas',
            matchToolIds: ['rolo_quebra_bolhas'],
            kind: 'tool',
          },
          {
            slotKey: 'soprador_termico',
            label: 'Soprador Térmico',
            shortLabel: 'Soprador',
            toolId: 'soprador_termico',
            matchToolIds: ['soprador_termico'],
            kind: 'tool',
          },
          {
            slotKey: 'clean_solvent',
            label: 'Limpar no Solvente',
            shortLabel: 'Solvente',
            toolId: 'clean_solvent',
            matchToolIds: [],
            kind: 'action',
            actionId: 'clean_solvent',
          },
        ]
      : hotbarStageGroup === 'stage_3'
        ? [
            {
              slotKey: 'fita_crepe',
              label: 'Fita Crepe',
              shortLabel: 'Fita',
              toolId: 'masking_tape',
              matchToolIds: ['masking_tape'],
              kind: 'tool',
            },
            {
              slotKey: 'primer_putty',
              label: 'Desempenadeira + Massa',
              shortLabel: 'Desemp+Massa',
              toolId: 'primer_putty',
              thumbnailToolId: 'desempenadeira',
              matchToolIds: ['primer_putty', 'desempenadeira'],
              kind: 'tool',
              isOneClickCombo: true,
              comboBadge: '2M',
            },
            {
              slotKey: 'rolo_primer',
              label: 'Rolo + Primer Selador',
              shortLabel: 'Rolo+Primer',
              toolId: 'rolo_primer',
              thumbnailToolId: 'rolo_primer',
              matchToolIds: ['rolo_primer'],
              kind: 'tool',
              isOneClickCombo: true,
              comboBadge: '+',
            },
            {
              slotKey: stage3Slot4ToolId === 'orbital_sander' ? 'lixadeira' : 'desengraxante',
              label: 'Desengraxante / Lixa',
              shortLabel: stage3Slot4ToolId === 'orbital_sander' ? 'Lixa' : 'Desengrax.',
              toolId: stage3Slot4ToolId,
              matchToolIds: ['degreaser_bottle', 'orbital_sander'],
              kind: 'tool',
            },
            {
              slotKey: 'store_or_discard',
              label: 'Guardar / Descartar',
              shortLabel: 'Guardar',
              toolId: 'store_or_discard',
              matchToolIds: [],
              kind: 'action',
              actionId: 'store_or_discard',
            },
          ]
        : [
            {
              slotKey: 'trena',
              label: 'Trena',
              shortLabel: 'Trena',
              toolId: hasLaserMeterForHotbar ? 'laser_meter' : 'manual_tape',
              matchToolIds: ['manual_tape', 'laser_meter'],
              kind: 'tool',
            },
            {
              slotKey: 'martelo_borracha',
              label: 'Martelo de Borracha',
              shortLabel: 'Martelo',
              toolId: 'rubber_mallet',
              matchToolIds: ['rubber_mallet'],
              kind: 'tool',
            },
            {
              slotKey: 'espatula',
              label: 'Espátula',
              shortLabel: 'Espátula',
              toolId: 'espatula_acabamento',
              matchToolIds: ['espatula_acabamento'],
              kind: 'tool',
            },
            {
              slotKey: 'regua_nivel',
              label: 'Régua de Nível',
              shortLabel: 'Nível',
              toolId: 'spirit_level',
              matchToolIds: ['spirit_level'],
              kind: 'tool',
            },
            {
              slotKey: 'equip_pesado',
              label: `Equip. Pesado (${stage12HeavyShort})`,
              shortLabel: stage12HeavyShort,
              toolId: stage12HeavyToolId,
              matchToolIds: ['orbital_sander', 'aspirador', 'pressure_washer'],
              kind: 'heavy_floor',
            },
          ];

  contextualHotbarSlotsRef.current = contextualHotbarSlots;
  isQuickHotbarEtapa3Ref.current = isQuickHotbarEtapa3;
  isQuickHotbarEtapa5Ref.current = isQuickHotbarEtapa5;

  const effectiveBeltSlots: (string | null)[] = contextualHotbarSlots.map((slotDef, idx) => {
    if (idx >= unlockedSlotsCount) return null;
    if (slotDef.kind === 'action') return slotDef.toolId;
    if (slotDef.isOneClickCombo) return slotDef.toolId;
    const collected = slotDef.matchToolIds.find((id) => collectedBeltTools.includes(id));
    return collected ?? null;
  });

  const isSpikedShoesInHotbar =
    isQuickHotbarVisible && !isDevCalibrationOpen && (isQuickHotbarEtapa5 || isQuickHotbarEtapa3);
  const isNearFreshResinForSpikedPill =
    isQuickHotbarEtapa5 &&
    (spikedShoesAlertVisible ||
      (Boolean(prepState.isFloorEpoxyPoured) && !prepState.isStage3Complete));
  const isStage5CompletedCardOpen =
    !isCampaignOverlayOpen &&
    !isFreeSimConfigOpen &&
    !isBeforeAfterPhotoOpen &&
    gameplayViewMode !== 'first_person_application' &&
    !prepState.isWorkCompleted &&
    isStage5DoneNow;
  const isPotLifeFrozenForHud = isStage5DoneNow && !prepState.isWorkCompleted;
  const isPotLifeBadgeVisible =
    !prepState.isWorkCompleted &&
    (isPotLifeFrozenForHud ||
      (isPotLifeRelevantNow && (livePotLifeSec > 0 || Boolean(prepState.isFloorEpoxyPoured))));
  const isRedundantStage6Toast = (msg: string | null): boolean =>
    Boolean(
      isStage5CompletedCardOpen &&
        msg &&
        /Avançar Cura Final|Emitir Laudo|Etapa 5 conclu[ií]da/i.test(msg)
    );
  const isTouchVirtualHudVisible =
    showTouchHud &&
    isGameplayActiveForHotbar &&
    !isDevCalibrationOpen &&
    !isCampaignOverlayOpen &&
    !isDropMenuOpen &&
    !isPhoneOpen &&
    !isToolboxInspectOpen &&
    !isControlsSettingsOpen &&
    !isFreeSimConfigOpen &&
    !isBeforeAfterPhotoOpen &&
    !isBackExitConfirmOpen;
  // #endregion

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 select-none">
      {/* Persistent Three.js WebGL Viewport (dpr=[1, 2], antialias=true, powerPreference="high-performance") */}
      <SimulationViewport mountRef={mountRef} />

      {/* =====================================================================
          1. TELA INICIAL (MENU PRINCIPAL) & PORTFÓLIO 3D
         ===================================================================== */}
      <input
        ref={glbFileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={handleLoadPaulaoGlbFile}
      />
      {appMode === 'menu' && (
        TECNOPOXI_EDITION ? (
          <div
            data-testid="tecnopoxi-main-menu"
            className="fixed inset-0 z-50 flex flex-col items-center justify-between px-4 py-6 sm:py-10 bg-slate-950 text-slate-100 overflow-y-auto"
          >
            <img
              src="/assets/fachada_tecnopoxi.jpeg"
              alt="Fachada Tecnopoxi"
              className="pointer-events-none fixed inset-0 w-full h-full object-cover"
            />
            <div className="pointer-events-none fixed inset-0 bg-slate-950/70 backdrop-blur-[2px]" />

            <div className="relative z-10 w-full max-w-2xl flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-[11px] font-extrabold tracking-wide uppercase">
                <span>Box de Prática Tecnopoxi · 35 m²</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="tecnopoxi-settings-btn"
                  onClick={() => setIsTecnopoxiSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Configurações / Áudio</span>
                </button>
                <button
                  type="button"
                  data-testid="tecnopoxi-exit-btn"
                  onClick={() => setIsTecnopoxiExitConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-rose-950/70 border border-white/15 hover:border-rose-400/40 text-slate-300 hover:text-rose-200 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair</span>
                </button>
              </div>
            </div>

            <div className="relative z-10 w-full max-w-2xl my-auto py-8 flex flex-col items-center text-center space-y-6">
              <div className="px-4 py-2 rounded-2xl bg-white/95 shadow-lg border border-white/60 inline-flex items-center justify-center">
                <img
                  src="/assets/logo-tecnopoxi.jpg"
                  alt="Tecnopoxi"
                  className="h-10 sm:h-12 w-auto object-contain"
                />
              </div>
              <div className="space-y-2.5">
                <span className="inline-block px-3 py-1 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-bold uppercase tracking-wider">
                  {realismMode === 'guided'
                    ? 'Modo Guiado Escolar · Auto-Stop 2:1 Ativo'
                    : 'Modo Obra Real (Instrutor) · Precisão Manual'}
                </span>
                <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                  Paulão Epóxi 3D · Edição Treinamento Tecnopoxi
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
                  Ambiente homologado de treinamento técnico em oficina de 35 m²: preparação de substrato, balança 2:1, Double Potting, Pot Life e aplicação completa.
                </p>
              </div>

              <button
                type="button"
                data-testid="tecnopoxi-start-training-btn"
                onClick={() => runMenuZoomTransition(handleStartTecnopoxiTraining)}
                className="w-full max-w-xl py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-black text-sm sm:text-base tracking-wide shadow-[0_0_32px_rgba(34,211,238,0.35)] cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99]"
              >
                ▶ INICIAR TREINO PRÁTICO (MÓDULO 2:1 &amp; APLICAÇÃO)
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
                <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10">
                  {hasPartnerSchoolAccess ? '✅ Acesso Escola Parceira Ativo' : '🔒 Acesso Padrão'}
                </span>
                <button
                  type="button"
                  data-testid="tecnopoxi-instructor-realism-toggle"
                  onClick={() =>
                    handleChangeRealismMode(realismMode === 'guided' ? 'real_job' : 'guided')
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white cursor-pointer transition-colors"
                >
                  Instrutor: alternar para{' '}
                  <strong className="text-amber-300">
                    {realismMode === 'guided' ? 'Obra Real' : 'Modo Guiado'}
                  </strong>
                </button>
              </div>
            </div>

            <div className="relative z-10 text-[11px] text-slate-400 text-center">
              Edição Dedicada Treinamento Tecnopoxi · Sistema EpóxiPro 3D
            </div>

            {isTecnopoxiSettingsOpen && (
              <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-white/15 p-5 space-y-4 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-extrabold text-white">
                      Configurações &amp; Áudio · Tecnopoxi
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsTecnopoxiSettingsOpen(false)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                      aria-label="Fechar configurações"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-white/10">
                      <span className="font-semibold text-slate-200">Áudio Geral</span>
                      <button
                        type="button"
                        onClick={handleToggleAppAudio}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 font-bold cursor-pointer"
                      >
                        {isAppAudioMuted ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                            <span>Mudo</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Ativo</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/70 border border-white/10 space-y-2">
                      <span className="font-semibold text-slate-200 block">Qualidade Gráfica</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['high', 'medium', 'low'] as GraphicsQualityPreset[]).map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handleChangeGraphicsQuality(preset)}
                            className={`py-1.5 rounded-lg border font-bold cursor-pointer ${
                              graphicsQuality === preset
                                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                                : 'bg-slate-900 border-white/10 text-slate-300'
                            }`}
                          >
                            {preset === 'high' ? 'Alta' : preset === 'medium' ? 'Média' : 'Baixa'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/70 border border-white/10 space-y-2">
                      <span className="font-semibold text-slate-200 block">
                        Código de Turma (Validação Offline)
                      </span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={tecnopoxiClassCodeInput}
                          onChange={(e) => setTecnopoxiClassCodeInput(e.target.value)}
                          placeholder="Ex: TECNO-1912"
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-white placeholder:text-slate-500 uppercase"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const result = validateTecnopoxiClassCode(tecnopoxiClassCodeInput);
                            if (result.valid) {
                              setHasPartnerSchoolAccess(true);
                              setIsProUnlocked(true);
                              setTecnopoxiClassCodeFeedback({
                                valid: true,
                                text: `Turma ${result.code} validada com sucesso!`,
                              });
                            } else {
                              setTecnopoxiClassCodeFeedback({
                                valid: false,
                                text: result.message || 'Código inválido',
                              });
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold cursor-pointer"
                        >
                          Validar
                        </button>
                      </div>
                      {tecnopoxiClassCodeFeedback && (
                        <p
                          className={`text-[11px] font-semibold ${
                            tecnopoxiClassCodeFeedback.valid
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {tecnopoxiClassCodeFeedback.text}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isTecnopoxiExitConfirmOpen && (
              <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-white/15 p-5 space-y-4 shadow-2xl text-center">
                  <h2 className="text-sm font-extrabold text-white">Encerrar Treinamento?</h2>
                  <p className="text-xs text-slate-300">
                    Deseja sair da sessão atual da Edição Treinamento Tecnopoxi?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsTecnopoxiExitConfirmOpen(false)}
                      className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsTecnopoxiExitConfirmOpen(false);
                        setIsTecnopoxiSessionExited(true);
                      }}
                      className="flex-1 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Sair
                    </button>
                  </div>
                </div>
              </div>
            )}

            {isTecnopoxiSessionExited && (
              <div className="fixed inset-0 z-[130] bg-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-4">
                <h2 className="text-lg font-black text-white">Sessão Encerrada</h2>
                <p className="text-xs text-slate-400">
                  Treinamento Tecnopoxi finalizado com segurança.
                </p>
                <button
                  type="button"
                  onClick={() => setIsTecnopoxiSessionExited(false)}
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Voltar ao Menu Tecnopoxi
                </button>
              </div>
            )}
          </div>
        ) : (
        <div
          className="contents"
          ref={(el) => {
            if (!el) return;
            const footerSpan = el.querySelector('footer span');
            if (footerSpan && footerSpan.textContent?.includes('(11) 92510-2051') && !footerSpan.querySelector('.whitespace-nowrap')) {
              footerSpan.innerHTML =
                'Desenvolvido por Paulo Roberto · Consultor e Aplicador Profissional · <span class="whitespace-nowrap">(11) 92510-2051</span>';
            }
          }}
        >
          <MainMenuScreen
            onSelectSandbox={() => runMenuZoomTransition(handleEnterSandbox)}
            onSelectCampaign={() => runMenuZoomTransition(handleEnterCampaign)}
            onSelectPortfolio={() => runMenuZoomTransition(handleEnterPortfolio)}
            graphicsQuality={graphicsQuality}
            onChangeGraphicsQuality={handleChangeGraphicsQuality}
            loadedPaulaoGlbName={loadedPaulaoGlbName}
            isLoadingPaulaoGlb={isLoadingPaulaoGlb}
            onSelectPaulaoGlb={() => glbFileInputRef.current?.click()}
          />
        </div>
        )
      )}

      {/* #region Showroom / Catalogo (PortfolioShowcaseBar) Suspense */}
      {!TECNOPOXI_EDITION && appMode === 'portfolio' && (
        <>
          <React.Suspense fallback={null}>
            <PortfolioShowcaseBar
              selectedFinish={portfolioFinish}
              selectedWall={portfolioWall}
              areaM2={portfolioAreaM2}
              environmentLabel={
                SHOWROOM_ROOM_PRESETS.find((r) => r.id === showroomState.roomPreset)?.label ??
                ENVIRONMENTS_MAP.living_room.shortLabel
              }
              viewMode={portfolioViewMode}
              onChangeViewMode={(nextMode) => {
                setPortfolioViewMode(nextMode);
                (
                  engineRef.current as
                    | (SceneEngine & { setPortfolioViewMode?: (mode: PortfolioViewMode) => void })
                    | null
                )?.setPortfolioViewMode?.(nextMode);
              }}
              photoPresetId={portfolioPhotoPresetId}
              onChangePhotoPreset={(nextPresetId) => {
                setPortfolioPhotoPresetId(nextPresetId);
                (
                  engineRef.current as
                    | (SceneEngine & { setPortfolioPhotoPreset?: (id: string) => void })
                    | null
                )?.setPortfolioPhotoPreset?.(nextPresetId);
              }}
              splitRatio={portfolioSplitRatio}
              activeCameraPreset={portfolioCameraPreset}
              roomPreset={showroomState.roomPreset}
              lightingPreset={showroomState.lightingPreset}
              glossLevel={showroomState.glossLevel}
              floorUpload={showroomState.floorUpload}
              wallUpload={showroomState.wallUpload}
              isHudHidden={isPortfolioHudHidden}
              onToggleHudHidden={() => setIsPortfolioHudHidden((prev) => !prev)}
              onCapturePhoto={handleCapturePortfolioPhoto}
              onSelectRoomPreset={handleSelectPortfolioRoomPreset}
              onSelectLightingPreset={handleSelectPortfolioLightingPreset}
              onChangeGlossLevel={handleChangePortfolioGlossLevel}
              onUpdateCustomUpload={handleUpdatePortfolioCustomUpload}
              onClearCustomUpload={handleClearPortfolioCustomUpload}
              onSelectFinish={(finish) => {
                setPortfolioFinish(finish);
                engineRef.current?.setPortfolioFinish(finish);
              }}
              onSelectWall={(wall) => {
                setPortfolioWall(wall);
                engineRef.current?.setPortfolioWall(wall);
              }}
              onChangeAreaM2={(nextArea) => setPortfolioAreaM2(nextArea)}
              onChangeSplitRatio={(ratio) => {
                setPortfolioSplitRatio(ratio);
                engineRef.current?.setPortfolioSplitRatio(ratio);
              }}
              onSelectCameraPreset={(preset) => {
                setPortfolioCameraPreset(preset);
                engineRef.current?.setPortfolioCameraPreset(preset);
              }}
              isNight={isNight}
              onSetNightMode={handleSetNightMode}
              onApplyInSandbox={(finish, wall) => {
                const matchedFinish =
                  PORCELAIN_FINISHES.find((f) => f.id === finish.id) || PORCELAIN_FINISHES[0];
                const matchedWall =
                  WALL_FINISHES.find((w) => w.id === wall.id) || WALL_FINISHES[0];
                const targetEnv = showroomState.roomPreset as EnvironmentId;
                runMenuZoomTransition(() => {
                  handleEnterSandbox();
                  // #region Free Sim Direct Apply From Showroom
                  setIsFreeSimConfigOpen(false);
                  setFreeSimRoomId('classic_loft');
                  setFreeSimSubstrate(undefined);
                  // #endregion
                  setActiveEnvironment(targetEnv);
                  engineRef.current?.setEnvironment(targetEnv);
                  setAreaM2(portfolioAreaM2);
                  setCurrentFinish(matchedFinish);
                  setCurrentWall(matchedWall);
                  setIsWallPorcelainEnabled(false);
                  engineRef.current?.setFinish(matchedFinish);
                  engineRef.current?.setWall(matchedWall);
                  // Transfere também qualquer imagem 3D personalizada enviada por upload no Showroom (Piso 3D e Parede 3D)
                  engineRef.current?.setSandboxCustomTexture('floor', showroomState.floorUpload);
                  engineRef.current?.setSandboxCustomTexture('wall', showroomState.wallUpload);
                });
              }}
              onBackToMenu={handleReturnToMainMenu}
            />
          </React.Suspense>
        {/* #region Showroom Consumed Materials & EPIs Breakdown Card */}
        {!isPortfolioHudHidden && (
          <div
            data-testid="showroom-consumed-materials-overlay"
            className="fixed bottom-3 left-3 z-40 max-w-[400px] w-[calc(100vw-24px)] pointer-events-auto"
          >
            <ConsumedMaterialsBreakdownCard
              areaM2={portfolioAreaM2}
              defaultExpanded={false}
              variant="floating"
            />
          </div>
        )}
        {/* #endregion */}
      </>
      )}

      {/* =====================================================================
          2. MODO SIMULADOR LIVRE (SANDBOX)
          - Ativa Controle de Obras, Clima Dinâmico, Dia/Noite, Antes/Depois (50/50),
            Orçamento Instantâneo Completo e todas as 13 Cores de Porcelanato liberadas!
         ===================================================================== */}
      {appMode === 'sandbox' && (
        <>
          {gameplayViewMode !== 'first_person_application' &&
            !isFreeSimConfigOpen &&
            !isBeforeAfterPhotoOpen && (
            <BeforeAfterSlider
              splitRatio={splitRatio}
              onSplitChange={handleSplitChange}
              activeSubstrate={activeSubstrate}
              measurementMode={measurementMode}
              measuredDistance={measuredDistance}
              targetDistance={targetDistance}
              topNotificationText={
                isRedundantStage6Toast(topNotificationText) ? null : topNotificationText
              }
              onDismissTopNotification={handleDismissTopNotification}
              dinheiro={dinheiro}
              experiencia={experiencia}
              nivelProfissional={nivelProfissional}
              tituloProfissional={tituloProfissional}
              activeToolsCount={activeToolsCount}
              defectState={currentDefectState}
              contractInProgress={contractInProgress}
              onStartNewContract={handleStartNewContract}
              onFinishContract={handleFinishContract}
              onPanoramicView={() => engineRef.current?.panoramicView()}
              onBackToMenu={handleReturnToMainMenu}
              isRoomCleared={isRoomCleared}
              onToggleClearRoom={handleToggleClearRoom}
            />
          )}


          {isSimActive && (
            <SimulationHUD
              currentStep={simStepIdx + 1}
              onSelectStep={(stepNum) => {
                const idx = stepNum - 1;
                setSimStepIdx(idx);
                applySimStep(idx);
              }}
              onExecuteStep={() => applySimStep(simStepIdx)}
              onClose={() => {
                setIsSimActive(false);
                setIsSimPlaying(false);
              }}
            />
          )}
        </>
      )}

      {/* =====================================================================
          3. MODO CAMPANHA v2 (CARREIRA DO PAULÃO — PRÓLOGO, ESCRITÓRIO, 5 OBRAS & LOJA)
         ===================================================================== */}
      {!TECNOPOXI_EDITION && appMode === 'campaign' && (
        <>
          {/* #region Campaign Prologue Modal Suspense */}
          {campaignPhase === 'prologue' && (
            <React.Suspense fallback={null}>
              <CampaignPrologueModal
                onComplete={handleFinishOrSkipPrologue}
                onSkip={handleFinishOrSkipPrologue}
              />
            </React.Suspense>
          )}
          {/* #endregion */}

          {/* #region Campaign Career Hub Suspense */}
          {campaignPhase === 'hub' && (
            <div className="contents" ref={campaignHubSlotWrapperRef}>
              <React.Suspense fallback={null}>
                <CampaignCareerHub
                  careerState={campaignCareer}
                  activeJobContractId={campaignCareer.activeContractId}
                  onAcceptContract={handleAcceptCampaignV2Contract}
                  onResumeActiveJob={() => setCampaignPhase('in_job')}
                  onBuyUpgrade={handleBuyCampaignV2Upgrade}
                  onReplayPrologue={() => setCampaignPhase('prologue')}
                  onResetCareer={handleResetCampaignV2Career}
                  onBackToMainMenu={handleReturnToMainMenu}
                />
              </React.Suspense>
              {campaignHubRealismSlotEl &&
                createPortal(renderRealismModeSelector('campaign'), campaignHubRealismSlotEl)}
            </div>
          )}
          {/* #endregion */}

          {campaignPhase === 'in_job' && !isDropMenuOpen && !isPhoneOpen && (
            <CampaignJobChecklistHud
              contract={activeCampaignContractV2}
              prepState={prepState}
              unlockedUpgradeIds={campaignCareer.unlockedUpgradeIds}
              onDeliverJob={handleDeliverCampaignV2Job}
              onOpenCareerOffice={() => setCampaignPhase('hub')}
              onOpenPaulaoPhone={() => {
                setIsPhoneOpen(true);
                engineRef.current?.setPhoneConsultationActive(true);
              }}
              hasPendingDoorDelivery={Boolean(prepState.hasPendingDoorDelivery)}
              belowPillSlot={
                !isToolboxInspectOpen &&
                !isFreeSimConfigOpen &&
                !isBeforeAfterPhotoOpen ? (
                  <ChemistryTelemetryHud
                    prepState={prepState}
                    activeSubstrate={activeSubstrate}
                    tecnopoxiPotLifeSec={liveTecnopoxiPotLifeSec}
                    liveDosingKg={liveDosingKg}
                    currentStageNumber={guidedNextStep.stageNumber}
                  />
                ) : null
              }
            />
          )}

          {campaignPhase === 'report' && campaignDeliveryEval && (() => {
            const deliveredContract = getCampaignContractById(campaignDeliveryEval.contractId);
            const nextContractId = campaignDerivedStats.nextContractId;
            const nextContract = nextContractId ? getCampaignContractById(nextContractId) : null;
            const canStartNext = Boolean(
              campaignDeliveryEval.passed &&
                nextContract &&
                canAcceptContract(campaignCareer, nextContract).allowed
            );
            return (
              <>
                {/* #region Campaign Delivery Report Modal Suspense */}
                <React.Suspense fallback={null}>
                  <CampaignDeliveryReportModal
                    evaluation={campaignDeliveryEval}
                    updatedCashBRL={campaignCareer.cashBRL}
                    updatedReputationStars={campaignDerivedStats.reputationStars}
                    updatedTier={campaignDerivedStats.tier}
                    hasNextContractAvailable={canStartNext}
                    onBackToOffice={() => {
                      setCampaignDeliveryEval(null);
                      setCampaignPhase('hub');
                    }}
                    onRetryContract={() => handleAcceptCampaignV2Contract(deliveredContract)}
                    onStartNextContract={
                      canStartNext && nextContract
                        ? () => handleAcceptCampaignV2Contract(nextContract)
                        : undefined
                    }
                  />
                </React.Suspense>
                {/* #endregion */}
                {/* #region Before/After Photo Campaign Report Button */}
                {!isBeforeAfterPhotoOpen && realismMode === 'real_job' && (
                  <div
                    data-testid="campaign-laudo-real-job-seal"
                    className="fixed top-3 left-3 z-[116] px-3 py-1.5 rounded-xl bg-amber-950/90 border border-amber-400/65 text-amber-200 text-[11px] font-extrabold tracking-wide shadow-2xl flex items-center gap-1.5 pointer-events-none select-none"
                  >
                    <span aria-hidden="true">🏅</span>
                    <span>Mestre Epóxi · Obra Real (+15%)</span>
                  </div>
                )}
                {!isBeforeAfterPhotoOpen && (
                  <button
                    type="button"
                    data-testid="campaign-report-before-after-photo-btn"
                    onClick={handleOpenBeforeAfterPhotoModal}
                    className="fixed top-3 right-3 z-[116] min-h-[48px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-2xl flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>Foto Antes/Depois</span>
                  </button>
                )}
                {/* #endregion */}
              </>
            );
          })()}
        </>
      )}

      {appMode === 'sandbox' &&
        Boolean(wallAppState?.enabled || floorWallpaperState?.enabled) &&
        !isDropMenuOpen &&
        !isPhoneOpen &&
        !isToolboxInspectOpen &&
        !isFreeSimConfigOpen &&
        !isBeforeAfterPhotoOpen && (
          <SurfaceCoatingsHud
            wallState={wallAppState}
            floorState={floorWallpaperState}
            onSetWallModeEnabled={(enabled) => {
              if (enabled) {
                engineRef.current?.setFloorWallpaperModeEnabled(false);
              }
              engineRef.current?.setWallModeEnabled(enabled);
            }}
            onUpdateWallConfig={(partial: Partial<WallApplicationConfig>) =>
              engineRef.current?.setWallAppConfig(partial)
            }
            onSelectWall={(wallId: WallSideId | null) =>
              engineRef.current?.selectWallById(wallId)
            }
            onResetWall={() => engineRef.current?.resetSelectedWall()}
            onApplyWallQuickStep={() => engineRef.current?.applyWallQuickStep()}
            onSetFloorModeEnabled={(enabled) => {
              if (enabled) {
                engineRef.current?.setWallModeEnabled(false);
              }
              engineRef.current?.setFloorWallpaperModeEnabled(enabled);
            }}
            onUpdateFloorConfig={(partial: Partial<FloorWallpaperConfig>) =>
              engineRef.current?.setFloorWallpaperConfig(partial)
            }
            onRotateFloorCustom90={() => engineRef.current?.rotateFloorWallpaperCustom90()}
            onUploadFloorCustomImage={(file: File) =>
              engineRef.current?.loadFloorWallpaperCustomImage(file)
            }
            onResetFloor={() => engineRef.current?.resetActiveFloorWallpaper()}
            onApplyFloorQuickStep={() => engineRef.current?.applyFloorWallpaperQuickStep()}
          />
        )}

      {(appMode === 'sandbox' || (appMode === 'campaign' && campaignPhase === 'in_job')) &&
        !isDropMenuOpen &&
        !isPhoneOpen &&
        !isToolboxInspectOpen &&
        !isFreeSimConfigOpen &&
        !isBeforeAfterPhotoOpen && (
          <DeliveryZoneSelectionHud
            state={deliveryZoneSelectionState}
            onSelectZone={(zoneId: DeliveryDropZoneId) => {
              engineRef.current?.selectDeliveryDropZone(zoneId);
            }}
            onHoverZone={(zoneId: DeliveryDropZoneId | null) => {
              engineRef.current?.setHoveredDeliveryDropZone(zoneId);
            }}
          />
        )}

      {/* HUD de Atalho Menu Principal [ESC] e Sprite 2D das Mãos no Modo Aplicação (Sem botões de Modo Diálogo/Aplicação) */}
      {appMode !== 'menu' && appMode !== 'portfolio' && (
        <>
          {/* Dica discreta ao desbloquear mouse em 1ª Pessoa (sem ponto ou mira central visível) */}
          {isFirstPersonHudActive && !isPointerLocked && !isDropMenuOpen && !isPhoneOpen && !isToolboxInspectOpen && !isCampaignOverlayOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen && (
            <div
              data-testid="first-person-reticle"
              className={`fixed ${isQuickHotbarVisible ? 'bottom-[78px]' : 'bottom-14'} left-1/2 -translate-x-1/2 z-30 pointer-events-none px-2.5 py-1 rounded-lg bg-slate-950/75 border border-white/15 text-[10.5px] font-medium text-slate-200/95 shadow-md`}
            >
              Clique na tela para olhar com o mouse · ESC libera
            </div>
          )}

          {/* Backdrop de Pausa quando o Menu da Gota estiver aberto */}
          {isDropMenuOpen && !isCampaignOverlayOpen && !isBeforeAfterPhotoOpen && (
            <div
              data-testid="pause-backdrop"
              onClick={() => setIsDropMenuOpen(false)}
              className="fixed inset-0 z-[75] bg-slate-950/55 backdrop-blur-[2px] pointer-events-auto"
              aria-hidden="true"
            />
          )}

          {/* #region Streamlined Pause Panel (OBRA PAUSADA) */}
          {isDropMenuOpen &&
            !isCampaignOverlayOpen &&
            !isFreeSimConfigOpen &&
            !isBeforeAfterPhotoOpen && (
              <div
                data-testid="porcelanato-menu"
                className="fixed top-12 left-4 right-4 sm:right-auto sm:w-[364px] z-[80] epoxi-glass-panel rounded-2xl overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.85)] border border-white/15 select-none pointer-events-auto animate-in fade-in zoom-in-95 duration-150"
              >
                {/* Cabeçalho Limpo: OBRA PAUSADA sem corte de texto */}
                <div className="px-4 py-3 bg-white/[0.04] border-b border-white/10">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="font-epoxi-display text-sm font-black tracking-[0.14em] uppercase text-white flex items-center gap-1.5 leading-none">
                        <span>EPOXI PRO</span>
                        <span className="text-[#00A2FF]">3D</span>
                      </div>
                      <p className="text-[11px] font-black tracking-[0.14em] uppercase text-[#D4AF37] mt-1.5 leading-none">
                        OBRA PAUSADA
                      </p>
                    </div>

                    <button
                      type="button"
                      data-testid="toggle-porcelanato-menu-btn"
                      onClick={() => setIsDropMenuOpen(false)}
                      className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white border border-white/10 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                      title="Retomar Obra"
                      aria-label="Retomar Obra"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Tag discreta do ambiente atual logo abaixo */}
                  <div className="mt-2.5 pt-2 border-t border-white/[0.07] flex items-center gap-2 text-[11px] text-slate-200">
                    <Home className="w-3.5 h-3.5 text-[#00A2FF] shrink-0" />
                    <span className="text-slate-400 font-medium">Ambiente:</span>
                    <span className="font-bold text-white truncate">
                      {ENVIRONMENTS_MAP[activeEnvironment]?.name ?? 'Sala Ampliada'} ({areaM2} m²)
                    </span>
                  </div>
                </div>

                {/* Corpo de Ações Diretas (Sem rolagem longa e sem duplicações) */}
                <div className="p-3.5 space-y-2.5 text-xs">
                  {/* 1. RETOMAR OBRA (Botão verde principal no topo) */}
                  <button
                    type="button"
                    data-testid="resume-work-btn"
                    onClick={() => setIsDropMenuOpen(false)}
                    className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-black text-xs tracking-wide uppercase flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-950/40"
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span>Retomar Obra</span>
                  </button>

                  {/* 2. Card Especificação Ativa + Botão Showroom, Catálogo & Orçamento */}
                  {!TECNOPOXI_EDITION && (
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400 font-medium">Especificação Ativa</span>
                      <span className="text-[#00A2FF] font-semibold">Showroom</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-200">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: currentFinish.swatch }}
                      />
                      <span className="font-semibold text-white truncate">{currentFinish.name}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-300 truncate">{currentWall.name}</span>
                    </div>
                    <button
                      type="button"
                      data-testid="sandbox-open-portfolio-showroom-btn"
                      onClick={() => {
                        setIsDropMenuOpen(false);
                        handleEnterPortfolio();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#00A2FF] hover:bg-[#1bb0ff] text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Abrir Showroom, Catálogo &amp; Orçamento</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                  )}

                  {/* 3. REINICIAR ESTA OBRA */}
                  <button
                    type="button"
                    data-testid="pause-restart-work-btn"
                    onClick={() => {
                      setIsDropMenuOpen(false);
                      handleResetRoomClean();
                      showToast('🔄 Obra reiniciada com sucesso!');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/40 text-[11px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                    <span>Reiniciar Esta Obra</span>
                  </button>

                  {/* 4. CONFIGURAR NOVA OBRA (oculto na Edição Tecnopoxi; instrutor recebe alternância discreta de realismo) */}
                  {TECNOPOXI_EDITION ? (
                    <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-300 font-semibold">Modo Instrutor</span>
                      <button
                        type="button"
                        data-testid="pause-tecnopoxi-realism-toggle"
                        onClick={() =>
                          handleChangeRealismMode(realismMode === 'guided' ? 'real_job' : 'guided')
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-cyan-200 font-bold cursor-pointer"
                      >
                        {realismMode === 'guided' ? 'Guiado (Padrão)' : 'Obra Real'}
                      </button>
                    </div>
                  ) : appMode === 'sandbox' ? (
                    <button
                      type="button"
                      data-testid="free-sim-config-toggle-btn"
                      onClick={() => {
                        setIsDropMenuOpen(false);
                        handleOpenFreeSimConfig();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-400/40 text-[11px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Building2 className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
                      <span>Configurar Nova Obra (Ambiente &amp; Substrato)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="pause-open-campaign-office-btn"
                      onClick={() => {
                        setIsDropMenuOpen(false);
                        setCampaignPhase('hub');
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-400/50 text-[11px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Briefcase className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                      <span>Abrir Escritório da Campanha</span>
                    </button>
                  )}

                  {/* 5. MODO FOTO (ANTES / DEPOIS) e CONTROLES / AJUSTES */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="pause-before-after-photo-btn"
                      onClick={() => {
                        setIsDropMenuOpen(false);
                        handleOpenBeforeAfterPhotoModal();
                      }}
                      className="py-2 px-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 hover:text-white border border-white/10 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer truncate"
                    >
                      <Camera className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
                      <span className="truncate">Modo Foto</span>
                    </button>

                    <button
                      type="button"
                      data-testid="controls-settings-toggle-btn"
                      onClick={() => {
                        setIsDropMenuOpen(false);
                        setIsControlsSettingsOpen(true);
                      }}
                      className="py-2 px-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 hover:text-white border border-white/10 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer truncate"
                    >
                      <Sliders className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                      <span className="truncate">Controles</span>
                    </button>
                  </div>

                  {/* 6. SAIR PARA O MENU */}
                  <button
                    type="button"
                    data-testid="pause-back-to-menu-btn"
                    onClick={() => {
                      setIsDropMenuOpen(false);
                      handleReturnToMainMenu();
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/40 text-[11px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0 text-rose-300" />
                    <span>Sair para o Menu</span>
                  </button>
                </div>
              </div>
            )}
          {/* #endregion */}

          {/* Controles Minimalistas e Reativos no Canto Superior Direito (HUD limpo sem joelheira/substrato fixos) */}
          {!isCampaignOverlayOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen && (() => {
            const b2State = prepState.bucket2State ?? 'vazio';
            const s2Done = Boolean(prepState.isStage2Complete || b2State === 'misturado_pronto');
            const s3Poured = Boolean(prepState.isFloorEpoxyPoured);
            const s3Leveling = Boolean(prepState.isBatchLevelingSpreadDone || prepState.isResinSpread);
            const s3Spread = Boolean(prepState.isResinSpread);
            const s3Bubbles = Boolean(prepState.isBubblesPopped);
            const s3Heat = Boolean(prepState.isHeatGunFinished);
            const s3Done = Boolean(prepState.isStage3Complete || (s3Spread && s3Bubbles && s3Heat));

            const tipPosClass = appMode === 'campaign' ? 'right-[328px]' : 'right-3';

            return (
              <div className={`fixed z-[60] top-3 ${tipPosClass} pointer-events-auto flex flex-col items-end`}>
                <div className="flex items-center gap-2" data-testid="top-right-minimal-controls">
                  {/* Vinheta temporária discreta de poeira/respingo nos olhos sem Óculos de Proteção (não bloqueia a obra) */}
                  {prepState.eyeIrritationActive && !isSafetyGlassesEquipped && (
                    <>
                      <div
                        data-testid="eye-irritation-vignette"
                        className="fixed inset-0 pointer-events-none z-[52] transition-opacity duration-300 shadow-[inset_0_0_90px_24px_rgba(245,158,11,0.28)] backdrop-blur-[1.2px]"
                      />
                      <button
                        type="button"
                        data-testid="safety-glasses-contextual-alert"
                        onClick={() => handleEquipWorkstationTool('safety_glasses')}
                        className="px-2.5 py-1.5 rounded-full bg-amber-950/90 hover:bg-amber-900/95 border border-amber-400/75 text-amber-200 text-[11px] font-bold shadow-lg backdrop-blur-md flex items-center gap-1.5 select-none transition-all cursor-pointer animate-pulse"
                        title="Poeira ou respingo sem Óculos de Proteção — clique para equipar o EPI"
                      >
                        <span>🥽</span>
                        <span>Poeira nos olhos — Equipar Óculos</span>
                      </button>
                    </>
                  )}

                  {/* Alerta contextual discreto de joelhos doendo — aparece apenas após tempo contínuo ajoelhado sem joelheira */}
                  {prepState.kneePainActive && !isKneePadsEquipped && (
                    <button
                      type="button"
                      data-testid="knee-pain-contextual-alert"
                      onClick={() => handleEquipWorkstationTool('knee_pads')}
                      className="px-2.5 py-1.5 rounded-full bg-amber-950/90 hover:bg-amber-900/95 border border-amber-400/75 text-amber-200 text-[11px] font-bold shadow-lg backdrop-blur-md flex items-center gap-1.5 select-none transition-all cursor-pointer animate-pulse"
                      title="Joelhos doendo por trabalhar ajoelhado sem proteção — clique para equipar a joelheira"
                    >
                      <span>🦵</span>
                      <span>Joelhos doendo — Pegar Joelheira</span>
                    </button>
                  )}

                  {isSpikedShoesEquipped && !isSpikedShoesInHotbar && (
                    <div
                      data-testid="spiked-shoes-hud-badge"
                      className="px-2.5 py-1 rounded-full bg-slate-950/90 border border-emerald-400/60 text-emerald-300 text-[11px] font-bold shadow-lg flex items-center gap-1.5 select-none"
                      title="EPI Sapato Prego equipado nos pés (slot independente)"
                    >
                      <span>🥾</span>
                      <span>Sapato Prego: CALÇADO</span>
                    </div>
                  )}

                  {prepState.canStoreOnLowerShelf && equippedTool !== 'pressure_washer' && (
                    <div
                      className={`fixed ${isQuickHotbarVisible ? 'bottom-[78px]' : 'bottom-4'} left-1/2 -translate-x-1/2 z-[65] pointer-events-auto`}
                    >
                      <button
                        type="button"
                        data-testid="store-lower-shelf-btn"
                        onClick={() => {
                          if (engineRef.current?.storeHeldItemOnLowerShelf()) {
                            setPrepState(engineRef.current.getPreparationState());
                          }
                        }}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950/95 hover:bg-slate-900 border border-amber-400/60 text-amber-200 text-xs font-bold shadow-xl transition-transform hover:scale-[1.02] cursor-pointer select-none"
                      >
                        <span>🪵</span>
                        <span>
                          Guardar {prepState.lowerShelfTargetLabel ?? 'Item'} na Prateleira Inferior
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold">
                          B
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Indicador minimalista e translúcido da Vapo — visível exclusivamente com a Lavadora Vapo equipada */}
                  {equippedTool === 'pressure_washer' && (() => {
                    const activePressure: VapoPressureMode = prepState.vapoPressureMode ?? 'medium';
                    const activeNozzle: VapoNozzleAngle = prepState.vapoNozzleAngleDeg ?? 25;
                    const nozzleMeta: Record<
                      VapoNozzleAngle,
                      { short: string; tip: string; accent: string }
                    > = {
                      0: {
                        short: 'Turbo',
                        tip: 'Bico 0° Turbo/Fino — jato concentrado para manchas pesadas (R ou Botão Direito)',
                        accent: 'text-amber-300',
                      },
                      25: {
                        short: 'Médio',
                        tip: 'Bico 25° Médio — equilíbrio entre área e força (R ou Botão Direito)',
                        accent: 'text-cyan-300',
                      },
                      45: {
                        short: 'Leque',
                        tip: 'Bico 45° Leque Aberto — enxágue rápido de área larga (R ou Botão Direito)',
                        accent: 'text-sky-300',
                      },
                    };
                    const pressureLevelNum =
                      activePressure === 'low' ? 1 : activePressure === 'high' ? 3 : 2;
                    const pressureLabel =
                      activePressure === 'low'
                        ? 'Baixa'
                        : activePressure === 'high'
                          ? 'Alta'
                          : 'Média';
                    const dotActiveColor =
                      activePressure === 'high'
                        ? 'bg-amber-400'
                        : activePressure === 'medium'
                          ? 'bg-cyan-400'
                          : 'bg-sky-300';
                    const nInfo = nozzleMeta[activeNozzle];

                    return (
                      <div
                        data-testid="vapo-pressure-contextual-hud"
                        className={`fixed ${isQuickHotbarVisible ? 'bottom-[78px]' : 'bottom-4'} left-1/2 -translate-x-1/2 z-[65] pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 shadow-lg select-none`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.cycleVapoNozzleAngle();
                          }}
                          title={nInfo.tip}
                          className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                            className={nInfo.accent}
                          >
                            <circle cx="8" cy="13" r="1.4" fill="currentColor" />
                            {activeNozzle === 0 ? (
                              <path
                                d="M8 11.2V2.2M6.7 4.4L8 2.2L9.3 4.4"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            ) : activeNozzle === 25 ? (
                              <path
                                d="M8 11.2L4.8 3.2M8 11.2V2.6M8 11.2L11.2 3.2"
                                stroke="currentColor"
                                strokeWidth="1.45"
                                strokeLinecap="round"
                              />
                            ) : (
                              <path
                                d="M8 11.2L2.2 4.4M8 11.2L5.3 2.9M8 11.2L10.7 2.9M8 11.2L13.8 4.4"
                                stroke="currentColor"
                                strokeWidth="1.35"
                                strokeLinecap="round"
                              />
                            )}
                          </svg>
                          <span className={`font-mono text-xs font-bold tabular-nums ${nInfo.accent}`}>
                            {activeNozzle}°
                          </span>
                          <span className="text-[11px] font-medium text-slate-200">
                            {nInfo.short}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            [R]
                          </span>
                        </button>

                        <div className="h-4 w-px bg-white/15" />

                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.cycleVapoPressureMode();
                          }}
                          title="Força / Pressão do Jato — use Scroll do Mouse, [ / ] ou clique para alternar"
                          className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <div className="flex items-end gap-0.5 h-3" aria-hidden="true">
                            {[1, 2, 3].map((lvl) => (
                              <span
                                key={lvl}
                                className={`w-1 rounded-xs transition-colors ${
                                  lvl === 1 ? 'h-1.5' : lvl === 2 ? 'h-2.5' : 'h-3'
                                } ${lvl <= pressureLevelNum ? dotActiveColor : 'bg-white/20'}`}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-semibold text-slate-100 w-10 text-left">
                            {pressureLabel}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Scroll
                          </span>
                        </button>
                      </div>
                    );
                  })()}

                  {/* Feedback sutil de umidade e sujeira no Paulão — aparece apenas acima de 30% */}
                  {(() => {
                    const wet01 = prepState.paulaoWetness ?? 0;
                    const dirt01 = prepState.paulaoDirtiness ?? 0;
                    const resin01 = prepState.paulaoResinDirt ?? 0;
                    const combinedDirt01 = Math.max(dirt01, resin01);
                    const showWet = wet01 > 0.30;
                    const showDirt = combinedDirt01 > 0.30;
                    if (!showWet && !showDirt) return null;
                    const wetPct = Math.round(wet01 * 100);
                    const dirtPct = Math.round(combinedDirt01 * 100);
                    return (
                      <div
                        data-testid="paulao-body-condition-icons"
                        className="fixed bottom-4 left-4 z-[64] pointer-events-auto flex items-center gap-1.5 select-none"
                      >
                        {showWet && (
                          <div
                            title={`Paulão molhado (${wetPct}%) — seca naturalmente`}
                            className="w-8 h-8 rounded-lg bg-slate-950/70 backdrop-blur-md border border-sky-400/35 text-sky-300 flex items-center justify-center shadow-md"
                            style={{ opacity: Math.min(1, 0.55 + wet01 * 0.45) }}
                          >
                            <Droplets className="w-4 h-4" />
                          </div>
                        )}
                        {showDirt && (
                          <button
                            type="button"
                            onClick={() => {
                              engineRef.current?.rinsePaulao();
                            }}
                            title={
                              resin01 > dirt01
                                ? `Respingos de resina (${dirtPct}%) — clique para enxaguar botas`
                                : `Paulão sujo (${dirtPct}%) — clique para enxaguar botas`
                            }
                            aria-label="Enxaguar botas do Paulão"
                            className="w-8 h-8 rounded-lg bg-slate-950/70 hover:bg-slate-900/90 backdrop-blur-md border border-amber-500/40 text-amber-300 flex items-center justify-center shadow-md transition-colors cursor-pointer"
                            style={{ opacity: Math.min(1, 0.58 + combinedDirt01 * 0.42) }}
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 16 16"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path d="M8.4 2.2c.6 1.7 2.2 2.4 3.5 3.6 1.2 1.1 1.6 2.9.8 4.4-.9 1.6-2.9 2.5-4.8 2.3-2-.2-3.9-1.5-4.3-3.4-.4-1.8.6-3.5 2-4.6C6.7 3.7 7.8 3.2 8.4 2.2z" />
                              <circle cx="12.8" cy="3.8" r="1.1" />
                              <circle cx="3.3" cy="11.8" r="0.9" />
                            </svg>
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {prepState.hasMixingActivity && (
                    <button
                      type="button"
                      data-testid="reset-mixture-test-btn"
                      onClick={() => {
                        engineRef.current?.resetMixingBucketTestMode();
                        if (engineRef.current) {
                          setPrepState(engineRef.current.getPreparationState());
                        }
                      }}
                      className="w-9 h-9 rounded-full bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-base flex items-center justify-center shadow-lg border border-amber-300 backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
                      title="Refazer Mistura (Modo Teste)"
                      aria-label="Refazer Mistura (Modo Teste)"
                    >
                      🔄
                    </button>
                  )}

                  {/* #region Top-Right HUD Controls by Active Game Mode */}
                  {/* Slot compacto (w-9 h-9) para 1P/3P e Celular no Touch ao lado de Obra / Pausa */}
                  <div
                    ref={setTopRightTouchSlotEl}
                    data-testid="top-right-touch-utilities-slot"
                    className="flex items-center gap-1.5 empty:hidden"
                  />

                  {/* Modo Campanha: [📱 Celular] + [⏸️ Pausa] limpos */}
                  {appMode === 'campaign' && gameplayViewMode !== 'first_person_application' && (
                    <>
                      <button
                        type="button"
                        data-testid="phone-guide-toggle-btn"
                        onClick={() => setIsPhoneOpen((prev) => !prev)}
                        className={`group relative w-9 h-9 rounded-full flex items-center justify-center shadow-lg [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md cursor-pointer transition-all hover:scale-105 border ${
                          isPhoneOpen
                            ? 'bg-cyan-500/25 border-cyan-300/80 text-cyan-200'
                            : s3Done
                              ? 'bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/85 hover:bg-slate-900 border-emerald-400/70 text-emerald-300'
                              : 'bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/85 hover:bg-slate-900 border-white/20 hover:border-cyan-400/70 text-slate-200 hover:text-cyan-200'
                        }`}
                        title="Celular do Paulão: Etapas e Reposição (C / Select)"
                        aria-label="Abrir ou fechar celular do Paulão (C / Select)"
                      >
                        <Smartphone className="w-4 h-4" />
                        {prepState.hasPendingDoorDelivery && (
                          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-slate-950 animate-pulse" />
                        )}
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute top-11 right-0 whitespace-nowrap px-2 py-1 rounded-lg bg-slate-950/95 border border-white/15 text-[10px] font-semibold text-slate-100 shadow-xl">
                          Celular do Paulão (C / Select)
                        </span>
                      </button>

                      {/* Botão Compacto de Som no Topo / HUD */}
                      <button
                        type="button"
                        data-testid="hud-audio-mute-toggle-btn"
                        onClick={handleToggleAppAudio}
                        className={`group relative w-9 h-9 rounded-full flex items-center justify-center shadow-lg [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md cursor-pointer transition-all hover:scale-105 border ${
                          isAppAudioMuted
                            ? 'bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/85 hover:bg-slate-900 border-white/20 text-slate-400 hover:text-slate-200'
                            : 'bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/85 hover:bg-slate-900 border-amber-400/70 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                        }`}
                        title={isAppAudioMuted ? 'Ativar Áudio Geral' : 'Silenciar Áudio Geral'}
                        aria-label="Controle de Áudio Geral"
                      >
                        {isAppAudioMuted ? (
                          <VolumeX className="w-4 h-4 text-rose-400" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute top-11 right-0 whitespace-nowrap px-2 py-1 rounded-lg bg-slate-950/95 border border-white/15 text-[10px] font-semibold text-slate-100 shadow-xl">
                          {isAppAudioMuted ? 'Áudio Mudo' : 'Áudio Ativo'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="campaign-pause-toggle-btn"
                        onClick={() => setIsDropMenuOpen((prev) => !prev)}
                        className={`group relative w-9 h-9 rounded-full flex items-center justify-center shadow-lg [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md cursor-pointer transition-all hover:scale-105 border ${
                          isDropMenuOpen
                            ? 'bg-amber-500/30 border-amber-300 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                            : 'bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/85 hover:bg-slate-900 border-white/20 hover:border-amber-400/70 text-slate-200 hover:text-amber-200'
                        }`}
                        title="Pausa da Obra (Esc / Start)"
                        aria-label="Pausa da Obra"
                      >
                        <Pause className="w-4 h-4" />
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute top-11 right-0 whitespace-nowrap px-2 py-1 rounded-lg bg-slate-950/95 border border-white/15 text-[10px] font-semibold text-slate-100 shadow-xl">
                          Pausa da Obra
                        </span>
                      </button>
                    </>
                  )}

                  {/* Modo Simulador Livre: [Celular] oculto no Desktop e [⚙️ Obra / Pausa] compacto unificado com botão de Som */}
                  {appMode === 'sandbox' && gameplayViewMode !== 'first_person_application' && (
                    <>
                      <button
                        type="button"
                        data-testid="sandbox-hud-audio-mute-toggle-btn"
                        onClick={handleToggleAppAudio}
                        className={`group relative w-9 h-9 rounded-full flex items-center justify-center shadow-lg [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md cursor-pointer transition-all hover:scale-105 border ${
                          isAppAudioMuted
                            ? 'bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/85 hover:bg-slate-900 border-white/20 text-slate-400 hover:text-slate-200'
                            : 'bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/85 hover:bg-slate-900 border-amber-400/70 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                        }`}
                        title={isAppAudioMuted ? 'Ativar Áudio Geral' : 'Silenciar Áudio Geral'}
                        aria-label="Controle de Áudio Geral"
                      >
                        {isAppAudioMuted ? (
                          <VolumeX className="w-4 h-4 text-rose-400" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute top-11 right-0 whitespace-nowrap px-2 py-1 rounded-lg bg-slate-950/95 border border-white/15 text-[10px] font-semibold text-slate-100 shadow-xl">
                          {isAppAudioMuted ? 'Áudio Mudo' : 'Áudio Ativo'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="sandbox-work-pause-btn"
                        onClick={() => setIsDropMenuOpen((prev) => !prev)}
                      className={`group relative h-9 px-3 rounded-full flex items-center justify-center gap-1.5 shadow-lg [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md cursor-pointer transition-all hover:scale-105 border ${
                        isDropMenuOpen
                          ? 'bg-amber-500/30 border-amber-300 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                          : 'bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/85 hover:bg-slate-900 border-white/20 hover:border-amber-400/70 text-slate-100 hover:text-amber-200'
                      }`}
                      title="⚙️ Obra / Pausa (Configurar Cenário, Controles e Catálogo)"
                      aria-label="Menu de Pausa e Configurações da Obra"
                    >
                      <Settings className="w-4 h-4 text-amber-300 shrink-0" />
                      <span className="text-[11px] font-bold">Obra / Pausa</span>
                      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute top-11 right-0 whitespace-nowrap px-2 py-1 rounded-lg bg-slate-950/95 border border-white/15 text-[10px] font-semibold text-slate-100 shadow-xl">
                        ⚙️ Obra / Pausa (Esc)
                      </span>
                    </button>
                  </>
                )}
                  {/* #endregion */}

                  {/* #region Before/After Photo Top Button (Sandbox Cured) */}
                  {appMode === 'sandbox' &&
                    gameplayViewMode !== 'first_person_application' &&
                    prepState.isWorkCompleted && (
                      <button
                        type="button"
                        data-testid="top-before-after-photo-btn"
                        onClick={handleOpenBeforeAfterPhotoModal}
                        className="group relative h-9 px-3 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 text-[11px] font-extrabold shadow-lg backdrop-blur-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 whitespace-nowrap shrink-0"
                        title="Abrir Modo Foto Antes e Depois com Slider Vertical"
                        aria-label="Foto Antes e Depois"
                      >
                        <Camera className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>Foto Antes/Depois</span>
                      </button>
                    )}
                  {/* #endregion */}
                </div>

                {/* Telemetria Química v1.1 (Tecnopoxi / Instrutor Leandro) no Modo Simulador Livre / Tecnopoxi */}
                {appMode === 'sandbox' &&
                  !isDropMenuOpen &&
                  !isPhoneOpen &&
                  !isToolboxInspectOpen &&
                  !prepState.isWorkCompleted && (
                    <div className="mt-1.5 hidden sm:block">
                      <ChemistryTelemetryHud
                        prepState={prepState}
                        activeSubstrate={activeSubstrate}
                        tecnopoxiPotLifeSec={liveTecnopoxiPotLifeSec}
                        liveDosingKg={liveDosingKg}
                        currentStageNumber={guidedNextStep.stageNumber}
                      />
                    </div>
                  )}

                {/* HUD Compacto: Etapa 5 (Aplicação & Acabamento) + Transição para Etapa 6 (Cura Final & Laudo) */}
                {gameplayViewMode !== 'first_person_application' &&
                  !prepState.isWorkCompleted &&
                  (s2Done || s3Poured || (prepState.completedBatchesCount ?? 0) > 0) && (
                    <div
                      data-testid="batch-yield-hud"
                      className="mt-2 w-[276px] bg-slate-950/95 border border-amber-400/70 rounded-xl px-3 py-2 text-[11px] text-slate-100 shadow-2xl space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                          {s3Done ? 'Etapa 5 Concluída' : 'Aplicação no Piso · Etapa 5'}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-amber-200 tabular-nums">
                          {prepState.completedBatchesCount ?? 0}/{prepState.totalBatchesNeeded ?? 3} batidas
                        </span>
                      </div>

                      <div className="text-[11px] font-semibold text-slate-100 flex items-center justify-between tabular-nums">
                        <span>
                          Batida {prepState.currentBatchNumber ?? 1}: {(prepState.batchWeightKg ?? prepState.targetTotalLiters).toFixed(2)} kg
                        </span>
                        <span className="text-amber-300 font-bold">
                          Espalhar: {prepState.currentBatchCoveragePct ?? 0}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all duration-150"
                          style={{ width: `${Math.min(100, prepState.currentBatchCoveragePct ?? 0)}%` }}
                        />
                      </div>

                      <div className="text-[10.5px] font-semibold text-slate-200 flex items-center justify-between pt-0.5 tabular-nums">
                        <span>Progresso Total do Cômodo</span>
                        <span className="text-emerald-300 font-bold">
                          {prepState.totalRoomSpreadPct ?? prepState.squeegeeSpreadPct ?? 0}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 transition-all duration-150"
                          style={{
                            width: `${Math.min(100, prepState.totalRoomSpreadPct ?? prepState.squeegeeSpreadPct ?? 0)}%`,
                          }}
                        />
                      </div>

                      {(s3Spread || (prepState.rollerBubblesPct ?? 0) > 0 || (prepState.heatGunFinishPct ?? 0) > 0) && (
                        <div className="grid grid-cols-2 gap-1.5 pt-0.5 text-[10px] tabular-nums">
                          <div className="rounded-lg bg-slate-900/90 border border-white/10 px-2 py-1 flex items-center justify-between">
                            <span className="text-slate-300">Fura-Bolhas</span>
                            <span className={s3Bubbles ? 'text-emerald-300 font-bold' : 'text-cyan-300 font-bold'}>
                              {prepState.rollerBubblesPct ?? 0}%
                            </span>
                          </div>
                          <div className="rounded-lg bg-slate-900/90 border border-white/10 px-2 py-1 flex items-center justify-between">
                            <span className="text-slate-300">Soprador</span>
                            <span className={s3Heat ? 'text-emerald-300 font-bold' : 'text-orange-300 font-bold'}>
                              {prepState.heatGunFinishPct ?? 0}%
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="text-[10px] text-slate-300 leading-tight pt-1 border-t border-white/10">
                        {s3Done
                          ? 'Etapa 5 concluída (Pot Life congelado). Avance a cura final para emitir o Laudo.'
                          : prepState.needsNextBatch
                            ? `Prepare a Batida ${prepState.currentBatchNumber ?? 2} na bancada para o próximo setor.`
                            : s3Spread
                              ? s3Bubbles
                                ? '3º Passo: Passe o Soprador Térmico (Mouse ou X / R2) para microbolhas e brilho.'
                                : '2º Passo: Desaere com o Rolo Fura-Bolhas (Mouse ou X / R2).'
                              : s3Poured
                                ? '1º Passo: Espalhe com Rodo Nivelador OU Rodo Dentado 2mm (Mouse ou X / R2).'
                                : 'Despeje o Balde Azul no piso (segure X / R2 ou clique).'}
                      </div>

                      {s3Done && (
                        <button
                          type="button"
                          data-testid="advance-final-cure-btn"
                          onClick={handleAdvanceFinalCureAndEmitReport}
                          className="w-full mt-1 py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] shadow-lg cursor-pointer transition-colors"
                        >
                          ✨ Avançar Cura Final e Emitir Laudo [Enter / X]
                        </button>
                      )}
                    </div>
                  )}

                {/* HUD Compacto Pós-Cura Final (Etapa 6 concluída): acesso rápido ao Laudo e Resetar Cômodo */}
                {gameplayViewMode !== 'first_person_application' && prepState.isWorkCompleted && (
                  <div
                    data-testid="stage6-completed-hud"
                    className="mt-2 w-[276px] bg-slate-950/95 border border-emerald-400/75 rounded-xl px-3 py-2 text-[11px] text-slate-100 shadow-2xl space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                        Etapa 6 · Cura Final Concluída
                      </span>
                      {technicalReport && (
                        <span className="text-[11px] font-mono font-black text-emerald-300">
                          {technicalReport.overallScore}%
                        </span>
                      )}
                    </div>
                    {TECNOPOXI_EDITION && (
                  <div
                    data-testid="laudo-tecnopoxi-seal"
                    className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/60 text-cyan-200 text-xs font-extrabold tracking-wide"
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true">🎓</span>
                      <span>Treinamento Concluído — Padrão Tecnopoxi</span>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-white/95 border border-white/70 shadow-sm inline-flex items-center">
                      <img
                        src="/assets/logo-tecnopoxi.jpg"
                        alt="Tecnopoxi"
                        className="h-5 w-auto object-contain"
                      />
                    </div>
                  </div>
                )}

                {realismMode === 'real_job' && (
                      <div
                        data-testid="stage6-real-job-seal"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-amber-200 text-[10px] font-extrabold tracking-wide"
                      >
                        <span aria-hidden="true">🏅</span>
                        <span>Mestre Epóxi · Obra Real (+15%)</span>
                      </div>
                    )}
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        data-testid="open-report-after-cure-btn"
                        onClick={() => {
                          setPhoneRequestedTab('report');
                          setIsPhoneOpen(true);
                          engineRef.current?.setPhoneConsultationActive(true);
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-bold text-[10.5px] cursor-pointer transition-colors"
                      >
                        📋 Abrir Laudo
                      </button>
                      <button
                        type="button"
                        data-testid="reset-room-after-cure-btn"
                        onClick={() => {
                          handleResetRoomClean();
                          showToast('🔄 Cômodo resetado! Pronto para um novo teste limpo.');
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[10.5px] cursor-pointer transition-colors"
                      >
                        🔄 Resetar Cômodo
                      </button>
                    </div>
                    {/* #region Before/After Photo Stage 6 HUD Button */}
                    <button
                      type="button"
                      data-testid="stage6-before-after-photo-btn"
                      onClick={handleOpenBeforeAfterPhotoModal}
                      className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-400/50 text-emerald-200 font-extrabold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span>Foto Antes/Depois</span>
                    </button>
                    {/* #endregion */}
                  </div>
                )}

              </div>
            );
          })()}

          {/* Micro-Indicadores de HUD Exclusivos do Modo Obra Real (Balança 2:1, Misturador Elétrico e Soprador Térmico) */}
          {realismMode === 'real_job' &&
            !isDropMenuOpen &&
            !isPhoneOpen &&
            !isToolboxInspectOpen &&
            !isCampaignOverlayOpen &&
            !isFreeSimConfigOpen &&
            !isBeforeAfterPhotoOpen &&
            !prepState.isWorkCompleted &&
            (() => {
              const eng = engineRef.current as
                | (SceneEngine & {
                    getScaleState?: () => {
                      isBucketOnScale?: boolean;
                      displayKg?: number;
                      isPouring?: boolean;
                      isMixing?: boolean;
                      dosageZone?: 'green' | 'amber' | 'red';
                      pourAccuracyScore?: number;
                      mixerRpmPct?: number;
                      mixerBubbleScore?: number;
                      bucketWallScrapedPct?: number;
                    };
                  })
                | null;
              const scaleSnap = eng?.getScaleState?.() ?? null;
              const dosageZone: 'green' | 'amber' | 'red' =
                scaleSnap?.dosageZone === 'red'
                  ? 'red'
                  : scaleSnap?.dosageZone === 'amber'
                    ? 'amber'
                    : 'green';
              const pourAccuracyScore = Math.round(scaleSnap?.pourAccuracyScore ?? 100);
              const mixerRpmPct = Math.max(0, Math.min(100, Math.round(scaleSnap?.mixerRpmPct ?? 0)));
              const mixerBubbleScore = Math.max(
                0,
                Math.min(100, Math.round(scaleSnap?.mixerBubbleScore ?? 100))
              );
              const bucketWallScrapedPct = Math.max(
                0,
                Math.min(100, Math.round(scaleSnap?.bucketWallScrapedPct ?? 0))
              );

              const showMixerHud = Boolean(
                scaleSnap?.isMixing ||
                  mixerRpmPct > 0 ||
                  equippedTool === 'haste_misturador' ||
                  equippedTool === 'misturador_espiral' ||
                  (activeEpoxyMiniGameForHotbar &&
                    String(activeEpoxyMiniGameForHotbar).toLowerCase().includes('mix'))
              );
              const showScalePourBadge = Boolean(
                !showMixerHud &&
                  scaleSnap &&
                  (scaleSnap.isPouring ||
                    (scaleSnap.isBucketOnScale &&
                      (prepState.mixingBucketState === 'vazio' ||
                        prepState.mixingBucketState === 'resina_ok') &&
                      ((scaleSnap.displayKg ?? 0) > 0.01 || isMixingStationActiveForHotbar)))
              );

              const blowerStationarySec = prepState.blowerStationarySec ?? 0;
              const blowerThermalScore = Math.max(
                0,
                Math.min(100, Math.round(prepState.blowerThermalScore ?? 100))
              );
              const showBlowerThermalHud = blowerStationarySec > 0.6;

              if (!showScalePourBadge && !showMixerHud && !showBlowerThermalHud) {
                return null;
              }

              const dosageZoneTone =
                dosageZone === 'green'
                  ? 'border-emerald-400/75 bg-emerald-950/90 text-emerald-100'
                  : dosageZone === 'amber'
                    ? 'border-amber-400/75 bg-amber-950/90 text-amber-100'
                    : 'border-rose-400/80 bg-rose-950/92 text-rose-100';
              const dosageDotTone =
                dosageZone === 'green'
                  ? 'bg-emerald-400'
                  : dosageZone === 'amber'
                    ? 'bg-amber-400'
                    : 'bg-rose-400';
              const dosageLabel =
                dosageZone === 'green'
                  ? 'Faixa Ideal 2:1'
                  : dosageZone === 'amber'
                    ? 'Ajuste Fino 2:1'
                    : 'Desvio 2:1';

              const isRpmIdeal = mixerRpmPct >= 55 && mixerRpmPct <= 82;
              const isRpmOver = mixerRpmPct > 82;
              const rpmFillTone = isRpmOver
                ? 'bg-rose-400'
                : isRpmIdeal
                  ? 'bg-emerald-400'
                  : 'bg-sky-400';

              const thermalPct = Math.min(100, Math.round((blowerStationarySec / 3.0) * 100));
              const thermalFillTone =
                blowerStationarySec >= 2.4
                  ? 'bg-rose-500'
                  : blowerStationarySec >= 1.5
                    ? 'bg-orange-400'
                    : 'bg-amber-400';

              return (
                <div
                  data-testid="real-job-micro-hud"
                  className="fixed top-14 left-1/2 -translate-x-1/2 z-[62] pointer-events-none select-none flex flex-col items-center gap-1.5"
                >
                  {showScalePourBadge && (
                    <div
                      data-testid="real-job-scale-accuracy-badge"
                      className={`px-3 py-1 rounded-xl border backdrop-blur-md shadow-xl flex items-center gap-2 text-[11px] font-extrabold tabular-nums ${dosageZoneTone}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${dosageDotTone}`} />
                      <span>{dosageLabel}</span>
                      <span className="opacity-70">·</span>
                      <span>Precisão {pourAccuracyScore}%</span>
                    </div>
                  )}

                  {showMixerHud && (
                    <div
                      data-testid="real-job-mixer-hud"
                      className="w-[244px] rounded-xl bg-slate-950/90 backdrop-blur-md border border-white/15 px-3 py-2 shadow-xl space-y-1.5 text-[10.5px] text-slate-100 tabular-nums"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-slate-200">
                          RPM Misturador
                        </span>
                        <span
                          className={`font-black ${
                            isRpmOver
                              ? 'text-rose-300'
                              : isRpmIdeal
                                ? 'text-emerald-300'
                                : 'text-sky-300'
                          }`}
                        >
                          {mixerRpmPct}% {isRpmOver ? '· Vórtice!' : isRpmIdeal ? '· Ideal' : '· 55–82%'}
                        </span>
                      </div>
                      <div className="relative w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        {/* Faixa ideal 55%–82% */}
                        <div
                          className="absolute inset-y-0 bg-emerald-400/25 border-x border-emerald-400/60"
                          style={{ left: '55%', width: '27%' }}
                        />
                        <div
                          className={`relative h-full transition-all duration-100 ${rpmFillTone}`}
                          style={{ width: `${mixerRpmPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-slate-300">
                          Raspagem de Borda:{' '}
                          <strong
                            className={
                              bucketWallScrapedPct >= 80 ? 'text-emerald-300' : 'text-amber-300'
                            }
                          >
                            {bucketWallScrapedPct}%
                          </strong>
                        </span>
                        <span className="text-slate-300">
                          Bolhas:{' '}
                          <strong
                            className={
                              mixerBubbleScore >= 80 ? 'text-emerald-300' : 'text-rose-300'
                            }
                          >
                            {mixerBubbleScore}%
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}

                  {showBlowerThermalHud && (
                    <div
                      data-testid="real-job-blower-thermal-hud"
                      className={`w-[232px] rounded-xl bg-slate-950/92 backdrop-blur-md border px-3 py-1.5 shadow-xl space-y-1 text-[10.5px] tabular-nums ${
                        blowerStationarySec >= 2.4
                          ? 'border-rose-400/80 text-rose-100'
                          : 'border-orange-400/70 text-orange-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-extrabold">
                        <span>🔥 Soprador Parado ({blowerStationarySec.toFixed(1)}s)</span>
                        <span className="text-[10px] opacity-90">Térmico {blowerThermalScore}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-100 ${thermalFillTone}`}
                          style={{ width: `${thermalPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

          {/* #region Celular / WhatsApp (PaulaoPhoneModal) Suspense */}
          {/* Tela do Celular do Paulão (Consulta livre de piso atual, etapas da aplicação e Caixa Bluetooth) */}
          {isPhoneOpen && gameplayViewMode !== 'first_person_application' && (
            <React.Suspense fallback={null}>
              <PaulaoPhoneModal
                isOpen={true}
                onClose={() => {
                  setIsPhoneOpen(false);
                  engineRef.current?.setPhoneConsultationActive(false);
                }}
                activeEnvironmentName={ENVIRONMENTS_MAP[activeEnvironment]?.name ?? 'Sala de Estar'}
                careerCashBRL={campaignCareer.cashBRL}
                beltUpgradeLevel={beltUpgradeLevel}
                isSafetyGlassesEquipped={isSafetyGlassesEquipped}
                areaM2={areaM2}
                activeSubstrate={activeSubstrate}
                substrateProfile={activeSubstrateProfile}
                adhesionReport={activeAdhesionReport}
                prepState={prepState}
                isKneePadsEquipped={isKneePadsEquipped}
                isSpikedShoesEquipped={isSpikedShoesEquipped}
                canRequestDoorDelivery={
                  activeEnvironment === 'living_room' ||
                  activeEnvironment === 'kitchen' ||
                  activeEnvironment === 'bathroom' ||
                  activeEnvironment === 'school'
                }
                isGamepadConnected={isGamepadConnected}
                onToggleKneePads={() => handleEquipWorkstationTool('knee_pads')}
                onToggleSpikedShoes={() => handleToggleSpikedShoes(!isSpikedShoesEquipped)}
                onToggleSubstrateCareStep={handleToggleSubstrateCareStep}
                onTriggerCeramicDrying={() => engineRef.current?.triggerCeramicDrying()}
                onRefillDegreaserBottle={() => engineRef.current?.refillDegreaserBottle()}
                onSubmitSupplyOrder={handleSubmitSupplyOrder}
                technicalReport={technicalReport}
                onFinalizeWork={handleFinalizeAndEvaluateWork}
                bluetoothPlaying={bluetoothState.isPlaying}
                bluetoothTrackIndex={bluetoothState.trackIndex}
                bluetoothVolume={bluetoothState.volume}
                onToggleBluetooth={() => {
                  engineRef.current?.toggleBluetooth();
                }}
                onSelectBluetoothTrack={(idx) => {
                  engineRef.current?.setBluetoothTrack(idx);
                }}
                onPrevBluetoothTrack={() => {
                  engineRef.current?.prevBluetoothTrack();
                }}
                onNextBluetoothTrack={() => {
                  engineRef.current?.nextBluetoothTrack();
                }}
                onChangeBluetoothVolume={(vol) => {
                  engineRef.current?.setBluetoothVolume(vol);
                }}
                onOpenCoatings3d={() => {
                  engineRef.current?.setWallModeEnabled(true);
                }}
                requestedTab={phoneRequestedTab}
                onConsumeRequestedTab={() => setPhoneRequestedTab(null)}
              />
            </React.Suspense>
          )}
          {/* #endregion */}

          {/* #region Top-Left Flex HUD Group (Card da Etapa + Badge POT LIFE sem sobreposição) */}
          <style>{`
            body > [data-testid="epoxy-pot-life-hud"] { display: none !important; }
            [data-testid="hud-top-left-flex-group"] [data-testid="guided-next-step-card"] {
              position: static !important;
              top: auto !important;
              left: auto !important;
              width: auto !important;
              max-width: min(268px, calc(100vw - 24px)) !important;
              flex-shrink: 0 !important;
            }
            [data-testid="hud-top-left-flex-group"] [data-testid="guided-next-step-collapsed"] {
              position: static !important;
              top: auto !important;
              left: auto !important;
              flex-shrink: 0 !important;
            }
          `}</style>
          {!isDropMenuOpen &&
            !isPhoneOpen &&
            !isToolboxInspectOpen &&
            !isCampaignOverlayOpen &&
            !isFreeSimConfigOpen &&
            !isBeforeAfterPhotoOpen &&
            gameplayViewMode !== 'first_person_application' && (
              <div
                data-testid="hud-top-left-flex-group"
                className="fixed top-[12px] left-[12px] z-[58] flex flex-wrap items-start gap-[10px] pointer-events-none select-none max-w-[calc(100vw-24px)]"
              >
                <GuidedNextStepCard
                  enabled={isGuideEnabled}
                  step={guidedNextStep}
                  onToggle={() => setIsGuideEnabled((prev) => !prev)}
                  onOpenToolbox={() => {
                    refreshToolboxInventorySnapshot();
                    setIsToolboxInspectOpen(true);
                  }}
                />
                {isGuideEnabled &&
                  guidedNextStep?.stageTitle === 'Estucamento dos Frisos' &&
                  ((prepState as { ceramicGroutPuttyPct?: number }).ceramicGroutPuttyPct ?? 0) >= 10 &&
                  ((prepState as { ceramicGroutPuttyPct?: number }).ceramicGroutPuttyPct ?? 0) < 100 && (
                    <div className="basis-full flex items-start pointer-events-none">
                      <button
                        type="button"
                        data-testid="hud-complete-ceramic-grout-putty-btn"
                        onClick={() => engineRef.current?.completeCeramicGroutPutty?.()}
                        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/90 hover:bg-amber-950/90 border border-amber-400/60 hover:border-amber-300 text-amber-100 text-[11px] font-bold tracking-wide shadow-lg backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        ✓ Completar Estucamento (100%)
                      </button>
                    </div>
                  )}
              </div>
            )}
          {/* #endregion */}

          {/* Card Técnico Compacto das Duas Trenas (visível apenas quando Trena Manual ou Trena a Laser estiver equipada) */}
          {!isDropMenuOpen && !isPhoneOpen && !isToolboxInspectOpen && !isCampaignOverlayOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen && (
            <TapeMeasurementHud
              snapshot={prepState.tapeMeasurement}
              onSwapAxis={() => engineRef.current?.swapTapeMeasureAxis()}
              onAddSection={() => engineRef.current?.commitTapeSection('add')}
              onSubtractSection={() => engineRef.current?.commitTapeSection('subtract')}
              onReset={() => engineRef.current?.resetTapeMeasurement()}
            />
          )}

          {/* Aviso discreto no rodapé se a janela ampla estiver aberta durante a aplicação/cura da resina */}
          {prepState.isWindowOpenDuringResinStage &&
            !prepState.isWorkCompleted &&
            !isCampaignOverlayOpen &&
            !isFreeSimConfigOpen &&
            !isBeforeAfterPhotoOpen && (
              <div
                data-testid="window-resin-dust-warning"
                role="status"
                className={`fixed ${isQuickHotbarVisible ? 'bottom-[78px]' : 'bottom-4'} left-1/2 -translate-x-1/2 z-[64] pointer-events-auto flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-950/90 backdrop-blur-md border border-amber-400/60 text-amber-100 text-[11px] font-semibold shadow-xl max-w-md`}
              >
                <span className="shrink-0">⚠️</span>
                <span>
                  Janela aberta durante aplicação/cura da resina — risco de poeira e vento no epóxi!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.toggleActiveRoomWindow();
                    if (engineRef.current) {
                      setPrepState(engineRef.current.getPreparationState());
                    }
                  }}
                  className="shrink-0 px-2 py-0.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/50 text-amber-200 text-[10px] font-bold cursor-pointer transition-colors"
                >
                  Fechar Janela
                </button>
              </div>
            )}

          {/* Botão discreto de saída no canto superior esquerdo quando em Modo Aplicação 1ªP */}
          {gameplayViewMode === 'first_person_application' && !isCampaignOverlayOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen && (
            <button
              type="button"
              data-testid="fp-back-to-menu-btn"
              onClick={handleReturnToMainMenu}
              className="fixed top-3 left-3 z-[60] p-2 rounded-2xl bg-slate-900/90 hover:bg-rose-500/20 text-amber-400 hover:text-white border border-white/20 hover:border-rose-400/40 shadow-xl backdrop-blur-md transition-all cursor-pointer pointer-events-auto flex items-center justify-center"
              title="Sair do Modo Atual (ESC)"
              aria-label="Sair do Modo Atual"
            >
              <DoorOpen className="w-4 h-4" />
            </button>
          )}

          {/* Prompt contextual curto quando Paulão está no alcance de coleta prioritária ([E / X] Pegar Desengraxante / Primer) */}
          {proximityActionPrompt &&
            gameplayViewMode !== 'first_person_application' &&
            !isDropMenuOpen &&
            !isPhoneOpen &&
            !isToolboxInspectOpen &&
            !isCampaignOverlayOpen &&
            !isFreeSimConfigOpen &&
            !isBeforeAfterPhotoOpen && (
              <div
                data-testid="proximity-priority-pickup-prompt"
                role="status"
                aria-live="polite"
                className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[63] pointer-events-none select-none px-3.5 py-1.5 rounded-xl bg-slate-950/92 backdrop-blur-md border border-cyan-400/70 text-cyan-100 text-[12px] font-extrabold tracking-wide shadow-2xl flex items-center gap-2"
              >
                <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span>{proximityActionPrompt}</span>
              </div>
            )}

          {/* Toast sutil no topo: oculto na Etapa 6 quando o card lateral ETAPA 5 CONCLUÍDA já exibe o mesmo CTA */}
          {toastMessage &&
            !isRedundantStage6Toast(toastMessage) &&
            gameplayViewMode !== 'first_person_application' &&
            !isDropMenuOpen &&
            !isPhoneOpen &&
            !isFreeSimConfigOpen &&
            !isBeforeAfterPhotoOpen &&
            !(appMode === 'campaign' && (campaignPhase === 'report' || campaignPhase === 'prologue')) && (
              <div
                className={`fixed ${
                  isGuideEnabled && !isToolboxInspectOpen && !isCampaignOverlayOpen
                    ? 'top-[104px] md:top-3 left-3 md:left-[360px] right-3 md:right-16'
                    : 'top-3 left-16 right-16'
                } ${
                  appMode === 'campaign' && campaignPhase === 'hub' ? 'z-[120]' : 'z-[82]'
                } flex justify-center pointer-events-none transition-all`}
              >
                <div
                  role="status"
                  aria-live="polite"
                  className="max-w-[min(100%,540px)] bg-slate-950/92 border border-amber-400/50 text-white px-3.5 py-1.5 rounded-xl text-[11px] font-semibold leading-snug text-center shadow-lg"
                >
                  {toastMessage}
                </div>
              </div>
            )}

          {/* 1ªP Arms & Vacuum Nozzle / Squeegee Overlay in 1st Person Mode */}
          {gameplayViewMode === 'first_person_application' && !isCampaignOverlayOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen && (
            <FirstPersonArmsOverlay
              currentStep={currentStep}
              screenX={squeegeePos.screenX}
              screenY={squeegeePos.screenY}
              scale={squeegeePos.scale}
              isVacuumingActive={isVacuumingActive}
              cleanedPercentage={cleanedPercentage}
              equippedTool={equippedTool}
              onExitFirstPerson={() => handleSetGameplayViewMode('dialogue')}
            />
          )}

          {/* Aviso técnico discreto (sem sobrepor barra de Pot Life) quando trabalha/pisa na resina fresca sem Sapato Prego */}
          {spikedShoesAlertVisible && !isSpikedShoesEquipped && !isCampaignOverlayOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen && (
            <button
              type="button"
              data-testid="spiked-shoes-required-alert"
              onClick={() => {
                handleToggleSpikedShoes(true);
                showToast('🥾 Sapato Prego CALÇADO! Agora você pode trabalhar sobre a resina fresca sem deixar pegadas.');
              }}
              className={`fixed ${isQuickHotbarVisible ? 'bottom-[78px]' : 'bottom-16'} left-1/2 -translate-x-1/2 z-[70] max-w-md bg-amber-950/92 hover:bg-amber-900 border border-amber-400/80 text-amber-100 px-3.5 py-2 rounded-xl shadow-2xl pointer-events-auto cursor-pointer flex items-center gap-2.5 text-left transition-colors`}
            >
              <span className="text-lg shrink-0">🥾</span>
              <span className="text-[11px] font-bold leading-snug">
                Sem Sapato Prego: pisadas deixam marcas e penalidade no Laudo.{' '}
                <span className="underline text-amber-300">Calçar agora</span>
              </span>
            </button>
          )}

          {/* #region Toolbox Inventory Modal Suspense */}
          {/* Painel UI Translúcido de Inventário da Caixa de Ferramentas */}
          {isToolboxInspectOpen && !isCampaignOverlayOpen && !isDropMenuOpen && !isPhoneOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen && (
            <ToolboxContextualInventoryEnhancer
              isOpen={isToolboxInspectOpen && !isCampaignOverlayOpen && !isDropMenuOpen && !isPhoneOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen}
              prepState={prepState}
              guidedStep={guidedNextStep}
              hasLaserMeter={
                appMode !== 'campaign' ||
                campaignCareer.unlockedUpgradeIds.includes('laser_meter')
              }
            >
              <React.Suspense fallback={null}>
                <ToolboxInventoryModal
                  isOpen={isToolboxInspectOpen && !isCampaignOverlayOpen && !isDropMenuOpen && !isPhoneOpen && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen}
                  snapshot={toolboxInventorySnapshot}
                  isGamepadConnected={isGamepadConnected}
                  recommendedItemIds={isGuideEnabled ? guidedNextStep.recommendedToolboxItemIds : []}
                  onEquipTool={handleEquipFromToolboxInventory}
                  onStoreTool={handleStoreFromToolboxInventory}
                  onClose={() => {
                    engineRef.current?.closeToolboxInspect();
                    setIsToolboxInspectOpen(false);
                  }}
                />
              </React.Suspense>
            </ToolboxContextualInventoryEnhancer>
          )}
          {/* #endregion */}

          {/* Modal de Conclusão (Simulador Livre): Avaliação Técnica Final Unificada (nunca sobrepõe o Celular aberto) */}
          {appMode !== 'campaign' &&
            !isCampaignOverlayOpen &&
            !isPhoneOpen &&
            !isFreeSimConfigOpen &&
            !isBeforeAfterPhotoOpen &&
            prepState.isWorkCompleted &&
            !completionModalDismissed &&
            (() => {
            const rawReport =
              technicalReport ?? engineRef.current?.getTechnicalWorkReport() ?? null;
            const unifiedReport = sanitizeTechnicalReport(rawReport);
            const finalScore = unifiedReport?.overallScore ?? prepState.technicalScore ?? 100;
            const finalGrade =
              finalScore >= 95
                ? 'A+'
                : finalScore >= 85
                  ? 'A'
                  : finalScore >= 72
                    ? 'B'
                    : finalScore >= 58
                      ? 'C'
                      : finalScore >= 40
                        ? 'D'
                        : 'F';
            const penalties = unifiedReport
              ? unifiedReport.defects.map((msg, idx) => {
                  let label = msg;
                  let effect = 'Impacto direto na avaliação técnica da malha do piso.';
                  if (
                    /Falha de Ancoragem/i.test(label) ||
                    /sem primer/i.test(label) ||
                    (/primer/i.test(label) && (/cobertura/i.test(label) || /selador/i.test(label) || /aplicad/i.test(label)))
                  ) {
                    label = 'Falha de Ancoragem (risco de desplacamento): Primer Epóxi deve cobrir 100% da área preparada';
                    effect = 'Risco de desplacamento e falha de aderência estrutural entre a base e o porcelanato líquido.';
                  }
                  return {
                    id: `report_defect_${idx}`,
                    label,
                    severity: (finalScore < 65 ? 'high' : 'medium') as 'low' | 'medium' | 'high',
                    pointsDeducted: Math.max(
                      4,
                      Math.round((100 - finalScore) / Math.max(1, unifiedReport.defects.length))
                    ),
                    effect,
                  };
                })
              : (prepState.technicalPenalties ?? []).map((p) => {
                  if (
                    /primer/i.test(p.label) ||
                    /sem primer/i.test(p.label) ||
                    /cobertura/i.test(p.label)
                  ) {
                    return {
                      ...p,
                      label: 'Falha de Ancoragem (risco de desplacamento): Primer Epóxi deve cobrir 100% da área preparada',
                    };
                  }
                  return p;
                });
            const isExcellent = finalScore >= 85;
            const isAcceptable = finalScore >= 60 && finalScore < 85;
            return (
            <div
              data-testid="work-completed-modal"
              className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/80 p-4 pointer-events-auto"
            >
              <div
                className={`w-full max-w-md max-h-[92vh] overflow-y-auto epoxi-scroll rounded-2xl bg-slate-950 border-2 shadow-2xl p-5 text-slate-100 space-y-4 ${
                  isExcellent
                    ? 'border-emerald-400/70'
                    : isAcceptable
                      ? 'border-amber-400/70'
                      : 'border-rose-400/75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center text-2xl shrink-0 ${
                        isExcellent
                          ? 'bg-emerald-500/20 border-emerald-400/50'
                          : isAcceptable
                            ? 'bg-amber-500/20 border-amber-400/50'
                            : 'bg-rose-500/20 border-rose-400/50'
                      }`}
                    >
                      {isExcellent ? '🏆' : isAcceptable ? '⚠️' : '❌'}
                    </div>
                    <div>
                      <p
                        className={`text-[11px] font-black uppercase tracking-widest ${
                          isExcellent
                            ? 'text-emerald-400'
                            : isAcceptable
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }`}
                      >
                        Avaliação Técnica da Obra
                      </p>
                      <h2 className="text-lg font-extrabold text-white leading-tight">
                        {unifiedReport
                          ? `Laudo Técnico: ${unifiedReport.statusLabel}`
                          : isExcellent
                            ? 'Obra Concluída com Excelência!'
                            : isAcceptable
                              ? 'Obra Concluída com Ressalvas Técnicas'
                              : 'Obra Concluída com Falhas Críticas'}
                      </h2>
                      <p className="text-xs text-slate-300 mt-1">
                        {penalties.length === 0
                          ? 'Preparação, dosagem e aplicação executadas dentro das normas técnicas com brilho espelhado vitrificado.'
                          : `${penalties.length} falha(s) de processo foram detectadas e afetaram diretamente a aderência, transparência e nivelamento do piso curado.`}
                      </p>
                    </div>
                  </div>
                  <div
                    data-testid="work-completed-score-badge"
                    className={`shrink-0 rounded-xl px-3 py-2 text-center border ${
                      isExcellent
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                        : isAcceptable
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                          : 'bg-rose-500/15 border-rose-400/50 text-rose-300'
                    }`}
                  >
                    <div className="text-xl font-black leading-none tabular-nums">
                      {finalGrade}
                    </div>
                    <div className="text-[10px] font-bold opacity-90 mt-1 tabular-nums">
                      {finalScore}/100
                    </div>
                  </div>
                </div>

                {TECNOPOXI_EDITION && (
                  <div
                    data-testid="laudo-tecnopoxi-seal"
                    className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/60 text-cyan-200 text-xs font-extrabold tracking-wide"
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true">🎓</span>
                      <span>Treinamento Concluído — Padrão Tecnopoxi</span>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-white/95 border border-white/70 shadow-sm inline-flex items-center">
                      <img
                        src="/assets/logo-tecnopoxi.jpg"
                        alt="Tecnopoxi"
                        className="h-5 w-auto object-contain"
                      />
                    </div>
                  </div>
                )}

                {realismMode === 'real_job' && (
                  <div
                    data-testid="laudo-real-job-seal"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-200 text-[11px] font-extrabold tracking-wide"
                  >
                    <span aria-hidden="true">🏅</span>
                    <span>Mestre Epóxi · Obra Real (+15%)</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-slate-900 border border-white/10 p-2.5">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      Proporção 2:1
                    </span>
                    <span className="font-bold text-emerald-300">
                      {prepState.ratio2to1Accurate ? 'Precisa (2:1)' : 'Ajustada'} · {prepState.targetResinLiters}A + {prepState.targetCatalystLiters}B
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-900 border border-white/10 p-2.5">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      Double Potting
                    </span>
                    <span className="font-bold text-cyan-300">
                      {prepState.usedDoublePotting ? 'Realizado (Balde 1 → 2)' : 'Não realizado'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-900 border border-white/10 p-2.5">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      Pot Life (180s)
                    </span>
                    <span className="font-bold text-amber-300">
                      {prepState.potLifeRemainingSec && prepState.potLifeRemainingSec > 0
                        ? `No prazo (${prepState.potLifeRemainingSec}s rest.)`
                        : 'Excedido / crítico'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-900 border border-white/10 p-2.5">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      Aderência · {activeSubstrateProfile.shortLabel}
                    </span>
                    <span
                      className={`font-bold ${
                        activeAdhesionReport.adhesionIndex >= 80
                          ? 'text-emerald-300'
                          : activeAdhesionReport.adhesionIndex >= 55
                            ? 'text-amber-300'
                            : 'text-rose-300'
                      }`}
                    >
                      {activeAdhesionReport.adhesionIndex}% ({activeAdhesionReport.completedEssentials}/{activeAdhesionReport.totalEssentials} essenciais)
                    </span>
                  </div>
                </div>

                {penalties.length > 0 ? (
                  <div
                    data-testid="work-completed-penalties-list"
                    className="rounded-xl bg-rose-950/45 border border-rose-400/35 p-3 space-y-2 max-h-40 overflow-y-auto"
                  >
                    <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                      Penalizações Técnicas Registradas ({penalties.length})
                    </div>
                    {penalties.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-lg bg-slate-950/70 border border-rose-400/20 px-2.5 py-1.5 text-[11px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-rose-100">{p.label}</span>
                          <span className="font-black text-rose-400 shrink-0 tabular-nums">
                            -{p.pointsDeducted} pts
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug">{p.effect}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-emerald-950/45 border border-emerald-400/35 px-3 py-2 text-[11px] text-emerald-200 leading-snug">
                    <span className="font-extrabold text-emerald-300">Zero falhas técnicas: </span>
                    Todas as etapas críticas foram respeitadas sem comprometer o porcelanato líquido.
                  </div>
                )}

                {/* #region Materiais de Consumo & EPIs (Fechamento da Obra) */}
                <ConsumedMaterialsBreakdownCard
                  areaM2={areaM2}
                  summary={
                    (engineRef.current as any)?.getConsumedMaterialsSummary?.() ??
                    (engineRef.current as any)?.getWorkstationDiagnostics?.()?.consumedMaterialsSummary ??
                    null
                  }
                  defaultExpanded={false}
                  variant="modal"
                />
                {/* #endregion */}

                {/* #region Before/After Photo Work Completed Modal Button */}
                <button
                  type="button"
                  data-testid="report-before-after-photo-btn"
                  onClick={handleOpenBeforeAfterPhotoModal}
                  className="w-full min-h-[48px] py-2.5 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-100 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>Foto Antes/Depois</span>
                </button>
                {/* #endregion */}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    data-testid="explore-finished-room-btn"
                    onClick={() => setCompletionModalDismissed(true)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer transition-colors"
                  >
                    Explorar Ambiente Pronto
                  </button>
                  <button
                    type="button"
                    data-testid="restart-application-btn"
                    onClick={() => {
                      handleResetRoomClean();
                      showToast('🔄 Cômodo resetado! Pronto para um novo teste limpo.');
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/15 font-bold text-xs cursor-pointer transition-colors"
                  >
                    {TECNOPOXI_EDITION ? 'Treinar Novamente' : 'Resetar Cômodo'}
                  </button>
                </div>

                <div className="pt-2 border-t border-white/10 text-center text-[10px] font-medium tracking-wide text-slate-400/90">
                  Sistema EpóxiPro 3D · Desenvolvido por Paulo Roberto · <span className="whitespace-nowrap">(11) 92510-2051</span>
                </div>
              </div>
            </div>
            );
          })()}
        </>
      )}

      {/* Inputs ocultos de modelos .GLB + Menu retrátil discreto no canto inferior direito */}
      {appMode !== 'menu' && appMode !== 'portfolio' && (
        <>
          <input
            ref={misturadorFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadMisturadorGlbFile}
          />
          <input
            ref={garageSuvFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadGarageSuvGlbFile}
          />
          <input
            ref={vapoFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadVapoGlbFile}
          />
          <input
            ref={toolboxFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadToolboxGlbFile}
          />
          <input
            ref={bucketYellowFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadBucketYellowGlbFile}
          />
          <input
            ref={bucketBlueFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadBucketBlueGlbFile}
          />
          <input
            ref={gallonResinFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadGallonResinGlbFile}
          />
          <input
            ref={gallonHardenerFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadGallonHardenerGlbFile}
          />
          <input
            ref={vacuumFileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleLoadVacuumGlbFile}
          />

          {(() => {
            const isZoneSelectorVisible =
              (appMode === 'sandbox' || (appMode === 'campaign' && campaignPhase === 'in_job')) &&
              !isDropMenuOpen &&
              !isPhoneOpen &&
              !isToolboxInspectOpen &&
              Boolean(
                deliveryZoneSelectionState?.visible && deliveryZoneSelectionState.zones.length > 0
              );

            const isCarryingHeavyItem = isCarryingHeavyLoad;

            const hasHeavyActionAvailable =
              Boolean(prepState.canStoreOnLowerShelf) ||
              Boolean(
                proximityActionPrompt &&
                  /R1|\[R\]|Transportar|Pesad/i.test(proximityActionPrompt)
              );

            const showHeavyTransportHint =
              !isDropMenuOpen &&
              !isPhoneOpen &&
              !isToolboxInspectOpen &&
              !isCampaignOverlayOpen &&
              !isFreeSimConfigOpen &&
              !isBeforeAfterPhotoOpen &&
              (isCarryingHeavyItem || hasHeavyActionAvailable);

            if (isFreeSimConfigOpen || isBeforeAfterPhotoOpen || isZoneSelectorVisible || (!isGamepadConnected && !showHeavyTransportHint)) {
              return null;
            }

            return (
              <div
                data-testid="hud-strafe-transport-legend"
                className="fixed bottom-3 left-3 z-40 flex items-center gap-2 select-none pointer-events-none"
              >
                {isGamepadConnected && (
                  <div
                    data-testid="gamepad-connected-badge"
                    aria-label="Controle conectado"
                    title="Controle conectado"
                    className="w-8 h-8 rounded-full border border-white/15 bg-slate-950/75 backdrop-blur-sm text-sky-300 shadow-md flex items-center justify-center shrink-0"
                  >
                    <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                  </div>
                )}
                {showHeavyTransportHint && (
                  <div className="px-2.5 py-1 rounded-lg border border-white/15 bg-slate-950/70 backdrop-blur-sm text-[10.5px] font-medium text-slate-200/95 shadow-md tracking-tight">
                    <span>R1 (Toque): Transportar Pesados | R1 (Segurar): Andar de Ré / Lateral</span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* #region Hybrid Hotbar UI (Extracted to QuickHotbarHud) */}
          {/* Renderizado via componente memoizado QuickHotbarHud */}
          {/* #endregion */}

          {gameplayViewMode !== 'first_person_application' && !isFreeSimConfigOpen && !isBeforeAfterPhotoOpen && (
            <div className="fixed bottom-3 right-3 z-40 pointer-events-auto">
              {isGlbToolsMenuOpen && (
                <div
                  data-testid="glb-tools-floating-menu"
                  className="absolute bottom-full right-0 mb-2 w-72 max-w-[calc(100vw-24px)] max-h-[75vh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/95 p-2.5 shadow-[0_18px_45px_rgba(0,0,0,0.85)] flex flex-col gap-1.5 z-50"
                >
                  <div className="flex items-center justify-between px-1 pb-1.5 mb-0.5 border-b border-white/10">
                    <span className="text-[11px] font-extrabold tracking-wide text-slate-200 flex items-center gap-1.5">
                      <Settings className="w-3.5 h-3.5 text-sky-400" />
                      <span>Modelos 3D (.GLB)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsGlbToolsMenuOpen(false)}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title="Fechar Menu de Modelos 3D"
                      aria-label="Fechar Menu de Modelos 3D"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="load-paulao-glb-btn"
                    disabled={isLoadingPaulaoGlb}
                    onClick={() => glbFileInputRef.current?.click()}
                    title={
                      loadedPaulaoGlbName
                        ? `Modelo 3D ativo: ${loadedPaulaoGlbName} (clique para trocar)`
                        : 'Carregar modelo 3D do Paulão (.glb ou .gltf)'
                    }
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      loadedPaulaoGlbName
                        ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-900/90 hover:bg-slate-800 border-amber-400/35 text-amber-100'
                    }`}
                  >
                    <span className="truncate">
                      {isLoadingPaulaoGlb
                        ? '⏳ Carregando 3D...'
                        : loadedPaulaoGlbName
                          ? '📦 Trocar Paulão 3D (.GLB)'
                          : '📦 Carregar Paulão 3D (.GLB)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="load-misturador-glb-btn"
                    disabled={isLoadingMisturadorGlb}
                    onClick={() => misturadorFileInputRef.current?.click()}
                    title={
                      loadedMisturadorGlbName
                        ? `Misturador 3D ativo: ${loadedMisturadorGlbName} (clique para trocar)`
                        : 'Carregar modelo 3D do Misturador na bancada (.glb ou .gltf)'
                    }
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      loadedMisturadorGlbName
                        ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-900/90 hover:bg-slate-800 border-cyan-400/35 text-cyan-100'
                    }`}
                  >
                    <span className="truncate">
                      {isLoadingMisturadorGlb
                        ? '⏳ Carregando Misturador...'
                        : loadedMisturadorGlbName
                          ? '🎛️ Trocar Misturador (.GLB)'
                          : '🎛️ Carregar Misturador (.GLB)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="load-garage-suv-glb-btn"
                    disabled={isLoadingGarageSuvGlb}
                    onClick={() => garageSuvFileInputRef.current?.click()}
                    title={
                      loadedGarageSuvGlbName
                        ? `SUV 3D da Garagem ativo: ${loadedGarageSuvGlbName} (clique para trocar)`
                        : 'Carregar modelo 3D do SUV da Garagem (.glb ou .gltf)'
                    }
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      loadedGarageSuvGlbName
                        ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-900/90 hover:bg-slate-800 border-indigo-400/35 text-indigo-100'
                    }`}
                  >
                    <span className="truncate">
                      {isLoadingGarageSuvGlb
                        ? '⏳ Carregando SUV...'
                        : loadedGarageSuvGlbName
                          ? '🚙 Trocar SUV (.GLB)'
                          : '🚙 Carregar SUV (.GLB)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="load-vapo-glb-btn"
                    disabled={isLoadingVapoGlb}
                    onClick={() => vapoFileInputRef.current?.click()}
                    title={
                      loadedVapoGlbName
                        ? `Lavadora Vapo 3D ativa: ${loadedVapoGlbName} (clique para trocar)`
                        : 'Carregar modelo 3D da Lavadora Vapo (.glb ou .gltf)'
                    }
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      loadedVapoGlbName
                        ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-900/90 hover:bg-slate-800 border-yellow-400/35 text-yellow-100'
                    }`}
                  >
                    <span className="truncate">
                      {isLoadingVapoGlb
                        ? '⏳ Carregando Vapo...'
                        : loadedVapoGlbName
                          ? '💦 Trocar Vapo (.GLB)'
                          : '💦 Carregar Vapo (.GLB)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="load-toolbox-glb-btn"
                    disabled={isLoadingToolboxGlb}
                    onClick={() => toolboxFileInputRef.current?.click()}
                    title={
                      loadedToolboxGlbName
                        ? `Caixa de Ferramentas 3D ativa: ${loadedToolboxGlbName} (clique para trocar)`
                        : 'Carregar modelo 3D da Caixa de Ferramentas do Paulão (.glb ou .gltf)'
                    }
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      loadedToolboxGlbName
                        ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-900/90 hover:bg-slate-800 border-amber-400/35 text-amber-100'
                    }`}
                  >
                    <span className="truncate">
                      {isLoadingToolboxGlb
                        ? '⏳ Carregando Caixa...'
                        : loadedToolboxGlbName
                          ? '🧰 Trocar Caixa (.GLB)'
                          : '🧰 Carregar Caixa (.GLB)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="toggle-extra-glb-menu-btn"
                    onClick={() => setIsExtraGlbMenuOpen((prev) => !prev)}
                    title="Carregar .GLB de Baldes, Galões e Aspirador (salvos no IndexedDB)"
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isExtraGlbMenuOpen
                        ? 'bg-sky-900/80 border-sky-300/60 text-white'
                        : 'bg-slate-900/90 hover:bg-slate-800 border-sky-400/35 text-sky-100'
                    }`}
                  >
                    <span className="truncate">📦 Baldes / Galões / Aspirador</span>
                    {isExtraGlbMenuOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 flex-shrink-0" />
                    )}
                  </button>

                  {isExtraGlbMenuOpen && (
                    <div className="pl-2 pt-1 flex flex-col gap-1.5 border-l border-white/10 ml-1.5">
                      <button
                        type="button"
                        disabled={isLoadingBucketYellowGlb}
                        onClick={() => bucketYellowFileInputRef.current?.click()}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          loadedBucketYellowGlbName
                            ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-200'
                            : 'bg-slate-900 hover:bg-slate-800 border-yellow-400/35 text-yellow-100'
                        }`}
                      >
                        {isLoadingBucketYellowGlb
                          ? '⏳ Carregando Balde Amarelo...'
                          : loadedBucketYellowGlbName
                            ? '🪣 Trocar Balde Amarelo (.GLB)'
                            : '🪣 Balde Amarelo (.GLB)'}
                      </button>
                      <button
                        type="button"
                        disabled={isLoadingBucketBlueGlb}
                        onClick={() => bucketBlueFileInputRef.current?.click()}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          loadedBucketBlueGlbName
                            ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-200'
                            : 'bg-slate-900 hover:bg-slate-800 border-blue-400/35 text-blue-100'
                        }`}
                      >
                        {isLoadingBucketBlueGlb
                          ? '⏳ Carregando Balde Azul...'
                          : loadedBucketBlueGlbName
                            ? '🪣 Trocar Balde Azul (.GLB)'
                            : '🪣 Balde Azul (.GLB)'}
                      </button>
                      <button
                        type="button"
                        disabled={isLoadingGallonResinGlb}
                        onClick={() => gallonResinFileInputRef.current?.click()}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          loadedGallonResinGlbName
                            ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-200'
                            : 'bg-slate-900 hover:bg-slate-800 border-amber-400/35 text-amber-100'
                        }`}
                      >
                        {isLoadingGallonResinGlb
                          ? '⏳ Carregando Galão Resina A...'
                          : loadedGallonResinGlbName
                            ? '🧴 Trocar Galão Resina A (.GLB)'
                            : '🧴 Galão Resina A (.GLB)'}
                      </button>
                      <button
                        type="button"
                        disabled={isLoadingGallonHardenerGlb}
                        onClick={() => gallonHardenerFileInputRef.current?.click()}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          loadedGallonHardenerGlbName
                            ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-200'
                            : 'bg-slate-900 hover:bg-slate-800 border-rose-400/35 text-rose-100'
                        }`}
                      >
                        {isLoadingGallonHardenerGlb
                          ? '⏳ Carregando Endurecedor B...'
                          : loadedGallonHardenerGlbName
                            ? '🧴 Trocar Endurecedor B (.GLB)'
                            : '🧴 Galão Endurecedor B (.GLB)'}
                      </button>
                      <button
                        type="button"
                        disabled={isLoadingVacuumGlb}
                        onClick={() => vacuumFileInputRef.current?.click()}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          loadedVacuumGlbName
                            ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-200'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-400/40 text-slate-100'
                        }`}
                      >
                        {isLoadingVacuumGlb
                          ? '⏳ Carregando Aspirador...'
                          : loadedVacuumGlbName
                            ? '🧹 Trocar Aspirador (.GLB)'
                            : '🧹 Aspirador Industrial (.GLB)'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="relative group">
                <button
                  type="button"
                  data-testid="toggle-glb-tools-drawer-btn"
                  onClick={() => setIsGlbToolsMenuOpen((prev) => !prev)}
                  title="Modelos 3D (.GLB)"
                  aria-label="Abrir menu de modelos 3D (.GLB)"
                  aria-expanded={isGlbToolsMenuOpen}
                  className={`h-10 px-3 rounded-xl border text-[11px] font-bold shadow-lg transition-all duration-200 cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    isGlbToolsMenuOpen
                      ? 'bg-slate-900/95 border-sky-400/60 text-white'
                      : 'bg-slate-900/60 hover:bg-slate-900/90 border-white/15 hover:border-sky-400/45 text-slate-200/85 hover:text-white'
                  }`}
                >
                  <Settings
                    className={`w-4 h-4 transition-transform duration-200 ${
                      isGlbToolsMenuOpen ? 'rotate-45 text-sky-400' : 'group-hover:rotate-45'
                    }`}
                  />
                  <span>3D</span>
                </button>
                {!isGlbToolsMenuOpen && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full right-0 mb-2 px-2.5 py-1 rounded-lg bg-slate-950/95 border border-white/15 text-[11px] font-semibold text-slate-100 whitespace-nowrap shadow-xl opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 z-50"
                  >
                    Modelos 3D (.GLB)
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* #region Bottom Central Compact Hotbar Slots 1-5 + Sapato Prego (Auto-Hide on F9 Calibration & Tecnopoxi Edition) */}
      {!TECNOPOXI_EDITION && isQuickHotbarVisible && !isDevCalibrationOpen && (
        <div
          data-testid="hybrid-hotbar-container"
          data-stage-group={hotbarStageGroup}
          className="fixed bottom-[14px] [@media(max-height:520px)]:bottom-2 left-1/2 -translate-x-1/2 z-[59] flex items-center justify-center gap-1.5 [@media(max-height:520px)]:gap-1 select-none pointer-events-auto max-w-[calc(100vw-16px)] sm:max-w-[calc(100vw-160px)]"
        >
          {/* Barra compacta contextual de 5 slots (~44px no desktop, reduzida em altura curta <=520px, zero blur no mobile/touch) */}
          <div className="flex items-center gap-1 [@media(max-height:520px)]:gap-0.5 p-1 [@media(max-height:520px)]:p-0.5 rounded-xl bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-950/90 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md border border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.7)]">
            {contextualHotbarSlots.map((slotDef, slotIdx) => {
              const isSlotLocked = slotIdx >= unlockedSlotsCount;
              const activeEquippedNorm = normalizeBeltToolId(equippedTool);
              const activeCurrentNorm = normalizeBeltToolId(currentTool);
              const isEquipped =
                slotDef.kind !== 'action' &&
                (slotDef.matchToolIds.includes(activeEquippedNorm) ||
                  slotDef.matchToolIds.includes(activeCurrentNorm) ||
                  (slotDef.slotKey === 'primer_putty' &&
                    (toolboxInventorySnapshot.leftItemId === 'primer_putty' ||
                      activeEquippedNorm === 'desempenadeira')));
              const collectedToolId =
                slotDef.matchToolIds.find((id) => collectedBeltTools.includes(id)) ?? null;
              const hasHeldToolForAction =
                activeEquippedNorm !== 'none' || activeCurrentNorm !== 'none';
              const isInBelt =
                slotDef.kind === 'action'
                  ? hasHeldToolForAction
                  : Boolean(collectedToolId || slotDef.isOneClickCombo);
              const iconToolId =
                isEquipped && activeEquippedNorm !== 'none'
                  ? slotDef.slotKey === 'primer_putty'
                    ? 'desempenadeira'
                    : activeEquippedNorm
                  : slotDef.thumbnailToolId || collectedToolId || slotDef.toolId;

              const renderSlotIcon = (dimmed = false) => {
                if (slotDef.actionId === 'clean_solvent') {
                  return (
                    <Droplets
                      className={`w-5 h-5 ${
                        dimmed ? 'text-sky-400/55' : 'text-sky-300'
                      }`}
                      aria-hidden="true"
                    />
                  );
                }
                if (slotDef.actionId === 'store_or_discard') {
                  return (
                    <RotateCcw
                      className={`w-4 h-4 ${
                        dimmed ? 'text-slate-400/60' : 'text-amber-300'
                      }`}
                      aria-hidden="true"
                    />
                  );
                }
                if (iconToolId === 'rolo_primer') {
                  return (
                    <div
                      className={`w-7 h-7 [@media(max-height:520px)]:w-5.5 [@media(max-height:520px)]:h-5.5 p-0.5 flex items-center justify-center select-none ${
                        dimmed ? 'opacity-50' : 'opacity-95'
                      }`}
                    >
                      <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
                        <rect x="36" y="44" width="8" height="24" rx="2" fill="#eab308" stroke="#0f172a" strokeWidth="2" />
                        <rect x="37" y="52" width="6" height="8" rx="1" fill="#0f172a" />
                        <path d="M40 44 V34 H58 V18 H48" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
                        <rect x="18" y="12" width="44" height="15" rx="3" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.8" />
                        <line x1="26" y1="12" x2="22" y2="27" stroke="#0284c7" strokeWidth="2.5" />
                        <line x1="36" y1="12" x2="32" y2="27" stroke="#0284c7" strokeWidth="2.5" />
                        <line x1="46" y1="12" x2="42" y2="27" stroke="#0284c7" strokeWidth="2.5" />
                        <line x1="56" y1="12" x2="52" y2="27" stroke="#0284c7" strokeWidth="2.5" />
                      </svg>
                    </div>
                  );
                }
                return (
                  <ToolThumbnail
                    toolId={iconToolId}
                    className={`w-7 h-7 [@media(max-height:520px)]:w-5.5 [@media(max-height:520px)]:h-5.5 object-contain ${
                      dimmed ? 'opacity-45 grayscale-[30%]' : 'opacity-95'
                    }`}
                  />
                );
              };

              const isRetiredPuttySlot =
                slotDef.kind !== 'action' &&
                (isRetiredPuttyTool(slotDef.toolId) ||
                  slotDef.matchToolIds.some((id) => isRetiredPuttyTool(id)));

              // Estado 1: LOCKED (Padlock / Bloqueado pela progressão do Cinto na Campanha)
              if (isSlotLocked) {
                return (
                  <button
                    key={`${hotbarStageGroup}-${slotIdx}`}
                    type="button"
                    data-testid={`hotbar-slot-${slotIdx}-locked`}
                    data-slot-key={slotDef.slotKey}
                    onClick={() => handleSelectBeltSlot(slotIdx)}
                    title={`🔒 Slot ${slotIdx + 1} Bloqueado (${slotDef.label}) — Evolua o Cinto na Campanha`}
                    aria-label={`Slot ${slotIdx + 1} bloqueado: ${slotDef.label}`}
                    className="relative w-11 h-11 min-w-[44px] min-h-[44px] [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:min-w-[36px] [@media(max-height:520px)]:min-h-[36px] rounded-lg border border-dashed border-slate-700/60 bg-slate-900/40 text-slate-500 hover:text-slate-400 hover:border-slate-600 flex flex-col items-center justify-center cursor-pointer transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                    <span className="text-[8.5px] font-black opacity-50 mt-0.5 leading-none">
                      {slotIdx + 1}
                    </span>
                  </button>
                );
              }

              // Estado 1B: RETIRED_PUTTY (Kit de massa depositado no papelão até nova obra)
              if (isRetiredPuttySlot && !isEquipped) {
                return (
                  <button
                    key={`${hotbarStageGroup}-${slotIdx}`}
                    type="button"
                    disabled={true}
                    data-testid={`hotbar-slot-${slotIdx}-retired`}
                    data-slot-key={slotDef.slotKey}
                    title={`${slotDef.label} — No papelão ✓`}
                    aria-label={`Slot ${slotIdx + 1}: ${slotDef.label}, No papelão ✓`}
                    className="relative w-11 h-11 min-w-[44px] min-h-[44px] [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:min-w-[36px] [@media(max-height:520px)]:min-h-[36px] rounded-lg border border-emerald-500/35 bg-slate-900/50 opacity-45 cursor-not-allowed line-through flex items-center justify-center shadow-inner"
                  >
                    {renderSlotIcon(true)}
                    <span className="absolute top-0.5 left-0.5 px-1 py-0.2 rounded bg-slate-900/90 border border-white/15 text-slate-400 text-[8.5px] font-bold leading-none">
                      {slotIdx + 1}
                    </span>
                    <span className="absolute -bottom-1 px-1 py-0.2 rounded bg-emerald-950/95 border border-emerald-400/50 text-emerald-300 text-[6.5px] font-black tracking-tight leading-none whitespace-nowrap shadow">
                      No papelão ✓
                    </span>
                  </button>
                );
              }

              // Estado 2: EQUIPPED (Ferramenta ou Combo ativo nas mãos do Paulão)
              if (isEquipped) {
                return (
                  <button
                    key={`${hotbarStageGroup}-${slotIdx}`}
                    type="button"
                    data-testid={`hotbar-slot-${slotIdx}-equipped`}
                    data-slot-key={slotDef.slotKey}
                    onClick={() => handleSelectBeltSlot(slotIdx)}
                    title={`${slotDef.label} (Equipada nas Mãos — Clique ou [${slotIdx + 1}] para guardar)`}
                    aria-label={`Slot ${slotIdx + 1}: ${slotDef.label}, equipada nas mãos`}
                    className="relative w-11 h-11 min-w-[44px] min-h-[44px] [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:min-w-[36px] [@media(max-height:520px)]:min-h-[36px] rounded-lg border-2 border-amber-400 bg-amber-950/70 shadow-[0_0_12px_rgba(245,158,11,0.5)] ring-1 ring-amber-400/50 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
                  >
                    {renderSlotIcon(false)}
                    <span className="absolute top-0.5 left-0.5 px-1 py-0.2 rounded bg-amber-400 text-slate-950 text-[8.5px] font-black leading-none shadow">
                      {slotIdx + 1}
                    </span>
                    {slotDef.comboBadge && (
                      <span className="absolute top-0.5 right-0.5 px-0.5 rounded bg-sky-400 text-slate-950 text-[7px] font-black leading-none shadow">
                        {slotDef.comboBadge}
                      </span>
                    )}
                    <span className="absolute -bottom-1 px-1 py-0.2 rounded bg-emerald-500 text-slate-950 text-[7px] font-black uppercase tracking-wider leading-none shadow">
                      USO
                    </span>
                  </button>
                );
              }

              // Estado 3: IN_BELT (No Cinto, Combo 1-clique pronto ou Ação contextual ativa)
              if (isInBelt) {
                return (
                  <button
                    key={`${hotbarStageGroup}-${slotIdx}`}
                    type="button"
                    data-testid={`hotbar-slot-${slotIdx}-in-belt`}
                    data-slot-key={slotDef.slotKey}
                    onClick={() => handleSelectBeltSlot(slotIdx)}
                    title={
                      slotDef.kind === 'action'
                        ? `${slotDef.label} (Ação rápida [${slotIdx + 1}])`
                        : slotDef.isOneClickCombo
                          ? `${slotDef.label} (Combo 1-clique — Clique ou [${slotIdx + 1}] para equipar)`
                          : `${slotDef.label} (No Cinto — Clique ou [${slotIdx + 1}] para equipar)`
                    }
                    aria-label={`Slot ${slotIdx + 1}: ${slotDef.label}`}
                    className={`relative w-11 h-11 min-w-[44px] min-h-[44px] [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:min-w-[36px] [@media(max-height:520px)]:min-h-[36px] rounded-lg border flex items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-md ${
                      isCarryingHeavyLoad
                        ? 'border-white/10 bg-slate-900/55 opacity-60'
                        : slotDef.actionId === 'clean_solvent'
                          ? 'border-sky-400/45 hover:border-sky-300 bg-sky-950/70 hover:bg-sky-900/80'
                          : slotDef.actionId === 'store_or_discard'
                            ? 'border-amber-400/45 hover:border-amber-300 bg-slate-900/90 hover:bg-slate-800/95'
                            : slotDef.isOneClickCombo
                              ? 'border-sky-400/50 hover:border-amber-400 bg-slate-900/95 hover:bg-slate-800'
                              : 'border-white/20 hover:border-sky-400/70 bg-slate-900/90 hover:bg-slate-800/95'
                    }`}
                  >
                    {renderSlotIcon(false)}
                    <span className="absolute top-0.5 left-0.5 px-1 py-0.2 rounded bg-slate-800 border border-white/20 text-slate-200 text-[8.5px] font-extrabold leading-none">
                      {slotIdx + 1}
                    </span>
                    {slotDef.comboBadge && (
                      <span className="absolute top-0.5 right-0.5 px-0.5 rounded bg-sky-500/90 text-slate-950 text-[7px] font-black leading-none shadow">
                        {slotDef.comboBadge}
                      </span>
                    )}
                  </button>
                );
              }

              // Estado 4: ON_TARP (Desbloqueado, aguardando coleta na lona/maleta/piso ou ação em espera)
              return (
                <button
                  key={`${hotbarStageGroup}-${slotIdx}`}
                  type="button"
                  data-testid={`hotbar-slot-${slotIdx}-on-tarp`}
                  data-slot-key={slotDef.slotKey}
                  onClick={() => handleSelectBeltSlot(slotIdx)}
                  title={
                    slotDef.kind === 'action'
                      ? `${slotDef.label} (Segure uma ferramenta para usar)`
                      : slotDef.kind === 'heavy_floor'
                        ? `${slotDef.label} — No piso/lona (aproxime-se e pressione [E])`
                        : `${slotDef.label} — Na Lona/Maleta (pegue na obra [E] para colocar no cinto)`
                  }
                  aria-label={`Slot ${slotIdx + 1}: ${slotDef.label}, na lona ou aguardando`}
                  className={`relative w-11 h-11 min-w-[44px] min-h-[44px] [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:min-w-[36px] [@media(max-height:520px)]:min-h-[36px] rounded-lg border border-dashed border-white/20 hover:border-amber-400/50 bg-slate-950/50 hover:bg-slate-900/70 flex items-center justify-center cursor-pointer transition-colors ${
                    isCarryingHeavyLoad ? 'opacity-50' : ''
                  }`}
                >
                  {renderSlotIcon(true)}
                  <span className="absolute top-0.5 left-0.5 px-1 py-0.2 rounded bg-slate-900/90 border border-white/15 text-slate-400 text-[8.5px] font-bold leading-none">
                    {slotIdx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Etapa 3 (Primer): Pílula de aviso/bloqueio — Proibido Sapato Prego no Primer */}
          {isQuickHotbarEtapa3 && !isQuickHotbarEtapa5 && (
            <button
              type="button"
              data-testid="hotbar-spiked-shoes-pill"
              data-primer-blocked={realismMode === 'guided' ? 'true' : 'false'}
              onClick={handleToggleHotbarSpikedShoes}
              title={
                isSpikedShoesEquipped
                  ? 'Proibido Sapato Prego no Primer! Clique ou pressione [C] / D-Pad ▼ para descalçar imediatamente'
                  : realismMode === 'guided'
                    ? 'Proibido Sapato Prego no Primer — bloqueado no Modo Guiado para não furar o selador'
                    : 'Proibido Sapato Prego no Primer — os pinos perfuram a película seladora'
              }
              aria-label="Proibido Sapato Prego no Primer"
              className={`h-11 [@media(max-height:520px)]:h-9 px-2 rounded-lg border flex items-center gap-1.5 transition-all duration-200 cursor-pointer shadow-md [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md active:scale-95 text-left ${
                isSpikedShoesEquipped
                  ? 'bg-rose-950/95 border-rose-400 text-rose-100 ring-2 ring-rose-500/70 animate-pulse'
                  : 'bg-rose-950/92 border-rose-500/70 text-rose-100 ring-1 ring-rose-500/35'
              }`}
            >
              <div className="relative w-6 h-6 rounded bg-slate-950/90 border border-rose-400/40 flex items-center justify-center shrink-0">
                <ToolThumbnail toolId="spiked_shoes" className="w-4 h-4 object-contain opacity-60" />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-rose-400 drop-shadow"
                >
                  ✕
                </span>
              </div>
              <div className="flex flex-col max-w-[116px]">
                <span className="text-[7.5px] font-black uppercase tracking-wide text-rose-300 leading-tight">
                  Proibido Sapato Prego no Primer
                </span>
                <span className="text-[7px] font-bold uppercase tracking-wider text-rose-200/80 leading-none mt-0.5">
                  {isSpikedShoesEquipped
                    ? 'Retirar! [C]'
                    : realismMode === 'guided'
                      ? 'Bloqueado · [C]'
                      : 'Aviso · [C]'}
                </span>
              </div>
            </button>
          )}

          {/* Etapa 5 (Resina): Pílula rápida obrigatória do Sapato Prego (Tecla C / D-Pad ▼ / Toque) */}
          {isQuickHotbarEtapa5 && (
            <button
              type="button"
              data-testid="hotbar-spiked-shoes-pill"
              data-near-fresh-resin={isNearFreshResinForSpikedPill ? 'true' : 'false'}
              onClick={handleToggleHotbarSpikedShoes}
              title={
                isSpikedShoesEquipped
                  ? 'Sapato Prego: CALÇADO nos pés ([C] / D-Pad ▼ / Clique para descalçar)'
                  : isNearFreshResinForSpikedPill
                    ? 'Resina fresca próxima! CALCE o Sapato Prego agora ([C] / D-Pad ▼ / Clique)'
                    : 'Sapato Prego: DESCALÇO! Calce antes de pisar na resina fresca ([C] / D-Pad ▼)'
              }
              aria-label={
                isSpikedShoesEquipped
                  ? 'Sapato Prego calçado nos pés, clique para descalçar'
                  : 'Sapato Prego descalço, clique para calçar'
              }
              className={`h-11 [@media(max-height:520px)]:h-9 px-2 rounded-lg border flex items-center gap-1.5 transition-all duration-200 cursor-pointer shadow-md [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-md active:scale-95 text-left ${
                isSpikedShoesEquipped
                  ? 'bg-emerald-950/92 border-emerald-400 text-emerald-100 ring-1 ring-emerald-500/40'
                  : isNearFreshResinForSpikedPill
                    ? 'bg-amber-950/95 border-amber-300 text-amber-50 ring-2 ring-amber-400/85 shadow-[0_0_16px_rgba(251,191,36,0.65)] animate-pulse'
                    : 'bg-amber-950/92 border-amber-400 text-amber-100 ring-1 ring-amber-500/50'
              }`}
            >
              <div className="w-6 h-6 rounded bg-slate-900/90 border border-white/10 flex items-center justify-center shrink-0">
                <ToolThumbnail toolId="spiked_shoes" className="w-4 h-4 object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="text-[7.5px] font-bold uppercase tracking-wider text-slate-300 leading-none">
                  Sapato Prego · C
                </span>
                <span
                  className={`text-[8px] font-black uppercase tracking-wider leading-none mt-0.5 ${
                    isSpikedShoesEquipped
                      ? 'text-emerald-400'
                      : isNearFreshResinForSpikedPill
                        ? 'text-amber-300'
                        : 'text-amber-400'
                  }`}
                >
                  {isSpikedShoesEquipped ? 'CALÇADO ✓' : 'CALÇAR !'}
                </span>
              </div>
            </button>
          )}
        </div>
      )}

      {/* Controles Touch Virtuais HUD (Overlay Mobile) */}
      <QuickHotbarHud
        isHotbarVisible={false}
        isEtapa5={false}
        beltSlots={effectiveBeltSlots}
        unlockedSlotsCount={unlockedSlotsCount}
        equippedTool={equippedTool}
        currentTool={currentTool}
        isSpikedShoesEquipped={isSpikedShoesEquipped}
        onSelectBeltSlot={handleSelectBeltSlot}
        onToggleSpikedShoes={handleToggleHotbarSpikedShoes}
        isTouchHudVisible={isTouchVirtualHudVisible}
        touchPreset={touchPreset}
        engineRef={engineRef}
        isTouchSprintActiveRef={isTouchSprintActiveRef}
        onTogglePhone={handleTogglePhoneFromTouch}
        showToast={showToast}
        isHoldingItem={Boolean(
          (equippedTool && equippedTool !== 'none') ||
            (currentTool && currentTool !== 'none') ||
            isCarryingHeavyLoad ||
            toolboxInventorySnapshot.rightItemId !== null ||
            toolboxInventorySnapshot.leftItemId !== null
        )}
        topRightSlotEl={topRightTouchSlotEl}
        hideTopPhoneButton={
          appMode === 'campaign' && gameplayViewMode !== 'first_person_application'
        }
      />
      {/* #endregion */}

      {/* #region Controls Settings Modal (Touch Presets & PC Key Remapping) Suspense */}
      {isControlsSettingsOpen && (
        <React.Suspense fallback={null}>
          <ControlsSettingsModal
            isOpen={isControlsSettingsOpen}
            touchPreset={touchPreset}
            showTouchHud={showTouchHud}
            keyBindings={keyBindings}
            onClose={handleCloseControlsSettings}
            onSelectTouchPreset={handleSelectTouchPreset}
            onToggleTouchHud={handleToggleTouchHud}
            onRemapKeyBinding={handleRemapKeyBinding}
            onRestoreDefaultBindings={handleRestoreDefaultBindings}
            showToast={showToast}
          />
        </React.Suspense>
      )}
      {/* #endregion */}

      {/* #region Free Sim Configurator Modal */}
      {!TECNOPOXI_EDITION && appMode === 'sandbox' && isFreeSimConfigOpen && (
        <div className="contents" ref={freeSimSlotWrapperRef}>
          <React.Suspense fallback={null}>
            <FreeSimConfiguratorModal
              isOpen={appMode === 'sandbox' && isFreeSimConfigOpen}
              initialRoomId={freeSimRoomId}
              initialSubstrate={freeSimSubstrate}
              initialPreppedBaseOnlyResin={freeSimPreppedBaseOnly}
              initialVinyl3DPreset={freeSimVinyl3DPreset}
              onConfirm={handleConfirmFreeSimConfig}
              onClose={handleCloseFreeSimConfig}
            />
          </React.Suspense>
          {freeSimRealismSlotEl &&
            createPortal(renderRealismModeSelector('sandbox'), freeSimRealismSlotEl)}
        </div>
      )}
      {/* #endregion */}

      {/* #region Before/After Photo Modal */}
      {isBeforeAfterPhotoOpen && (
        <React.Suspense fallback={null}>
          <BeforeAfterPhotoModal
            isOpen={isBeforeAfterPhotoOpen}
            beforePhotoUrl={beforePhotoDataUrl}
            afterPhotoUrl={afterPhotoDataUrl}
            roomLabel={ENVIRONMENTS_MAP[activeEnvironment]?.name}
            finishLabel={currentFinish.name}
            onUpdateAfterPhoto={() => {
              // #region Sprint D3 Manual After Photo Snapshot
              try {
                const snap = engineRef.current?.captureSnapshotDataUrl(1280, 0.82) ?? null;
                if (snap) setAfterPhotoDataUrl(snap);
              } catch {
                // Fallback seguro caso captureSnapshotDataUrl falhe
              }
              // #endregion
            }}
            onUpdateBeforePhoto={() => {
              // #region Sprint D3 Manual Before Photo Snapshot
              try {
                const snap = engineRef.current?.captureSnapshotDataUrl(1280, 0.82) ?? null;
                if (snap) setBeforePhotoDataUrl(snap);
              } catch {
                // Fallback seguro caso captureSnapshotDataUrl falhe
              }
              // #endregion
            }}
            onClose={() => setIsBeforeAfterPhotoOpen(false)}
          />
        </React.Suspense>
      )}
      {/* #endregion */}

      {/* #region Android Back Exit Confirmation Dialog */}
      {isBackExitConfirmOpen && (
        <div
          data-testid="android-back-exit-confirm-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="android-back-exit-title"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 pointer-events-auto"
        >
          <div className="w-full max-w-sm rounded-2xl border border-amber-400/50 bg-slate-950/95 p-5 shadow-2xl text-slate-100 space-y-4">
            <div className="space-y-1.5">
              <h2
                id="android-back-exit-title"
                className="text-base font-extrabold text-white leading-snug"
              >
                Voltar ao Menu Principal?
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                O progresso atual da obra será perdido.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                data-testid="android-back-continue-btn"
                onClick={() => setIsBackExitConfirmOpen(false)}
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-extrabold text-xs cursor-pointer transition-colors"
              >
                Continuar Obra
              </button>
              <button
                type="button"
                data-testid="android-back-exit-btn"
                onClick={() => {
                  setIsBackExitConfirmOpen(false);
                  handleReturnToMainMenu();
                }}
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-600/90 active:bg-rose-700 text-slate-100 border border-white/15 hover:border-rose-400/60 font-bold text-xs cursor-pointer transition-colors"
              >
                Sair da Obra
              </button>
            </div>
          </div>
        </div>
      )}
      {/* #endregion */}

      {/* Transição suave de zoom + fade-in ao iniciar modos pelo Menu Principal */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-[70] bg-slate-950 pointer-events-none transition-opacity duration-300 ${
          isMenuTransitioning ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {/* #region DevCalibrationPanel Lazy F9 Suspense */}
      {/* Painel Flutuante de Calibração 3D (Modo Dev — inicia oculto, carrega chunk sob demanda e abre instantaneamente com F9) */}
      {isDevCalibrationMounted && (
        <React.Suspense fallback={null}>
          <DevCalibrationPanelAutoOpenMount />
        </React.Suspense>
      )}
      {/* #endregion */}
    </div>
  );
}

export default App;
