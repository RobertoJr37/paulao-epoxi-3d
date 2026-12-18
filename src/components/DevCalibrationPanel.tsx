import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Sliders,
  Copy,
  Check,
  RotateCcw,
  X,
  GripHorizontal,
  Hand,
  Snowflake,
  ChevronLeft,
  ChevronRight,
  Play,
  Eye,
  Crosshair,
  Upload,
  Box,
  Trash2,
  ArrowDownToLine,
  Pencil,
  Move,
  RotateCw,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Award,
  CheckCircle2,
  Clock,
  CircleDot,
} from 'lucide-react';
import {
  DEV_CALIBRATION_TARGETS,
  DEV_SOCKET_POSE_TARGETS,
  UNIVERSAL_ACTION_PATTERNS,
  UNIVERSAL_CALIBRATION_CONTEXTS,
  UNIVERSAL_GIZMO_TARGETS,
  UNIVERSAL_POSTURE_PRESETS,
  type DevCalibrationTargetId,
  type DevHandTargetId,
  type DevPostureTargetId,
  type DevSocketPoseArmJointKey,
  type DevSocketPoseId,
  type DevStaticCalibrationPoseId,
  type UniversalActionPatternId,
  type UniversalCalibrationContextId,
  type UniversalGizmoTargetId,
  getDevCalibrationState,
  getDevSocketPoseState,
  getHandSurfaceClampEnabled,
  getDevStaticPoseFreezeState,
  getUniversalCalibratableItems,
  getUniversalCalibratorState,
  getRawUniversalItemContextCalibration,
  getUniversalItemContextCalibration,
  isDevCalibrationNonZero,
  isStaticPoseTargetId,
  isUniversalContextEntryModified,
  setDevCalibrationAxis,
  setDevHandElbowHeight,
  setDevHandFingerPose,
  setDevPosture,
  setDevSocketPoseActiveId,
  setDevSocketPoseArmAxis,
  setDevSocketPoseOffsetAxis,
  setDevSocketPosePreviewLocked,
  setHandSurfaceClampEnabled,
  setDevStaticPoseFreeze,
  setDevStaticPoseTimeline,
  stepDevStaticPoseFrame,
  clearDevStaticPoseFreeze,
  flushUniversalCalibrationStorage,
  setUniversalActionDynamicsPatch,
  setUniversalActionWorkOffsetAxis,
  setUniversalArmJointsPatch,
  setUniversalArmTransformAxis,
  setUniversalCalibratorActiveContext,
  setUniversalCalibratorActiveItem,
  setUniversalFingersPatch,
  setUniversalGizmoMode,
  setUniversalGizmoTarget,
  setUniversalHeadNeckPatch,
  setUniversalIndependentPoseOverride,
  setUniversalLegFootPatch,
  setUniversalLiveContextPreview,
  setUniversalObjectScale,
  setUniversalObjectTransformAxis,
  setUniversalPanelOpen,
  setUniversalSimulateActionR2,
  setUniversalEditingKeyframe,
  setUniversalDevActionPhaseOverride,
  copyBasePoseToActionEndPose,
  clearActionEndPose,
  setUniversalTorsoPelvisPatch,
  applyUniversalPosturePreset,
  selectCurrentlyEquippedItemInUniversalCalibrator,
  resetDevCalibrationTarget,
  resetAllDevCalibration,
  resetDevSocketPoseEntry,
  resetAllDevSocketPoses,
  resetUniversalItemContext,
  resetAllUniversalItemCalibrations,
  subscribeDevCalibration,
  buildDevCalibrationExportJson,
  buildDevSocketPoseExportJson,
  buildUniversalFullCalibrationJson,
  buildUniversalItemCalibrationJson,
  type StationPropCalibId,
  getStationPropsCalibState,
  isStationContainerPropCalibModified,
  isDrawerSlotsCalibModified,
  setStationContainerPropCalibAxis,
  setStationContainerPropCalibRotY,
  setStationContainerPropCalibScale,
  resetStationContainerPropCalib,
  setDrawerSlotsCalibOffsetAxis,
  setDrawerSlotsCalibSpacing,
  setDrawerSlotsCalibScale,
  resetDrawerSlotsCalib,
  resetAllStationPropsCalib,
  buildStationPropsCalibExportJson,
  triggerStationPropsCalibPreviewDrawer,
  createDefaultKneelWorkPose,
  setDevKneelWorkPose,
  getDevEpiCalibrationState,
  getDevEpiPreviewForceVisible,
  setDevEpiPreviewForceVisible,
  isDevEpiItemModified,
  setDevEpiTransformAxis,
  setDevEpiScale,
  setDevSapatoStrapOption,
  resetDevEpiCalibration,
  resetAllDevEpiCalibration,
  buildDevEpiCalibrationExportJson,
  WORKBENCH_DOSAGE_3P_ARM_BONES,
  isWorkbenchDosage3PModified,
  setWorkbenchDosage3PStand,
  setWorkbenchDosage3PCamera,
  setWorkbenchDosage3PArmBoneAxis,
  setWorkbenchDosage3PPourArmBoneAxis,
  copyWorkbenchDosage3PArmsPoseToPour,
  setWorkbenchDosage3PFreezePourPreview,
  setWorkbenchDosage3PFreezePourProgress,
  setWorkbenchDosage3PPourGallonOffsetAxis,
  setWorkbenchDosage3PPourHandsPose,
  setWorkbenchDosage3PPourHardenerArmBoneAxis,
  copyWorkbenchDosage3PArmsPoseToHardenerPour,
  setWorkbenchDosage3PPourHardenerOffsetAxis,
  setWorkbenchDosage3PPourHardenerHandsPose,
  copyWorkbenchResinPourToHardener,
  resetWorkbenchDosage3PIkOffsets,
  setWorkbenchDosage3PPourIkOffsetBoneAxis,
  resetWorkbenchDosage3P,
  setWorkbenchDosage3PPourSpoutOffsetAxis,
  setWorkbenchDosage3PHardenerRestOffsetAxis,
  getFloorMixing1P,
  updateFloorMixing1P,
  resetFloorMixing1P,
  isFloorMixing1PModified,
  type FloorMixing1PPreviewMode,
  getLivePoleGripConfig,
  getLiveToolFineTuneEntry,
  getLiveEquippedToolId,
  setLivePoleGripConfigBatch,
  setLivePoleGripField,
  setLiveToolFineTuneAxis,
  resetLiveToolFineTune,
  buildLiveToolFineTuneExportText,
  type Tool3PWorkOffsetKey,
  setTool3PWorkOffsetAxis,
  resetTool3PWorkOffset,
  isTool3PWorkOffsetModified,
} from '../scene/devCalibration.ts';
import {
  REPLACEABLE_SCENE_TARGETS,
  type GlbAddCategory,
  type GlbUsageMode,
  type PersistedGlbModelEntry,
  buildGlbPositionsExportJson,
  getGlbManagerSnapshot,
  importGlbFileFromDisk,
  removeGlbEntry,
  setSelectedGlbEntryId,
  snapGlbModelToFloor,
  subscribeGlbModels,
  updateGlbEntryMeta,
  updateGlbEntryTransform,
} from '../scene/glbModelManager.ts';
// #region F9_SCORE_AND_BENCHMARK_2026_12_16
export interface ProjectScoreSummary {
  overallScore: number;
  maxScore: number;
  stageLabel: string;
  updatedAt: string;
  progressPercent: number;
}

export interface ProjectScorePillar {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  summary: string;
}

export interface ProjectMarketBenchmarkItem {
  rank: number;
  name: string;
  score: number;
  maxScore: number;
  badge?: string;
  isLeader?: boolean;
}

export interface ProjectTimelineMilestone {
  id: string;
  phase: string;
  title: string;
  period: string;
  score: string;
  status: 'done' | 'current' | 'upcoming';
  highlights: string[];
}

export const PROJECT_SCORE_SUMMARY: ProjectScoreSummary = {
  overallScore: 9.8,
  maxScore: 10,
  stageLabel: '16/12/2026 — Pré-Tecnopoxi',
  updatedAt: '16/12/2026',
  progressPercent: 98,
};

export const PROJECT_SCORE_PILLARS: ReadonlyArray<ProjectScorePillar> = [
  {
    id: 'fidelidade_tecnica',
    label: 'Fidelidade Técnica',
    score: 9.9,
    maxScore: 10,
    summary: 'Espátula com estrias de argamassa, cacos rachados Zero-GC e balança 2:1 autoritativa.',
  },
  {
    id: 'sistemas_espaciais_zerogc',
    label: 'Sistemas Espaciais Zero-GC',
    score: 9.8,
    maxScore: 10,
    summary: 'Gerenciamento otimizado de instâncias Three.js sem alocação em loops de render e física determinística.',
  },
  {
    id: 'animacao_staging_3p',
    label: 'Animação & Staging 3P',
    score: 9.8,
    maxScore: 10,
    summary: 'Quaternion SLERP sem torção, dedos/polegares calibráveis e postura real corrigida na bancada.',
  },
  {
    id: 'ux_hud_guiado',
    label: 'UX/HUD Guiado',
    score: 9.8,
    maxScore: 10,
    summary: 'Celular do Paulão, guias visuais em tempo real, painel F9 e relatórios de conformidade da obra.',
  },
  {
    id: 'audio_feedback',
    label: 'Áudio & Feedback',
    score: 9.8,
    maxScore: 10,
    summary: 'Sintetizadores Web Audio pré-alocados para scraper, soprador térmico, microbolhas e alto-falante.',
  },
  {
    id: 'performance_zerogc',
    label: 'Performance Zero-GC',
    score: 9.9,
    maxScore: 10,
    summary: '60 FPS estáveis com reciclagem de objetos, ausência de garbage collection spikes e loop otimizado.',
  },
];

export const PROJECT_MARKET_BENCHMARKS: ReadonlyArray<ProjectMarketBenchmarkItem> = [
  {
    rank: 1,
    name: 'Paulão Epóxi 3D (v1.0 RC / Pré-Tecnopoxi)',
    score: 94.5,
    maxScore: 100,
    badge: 'Líder de Nicho',
    isLeader: true,
  },
  {
    rank: 2,
    name: 'PowerWash Simulator',
    score: 86.5,
    maxScore: 100,
  },
  {
    rank: 3,
    name: 'Car Mechanic Simulator',
    score: 80.8,
    maxScore: 100,
  },
  {
    rank: 4,
    name: 'House Flipper',
    score: 75.5,
    maxScore: 100,
  },
];

export const FUTURE_GOALS_LADDER = 'v1.1: 95.2 | DLC v1.2 (River Tables): 97.0 | v2.0 AAA: 99.5';

export const PROJECT_TIMELINE_MILESTONES: ReadonlyArray<ProjectTimelineMilestone> = [
  {
    id: 'fase_1',
    phase: 'Fase 1',
    title: 'Conceito, Roteiro e Protótipo 2.5D',
    period: 'Nov/2026',
    score: 'Score 3.0/10',
    status: 'done',
    highlights: [
      'Identidade do Paulão (sprites 2.5D).',
      'Roteiro da campanha e pesquisa técnica da proporção 2:1 em peso.',
      'Definição dos ambientes iniciais do simulador.',
    ],
  },
  {
    id: 'fase_2',
    phase: 'Fase 2',
    title: 'Motor 3D, Mecânicas Core e Campanha 1–6',
    period: 'Nov/2026',
    score: 'Score 6.2/10',
    status: 'done',
    highlights: [
      'Three.js + React + TS com Etapas 1 a 6 e Simulador Livre.',
      'Estação de Mistura (balança 2:1 e 4 passos) e Snap do Palete.',
      'Caixa de Ferramentas, Celular do Paulão e Laudo Técnico unificado.',
    ],
  },
  {
    id: 'fase_3',
    phase: 'Fase 3',
    title: 'Assets .glb (Draco), Painel F9 e Travas',
    period: 'Nov–Dez/2026',
    score: 'Score 7.6/10',
    status: 'done',
    highlights: [
      '5 modelos .glb iniciais com compressão Draco e ícones .webp padronizados.',
      'Calibrador ao vivo F9 integrado ao cenário 3D.',
      'Criação de REGRAS_SEGURANCA.md e EPOXIPRO3D_DOSSIE_PROJETO.md.',
    ],
  },
  {
    id: 'fase_4',
    phase: 'Fase 4',
    title: 'Polimento 3ª Pessoa na Bancada e Novos .glb',
    period: 'Dez/2026',
    score: 'Score 8.4/10',
    status: 'done',
    highlights: [
      'Quaternion SLERP sem torção, dedos/polegares calibráveis e postura real corrigida.',
      'Resina A calibrada (0.00 e 1.00) e perfil separado do Endurecedor B.',
      'Integração de regua_nivel.glb e galao_resina_sem_tampa.glb na bancada.',
    ],
  },
  {
    id: 'fase_5',
    phase: 'Fase 5',
    title: 'Polimento Final v1.0 RC e Pré-Tecnopoxi',
    period: '16/12/2026',
    score: 'Score 9.8/10',
    status: 'current',
    highlights: [
      'Marco 16/12/2026 — Pré-Tecnopoxi.',
      'Fidelidade Técnica (9.9) e Performance Zero-GC (9.9).',
      'Sistemas Espaciais, Animação 3P, UX/HUD e Áudio com 9.8.',
      'Espátula com estrias de argamassa + cacos rachados Zero-GC.',
    ],
  },
  {
    id: 'fase_6',
    phase: 'Fase 6',
    title: 'Release Candidate v1.0 e Deploy Oficial',
    period: 'Próximo Marco',
    score: 'Meta 9.9–10.0/10',
    status: 'upcoming',
    highlights: [
      'Auditoria de assets sem 404 e validação de 60 FPS estável em notebooks comuns.',
      'Apresentação comercial e integração Tecnopoxi oficial.',
      'Build de produção limpo e publicação oficial na Vercel.',
    ],
  },
];

export function buildProjectScoreTimelineMarkdown(): string {
  const lines: string[] = [
    '# Paulão Epóxi 3D — Relatório Oficial de Score & Benchmark (16/12/2026)',
    '',
    '## 1. Medidor Geral do Projeto',
    `- **Score Geral:** ${PROJECT_SCORE_SUMMARY.overallScore.toFixed(1)} / ${PROJECT_SCORE_SUMMARY.maxScore} (${PROJECT_SCORE_SUMMARY.progressPercent}%)`,
    `- **Estágio Atual:** ${PROJECT_SCORE_SUMMARY.stageLabel}`,
    `- **Atualizado em:** ${PROJECT_SCORE_SUMMARY.updatedAt}`,
    `- **Progresso rumo à v1.0:** ${PROJECT_SCORE_SUMMARY.progressPercent}%`,
    '',
    '## 2. Comparação de Mercado (Matriz Benchmark 0 a 100)',
    '',
  ];

  for (const item of PROJECT_MARKET_BENCHMARKS) {
    const badgeText = item.badge ? ` *(${item.badge})*` : '';
    lines.push(
      `- **${item.rank}º ${item.name}:** **${item.score.toFixed(1)} / ${item.maxScore}**${badgeText}`
    );
  }

  lines.push(
    '',
    `> **Escada de Metas Futuras:** ${FUTURE_GOALS_LADDER}`,
    '',
    '## 3. Avaliação por Pilar (6 Pilares Internos)',
    ''
  );

  for (const pillar of PROJECT_SCORE_PILLARS) {
    lines.push(
      `- **${pillar.label}:** ${pillar.score.toFixed(1)} / ${pillar.maxScore} — ${pillar.summary}`
    );
  }

  lines.push('', '## 4. Linha do Tempo (Fase 1 → Fase 6)', '');

  for (const m of PROJECT_TIMELINE_MILESTONES) {
    const statusText =
      m.status === 'done' ? 'Concluído' : m.status === 'current' ? 'Marco Atual' : 'Próximos Passos';
    lines.push(
      `- **${m.phase} — ${m.title}** (${m.period} | ${m.score} | ${statusText})`
    );
    for (const h of m.highlights) {
      lines.push(`  - ${h}`);
    }
  }

  return lines.join('\n');
}
// #endregion

const DEG_TO_RAD = Math.PI / 180;

const POS_AXES: Array<{ axis: 'x' | 'y' | 'z'; label: string; color: string }> = [
  { axis: 'x', label: 'Pos X', color: 'text-rose-400' },
  { axis: 'y', label: 'Pos Y', color: 'text-emerald-400' },
  { axis: 'z', label: 'Pos Z', color: 'text-sky-400' },
];

const ROT_AXES: Array<{ axis: 'x' | 'y' | 'z'; label: string; color: string }> = [
  { axis: 'x', label: 'Rot X', color: 'text-rose-400' },
  { axis: 'y', label: 'Rot Y', color: 'text-emerald-400' },
  { axis: 'z', label: 'Rot Z', color: 'text-sky-400' },
];

const TOOL_3P_WORK_OFFSET_BLOCKS: ReadonlyArray<{
  key: Tool3PWorkOffsetKey;
  title: string;
  testId: string;
}> = [
  {
    key: 'spiritLevelWorkOffset',
    title: 'Regua de Nivel (Trabalho 3P)',
    testId: 'dev-calib-spirit-level-work-offset',
  },
  {
    key: 'sanderWorkOffset',
    title: 'Lixadeira Orbital (Mao 3P)',
    testId: 'dev-calib-sander-work-offset',
  },
];

const TOOL_3P_WORK_POS_AXES: ReadonlyArray<{
  axis: 'posX' | 'posY' | 'posZ';
  label: string;
  color: string;
}> = [
  { axis: 'posX', label: 'posX', color: 'text-rose-400' },
  { axis: 'posY', label: 'posY', color: 'text-emerald-400' },
  { axis: 'posZ', label: 'posZ', color: 'text-sky-400' },
];

const TOOL_3P_WORK_ROT_AXES: ReadonlyArray<{
  axis: 'rotX' | 'rotY' | 'rotZ';
  label: string;
  color: string;
}> = [
  { axis: 'rotX', label: 'rotX', color: 'text-rose-400' },
  { axis: 'rotY', label: 'rotY', color: 'text-emerald-400' },
  { axis: 'rotZ', label: 'rotZ', color: 'text-sky-400' },
];

const SOCKET_ARM_JOINTS: ReadonlyArray<{
  key: DevSocketPoseArmJointKey;
  label: string;
}> = [
  { key: 'leftShoulderRotDeg', label: 'Ombro Esquerdo (Rot X, Y, Z)' },
  { key: 'rightShoulderRotDeg', label: 'Ombro Direito (Rot X, Y, Z)' },
  { key: 'leftElbowRotDeg', label: 'Cotovelo Esquerdo (Rot X, Y, Z)' },
  { key: 'rightElbowRotDeg', label: 'Cotovelo Direito (Rot X, Y, Z)' },
];

interface PaulaoLiveToolGripCalibrationSnapshot {
  toolId: string | null;
  isLongHandle: boolean;
  posOffset: { x: number; y: number; z: number };
  rotOffsetDeg: { x: number; y: number; z: number };
  snapBothHandsToPole: boolean;
  upperHandSlide: number;
  lowerHandSlide: number;
  polePitchDeg: number;
  bladeForwardDist: number;
  torsoYawDeg: number;
  spineLeanDeg: number;
  elbowPoleLeftDeg: number;
  elbowPoleRightDeg: number;
  swapTopHand: boolean;
}

type PaulaoLiveToolGripCalibrationPatch = Omit<
  Partial<PaulaoLiveToolGripCalibrationSnapshot>,
  'posOffset' | 'rotOffsetDeg'
> & {
  posOffset?: { x?: number; y?: number; z?: number };
  rotOffsetDeg?: { x?: number; y?: number; z?: number };
};

interface PaulaoLiveToolGripBridge {
  liveToolGripCalibration?: PaulaoLiveToolGripCalibrationSnapshot;
  setLiveToolGripCalibration?: (
    patch: PaulaoLiveToolGripCalibrationPatch,
    targetToolId?: string | null
  ) => void;
  resetLiveToolGripCalibration?: (targetToolId?: string | null) => void;
  exportLiveToolGripCalibrationJson?: (targetToolId?: string | null) => string;
}

function getPaulaoLiveGripBridge(): PaulaoLiveToolGripBridge | null {
  if (typeof window === 'undefined') return null;
  const sim = (
    window as unknown as {
      __SIM_DEBUG__?: { paulao?: PaulaoLiveToolGripBridge };
    }
  ).__SIM_DEBUG__;
  return sim?.paulao ?? null;
}

