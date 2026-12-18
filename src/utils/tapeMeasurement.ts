export type EquippedTapeTool = 'none' | 'manual_tape' | 'laser_meter';

export type TapeMeasureAxis = 'length' | 'width';

export type TapeSectionSign = 1 | -1;

export interface TapeSectionRecord {
  id: string;
  lengthM: number;
  widthM: number;
  areaM2: number;
  sign: TapeSectionSign;
}

export interface UsefulAreaLedger {
  activeLengthM: number | null;
  activeWidthM: number | null;
  nextAxis: TapeMeasureAxis;
  pendingSign: TapeSectionSign;
  sections: TapeSectionRecord[];
  nextSectionSeq: number;
}

export interface MeasuredScaleTargets {
  hasMeasurement: boolean;
  totalUsefulAreaM2: number;
  projectTotalKg: number;
  projectResinAKg: number;
  projectCatalystBKg: number;
  batchTotalKg: number;
  batchResinAKg: number;
  batchCatalystBKg: number;
  totalBatchesNeeded: number;
}

export interface TapeMeasurementHudSnapshot {
  activeTool: EquippedTapeTool;
  liveDistanceMeters: number | null;
  manualTapeAnchored: boolean;
  hasRearWallContact: boolean;
  rearWallDistanceMeters: number | null;
  laserBeamArmed?: boolean;
  manualTapeCasePressActive?: boolean;
  activeLengthM: number | null;
  activeWidthM: number | null;
  activeSectionAreaM2: number | null;
  nextAxis: TapeMeasureAxis;
  pendingSign: TapeSectionSign;
  sectionsCount: number;
  positiveSectionsCount: number;
  subtractedSectionsCount: number;
  totalUsefulAreaM2: number;
  scaleTargets: MeasuredScaleTargets;
}

export const EPOXY_YIELD_KG_PER_M2 = 1.2;
export const EPOXY_COMP_A_KG_PER_M2 = 0.8;
export const EPOXY_COMP_B_KG_PER_M2 = 0.4;
export const LASER_METER_BODY_LENGTH_M = 0.09;
export const MANUAL_TAPE_CASE_LENGTH_M = 0.075;
export const MAX_SINGLE_SCALE_BATCH_KG = 20.0;
export const SPLIT_SCALE_BATCH_TARGET_KG = 18.0;

function round2(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

function round3(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 1000) / 1000;
}

export function clampMeasureMeters(rawMeters: number): number {
  if (!Number.isFinite(rawMeters)) return 0;
  return Math.max(0.01, Math.min(99.99, round2(rawMeters)));
}

export function createInitialUsefulAreaLedger(): UsefulAreaLedger {
  return {
    activeLengthM: null,
    activeWidthM: null,
    nextAxis: 'length',
    pendingSign: 1,
    sections: [],
    nextSectionSeq: 1,
  };
}

export function recordAxisMeasurement(
  ledger: UsefulAreaLedger,
  rawMeters: number
): { ledger: UsefulAreaLedger; recordedAxis: TapeMeasureAxis; recordedMeters: number } {
  const recordedMeters = clampMeasureMeters(rawMeters);
  const recordedAxis: TapeMeasureAxis = ledger.nextAxis;
  const nextAxis: TapeMeasureAxis = recordedAxis === 'length' ? 'width' : 'length';

  return {
    recordedAxis,
    recordedMeters,
    ledger: {
      ...ledger,
      activeLengthM: recordedAxis === 'length' ? recordedMeters : ledger.activeLengthM,
      activeWidthM: recordedAxis === 'width' ? recordedMeters : ledger.activeWidthM,
      nextAxis,
    },
  };
}

export function swapActiveMeasureAxis(ledger: UsefulAreaLedger): UsefulAreaLedger {
  return {
    ...ledger,
    nextAxis: ledger.nextAxis === 'length' ? 'width' : 'length',
  };
}

