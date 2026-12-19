import type { TapeMeasurementHudSnapshot } from './utils/tapeMeasurement';

export type AppMode = 'menu' | 'sandbox' | 'campaign' | 'portfolio';

export type GameplayViewMode = 'dialogue' | 'first_person_application';

export type CampaignTabId = 'contracts' | 'store' | 'wallet';

export type FinishType = 'solid' | 'marble' | 'metallic' | 'terrazzo' | 'flake' | 'ocean3d';

export type EnvironmentId =
  | 'school'
  | 'living_room'
  | 'kitchen'
  | 'bathroom'
  | 'garage'
  | 'backyard';

export type SubstrateType = 'ceramic' | 'concrete' | 'burnt_cement' | 'old_wood';

export type SubstrateProfileKey =
  | 'ceramica'
  | 'cimento_queimado'
  | 'concreto_bruto'
  | 'madeira_antiga';

export type SubstrateCareStepId =
  | 'chemical_degrease'
  | 'hollow_tile_check'
  | 'wax_sealer_removal'
  | 'cure_stability_check'
  | 'light_dampening'
  | 'plank_locking'
  | 'decoupling_layer';

export type SubstrateCareState = Record<SubstrateCareStepId, boolean>;

export interface SubstrateTechStepStatus {
  id: string;
  label: string;
  essential: boolean;
  weight: number;
  done: boolean;
  source: 'tool' | 'care';
  careStepId?: SubstrateCareStepId;
  hint: string;
}

export interface SubstrateAdhesionReport {
  substrate: SubstrateType;
  profileKey: SubstrateProfileKey;
  adhesionIndex: number; // 0..100
  riskLevel: 'otimo' | 'bom' | 'atencao' | 'critico';
  qualityLabel: string;
  qualityMultiplier: number; // 0.55..1.0
  completedEssentials: number;
  totalEssentials: number;
  steps: SubstrateTechStepStatus[];
  warnings: string[];
}

export interface SubstrateTechProfile {
  id: SubstrateType;
  profileKey: SubstrateProfileKey;
  title: string;
  shortLabel: string;
  swatch: string;
  mainChallenge: string;
  recommendedSystem: string;
  essentialSummary: string[];
  extraCareNotice: string;
  heightElevationNotice?: string;
  sandingLabel: string;
  primerLabel: string;
  levelingLabel: string;
  cleaningLabel: string;
}

export type WeatherType = 'sunny' | 'rainy' | 'snowy' | 'windy';

export type CareerLevel = 1 | 2 | 3;

export type CareerTitle = 'Aprendiz' | 'Aplicador Autônomo' | 'Engenheiro Mestre de Obras';

export type PaulaoPowerUp = 'none' | 'frog' | 'feather' | 'star';

export type PaulaoSkinPreset = 'classic' | 'level1' | 'level2' | 'level3';

export type PaulaoState =
  | 'idle'
  | 'walking'
  | 'running'
  | 'cleaning'
  | 'mixing'
  | 'transporting_material'
  | 'carrying_ladder'
  | 'carrying_toolbox'
  | 'carrying_heat_gun'
  | 'preparing_squeegee_notched'
  | 'preparing_squeegee_leveler'
  | 'applying_squeegee'
  | 'applying_trowel_standing'
  | 'applying_trowel_kneeling'
  | 'applying_roller'
  | 'spiked_shoes'
  | 'equipped_painter_suit'
  | 'equipped_spiked_shoes'
  | 'equipped_kneepads'
  | 'climbing_ladder'
  | 'walking_squeegee'
  | 'carregando_recipiente'
  | 'carregando_misturador'
  | 'preparando_mistura'
  | 'nivelando'
  | 'medindo_nivel'
  | 'carregando_trena'
  | 'carregando_galao'
  | 'despejando_balde'
  | 'despejando_piso';

export interface CampaignContractSpec {
  id: string;
  clientName: string;
  clientRole: string;
  environmentId: EnvironmentId;
  substrateId: SubstrateType;
  requiredLevel: CareerLevel;
  preferredFinishId: string;
  allowedFinishIds: string[];
  prestigeBonusBRL: number;
  briefing: string;
}