export const DevCalibrationPanel: React.FC = () => {
  // Inicia 100% oculto; abre/fecha exclusivamente ao pressionar F9
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<
    | 'universal_calibrator'
    | 'glb_models'
    | 'socket_calibrator'
    | 'general_ik'
    | 'station_props'
    | 'epi_calibrator'
    | 'score_timeline'
  >('universal_calibrator');
  const [lastTabByGroup, setLastTabByGroup] = useState<{
    character_poses: 'general_ik' | 'socket_calibrator' | 'epi_calibrator';
    workbench_3d: 'universal_calibrator' | 'station_props' | 'glb_models';
    qa_progress: 'score_timeline';
  }>({
    character_poses: 'general_ik',
    workbench_3d: 'universal_calibrator',
    qa_progress: 'score_timeline',
  });
  const activeTabGroup: 'character_poses' | 'workbench_3d' | 'qa_progress' =
    activeTab === 'general_ik' ||
    activeTab === 'socket_calibrator' ||
    activeTab === 'epi_calibrator'
      ? 'character_poses'
      : activeTab === 'score_timeline'
        ? 'qa_progress'
        : 'workbench_3d';
  const selectTabInGroup = (
    group: 'character_poses' | 'workbench_3d' | 'qa_progress',
    tab:
      | 'universal_calibrator'
      | 'glb_models'
      | 'socket_calibrator'
      | 'general_ik'
      | 'station_props'
      | 'epi_calibrator'
      | 'score_timeline'
  ) => {
    setActiveTab(tab);
    setLastTabByGroup((prev) => ({ ...prev, [group]: tab }));
  };
  const [selectedTarget, setSelectedTarget] = useState<DevCalibrationTargetId>('left_hand');
  const [, setTick] = useState(0);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [socketCopiedFeedback, setSocketCopiedFeedback] = useState(false);
  const [univFullCopiedFeedback, setUnivFullCopiedFeedback] = useState(false);
  const [univItemCopiedFeedback, setUnivItemCopiedFeedback] = useState(false);
  const [univPreviewDefaultFeedback, setUnivPreviewDefaultFeedback] = useState(false);
  const [glbJsonCopiedFeedback, setGlbJsonCopiedFeedback] = useState(false);
  const [propsJsonCopiedFeedback, setPropsJsonCopiedFeedback] = useState(false);
  const [epiJsonCopiedFeedback, setEpiJsonCopiedFeedback] = useState(false);
  const [wb3PCopiedFeedback, setWb3PCopiedFeedback] = useState(false);
  const [scoreMdCopiedFeedback, setScoreMdCopiedFeedback] = useState(false);
  const [liveToolFineCopiedFeedback, setLiveToolFineCopiedFeedback] = useState(false);
  const [liveEquippedToolId, setLiveEquippedToolId] = useState<string | null>(() =>
    getLiveEquippedToolId()
  );
  const [laserMeterFineTarget, setLaserMeterFineTarget] = useState<
    'laser_meter' | 'laser_meter_hand'
  >('laser_meter');
  const [lastQaStep, setLastQaStep] = useState<string | null>(null);
  const [workbench3POpen, setWorkbench3POpen] = useState(false);
  const [floorMix1POpen, setFloorMix1POpen] = useState(false);
  const [wb3pPourComponent, setWb3pPourComponent] = useState<'resin' | 'hardener'>('resin');
  const [activePreviewDrawer, setActivePreviewDrawer] = useState<number | null>(null);
  const [glbImportMode, setGlbImportMode] = useState<GlbUsageMode>('replace');
  const [glbReplaceTargetId, setGlbReplaceTargetId] = useState<string>(
    REPLACEABLE_SCENE_TARGETS[0].id
  );
  const [glbNewCustomName, setGlbNewCustomName] = useState<string>('objeto_custom');
  const [glbNewCategory, setGlbNewCategory] = useState<GlbAddCategory>('decorative');
  const [glbUploadBusy, setGlbUploadBusy] = useState(false);
  const [glbStatusMsg, setGlbStatusMsg] = useState<string | null>(null);
  const glbFileInputRef = useRef<HTMLInputElement | null>(null);
  const [equippedSelectMsg, setEquippedSelectMsg] = useState<string | null>(null);
  const [openBodySections, setOpenBodySections] = useState<{
    headTorso: boolean;
    armJoints: boolean;
    fingers: boolean;
    legs: boolean;
  }>({
    headTorso: true,
    armJoints: false,
    fingers: true,
    legs: false,
  });
  const [panelPos, setPanelPos] = useState<{ x: number; y: number }>({ x: 16, y: 16 });
  const dragRef = useRef<{
    dragging: boolean;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  }>({ dragging: false, startClientX: 0, startClientY: 0, origX: 16, origY: 16 });
  const copyTimerRef = useRef<number | null>(null);
  const socketCopyTimerRef = useRef<number | null>(null);
  const univFullCopyTimerRef = useRef<number | null>(null);
  const univItemCopyTimerRef = useRef<number | null>(null);
  const univPreviewDefaultTimerRef = useRef<number | null>(null);
  const glbJsonCopyTimerRef = useRef<number | null>(null);
  const propsJsonCopyTimerRef = useRef<number | null>(null);
  const epiJsonCopyTimerRef = useRef<number | null>(null);
  const wb3PCopyTimerRef = useRef<number | null>(null);
  const scoreMdCopyTimerRef = useRef<number | null>(null);
  const liveToolFineCopyTimerRef = useRef<number | null>(null);
  const glbStatusTimerRef = useRef<number | null>(null);
  const equippedMsgTimerRef = useRef<number | null>(null);

  // Atalho exclusivo F9 para abrir/fechar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  // Subscreve mudanças dos stores para re-renderizar sliders
  useEffect(() => {
    const unsubCalib = subscribeDevCalibration(() => {
      setTick((n) => n + 1);
    });
    const unsubGlb = subscribeGlbModels(() => {
      setTick((n) => n + 1);
    });
    return () => {
      unsubCalib();
      unsubGlb();
    };
  }, []);

  // Garante descongelamento automático e sincroniza flag panelOpen do Gizmo 3D sempre que F9 abrir/fechar
  useEffect(() => {
    setUniversalPanelOpen(isOpen);
    if (!isOpen) {
      clearDevStaticPoseFreeze();
      setDevSocketPosePreviewLocked(false);
      setUniversalLiveContextPreview(false);
      setUniversalSimulateActionR2(false);
      setDevEpiPreviewForceVisible(false);
      setActivePreviewDrawer(null);
      triggerStationPropsCalibPreviewDrawer(-1);
    }
  }, [isOpen]);

  // Sincroniza ferramenta atualmente equipada no Paulão enquanto a aba Personagem & Poses está aberta
  useEffect(() => {
    if (!isOpen || activeTabGroup !== 'character_poses') return;
    const syncTool = () => {
      const bridgeToolId = getPaulaoLiveGripBridge()?.liveToolGripCalibration?.toolId;
      const next = bridgeToolId !== undefined ? bridgeToolId : getLiveEquippedToolId();
      setLiveEquippedToolId((prev) => (prev === next ? prev : next));
    };
    syncTool();
    const timer = window.setInterval(syncTool, 250);
    return () => window.clearInterval(timer);
  }, [isOpen, activeTabGroup]);

  useEffect(() => {
    return () => {
      setUniversalPanelOpen(false);
      clearDevStaticPoseFreeze();
      setDevSocketPosePreviewLocked(false);
      setUniversalLiveContextPreview(false);
      setUniversalSimulateActionR2(false);
      setDevEpiPreviewForceVisible(false);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (socketCopyTimerRef.current !== null) {
        window.clearTimeout(socketCopyTimerRef.current);
      }
      if (univFullCopyTimerRef.current !== null) {
        window.clearTimeout(univFullCopyTimerRef.current);
      }
      if (univItemCopyTimerRef.current !== null) {
        window.clearTimeout(univItemCopyTimerRef.current);
      }
      if (glbJsonCopyTimerRef.current !== null) {
        window.clearTimeout(glbJsonCopyTimerRef.current);
      }
      if (propsJsonCopyTimerRef.current !== null) {
        window.clearTimeout(propsJsonCopyTimerRef.current);
      }
      if (epiJsonCopyTimerRef.current !== null) {
        window.clearTimeout(epiJsonCopyTimerRef.current);
      }
      if (wb3PCopyTimerRef.current !== null) {
        window.clearTimeout(wb3PCopyTimerRef.current);
      }
      if (liveToolFineCopyTimerRef.current !== null) {
        window.clearTimeout(liveToolFineCopyTimerRef.current);
      }
      if (scoreMdCopyTimerRef.current !== null) {
        window.clearTimeout(scoreMdCopyTimerRef.current);
      }
      if (glbStatusTimerRef.current !== null) {
        window.clearTimeout(glbStatusTimerRef.current);
      }
      if (equippedMsgTimerRef.current !== null) {
        window.clearTimeout(equippedMsgTimerRef.current);
      }
    };
  }, []);

  // Posiciona inicialmente no canto superior direito ao abrir pela primeira vez
  const initializedPosRef = useRef(false);
  useEffect(() => {
    if (isOpen && !initializedPosRef.current && typeof window !== 'undefined') {
      initializedPosRef.current = true;
      const panelWidth = 384;
      setPanelPos({
        x: Math.max(12, window.innerWidth - panelWidth - 16),
        y: 16,
      });
    }
  }, [isOpen]);

  // Arraste livre pela barra de título
  const handleHeaderPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest('button')) return;
      e.preventDefault();
      e.stopPropagation();
      dragRef.current = {
        dragging: true,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: panelPos.x,
        origY: panelPos.y,
      };
      const onMove = (ev: PointerEvent) => {
        if (!dragRef.current.dragging) return;
        const dx = ev.clientX - dragRef.current.startClientX;
        const dy = ev.clientY - dragRef.current.startClientY;
        const maxX = Math.max(12, window.innerWidth - 392);
        const maxY = Math.max(12, window.innerHeight - 120);
        setPanelPos({
          x: Math.max(8, Math.min(maxX, dragRef.current.origX + dx)),
          y: Math.max(8, Math.min(maxY, dragRef.current.origY + dy)),
        });
      };
      const onUp = () => {
        dragRef.current.dragging = false;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [panelPos.x, panelPos.y]
  );

  const copyStringToClipboard = async (text: string): Promise<boolean> => {
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        copied = true;
      } catch {
        copied = false;
      }
    }
    return copied;
  };

  const handleCopyJson = useCallback(async () => {
    const json = buildDevCalibrationExportJson();
    const copied = await copyStringToClipboard(json);
    if (copied) {
      setCopiedFeedback(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleCopyWorkbench3PJson = useCallback(async () => {
    const state = getDevCalibrationState();
    const wb3p = state.workbenchDosage3P;
    const json = JSON.stringify(
      {
        stand: wb3p.stand,
        camera: wb3p.camera,
        armsPose: wb3p.armsPose,
        pourArmsPose: wb3p.pourArmsPose,
        pourIkOffsets: wb3p.pourIkOffsets,
        pourGallonOffset: wb3p.pourGallonOffset,
        pourHandsPose: wb3p.pourHandsPose,
        pourHardenerOffset: wb3p.pourHardenerOffset,
        pourHardenerArmsPose: wb3p.pourHardenerArmsPose,
        pourHardenerHandsPose: wb3p.pourHardenerHandsPose,
        pourSpoutOffset: wb3p.pourSpoutOffset,
        hardenerRestOffset: wb3p.hardenerRestOffset,
      },
      null,
      2
    );
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(json);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      copied = await copyStringToClipboard(json);
    }
    if (copied) {
      setWb3PCopiedFeedback(true);
      if (wb3PCopyTimerRef.current !== null) window.clearTimeout(wb3PCopyTimerRef.current);
      wb3PCopyTimerRef.current = window.setTimeout(() => {
        setWb3PCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleCopySocketJson = useCallback(async () => {
    const json = buildDevSocketPoseExportJson();
    const copied = await copyStringToClipboard(json);
    if (copied) {
      setSocketCopiedFeedback(true);
      if (socketCopyTimerRef.current !== null) window.clearTimeout(socketCopyTimerRef.current);
      socketCopyTimerRef.current = window.setTimeout(() => {
        setSocketCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleCopyEpiJson = useCallback(async () => {
    const json = buildDevEpiCalibrationExportJson();
    const copied = await copyStringToClipboard(json);
    if (copied) {
      setEpiJsonCopiedFeedback(true);
      if (epiJsonCopyTimerRef.current !== null) window.clearTimeout(epiJsonCopyTimerRef.current);
      epiJsonCopyTimerRef.current = window.setTimeout(() => {
        setEpiJsonCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleCopyUniversalFullJson = useCallback(async () => {
    const json = buildUniversalFullCalibrationJson();
    const copied = await copyStringToClipboard(json);
    if (copied) {
      setUnivFullCopiedFeedback(true);
      if (univFullCopyTimerRef.current !== null) window.clearTimeout(univFullCopyTimerRef.current);
      univFullCopyTimerRef.current = window.setTimeout(() => {
        setUnivFullCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleCopyUniversalItemJson = useCallback(async (itemId: string) => {
    const json = buildUniversalItemCalibrationJson(itemId);
    const copied = await copyStringToClipboard(json);
    if (copied) {
      setUnivItemCopiedFeedback(true);
      if (univItemCopyTimerRef.current !== null) window.clearTimeout(univItemCopyTimerRef.current);
      univItemCopyTimerRef.current = window.setTimeout(() => {
        setUnivItemCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleUsePreviewAsDefault = useCallback(() => {
    const state = getUniversalCalibratorState();
    const targetItemId = 'rolo_primer';
    const targetContextId = state.activeContextId;
    const targetEntry = getUniversalItemContextCalibration(targetItemId, targetContextId);
    targetEntry.independentPoseOverride = true;
    setUniversalIndependentPoseOverride(targetItemId, targetContextId, true);
    flushUniversalCalibrationStorage();

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const rawFine = window.localStorage.getItem('epoxipro_live_tool_fine_tune_v1');
        if (rawFine) {
          const parsedFine = JSON.parse(rawFine) as { byTool?: Record<string, unknown> };
          if (parsedFine && parsedFine.byTool && targetItemId in parsedFine.byTool) {
            delete parsedFine.byTool[targetItemId];
            window.localStorage.setItem(
              'epoxipro_live_tool_fine_tune_v1',
              JSON.stringify(parsedFine)
            );
          }
        }
      } catch {
        // Ignora cache malformado
      }

      try {
        const rawLegacy = window.localStorage.getItem('epoxipro_dev_calibration_v4');
        if (rawLegacy) {
          const parsedLegacy = JSON.parse(rawLegacy) as Record<string, unknown>;
          if (parsedLegacy && typeof parsedLegacy === 'object') {
            let changed = false;
            if (targetItemId in parsedLegacy) {
              delete parsedLegacy[targetItemId];
              changed = true;
            }
            if (parsedLegacy.equipped_tool) {
              parsedLegacy.equipped_tool = {
                pos: { x: 0, y: 0, z: 0 },
                rotDeg: { x: 0, y: 0, z: 0 },
              };
              changed = true;
            }
            if (changed) {
              window.localStorage.setItem(
                'epoxipro_dev_calibration_v4',
                JSON.stringify(parsedLegacy)
              );
            }
          }
        }
      } catch {
        // Ignora cache malformado
      }
    }

    setUnivPreviewDefaultFeedback(true);
    if (univPreviewDefaultTimerRef.current !== null) {
      window.clearTimeout(univPreviewDefaultTimerRef.current);
    }
    univPreviewDefaultTimerRef.current = window.setTimeout(() => {
      setUnivPreviewDefaultFeedback(false);
    }, 2000);
  }, []);

  const handleSelectEquippedItem = useCallback(() => {
    const res = selectCurrentlyEquippedItemInUniversalCalibrator();
    if (equippedMsgTimerRef.current !== null) {
      window.clearTimeout(equippedMsgTimerRef.current);
    }
    if (res && res.itemId) {
      setEquippedSelectMsg(
        `Equipado: ${res.itemId} (${res.contextId ?? getUniversalCalibratorState().activeContextId})`
      );
    } else {
      setEquippedSelectMsg('Nenhum item equipado na mão no momento');
    }
    equippedMsgTimerRef.current = window.setTimeout(() => {
      setEquippedSelectMsg(null);
    }, 2400);
  }, []);

  const showGlbStatus = useCallback((msg: string) => {
    setGlbStatusMsg(msg);
    if (glbStatusTimerRef.current !== null) {
      window.clearTimeout(glbStatusTimerRef.current);
    }
    glbStatusTimerRef.current = window.setTimeout(() => {
      setGlbStatusMsg(null);
    }, 3200);
  }, []);

  const handleGlbFileSelected = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setGlbUploadBusy(true);
      try {
        const entry = await importGlbFileFromDisk(file, {
          mode: glbImportMode,
          targetSceneId: glbImportMode === 'replace' ? glbReplaceTargetId : null,
          customName: glbImportMode === 'add' ? glbNewCustomName : undefined,
          category: glbImportMode === 'add' ? glbNewCategory : 'decorative',
        });
        showGlbStatus(
          entry.mode === 'replace'
            ? `Importado e aplicado em "${entry.targetSceneId}"`
            : `Adicionado "${entry.name}" (${entry.category === 'interactive' ? 'Interativo' : 'Decorativo'})`
        );
      } catch (err) {
        showGlbStatus(err instanceof Error ? `Erro: ${err.message}` : 'Falha ao carregar .glb');
      } finally {
        setGlbUploadBusy(false);
      }
    },
    [glbImportMode, glbReplaceTargetId, glbNewCustomName, glbNewCategory, showGlbStatus]
  );

  const handleCopyGlbPositionsJson = useCallback(async () => {
    const json = buildGlbPositionsExportJson();
    const copied = await copyStringToClipboard(json);
    if (copied) {
      setGlbJsonCopiedFeedback(true);
      if (glbJsonCopyTimerRef.current !== null) window.clearTimeout(glbJsonCopyTimerRef.current);
      glbJsonCopyTimerRef.current = window.setTimeout(() => {
        setGlbJsonCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleCopyStationPropsJson = useCallback(async () => {
    const json = buildStationPropsCalibExportJson();
    const copied = await copyStringToClipboard(json);
    if (copied) {
      setPropsJsonCopiedFeedback(true);
      if (propsJsonCopyTimerRef.current !== null) window.clearTimeout(propsJsonCopyTimerRef.current);
      propsJsonCopyTimerRef.current = window.setTimeout(() => {
        setPropsJsonCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleCopyScoreTimelineMd = useCallback(async () => {
    const markdown = buildProjectScoreTimelineMarkdown();
    const copied = await copyStringToClipboard(markdown);
    if (copied) {
      setScoreMdCopiedFeedback(true);
      if (scoreMdCopyTimerRef.current !== null) window.clearTimeout(scoreMdCopyTimerRef.current);
      scoreMdCopyTimerRef.current = window.setTimeout(() => {
        setScoreMdCopiedFeedback(false);
      }, 1800);
    }
  }, []);

  const handleCopyLiveToolFineTune = useCallback(async () => {
    const bridge = getPaulaoLiveGripBridge();
    const currentToolId = bridge?.liveToolGripCalibration?.toolId ?? liveEquippedToolId;
    const isLaserMeter =
      currentToolId === 'laser_meter' || currentToolId === 'laser_meter_hand';
    let text: string;
    if (isLaserMeter) {
      const formatLaserEntry = (entry: ReturnType<typeof getLiveToolFineTuneEntry>) => ({
        posX: Number(entry.pos.x.toFixed(3)),
        posY: Number(entry.pos.y.toFixed(3)),
        posZ: Number(entry.pos.z.toFixed(3)),
        rotX: Number(entry.rotDeg.x.toFixed(2)),
        rotY: Number(entry.rotDeg.y.toFixed(2)),
        rotZ: Number(entry.rotDeg.z.toFixed(2)),
      });
      text = JSON.stringify(
        {
          laser_meter: formatLaserEntry(getLiveToolFineTuneEntry('laser_meter')),
          laser_meter_hand: formatLaserEntry(getLiveToolFineTuneEntry('laser_meter_hand')),
        },
        null,
        2
      );
    } else {
      text =
        bridge?.exportLiveToolGripCalibrationJson?.(liveEquippedToolId) ??
        buildLiveToolFineTuneExportText(liveEquippedToolId);
    }
    const copied = await copyStringToClipboard(text);
    if (copied) {
      setLiveToolFineCopiedFeedback(true);
      if (liveToolFineCopyTimerRef.current !== null) {
        window.clearTimeout(liveToolFineCopyTimerRef.current);
      }
      liveToolFineCopyTimerRef.current = window.setTimeout(() => {
        setLiveToolFineCopiedFeedback(false);
      }, 1800);
    }
  }, [liveEquippedToolId]);

  if (!isOpen) return null;

  const glbSnapshot = getGlbManagerSnapshot();
  const glbEntries: PersistedGlbModelEntry[] = glbSnapshot.entries;
  const selectedGlbEntry =
    glbEntries.find((e) => e.id === glbSnapshot.selectedEntryId) ?? glbEntries[0] ?? null;

  const univState = getUniversalCalibratorState();
  const univItems = getUniversalCalibratableItems();
  const activeUnivItemId = univState.activeItemId;
  const activeUnivContextId = univState.activeContextId;
  const activeUnivItemMeta =
    univItems.find((it) => it.id === activeUnivItemId) ?? univItems[0];
  const activeUnivContextMeta =
    UNIVERSAL_CALIBRATION_CONTEXTS.find((c) => c.id === activeUnivContextId) ??
    UNIVERSAL_CALIBRATION_CONTEXTS[0];
  const rawUnivEntry = getRawUniversalItemContextCalibration(
    activeUnivItemId,
    activeUnivContextId
  );
  const isEditingEndPose =
    activeUnivContextId === '3p_two_hands' &&
    univState.editingKeyframe === 'end' &&
    Boolean(rawUnivEntry.actionEndPose);
  const activeUnivEntry =
    isEditingEndPose && rawUnivEntry.actionEndPose
      ? {
          ...rawUnivEntry,
          ...rawUnivEntry.actionEndPose,
        }
      : rawUnivEntry;

  const socketState = getDevSocketPoseState();
  const activeSocketPoseId = socketState.activePoseId;
  const activeSocketEntry = socketState.poses[activeSocketPoseId];
  const activeSocketMeta =
    DEV_SOCKET_POSE_TARGETS.find((p) => p.id === activeSocketPoseId) ??
    DEV_SOCKET_POSE_TARGETS[0];

  const allState = getDevCalibrationState();
  const paulaoLiveBridge = getPaulaoLiveGripBridge();
  const paulaoLiveSnap = paulaoLiveBridge?.liveToolGripCalibration;
  const activeLiveToolId = paulaoLiveSnap ? paulaoLiveSnap.toolId : liveEquippedToolId;
  const isLaserMeterActive =
    activeLiveToolId === 'laser_meter' || activeLiveToolId === 'laser_meter_hand';
  const effectiveLiveToolId = isLaserMeterActive ? laserMeterFineTarget : activeLiveToolId;
  const fallbackFineEntry = getLiveToolFineTuneEntry(effectiveLiveToolId);
  const liveToolFineEntry =
    paulaoLiveSnap && !isLaserMeterActive
      ? { pos: paulaoLiveSnap.posOffset, rotDeg: paulaoLiveSnap.rotOffsetDeg }
      : fallbackFineEntry;
  const livePoleGrip = paulaoLiveSnap ?? getLivePoleGripConfig(activeLiveToolId);
  const isLiveLongHandleTool =
    paulaoLiveSnap?.isLongHandle ??
    (activeLiveToolId === 'rodo_dentado' ||
      activeLiveToolId === 'rodo_nivelador' ||
      activeLiveToolId === 'rolo_quebra_bolhas' ||
      activeLiveToolId === 'rolo_primer');
  const applyLiveToolAxis = (kind: 'pos' | 'rotDeg', axis: 'x' | 'y' | 'z', val: number) => {
    if (!effectiveLiveToolId) return;
    if (isLaserMeterActive) {
      setLiveToolFineTuneAxis(effectiveLiveToolId, kind, axis, val);
      return;
    }
    if (paulaoLiveBridge?.setLiveToolGripCalibration) {
      const axisPatch = axis === 'x' ? { x: val } : axis === 'y' ? { y: val } : { z: val };
      paulaoLiveBridge.setLiveToolGripCalibration(
        kind === 'pos' ? { posOffset: axisPatch } : { rotOffsetDeg: axisPatch },
        effectiveLiveToolId
      );
    } else {
      setLiveToolFineTuneAxis(effectiveLiveToolId, kind, axis, val);
    }
  };
  const applyLivePoleField = <K extends keyof typeof livePoleGrip>(
    field: K,
    value: (typeof livePoleGrip)[K]
  ) => {
    if (paulaoLiveBridge?.setLiveToolGripCalibration) {
      paulaoLiveBridge.setLiveToolGripCalibration(
        { [field]: value } as PaulaoLiveToolGripCalibrationPatch,
        activeLiveToolId
      );
    } else {
      setLivePoleGripField(
        activeLiveToolId,
        field as Parameters<typeof setLivePoleGripField>[1],
        value as never
      );
    }
  };
  const applyLivePoleBatch = (patch: PaulaoLiveToolGripCalibrationPatch) => {
    if (paulaoLiveBridge?.setLiveToolGripCalibration) {
      paulaoLiveBridge.setLiveToolGripCalibration(patch, activeLiveToolId);
    } else {
      setLivePoleGripConfigBatch(activeLiveToolId, patch);
    }
  };
  const activeTransform = allState[selectedTarget];
  const activeMeta =
    DEV_CALIBRATION_TARGETS.find((t) => t.id === selectedTarget) ?? DEV_CALIBRATION_TARGETS[0];
  const modifiedCount = DEV_CALIBRATION_TARGETS.filter((t) =>
    isDevCalibrationNonZero(allState[t.id])
  ).length;
  const activeIsModified = isDevCalibrationNonZero(activeTransform);
  const isHandTarget = selectedTarget === 'left_hand' || selectedTarget === 'right_hand';
  const handTargetId = isHandTarget ? (selectedTarget as DevHandTargetId) : null;
  const elbowHeightPct = activeTransform.elbowHeightPct ?? 0;
  const fingerPose = activeTransform.fingerPose;
  const isPostureTarget =
    selectedTarget === 'workbench_offset' ||
    selectedTarget === 'pouring_resin' ||
    selectedTarget === 'bucket_transfer_pose' ||
    selectedTarget === 'floor_pour_pose' ||
    selectedTarget === 'run_pose';
  const postureTargetId: DevPostureTargetId | null = isPostureTarget ? selectedTarget : null;
  const targetPosture = activeTransform.posture;
  const surfaceClampEnabled = getHandSurfaceClampEnabled();
  const staticFreeze = getDevStaticPoseFreezeState();
  const isCurrentTargetStaticPose = isStaticPoseTargetId(selectedTarget);
  const activeFreezePoseId: DevStaticCalibrationPoseId | null = isCurrentTargetStaticPose
    ? selectedTarget
    : staticFreeze.poseId;
  const isFrozenOnCurrentPose = Boolean(
    staticFreeze.enabled &&
      isCurrentTargetStaticPose &&
      staticFreeze.poseId === selectedTarget
  );
  const canShowFreezeToggle = isCurrentTargetStaticPose || staticFreeze.enabled;

  return (
    <div
      data-testid="dev-calibration-panel"
      style={{ left: `${panelPos.x}px`, top: `${panelPos.y}px` }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="fixed z-[90] w-[412px] max-w-[calc(100vw-16px)] rounded-xl border border-amber-400/35 bg-slate-950/95 text-slate-100 shadow-2xl select-none font-sans"
    >
      {/* Cabeçalho arrastável + Barra superior de ações globais */}
      <div className="border-b border-slate-800 bg-slate-900/95 rounded-t-xl">
        {/* Linha de título arrastável */}
        <div
          onPointerDown={handleHeaderPointerDown}
          className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800/80 cursor-grab active:cursor-grabbing"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <Sliders className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-bold tracking-wide text-amber-300 truncate">
              Calibração 3D (Modo Dev)
            </span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300 shrink-0">
            F9
          </span>
        </div>

        {/* Barra superior de ações globais (sempre visível, alinhada e independente das abas) */}
        {(() => {
          const canResetActiveTab =
            activeTab === 'universal_calibrator' ||
            activeTab === 'socket_calibrator' ||
            activeTab === 'general_ik' ||
            activeTab === 'station_props' ||
            activeTab === 'epi_calibrator';

          const resetTitle =
            activeTab === 'universal_calibrator'
              ? 'Resetar todas as calibrações do Calibrador Universal'
              : activeTab === 'socket_calibrator'
                ? 'Resetar todos os encaixes e poses'
                : activeTab === 'general_ik'
                  ? `Resetar todos os alvos IK (${modifiedCount})`
                  : activeTab === 'station_props'
                    ? 'Resetar frascos e slots das gavetas'
                    : activeTab === 'epi_calibrator'
                      ? 'Resetar Óculos e Sapato de Prego'
                      : 'Sem reset global nesta aba';

          const handleGlobalReset = () => {
            if (activeTab === 'universal_calibrator') {
              resetAllUniversalItemCalibrations();
            } else if (activeTab === 'socket_calibrator') {
              resetAllDevSocketPoses();
            } else if (activeTab === 'general_ik') {
              resetAllDevCalibration();
            } else if (activeTab === 'station_props') {
              resetAllStationPropsCalib();
            } else if (activeTab === 'epi_calibrator') {
              resetAllDevEpiCalibration();
            }
          };

          const isCopyDisabled = activeTab === 'glb_models' && glbEntries.length === 0;
          const isCopied =
            activeTab === 'universal_calibrator'
              ? univFullCopiedFeedback
              : activeTab === 'socket_calibrator'
                ? socketCopiedFeedback
                : activeTab === 'general_ik'
                  ? copiedFeedback
                  : activeTab === 'glb_models'
                    ? glbJsonCopiedFeedback
                    : activeTab === 'station_props'
                      ? propsJsonCopiedFeedback
                      : activeTab === 'epi_calibrator'
                        ? epiJsonCopiedFeedback
                        : scoreMdCopiedFeedback;

          const copyLabel = isCopied
            ? 'Copiado!'
            : activeTab === 'score_timeline'
              ? 'Exportar MD'
              : 'Copiar JSON';

          const copyTitle =
            activeTab === 'score_timeline'
              ? 'Copiar Relatório Score & Timeline (Markdown)'
              : isCopyDisabled
                ? 'Nenhum modelo .glb carregado para exportar'
                : 'Copiar JSON da aba atual';

          const handleGlobalCopy = () => {
            if (activeTab === 'universal_calibrator') {
              void handleCopyUniversalFullJson();
            } else if (activeTab === 'socket_calibrator') {
              void handleCopySocketJson();
            } else if (activeTab === 'general_ik') {
              void handleCopyJson();
            } else if (activeTab === 'glb_models') {
              void handleCopyGlbPositionsJson();
            } else if (activeTab === 'station_props') {
              void handleCopyStationPropsJson();
            } else if (activeTab === 'epi_calibrator') {
              void handleCopyEpiJson();
            } else {
              void handleCopyScoreTimelineMd();
            }
          };

          return (
            <div
              className="grid grid-cols-3 gap-1.5 px-2.5 py-1.5 bg-slate-950/60"
              role="toolbar"
              aria-label="Ações globais do painel de calibração"
            >
              <button
                type="button"
                data-testid="dev-calib-global-reset-btn"
                disabled={!canResetActiveTab}
                title={resetTitle}
                onClick={handleGlobalReset}
                className={`min-w-0 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[10px] font-bold border transition-colors ${
                  canResetActiveTab
                    ? 'border-rose-500/40 bg-rose-950/45 hover:bg-rose-900/60 text-rose-200 cursor-pointer'
                    : 'border-slate-800 bg-slate-900/60 text-slate-600 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span className="truncate">Resetar</span>
              </button>

              <button
                type="button"
                data-testid="dev-calib-global-copy-json-btn"
                disabled={isCopyDisabled}
                title={copyTitle}
                onClick={handleGlobalCopy}
                className={`min-w-0 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[10px] font-bold border transition-colors ${
                  isCopyDisabled
                    ? 'border-slate-800 bg-slate-900/60 text-slate-600 cursor-not-allowed'
                    : isCopied
                      ? 'bg-emerald-600/90 border-emerald-400 text-white cursor-pointer'
                      : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950 cursor-pointer'
                }`}
              >
                {isCopied ? (
                  <Check className="w-3 h-3 shrink-0" />
                ) : (
                  <Copy className="w-3 h-3 shrink-0" />
                )}
                <span className="truncate">{copyLabel}</span>
              </button>

              <button
                type="button"
                data-testid="dev-calib-global-close-btn"
                onClick={() => {
                  setUniversalLiveContextPreview(false);
                  setUniversalSimulateActionR2(false);
                  setDevSocketPosePreviewLocked(false);
                  setDevEpiPreviewForceVisible(false);
                  clearDevStaticPoseFreeze();
                  setIsOpen(false);
                }}
                aria-label="Fechar painel de calibração"
                title="Fechar painel (F9)"
                className="min-w-0 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[10px] font-bold border border-slate-700 bg-slate-800/90 hover:bg-slate-700 hover:text-white text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3 shrink-0" />
                <span className="truncate">Fechar</span>
              </button>
            </div>
          );
        })()}
      </div>

      {/* Navegação em 3 grupos principais + sub-abas do Painel F9 */}
      <div className="space-y-1.5 p-1.5 bg-slate-900/90 border-b border-slate-800">
        {/* Linha 1: 3 Grupos Principais */}
        <div className="grid grid-cols-3 gap-1" role="tablist" aria-label="Grupos de calibração">
          <button
            type="button"
            role="tab"
            aria-selected={activeTabGroup === 'character_poses'}
            data-testid="dev-calib-group-character-poses"
            title="Personagem & Poses (IK & Pose, Encaixes, EPIs)"
            onClick={() => setActiveTab(lastTabByGroup.character_poses)}
            className={`min-w-0 px-1.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer truncate border ${
              activeTabGroup === 'character_poses'
                ? 'bg-slate-800 text-amber-300 border-amber-400/50 shadow-sm'
                : 'bg-slate-950/50 text-slate-400 border-slate-800/90 hover:text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            Personagem &amp; Poses
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTabGroup === 'workbench_3d'}
            data-testid="dev-calib-group-workbench-3d"
            title="Bancada & 3D (Calibrador, Frascos/Gavetas, Modelos .glb)"
            onClick={() => setActiveTab(lastTabByGroup.workbench_3d)}
            className={`min-w-0 px-1.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer truncate border ${
              activeTabGroup === 'workbench_3d'
                ? 'bg-slate-800 text-amber-300 border-amber-400/50 shadow-sm'
                : 'bg-slate-950/50 text-slate-400 border-slate-800/90 hover:text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            Bancada &amp; 3D
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTabGroup === 'qa_progress'}
            data-testid="dev-calib-group-qa-progress"
            title="QA & Progresso (Score & Timeline)"
            onClick={() => setActiveTab(lastTabByGroup.qa_progress)}
            className={`min-w-0 px-1.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer truncate border ${
              activeTabGroup === 'qa_progress'
                ? 'bg-slate-800 text-amber-300 border-amber-400/50 shadow-sm'
                : 'bg-slate-950/50 text-slate-400 border-slate-800/90 hover:text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            QA &amp; Progresso
          </button>
        </div>

        {/* Linha 2: Sub-abas do grupo selecionado */}
        <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-1">
          {activeTabGroup === 'character_poses' && (
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                data-testid="dev-calib-tab-general"
                title="IK & Pose"
                onClick={() => selectTabInGroup('character_poses', 'general_ik')}
                className={`min-w-0 px-1.5 py-1.5 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer truncate ${
                  activeTab === 'general_ik'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                IK &amp; Pose
              </button>
              <button
                type="button"
                data-testid="dev-calib-tab-sockets"
                title="Encaixes"
                onClick={() => selectTabInGroup('character_poses', 'socket_calibrator')}
                className={`min-w-0 px-1.5 py-1.5 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer truncate ${
                  activeTab === 'socket_calibrator'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                Encaixes
              </button>
              <button
                type="button"
                data-testid="dev-calib-tab-epi"
                title="EPIs (Óculos / Sapato)"
                onClick={() => selectTabInGroup('character_poses', 'epi_calibrator')}
                className={`min-w-0 px-1.5 py-1.5 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer truncate ${
                  activeTab === 'epi_calibrator'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                EPIs (Óculos / Sapato)
              </button>
            </div>
          )}

          {activeTabGroup === 'workbench_3d' && (
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                data-testid="dev-calib-tab-universal"
                title="Calibrador Universal"
                onClick={() => selectTabInGroup('workbench_3d', 'universal_calibrator')}
                className={`min-w-0 px-1.5 py-1.5 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer truncate ${
                  activeTab === 'universal_calibrator'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                Calibrador
              </button>
              <button
                type="button"
                data-testid="dev-calib-tab-station-props"
                title="Frascos & Gavetas"
                onClick={() => selectTabInGroup('workbench_3d', 'station_props')}
                className={`min-w-0 px-1.5 py-1.5 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer truncate ${
                  activeTab === 'station_props'
                    ? 'bg-sky-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                Frascos/Gav.
              </button>
              <button
                type="button"
                data-testid="dev-calib-tab-glb-models"
                title="Modelos .glb"
                onClick={() => selectTabInGroup('workbench_3d', 'glb_models')}
                className={`min-w-0 px-1.5 py-1.5 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer truncate ${
                  activeTab === 'glb_models'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                Modelos .glb{glbEntries.length > 0 ? ` (${glbEntries.length})` : ''}
              </button>
            </div>
          )}

          {activeTabGroup === 'qa_progress' && (
            <div className="grid grid-cols-1">
              <button
                type="button"
                data-testid="dev-calib-tab-score-timeline"
                onClick={() => selectTabInGroup('qa_progress', 'score_timeline')}
                className={`min-w-0 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer truncate ${
                  activeTab === 'score_timeline'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-950/60 text-amber-300 hover:text-amber-200 hover:bg-slate-800 border border-amber-500/25'
                }`}
              >
                <Award className="w-3 h-3 shrink-0" />
                <span>Score &amp; Timeline</span>
                <span
                  className={`px-1.5 py-0.2 rounded font-mono text-[8.5px] ${
                    activeTab === 'score_timeline'
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {PROJECT_SCORE_SUMMARY.overallScore.toFixed(1)}/{PROJECT_SCORE_SUMMARY.maxScore}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Corpo */}
      <div className="p-3 space-y-3 max-h-[calc(100vh-160px)] overflow-y-auto">
        {activeTabGroup === 'character_poses' && (
          <div
            data-testid="dev-live-tool-fine-tune-section"
            className="rounded-lg border border-cyan-500/40 bg-slate-900/90 p-2 space-y-2"
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="min-w-0 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span className="text-[10.5px] font-bold text-cyan-200 truncate">
                  Pegada no Cabo &amp; Ferramenta Ativa (Ao Vivo)
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span
                  data-testid="dev-live-tool-active-badge"
                  className={`px-1.5 py-0.5 rounded font-mono text-[9px] border ${
                    effectiveLiveToolId
                      ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {effectiveLiveToolId ?? 'sem ferramenta'}
                </span>
                <button
                  type="button"
                  title="Zerar offsets desta ferramenta e pegada no cabo"
                  data-testid="dev-live-tool-reset-btn"
                  onClick={() => {
                    if (isLaserMeterActive) {
                      resetLiveToolFineTune(effectiveLiveToolId);
                    } else if (paulaoLiveBridge?.resetLiveToolGripCalibration) {
                      paulaoLiveBridge.resetLiveToolGripCalibration(activeLiveToolId);
                    } else {
                      resetLiveToolFineTune(activeLiveToolId);
                    }
                  }}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>

            {isLaserMeterActive && (
              <div
                data-testid="dev-live-tool-laser-target-toggle"
                className="grid grid-cols-2 gap-1.5"
              >
                <button
                  type="button"
                  data-testid="dev-live-tool-laser-device-btn"
                  onClick={() => setLaserMeterFineTarget('laser_meter')}
                  className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                    laserMeterFineTarget === 'laser_meter'
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-700 text-slate-300'
                  }`}
                >
                  Trena (Aparelho)
                </button>
                <button
                  type="button"
                  data-testid="dev-live-tool-laser-hand-btn"
                  onClick={() => setLaserMeterFineTarget('laser_meter_hand')}
                  className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                    laserMeterFineTarget === 'laser_meter_hand'
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-700 text-slate-300'
                  }`}
                >
                  Trena (Mão 1P)
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-300">
                  Pos X / Y / Z (m)
                </div>
                {POS_AXES.map(({ axis, color }) => {
                  const val = liveToolFineEntry.pos[axis];
                  return (
                    <div key={`live-ft-pos-${axis}`} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`font-mono font-bold ${color}`}>
                          Pos {axis.toUpperCase()}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={!activeLiveToolId}
                            onClick={() => applyLiveToolAxis('pos', axis, val - 0.01)}
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-11 text-right font-mono text-slate-100 tabular-nums">
                            {val >= 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            disabled={!activeLiveToolId}
                            onClick={() => applyLiveToolAxis('pos', axis, val + 0.01)}
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={-0.5}
                        max={0.5}
                        step={0.01}
                        disabled={!activeLiveToolId}
                        value={val}
                        data-testid={`dev-live-tool-pos-${axis}`}
                        onChange={(e) =>
                          applyLiveToolAxis('pos', axis, parseFloat(e.target.value))
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 disabled:opacity-40 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-sky-300">
                  Rot X / Y / Z (°)
                </div>
                {ROT_AXES.map(({ axis, color }) => {
                  const deg = liveToolFineEntry.rotDeg[axis];
                  return (
                    <div key={`live-ft-rot-${axis}`} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`font-mono font-bold ${color}`}>
                          Rot {axis.toUpperCase()}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={!activeLiveToolId}
                            onClick={() => applyLiveToolAxis('rotDeg', axis, deg - 1)}
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-11 text-right font-mono text-slate-100 tabular-nums">
                            {deg >= 0 ? `+${Math.round(deg)}°` : `${Math.round(deg)}°`}
                          </span>
                          <button
                            type="button"
                            disabled={!activeLiveToolId}
                            onClick={() => applyLiveToolAxis('rotDeg', axis, deg + 1)}
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        disabled={!activeLiveToolId}
                        value={deg}
                        data-testid={`dev-live-tool-rot-${axis}`}
                        onChange={(e) =>
                          applyLiveToolAxis('rotDeg', axis, parseFloat(e.target.value))
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 disabled:opacity-40 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {isLiveLongHandleTool ? (
              <div
                data-testid="dev-live-pole-grip-section"
                className="pt-1.5 border-t border-amber-500/35 space-y-2"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 truncate">
                    Pegada Dupla no Cabo (Rodos &amp; Rolos)
                  </span>
                  <button
                    type="button"
                    data-testid="dev-live-pole-swap-hands-btn"
                    onClick={() =>
                      applyLivePoleBatch({
                        swapTopHand: !livePoleGrip.swapTopHand,
                        torsoYawDeg: -livePoleGrip.torsoYawDeg,
                      })
                    }
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition-colors cursor-pointer shrink-0 ${
                      livePoleGrip.swapTopHand
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    {livePoleGrip.swapTopHand
                      ? 'Inverter Mão do Topo (Esq ↔ Dir)'
                      : 'Inverter Mão do Topo (Dir ↔ Esq)'}
                  </button>
                </div>

                {/* 1. Travar 2 Mãos no Eixo do Cabo */}
                <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-slate-950/80 border border-slate-800 cursor-pointer">
                  <span className="text-[10px] font-semibold text-slate-200">
                    Travar 2 Mãos no Eixo do Cabo (Auto-Snap)
                  </span>
                  <input
                    type="checkbox"
                    data-testid="dev-live-pole-snap-checkbox"
                    checked={livePoleGrip.snapBothHandsToPole}
                    onChange={(e) => applyLivePoleField('snapBothHandsToPole', e.target.checked)}
                    className="w-3.5 h-3.5 accent-amber-400 cursor-pointer"
                  />
                </label>

                {/* 2 e 3. Deslizar Mão Superior e Inferior ao longo do Cabo */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-amber-200 truncate">
                        Mão Superior no Cabo
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            applyLivePoleField(
                              'upperHandSlide',
                              livePoleGrip.upperHandSlide - 0.01
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] flex items-center justify-center cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-8 text-right font-mono text-amber-300 tabular-nums">
                          {Math.round(livePoleGrip.upperHandSlide * 100)}%
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            applyLivePoleField(
                              'upperHandSlide',
                              livePoleGrip.upperHandSlide + 0.01
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.55}
                      max={0.98}
                      step={0.01}
                      value={livePoleGrip.upperHandSlide}
                      data-testid="dev-live-pole-upper-slide"
                      onChange={(e) =>
                        applyLivePoleField('upperHandSlide', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-cyan-200 truncate">
                        Mão Inferior no Cabo
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            applyLivePoleField(
                              'lowerHandSlide',
                              livePoleGrip.lowerHandSlide - 0.01
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] flex items-center justify-center cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-8 text-right font-mono text-cyan-300 tabular-nums">
                          {Math.round(livePoleGrip.lowerHandSlide * 100)}%
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            applyLivePoleField(
                              'lowerHandSlide',
                              livePoleGrip.lowerHandSlide + 0.01
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={0.82}
                      step={0.01}
                      value={livePoleGrip.lowerHandSlide}
                      data-testid="dev-live-pole-lower-slide"
                      onChange={(e) =>
                        applyLivePoleField('lowerHandSlide', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* 4. Inclinação do Cabo (Pitch °) + Distância da Lâmina no Chão (m) */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-300 truncate">
                        Pitch do Cabo (°)
                      </span>
                      <span className="font-mono text-emerald-300 tabular-nums">
                        {Math.round(livePoleGrip.polePitchDeg)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={35}
                      max={75}
                      step={1}
                      value={livePoleGrip.polePitchDeg}
                      data-testid="dev-live-pole-pitch-deg"
                      onChange={(e) =>
                        applyLivePoleField('polePitchDeg', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-300 truncate">
                        Distância da Lâmina no Chão (m)
                      </span>
                      <span className="font-mono text-emerald-300 tabular-nums shrink-0">
                        {livePoleGrip.bladeForwardDist.toFixed(2)}m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.45}
                      max={1.15}
                      step={0.01}
                      value={livePoleGrip.bladeForwardDist}
                      data-testid="dev-live-pole-blade-dist"
                      onChange={(e) =>
                        applyLivePoleField('bladeForwardDist', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* 5. Giro Lateral do Tronco (°) + Inclinação da Coluna (°) */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-300 truncate">
                        Giro Lateral do Tronco (°)
                      </span>
                      <span className="font-mono text-amber-300 tabular-nums shrink-0">
                        {livePoleGrip.torsoYawDeg >= 0
                          ? `+${Math.round(livePoleGrip.torsoYawDeg)}°`
                          : `${Math.round(livePoleGrip.torsoYawDeg)}°`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-75}
                      max={75}
                      step={1}
                      value={livePoleGrip.torsoYawDeg}
                      data-testid="dev-live-tool-long-handle-yaw"
                      onChange={(e) =>
                        applyLivePoleField('torsoYawDeg', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-300 truncate">
                        Inclinação da Coluna (°)
                      </span>
                      <span className="font-mono text-amber-300 tabular-nums shrink-0">
                        {Math.round(livePoleGrip.spineLeanDeg)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={32}
                      step={1}
                      value={livePoleGrip.spineLeanDeg}
                      data-testid="dev-live-pole-spine-lean"
                      onChange={(e) =>
                        applyLivePoleField('spineLeanDeg', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* 6. Abertura dos Cotovelos (Pole Angle Esq / Dir) */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-300 truncate">Cotovelo Esq (°)</span>
                      <span className="font-mono text-sky-300 tabular-nums">
                        {livePoleGrip.elbowPoleLeftDeg >= 0
                          ? `+${Math.round(livePoleGrip.elbowPoleLeftDeg)}°`
                          : `${Math.round(livePoleGrip.elbowPoleLeftDeg)}°`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={livePoleGrip.elbowPoleLeftDeg}
                      data-testid="dev-live-pole-elbow-left"
                      onChange={(e) =>
                        applyLivePoleField('elbowPoleLeftDeg', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-300 truncate">Cotovelo Dir (°)</span>
                      <span className="font-mono text-sky-300 tabular-nums">
                        {livePoleGrip.elbowPoleRightDeg >= 0
                          ? `+${Math.round(livePoleGrip.elbowPoleRightDeg)}°`
                          : `${Math.round(livePoleGrip.elbowPoleRightDeg)}°`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={livePoleGrip.elbowPoleRightDeg}
                      data-testid="dev-live-pole-elbow-right"
                      onChange={(e) =>
                        applyLivePoleField('elbowPoleRightDeg', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-[9.5px] text-slate-400">
                <span>Equipe rodo ou rolo para Pegada Dupla no Cabo</span>
                <span className="font-mono text-slate-500">Auto-Snap pronto</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
              <span className="text-[9.5px] text-slate-400 truncate">
                {activeLiveToolId
                  ? 'Offsets aplicados em tempo real no Paulão'
                  : 'Equipe uma ferramenta (1-5) para Pos/Rot'}
              </span>
              <button
                type="button"
                data-testid="dev-live-tool-copy-btn"
                onClick={handleCopyLiveToolFineTune}
                className={`flex items-center justify-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer shrink-0 ${
                  liveToolFineCopiedFeedback
                    ? 'bg-emerald-600/90 border-emerald-400 text-white'
                    : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950'
                }`}
              >
                {liveToolFineCopiedFeedback ? (
                  <Check className="w-3 h-3 shrink-0" />
                ) : (
                  <Copy className="w-3 h-3 shrink-0" />
                )}
                <span>
                  {liveToolFineCopiedFeedback
                    ? 'Copiado!'
                    : isLaserMeterActive
                      ? 'Copiar Trena + Mão 1P (JSON)'
                      : 'Copiar Offsets da Ferramenta (JSON)'}
                </span>
              </button>
            </div>
          </div>
        )}
        {/* ================================================================= */}
        {/* ABA 0: CALIBRADOR UNIVERSAL DE OBJETOS, ENCAIXES E AÇÕES (DATA-DRIVEN) */}
        {/* ================================================================= */}
        <div
          data-testid="dev-universal-calibrator-section"
          className={activeTab === 'universal_calibrator' ? 'space-y-3' : 'hidden'}
        >
          {/* 0. Presets Rápidos de Posturas Prontas (1 Clique) */}
          <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                  Presets Rápidos de Postura
                </span>
              </div>
              <span className="text-[9px] font-mono text-amber-300/70">1 clique</span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              {UNIVERSAL_POSTURE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.hint}
                  data-testid={`dev-universal-preset-${preset.id}`}
                  onClick={() =>
                    applyUniversalPosturePreset(
                      activeUnivItemId,
                      activeUnivContextId,
                      preset.id
                    )
                  }
                  className="px-2 py-1.5 rounded bg-slate-900/90 hover:bg-amber-500/25 border border-slate-700/80 hover:border-amber-400/60 text-[10px] font-bold text-slate-100 text-left truncate transition-colors cursor-pointer"
                >
                  {preset.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* 1. Descoberta Dinâmica de Itens + Botão Selecionar Item Equipado */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="dev-universal-item-select"
                className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90"
              >
                Objeto Interativo (Dinâmico)
              </label>
              <button
                type="button"
                data-testid="dev-universal-select-equipped-btn"
                onClick={handleSelectEquippedItem}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[10px] font-bold text-amber-200 transition-colors cursor-pointer"
              >
                <Crosshair className="w-3 h-3 text-amber-300 shrink-0" />
                <span>Selecionar Item Equipado</span>
              </button>
            </div>
            <select
              id="dev-universal-item-select"
              data-testid="dev-universal-item-select"
              value={activeUnivItemId}
              onChange={(e) => setUniversalCalibratorActiveItem(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs font-medium text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              {univItems.map((item) => {
                const hasAnyMod = UNIVERSAL_CALIBRATION_CONTEXTS.some((ctx) =>
                  isUniversalContextEntryModified(item.id, ctx.id)
                );
                return (
                  <option key={item.id} value={item.id}>
                    {hasAnyMod ? '● ' : ''}
                    {item.label} [{item.id}]
                  </option>
                );
              })}
            </select>
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>
                Categoria herdada:{' '}
                <strong className="text-slate-200 font-mono">
                  {activeUnivItemMeta?.category ?? 'hand_tool'}
                </strong>
              </span>
              <span className="font-mono text-slate-500">{univItems.length} itens registrados</span>
            </div>
            {equippedSelectMsg && (
              <div className="text-[10px] font-medium text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded px-2 py-1">
                {equippedSelectMsg}
              </div>
            )}
          </div>

          {/* 2. Seletor de Contexto / Posição (5 Contextos Independentes por Item) */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
            <label
              htmlFor="dev-universal-context-select"
              className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300"
            >
              Contexto / Posição (Pose por Item)
            </label>
            <select
              id="dev-universal-context-select"
              data-testid="dev-universal-context-select"
              value={activeUnivContextId}
              onChange={(e) =>
                setUniversalCalibratorActiveContext(
                  e.target.value as UniversalCalibrationContextId
                )
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-xs font-medium text-slate-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
            >
              {UNIVERSAL_CALIBRATION_CONTEXTS.map((ctx) => {
                const isMod = isUniversalContextEntryModified(activeUnivItemId, ctx.id);
                return (
                  <option key={ctx.id} value={ctx.id}>
                    {isMod ? '● ' : ''}
                    {ctx.label}
                  </option>
                );
              })}
            </select>
            <div className="grid grid-cols-5 gap-1">
              {UNIVERSAL_CALIBRATION_CONTEXTS.map((ctx) => {
                const active = ctx.id === activeUnivContextId;
                return (
                  <button
                    key={ctx.id}
                    type="button"
                    onClick={() => setUniversalCalibratorActiveContext(ctx.id)}
                    className={`px-1 py-1 rounded text-[9px] font-bold border transition-colors cursor-pointer truncate ${
                      active
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {ctx.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Toggles de Preview ao Vivo: Preview do Contexto & Simular Ação (R2) */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/80">
            <button
              type="button"
              data-testid="dev-universal-live-preview-toggle"
              onClick={() => setUniversalLiveContextPreview(!univState.liveContextPreview)}
              className={`flex items-center justify-between gap-1.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                univState.liveContextPreview
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Eye
                  className={`w-3.5 h-3.5 shrink-0 ${
                    univState.liveContextPreview ? 'text-cyan-300' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold truncate">Preview do Contexto</div>
                  <div className="text-[8px] text-slate-400 truncate">
                    {activeUnivContextMeta.isFirstPerson ? 'Câmera 1ª Pessoa' : 'Pose 3ª Pessoa'}
                  </div>
                </div>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase shrink-0 ${
                  univState.liveContextPreview
                    ? 'bg-cyan-400/25 text-cyan-200'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {univState.liveContextPreview ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              data-testid="dev-universal-simulate-r2-toggle"
              onClick={() => setUniversalSimulateActionR2(!univState.simulateActionR2)}
              className={`flex items-center justify-between gap-1.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                univState.simulateActionR2
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Play
                  className={`w-3.5 h-3.5 shrink-0 ${
                    univState.simulateActionR2 ? 'text-amber-300' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold truncate">Simular Ação (R2)</div>
                  <div className="text-[8px] text-slate-400 truncate">Loop contínuo ao vivo</div>
                </div>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase shrink-0 ${
                  univState.simulateActionR2
                    ? 'bg-amber-400/25 text-amber-200'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {univState.simulateActionR2 ? 'LOOP' : 'OFF'}
              </span>
            </button>
          </div>

          {/* 3b. Controle de 2 Keyframes (0% Empurrada -> 100% Puxada) para 3p_two_hands */}
          {activeUnivContextId === '3p_two_hands' && (
            <div className="p-2 rounded-lg bg-slate-900/90 border border-indigo-500/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">
                  Keyframes R2 (0% ↔ 100%)
                </span>
                <span className="text-[9px] font-mono text-slate-400">
                  {rawUnivEntry.actionEndPose ? 'Puxada definida' : 'Sem puxada'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="dev-universal-keyframe-base"
                  onClick={() => setUniversalEditingKeyframe('base')}
                  className={`px-2 py-1.5 rounded border text-[10px] font-bold transition-colors cursor-pointer ${
                    !isEditingEndPose
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Base / Empurrada (0%)
                </button>
                <button
                  type="button"
                  data-testid="dev-universal-keyframe-end"
                  onClick={() => setUniversalEditingKeyframe('end')}
                  className={`px-2 py-1.5 rounded border text-[10px] font-bold transition-colors cursor-pointer ${
                    isEditingEndPose
                      ? 'bg-indigo-500/25 border-indigo-400 text-indigo-100'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Pico da Puxada (100%)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="dev-universal-copy-base-to-end"
                  onClick={() =>
                    copyBasePoseToActionEndPose(activeUnivItemId, activeUnivContextId)
                  }
                  className="px-2 py-1 rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700/80 text-[10px] font-semibold text-slate-200 transition-colors cursor-pointer"
                >
                  Copiar da Base
                </button>
                <button
                  type="button"
                  data-testid="dev-universal-clear-end-pose"
                  disabled={!rawUnivEntry.actionEndPose}
                  onClick={() => clearActionEndPose(activeUnivItemId, activeUnivContextId)}
                  className="px-2 py-1 rounded border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-semibold text-rose-200 transition-colors cursor-pointer"
                >
                  Limpar Puxada
                </button>
              </div>

              <div className="space-y-1 pt-1 border-t border-slate-800/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-slate-300">
                    Testar Fase R2 (0% - 100%)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-indigo-200">
                      {Math.round((univState.devActionPhaseOverride ?? 0) * 100)}%
                    </span>
                    <button
                      type="button"
                      data-testid="dev-universal-freeze-phase-toggle"
                      onClick={() =>
                        setUniversalDevActionPhaseOverride(
                          univState.devActionPhaseOverride !== null ? null : 0.5
                        )
                      }
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase cursor-pointer ${
                        univState.devActionPhaseOverride !== null
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      {univState.devActionPhaseOverride !== null ? 'Congelar Fase: ON' : 'Congelar Fase'}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={univState.devActionPhaseOverride ?? 0}
                  onChange={(e) => setUniversalDevActionPhaseOverride(parseFloat(e.target.value))}
                  className="w-full accent-indigo-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-slate-300">Velocidade R2</span>
                  <span className="font-mono text-cyan-200">
                    {rawUnivEntry.actionDynamics.speed.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1.5}
                  step={0.05}
                  value={Math.min(1.5, Math.max(0.2, rawUnivEntry.actionDynamics.speed))}
                  onChange={(e) =>
                    setUniversalActionDynamicsPatch(activeUnivItemId, activeUnivContextId, {
                      speed: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>
          )}

          <button
            type="button"
            data-testid="dev-universal-independent-pose-toggle"
            onClick={() =>
              setUniversalIndependentPoseOverride(
                activeUnivItemId,
                activeUnivContextId,
                !Boolean(activeUnivEntry.independentPoseOverride)
              )
            }
            className={`w-full flex items-center justify-between gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
              activeUnivEntry.independentPoseOverride
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Crosshair
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeUnivEntry.independentPoseOverride ? 'text-emerald-300' : 'text-slate-400'
                }`}
              />
              <div className="min-w-0">
                <div className="text-[10px] font-bold truncate">
                  Pose Independente 1:1 (Externo)
                </div>
                <div className="text-[8px] text-slate-400 truncate">
                  Bloqueia solvers antigos e aplica esta pose exata no gameplay
                </div>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase shrink-0 ${
                activeUnivEntry.independentPoseOverride
                  ? 'bg-emerald-400/25 text-emerald-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {activeUnivEntry.independentPoseOverride ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            data-testid="dev-universal-use-preview-default-btn"
            onClick={handleUsePreviewAsDefault}
            className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer ${
              univPreviewDefaultFeedback
                ? 'bg-emerald-600/90 border-emerald-400 text-white'
                : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/50 text-amber-200'
            }`}
          >
            {univPreviewDefaultFeedback ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {univPreviewDefaultFeedback
                ? 'Pose do Preview salva como Padrão (rolo_primer)!'
                : 'Usar Preview como Padrão'}
            </span>
          </button>

          {/* 3B. Gizmo 3D Interativo (TransformControls) — Mover [W] / Girar [E] + Clique no 3D */}
          <div
            data-testid="dev-universal-gizmo-section"
            className={`rounded-lg border p-2 space-y-2 ${
              univState.liveContextPreview
                ? 'border-cyan-400/50 bg-cyan-950/25'
                : 'border-slate-800 bg-slate-900/70'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Gizmo 3D (TransformControls)
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[8.5px] font-mono font-bold uppercase ${
                  univState.liveContextPreview
                    ? univState.isGizmoDragging
                      ? 'bg-amber-500/30 text-amber-200 border border-amber-400/60'
                      : 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {univState.liveContextPreview
                  ? univState.isGizmoDragging
                    ? 'ARRASTANDO'
                    : 'ATIVO NO 3D'
                  : 'ATIVE PREVIEW'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="dev-universal-gizmo-mode-translate"
                onClick={() => setUniversalGizmoMode('translate')}
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                  univState.gizmoMode === 'translate'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-sm'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Move className="w-3.5 h-3.5 shrink-0" />
                <span>Mover [W]</span>
              </button>
              <button
                type="button"
                data-testid="dev-universal-gizmo-mode-rotate"
                onClick={() => setUniversalGizmoMode('rotate')}
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                  univState.gizmoMode === 'rotate'
                    ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-sm'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                <span>Girar [E]</span>
              </button>
            </div>

            <div className="space-y-1">
              <select
                id="dev-universal-gizmo-target-select"
                data-testid="dev-universal-gizmo-target-select"
                value={univState.gizmoTarget}
                onChange={(e) =>
                  setUniversalGizmoTarget(e.target.value as UniversalGizmoTargetId, true)
                }
                className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[11px] font-medium text-slate-100 focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                {UNIVERSAL_GIZMO_TARGETS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-4 gap-1">
                {UNIVERSAL_GIZMO_TARGETS.map((t) => {
                  const selected = univState.gizmoTarget === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setUniversalGizmoTarget(t.id, true)}
                      className={`px-1 py-1 rounded text-[9px] font-bold border truncate transition-colors cursor-pointer ${
                        selected
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-[9.5px] text-slate-400 leading-tight">
              Clique direto na ferramenta ou em qualquer membro do Paulão no 3D para anexar o Gizmo com sincronia automática.
            </div>
          </div>

          {/* 4A. Sliders Universais — Transformação do Objeto (posX/Y/Z, rotX/Y/Z, scale) */}
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Transformação do Objeto ({activeUnivContextMeta.shortLabel})
              </span>
              <span className="text-[9px] font-mono text-slate-500">Pos / Rot / Scale</span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                <span>Posição do Objeto (posX, posY, posZ)</span>
                <span className="font-mono text-slate-500">metros</span>
              </div>
              {POS_AXES.map(({ axis, label, color }) => {
                const posVal = activeUnivEntry.objectPos[axis];
                return (
                  <div key={`univ-obj-pos-${axis}`} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-bold ${color}`}>
                        {label} (pos{axis.toUpperCase()})
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setUniversalObjectTransformAxis(
                              activeUnivItemId,
                              activeUnivContextId,
                              'objectPos',
                              axis,
                              posVal - 0.005
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-16 text-right font-mono text-slate-200 tabular-nums">
                          {posVal >= 0 ? `+${posVal.toFixed(3)}m` : `${posVal.toFixed(3)}m`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setUniversalObjectTransformAxis(
                              activeUnivItemId,
                              activeUnivContextId,
                              'objectPos',
                              axis,
                              posVal + 0.005
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-1.5}
                      max={1.5}
                      step={0.001}
                      value={posVal}
                      data-testid={`dev-universal-obj-pos-${axis}`}
                      onChange={(e) =>
                        setUniversalObjectTransformAxis(
                          activeUnivItemId,
                          activeUnivContextId,
                          'objectPos',
                          axis,
                          parseFloat(e.target.value)
                        )
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                    />
                  </div>
                );
              })}

              <div className="pt-1 border-t border-slate-800/70 flex items-center justify-between text-[10px] font-bold text-slate-300">
                <span>Rotação do Objeto (rotX, rotY, rotZ)</span>
                <span className="font-mono text-slate-500">graus</span>
              </div>
              {ROT_AXES.map(({ axis, label, color }) => {
                const rotVal = activeUnivEntry.objectRotDeg[axis];
                return (
                  <div key={`univ-obj-rot-${axis}`} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-bold ${color}`}>
                        {label} (rot{axis.toUpperCase()})
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setUniversalObjectTransformAxis(
                              activeUnivItemId,
                              activeUnivContextId,
                              'objectRotDeg',
                              axis,
                              rotVal - 1
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-12 text-right font-mono text-slate-200 tabular-nums">
                          {rotVal >= 0 ? `+${rotVal.toFixed(1)}°` : `${rotVal.toFixed(1)}°`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setUniversalObjectTransformAxis(
                              activeUnivItemId,
                              activeUnivContextId,
                              'objectRotDeg',
                              axis,
                              rotVal + 1
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={0.5}
                      value={rotVal}
                      data-testid={`dev-universal-obj-rot-${axis}`}
                      onChange={(e) =>
                        setUniversalObjectTransformAxis(
                          activeUnivItemId,
                          activeUnivContextId,
                          'objectRotDeg',
                          axis,
                          parseFloat(e.target.value)
                        )
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                    />
                  </div>
                );
              })}

              {/* Escala Uniforme (scale) */}
              <div className="pt-1 border-t border-slate-800/70 space-y-0.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-amber-300">Escala Uniforme (scale)</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setUniversalObjectScale(
                          activeUnivItemId,
                          activeUnivContextId,
                          activeUnivEntry.objectScale - 0.02
                        )
                      }
                      className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-14 text-right font-mono text-amber-200 tabular-nums">
                      {activeUnivEntry.objectScale.toFixed(2)}x
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setUniversalObjectScale(
                          activeUnivItemId,
                          activeUnivContextId,
                          activeUnivEntry.objectScale + 0.02
                        )
                      }
                      className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={3.0}
                  step={0.01}
                  value={activeUnivEntry.objectScale}
                  data-testid="dev-universal-obj-scale"
                  onChange={(e) =>
                    setUniversalObjectScale(
                      activeUnivItemId,
                      activeUnivContextId,
                      parseFloat(e.target.value)
                    )
                  }
                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 4B. Braços/Mãos do Paulão (Esq. e Dir.): Offset de Posição (X, Y, Z) e Rotação (X, Y, Z) */}
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Braços / Mãos do Paulão (Esq. e Dir.)
              </span>
              <span className="text-[9px] font-mono text-slate-500">IK Pos + Rot</span>
            </div>

            {(['left', 'right'] as const).map((handSide) => {
              const isLeft = handSide === 'left';
              const armPos = isLeft ? activeUnivEntry.leftArmPos : activeUnivEntry.rightArmPos;
              const armRot = isLeft
                ? activeUnivEntry.leftArmRotDeg
                : activeUnivEntry.rightArmRotDeg;
              return (
                <div
                  key={handSide}
                  className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5"
                >
                  <div className="text-[10px] font-bold text-slate-200">
                    {isLeft
                      ? 'Braço / Mão Esquerda (Pos X,Y,Z · Rot X,Y,Z)'
                      : 'Braço / Mão Direita (Pos X,Y,Z · Rot X,Y,Z)'}
                  </div>
                  {POS_AXES.map(({ axis, label, color }) => {
                    const val = armPos[axis];
                    const armPosField = isLeft ? 'leftArmPos' : 'rightArmPos';
                    return (
                      <div key={`univ-arm-${handSide}-pos-${axis}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-bold ${color}`}>
                            {isLeft ? 'Esq' : 'Dir'} {label}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setUniversalArmTransformAxis(
                                  activeUnivItemId,
                                  activeUnivContextId,
                                  armPosField,
                                  axis,
                                  val - 0.005
                                )
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-16 text-right font-mono text-slate-200 tabular-nums">
                              {val >= 0 ? `+${val.toFixed(3)}m` : `${val.toFixed(3)}m`}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setUniversalArmTransformAxis(
                                  activeUnivItemId,
                                  activeUnivContextId,
                                  armPosField,
                                  axis,
                                  val + 0.005
                                )
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-1.0}
                          max={1.0}
                          step={0.001}
                          value={val}
                          data-testid={`dev-universal-arm-${handSide}-pos-${axis}`}
                          onChange={(e) =>
                            setUniversalArmTransformAxis(
                              activeUnivItemId,
                              activeUnivContextId,
                              armPosField,
                              axis,
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}

                  <div className="pt-1 border-t border-slate-800/60" />
                  {ROT_AXES.map(({ axis, label, color }) => {
                    const degVal = armRot[axis];
                    const armRotField = isLeft ? 'leftArmRotDeg' : 'rightArmRotDeg';
                    return (
                      <div key={`univ-arm-${handSide}-rot-${axis}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-bold ${color}`}>
                            {isLeft ? 'Esq' : 'Dir'} {label}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setUniversalArmTransformAxis(
                                  activeUnivItemId,
                                  activeUnivContextId,
                                  armRotField,
                                  axis,
                                  degVal - 1
                                )
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-12 text-right font-mono text-slate-200 tabular-nums">
                              {degVal >= 0 ? `+${degVal.toFixed(1)}°` : `${degVal.toFixed(1)}°`}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setUniversalArmTransformAxis(
                                  activeUnivItemId,
                                  activeUnivContextId,
                                  armRotField,
                                  axis,
                                  degVal + 1
                                )
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={0.5}
                          value={degVal}
                          data-testid={`dev-universal-arm-${handSide}-rot-${axis}`}
                          onChange={(e) =>
                            setUniversalArmTransformAxis(
                              activeUnivItemId,
                              activeUnivContextId,
                              armRotField,
                              axis,
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* 4B-2. Calibração de Corpo Inteiro + Dedos (Cabeça, Tronco, Braços, Dedos, Pernas) */}
          <div
            data-testid="dev-universal-full-body-section"
            className="space-y-2 pt-1 border-t border-slate-800/80"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Corpo Inteiro &amp; Dedos ({activeUnivContextMeta.shortLabel})
              </span>
              <span className="text-[9px] font-mono text-slate-500">Rig Completo</span>
            </div>

            {/* Subseção 1: Cabeça & Pescoço + Tronco & Quadril */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/75 overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setOpenBodySections((s) => ({ ...s, headTorso: !s.headTorso }))
                }
                className="w-full flex items-center justify-between px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800/80 text-[10px] font-bold text-slate-200 cursor-pointer"
              >
                <span>Cabeça, Pescoço, Tronco &amp; Quadril</span>
                {openBodySections.headTorso ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {openBodySections.headTorso && (
                <div className="p-2 space-y-1.5 border-t border-slate-800/80">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-300/90">
                    Cabeça &amp; Pescoço
                  </div>
                  {(
                    [
                      { key: 'pitch', label: 'Pitch (Inclinar)', min: -60, max: 60, color: 'text-rose-400' },
                      { key: 'yaw', label: 'Yaw (Girar)', min: -75, max: 75, color: 'text-emerald-400' },
                      { key: 'roll', label: 'Roll (Tombar)', min: -45, max: 45, color: 'text-sky-400' },
                    ] as const
                  ).map((item) => {
                    const val = activeUnivEntry.bodyPose.headNeck[item.key];
                    return (
                      <div key={`hn-${item.key}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-bold ${item.color}`}>{item.label}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setUniversalHeadNeckPatch(activeUnivItemId, activeUnivContextId, {
                                  [item.key]: val - 1,
                                })
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-12 text-right font-mono text-slate-200 tabular-nums">
                              {val >= 0 ? `+${val.toFixed(1)}°` : `${val.toFixed(1)}°`}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setUniversalHeadNeckPatch(activeUnivItemId, activeUnivContextId, {
                                  [item.key]: val + 1,
                                })
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={item.min}
                          max={item.max}
                          step={0.5}
                          value={val}
                          data-testid={`dev-universal-head-${item.key}`}
                          onChange={(e) =>
                            setUniversalHeadNeckPatch(activeUnivItemId, activeUnivContextId, {
                              [item.key]: parseFloat(e.target.value),
                            })
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}

                  <div className="pt-1.5 border-t border-slate-800/70 text-[9.5px] font-bold uppercase tracking-wider text-emerald-300/90">
                    Tronco &amp; Quadril
                  </div>
                  {(
                    [
                      { key: 'torsoPitch', label: 'Torso Pitch (Inclinação)', min: -35, max: 65, step: 0.5, unit: '°', color: 'text-rose-400' },
                      { key: 'torsoYaw', label: 'Torso Yaw (Torção)', min: -60, max: 60, step: 0.5, unit: '°', color: 'text-emerald-400' },
                      { key: 'torsoRoll', label: 'Torso Roll (Lateral)', min: -40, max: 40, step: 0.5, unit: '°', color: 'text-sky-400' },
                      { key: 'pelvisDropY', label: 'Quadril Y (pelvisDropY)', min: -0.45, max: 0.25, step: 0.005, unit: 'm', color: 'text-amber-300' },
                    ] as const
                  ).map((item) => {
                    const val = activeUnivEntry.bodyPose.torsoPelvis[item.key];
                    const deltaStep = item.unit === 'm' ? 0.01 : 1;
                    return (
                      <div key={`tp-${item.key}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-bold ${item.color}`}>{item.label}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setUniversalTorsoPelvisPatch(
                                  activeUnivItemId,
                                  activeUnivContextId,
                                  { [item.key]: val - deltaStep }
                                )
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-14 text-right font-mono text-slate-200 tabular-nums">
                              {item.unit === 'm'
                                ? val >= 0
                                  ? `+${val.toFixed(3)}m`
                                  : `${val.toFixed(3)}m`
                                : val >= 0
                                  ? `+${val.toFixed(1)}°`
                                  : `${val.toFixed(1)}°`}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setUniversalTorsoPelvisPatch(
                                  activeUnivItemId,
                                  activeUnivContextId,
                                  { [item.key]: val + deltaStep }
                                )
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={item.min}
                          max={item.max}
                          step={item.step}
                          value={val}
                          data-testid={`dev-universal-torso-${item.key}`}
                          onChange={(e) =>
                            setUniversalTorsoPelvisPatch(activeUnivItemId, activeUnivContextId, {
                              [item.key]: parseFloat(e.target.value),
                            })
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Subseção 2: Articulações dos Braços (Ombro X/Y/Z, Cotovelo Flexão, Pulso X/Y/Z) */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/75 overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setOpenBodySections((s) => ({ ...s, armJoints: !s.armJoints }))
                }
                className="w-full flex items-center justify-between px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800/80 text-[10px] font-bold text-slate-200 cursor-pointer"
              >
                <span>Braços (Ombro X/Y/Z · Cotovelo · Pulso X/Y/Z)</span>
                {openBodySections.armJoints ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {openBodySections.armJoints && (
                <div className="p-2 space-y-2 border-t border-slate-800/80">
                  {(['left', 'right'] as const).map((side) => {
                    const joints =
                      side === 'left'
                        ? activeUnivEntry.bodyPose.leftArmJoints
                        : activeUnivEntry.bodyPose.rightArmJoints;
                    const sideTag = side === 'left' ? 'Esquerdo' : 'Direito';
                    return (
                      <div
                        key={`arm-joints-${side}`}
                        className="rounded border border-slate-800/90 bg-slate-950/60 p-2 space-y-1.5"
                      >
                        <div className="text-[10px] font-bold text-cyan-300">
                          Braço {sideTag}
                        </div>
                        {ROT_AXES.map(({ axis, color }) => {
                          const v = joints.shoulder[axis];
                          return (
                            <div key={`sh-${side}-${axis}`} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className={`font-bold ${color}`}>
                                  Ombro {axis.toUpperCase()}
                                </span>
                                <span className="font-mono text-slate-200 tabular-nums">
                                  {v >= 0 ? `+${v.toFixed(1)}°` : `${v.toFixed(1)}°`}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-180}
                                max={180}
                                step={0.5}
                                value={v}
                                data-testid={`dev-universal-shoulder-${side}-${axis}`}
                                onChange={(e) =>
                                  setUniversalArmJointsPatch(
                                    activeUnivItemId,
                                    activeUnivContextId,
                                    side,
                                    { shoulder: { [axis]: parseFloat(e.target.value) } }
                                  )
                                }
                                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
                              />
                            </div>
                          );
                        })}

                        <div className="pt-1 border-t border-slate-800/70 space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-amber-300">Cotovelo (Flexão)</span>
                            <span className="font-mono text-amber-200 tabular-nums">
                              {joints.elbowFlex.toFixed(1)}°
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={145}
                            step={0.5}
                            value={joints.elbowFlex}
                            data-testid={`dev-universal-elbow-${side}`}
                            onChange={(e) =>
                              setUniversalArmJointsPatch(
                                activeUnivItemId,
                                activeUnivContextId,
                                side,
                                { elbowFlex: parseFloat(e.target.value) }
                              )
                            }
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                          />
                        </div>

                        <div className="pt-1 border-t border-slate-800/70 space-y-1">
                          {ROT_AXES.map(({ axis, color }) => {
                            const v = joints.wrist[axis];
                            return (
                              <div key={`wr-${side}-${axis}`} className="space-y-0.5">
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className={`font-bold ${color}`}>
                                    Pulso {axis.toUpperCase()}
                                  </span>
                                  <span className="font-mono text-slate-200 tabular-nums">
                                    {v >= 0 ? `+${v.toFixed(1)}°` : `${v.toFixed(1)}°`}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={-120}
                                  max={120}
                                  step={0.5}
                                  value={v}
                                  data-testid={`dev-universal-wrist-${side}-${axis}`}
                                  onChange={(e) =>
                                    setUniversalArmJointsPatch(
                                      activeUnivItemId,
                                      activeUnivContextId,
                                      side,
                                      { wrist: { [axis]: parseFloat(e.target.value) } }
                                    )
                                  }
                                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Subseção 3: Mãos & Dedos (Esq/Dir — Fechar Pegada + Polegar, Indicador, Médio/Anelar/Mínimo) */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/75 overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setOpenBodySections((s) => ({ ...s, fingers: !s.fingers }))
                }
                className="w-full flex items-center justify-between px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800/80 text-[10px] font-bold text-slate-200 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Hand className="w-3.5 h-3.5 text-amber-300" />
                  Mãos &amp; Dedos (Fechar Pegada + Grupos)
                </span>
                {openBodySections.fingers ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {openBodySections.fingers && (
                <div className="p-2 space-y-2 border-t border-slate-800/80">
                  {(['left', 'right'] as const).map((side) => {
                    const fingers =
                      side === 'left'
                        ? activeUnivEntry.bodyPose.leftFingers
                        : activeUnivEntry.bodyPose.rightFingers;
                    const sideTag = side === 'left' ? 'Mão Esquerda' : 'Mão Direita';
                    return (
                      <div
                        key={`fingers-${side}`}
                        className="rounded border border-slate-800/90 bg-slate-950/60 p-2 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-amber-300">{sideTag}</span>
                          <span className="text-[9px] font-mono text-slate-400">
                            Pegada {Math.round(fingers.gripClosePct)}%
                          </span>
                        </div>

                        {/* Slider Rápido Fechar Pegada (0-100%) */}
                        <div className="space-y-0.5 pb-1 border-b border-slate-800/70">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-cyan-300">Fechar Pegada (Todos)</span>
                            <span className="font-mono text-cyan-200 tabular-nums">
                              {Math.round(fingers.gripClosePct)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={fingers.gripClosePct}
                            data-testid={`dev-universal-fingers-${side}-grip`}
                            onChange={(e) =>
                              setUniversalFingersPatch(
                                activeUnivItemId,
                                activeUnivContextId,
                                side,
                                { gripClosePct: parseFloat(e.target.value) },
                                true
                              )
                            }
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
                          />
                        </div>

                        {(
                          [
                            { key: 'thumbPct', label: 'Polegar', color: 'text-rose-300' },
                            { key: 'indexPct', label: 'Indicador', color: 'text-emerald-300' },
                            {
                              key: 'middleRingPinkyPct',
                              label: 'Médio / Anelar / Mínimo',
                              color: 'text-sky-300',
                            },
                          ] as const
                        ).map((grp) => {
                          const pct = fingers[grp.key];
                          return (
                            <div key={`fg-${side}-${grp.key}`} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className={`font-bold ${grp.color}`}>{grp.label}</span>
                                <span className="font-mono text-slate-200 tabular-nums">
                                  {Math.round(pct)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={1}
                                value={pct}
                                data-testid={`dev-universal-fingers-${side}-${grp.key}`}
                                onChange={(e) =>
                                  setUniversalFingersPatch(
                                    activeUnivItemId,
                                    activeUnivContextId,
                                    side,
                                    { [grp.key]: parseFloat(e.target.value) },
                                    false
                                  )
                                }
                                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Subseção 4: Pernas & Pés (Esq/Dir — Quadril, Joelho >= 0°, Tornozelo + Auto Y = 0) */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/75 overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setOpenBodySections((s) => ({ ...s, legs: !s.legs }))
                }
                className="w-full flex items-center justify-between px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800/80 text-[10px] font-bold text-slate-200 cursor-pointer"
              >
                <span>Pernas &amp; Pés (Quadril · Joelho · Tornozelo)</span>
                {openBodySections.legs ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {openBodySections.legs && (
                <div className="p-2 space-y-2 border-t border-slate-800/80">
                  <div className="text-[9.5px] text-emerald-300/90 bg-emerald-950/35 border border-emerald-500/30 rounded px-2 py-1">
                    Compensação automática ativa: botas mantidas plantadas no piso (Y = 0) e retorno suave ao ciclo de caminhada ao andar.
                  </div>
                  {(['left', 'right'] as const).map((side) => {
                    const leg =
                      side === 'left'
                        ? activeUnivEntry.bodyPose.leftLeg
                        : activeUnivEntry.bodyPose.rightLeg;
                    const sideTag = side === 'left' ? 'Perna Esquerda' : 'Perna Direita';
                    return (
                      <div
                        key={`leg-${side}`}
                        className="rounded border border-slate-800/90 bg-slate-950/60 p-2 space-y-1.5"
                      >
                        <div className="text-[10px] font-bold text-emerald-300">{sideTag}</div>
                        {(
                          [
                            { key: 'hipPitch', label: 'Quadril Pitch', min: -110, max: 70, color: 'text-rose-400' },
                            { key: 'hipRoll', label: 'Quadril Roll', min: -45, max: 45, color: 'text-sky-400' },
                            { key: 'hipYaw', label: 'Quadril Yaw', min: -45, max: 45, color: 'text-emerald-400' },
                            { key: 'kneeFlex', label: 'Joelho (Flexão ≥ 0°)', min: 0, max: 140, color: 'text-amber-300' },
                            { key: 'anklePitch', label: 'Tornozelo Pitch', min: -45, max: 45, color: 'text-cyan-300' },
                          ] as const
                        ).map((field) => {
                          const v = leg[field.key];
                          return (
                            <div key={`lg-${side}-${field.key}`} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className={`font-bold ${field.color}`}>{field.label}</span>
                                <span className="font-mono text-slate-200 tabular-nums">
                                  {v >= 0 ? `+${v.toFixed(1)}°` : `${v.toFixed(1)}°`}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={field.min}
                                max={field.max}
                                step={0.5}
                                value={v}
                                data-testid={`dev-universal-leg-${side}-${field.key}`}
                                onChange={(e) =>
                                  setUniversalLegFootPatch(
                                    activeUnivItemId,
                                    activeUnivContextId,
                                    side,
                                    { [field.key]: parseFloat(e.target.value) }
                                  )
                                }
                                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 4C. Dinâmica Genérica da Ação (R2) */}
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Dinâmica Genérica da Ação (R2)
              </span>
              <span className="text-[9px] font-mono text-slate-500">Padrão &amp; Curso</span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-2">
              <div className="space-y-1">
                <label
                  htmlFor="dev-universal-action-pattern-select"
                  className="block text-[10px] font-bold text-slate-300"
                >
                  Padrão de Movimento (R2)
                </label>
                <select
                  id="dev-universal-action-pattern-select"
                  data-testid="dev-universal-action-pattern-select"
                  value={activeUnivEntry.actionDynamics.pattern}
                  onChange={(e) =>
                    setUniversalActionDynamicsPatch(activeUnivItemId, activeUnivContextId, {
                      pattern: e.target.value as UniversalActionPatternId,
                    })
                  }
                  className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-[11px] font-medium text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {UNIVERSAL_ACTION_PATTERNS.map((pat) => (
                    <option key={pat.id} value={pat.id}>
                      {pat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Amplitude */}
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-amber-300">Amplitude do Curso</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {activeUnivEntry.actionDynamics.amplitude.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3.0}
                  step={0.05}
                  value={activeUnivEntry.actionDynamics.amplitude}
                  data-testid="dev-universal-action-amplitude"
                  onChange={(e) =>
                    setUniversalActionDynamicsPatch(activeUnivItemId, activeUnivContextId, {
                      amplitude: parseFloat(e.target.value),
                    })
                  }
                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                />
              </div>

              {/* Velocidade */}
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-emerald-300">Velocidade do Ciclo</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {activeUnivEntry.actionDynamics.speed.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={4.0}
                  step={0.05}
                  value={activeUnivEntry.actionDynamics.speed}
                  data-testid="dev-universal-action-speed"
                  onChange={(e) =>
                    setUniversalActionDynamicsPatch(activeUnivItemId, activeUnivContextId, {
                      speed: parseFloat(e.target.value),
                    })
                  }
                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                />
              </div>

              {/* Suavização */}
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-sky-300">Suavização (Idle ↔ Ação R2)</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {activeUnivEntry.actionDynamics.smoothing.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.02}
                  max={0.96}
                  step={0.02}
                  value={activeUnivEntry.actionDynamics.smoothing}
                  data-testid="dev-universal-action-smoothing"
                  onChange={(e) =>
                    setUniversalActionDynamicsPatch(activeUnivItemId, activeUnivContextId, {
                      smoothing: parseFloat(e.target.value),
                    })
                  }
                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                />
              </div>

              {/* Offset de Trabalho (Posição e Rotação) */}
              <div className="pt-1 border-t border-slate-800/70 space-y-1">
                <div className="text-[10px] font-bold text-slate-300">
                  Offset de Trabalho R2 (Pos X,Y,Z · Rot X,Y,Z)
                </div>
                {POS_AXES.map(({ axis, label, color }) => {
                  const wPos = activeUnivEntry.actionDynamics.workOffsetPos[axis];
                  return (
                    <div key={`univ-work-pos-${axis}`} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`font-bold ${color}`}>Trabalho {label}</span>
                        <span className="font-mono text-slate-200 tabular-nums">
                          {wPos >= 0 ? `+${wPos.toFixed(3)}m` : `${wPos.toFixed(3)}m`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.6}
                        max={0.6}
                        step={0.005}
                        value={wPos}
                        data-testid={`dev-universal-work-pos-${axis}`}
                        onChange={(e) =>
                          setUniversalActionWorkOffsetAxis(
                            activeUnivItemId,
                            activeUnivContextId,
                            'workOffsetPos',
                            axis,
                            parseFloat(e.target.value)
                          )
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                      />
                    </div>
                  );
                })}
                {ROT_AXES.map(({ axis, label, color }) => {
                  const wRot = activeUnivEntry.actionDynamics.workOffsetRotDeg[axis];
                  return (
                    <div key={`univ-work-rot-${axis}`} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`font-bold ${color}`}>Trabalho {label}</span>
                        <span className="font-mono text-slate-200 tabular-nums">
                          {wRot >= 0 ? `+${wRot.toFixed(1)}°` : `${wRot.toFixed(1)}°`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={0.5}
                        value={wRot}
                        data-testid={`dev-universal-work-rot-${axis}`}
                        onChange={(e) =>
                          setUniversalActionWorkOffsetAxis(
                            activeUnivItemId,
                            activeUnivContextId,
                            'workOffsetRotDeg',
                            axis,
                            parseFloat(e.target.value)
                          )
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. Armazenamento Centralizado, Herança e Exportação */}
          <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="dev-universal-copy-full-json-btn"
                onClick={handleCopyUniversalFullJson}
                className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                  univFullCopiedFeedback
                    ? 'bg-emerald-600/90 border-emerald-400 text-white'
                    : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950'
                }`}
              >
                {univFullCopiedFeedback ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {univFullCopiedFeedback ? 'JSON Copiado!' : 'Copiar JSON Completo'}
                </span>
              </button>

              <button
                type="button"
                data-testid="dev-universal-copy-item-json-btn"
                onClick={() => handleCopyUniversalItemJson(activeUnivItemId)}
                className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                  univItemCopiedFeedback
                    ? 'bg-emerald-600/90 border-emerald-400 text-white'
                    : 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-400/50 text-cyan-200'
                }`}
              >
                {univItemCopiedFeedback ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {univItemCopiedFeedback ? 'Item Copiado!' : 'Copiar JSON do Item'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="dev-universal-reset-context-btn"
                onClick={() =>
                  resetUniversalItemContext(activeUnivItemId, activeUnivContextId)
                }
                className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span className="truncate">Resetar Contexto</span>
              </button>

              <button
                type="button"
                data-testid="dev-universal-reset-all-btn"
                onClick={() => resetAllUniversalItemCalibrations()}
                className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border bg-rose-950/60 hover:bg-rose-900/70 border-rose-500/40 text-rose-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span className="truncate">Resetar Tudo</span>
              </button>
            </div>

            <div className="text-[10px] text-slate-500 text-center">
              itemCalibrationRegistry[itemId][context] · Persistido em localStorage
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* ABA 1: CALIBRADOR INTERATIVO DE ENCAIXES E POSES                  */}
        {/* ================================================================= */}
        <div
          data-testid="dev-socket-calibrator-section"
          className={activeTab === 'socket_calibrator' ? 'space-y-3' : 'hidden'}
        >
          {/* Seletor de Encaixe/Ação */}
          <div className="space-y-1">
            <label
              htmlFor="dev-socket-pose-select"
              className="block text-[10px] font-bold uppercase tracking-wider text-amber-300/90"
            >
              Seletor de Encaixe / Ação
            </label>
            <select
              id="dev-socket-pose-select"
              data-testid="dev-socket-pose-select"
              value={activeSocketPoseId}
              onChange={(e) => setDevSocketPoseActiveId(e.target.value as DevSocketPoseId)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs font-medium text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              {DEV_SOCKET_POSE_TARGETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 leading-snug">{activeSocketMeta.hint}</p>
          </div>

          {/* Toggle "Travar Pose (Preview)" */}
          <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/25 p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Snowflake
                className={`w-3.5 h-3.5 shrink-0 ${
                  socketState.previewLocked ? 'text-cyan-300 animate-pulse' : 'text-slate-400'
                }`}
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-100 truncate">
                  Travar Pose (Preview)
                </div>
                <div className="text-[9px] text-slate-400 truncate">
                  Congela o Paulão na pose selecionada com objeto/braços visíveis
                </div>
              </div>
            </div>
            <button
              type="button"
              data-testid="dev-socket-preview-lock-btn"
              onClick={() => setDevSocketPosePreviewLocked(!socketState.previewLocked)}
              className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer shrink-0 ${
                socketState.previewLocked
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {socketState.previewLocked ? 'Travada' : 'Livre'}
            </button>
          </div>

          {/* Braços do Paulão: Ombros e Cotovelos (Rotação X, Y, Z) */}
          <div className="space-y-2.5 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Braços do Paulão (Graus)
              </span>
              <span className="text-[10px] font-mono text-slate-500">[-180° a +180°]</span>
            </div>

            {SOCKET_ARM_JOINTS.map((joint) => {
              const vec = activeSocketEntry[joint.key];
              return (
                <div
                  key={joint.key}
                  className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5"
                >
                  <div className="text-[10px] font-bold text-slate-200">{joint.label}</div>
                  {ROT_AXES.map(({ axis, label, color }) => {
                    const degVal = vec[axis];
                    return (
                      <div key={axis} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-bold ${color}`}>{label}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setDevSocketPoseArmAxis(
                                  activeSocketPoseId,
                                  joint.key,
                                  axis,
                                  degVal - 1
                                )
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-12 text-right font-mono text-slate-200 tabular-nums">
                              {degVal >= 0 ? `+${degVal.toFixed(1)}°` : `${degVal.toFixed(1)}°`}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDevSocketPoseArmAxis(
                                  activeSocketPoseId,
                                  joint.key,
                                  axis,
                                  degVal + 1
                                )
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={0.5}
                          value={degVal}
                          data-testid={`dev-socket-arm-${joint.key}-${axis}`}
                          onChange={(e) =>
                            setDevSocketPoseArmAxis(
                              activeSocketPoseId,
                              joint.key,
                              axis,
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Encaixe / Posicionamento: posX, posY, posZ e rotX, rotY, rotZ */}
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                {activeSocketMeta.offsetSectionTitle}
              </span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                <span>Offset de Posição (posX, posY, posZ)</span>
                <span className="font-mono text-slate-500">metros</span>
              </div>
              {POS_AXES.map(({ axis, label, color }) => {
                const posVal = activeSocketEntry.offsetPos[axis];
                return (
                  <div key={axis} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-bold ${color}`}>
                        {label} (pos{axis.toUpperCase()})
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setDevSocketPoseOffsetAxis(
                              activeSocketPoseId,
                              'offsetPos',
                              axis,
                              posVal - 0.005
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-16 text-right font-mono text-slate-200 tabular-nums">
                          {posVal >= 0 ? `+${posVal.toFixed(3)}m` : `${posVal.toFixed(3)}m`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDevSocketPoseOffsetAxis(
                              activeSocketPoseId,
                              'offsetPos',
                              axis,
                              posVal + 0.005
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-1.0}
                      max={1.0}
                      step={0.001}
                      value={posVal}
                      data-testid={`dev-socket-pos-${axis}`}
                      onChange={(e) =>
                        setDevSocketPoseOffsetAxis(
                          activeSocketPoseId,
                          'offsetPos',
                          axis,
                          parseFloat(e.target.value)
                        )
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                <span>Offset de Rotação (rotX, rotY, rotZ)</span>
                <span className="font-mono text-slate-500">graus</span>
              </div>
              {ROT_AXES.map(({ axis, label, color }) => {
                const rotVal = activeSocketEntry.offsetRotDeg[axis];
                return (
                  <div key={axis} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-bold ${color}`}>
                        {label} (rot{axis.toUpperCase()})
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setDevSocketPoseOffsetAxis(
                              activeSocketPoseId,
                              'offsetRotDeg',
                              axis,
                              rotVal - 1
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-12 text-right font-mono text-slate-200 tabular-nums">
                          {rotVal >= 0 ? `+${rotVal.toFixed(1)}°` : `${rotVal.toFixed(1)}°`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDevSocketPoseOffsetAxis(
                              activeSocketPoseId,
                              'offsetRotDeg',
                              axis,
                              rotVal + 1
                            )
                          }
                          className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={0.5}
                      value={rotVal}
                      data-testid={`dev-socket-rot-${axis}`}
                      onChange={(e) =>
                        setDevSocketPoseOffsetAxis(
                          activeSocketPoseId,
                          'offsetRotDeg',
                          axis,
                          parseFloat(e.target.value)
                        )
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Botões de Persistência & Exportação: Copiar JSON, Resetar Pose Atual, Resetar Tudo */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-testid="dev-socket-copy-json-btn"
                onClick={handleCopySocketJson}
                className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  socketCopiedFeedback
                    ? 'bg-emerald-600/90 border-emerald-400 text-white'
                    : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950'
                }`}
              >
                {socketCopiedFeedback ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {socketCopiedFeedback ? 'Copiado!' : 'Copiar JSON'}
                </span>
              </button>
              <button
                type="button"
                data-testid="dev-socket-reset-pose-btn"
                onClick={() => resetDevSocketPoseEntry(activeSocketPoseId)}
                className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[11px] font-bold border bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span className="truncate">Resetar Pose Atual</span>
              </button>
              <button
                type="button"
                data-testid="dev-socket-reset-all-btn"
                onClick={() => resetAllDevSocketPoses()}
                className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[11px] font-bold border bg-rose-950/60 hover:bg-rose-900/70 border-rose-500/40 text-rose-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span className="truncate">Resetar Tudo</span>
              </button>
            </div>
            <div className="text-[10px] text-slate-500 text-center">
              Salvo automaticamente no navegador (localStorage)
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* ABA 2: IK & POSTURA GERAL (CONTROLES EXISTENTES PRESERVADOS)      */}
        {/* ================================================================= */}
        <div className={activeTab === 'general_ik' ? 'space-y-3' : 'hidden'}>
        {/* Seletor de Alvo */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="dev-calib-target-select"
              className="text-[11px] font-semibold uppercase tracking-wider text-slate-400"
            >
              Alvo de Calibração
            </label>
            {modifiedCount > 0 && (
              <span className="text-[10px] font-mono text-amber-300">
                {modifiedCount} {modifiedCount === 1 ? 'alvo editado' : 'alvos editados'}
              </span>
            )}
          </div>
          <select
            id="dev-calib-target-select"
            value={selectedTarget}
            onChange={(e) => {
              const nextTarget = e.target.value as DevCalibrationTargetId;
              setSelectedTarget(nextTarget);
              if (isStaticPoseTargetId(nextTarget)) {
                setDevStaticPoseFreeze(true, nextTarget);
              }
            }}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-medium text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {DEV_CALIBRATION_TARGETS.map((meta) => {
              const hasDelta = isDevCalibrationNonZero(allState[meta.id]);
              return (
                <option key={meta.id} value={meta.id} className="bg-slate-900 text-slate-100">
                  {hasDelta ? '● ' : ''}
                  {meta.label}
                </option>
              );
            })}
          </select>
          <p className="text-[10px] leading-snug text-slate-400">{activeMeta.hint}</p>

          {canShowFreezeToggle && (
            <button
              type="button"
              data-testid="dev-calib-freeze-pose-btn"
              onClick={() => {
                if (isCurrentTargetStaticPose) {
                  setDevStaticPoseFreeze(!isFrozenOnCurrentPose, selectedTarget);
                } else if (staticFreeze.enabled) {
                  clearDevStaticPoseFreeze();
                } else if (activeFreezePoseId) {
                  setDevStaticPoseFreeze(true, activeFreezePoseId);
                }
              }}
              className={`mt-1.5 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                staticFreeze.enabled
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/30'
                  : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Snowflake className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span className="truncate">
                  {staticFreeze.enabled
                    ? isCurrentTargetStaticPose
                      ? 'Postura Congelada (Clique para Retomar)'
                      : 'Descongelar Postura Estática'
                    : 'Congelar Postura para Ajuste'}
                </span>
              </span>
              <span
                className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0 ${
                  staticFreeze.enabled
                    ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-300/40'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {staticFreeze.enabled ? 'CONGELADO' : 'LIVRE'}
              </span>
            </button>
          )}

          {staticFreeze.enabled && (
            <div
              data-testid="dev-calib-timeline-controls"
              className="mt-1.5 p-2 rounded-lg bg-slate-900/95 border border-cyan-500/35 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold uppercase tracking-wider text-cyan-300">
                  Timeline Frame a Frame
                </span>
                <span className="font-mono text-cyan-200 tabular-nums">
                  F{Math.round(staticFreeze.timelineProgress01 * 30)}/30 ·{' '}
                  {Math.round(staticFreeze.timelineProgress01 * 100)}%
                </span>
              </div>
              <input
                type="range"
                data-testid="dev-calib-timeline-slider"
                min={0}
                max={1}
                step={0.005}
                value={staticFreeze.timelineProgress01}
                onChange={(e) => setDevStaticPoseTimeline(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="dev-calib-prev-frame-btn"
                  onClick={() => stepDevStaticPoseFrame(-1)}
                  className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-100 cursor-pointer"
                >
                  <ChevronLeft className="w-3 h-3 text-cyan-300" />
                  <span>-1 Frame</span>
                </button>
                <button
                  type="button"
                  data-testid="dev-calib-next-frame-btn"
                  onClick={() => stepDevStaticPoseFrame(1)}
                  className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-100 cursor-pointer"
                >
                  <span>+1 Frame</span>
                  <ChevronRight className="w-3 h-3 text-cyan-300" />
                </button>
              </div>
              {(staticFreeze.poseId === 'bucket_transfer_pose' ||
                staticFreeze.poseId === 'floor_pour_pose') && (
                <div className="flex justify-between text-[9px] text-slate-400">
                  <span>0%–84% Despejo</span>
                  <span className="text-amber-300">85%–100% Batidinhas</span>
                </div>
              )}
            </div>
          )}

          {/* Caixinha Anti-Varamento (Colisão Mãos) ativada por padrão */}
          <label className="mt-1.5 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-700 cursor-pointer">
            <div className="flex items-center gap-2 min-w-0">
              <input
                type="checkbox"
                checked={surfaceClampEnabled}
                onChange={(e) => setHandSurfaceClampEnabled(e.target.checked)}
                className="w-3.5 h-3.5 rounded accent-emerald-400 cursor-pointer shrink-0"
              />
              <span className="text-[11px] font-semibold text-slate-200 truncate">
                Anti-Varamento (Colisão Mãos)
              </span>
            </div>
            <span
              className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0 ${
                surfaceClampEnabled
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-500 border border-slate-700'
              }`}
            >
              {surfaceClampEnabled ? 'ON' : 'OFF'}
            </span>
          </label>
        </div>

        {/* Sliders de Posição (m, passo 0.005 — IK de braço quando alvo for Mão E/D) */}
        <div className="space-y-2 pt-1 border-t border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              {isHandTarget ? 'Alvo IK da Mão (m · passo 0.005)' : 'Posição (metros · passo 0.005)'}
            </span>
          </div>
          {POS_AXES.map(({ axis, label, color }) => {
            const val = activeTransform.pos[axis];
            return (
              <div key={`pos-${axis}`} className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={`font-mono font-bold ${color}`}>{label}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDevCalibrationAxis(selectedTarget, 'pos', axis, val - 0.005)}
                      className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                      title="-0.005"
                    >
                      −
                    </button>
                    <span className="w-16 text-right font-mono text-slate-100 tabular-nums">
                      {val >= 0 ? `+${val.toFixed(3)}` : val.toFixed(3)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDevCalibrationAxis(selectedTarget, 'pos', axis, val + 0.005)}
                      className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                      title="+0.005"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.005}
                  value={val}
                  onChange={(e) =>
                    setDevCalibrationAxis(selectedTarget, 'pos', axis, parseFloat(e.target.value))
                  }
                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                />
              </div>
            );
          })}

          {/* Controle de Altura do Cotovelo / Antebraço (Pole Vector IK do Braço) */}
          {handTargetId && (
            <div className="space-y-0.5 pt-1.5 border-t border-slate-800/60">
              <div className="flex items-center justify-between text-[11px] gap-1">
                <span className="font-medium text-cyan-300 truncate">
                  Altura do Cotovelo / Antebraço
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDevHandElbowHeight(handTargetId, elbowHeightPct - 5)}
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="-5%"
                  >
                    −
                  </button>
                  <span className="w-12 text-right font-mono text-cyan-300 tabular-nums">
                    {elbowHeightPct > 0
                      ? `+${Math.round(elbowHeightPct)}%`
                      : `${Math.round(elbowHeightPct)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDevHandElbowHeight(handTargetId, elbowHeightPct + 5)}
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="+5%"
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                step={1}
                value={elbowHeightPct}
                onChange={(e) =>
                  setDevHandElbowHeight(handTargetId, parseFloat(e.target.value))
                }
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>-100% Baixo</span>
                <span>0% Auto</span>
                <span>+100% Alto / Para Fora</span>
              </div>
            </div>
          )}
        </div>

        {/* Sliders de Rotação (-180° a +180°, Rot Y anatômico 60% ForeArm / 40% Hand) */}
        <div className="space-y-2 pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              {isHandTarget ? 'Rotação Pulso / Antebraço (-180° a +180°)' : 'Rotação (-180° a +180°)'}
            </span>
          </div>
          {ROT_AXES.map(({ axis, label, color }) => {
            const deg = activeTransform.rotDeg[axis];
            const rad = deg * DEG_TO_RAD;
            const axisTag =
              isHandTarget && axis === 'y'
                ? '60% ForeArm / 40% Hand'
                : isHandTarget && axis === 'x'
                  ? 'Flexão'
                  : isHandTarget && axis === 'z'
                    ? 'Inclinação'
                    : null;
            return (
              <div key={`rot-${axis}`} className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px] gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono font-bold ${color} shrink-0`}>{label}</span>
                    {axisTag && (
                      <span className="text-[9px] text-slate-500 truncate">{axisTag}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-mono text-[10px] text-slate-500 tabular-nums mr-0.5">
                      ({rad >= 0 ? `+${rad.toFixed(2)}` : rad.toFixed(2)}r)
                    </span>
                    <button
                      type="button"
                      onClick={() => setDevCalibrationAxis(selectedTarget, 'rotDeg', axis, deg - 1)}
                      className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                      title="-1°"
                    >
                      −
                    </button>
                    <span className="w-13 text-right font-mono text-slate-100 tabular-nums">
                      {deg >= 0 ? `+${deg.toFixed(1)}°` : `${deg.toFixed(1)}°`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDevCalibrationAxis(selectedTarget, 'rotDeg', axis, deg + 1)}
                      className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                      title="+1°"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={0.5}
                  value={deg}
                  onChange={(e) =>
                    setDevCalibrationAxis(selectedTarget, 'rotDeg', axis, parseFloat(e.target.value))
                  }
                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                />
              </div>
            );
          })}
        </div>

        {/* Controles Intuitivos de Dedos (Esticado ↔ Dobrado) e Polegar — Mão Esquerda / Direita */}
        {handTargetId && fingerPose && (
          <div className="space-y-2.5 pt-2.5 border-t border-slate-800/80">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Hand className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                  Dedos e Polegar
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDevHandFingerPose(handTargetId, { enabled: !fingerPose.enabled })
                }
                className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                  fingerPose.enabled
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {fingerPose.enabled ? 'Manual Ativo' : 'Auto (Animação)'}
              </button>
            </div>

            {/* Dedos 4x (Index, Middle, Ring, Pinky — 0% Esticado ↔ 100% Dobrado) */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-200">Dedos (Esticado ↔ Dobrado)</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDevHandFingerPose(handTargetId, {
                        enabled: true,
                        fingersCurlPct: fingerPose.fingersCurlPct - 5,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="-5%"
                  >
                    −
                  </button>
                  <span className="w-11 text-right font-mono text-amber-300 tabular-nums">
                    {Math.round(fingerPose.fingersCurlPct)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDevHandFingerPose(handTargetId, {
                        enabled: true,
                        fingersCurlPct: fingerPose.fingersCurlPct + 5,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="+5%"
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={fingerPose.fingersCurlPct}
                onChange={(e) =>
                  setDevHandFingerPose(handTargetId, {
                    enabled: true,
                    fingersCurlPct: parseFloat(e.target.value),
                  })
                }
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>0% Retos</span>
                <span>100% Pegada Firme</span>
              </div>
            </div>

            {/* Polegar (0% Esticado ↔ 100% Dobrado) */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-200">Polegar (Esticado ↔ Dobrado)</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDevHandFingerPose(handTargetId, {
                        enabled: true,
                        thumbCurlPct: fingerPose.thumbCurlPct - 5,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="-5%"
                  >
                    −
                  </button>
                  <span className="w-11 text-right font-mono text-amber-300 tabular-nums">
                    {Math.round(fingerPose.thumbCurlPct)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDevHandFingerPose(handTargetId, {
                        enabled: true,
                        thumbCurlPct: fingerPose.thumbCurlPct + 5,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="+5%"
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={fingerPose.thumbCurlPct}
                onChange={(e) =>
                  setDevHandFingerPose(handTargetId, {
                    enabled: true,
                    thumbCurlPct: parseFloat(e.target.value),
                  })
                }
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>0% Esticado</span>
                <span>100% Dobrado</span>
              </div>
            </div>

            {/* Abertura do Polegar (-45° a +45°) */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-200">Abertura do Polegar</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums mr-0.5">
                    ({(fingerPose.thumbSpreadDeg * DEG_TO_RAD).toFixed(2)}r)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDevHandFingerPose(handTargetId, {
                        enabled: true,
                        thumbSpreadDeg: fingerPose.thumbSpreadDeg - 1,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="-1°"
                  >
                    −
                  </button>
                  <span className="w-12 text-right font-mono text-sky-300 tabular-nums">
                    {fingerPose.thumbSpreadDeg >= 0
                      ? `+${fingerPose.thumbSpreadDeg.toFixed(1)}°`
                      : `${fingerPose.thumbSpreadDeg.toFixed(1)}°`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDevHandFingerPose(handTargetId, {
                        enabled: true,
                        thumbSpreadDeg: fingerPose.thumbSpreadDeg + 1,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="+1°"
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={-45}
                max={45}
                step={0.5}
                value={fingerPose.thumbSpreadDeg}
                onChange={(e) =>
                  setDevHandFingerPose(handTargetId, {
                    enabled: true,
                    thumbSpreadDeg: parseFloat(e.target.value),
                  })
                }
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>-45°</span>
                <span>0°</span>
                <span>+45°</span>
              </div>
            </div>
          </div>
        )}

        {/* Postura Anatômica (Agachar Joelhos + Inclinar Tronco) — Bancada / Derramar Resina */}
        {postureTargetId && targetPosture && (
          <div className="space-y-2.5 pt-2.5 border-t border-slate-800/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                {postureTargetId === 'pouring_resin'
                  ? 'Postura Cautelosa (Derramar Resina)'
                  : postureTargetId === 'bucket_transfer_pose'
                    ? 'Postura (Transferência Balde -> Balde)'
                    : postureTargetId === 'floor_pour_pose'
                      ? 'Postura (Despejar no Chão)'
                      : postureTargetId === 'run_pose'
                        ? 'Postura de Corrida (Joelhos / Tronco)'
                        : 'Postura Anatômica (Pés em y = 0)'}
              </span>
              <span className="text-[9px] font-mono text-emerald-300">Piso Travado</span>
            </div>

            {/* Agachar (Joelhos): 0% a 100% */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-200">Agachar / Ajoelhar (Joelhos)</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDevPosture(postureTargetId, {
                        crouchKneesPct: targetPosture.crouchKneesPct - 5,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="-5%"
                  >
                    −
                  </button>
                  <span className="w-11 text-right font-mono text-emerald-300 tabular-nums">
                    {Math.round(targetPosture.crouchKneesPct)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDevPosture(postureTargetId, {
                        crouchKneesPct: targetPosture.crouchKneesPct + 5,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="+5%"
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={targetPosture.crouchKneesPct}
                onChange={(e) =>
                  setDevPosture(postureTargetId, { crouchKneesPct: parseFloat(e.target.value) })
                }
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>0% Em pé</span>
                <span>100% Agachado (solas no chão)</span>
              </div>
            </div>

            {/* Inclinar Tronco (Coluna): -30° a +60° */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-200">Inclinar Tronco (Coluna)</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums mr-0.5">
                    ({(targetPosture.spineLeanDeg * DEG_TO_RAD).toFixed(2)}r)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDevPosture(postureTargetId, {
                        spineLeanDeg: targetPosture.spineLeanDeg - 1,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="-1°"
                  >
                    −
                  </button>
                  <span className="w-12 text-right font-mono text-sky-300 tabular-nums">
                    {targetPosture.spineLeanDeg >= 0
                      ? `+${targetPosture.spineLeanDeg.toFixed(1)}°`
                      : `${targetPosture.spineLeanDeg.toFixed(1)}°`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDevPosture(postureTargetId, {
                        spineLeanDeg: targetPosture.spineLeanDeg + 1,
                      })
                    }
                    className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs leading-none flex items-center justify-center cursor-pointer"
                    title="+1°"
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={-30}
                max={60}
                step={0.5}
                value={targetPosture.spineLeanDeg}
                onChange={(e) =>
                  setDevPosture(postureTargetId, { spineLeanDeg: parseFloat(e.target.value) })
                }
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>-30° Ereto</span>
                <span>0°</span>
                <span>+60° Inclinado</span>
              </div>
            </div>
          </div>
        )}

        {/* Sliders Concisos da Pose Meio-Ajoelhada (kneel_work_pose) */}
        {selectedTarget === 'kneel_work_pose' && (() => {
          const kneelPose =
            getDevCalibrationState().kneel_work_pose.kneelPose ?? createDefaultKneelWorkPose();
          const KNEEL_SLIDERS: Array<{
            key: Extract<keyof typeof kneelPose, string>;
            label: string;
            min: number;
            max: number;
            step: number;
            unit: string;
            decimals: number;
          }> = [
            {
              key: 'pelvisDropY',
              label: 'Afundamento da Pélvis (pelvisDropY)',
              min: -0.68,
              max: 0.05,
              step: 0.01,
              unit: ' m',
              decimals: 2,
            },
            {
              key: 'backLegHipPitch',
              label: 'Quadril Perna de Trás / Ajoelhada (backLegHipPitch)',
              min: -60,
              max: 60,
              step: 1,
              unit: '°',
              decimals: 0,
            },
            {
              key: 'backLegKneeBend',
              label: 'Dobra Joelho no Chão / Joelheira (backLegKneeBend)',
              min: 0,
              max: 135,
              step: 1,
              unit: '°',
              decimals: 0,
            },
            {
              key: 'frontLegHipPitch',
              label: 'Quadril Perna da Frente / Apoio (frontLegHipPitch)',
              min: -125,
              max: 20,
              step: 1,
              unit: '°',
              decimals: 0,
            },
            {
              key: 'frontLegKneeBend',
              label: 'Dobra Joelho da Frente (frontLegKneeBend)',
              min: 0,
              max: 135,
              step: 1,
              unit: '°',
              decimals: 0,
            },
            {
              key: 'frontFootPitch',
              label: 'Inclinação Pé da Frente no Chão (frontFootPitch)',
              min: -45,
              max: 45,
              step: 1,
              unit: '°',
              decimals: 0,
            },
            {
              key: 'spineForwardPitch',
              label: 'Inclinação Frontal do Tronco (spineForwardPitch)',
              min: -20,
              max: 65,
              step: 1,
              unit: '°',
              decimals: 0,
            },
            {
              key: 'workHandReach',
              label: 'Alcance do Braço de Trabalho ao Chão (workHandReach)',
              min: 0,
              max: 1.5,
              step: 0.02,
              unit: 'x',
              decimals: 2,
            },
          ];

          return (
            <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Pose Meio-Ajoelhada (Lixadeira / Fita / Espátula / Nível / Martelo)
                </span>
                <span className="text-[9px] text-slate-400">Joelho Dir. no Chão</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                Clique em <strong className="text-sky-300">Congelar Pose no Paulão</strong> acima para visualizar o Paulão meio-ajoelhado sem afetar a caminhada normal fora do calibrador.
              </p>
              {KNEEL_SLIDERS.map(({ key, label, min, max, step, unit, decimals }) => {
                const val = kneelPose[key];
                return (
                  <div
                    key={key}
                    className="rounded-lg bg-slate-900/80 border border-slate-800/90 px-2.5 py-1.5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-200">{label}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setDevKneelWorkPose({ [key]: Number((val - step).toFixed(decimals)) })
                          }
                          className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-14 text-center font-mono text-amber-300">
                          {val.toFixed(decimals)}
                          {unit}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDevKneelWorkPose({ [key]: Number((val + step).toFixed(decimals)) })
                          }
                          className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={val}
                      onChange={(e) =>
                        setDevKneelWorkPose({ [key]: parseFloat(e.target.value) })
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Ações: Copiar JSON e Resetar Alvo */}
        <div className="pt-2 border-t border-slate-800/80 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyJson}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                copiedFeedback
                  ? 'bg-emerald-600/90 border-emerald-400 text-white'
                  : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950'
              }`}
            >
              {copiedFeedback ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedFeedback ? 'JSON Copiado!' : 'Copiar JSON'}</span>
            </button>
            <button
              type="button"
              disabled={!activeIsModified}
              onClick={() => resetDevCalibrationTarget(selectedTarget)}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold border transition-colors ${
                activeIsModified
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100 cursor-pointer'
                  : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Resetar Alvo</span>
            </button>
          </div>
          {modifiedCount > 1 && (
            <button
              type="button"
              onClick={resetAllDevCalibration}
              className="w-full py-1 rounded text-[10px] font-semibold text-slate-400 hover:text-rose-300 hover:bg-slate-900 transition-colors cursor-pointer"
            >
              Resetar todos os alvos ({modifiedCount})
            </button>
          )}
          <div className="text-[10px] text-slate-500 text-center">
            Salvo automaticamente no navegador (localStorage)
          </div>
        </div>

        {/* Subseção expansível: Bancada 3ª Pessoa */}
        {(() => {
          const wb3p = allState.workbenchDosage3P;
          const wb3pModified = isWorkbenchDosage3PModified();
          return (
            <div
              data-testid="dev-calib-workbench-3p-section"
              className="rounded-lg border border-cyan-500/35 bg-slate-900/80 overflow-hidden"
            >
              <button
                type="button"
                data-testid="dev-calib-workbench-3p-toggle"
                onClick={() => setWorkbench3POpen((v) => !v)}
                className="w-full flex items-center justify-between px-2.5 py-2 bg-slate-900 hover:bg-slate-800/80 text-[11px] font-bold text-cyan-300 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <span>Bancada 3ª Pessoa</span>
                  {wb3pModified && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[8.5px] font-bold text-amber-300">
                      Editado
                    </span>
                  )}
                </span>
                {workbench3POpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {workbench3POpen && (
                <div className="p-2.5 space-y-2.5 border-t border-slate-800/80">
                  {/* Paulão na Bancada: X, Y, Z (-2.0 a +2.0, passo 0.01) e Yaw° (-180 a +180, passo 1) */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Paulão na Bancada
                    </div>
                    {(
                      [
                        { key: 'x', label: 'X', min: -2.0, max: 2.0, step: 0.01, unit: 'm', dec: 2, color: 'text-rose-400' },
                        { key: 'y', label: 'Y', min: -2.0, max: 2.0, step: 0.01, unit: 'm', dec: 2, color: 'text-emerald-400' },
                        { key: 'z', label: 'Z', min: -2.0, max: 2.0, step: 0.01, unit: 'm', dec: 2, color: 'text-sky-400' },
                        { key: 'yawOffsetDeg', label: 'Yaw°', min: -180, max: 180, step: 1, unit: '°', dec: 0, color: 'text-amber-300' },
                      ] as const
                    ).map((f) => {
                      const val = wb3p.stand[f.key];
                      return (
                        <div key={`wb3p-stand-${f.key}`} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={`font-mono font-bold ${f.color}`}>{f.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setWorkbenchDosage3PStand({ [f.key]: val - f.step })
                                }
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-14 text-right font-mono text-slate-100 tabular-nums">
                                {val >= 0 ? `+${val.toFixed(f.dec)}` : val.toFixed(f.dec)}
                                {f.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setWorkbenchDosage3PStand({ [f.key]: val + f.step })
                                }
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={val}
                            data-testid={`dev-calib-wb3p-stand-${f.key}`}
                            onChange={(e) =>
                              setWorkbenchDosage3PStand({ [f.key]: parseFloat(e.target.value) })
                            }
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Câmera 3ª Pessoa: Eye X/Y/Z, Target X/Y/Z (-3.0 a +3.0, passo 0.02) e FOV (30 a 75, passo 1) */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Câmera 3ª Pessoa
                    </div>
                    {(
                      [
                        { key: 'eyeX', label: 'Eye X', min: -3.0, max: 3.0, step: 0.02, unit: 'm', dec: 2, color: 'text-rose-400' },
                        { key: 'eyeY', label: 'Eye Y', min: -3.0, max: 3.0, step: 0.02, unit: 'm', dec: 2, color: 'text-emerald-400' },
                        { key: 'eyeZ', label: 'Eye Z', min: -3.0, max: 3.0, step: 0.02, unit: 'm', dec: 2, color: 'text-sky-400' },
                        { key: 'targetX', label: 'Target X', min: -3.0, max: 3.0, step: 0.02, unit: 'm', dec: 2, color: 'text-rose-300' },
                        { key: 'targetY', label: 'Target Y', min: -3.0, max: 3.0, step: 0.02, unit: 'm', dec: 2, color: 'text-emerald-300' },
                        { key: 'targetZ', label: 'Target Z', min: -3.0, max: 3.0, step: 0.02, unit: 'm', dec: 2, color: 'text-sky-300' },
                        { key: 'fov', label: 'FOV', min: 30, max: 75, step: 1, unit: '°', dec: 0, color: 'text-amber-300' },
                      ] as const
                    ).map((f) => {
                      const val = wb3p.camera[f.key];
                      return (
                        <div key={`wb3p-cam-${f.key}`} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={`font-mono font-bold ${f.color}`}>{f.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setWorkbenchDosage3PCamera({ [f.key]: val - f.step })
                                }
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-14 text-right font-mono text-slate-100 tabular-nums">
                                {f.key === 'fov'
                                  ? `${val.toFixed(0)}°`
                                  : `${val >= 0 ? '+' : ''}${val.toFixed(f.dec)}${f.unit}`}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setWorkbenchDosage3PCamera({ [f.key]: val + f.step })
                                }
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={val}
                            data-testid={`dev-calib-wb3p-cam-${f.key}`}
                            onChange={(e) =>
                              setWorkbenchDosage3PCamera({ [f.key]: parseFloat(e.target.value) })
                            }
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Tronco e Braços (3ª Pessoa): spine2, leftArm, leftForeArm, leftHand, rightArm, rightForeArm, rightHand (-180 a +180, passo 1) */}
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Tronco e Braços (3ª Pessoa)
                    </div>
                    {WORKBENCH_DOSAGE_3P_ARM_BONES.map(({ key: boneKey, label: boneLabel }) => {
                      const vec = wb3p.armsPose[boneKey];
                      return (
                        <div
                          key={`wb3p-bone-${boneKey}`}
                          className="rounded border border-slate-800 bg-slate-950/60 p-2 space-y-1"
                        >
                          <div className="text-[10px] font-bold text-slate-200">{boneLabel}</div>
                          {(['x', 'y', 'z'] as const).map((axis) => {
                            const degVal = vec[axis];
                            const axisColor =
                              axis === 'x'
                                ? 'text-rose-400'
                                : axis === 'y'
                                  ? 'text-emerald-400'
                                  : 'text-sky-400';
                            return (
                              <div key={`wb3p-bone-${boneKey}-${axis}`} className="space-y-0.5">
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className={`font-mono font-bold ${axisColor}`}>
                                    {axis.toUpperCase()}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWorkbenchDosage3PArmBoneAxis(boneKey, axis, degVal - 1)
                                      }
                                      className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                    >
                                      −
                                    </button>
                                    <span className="w-12 text-right font-mono text-slate-100 tabular-nums">
                                      {degVal >= 0 ? `+${degVal.toFixed(0)}°` : `${degVal.toFixed(0)}°`}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWorkbenchDosage3PArmBoneAxis(boneKey, axis, degVal + 1)
                                      }
                                      className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                                <input
                                  type="range"
                                  min={-180}
                                  max={180}
                                  step={1}
                                  value={degVal}
                                  data-testid={`dev-calib-wb3p-${boneKey}-${axis}`}
                                  onChange={(e) =>
                                    setWorkbenchDosage3PArmBoneAxis(
                                      boneKey,
                                      axis,
                                      parseFloat(e.target.value)
                                    )
                                  }
                                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                                />
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>

                  {/* Despejo em Ação (Congelar & IK das Mãos) */}
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Despejo em Ação (Congelar & IK das Mãos)
                      </span>
                      <button
                        type="button"
                        data-testid="dev-calib-wb3p-reset-ik-offsets-btn"
                        onClick={() => resetWorkbenchDosage3PIkOffsets()}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[9.5px] font-bold text-slate-200 cursor-pointer"
                      >
                        Zerar Offsets Despejo
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950/70 p-1 border border-slate-800">
                      <button
                        type="button"
                        data-testid="dev-calib-wb3p-pour-tab-resin"
                        onClick={() => setWb3pPourComponent('resin')}
                        className={`px-2 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                          wb3pPourComponent === 'resin'
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        1. Resina A
                      </button>
                      <button
                        type="button"
                        data-testid="dev-calib-wb3p-pour-tab-hardener"
                        onClick={() => setWb3pPourComponent('hardener')}
                        className={`px-2 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                          wb3pPourComponent === 'hardener'
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        2. Endurecedor B
                      </button>
                    </div>

                    {wb3pPourComponent === 'hardener' && (
                      <button
                        type="button"
                        data-testid="dev-calib-wb3p-copy-resin-to-hardener-btn"
                        onClick={() => copyWorkbenchResinPourToHardener()}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 text-[10.5px] font-bold transition-colors cursor-pointer"
                      >
                        Copiar da Resina A → Endurecedor B
                      </button>
                    )}

                    <button
                      type="button"
                      data-testid="dev-calib-wb3p-freeze-pour-btn"
                      onClick={() =>
                        setWorkbenchDosage3PFreezePourPreview(!wb3p.freezePourPreview)
                      }
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[10.5px] font-bold transition-colors cursor-pointer ${
                        wb3p.freezePourPreview
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-950/70 border-slate-700 text-slate-300 hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <Snowflake className="w-3.5 h-3.5 shrink-0" />
                        <span>Congelar Despejo (Preview)</span>
                      </span>
                      <span className="font-mono text-[10px]">
                        {wb3p.freezePourPreview ? 'ATIVO' : 'OFF'}
                      </span>
                    </button>

                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-mono font-bold text-amber-300">
                          Progresso do Despejo (0..1)
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setWorkbenchDosage3PFreezePourProgress(wb3p.freezePourProgress - 0.01)
                            }
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-12 text-right font-mono text-slate-100 tabular-nums">
                            {wb3p.freezePourProgress.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setWorkbenchDosage3PFreezePourProgress(wb3p.freezePourProgress + 0.01)
                            }
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={wb3p.freezePourProgress}
                        data-testid="dev-calib-wb3p-freeze-pour-progress"
                        onChange={(e) =>
                          setWorkbenchDosage3PFreezePourProgress(parseFloat(e.target.value))
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div className="rounded border border-slate-800 bg-slate-950/60 p-2 space-y-1">
                      <div className="text-[10px] font-bold text-slate-200">
                        Posição do Galão no Despejo (X / Y / Z)
                      </div>
                      {(['x', 'y', 'z'] as const).map((axis) => {
                        const isHardener = wb3pPourComponent === 'hardener';
                        const val = isHardener
                          ? wb3p.pourHardenerOffset[axis]
                          : wb3p.pourGallonOffset[axis];
                        const setOffsetAxis = isHardener
                          ? setWorkbenchDosage3PPourHardenerOffsetAxis
                          : setWorkbenchDosage3PPourGallonOffsetAxis;
                        const axisColor =
                          axis === 'x'
                            ? 'text-rose-400'
                            : axis === 'y'
                              ? 'text-emerald-400'
                              : 'text-sky-400';
                        return (
                          <div key={`wb3p-pour-gallon-${axis}`} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className={`font-mono font-bold ${axisColor}`}>
                                {axis.toUpperCase()}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setOffsetAxis(axis, val - 0.005)}
                                  className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                >
                                  −
                                </button>
                                <span className="w-16 text-right font-mono text-slate-100 tabular-nums">
                                  {val >= 0 ? `+${val.toFixed(3)}m` : `${val.toFixed(3)}m`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setOffsetAxis(axis, val + 0.005)}
                                  className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={-0.45}
                              max={0.45}
                              step={0.005}
                              value={val}
                              data-testid={`dev-calib-wb3p-pour-gallon-${axis}`}
                              onChange={(e) => setOffsetAxis(axis, parseFloat(e.target.value))}
                              className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                            />
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      data-testid="dev-calib-wb3p-copy-arms-to-pour-btn"
                      onClick={() =>
                        wb3pPourComponent === 'hardener'
                          ? copyWorkbenchDosage3PArmsPoseToHardenerPour()
                          : copyWorkbenchDosage3PArmsPoseToPour()
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-[10.5px] font-bold transition-colors cursor-pointer"
                    >
                      Copiar Pose Parada → Despejo
                    </button>

                    {/* Tronco e Braços no Despejo: spine2, leftArm, leftForeArm, leftHand, rightArm, rightForeArm, rightHand (-180 a +180, passo 1) */}
                    <div className="space-y-2 pt-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Tronco e Braços no Despejo
                      </div>
                      {WORKBENCH_DOSAGE_3P_ARM_BONES.map(({ key: boneKey, label: boneLabel }) => {
                        const vec = wb3p.pourIkOffsets[boneKey];
                        const setPourBoneAxis = setWorkbenchDosage3PPourIkOffsetBoneAxis;
                        return (
                          <div
                            key={`wb3p-pour-bone-${boneKey}`}
                            className="rounded border border-slate-800 bg-slate-950/60 p-2 space-y-1"
                          >
                            <div className="text-[10px] font-bold text-slate-200">{boneLabel}</div>
                            {(['x', 'y', 'z'] as const).map((axis) => {
                              const degVal = vec[axis];
                              const axisColor =
                                axis === 'x'
                                  ? 'text-rose-400'
                                  : axis === 'y'
                                    ? 'text-emerald-400'
                                    : 'text-sky-400';
                              return (
                                <div key={`wb3p-pour-bone-${boneKey}-${axis}`} className="space-y-0.5">
                                  <div className="flex items-center justify-between text-[10px]">
                                    <span className={`font-mono font-bold ${axisColor}`}>
                                      {axis.toUpperCase()}
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPourBoneAxis(boneKey, axis, degVal - 1)
                                        }
                                        className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                      >
                                        −
                                      </button>
                                      <span className="w-12 text-right font-mono text-slate-100 tabular-nums">
                                        {degVal >= 0 ? `+${degVal.toFixed(0)}°` : `${degVal.toFixed(0)}°`}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPourBoneAxis(boneKey, axis, degVal + 1)
                                        }
                                        className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                  <input
                                    type="range"
                                    min={-180}
                                    max={180}
                                    step={1}
                                    value={degVal}
                                    data-testid={`dev-calib-wb3p-pour-${boneKey}-${axis}`}
                                    onChange={(e) =>
                                      setPourBoneAxis(
                                        boneKey,
                                        axis,
                                        parseFloat(e.target.value)
                                      )
                                    }
                                    className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>

                    {/* Mãos / Dedos no Despejo (6 sliders ao vivo) */}
                    <div className="rounded border border-slate-800 bg-slate-950/60 p-2 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Mãos / Dedos no Despejo
                      </div>

                      {(
                        [
                          {
                            handLabel: 'Mão Esquerda',
                            fields: [
                              {
                                key: 'leftFingersCurlPct' as const,
                                label: 'Dedos',
                                min: 0,
                                max: 100,
                                unit: '%',
                                color: 'text-emerald-300',
                              },
                              {
                                key: 'leftThumbCurlPct' as const,
                                label: 'Polegar',
                                min: 0,
                                max: 100,
                                unit: '%',
                                color: 'text-sky-300',
                              },
                              {
                                key: 'leftThumbSpreadDeg' as const,
                                label: 'Abertura Polegar',
                                min: -45,
                                max: 45,
                                unit: '°',
                                color: 'text-amber-300',
                              },
                            ],
                          },
                          {
                            handLabel: 'Mão Direita',
                            fields: [
                              {
                                key: 'rightFingersCurlPct' as const,
                                label: 'Dedos',
                                min: 0,
                                max: 100,
                                unit: '%',
                                color: 'text-emerald-300',
                              },
                              {
                                key: 'rightThumbCurlPct' as const,
                                label: 'Polegar',
                                min: 0,
                                max: 100,
                                unit: '%',
                                color: 'text-sky-300',
                              },
                              {
                                key: 'rightThumbSpreadDeg' as const,
                                label: 'Abertura Polegar',
                                min: -45,
                                max: 45,
                                unit: '°',
                                color: 'text-amber-300',
                              },
                            ],
                          },
                        ] as const
                      ).map((group) => (
                        <div key={group.handLabel} className="space-y-1 pt-1 border-t border-slate-800/70 first:border-t-0 first:pt-0">
                          <div className="text-[10px] font-bold text-slate-200">{group.handLabel}</div>
                          {group.fields.map((field) => {
                            const isHardener = wb3pPourComponent === 'hardener';
                            const val = isHardener
                              ? wb3p.pourHardenerHandsPose[field.key]
                              : wb3p.pourHandsPose[field.key];
                            const setHandsPose = isHardener
                              ? setWorkbenchDosage3PPourHardenerHandsPose
                              : setWorkbenchDosage3PPourHandsPose;
                            const formatted =
                              field.unit === '°' && val > 0 ? `+${val.toFixed(0)}°` : `${val.toFixed(0)}${field.unit}`;
                            return (
                              <div key={field.key} className="space-y-0.5">
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className={`font-mono font-bold ${field.color}`}>{field.label}</span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setHandsPose({ [field.key]: val - 1 })}
                                      className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                    >
                                      −
                                    </button>
                                    <span className="w-12 text-right font-mono text-slate-100 tabular-nums">
                                      {formatted}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setHandsPose({ [field.key]: val + 1 })}
                                      className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                                <input
                                  type="range"
                                  min={field.min}
                                  max={field.max}
                                  step={1}
                                  value={val}
                                  data-testid={`dev-calib-wb3p-pour-hands-${field.key}`}
                                  onChange={(e) =>
                                    setHandsPose({
                                      [field.key]: parseFloat(e.target.value),
                                    })
                                  }
                                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                                />
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    {/* Saída do Jato no Bocal (pourSpoutOffset) */}
                    <div className="rounded border border-slate-800 bg-slate-950/60 p-2 space-y-1">
                      <div className="text-[10px] font-bold text-slate-200">
                        Saída do Jato no Bocal (pourSpoutOffset)
                      </div>
                      {(['x', 'y', 'z'] as const).map((axis) => {
                        const val = wb3p.pourSpoutOffset[axis];
                        const axisColor =
                          axis === 'x'
                            ? 'text-rose-400'
                            : axis === 'y'
                              ? 'text-emerald-400'
                              : 'text-sky-400';
                        return (
                          <div key={`wb3p-pour-spout-${axis}`} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className={`font-mono font-bold ${axisColor}`}>
                                {axis.toUpperCase()}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWorkbenchDosage3PPourSpoutOffsetAxis(axis, val - 0.002)
                                  }
                                  className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                >
                                  −
                                </button>
                                <span className="w-16 text-right font-mono text-slate-100 tabular-nums">
                                  {val >= 0 ? `+${val.toFixed(3)}m` : `${val.toFixed(3)}m`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWorkbenchDosage3PPourSpoutOffsetAxis(axis, val + 0.002)
                                  }
                                  className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={-0.12}
                              max={0.12}
                              step={0.002}
                              value={val}
                              data-testid={`dev-calib-wb3p-pour-spout-${axis}`}
                              onChange={(e) =>
                                setWorkbenchDosage3PPourSpoutOffsetAxis(
                                  axis,
                                  parseFloat(e.target.value)
                                )
                              }
                              className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Repouso Endurecedor B (hardenerRestOffset) */}
                    <div className="rounded border border-slate-800 bg-slate-950/60 p-2 space-y-1">
                      <div className="text-[10px] font-bold text-slate-200">
                        Repouso Endurecedor B (hardenerRestOffset)
                      </div>
                      {(['x', 'y', 'z'] as const).map((axis) => {
                        const val = wb3p.hardenerRestOffset[axis];
                        const axisColor =
                          axis === 'x'
                            ? 'text-rose-400'
                            : axis === 'y'
                              ? 'text-emerald-400'
                              : 'text-sky-400';
                        return (
                          <div key={`wb3p-hardener-rest-${axis}`} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className={`font-mono font-bold ${axisColor}`}>
                                {axis.toUpperCase()}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWorkbenchDosage3PHardenerRestOffsetAxis(axis, val - 0.005)
                                  }
                                  className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                >
                                  −
                                </button>
                                <span className="w-16 text-right font-mono text-slate-100 tabular-nums">
                                  {val >= 0 ? `+${val.toFixed(3)}m` : `${val.toFixed(3)}m`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWorkbenchDosage3PHardenerRestOffsetAxis(axis, val + 0.005)
                                  }
                                  className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={-0.25}
                              max={0.25}
                              step={0.005}
                              value={val}
                              data-testid={`dev-calib-wb3p-hardener-rest-${axis}`}
                              onChange={(e) =>
                                setWorkbenchDosage3PHardenerRestOffsetAxis(
                                  axis,
                                  parseFloat(e.target.value)
                                )
                              }
                              className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ações Bancada 3P: Copiar JSON (Bancada 3P) e Resetar Bancada 3P */}
                  <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="dev-calib-wb3p-copy-json-btn"
                      onClick={handleCopyWorkbench3PJson}
                      className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer ${
                        wb3PCopiedFeedback
                          ? 'bg-emerald-600/90 border-emerald-400 text-white'
                          : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950'
                      }`}
                    >
                      {wb3PCopiedFeedback ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">
                        {wb3PCopiedFeedback ? 'Copiado!' : 'Copiar JSON (Bancada 3P)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="dev-calib-wb3p-reset-btn"
                      onClick={() => resetWorkbenchDosage3P()}
                      className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[10.5px] font-bold border bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Resetar Bancada 3P</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Subseção expansível: Mistura 1ª Pessoa (Chão & Solvente) */}
        {(() => {
          const fm = getFloorMixing1P();
          const fmModified = isFloorMixing1PModified();

          const previewModes: ReadonlyArray<{ mode: FloorMixing1PPreviewMode; label: string }> = [
            { mode: 'off', label: 'Desligado' },
            { mode: 'mix_b1', label: 'Balde 1' },
            { mode: 'double_pot', label: 'Double Pot' },
            { mode: 'mix_b2', label: 'Balde 2' },
            { mode: 'solvent', label: 'Solvente' },
          ];

          return (
            <div
              data-testid="dev-calib-floor-mix-1p-section"
              className="rounded-lg border border-purple-500/35 bg-slate-900/80 overflow-hidden"
            >
              <button
                type="button"
                data-testid="dev-calib-floor-mix-1p-toggle"
                onClick={() => setFloorMix1POpen((v) => !v)}
                className="w-full flex items-center justify-between px-2.5 py-2 bg-slate-900 hover:bg-slate-800/80 text-[11px] font-bold text-purple-300 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <span>Mistura 1ª Pessoa (Chão & Solvente)</span>
                  {fmModified && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[8.5px] font-bold text-amber-300">
                      Editado
                    </span>
                  )}
                </span>
                {floorMix1POpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {floorMix1POpen && (
                <div className="p-2.5 space-y-2.5 border-t border-slate-800/80">
                  {/* Bloco 1: Preview Congelado (Ao Vivo) */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                      Preview Congelado (Ao Vivo)
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {previewModes.map((pm) => {
                        const active = fm.previewMode === pm.mode;
                        return (
                          <button
                            key={pm.mode}
                            type="button"
                            data-testid={`dev-calib-fm-preview-${pm.mode}`}
                            onClick={() =>
                              updateFloorMixing1P((cur) => {
                                cur.previewMode = pm.mode;
                              })
                            }
                            className={`px-1 py-1.5 rounded text-[9.5px] font-bold border transition-colors cursor-pointer text-center truncate ${
                              active
                                ? 'bg-purple-600 border-purple-400 text-white shadow-sm'
                                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                            }`}
                          >
                            {pm.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bloco 2: Pegada Misturador .glb */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Pegada Misturador .glb
                    </div>
                    {(
                      [
                        { key: 'offsetX', label: 'Offset X', min: -0.25, max: 0.25, step: 0.005, unit: 'm', dec: 3, color: 'text-rose-400' },
                        { key: 'offsetY', label: 'Offset Y', min: -0.25, max: 0.25, step: 0.005, unit: 'm', dec: 3, color: 'text-emerald-400' },
                        { key: 'forwardOffset', label: 'Forward Offset', min: -0.25, max: 0.15, step: 0.005, unit: 'm', dec: 3, color: 'text-sky-400' },
                        { key: 'halfWidth', label: 'Half Width', min: 0.04, max: 0.28, step: 0.005, unit: 'm', dec: 3, color: 'text-amber-300' },
                        { key: 'handPitchDeg', label: 'Mão Pitch (°)', min: -180, max: 180, step: 1, unit: '°', dec: 0, color: 'text-rose-300' },
                        { key: 'handYawDeg', label: 'Mão Yaw (°)', min: -180, max: 180, step: 1, unit: '°', dec: 0, color: 'text-emerald-300' },
                        { key: 'handRollDeg', label: 'Mão Roll (°)', min: -180, max: 180, step: 1, unit: '°', dec: 0, color: 'text-sky-300' },
                        { key: 'fingersCurlPct', label: 'Dedos (%)', min: 0, max: 100, step: 1, unit: '%', dec: 0, color: 'text-cyan-300' },
                        { key: 'thumbCurlPct', label: 'Polegar (%)', min: 0, max: 100, step: 1, unit: '%', dec: 0, color: 'text-yellow-300' },
                        { key: 'thumbSpreadDeg', label: 'Abertura Polegar (°)', min: -60, max: 60, step: 1, unit: '°', dec: 0, color: 'text-amber-400' },
                      ] as const
                    ).map((f) => {
                      const val = fm.mixerGrip[f.key];
                      return (
                        <div key={`fm-mixer-${f.key}`} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={`font-mono font-bold ${f.color}`}>{f.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = Math.min(f.max, Math.max(f.min, parseFloat((val - f.step).toFixed(f.dec))));
                                  updateFloorMixing1P((cur) => {
                                    cur.mixerGrip[f.key] = nextVal;
                                  });
                                }}
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-14 text-right font-mono text-slate-100 tabular-nums">
                                {val >= 0 ? `+${val.toFixed(f.dec)}` : val.toFixed(f.dec)}
                                {f.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = Math.min(f.max, Math.max(f.min, parseFloat((val + f.step).toFixed(f.dec))));
                                  updateFloorMixing1P((cur) => {
                                    cur.mixerGrip[f.key] = nextVal;
                                  });
                                }}
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={val}
                            data-testid={`dev-calib-fm-mixer-${f.key}`}
                            onChange={(e) => {
                              const nextVal = Math.min(f.max, Math.max(f.min, parseFloat(parseFloat(e.target.value).toFixed(f.dec))));
                              updateFloorMixing1P((cur) => {
                                cur.mixerGrip[f.key] = nextVal;
                              });
                            }}
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Bloco 3: Pegada Balde (Double Pot) & Braços 1P */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Pegada Balde (Double Pot) &amp; Braços 1P
                    </div>
                    {(
                      [
                        { target: 'bucketGrip', key: 'offsetY', label: 'Balde Grip Offset Y', min: -0.2, max: 0.2, step: 0.005, unit: 'm', dec: 3, color: 'text-emerald-400' },
                        { target: 'bucketGrip', key: 'forwardOffset', label: 'Balde Grip Fwd Offset', min: -0.25, max: 0.15, step: 0.005, unit: 'm', dec: 3, color: 'text-sky-400' },
                        { target: 'bucketGrip', key: 'halfWidth', label: 'Balde Grip Half Width', min: 0.08, max: 0.30, step: 0.005, unit: 'm', dec: 3, color: 'text-amber-300' },
                        { target: 'arms1P', key: 'shoulderBack', label: 'Braços Shoulder Back', min: -0.20, max: 0.40, step: 0.01, unit: 'm', dec: 2, color: 'text-rose-400' },
                        { target: 'arms1P', key: 'shoulderDown', label: 'Braços Shoulder Down', min: 0.05, max: 0.55, step: 0.01, unit: 'm', dec: 2, color: 'text-emerald-300' },
                        { target: 'arms1P', key: 'bodyYawDeg', label: 'Direção Corpo Yaw (°)', min: -180, max: 180, step: 1, unit: '°', dec: 0, color: 'text-purple-300' },
                      ] as const
                    ).map((f) => {
                      const val = f.target === 'bucketGrip' ? fm.bucketGrip[f.key] : fm.arms1P[f.key];
                      return (
                        <div key={`fm-${f.target}-${f.key}`} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={`font-mono font-bold ${f.color}`}>{f.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = Math.min(f.max, Math.max(f.min, parseFloat((val - f.step).toFixed(f.dec))));
                                  updateFloorMixing1P((cur) => {
                                    if (f.target === 'bucketGrip') {
                                      cur.bucketGrip[f.key] = nextVal;
                                    } else {
                                      cur.arms1P[f.key] = nextVal;
                                    }
                                  });
                                }}
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-14 text-right font-mono text-slate-100 tabular-nums">
                                {val >= 0 ? `+${val.toFixed(f.dec)}` : val.toFixed(f.dec)}
                                {f.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = Math.min(f.max, Math.max(f.min, parseFloat((val + f.step).toFixed(f.dec))));
                                  updateFloorMixing1P((cur) => {
                                    if (f.target === 'bucketGrip') {
                                      cur.bucketGrip[f.key] = nextVal;
                                    } else {
                                      cur.arms1P[f.key] = nextVal;
                                    }
                                  });
                                }}
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={val}
                            data-testid={`dev-calib-fm-${f.target}-${f.key}`}
                            onChange={(e) => {
                              const nextVal = Math.min(f.max, Math.max(f.min, parseFloat(parseFloat(e.target.value).toFixed(f.dec))));
                              updateFloorMixing1P((cur) => {
                                if (f.target === 'bucketGrip') {
                                  cur.bucketGrip[f.key] = nextVal;
                                } else {
                                  cur.arms1P[f.key] = nextVal;
                                }
                              });
                            }}
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Bloco 4: Câmera 1ª Pessoa */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Câmera 1ª Pessoa
                    </div>
                    {(
                      [
                        { key: 'mixOffsetX', label: 'Mix Offset X', min: -0.5, max: 0.5, step: 0.01, unit: 'm', dec: 2, color: 'text-rose-400' },
                        { key: 'mixEyeY', label: 'Mix Eye Y', min: 1.0, max: 2.0, step: 0.01, unit: 'm', dec: 2, color: 'text-emerald-400' },
                        { key: 'mixEyeZ', label: 'Mix Eye Z', min: -3.0, max: -1.6, step: 0.01, unit: 'm', dec: 2, color: 'text-sky-400' },
                        { key: 'mixTargetY', label: 'Mix Target Y', min: 0.0, max: 0.9, step: 0.01, unit: 'm', dec: 2, color: 'text-emerald-300' },
                        { key: 'mixFov', label: 'Mix FOV', min: 38, max: 70, step: 1, unit: '°', dec: 0, color: 'text-amber-300' },
                        { key: 'solventEyeX', label: 'Solvent Eye X', min: -2.9, max: -1.6, step: 0.01, unit: 'm', dec: 2, color: 'text-rose-300' },
                        { key: 'solventEyeY', label: 'Solvent Eye Y', min: 1.0, max: 2.0, step: 0.01, unit: 'm', dec: 2, color: 'text-emerald-300' },
                        { key: 'solventEyeZ', label: 'Solvent Eye Z', min: -2.9, max: -1.5, step: 0.01, unit: 'm', dec: 2, color: 'text-sky-300' },
                        { key: 'solventTargetY', label: 'Solvent Target Y', min: 0.0, max: 0.9, step: 0.01, unit: 'm', dec: 2, color: 'text-teal-300' },
                      ] as const
                    ).map((f) => {
                      const val = fm.camera[f.key];
                      return (
                        <div key={`fm-cam-${f.key}`} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={`font-mono font-bold ${f.color}`}>{f.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = Math.min(f.max, Math.max(f.min, parseFloat((val - f.step).toFixed(f.dec))));
                                  updateFloorMixing1P((cur) => {
                                    cur.camera[f.key] = nextVal;
                                  });
                                }}
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-14 text-right font-mono text-slate-100 tabular-nums">
                                {val >= 0 ? `+${val.toFixed(f.dec)}` : val.toFixed(f.dec)}
                                {f.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = Math.min(f.max, Math.max(f.min, parseFloat((val + f.step).toFixed(f.dec))));
                                  updateFloorMixing1P((cur) => {
                                    cur.camera[f.key] = nextVal;
                                  });
                                }}
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={val}
                            data-testid={`dev-calib-fm-cam-${f.key}`}
                            onChange={(e) => {
                              const nextVal = Math.min(f.max, Math.max(f.min, parseFloat(parseFloat(e.target.value).toFixed(f.dec))));
                              updateFloorMixing1P((cur) => {
                                cur.camera[f.key] = nextVal;
                              });
                            }}
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Bloco 5: Baldes no Chão & Despejo Double Potting */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Baldes no Chão &amp; Despejo Double Potting
                    </div>
                    {(
                      [
                        { key: 'yellowX', label: 'Balde Amarelo X', min: -2.2, max: -0.8, step: 0.01, unit: 'm', dec: 2, color: 'text-amber-400' },
                        { key: 'yellowZ', label: 'Balde Amarelo Z', min: -2.2, max: -1.0, step: 0.01, unit: 'm', dec: 2, color: 'text-amber-300' },
                        { key: 'blueX', label: 'Balde Azul X', min: -2.5, max: -1.1, step: 0.01, unit: 'm', dec: 2, color: 'text-sky-400' },
                        { key: 'blueZ', label: 'Balde Azul Z', min: -2.2, max: -1.0, step: 0.01, unit: 'm', dec: 2, color: 'text-sky-300' },
                        { key: 'solventX', label: 'Solvente X', min: -2.9, max: -1.6, step: 0.01, unit: 'm', dec: 2, color: 'text-teal-400' },
                        { key: 'solventZ', label: 'Solvente Z', min: -2.2, max: -0.8, step: 0.01, unit: 'm', dec: 2, color: 'text-teal-300' },
                        { key: 'pourPosX', label: 'Double Pot Pour Pos X', min: -2.2, max: -1.1, step: 0.01, unit: 'm', dec: 2, color: 'text-rose-400' },
                        { key: 'pourPosY', label: 'Double Pot Pour Pos Y', min: 0.15, max: 0.85, step: 0.01, unit: 'm', dec: 2, color: 'text-emerald-400' },
                        { key: 'pourTiltDeg', label: 'Double Pot Pour Tilt', min: -120, max: 120, step: 1, unit: '°', dec: 0, color: 'text-purple-300' },
                      ] as const
                    ).map((f) => {
                      const val = fm.buckets[f.key];
                      return (
                        <div key={`fm-buckets-${f.key}`} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={`font-mono font-bold ${f.color}`}>{f.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = Math.min(f.max, Math.max(f.min, parseFloat((val - f.step).toFixed(f.dec))));
                                  updateFloorMixing1P((cur) => {
                                    cur.buckets[f.key] = nextVal;
                                  });
                                }}
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-14 text-right font-mono text-slate-100 tabular-nums">
                                {val >= 0 ? `+${val.toFixed(f.dec)}` : val.toFixed(f.dec)}
                                {f.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = Math.min(f.max, Math.max(f.min, parseFloat((val + f.step).toFixed(f.dec))));
                                  updateFloorMixing1P((cur) => {
                                    cur.buckets[f.key] = nextVal;
                                  });
                                }}
                                className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={val}
                            data-testid={`dev-calib-fm-buckets-${f.key}`}
                            onChange={(e) => {
                              const nextVal = Math.min(f.max, Math.max(f.min, parseFloat(parseFloat(e.target.value).toFixed(f.dec))));
                              updateFloorMixing1P((cur) => {
                                cur.buckets[f.key] = nextVal;
                              });
                            }}
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Ações Mistura 1P: Copiar JSON (Mistura 1P) e Resetar Mistura 1P */}
                  <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="dev-calib-floor-mix-copy-json-btn"
                      onClick={async (e) => {
                        const btn = e.currentTarget;
                        const json = JSON.stringify(getFloorMixing1P(), null, 2);
                        let copied = false;
                        try {
                          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                            await navigator.clipboard.writeText(json);
                            copied = true;
                          }
                        } catch {
                          copied = false;
                        }
                        if (!copied) {
                          copied = await copyStringToClipboard(json);
                        }
                        if (copied && btn) {
                          const label = btn.querySelector('[data-copy-label]');
                          btn.classList.add('bg-emerald-600/90', 'border-emerald-400', 'text-white');
                          btn.classList.remove('bg-amber-500/90', 'border-amber-300/60', 'text-slate-950');
                          if (label) label.textContent = 'Copiado!';
                          window.setTimeout(() => {
                            btn.classList.remove('bg-emerald-600/90', 'border-emerald-400', 'text-white');
                            btn.classList.add('bg-amber-500/90', 'border-amber-300/60', 'text-slate-950');
                            if (label) label.textContent = 'Copiar JSON (Mistura 1P)';
                          }, 1800);
                        }
                      }}
                      className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950"
                    >
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span data-copy-label className="truncate">
                        Copiar JSON (Mistura 1P)
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="dev-calib-floor-mix-reset-btn"
                      onClick={() => resetFloorMixing1P()}
                      className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[10.5px] font-bold border bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Resetar Mistura 1P</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* 2 Blocos Compactos: Régua de Nível (Trabalho 3P) e Lixadeira Orbital (Mão 3P) */}
        {TOOL_3P_WORK_OFFSET_BLOCKS.map((block) => {
          const offset = allState[block.key];
          const isModified = isTool3PWorkOffsetModified(block.key);
          return (
            <div
              key={block.key}
              data-testid={block.testId}
              className="rounded-lg border border-amber-500/35 bg-slate-900/85 p-2 space-y-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="min-w-0 flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-amber-300 truncate">
                    {block.title}
                  </span>
                  {isModified && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[8.5px] font-bold text-amber-200 shrink-0">
                      Editado
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  title={`Zerar ${block.title}`}
                  data-testid={`${block.testId}-reset-btn`}
                  onClick={() => resetTool3PWorkOffset(block.key)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-300">
                    Pos X / Y / Z (m)
                  </div>
                  {TOOL_3P_WORK_POS_AXES.map(({ axis, label, color }) => {
                    const val = offset[axis];
                    return (
                      <div key={`${block.key}-${axis}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-mono font-bold ${color}`}>{label}</span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setTool3PWorkOffsetAxis(block.key, axis, val - 0.005)
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-12 text-right font-mono text-slate-100 tabular-nums">
                              {val >= 0 ? `+${val.toFixed(3)}` : val.toFixed(3)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setTool3PWorkOffsetAxis(block.key, axis, val + 0.005)
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-0.8}
                          max={0.8}
                          step={0.005}
                          value={val}
                          data-testid={`${block.testId}-${axis}`}
                          onChange={(e) =>
                            setTool3PWorkOffsetAxis(block.key, axis, parseFloat(e.target.value))
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-sky-300">
                    Rot X / Y / Z (rad)
                  </div>
                  {TOOL_3P_WORK_ROT_AXES.map(({ axis, label, color }) => {
                    const rad = offset[axis];
                    return (
                      <div key={`${block.key}-${axis}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-mono font-bold ${color}`}>{label}</span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setTool3PWorkOffsetAxis(block.key, axis, rad - 0.02)
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-12 text-right font-mono text-slate-100 tabular-nums">
                              {rad >= 0 ? `+${rad.toFixed(2)}` : rad.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setTool3PWorkOffsetAxis(block.key, axis, rad + 0.02)
                              }
                              className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px] leading-none flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-3.14}
                          max={3.14}
                          step={0.02}
                          value={rad}
                          data-testid={`${block.testId}-${axis}`}
                          onChange={(e) =>
                            setTool3PWorkOffsetAxis(block.key, axis, parseFloat(e.target.value))
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
        </div>

        {/* ================================================================= */}
        {/* ABA 1: GERENCIADOR E POSICIONADOR DE MODELOS .GLB (GLTFLoader)     */}
        {/* ================================================================= */}
        <div
          data-testid="dev-glb-models-section"
          className={activeTab === 'glb_models' ? 'space-y-3' : 'hidden'}
        >
          {/* Seção 1: Importar .glb e escolher Modo A / Modo B */}
          <div className="p-2.5 rounded-lg bg-slate-900/90 border border-emerald-500/30 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Importar Modelo .GLB / .GLTF
                </span>
              </div>
              {glbSnapshot.hydrating && (
                <span className="text-[9px] font-mono text-amber-300">Restaurando...</span>
              )}
            </div>

            {/* Seletor de Modo A vs Modo B */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="dev-glb-mode-replace"
                onClick={() => setGlbImportMode('replace')}
                className={`px-2 py-1.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                  glbImportMode === 'replace'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Modo A: Substituir Item
              </button>
              <button
                type="button"
                data-testid="dev-glb-mode-add"
                onClick={() => setGlbImportMode('add')}
                className={`px-2 py-1.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                  glbImportMode === 'add'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Modo B: Novo Objeto
              </button>
            </div>

            {glbImportMode === 'replace' ? (
              <div className="space-y-1">
                <label
                  htmlFor="dev-glb-replace-target"
                  className="text-[10px] font-semibold text-slate-300"
                >
                  Item Existente na Cena a Substituir
                </label>
                <select
                  id="dev-glb-replace-target"
                  data-testid="dev-glb-replace-target-select"
                  value={glbReplaceTargetId}
                  onChange={(e) => setGlbReplaceTargetId(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-medium text-slate-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
                >
                  {['Logística & Cenário', 'Recipientes & Galões', 'Ferramentas', 'EPI & Personagem'].map((grp) => (
                    <optgroup key={grp} label={grp}>
                      {REPLACEABLE_SCENE_TARGETS.filter((t) => t.groupLabel === grp).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label} ({t.id})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <p className="text-[9.5px] text-slate-400 leading-snug">
                  Oculta o mesh procedural original e anexa o .glb no mesmo nó pai, preservando
                  colisões, interações e calibração de pegada.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="space-y-1">
                  <label
                    htmlFor="dev-glb-new-name"
                    className="text-[10px] font-semibold text-slate-300"
                  >
                    Nome / ID do Novo Objeto
                  </label>
                  <input
                    id="dev-glb-new-name"
                    data-testid="dev-glb-new-name-input"
                    type="text"
                    value={glbNewCustomName}
                    onKeyDown={(e) => e.stopPropagation()}
                    onKeyUp={(e) => e.stopPropagation()}
                    onChange={(e) => setGlbNewCustomName(e.target.value)}
                    placeholder="Ex: mesa_canto ou espatula_pro"
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100 focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="dev-glb-cat-decorative"
                    onClick={() => setGlbNewCategory('decorative')}
                    className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                      glbNewCategory === 'decorative'
                        ? 'bg-slate-700 border-slate-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Decorativo
                  </button>
                  <button
                    type="button"
                    data-testid="dev-glb-cat-interactive"
                    onClick={() => setGlbNewCategory('interactive')}
                    className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                      glbNewCategory === 'interactive'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Interativo (F9 Univ.)
                  </button>
                </div>
                {glbNewCategory === 'interactive' && (
                  <p className="text-[9.5px] text-amber-300/80 leading-snug">
                    Registra automaticamente no Calibrador Universal para ajustar pegada, 1ª pessoa e
                    ação R2.
                  </p>
                )}
              </div>
            )}

            <input
              ref={glbFileInputRef}
              data-testid="dev-glb-file-input"
              type="file"
              accept=".glb,.gltf"
              onChange={handleGlbFileSelected}
              className="hidden"
            />
            <button
              type="button"
              data-testid="dev-glb-upload-btn"
              disabled={glbUploadBusy}
              onClick={() => glbFileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {glbUploadBusy ? 'Carregando .GLB...' : 'Importar .glb / .gltf do Computador'}
              </span>
            </button>

            {(glbStatusMsg || glbSnapshot.lastError) && (
              <div
                className={`px-2 py-1 rounded text-[10px] font-medium border ${
                  (glbStatusMsg?.startsWith('Erro') || glbSnapshot.lastError)
                    ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                    : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                }`}
              >
                {glbStatusMsg || glbSnapshot.lastError}
              </div>
            )}
          </div>

          {/* Seção 2: Posicionamento Manual ao Vivo na Sala */}
          {selectedGlbEntry && (
            <div
              data-testid="dev-glb-live-positioner"
              className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-700 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 truncate">
                    Posicionar: {selectedGlbEntry.name}
                  </div>
                  <div className="text-[9.5px] text-slate-400 truncate">
                    {selectedGlbEntry.fileName} ·{' '}
                    {selectedGlbEntry.mode === 'replace'
                      ? `Substitui: ${selectedGlbEntry.targetSceneId}`
                      : `Novo (${selectedGlbEntry.category === 'interactive' ? 'Interativo' : 'Decorativo'})`}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="dev-glb-snap-floor-btn"
                  onClick={() => {
                    const snappedY = snapGlbModelToFloor(selectedGlbEntry.id);
                    if (snappedY !== null) {
                      showGlbStatus(`Apoiado no chão (Y = ${snappedY.toFixed(3)}m)`);
                    }
                  }}
                  className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 transition-colors cursor-pointer"
                >
                  <ArrowDownToLine className="w-3 h-3" />
                  <span>Apoiar no Chão</span>
                </button>
              </div>

              {/* Permite editar Nome/Modo/Categoria do item selecionado */}
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/80">
                <select
                  aria-label="Modo do modelo selecionado"
                  value={selectedGlbEntry.mode}
                  onChange={(e) =>
                    updateGlbEntryMeta(selectedGlbEntry.id, {
                      mode: e.target.value as GlbUsageMode,
                    })
                  }
                  className="px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-[10px] text-slate-200"
                >
                  <option value="replace">Modo A: Substituir</option>
                  <option value="add">Modo B: Novo Objeto</option>
                </select>
                {selectedGlbEntry.mode === 'replace' ? (
                  <select
                    aria-label="Alvo substituído"
                    value={selectedGlbEntry.targetSceneId ?? REPLACEABLE_SCENE_TARGETS[0].id}
                    onChange={(e) =>
                      updateGlbEntryMeta(selectedGlbEntry.id, {
                        targetSceneId: e.target.value,
                      })
                    }
                    className="px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-[10px] text-slate-200"
                  >
                    {REPLACEABLE_SCENE_TARGETS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    aria-label="Categoria do novo objeto"
                    value={selectedGlbEntry.category}
                    onChange={(e) =>
                      updateGlbEntryMeta(selectedGlbEntry.id, {
                        category: e.target.value as GlbAddCategory,
                      })
                    }
                    className="px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-[10px] text-slate-200"
                  >
                    <option value="decorative">Decorativo</option>
                    <option value="interactive">Interativo (F9 Univ.)</option>
                  </select>
                )}
              </div>

              {/* Posição X, Y, Z */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-slate-300">Posição (metros)</div>
                {(
                  [
                    { key: 'posX', label: 'Pos X', min: -6, max: 6, color: 'text-rose-400' },
                    { key: 'posY', label: 'Pos Y', min: -2, max: 4, color: 'text-emerald-400' },
                    { key: 'posZ', label: 'Pos Z', min: -6, max: 6, color: 'text-sky-400' },
                  ] as const
                ).map(({ key, label, min, max, color }) => {
                  const val = selectedGlbEntry.transform[key];
                  return (
                    <div key={key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`font-semibold ${color}`}>{label}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateGlbEntryTransform(selectedGlbEntry.id, {
                                [key]: val - 0.02,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-14 text-right font-mono text-slate-100">
                            {val.toFixed(2)}m
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateGlbEntryTransform(selectedGlbEntry.id, {
                                [key]: val + 0.02,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={0.01}
                        value={val}
                        onChange={(e) =>
                          updateGlbEntryTransform(selectedGlbEntry.id, {
                            [key]: parseFloat(e.target.value),
                          })
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Rotação X, Y, Z */}
              <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                <div className="text-[10px] font-bold text-slate-300">Rotação (graus)</div>
                {(
                  [
                    { key: 'rotX', label: 'Rot X', color: 'text-rose-400' },
                    { key: 'rotY', label: 'Rot Y', color: 'text-emerald-400' },
                    { key: 'rotZ', label: 'Rot Z', color: 'text-sky-400' },
                  ] as const
                ).map(({ key, label, color }) => {
                  const val = selectedGlbEntry.transform[key];
                  return (
                    <div key={key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`font-semibold ${color}`}>{label}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateGlbEntryTransform(selectedGlbEntry.id, {
                                [key]: val - 5,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-14 text-right font-mono text-slate-100">
                            {val.toFixed(0)}°
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateGlbEntryTransform(selectedGlbEntry.id, {
                                [key]: val + 5,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={val}
                        onChange={(e) =>
                          updateGlbEntryTransform(selectedGlbEntry.id, {
                            [key]: parseFloat(e.target.value),
                          })
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Escala Uniforme */}
              <div className="space-y-1 pt-1 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-slate-300">Escala Uniforme</span>
                  <div className="flex items-center gap-1">
                    {[0.01, 0.1, 1].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          updateGlbEntryTransform(selectedGlbEntry.id, { scale: preset })
                        }
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9px] font-mono text-slate-200 cursor-pointer"
                      >
                        {preset}x
                      </button>
                    ))}
                    <span className="w-12 text-right font-mono text-emerald-300">
                      {selectedGlbEntry.transform.scale.toFixed(2)}x
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={4.0}
                  step={0.01}
                  value={Math.min(4.0, Math.max(0.01, selectedGlbEntry.transform.scale))}
                  onChange={(e) =>
                    updateGlbEntryTransform(selectedGlbEntry.id, {
                      scale: parseFloat(e.target.value),
                    })
                  }
                  className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Seção 3: Lista de Modelos .glb Ativos + Exportar JSON */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Modelos .glb Ativos ({glbEntries.length})
              </span>
              {glbEntries.length > 0 && (
                <button
                  type="button"
                  data-testid="dev-glb-copy-json-btn"
                  onClick={handleCopyGlbPositionsJson}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                    glbJsonCopiedFeedback
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950'
                  }`}
                >
                  {glbJsonCopiedFeedback ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>
                    {glbJsonCopiedFeedback ? 'JSON Copiado!' : 'Copiar JSON de Posições'}
                  </span>
                </button>
              )}
            </div>

            {glbEntries.length === 0 ? (
              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-center text-[10.5px] text-slate-400">
                Nenhum modelo .glb carregado ainda. Importe um arquivo acima para substituir itens
                ou adicionar novos objetos ao apartamento.
              </div>
            ) : (
              <div className="space-y-1.5">
                {glbEntries.map((entry) => {
                  const isSel = selectedGlbEntry?.id === entry.id;
                  return (
                    <div
                      key={entry.id}
                      data-testid={`dev-glb-entry-${entry.id}`}
                      className={`p-2 rounded-lg border transition-colors ${
                        isSel
                          ? 'bg-emerald-950/35 border-emerald-500/60'
                          : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-100 truncate">
                            {entry.name}
                          </div>
                          <div className="text-[9.5px] text-slate-400 truncate">
                            {entry.fileName} ({Math.max(1, Math.round(entry.fileSize / 1024))} KB) ·{' '}
                            {entry.mode === 'replace'
                              ? `Substitui ${entry.targetSceneId}`
                              : entry.category === 'interactive'
                                ? 'Novo · Interativo'
                                : 'Novo · Decorativo'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            data-testid={`dev-glb-edit-${entry.id}`}
                            onClick={() => setSelectedGlbEntryId(entry.id)}
                            className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                              isSel
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                            }`}
                          >
                            <Pencil className="w-2.5 h-2.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            data-testid={`dev-glb-remove-${entry.id}`}
                            onClick={() => {
                              void removeGlbEntry(entry.id).then(() => {
                                showGlbStatus(
                                  entry.mode === 'replace'
                                    ? `Removido "${entry.name}" e original restaurado`
                                    : `Removido "${entry.name}"`
                                );
                              });
                            }}
                            title={
                              entry.mode === 'replace'
                                ? 'Remover .glb e restaurar mesh original'
                                : 'Remover .glb da cena'
                            }
                            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold bg-rose-950/70 hover:bg-rose-900/90 border border-rose-500/40 text-rose-200 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                            <span>{entry.mode === 'replace' ? 'Restaurar' : 'Remover'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="text-[9.5px] text-slate-500 text-center">
              Binários salvos em IndexedDB e coordenadas em localStorage (recarrega ao atualizar)
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* ABA 4: FRASCOS (PRIMER / DESENGRAXANTE) E SLOTS DAS GAVETAS       */}
        {/* ================================================================= */}
        <div
          data-testid="dev-station-props-section"
          className={activeTab === 'station_props' ? 'space-y-3' : 'hidden'}
        >
          {(() => {
            const propsState = getStationPropsCalibState();
            const propCards: Array<{ id: StationPropCalibId; title: string; accent: string }> = [
              { id: 'primer_gallon', title: 'Galão de Primer (primer_gallon)', accent: 'text-sky-300' },
              {
                id: 'degreaser_bottle',
                title: 'Desengraxante (degreaser_bottle)',
                accent: 'text-teal-300',
              },
            ];
            const drawerState = propsState.drawer_slots;
            const drawersMod = isDrawerSlotsCalibModified();

            return (
              <>
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                    Frascos &amp; Gavetas (Tempo Real)
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="dev-station-props-copy-json"
                      onClick={handleCopyStationPropsJson}
                      className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                        propsJsonCopiedFeedback
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950'
                      }`}
                    >
                      {propsJsonCopiedFeedback ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{propsJsonCopiedFeedback ? 'Copiado!' : 'Copiar JSON'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="dev-station-props-reset-all"
                      onClick={() => resetAllStationPropsCalib()}
                      className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Resetar Tudo</span>
                    </button>
                  </div>
                </div>

                {propCards.map((card) => {
                  const calib = propsState[card.id];
                  const modified = isStationContainerPropCalibModified(card.id);
                  return (
                    <div
                      key={card.id}
                      data-testid={`dev-prop-calib-${card.id}`}
                      className="rounded-lg border border-slate-800 bg-slate-900/75 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`text-[11px] font-bold truncate ${card.accent}`}>
                            {card.title}
                          </span>
                          {modified && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[8.5px] font-bold text-amber-300">
                              Ajustado
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          data-testid={`dev-prop-reset-${card.id}`}
                          onClick={() => resetStationContainerPropCalib(card.id)}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[9.5px] font-semibold text-slate-200 cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Resetar</span>
                        </button>
                      </div>

                      {/* Offsets Pos X / Y / Z */}
                      <div className="space-y-1.5">
                        {POS_AXES.map(({ axis, label, color }) => {
                          const val = calib.pos[axis];
                          return (
                            <div key={axis} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className={`font-bold ${color}`}>{label}</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setStationContainerPropCalibAxis(card.id, axis, val - 0.002)
                                    }
                                    className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                                  >
                                    −
                                  </button>
                                  <span className="w-14 text-center font-mono text-slate-100">
                                    {val >= 0 ? '+' : ''}
                                    {val.toFixed(3)} m
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setStationContainerPropCalibAxis(card.id, axis, val + 0.002)
                                    }
                                    className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                              <input
                                type="range"
                                min={-0.25}
                                max={0.25}
                                step={0.002}
                                value={val}
                                onChange={(e) =>
                                  setStationContainerPropCalibAxis(
                                    card.id,
                                    axis,
                                    parseFloat(e.target.value)
                                  )
                                }
                                className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                              />
                            </div>
                          );
                        })}
                      </div>

                      {/* Rotação Y */}
                      <div className="space-y-0.5 pt-1 border-t border-slate-800/80">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-emerald-400">Rot Y (°)</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setStationContainerPropCalibRotY(card.id, calib.rotYDeg - 5)
                              }
                              className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-14 text-center font-mono text-slate-100">
                              {calib.rotYDeg >= 0 ? '+' : ''}
                              {calib.rotYDeg.toFixed(1)}°
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setStationContainerPropCalibRotY(card.id, calib.rotYDeg + 5)
                              }
                              className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={calib.rotYDeg}
                          onChange={(e) =>
                            setStationContainerPropCalibRotY(card.id, parseFloat(e.target.value))
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                        />
                      </div>

                      {/* Escala */}
                      <div className="space-y-0.5 pt-1 border-t border-slate-800/80">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-amber-300">Escala</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setStationContainerPropCalibScale(card.id, calib.scale - 0.02)
                              }
                              className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-14 text-center font-mono text-slate-100">
                              {calib.scale.toFixed(2)}x
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setStationContainerPropCalibScale(card.id, calib.scale + 0.02)
                              }
                              className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={0.4}
                          max={2.0}
                          step={0.01}
                          value={calib.scale}
                          onChange={(e) =>
                            setStationContainerPropCalibScale(card.id, parseFloat(e.target.value))
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Card Gavetas: Slots & Itens (inclui Joelheira & Sapato Prego na Gaveta 6) */}
                <div
                  data-testid="dev-prop-calib-drawer_slots"
                  className="rounded-lg border border-amber-500/35 bg-slate-900/85 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-bold text-amber-300 truncate">
                        Slots &amp; Itens das Gavetas (1 a 6)
                      </span>
                      {drawersMod && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[8.5px] font-bold text-amber-300">
                          Ajustado
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      data-testid="dev-prop-reset-drawer_slots"
                      onClick={() => resetDrawerSlotsCalib()}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[9.5px] font-semibold text-slate-200 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Resetar</span>
                    </button>
                  </div>

                  {/* Atalho rápido para abrir/inspecionar cada gaveta ao vivo */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                      <span>Abrir Gaveta p/ Inspeção:</span>
                      {activePreviewDrawer !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setActivePreviewDrawer(null);
                            triggerStationPropsCalibPreviewDrawer(-1);
                          }}
                          className="text-rose-300 hover:text-rose-200 font-semibold cursor-pointer"
                        >
                          Fechar Gavetas
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {[0, 1, 2, 3, 4, 5].map((idx) => {
                        const isPrev = activePreviewDrawer === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            data-testid={`dev-preview-drawer-${idx + 1}`}
                            onClick={() => {
                              const next = isPrev ? null : idx;
                              setActivePreviewDrawer(next);
                              triggerStationPropsCalibPreviewDrawer(next === null ? -1 : next);
                            }}
                            className={`py-1 rounded text-[9.5px] font-bold border transition-colors cursor-pointer ${
                              isPrev
                                ? 'bg-amber-500 text-slate-950 border-amber-300'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                            }`}
                          >
                            G{idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Offset X / Y / Z dos Slots */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                    {POS_AXES.map(({ axis, label, color }) => {
                      const val = drawerState.offset[axis];
                      return (
                        <div key={axis} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={`font-bold ${color}`}>Offset {label.replace('Pos ', '')}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setDrawerSlotsCalibOffsetAxis(axis, val - 0.002)}
                                className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-14 text-center font-mono text-slate-100">
                                {val >= 0 ? '+' : ''}
                                {val.toFixed(3)} m
                              </span>
                              <button
                                type="button"
                                onClick={() => setDrawerSlotsCalibOffsetAxis(axis, val + 0.002)}
                                className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={-0.15}
                            max={0.15}
                            step={0.002}
                            value={val}
                            onChange={(e) =>
                              setDrawerSlotsCalibOffsetAxis(axis, parseFloat(e.target.value))
                            }
                            className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Espaçamento entre itens nos slots */}
                  <div className="space-y-0.5 pt-1 border-t border-slate-800/80">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-cyan-300">Espaçamento Slots</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDrawerSlotsCalibSpacing(drawerState.spacing - 0.02)}
                          className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-14 text-center font-mono text-slate-100">
                          {drawerState.spacing.toFixed(2)}x
                        </span>
                        <button
                          type="button"
                          onClick={() => setDrawerSlotsCalibSpacing(drawerState.spacing + 0.02)}
                          className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={1.6}
                      step={0.01}
                      value={drawerState.spacing}
                      onChange={(e) => setDrawerSlotsCalibSpacing(parseFloat(e.target.value))}
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  {/* Escala dos itens nas gavetas */}
                  <div className="space-y-0.5 pt-1 border-t border-slate-800/80">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-emerald-300">Escala Itens</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDrawerSlotsCalibScale(drawerState.scale - 0.02)}
                          className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-14 text-center font-mono text-slate-100">
                          {drawerState.scale.toFixed(2)}x
                        </span>
                        <button
                          type="button"
                          onClick={() => setDrawerSlotsCalibScale(drawerState.scale + 0.02)}
                          className="px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={1.8}
                      step={0.01}
                      value={drawerState.scale}
                      onChange={(e) => setDrawerSlotsCalibScale(parseFloat(e.target.value))}
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                    />
                  </div>
                </div>
              </>
            );
          })()}
        </div>

        {/* ================================================================= */}
        {/* ABA 5: EPIs (ÓCULOS DE PROTEÇÃO / SAPATO DE PREGO)                */}
        {/* ================================================================= */}
        <div
          data-testid="dev-epi-calibrator-section"
          className={activeTab === 'epi_calibrator' ? 'space-y-3' : 'hidden'}
        >
          {(() => {
            const epiState = getDevEpiCalibrationState();
            const forcePreview = getDevEpiPreviewForceVisible();
            const oculosEntry = epiState.oculos_protecao;
            const sapatoEntry = epiState.sapato_prego;
            const oculosModified = isDevEpiItemModified('oculos_protecao');
            const sapatoModified = isDevEpiItemModified('sapato_prego');

            return (
              <>
                <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wide">
                        EPIs (Óculos / Sapato)
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Ajuste ao vivo no osso Head e nos pés Left/Right (com espelhamento automático)
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleCopyEpiJson}
                        className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                          epiJsonCopiedFeedback
                            ? 'bg-emerald-600/90 border-emerald-400 text-white'
                            : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300/60 text-slate-950'
                        }`}
                      >
                        {epiJsonCopiedFeedback ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{epiJsonCopiedFeedback ? 'Copiado!' : 'Copiar JSON'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => resetAllDevEpiCalibration()}
                        className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold border border-rose-500/40 bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 cursor-pointer"
                        title="Resetar Óculos e Sapato de Prego"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Resetar Tudo</span>
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center justify-between gap-2 pt-1.5 border-t border-amber-500/20 text-[10px] text-slate-200 cursor-pointer">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Eye className="w-3.5 h-3.5 text-amber-400" />
                      Pré-visualizar Óculos &amp; Sapato no Paulão (mesmo desequipados)
                    </span>
                    <input
                      type="checkbox"
                      checked={forcePreview}
                      onChange={(e) => setDevEpiPreviewForceVisible(e.target.checked)}
                      className="rounded accent-amber-400 cursor-pointer"
                    />
                  </label>
                </div>

                {/* CARD 1: ÓCULOS DE PROTEÇÃO (Head) */}
                <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-emerald-300">
                        1. Óculos de Proteção (oculos_protecao)
                      </span>
                      <p className="text-[9px] text-slate-400">
                        Offset somado à base calibrada no osso Head
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!oculosModified}
                      onClick={() => resetDevEpiCalibration('oculos_protecao')}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        oculosModified
                          ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer'
                          : 'border-slate-800/60 bg-slate-900/40 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Reset</span>
                    </button>
                  </div>

                  {/* Posição X, Y, Z */}
                  {POS_AXES.map(({ axis, label, color }) => {
                    const val = oculosEntry.pos[axis];
                    return (
                      <div key={`oculos-pos-${axis}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-semibold ${color}`}>{label} (m)</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setDevEpiTransformAxis('oculos_protecao', 'pos', axis, val - 0.005)
                              }
                              className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-16 text-center font-mono text-slate-100">
                              {val >= 0 ? `+${val.toFixed(3)}` : val.toFixed(3)}m
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDevEpiTransformAxis('oculos_protecao', 'pos', axis, val + 0.005)
                              }
                              className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-0.35}
                          max={0.35}
                          step={0.002}
                          value={val}
                          onChange={(e) =>
                            setDevEpiTransformAxis(
                              'oculos_protecao',
                              'pos',
                              axis,
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-emerald-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}

                  {/* Rotação X, Y, Z */}
                  {ROT_AXES.map(({ axis, label, color }) => {
                    const val = oculosEntry.rotDeg[axis];
                    return (
                      <div key={`oculos-rot-${axis}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-semibold ${color}`}>{label} (°)</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setDevEpiTransformAxis('oculos_protecao', 'rotDeg', axis, val - 1)
                              }
                              className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-16 text-center font-mono text-slate-100">
                              {val >= 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}°
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDevEpiTransformAxis('oculos_protecao', 'rotDeg', axis, val + 1)
                              }
                              className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={val}
                          onChange={(e) =>
                            setDevEpiTransformAxis(
                              'oculos_protecao',
                              'rotDeg',
                              axis,
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}

                  {/* Escala */}
                  <div className="space-y-0.5 pt-1 border-t border-slate-800/70">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-amber-300">Multiplicador de Escala</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setDevEpiScale('oculos_protecao', oculosEntry.scale - 0.02)
                          }
                          className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-16 text-center font-mono text-slate-100">
                          {oculosEntry.scale.toFixed(2)}x
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDevEpiScale('oculos_protecao', oculosEntry.scale + 0.02)
                          }
                          className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={2.5}
                      step={0.01}
                      value={oculosEntry.scale}
                      onChange={(e) =>
                        setDevEpiScale('oculos_protecao', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* CARD 2: SAPATO DE PREGO (Left/Right Foot com espelhamento) */}
                <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-sky-300">
                        2. Sapato de Prego (sapato_prego)
                      </span>
                      <p className="text-[9px] text-slate-400">
                        Simétrico nos dois pés (espelha Pos X, Rot Y e Rot Z entre Left/Right)
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!sapatoModified}
                      onClick={() => resetDevEpiCalibration('sapato_prego')}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        sapatoModified
                          ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer'
                          : 'border-slate-800/60 bg-slate-900/40 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Reset</span>
                    </button>
                  </div>

                  {/* Posição X, Y, Z */}
                  {POS_AXES.map(({ axis, label, color }) => {
                    const val = sapatoEntry.pos[axis];
                    return (
                      <div key={`sapato-pos-${axis}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-semibold ${color}`}>
                            {label} (m){axis === 'x' ? ' [Espelhado]' : ''}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setDevEpiTransformAxis('sapato_prego', 'pos', axis, val - 0.005)
                              }
                              className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-16 text-center font-mono text-slate-100">
                              {val >= 0 ? `+${val.toFixed(3)}` : val.toFixed(3)}m
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDevEpiTransformAxis('sapato_prego', 'pos', axis, val + 0.005)
                              }
                              className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-0.35}
                          max={0.35}
                          step={0.002}
                          value={val}
                          onChange={(e) =>
                            setDevEpiTransformAxis(
                              'sapato_prego',
                              'pos',
                              axis,
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}

                  {/* Rotação X, Y, Z */}
                  {ROT_AXES.map(({ axis, label, color }) => {
                    const val = sapatoEntry.rotDeg[axis];
                    return (
                      <div key={`sapato-rot-${axis}`} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-semibold ${color}`}>
                            {label} (°){axis !== 'x' ? ' [Espelhado]' : ''}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setDevEpiTransformAxis('sapato_prego', 'rotDeg', axis, val - 1)
                              }
                              className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-16 text-center font-mono text-slate-100">
                              {val >= 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}°
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDevEpiTransformAxis('sapato_prego', 'rotDeg', axis, val + 1)
                              }
                              className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={val}
                          onChange={(e) =>
                            setDevEpiTransformAxis(
                              'sapato_prego',
                              'rotDeg',
                              axis,
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                        />
                      </div>
                    );
                  })}

                  {/* Escala */}
                  <div className="space-y-0.5 pt-1 border-t border-slate-800/70">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-amber-300">Multiplicador de Escala</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDevEpiScale('sapato_prego', sapatoEntry.scale - 0.02)}
                          className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-16 text-center font-mono text-slate-100">
                          {sapatoEntry.scale.toFixed(2)}x
                        </span>
                        <button
                          type="button"
                          onClick={() => setDevEpiScale('sapato_prego', sapatoEntry.scale + 0.02)}
                          className="px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={2.5}
                      step={0.01}
                      value={sapatoEntry.scale}
                      onChange={(e) =>
                        setDevEpiScale('sapato_prego', parseFloat(e.target.value))
                      }
                      className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-amber-400 cursor-pointer"
                    />
                  </div>

                  {/* Controles das Tiras / Presilhas Externas do Sapato */}
                  <div className="pt-2 border-t border-slate-800 space-y-1.5">
                    <label className="flex items-center justify-between text-[10px] text-slate-200 cursor-pointer">
                      <span className="font-semibold text-sky-300">
                        Exibir Tiras Externas de Fixação na Bota
                      </span>
                      <input
                        type="checkbox"
                        checked={sapatoEntry.strapsVisible ?? true}
                        onChange={(e) =>
                          setDevSapatoStrapOption({ strapsVisible: e.target.checked })
                        }
                        className="rounded accent-sky-400 cursor-pointer"
                      />
                    </label>
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-300">Altura das Tiras (strapOffsetY)</span>
                        <span className="font-mono text-slate-100">
                          {(sapatoEntry.strapOffsetY ?? 0).toFixed(3)}m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.12}
                        max={0.12}
                        step={0.002}
                        value={sapatoEntry.strapOffsetY ?? 0}
                        onChange={(e) =>
                          setDevSapatoStrapOption({ strapOffsetY: parseFloat(e.target.value) })
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-300">Avanço Frontal Tiras (strapOffsetZ)</span>
                        <span className="font-mono text-slate-100">
                          {(sapatoEntry.strapOffsetZ ?? 0).toFixed(3)}m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.12}
                        max={0.12}
                        step={0.002}
                        value={sapatoEntry.strapOffsetZ ?? 0}
                        onChange={(e) =>
                          setDevSapatoStrapOption({ strapOffsetZ: parseFloat(e.target.value) })
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-300">Largura das Tiras (strapWidthScale)</span>
                        <span className="font-mono text-slate-100">
                          {(sapatoEntry.strapWidthScale ?? 1).toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={1.6}
                        step={0.01}
                        value={sapatoEntry.strapWidthScale ?? 1}
                        onChange={(e) =>
                          setDevSapatoStrapOption({
                            strapWidthScale: parseFloat(e.target.value),
                          })
                        }
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-800 accent-sky-400 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </div>

        {/* ================================================================= */}
        {/* ABA 6: MEDIDOR DE SCORE + LINHA DO TEMPO DO PROJETO               */}
        {/* ================================================================= */}
        <div
          data-testid="dev-score-timeline-section"
          className={activeTab === 'score_timeline' ? 'space-y-3' : 'hidden'}
        >
          {(() => {
            const overallPct = PROJECT_SCORE_SUMMARY.progressPercent;
            return (
              <>
                {/* 0. Pulo Rápido de Etapas (QA) */}
                <div
                  data-testid="dev-qa-step-jump-section"
                  className="rounded-lg border border-indigo-500/40 bg-slate-900/90 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                        Pulo Rápido de Etapas (QA)
                      </span>
                    </div>
                    {lastQaStep && (
                      <span
                        data-testid="dev-qa-last-action-badge"
                        className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-950/70 border border-indigo-500/40 text-indigo-200 truncate max-w-[220px]"
                        title={lastQaStep}
                      >
                        Último: <strong className="text-white">{lastQaStep}</strong>
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['CLEANING', 'MIXING', 'APPLICATION', 'COMPLETED'] as const).map((step) => {
                      const isActive = lastQaStep === step;
                      return (
                        <button
                          key={step}
                          type="button"
                          data-testid={`dev-qa-step-btn-${step.toLowerCase()}`}
                          onClick={() => {
                            try {
                              if (typeof window !== 'undefined') {
                                const win = window as unknown as {
                                  __epoxiQaSetStep?: (
                                    s: 'CLEANING' | 'MIXING' | 'APPLICATION' | 'COMPLETED'
                                  ) => void;
                                };
                                if (typeof win.__epoxiQaSetStep === 'function') {
                                  win.__epoxiQaSetStep(step);
                                  setLastQaStep(step);
                                  return;
                                }
                              }
                              setLastQaStep(`${step} (aguardando motor)`);
                            } catch (err) {
                              console.warn('Falha ao acionar QA step:', err);
                              setLastQaStep(`${step} (erro)`);
                            }
                          }}
                          className={`px-2 py-1.5 rounded border text-[9.5px] font-mono font-bold transition-colors cursor-pointer text-center ${
                            isActive
                              ? 'bg-indigo-600 border-indigo-400 text-white shadow-sm'
                              : 'bg-slate-800 hover:bg-slate-700/80 border-slate-700 text-slate-200 hover:text-white'
                          }`}
                        >
                          {step}
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    // #region QA Rapido - Acoes Pre-Definidas (12 Ferramentas)
                    type QaStepId = 'CLEANING' | 'MIXING' | 'APPLICATION' | 'COMPLETED';
                    type QaPresetMode = 'prep' | 'double_potting' | 'application';
                    type QaPreset = {
                      id: string;
                      jumpPresetId?: string;
                      label: string;
                      step: QaStepId;
                      toolId: string;
                      leftToolId?: string;
                      mode: QaPresetMode;
                      argLabel: string;
                    };
                    const QA_QUICK_PRESETS: readonly QaPreset[] = [
                      {
                        id: 'laser_meter',
                        label: 'Trena a Laser',
                        step: 'CLEANING',
                        toolId: 'laser_meter',
                        mode: 'prep',
                        argLabel: 'CLEANING | laser_meter',
                      },
                      {
                        id: 'manual_tape',
                        label: 'Trena Manual',
                        step: 'CLEANING',
                        toolId: 'manual_tape',
                        mode: 'prep',
                        argLabel: 'CLEANING | manual_tape',
                      },
                      {
                        id: 'rubber_mallet',
                        label: 'Martelo (Piso Oco)',
                        step: 'CLEANING',
                        toolId: 'rubber_mallet',
                        mode: 'prep',
                        argLabel: 'CLEANING | rubber_mallet',
                      },
                      {
                        id: 'espatula_acabamento',
                        label: 'Espátula (Retirar Oco)',
                        step: 'CLEANING',
                        toolId: 'espatula_acabamento',
                        mode: 'prep',
                        argLabel: 'CLEANING | espatula_acabamento',
                      },
                      {
                        id: 'primer_desempenadeira',
                        label: 'Primer + Desempenadeira',
                        step: 'CLEANING',
                        toolId: 'desempenadeira',
                        leftToolId: 'primer_putty',
                        mode: 'prep',
                        argLabel: 'CLEANING | primer_putty + desempenadeira',
                      },
                      {
                        id: 'masking_tape',
                        label: 'Fita Crepe',
                        step: 'CLEANING',
                        toolId: 'masking_tape',
                        mode: 'prep',
                        argLabel: 'CLEANING | masking_tape',
                      },
                      {
                        id: 'primer_rolo_gota',
                        label: 'Primer + Rolo Gota',
                        step: 'CLEANING',
                        toolId: 'primer_gallon',
                        mode: 'prep',
                        argLabel: 'CLEANING | primer_gallon',
                      },
                      {
                        id: 'rolo_primer',
                        jumpPresetId: 'primer_rolo_gota',
                        label: 'Rolo Gota (Selar)',
                        step: 'CLEANING',
                        toolId: 'rolo_primer',
                        mode: 'prep',
                        argLabel: 'CLEANING | rolo_primer',
                      },
                      {
                        id: 'drill_mixer',
                        label: 'Mistura 4/4 (Double Potting)',
                        step: 'MIXING',
                        toolId: 'drill_mixer',
                        mode: 'double_potting',
                        argLabel: 'MIXING | drill_mixer',
                      },
                      {
                        id: 'rodo_dentado',
                        label: 'Rodo Dentado',
                        step: 'APPLICATION',
                        toolId: 'rodo_dentado',
                        mode: 'application',
                        argLabel: 'APPLICATION | rodo_dentado',
                      },
                      {
                        id: 'rodo_nivelador',
                        label: 'Rodo Nivelador',
                        step: 'APPLICATION',
                        toolId: 'rodo_nivelador',
                        mode: 'application',
                        argLabel: 'APPLICATION | rodo_nivelador',
                      },
                      {
                        id: 'rolo_quebra_bolhas',
                        label: 'Rolo Fura-Bolhas',
                        step: 'APPLICATION',
                        toolId: 'rolo_quebra_bolhas',
                        mode: 'application',
                        argLabel: 'APPLICATION | rolo_quebra_bolhas',
                      },
                      {
                        id: 'soprador_termico',
                        label: 'Soprador Térmico',
                        step: 'APPLICATION',
                        toolId: 'soprador_termico',
                        mode: 'application',
                        argLabel: 'APPLICATION | soprador_termico',
                      },
                    ];

                    const triggerQaPreset = (preset: QaPreset) => {
                      const feedbackLabel = `${preset.label} (${preset.argLabel})`;
                      try {
                        if (typeof window !== 'undefined') {
                          const win = window as unknown as {
                            __epoxiQaJumpToPreset?: (presetId: string) => void;
                            __epoxiQaSetStep?: (s: QaStepId) => void;
                            __SIM_DEBUG__?: {
                              workstation?: {
                                getCampaignLockedItemIds?: () => string[];
                                setCampaignLockedItems?: (ids: string[]) => void;
                                getSceneItemGroupForGlbManager?: (
                                  id: string
                                ) => { userData?: Record<string, unknown> } | null;
                                detachClonedEquipmentFromPlayer?: () => void;
                                attachClonedEquipmentToPlayer?: (
                                  id: string,
                                  hand?: 'left' | 'right'
                                ) => boolean;
                              };
                              paulao?: {
                                equipTool3D?: (id: string | null) => void;
                                equipLeftTool3D?: (id: string | null) => void;
                              };
                            };
                          };
                          const hasJumpFn = typeof win.__epoxiQaJumpToPreset === 'function';
                          const hasStepFn = typeof win.__epoxiQaSetStep === 'function';
                          if (hasJumpFn || hasStepFn) {
                            if (hasJumpFn) {
                              win.__epoxiQaJumpToPreset?.(preset.jumpPresetId ?? preset.id);
                            } else {
                              win.__epoxiQaSetStep?.(preset.step);
                            }
                            const sim = win.__SIM_DEBUG__;
                            const ws = sim?.workstation;
                            const paulaoDbg = sim?.paulao;
                            if (ws) {
                              const targetIds = preset.leftToolId
                                ? [preset.leftToolId, preset.toolId]
                                : [preset.toolId];
                              if (
                                typeof ws.getCampaignLockedItemIds === 'function' &&
                                typeof ws.setCampaignLockedItems === 'function'
                              ) {
                                const locked = ws.getCampaignLockedItemIds();
                                const filtered = locked.filter((id) => !targetIds.includes(id));
                                if (filtered.length !== locked.length) {
                                  ws.setCampaignLockedItems(filtered);
                                }
                              }
                              for (const tid of targetIds) {
                                const srcObj = ws.getSceneItemGroupForGlbManager?.(tid);
                                const curState = srcObj?.userData?.state;
                                if (
                                  srcObj?.userData &&
                                  (curState === 'on_cardboard_pad' ||
                                    curState === 'placed_on_bench' ||
                                    curState === 'on_workbench')
                                ) {
                                  srcObj.userData.state = 'in_toolbox';
                                }
                              }
                              ws.detachClonedEquipmentFromPlayer?.();
                              if (preset.leftToolId) {
                                ws.attachClonedEquipmentToPlayer?.(preset.leftToolId, 'left');
                                ws.attachClonedEquipmentToPlayer?.(preset.toolId, 'right');
                              } else {
                                ws.attachClonedEquipmentToPlayer?.(preset.toolId, 'right');
                              }
                            }
                            paulaoDbg?.equipTool3D?.(preset.toolId);
                            paulaoDbg?.equipLeftTool3D?.(preset.leftToolId ?? null);
                            setLastQaStep(feedbackLabel);
                            return;
                          }
                        }
                        setLastQaStep(`${preset.label} (aguardando motor)`);
                      } catch (err) {
                        console.warn('Falha ao acionar ação pré-definida QA:', err);
                        setLastQaStep(`${preset.label} (erro)`);
                      }
                    };

                    return (
                      <div
                        data-testid="dev-qa-quick-presets-section"
                        className="pt-2 border-t border-indigo-500/25 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[9.5px] font-bold uppercase tracking-wider text-cyan-300">
                            Ações Pré-Definidas (QA Rápido)
                          </span>
                          <span className="text-[8.5px] font-mono text-slate-400">
                            {QA_QUICK_PRESETS.length} atalhos imediatos
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {QA_QUICK_PRESETS.map((preset) => {
                            const expectedFeedback = `${preset.label} (${preset.argLabel})`;
                            const isActive = lastQaStep === expectedFeedback;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                data-testid={`dev-qa-preset-btn-${preset.id}`}
                                title={`${preset.label} -> __epoxiQaJumpToPreset('${
                                  preset.jumpPresetId ?? preset.id
                                }') + ${
                                  preset.leftToolId
                                    ? `${preset.leftToolId} + ${preset.toolId}`
                                    : preset.toolId
                                }`}
                                onClick={() => triggerQaPreset(preset)}
                                className={`px-2 py-1.5 rounded border text-[9px] font-semibold leading-tight transition-colors cursor-pointer text-left truncate ${
                                  isActive
                                    ? 'bg-cyan-600/90 border-cyan-300 text-white shadow-sm'
                                    : 'bg-slate-800/90 hover:bg-slate-700/80 border-slate-700/90 text-slate-200 hover:text-white'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                        {lastQaStep && (
                          <div
                            data-testid="dev-qa-quick-feedback"
                            className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-950/80 border border-cyan-500/25 text-[9px] font-mono text-cyan-200"
                          >
                            <span className="truncate">
                              Ação ativa: <strong className="text-white">{lastQaStep}</strong>
                            </span>
                            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                          </div>
                        )}
                      </div>
                    );
                    // #endregion
                  })()}
                </div>

                // #region F9_SCORE_AND_BENCHMARK_2026_12_11
                {/* 1. Cartão do Medidor Geral */}
                <div className="rounded-lg border border-amber-400/40 bg-slate-900/90 p-3 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Medidor Geral do Projeto
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-black font-mono text-amber-300 leading-none tabular-nums">
                          {PROJECT_SCORE_SUMMARY.overallScore.toFixed(1)}
                        </span>
                        <span className="text-xs font-mono text-slate-400">
                          / {PROJECT_SCORE_SUMMARY.maxScore}
                        </span>
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[9px] font-bold text-amber-200 truncate">
                          {PROJECT_SCORE_SUMMARY.stageLabel}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid="dev-score-copy-md-btn"
                      onClick={handleCopyScoreTimelineMd}
                      className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[9.5px] font-bold transition-colors cursor-pointer shrink-0 ${
                        scoreMdCopiedFeedback
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-amber-500/20 hover:bg-amber-500/35 border-amber-400/50 text-amber-200'
                      }`}
                    >
                      {scoreMdCopiedFeedback ? (
                        <>
                          <Check className="w-3 h-3 shrink-0" />
                          <span>Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 shrink-0" />
                          <span>Copiar Relatório (MD)</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">
                        Progresso rumo à v1.0 • Atualizado em{' '}
                        <span className="font-mono text-slate-300">
                          {PROJECT_SCORE_SUMMARY.updatedAt}
                        </span>
                      </span>
                      <span className="font-mono font-bold text-amber-300 tabular-nums">
                        {PROJECT_SCORE_SUMMARY.progressPercent}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700/70">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 transition-all"
                        style={{ width: `${PROJECT_SCORE_SUMMARY.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Comparação de Mercado (Matriz Benchmark 0 a 100) */}
                <div
                  data-testid="dev-score-market-benchmark-section"
                  className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                        Comparação de Mercado (Matriz Benchmark)
                      </span>
                    </div>
                    <span className="text-[9px] font-mono text-slate-500">0 – 100</span>
                  </div>

                  <div className="space-y-1.5">
                    {PROJECT_MARKET_BENCHMARKS.map((item) => {
                      const pct = Math.max(0, Math.min(100, item.score));
                      const isLeader = item.isLeader;
                      return (
                        <div
                          key={item.name}
                          className={`rounded p-1.5 space-y-1 border transition-colors ${
                            isLeader
                              ? 'bg-amber-500/10 border-amber-400/40 shadow-xs'
                              : 'bg-slate-950/50 border-slate-800/80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 text-[10px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`font-mono font-bold shrink-0 ${
                                  isLeader ? 'text-amber-300' : 'text-slate-400'
                                }`}
                              >
                                {item.rank}º
                              </span>
                              <span
                                className={`font-bold truncate ${
                                  isLeader ? 'text-white' : 'text-slate-300'
                                }`}
                              >
                                {item.name}
                              </span>
                              {item.badge && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/40 text-[8.5px] font-bold text-amber-200 shrink-0">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <span
                              className={`font-mono font-bold tabular-nums shrink-0 ${
                                isLeader
                                  ? 'text-amber-300'
                                  : item.score >= 85
                                    ? 'text-sky-300'
                                    : 'text-slate-400'
                              }`}
                            >
                              {item.score.toFixed(1)} / {item.maxScore}
                            </span>
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isLeader
                                  ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400'
                                  : item.score >= 85
                                    ? 'bg-sky-400'
                                    : item.score >= 80
                                      ? 'bg-slate-400'
                                      : 'bg-slate-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Escada de Metas Futuras */}
                  <div className="pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[9px] flex-wrap">
                    <span className="text-slate-400 font-medium">Metas Futuras:</span>
                    <span className="font-mono text-slate-300 tracking-tight text-[8.5px]">
                      {FUTURE_GOALS_LADDER}
                    </span>
                  </div>
                </div>

                {/* 3. Barras por Pilar (6 itens) */}
                <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                      Avaliação por Pilar (6)
                    </span>
                    <span className="text-[9px] font-mono text-slate-500">0.0 – 10.0</span>
                  </div>
                  <div className="space-y-2">
                    {PROJECT_SCORE_PILLARS.map((pillar) => {
                      const pct = Math.max(
                        0,
                        Math.min(100, Math.round((pillar.score / pillar.maxScore) * 100))
                      );
                      const barColorClass =
                        pillar.score >= 9.5
                          ? 'bg-emerald-400'
                          : pillar.score >= 9.0
                            ? 'bg-emerald-500'
                            : pillar.score >= 8.0
                              ? 'bg-amber-400'
                              : 'bg-sky-400';
                      const scoreTextClass =
                        pillar.score >= 9.5
                          ? 'text-emerald-300'
                          : pillar.score >= 9.0
                            ? 'text-emerald-400'
                            : pillar.score >= 8.0
                              ? 'text-amber-300'
                              : 'text-sky-300';
                      return (
                        <div key={pillar.id} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="font-bold text-slate-200 truncate">
                              {pillar.label}
                            </span>
                            <span
                              className={`font-mono font-bold tabular-nums shrink-0 ${scoreTextClass}`}
                            >
                              {pillar.score.toFixed(1)} / {pillar.maxScore}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColorClass}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="text-[9px] text-slate-400 leading-snug">
                            {pillar.summary}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Linha do Tempo Vertical (Fase 1 → Fase 6) */}
                <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                      Linha do Tempo (Fase 1 → Fase 6)
                    </span>
                    <span className="text-[9px] font-mono text-slate-500">Roadmap v1.0 RC</span>
                  </div>

                  <div className="relative pl-5 space-y-2.5">
                    <div
                      aria-hidden="true"
                      className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-slate-800"
                    />
                    {PROJECT_TIMELINE_MILESTONES.map((milestone) => {
                      const isDone = milestone.status === 'done';
                      const isCurrent = milestone.status === 'current';
                      const cardClasses = isCurrent
                        ? 'border-amber-400/60 bg-amber-950/25'
                        : isDone
                          ? 'border-emerald-500/25 bg-slate-950/70'
                          : 'border-slate-800 bg-slate-950/50';
                      const badgeClasses = isCurrent
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                        : isDone
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                          : 'bg-slate-800 text-slate-400 border border-slate-700';
                      const statusText = isCurrent
                        ? 'Marco Atual'
                        : isDone
                          ? 'Concluído'
                          : 'Próximos Passos';
                      return (
                        <div key={milestone.id} className="relative">
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[19px] top-2 flex items-center justify-center w-3.5 h-3.5 rounded-full border ${
                              isCurrent
                                ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-sm'
                                : isDone
                                  ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                                  : 'bg-slate-800 border-slate-600 text-slate-400'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-2.5 h-2.5" />
                            ) : isCurrent ? (
                              <CircleDot className="w-2.5 h-2.5" />
                            ) : (
                              <Clock className="w-2.5 h-2.5" />
                            )}
                          </span>

                          <div className={`rounded-lg border p-2 space-y-1 ${cardClasses}`}>
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`text-[9.5px] font-black uppercase tracking-wide ${
                                    isCurrent
                                      ? 'text-amber-300'
                                      : isDone
                                        ? 'text-emerald-300'
                                        : 'text-slate-400'
                                  }`}
                                >
                                  {milestone.phase}
                                </span>
                                <span className="text-[9px] font-mono text-slate-400">
                                  {milestone.period}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[8.5px] font-mono font-bold text-slate-200">
                                  {milestone.score}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold ${badgeClasses}`}
                                >
                                  {statusText}
                                </span>
                              </div>
                            </div>

                            <div className="text-[11px] font-bold text-slate-100 leading-tight">
                              {milestone.title}
                            </div>

                            <ul className="space-y-0.5 pl-3 list-disc marker:text-slate-500">
                              {milestone.highlights.map((item, idx) => (
                                <li
                                  key={`${milestone.id}-hl-${idx}`}
                                  className="text-[9.5px] text-slate-300 leading-snug"
                                >
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                // #endregion
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
};