export function commitAndStartSection(
  ledger: UsefulAreaLedger,
  nextSign: TapeSectionSign
): UsefulAreaLedger {
  if (
    ledger.activeLengthM !== null &&
    ledger.activeWidthM !== null &&
    ledger.activeLengthM > 0 &&
    ledger.activeWidthM > 0
  ) {
    const areaM2 = round2(ledger.activeLengthM * ledger.activeWidthM);
    const committed: TapeSectionRecord = {
      id: `sec_${ledger.nextSectionSeq}`,
      lengthM: ledger.activeLengthM,
      widthM: ledger.activeWidthM,
      areaM2,
      sign: ledger.pendingSign,
    };
    return {
      activeLengthM: null,
      activeWidthM: null,
      nextAxis: 'length',
      pendingSign: nextSign,
      sections: [...ledger.sections, committed],
      nextSectionSeq: ledger.nextSectionSeq + 1,
    };
  }

  return {
    ...ledger,
    pendingSign: nextSign,
  };
}

export function resetMeasurementLedger(): UsefulAreaLedger {
  return createInitialUsefulAreaLedger();
}

export interface UsefulAreaSummary {
  activeSectionAreaM2: number | null;
  committedAreaM2: number;
  totalUsefulAreaM2: number;
  positiveSectionsCount: number;
  subtractedSectionsCount: number;
}

export function getUsefulAreaSummary(ledger: UsefulAreaLedger): UsefulAreaSummary {
  let committedAreaM2 = 0;
  let positiveSectionsCount = 0;
  let subtractedSectionsCount = 0;

  for (const sec of ledger.sections) {
    committedAreaM2 += sec.sign * sec.areaM2;
    if (sec.sign > 0) positiveSectionsCount += 1;
    else subtractedSectionsCount += 1;
  }

  const activeSectionAreaM2 =
    ledger.activeLengthM !== null && ledger.activeWidthM !== null
      ? round2(ledger.activeLengthM * ledger.activeWidthM)
      : null;

  const rawTotal =
    committedAreaM2 +
    (activeSectionAreaM2 !== null ? ledger.pendingSign * activeSectionAreaM2 : 0);

  return {
    activeSectionAreaM2,
    committedAreaM2: round2(committedAreaM2),
    totalUsefulAreaM2: Math.max(0, round2(rawTotal)),
    positiveSectionsCount,
    subtractedSectionsCount,
  };
}

export function computeMeasuredScaleTargets(totalUsefulAreaM2: number): MeasuredScaleTargets {
  const safeArea = Math.max(0, round2(totalUsefulAreaM2));
  if (safeArea <= 0) {
    return {
      hasMeasurement: false,
      totalUsefulAreaM2: 0,
      projectTotalKg: 0,
      projectResinAKg: 0,
      projectCatalystBKg: 0,
      batchTotalKg: 0,
      batchResinAKg: 0,
      batchCatalystBKg: 0,
      totalBatchesNeeded: 0,
    };
  }

  const projectTotalKg = round3(safeArea * EPOXY_YIELD_KG_PER_M2);
  const projectResinAKg = round3((projectTotalKg * 2) / 3);
  const projectCatalystBKg = round3(Math.max(0, projectTotalKg - projectResinAKg));

  const totalBatchesNeeded =
    projectTotalKg <= MAX_SINGLE_SCALE_BATCH_KG
      ? 1
      : Math.max(2, Math.ceil(projectTotalKg / SPLIT_SCALE_BATCH_TARGET_KG));

  const batchTotalKg =
    totalBatchesNeeded === 1
      ? projectTotalKg
      : round3(projectTotalKg / totalBatchesNeeded);
  const batchResinAKg =
    totalBatchesNeeded === 1 ? projectResinAKg : round3((batchTotalKg * 2) / 3);
  const batchCatalystBKg =
    totalBatchesNeeded === 1
      ? projectCatalystBKg
      : round3(Math.max(0, batchTotalKg - batchResinAKg));

  return {
    hasMeasurement: true,
    totalUsefulAreaM2: safeArea,
    projectTotalKg,
    projectResinAKg,
    projectCatalystBKg,
    batchTotalKg,
    batchResinAKg,
    batchCatalystBKg,
    totalBatchesNeeded,
  };
}