export interface PaulaoSkinConfig {
  preset: PaulaoSkinPreset;
  powerUp: PaulaoPowerUp;
  overallsColor: number;
  shirtColor: number;
  gloveColor: number;
  gloveDetailColor: number;
  bootColor: number;
  hasClassicCap: boolean;
  classicCapColor: number;
  hasHardHat: boolean;
  hardHatColor: number;
  hasRedTie: boolean;
  hasFrogSuit: boolean;
  hasFeatherCape: boolean;
  hasStarStrobe: boolean;
  useWornDenim: boolean;
  useDirtyShirt: boolean;
}

export interface DefectState {
  hasUndulations: boolean; // True when missing Rodo Dentado ('rodo-40')
  hasAirBubbles: boolean; // True when missing Rolo Fura-Bolhas ('rolo-23')
  hasFootprints: boolean; // True when missing Sapato de Prego ('sapato-prego')
  roughness: number; // 0.50 (bare hands) down to 0.01 (Master mirror finish)
  metalness: number; // 0.02 up to 0.15
  payoutPercentage: number; // 10, 40, 70, or 100 (adjusted by adhesion when provided)
  qualityLabel: string;
  clientFeedback: string;
  adhesionIndex?: number;
  adhesionNote?: string;
}

export interface CareerState {
  dinheiro: number;
  experiencia: number;
  nivelProfissional: CareerLevel;
  tituloProfissional: CareerTitle;
  purchasedToolIds: string[];
  activeContractEnv: EnvironmentId | null;
  contractInProgress: boolean;
}

export interface EnvironmentSpec {
  id: EnvironmentId;
  name: string;
  shortLabel: string;
  areaM2: number;
  widthM: number;
  depthM: number;
  wallHeightM: number;
  defaultFinishId: string;
  description: string;
}

export interface SubstrateSpec {
  id: SubstrateType;
  name: string;
  shortLabel: string;
  swatch: string;
  description: string;
}

export interface WeatherSpec {
  id: WeatherType;
  name: string;
  icon: string;
  description: string;
}

export interface PorcelainFinish {
  id: string;
  name: string;
  swatch: string;
  color: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  ior: number;
  type: FinishType;
  description: string;
}

export type PortfolioViewMode = 'photo2d' | 'model3d';

export interface PortfolioPhotoPreset {
  id: string;
  label: string;
  roomType: string;
  beforeImageUrl: string;
  maskedForegroundUrl: string;
  contactShadowUrl?: string;
  cameraFov: number;
  floorPitchDeg: number;
  floorY: number;
  floorWidth: number;
  floorDepth: number;
  textureRepeat: [number, number];
  envIntensity: number;
}

export type WallFinishCategoryId =
  | 'wallpaper_3d'
  | 'wood_slats'
  | 'concrete'
  | 'satin_paint'
  | 'marble';

export interface WallFinish {
  id: string;
  name: string;
  swatch: string;
  type:
    | 'paint'
    | 'wood-slats'
    | 'calacatta'
    | 'onix'
    | 'cement'
    | 'wallpaper-3d'
    | 'architectural-concrete';
  color: number;
  category?: WallFinishCategoryId;
  variant?: string;
  description?: string;
  pricePerM2?: number;
}

export interface ShowroomTechnicalBudget {
  floorAreaM2: number;
  wallAreaM2: number;
  floorFinishId: string;
  wallFinishId: string;
  floorPricePerM2: number;
  wallPricePerM2: number;
  primerKg: number;
  baseResinKg: number;
  topcoatKg: number;
  totalResinKg: number;
  floorMaterialCostBRL: number;
  wallMaterialCostBRL: number;
  materialsCostBRL: number;
  laborCostBRL: number;
  totalCostBRL: number;
  discountedCashBRL: number;
  installments12xBRL: number;
}