export interface Point3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * Calcula a distância com referência traseira da Trena a Laser:
 * distância da base traseira do corpo do medidor até o ponto atingido pelo laser na superfície.
 */
export function computeRearReferencedLaserDistance(
  rearBasePos: Point3Like,
  hitPoint: Point3Like
): number {
  const dx = hitPoint.x - rearBasePos.x;
  const dy = hitPoint.y - rearBasePos.y;
  const dz = hitPoint.z - rearBasePos.z;
  return clampMeasureMeters(Math.sqrt(dx * dx + dy * dy + dz * dz));
}

/**
 * Converte unidades de cena Three.js para metros reais de obra com base na
 * relação geométrica entre a área nominal real do cômodo (m²) e as dimensões 3D da sala.
 */
export function computeSceneToRealMeterScale(
  sceneWidth: number,
  sceneDepth: number,
  nominalAreaM2: number
): number {
  const sceneArea = sceneWidth * sceneDepth;
  if (!Number.isFinite(sceneArea) || sceneArea <= 0 || !Number.isFinite(nominalAreaM2) || nominalAreaM2 <= 0) {
    return 1.0;
  }
  const ratio = Math.sqrt(nominalAreaM2 / sceneArea);
  return Math.max(0.18, Math.min(1.0, ratio));
}

export function buildTapeMeasurementHudSnapshot(
  ledger: UsefulAreaLedger,
  activeTool: EquippedTapeTool,
  liveDistanceMeters: number | null,
  manualTapeAnchored: boolean,
  hasRearWallContact: boolean = false,
  rearWallDistanceMeters: number | null = null,
  laserBeamArmed: boolean = false,
  manualTapeCasePressActive: boolean = false
): TapeMeasurementHudSnapshot {
  const summary = getUsefulAreaSummary(ledger);
  const scaleTargets = computeMeasuredScaleTargets(summary.totalUsefulAreaM2);
  return {
    activeTool,
    liveDistanceMeters:
      liveDistanceMeters !== null && Number.isFinite(liveDistanceMeters)
        ? Math.max(0, round2(liveDistanceMeters))
        : null,
    manualTapeAnchored,
    hasRearWallContact,
    rearWallDistanceMeters:
      rearWallDistanceMeters !== null && Number.isFinite(rearWallDistanceMeters)
        ? round2(rearWallDistanceMeters)
        : null,
    laserBeamArmed,
    manualTapeCasePressActive,
    activeLengthM: ledger.activeLengthM,
    activeWidthM: ledger.activeWidthM,
    activeSectionAreaM2: summary.activeSectionAreaM2,
    nextAxis: ledger.nextAxis,
    pendingSign: ledger.pendingSign,
    sectionsCount: ledger.sections.length,
    positiveSectionsCount: summary.positiveSectionsCount,
    subtractedSectionsCount: summary.subtractedSectionsCount,
    totalUsefulAreaM2: summary.totalUsefulAreaM2,
    scaleTargets,
  };
}

export function formatMetersPtBr(meters: number | null, decimals = 2): string {
  if (meters === null || !Number.isFinite(meters)) return '—';
  return `${meters.toFixed(decimals).replace('.', ',')} m`;
}

export function formatAreaM2PtBr(areaM2: number | null): string {
  if (areaM2 === null || !Number.isFinite(areaM2)) return '—';
  return `${areaM2.toFixed(2).replace('.', ',')} m²`;
}

export function formatMassKgOrGramsPtBr(kg: number): string {
  const safe = Math.max(0, Number.isFinite(kg) ? kg : 0);
  if (safe > 0 && safe < 1.0) {
    return `${Math.round(safe * 1000)} g`;
  }
  return `${safe.toFixed(2).replace('.', ',')} kg`;
}