export type ToolType =
  | 'squeegee'
  | 'roller'
  | 'spatu10'
  | 'spatu20'
  | 'tape5m'
  | 'mixer'
  | 'manual_spatula'
  | 'eva_spatula'
  | 'laser'
  | 'aspirador'
  | 'balde'
  | 'balde_resina'
  | 'resin_bucket'
  | 'mixing_bucket'
  | 'bucket_2'
  | 'catalyst_bottle'
  | 'drill_mixer'
  | 'manual_tape'
  | 'laser_meter'
  | 'orbital_sander'
  | 'desempenadeira'
  | 'spirit_level'
  | 'rodo_dentado'
  | 'rodo_nivelador'
  | 'rolo_quebra_bolhas'
  | 'soprador_termico'
  | 'rubber_mallet'
  | 'degreaser_bottle'
  | 'pressure_washer'
  | 'masking_tape'
  | 'none';

export type MixtureFlowState =
  | 'IDLE'
  | 'DOSING'
  | 'READY_TO_MIX'
  | 'MIXING'
  | 'READY_TO_TRANSFER'
  | 'TRANSFERRED'
  | 'READY_TO_APPLY';

export type VapoPressureMode = 'low' | 'medium' | 'high';

export type VapoNozzleAngle = 0 | 25 | 45;

export interface PreparationState {
  isRoomMeasured: boolean;
  measuredAxisX: number | null;
  measuredAxisZ: number | null;
  measuredAreaM2: number | null;
  targetResinLiters: number;
  targetCatalystLiters: number;
  targetTotalLiters: number;
  tapeMeasurement?: TapeMeasurementHudSnapshot;
  isFloorSanded?: boolean;
  sandingPct?: number;
  hasSandingDust?: boolean;
  isPrimerApplied?: boolean;
  primerPct?: number;
  isFloorLeveled: boolean;
  leveledSpotsCount: number;
  puttySpotsCount?: number;
  totalSpotsCount: number;
  hasCurtainInRoom?: boolean;
  isCurtainRetracted?: boolean;
  isFloorFlatnessChecked?: boolean;
  spiritLevelCheckedCount?: number;
  spiritLevelTotalCount?: number;
  isPerimeterMasked?: boolean;
  perimeterMaskingPct?: number;
  isFloorClean: boolean;
  isAllPrepComplete: boolean;
  mixingBucketState?: string;
  bucket2State?: string;
  doublePottingPhase?: string;
  mixtureState?: MixtureFlowState;
  hasMixingActivity?: boolean;
  isStage2Complete?: boolean;
  isFloorEpoxyPoured?: boolean;
  levelingSqueegeePct?: number;
  isBatchLevelingSpreadDone?: boolean;
  squeegeeSpreadPct?: number;
  rollerBubblesPct?: number;
  heatGunFinishPct?: number;
  blowerStationarySec?: number;
  blowerThermalScore?: number;
  currentBatchNumber?: number;
  totalBatchesNeeded?: number;
  completedBatchesCount?: number;
  batchWeightKg?: number;
  currentBatchCoveragePct?: number;
  totalRoomSpreadPct?: number;
  needsNextBatch?: boolean;
  isResinSpread?: boolean;
  isBubblesPopped?: boolean;
  isHeatGunFinished?: boolean;
  isStage3Complete?: boolean;
  isWorkCompleted?: boolean;
  potLifeRemainingSec?: number;
  usedDoublePotting?: boolean;
  ratio2to1Accurate?: boolean;
  activeSubstrate?: SubstrateType;
  substrateCare?: SubstrateCareState;
  substrateAdhesion?: SubstrateAdhesionReport;
  hasKneePads?: boolean;
  hasSafetyGlasses?: boolean;
  eyeIrritationActive?: boolean;
  stage1Pct?: number;
  stage2Pct?: number;
  stage3Pct?: number;
  kneelingStaminaPct?: number;
  kneePainActive?: boolean;
  ceramicHollowFoundCount?: number;
  ceramicHollowFixedCount?: number;
  ceramicHollowTotalCount?: number;
  ceramicGreaseDegreasedCount?: number;
  ceramicGreaseWashedCount?: number;
  ceramicGreaseTotalCount?: number;
  ceramicMoisturePct?: number;
  isCeramicDryingActive?: boolean;
  hasWetFloorPuddle?: boolean;
  vapoPressureMode?: VapoPressureMode;
  vapoNozzleAngleDeg?: VapoNozzleAngle;
  vapoJetWidth01?: number;
  paulaoWetness?: number;
  paulaoDirtiness?: number;
  paulaoResinDirt?: number;
  degreaserBottlePct?: number;
  degreaserWastedPct?: number;
  degreaserRemainingFoamPct?: number;
  degreaserWasteWarning?: string | null;
  canStoreOnLowerShelf?: boolean;
  lowerShelfTargetLabel?: string | null;
  workbenchHighItemId?: string | null;
  workbenchHighItemLabel?: string | null;
  workbenchLowItemId?: string | null;
  workbenchLowItemLabel?: string | null;
  technicalScore?: number;
  technicalGrade?: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  technicalPenalties?: TechnicalPenaltyRecord[];
  resinDefectSeverity?: number;
  isArchDoorOpen?: boolean;
  isArchWindowOpen?: boolean;
  windowOpen01?: number;
  hasPendingDoorDelivery?: boolean;
  doorDeliveryComponent?: 'A' | 'B' | null;
  isCarryingDeliveryGallon?: boolean;
  isWindowOpenDuringPrepStage?: boolean;
  isWindowOpenDuringResinStage?: boolean;
  windowOpenDuringPrepSec?: number;
  windowOpenDuringResinSec?: number;
}

export interface TechnicalPenaltyRecord {
  id: string;
  label: string;
  severity: 'low' | 'medium' | 'high';
  pointsDeducted: number;
  effect: string;
}

export interface TechnicalReportCriterion {
  id:
    | 'substrate_prep'
    | 'environmental_control'
    | 'catalysis_mixing'
    | 'pot_life'
    | 'final_finish';
  label: string;
  score: number;
  weightPct: number;
  summary: string;
}

export interface TechnicalWorkReport {
  overallScore: number;
  statusLabel: 'Excelente' | 'Aprovado' | 'Com Ressalvas' | 'Reprovado';
  evaluatedAtIso: string;
  environmentName: string;
  areaM2: number;
  coveragePct: number;
  gridCols: number;
  gridRows: number;
  criteria: TechnicalReportCriterion[];
  strengths: string[];
  defects: string[];
  defectMetrics: {
    fisheyePct: number;
    noPrimerPct: number;
    microbubblePct: number;
    potLifeDefectPct: number;
    windowDustPct: number;
    ratioDefectPct: number;
  };
  blowerStationarySec?: number;
  blowerThermalScore?: number;
}

export interface LevelingHudState {
  active: boolean;
  activeTool?: 'desempenadeira' | 'spirit_level';
  overDefect: boolean;
  needsPuttyFirst?: boolean;
  nearestSpotDistance: number | null;
  remainingSpots: number;
  totalSpots: number;
  isMeasuring?: boolean;
  measuringProgress?: number;
  bubbleOffset?: number;
  bubbleCentered?: boolean;
}

export type MeasurementMode = 'none' | 'laser_meter' | 'tape_measure' | 'wall_ladder';

export interface TopNotification {
  id: string;
  text: string;
  mode: MeasurementMode | 'info';
}

export interface MeasurementReadout {
  mode: MeasurementMode;
  distanceMeters: number;
  targetMeters: number;
  label: string;
}

export interface StepInfo {
  step: number;
  title: string;
  tool: ToolType;
  description: string;
  progress: number;
}

export interface BudgetEstimate {
  areaM2: number;
  wallAreaM2: number;
  totalAreaM2: number;
  pricePerM2: number;
  totalCost: number;
  discountedCash: number;
  installments12x: number;
  resinLiters: number;
  primerKg: number;
}

export interface SimulationStep {
  step: number;
  title: string;
  subtitle: string;
  tool: ToolType;
  durationSec: number;
  description: string;
  technicalMetric: string;
}

declare global {
  interface Window {
    dinheiro: number;
    experiencia: number;
    nivelProfissional: CareerLevel;
    updatePaulaoState?: (newState: string) => void;
  }
}
