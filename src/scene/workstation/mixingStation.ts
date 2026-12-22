/**
 * Estação de Mistura Epóxi 2:1 — Lógica Pura de Cálculo, Estado e Validação
 *
 * Módulo isolado sem dependências de renderização Three.js (Zero-GC em loops por frame):
 * - Balança Digital, Tara e Proporção Estrita 2:1 (Resina Comp. A 66,7% / Endurecedor Comp. B 33,3%, ex.: 7,4 kg + 3,7 kg)
 * - Validação de Dosagem, Faixa Verde (±0,4 kg) e Transição de Etapas
 * - Pigmento, Dosagem (%) e Alerta Crítico >5% de Saturação Química
 * - Double Potting (Balde Amarelo -> Balde Azul) e Máquina de Estados
 * - Pot Life, RPM/Raspagem de Bordas e Ciclo de Batidas
 */

import type { MixtureFlowState } from '../../types';
import { formatScaleWeight } from '../../utils/scalePalletLogistics';
import {
  DOSAGE_GREEN_ZONE_MAX_PCT,
  DOSAGE_GREEN_ZONE_MIN_PCT,
  DRILL_MIXING_DURATION_SEC,
  DRILL_SECOND_MIX_DURATION_SEC,
  MIXING_PIGMENT_OPTIONS,
  POT_LIFE_DURATION_SEC,
  type DoublePottingPhase,
  type EpoxyRpmBand,
  type MixingBucketState,
  type MixingPigmentId,
  type MixingPigmentOption,
} from './workstationTypesAndCatalog';

// #region Constants & Pure Types

export const MIXING_RATIO_RESIN_FRACTION = 2 / 3;
export const MIXING_BATCH_STANDARD_MIN_KG = 1.5;
export const MIXING_BATCH_MAX_KG = 5.0;
export const MIXING_BATCH_MEASURED_MIN_KG = 0.06;
export const MIXING_DOSAGE_MEASURED_MIN_KG = 0.01;
export const DIRTY_BUCKET_RESIDUAL_KG = 0.6;
export const DOSAGE_GREEN_TOLERANCE_KG = 0.4;
export const DOSAGE_CEILING_OFFSET_KG = 0.85;

export const PIGMENT_OVER_SATURATION_PCT = 5.0;
export const PIGMENT_DOSAGE_MIN_PCT = 0.2;
export const PIGMENT_DOSAGE_MAX_PCT = 6.5;
export const PIGMENT_PRESET_PCTS = [0.5, 1.5, 3.0, 4.5, 6.0] as const;

export const DOUBLE_POTTING_RESIDUAL_RATIO = 0.07;
export const DOUBLE_POTTING_USEFUL_VOLUME_RATIO = 0.93;
export const DOUBLE_POTTING_TRANSFER_DURATION_SEC = 1.8;

export const MIXER_SHAFT_MAX_RADIUS = 0.095;
export const MIXER_EDGE_SCRAPE_THRESHOLD = 0.04;

// #region REALISM_MODE_STATE

export type RealismMode = 'guided' | 'real_job';

export const REALISM_MODE_DEFAULT: RealismMode = 'real_job';
export const MIXER_IDEAL_ZONE_MIN = 0.55;
export const MIXER_IDEAL_ZONE_MAX = 0.82;
export const MIXER_GUIDED_RPM = 0.68;
export const POUR_INERTIA_RESIDUAL_KG = 0.10;
export const ACCURACY_PERFECT_TOLERANCE_PCT = 3.5;
export const ACCURACY_MAX_TOLERANCE_PCT = 10.0;
export const GUIDED_TARGET_RESIN_KG = 3.34;
export const GUIDED_TARGET_HARDENER_KG = 1.66;

export interface MixingStationRealismState {
  realismMode: RealismMode;
  pourAccuracyScore: number;
  mixerRpm: number;
  mixerIdealZoneMin: number;
  mixerIdealZoneMax: number;
  mixerBubbleScore: number;
  bucketWallScrapedPct: number;
}

/**
 * Estado singleton Zero-GC pré-alocado com propriedades primitivas.
 * Garante zero alocação de objetos/arrays por frame no loop da estação.
 */
export const mixingStationRealismState: MixingStationRealismState = {
  realismMode: 'real_job',
  pourAccuracyScore: 100,
  mixerRpm: 0,
  mixerIdealZoneMin: MIXER_IDEAL_ZONE_MIN,
  mixerIdealZoneMax: MIXER_IDEAL_ZONE_MAX,
  mixerBubbleScore: 100,
  bucketWallScrapedPct: 0,
};

/**
 * Leitura segura do modo de realismo com fallback incondicional para 'real_job'.
 */
export function getRealismMode(): RealismMode {
  return mixingStationRealismState.realismMode === 'guided' ? 'guided' : 'real_job';
}

/**
 * Setter do modo de realismo com leitura segura e sincronização imediata dos defaults de cada modo.
 */
export function setRealismMode(mode?: RealismMode | string | null): void {
  if (mode === 'guided') {
    mixingStationRealismState.realismMode = 'guided';
    mixingStationRealismState.pourAccuracyScore = 100;
    mixingStationRealismState.mixerRpm = MIXER_GUIDED_RPM;
    mixingStationRealismState.bucketWallScrapedPct = 100;
  } else {
    mixingStationRealismState.realismMode = 'real_job';
    if (mixingStationRealismState.mixerRpm === MIXER_GUIDED_RPM) {
      mixingStationRealismState.mixerRpm = 0;
    }
  }
}

export function getPourAccuracyScore(): number {
  return mixingStationRealismState.pourAccuracyScore;
}

export function setPourAccuracyScore(val: number): void {
  mixingStationRealismState.pourAccuracyScore = clampNumber(val, 0, 100);
}

export function getMixerRpm(): number {
  return mixingStationRealismState.realismMode === 'guided'
    ? MIXER_GUIDED_RPM
    : mixingStationRealismState.mixerRpm;
}

export function setMixerRpm(val: number): void {
  if (mixingStationRealismState.realismMode === 'guided') {
    mixingStationRealismState.mixerRpm = MIXER_GUIDED_RPM;
  } else {
    mixingStationRealismState.mixerRpm = clampNumber(val, 0, 1);
  }
}

export function getMixerIdealZoneMin(): number {
  return mixingStationRealismState.mixerIdealZoneMin;
}

export function getMixerIdealZoneMax(): number {
  return mixingStationRealismState.mixerIdealZoneMax;
}

export function getMixerBubbleScore(): number {
  return mixingStationRealismState.mixerBubbleScore;
}

export function setMixerBubbleScore(val: number): void {
  mixingStationRealismState.mixerBubbleScore = clampNumber(val, 0, 100);
}

export function getBucketWallScrapedPct(): number {
  return mixingStationRealismState.realismMode === 'guided'
    ? 100
    : mixingStationRealismState.bucketWallScrapedPct;
}

export function setBucketWallScrapedPct(val: number): void {
  if (mixingStationRealismState.realismMode === 'guided') {
    mixingStationRealismState.bucketWallScrapedPct = 100;
  } else {
    mixingStationRealismState.bucketWallScrapedPct = clampNumber(val, 0, 100);
  }
}

export function resetMixingStationRealismState(): void {
  mixingStationRealismState.realismMode = 'real_job';
  mixingStationRealismState.pourAccuracyScore = 100;
  mixingStationRealismState.mixerRpm = 0;
  mixingStationRealismState.mixerIdealZoneMin = MIXER_IDEAL_ZONE_MIN;
  mixingStationRealismState.mixerIdealZoneMax = MIXER_IDEAL_ZONE_MAX;
  mixingStationRealismState.mixerBubbleScore = 100;
  mixingStationRealismState.bucketWallScrapedPct = 0;
}

// #endregion

// #region DESAFIO 1 — DOSAGEM NA BALANCA (stepScalePour)

export interface ScalePourStepInput {
  dt: number;
  isHolding: boolean;
  wasHolding?: boolean;
  currentWeight: number;
  targetKg?: number;
  component?: 'A' | 'B' | 'resin' | 'hardener';
  flowRateKgPerSec?: number;
  intensity?: number;
  modeOverride?: RealismMode;
}

export interface ScalePourStepResult {
  nextWeight: number;
  addedWeight: number;
  isPouring: boolean;
  autoStopped: boolean;
  releasedThisFrame: boolean;
  accuracyScore: number;
  deviationPct: number;
  inIdealTolerance: boolean;
  isOverTarget: boolean;
  isUnderTarget: boolean;
  statusMessage: string;
}

/** Objeto reutilizável scratch Zero-GC para stepScalePour */
const scratchScalePourResult: ScalePourStepResult = {
  nextWeight: 0,
  addedWeight: 0,
  isPouring: false,
  autoStopped: false,
  releasedThisFrame: false,
  accuracyScore: 100,
  deviationPct: 0,
  inIdealTolerance: true,
  isOverTarget: false,
  isUnderTarget: false,
  statusMessage: '',
};

let _lastScalePourHolding = false;

/**
 * Calcula pontuação de acurácia de despejo:
 * - 100 dentro de ±3.5% da meta
 * - Redução suave entre 3.5% e 10% (de 100 a 70)
 * - Penalidade maior acima de 10% (de 70 decaindo suavemente até o piso de 10, sem jamais travar a bancada)
 */
export function calculatePourAccuracyScore(actualKg: number, targetKg: number): number {
  if (targetKg <= 0.001) return 100;
  const devRatio = Math.abs(actualKg - targetKg) / targetKg;
  const devPct = devRatio * 100;

  if (devPct <= ACCURACY_PERFECT_TOLERANCE_PCT) {
    return 100;
  }
  if (devPct <= ACCURACY_MAX_TOLERANCE_PCT) {
    const t =
      (devPct - ACCURACY_PERFECT_TOLERANCE_PCT) /
      (ACCURACY_MAX_TOLERANCE_PCT - ACCURACY_PERFECT_TOLERANCE_PCT);
    return Number((100 - t * 30).toFixed(1));
  }
  const excess = devPct - ACCURACY_MAX_TOLERANCE_PCT;
  return Number(Math.max(10, 70 - excess * 3.5).toFixed(1));
}

/**
 * Executa um frame da mecânica de despejo na balança 2:1.
 * - 'guided': trava com auto-stop exato nas metas (7.40 kg / 3.70 kg) e pourAccuracyScore = 100.
 * - 'real_job': sobe continuamente sem auto-parada ao segurar; ao soltar aplica inércia residual de ~0.10 kg
 *   e calcula pourAccuracyScore com tolerância de ±3.5%, curva suave até 10% e penalidade maior acima de 10%.
 *
 * Suporta chamada flexível (objeto ScalePourStepInput ou parâmetros primitivos) e aceita objeto 'out' reutilizável (Zero-GC).
 */
export function stepScalePour(
  inputOrDt: number | ScalePourStepInput,
  isHoldingArg?: boolean,
  currentWeightArg?: number,
  targetKgArg?: number,
  componentArg?: 'A' | 'B' | 'resin' | 'hardener',
  flowRateArg?: number,
  outArg?: ScalePourStepResult
): ScalePourStepResult {
  let dt: number;
  let isHolding: boolean;
  let wasHoldingGiven: boolean | undefined;
  let currentWeight: number;
  let targetKg: number;
  let component: 'A' | 'B' | 'resin' | 'hardener';
  let flowRateKgPerSec: number;
  let intensity: number;
  let mode: RealismMode;
  let out: ScalePourStepResult;

  if (typeof inputOrDt === 'object') {
    dt = Math.max(0, inputOrDt.dt);
    isHolding = Boolean(inputOrDt.isHolding);
    wasHoldingGiven = inputOrDt.wasHolding;
    currentWeight = Math.max(0, inputOrDt.currentWeight);
    component = inputOrDt.component ?? 'A';
    const defaultTarget =
      component === 'B' || component === 'hardener'
        ? GUIDED_TARGET_HARDENER_KG
        : GUIDED_TARGET_RESIN_KG;
    targetKg =
      typeof inputOrDt.targetKg === 'number' && inputOrDt.targetKg > 0
        ? inputOrDt.targetKg
        : defaultTarget;
    flowRateKgPerSec =
      typeof inputOrDt.flowRateKgPerSec === 'number' && inputOrDt.flowRateKgPerSec > 0
        ? inputOrDt.flowRateKgPerSec
        : component === 'B' || component === 'hardener'
          ? 1.85
          : 3.05;
    intensity =
      typeof inputOrDt.intensity === 'number'
        ? clampNumber(inputOrDt.intensity, 0.2, 1.0)
        : 1.0;
    mode = inputOrDt.modeOverride ?? getRealismMode();
    out = (isHoldingArg as unknown as ScalePourStepResult) ?? scratchScalePourResult;
  } else {
    dt = Math.max(0, inputOrDt);
    isHolding = Boolean(isHoldingArg);
    wasHoldingGiven = undefined;
    currentWeight = Math.max(0, currentWeightArg ?? 0);
    component = componentArg ?? 'A';
    const defaultTarget =
      component === 'B' || component === 'hardener'
        ? GUIDED_TARGET_HARDENER_KG
        : GUIDED_TARGET_RESIN_KG;
    targetKg =
      typeof targetKgArg === 'number' && targetKgArg > 0 ? targetKgArg : defaultTarget;
    flowRateKgPerSec =
      typeof flowRateArg === 'number' && flowRateArg > 0
        ? flowRateArg
        : component === 'B' || component === 'hardener'
          ? 1.85
          : 3.05;
    intensity = 1.0;
    mode = getRealismMode();
    out = outArg ?? scratchScalePourResult;
  }

  const wasHolding =
    typeof wasHoldingGiven === 'boolean' ? wasHoldingGiven : _lastScalePourHolding;
  const releasedThisFrame = wasHolding && !isHolding;
  _lastScalePourHolding = isHolding;

  let nextWeight = currentWeight;
  let addedWeight = 0;
  let autoStopped = false;

  if (mode === 'guided') {
    if (isHolding && currentWeight < targetKg) {
      const step = dt * flowRateKgPerSec * intensity;
      if (currentWeight + step >= targetKg) {
        addedWeight = targetKg - currentWeight;
        nextWeight = targetKg;
        autoStopped = true;
      } else {
        addedWeight = step;
        nextWeight = currentWeight + step;
      }
    }
    mixingStationRealismState.pourAccuracyScore = 100;
  } else {
    // Modo Obra Real ('real_job'): sobe continuamente sem auto-parada ao segurar
    if (isHolding) {
      const step = dt * flowRateKgPerSec * intensity;
      addedWeight = step;
      nextWeight = currentWeight + step;
    }

    // Ao soltar, aplica inércia residual de ~0.10 kg e calcula o score
    if (releasedThisFrame && nextWeight > 0.05) {
      nextWeight += POUR_INERTIA_RESIDUAL_KG;
      addedWeight += POUR_INERTIA_RESIDUAL_KG;
      const score = calculatePourAccuracyScore(nextWeight, targetKg);
      mixingStationRealismState.pourAccuracyScore = score;
    }
  }

  nextWeight = Number(Math.max(0, nextWeight).toFixed(3));
  addedWeight = Number(Math.max(0, addedWeight).toFixed(3));

  const currentAccuracy =
    mode === 'guided' ? 100 : calculatePourAccuracyScore(nextWeight, targetKg);
  if (mode === 'guided') {
    mixingStationRealismState.pourAccuracyScore = 100;
  }

  const diff = Math.abs(nextWeight - targetKg);
  const devPct = targetKg > 0 ? Number(((diff / targetKg) * 100).toFixed(2)) : 0;
  const inIdeal = devPct <= ACCURACY_PERFECT_TOLERANCE_PCT;

  out.nextWeight = nextWeight;
  out.addedWeight = addedWeight;
  out.isPouring = isHolding;
  out.autoStopped = autoStopped;
  out.releasedThisFrame = releasedThisFrame;
  out.accuracyScore = currentAccuracy;
  out.deviationPct = devPct;
  out.inIdealTolerance = inIdeal;
  out.isOverTarget = nextWeight > targetKg;
  out.isUnderTarget = nextWeight < targetKg;

  if (mode === 'guided') {
    out.statusMessage = autoStopped
      ? `🎯 Meta exata 2:1 atingida (${nextWeight.toFixed(2)} kg)! Auto-stop concluído.`
      : `⚖️ Modo Guiado ativo: despejando com auto-stop na meta de ${targetKg.toFixed(2)} kg.`;
  } else {
    if (releasedThisFrame) {
      out.statusMessage = inIdeal
        ? `⭐ Precisão cirúrgica (${devPct}% de desvio · Score 100)! +${POUR_INERTIA_RESIDUAL_KG.toFixed(2)}kg de inércia aplicados.`
        : devPct <= ACCURACY_MAX_TOLERANCE_PCT
          ? `⚖️ Obra Real: dosagem calibrada (${nextWeight.toFixed(2)} kg · Score ${currentAccuracy}).`
          : `⚠️ Obra Real: desvio de ${devPct}% (${nextWeight.toFixed(2)} kg) — lote utilizável sem travar bancada.`;
    } else {
      out.statusMessage = isHolding
        ? `🔥 Segurando despejo real: ${nextWeight.toFixed(2)} kg (Meta: ${targetKg.toFixed(2)} kg).`
        : `Balança pronta para dosagem.`;
    }
  }

  return out;
}

// #endregion

// #region DESAFIO 2 — RPM DO BATEDOR + RASPAGEM DE BORDA (stepMixerRpm)

export interface MixerRpmStepInput {
  dt: number;
  isHoldingTrigger: boolean;
  intensity?: number;
  modeOverride?: RealismMode;
}

export interface MixerRpmStepResult {
  mixerRpm: number;
  inIdealZone: boolean;
  isOverSpeed: boolean;
  isUnderSpeed: boolean;
  mixerBubbleScore: number;
  bucketWallScrapedPct: number;
  progressRateBonus: number;
  statusMessage: string;
}

/** Objeto reutilizável scratch Zero-GC para stepMixerRpm */
const scratchMixerRpmResult: MixerRpmStepResult = {
  mixerRpm: 0,
  inIdealZone: false,
  isOverSpeed: false,
  isUnderSpeed: false,
  mixerBubbleScore: 100,
  bucketWallScrapedPct: 0,
  progressRateBonus: 1.0,
  statusMessage: '',
};

/** Bitmask pré-alocado de 16 setores circulares para registro de raspagem Zero-GC */
let _mixerScrapeSectorsBitmask: number = 0;

/**
 * Registra a raspagem da borda circular do balde via coordenadas de haste (x, z) com Zero-GC.
 * Incrementa bucketWallScrapedPct de 0 a 100% conforme os setores circulares são visitados.
 */
export function recordMixerWallScrapeOffset(
  offsetX: number,
  offsetZ: number,
  minRadiusThreshold: number = MIXER_EDGE_SCRAPE_THRESHOLD
): number {
  if (getRealismMode() === 'guided') {
    mixingStationRealismState.bucketWallScrapedPct = 100;
    return 100;
  }
  const rad = Math.hypot(offsetX, offsetZ);
  if (rad >= minRadiusThreshold) {
    const angle = Math.atan2(offsetZ, offsetX);
    const TWO_PI = Math.PI * 2;
    let norm = angle % TWO_PI;
    if (norm < 0) norm += TWO_PI;
    const sector = Math.floor((norm / TWO_PI) * 16 + 1e-9) % 16;
    _mixerScrapeSectorsBitmask |= 1 << sector;

    let count = 0;
    let mask = _mixerScrapeSectorsBitmask;
    while (mask > 0) {
      if ((mask & 1) === 1) count++;
      mask >>= 1;
    }
    const pct = Number(Math.min(100, Math.round((count / 16) * 100)));
    mixingStationRealismState.bucketWallScrapedPct = Math.max(
      mixingStationRealismState.bucketWallScrapedPct,
      pct
    );
  }
  return mixingStationRealismState.bucketWallScrapedPct;
}

/**
 * Registra raspagem circular passando diretamente o ângulo em radianos (-PI..PI ou 0..2PI) com Zero-GC.
 */
export function recordMixerCircularScrapeAngle(angleRad: number): number {
  if (getRealismMode() === 'guided') {
    mixingStationRealismState.bucketWallScrapedPct = 100;
    return 100;
  }
  const TWO_PI = Math.PI * 2;
  let norm = angleRad % TWO_PI;
  if (norm < 0) norm += TWO_PI;
  const sector = Math.floor((norm / TWO_PI) * 16 + 1e-9) % 16;
  _mixerScrapeSectorsBitmask |= 1 << sector;

  let count = 0;
  let mask = _mixerScrapeSectorsBitmask;
  while (mask > 0) {
    if ((mask & 1) === 1) count++;
    mask >>= 1;
  }
  const pct = Number(Math.min(100, Math.round((count / 16) * 100)));
  mixingStationRealismState.bucketWallScrapedPct = Math.max(
    mixingStationRealismState.bucketWallScrapedPct,
    pct
  );
  return mixingStationRealismState.bucketWallScrapedPct;
}

/**
 * Adiciona percentual direto de raspagem de borda com Zero-GC.
 */
export function addBucketWallScrapedPct(deltaPct: number): number {
  if (getRealismMode() === 'guided') {
    mixingStationRealismState.bucketWallScrapedPct = 100;
    return 100;
  }
  const next = clampNumber(mixingStationRealismState.bucketWallScrapedPct + deltaPct, 0, 100);
  mixingStationRealismState.bucketWallScrapedPct = next;
  return next;
}

/**
 * Reseta o rastreador de setores de raspagem com Zero-GC.
 */
export function resetMixerWallScrapeTracker(): void {
  _mixerScrapeSectorsBitmask = 0;
  if (getRealismMode() === 'guided') {
    mixingStationRealismState.bucketWallScrapedPct = 100;
  } else {
    mixingStationRealismState.bucketWallScrapedPct = 0;
  }
}

/**
 * Executa a atualização de RPM do batedor e raspagem de bordas:
 * - 'guided': mantém RPM travado na faixa ideal (0.68), bucketWallScrapedPct = 100 e sem microbolhas.
 * - 'real_job': segurar o gatilho acelera mixerRpm até 1.0 (zona vermelha > 0.82) e soltar desacelera suavemente;
 *   operar acima de 0.82 reduz gradualmente mixerBubbleScore sem cancelar a mistura.
 *
 * Suporta chamada com objeto MixerRpmStepInput ou parâmetros primitivos, retornando o objeto 'out' pré-alocado (Zero-GC).
 */
export function stepMixerRpm(
  inputOrDt: number | MixerRpmStepInput,
  isHoldingArg?: boolean,
  intensityArg?: number,
  outArg?: MixerRpmStepResult
): MixerRpmStepResult {
  let dt: number;
  let isHoldingTrigger: boolean;
  let intensity: number;
  let mode: RealismMode;
  let out: MixerRpmStepResult;

  if (typeof inputOrDt === 'object') {
    dt = Math.max(0, inputOrDt.dt);
    isHoldingTrigger = Boolean(inputOrDt.isHoldingTrigger);
    intensity =
      typeof inputOrDt.intensity === 'number'
        ? clampNumber(inputOrDt.intensity, 0.1, 1.0)
        : 1.0;
    mode = inputOrDt.modeOverride ?? getRealismMode();
    out = (isHoldingArg as unknown as MixerRpmStepResult) ?? scratchMixerRpmResult;
  } else {
    dt = Math.max(0, inputOrDt);
    isHoldingTrigger = Boolean(isHoldingArg);
    intensity =
      typeof intensityArg === 'number' ? clampNumber(intensityArg, 0.1, 1.0) : 1.0;
    mode = getRealismMode();
    out = outArg ?? scratchMixerRpmResult;
  }

  if (mode === 'guided') {
    mixingStationRealismState.mixerRpm = MIXER_GUIDED_RPM;
    mixingStationRealismState.bucketWallScrapedPct = 100;
    out.mixerRpm = MIXER_GUIDED_RPM;
    out.inIdealZone = true;
    out.isOverSpeed = false;
    out.isUnderSpeed = false;
    out.mixerBubbleScore = mixingStationRealismState.mixerBubbleScore;
    out.bucketWallScrapedPct = 100;
    out.progressRateBonus = 1.15;
    out.statusMessage =
      '🌀 Modo Guiado: RPM travado em 0.68 (zona ideal) com raspagem total.';
    return out;
  }

  // Modo Obra Real ('real_job'): aceleração / desaceleração dinâmica
  let rpm = mixingStationRealismState.mixerRpm;
  if (isHoldingTrigger) {
    const accelRate = 0.48 * intensity;
    rpm = Math.min(1.0, rpm + dt * accelRate);
  } else {
    const decelRate = 0.36;
    rpm = Math.max(0.0, rpm - dt * decelRate);
  }

  mixingStationRealismState.mixerRpm = Number(rpm.toFixed(4));

  const inIdeal = rpm >= MIXER_IDEAL_ZONE_MIN && rpm <= MIXER_IDEAL_ZONE_MAX;
  const isOver = rpm > MIXER_IDEAL_ZONE_MAX;
  const isUnder = rpm < MIXER_IDEAL_ZONE_MIN;

  // Operar acima de 0.82 reduz gradualmente mixerBubbleScore sem cancelar a mistura
  if (isOver) {
    const excessRatio = (rpm - MIXER_IDEAL_ZONE_MAX) / (1.0 - MIXER_IDEAL_ZONE_MAX);
    const bubblePenalty = dt * (10.0 + excessRatio * 18.0);
    mixingStationRealismState.mixerBubbleScore = Number(
      Math.max(10, mixingStationRealismState.mixerBubbleScore - bubblePenalty).toFixed(1)
    );
  }

  const scrapedPct = mixingStationRealismState.bucketWallScrapedPct;
  const edgeBonus = scrapedPct >= 95 ? 1.15 : scrapedPct > 20 ? 1.05 : 1.0;

  out.mixerRpm = mixingStationRealismState.mixerRpm;
  out.inIdealZone = inIdeal;
  out.isOverSpeed = isOver;
  out.isUnderSpeed = isUnder;
  out.mixerBubbleScore = mixingStationRealismState.mixerBubbleScore;
  out.bucketWallScrapedPct = scrapedPct;
  out.progressRateBonus = edgeBonus;

  if (isOver) {
    out.statusMessage = `⚠️ ZONA VERMELHA (RPM ${(rpm * 100).toFixed(0)}% > 82%): gerando vórtice de ar! Score de bolhas: ${mixingStationRealismState.mixerBubbleScore.toFixed(0)}%.`;
  } else if (inIdeal) {
    out.statusMessage = `✅ FAIXA IDEAL (RPM ${(rpm * 100).toFixed(0)}%): mistura homogênea sem aeração.`;
  } else if (rpm > 0.05) {
    out.statusMessage = `🌀 RPM baixo (${(rpm * 100).toFixed(0)}%): acelere suavemente até a faixa verde (55% a 82%).`;
  } else {
    out.statusMessage = 'Misturador parado.';
  }

  return out;
}

// #endregion

export type ContextualMixingStage =
  | 'stage_1_resin'
  | 'stage_2_hardener'
  | 'stage_3_pigment'
  | 'stage_4_mix_and_double_pot';

export type DosageQualityScore = 'perfeita' | 'padrao';
export type MixerHygieneStatus = 'cleaned' | 'skipped' | 'not_applicable';
export type ActiveEpoxyMiniGameMode = 'none' | 'dosage' | 'rpm_mixing';
export type DosageSourceItem = 'balde_resina' | 'catalyst_bottle';
export type MixingBucketTarget = 'bucket_1' | 'bucket_2';

export interface ScrapedEdgesState {
  norte: boolean;
  sul: boolean;
  leste: boolean;
  oeste: boolean;
}

export interface BatchTargets2to1 {
  resinKg: number;
  catalystKg: number;
  totalKg: number;
}

export interface DigitalScaleStateInput {
  measuredAreaM2: number | null;
  hasMeasuredScaleOverride: boolean;
  batchTargetKg: number;
  thicknessMm: 1 | 2;
  isBucketOnScale: boolean;
  isBucketDirty: boolean;
  resinLevel: number;
  catalystLevel: number;
  dosageGraduatedLevel: number;
  mixingBucketState: MixingBucketState;
  isScaleTared: boolean;
  scaleTareOffsetKg: number;
}

export interface DigitalScaleStateSnapshot {
  grossKg: number;
  displayKg: number;
  targetTotalKg: number;
  resinTargetKg: number;
  catalystTargetKg: number;
  isTared: boolean;
  tareOffsetKg: number;
  thicknessMm: 1 | 2;
  areaM2: number;
  isBucketOnScale: boolean;
}

export interface DigitalScaleDisplayModelInput {
  scaleState: DigitalScaleStateSnapshot;
  mixingBucketState: MixingBucketState;
  activeEpoxyMiniGame: ActiveEpoxyMiniGameMode;
  activeDosageSourceItem: DosageSourceItem;
  resinLevel: number;
  catalystLevel: number;
}

export interface DigitalScaleDisplayModel {
  stepLabel: string;
  activeComponent: 'A' | 'B' | null;
  effectiveResinKg: number;
  effectiveCatalystKg: number;
  targetKg: number;
  isCompleted2to1: boolean;
}

export interface MixingBucketTransitionResult {
  doublePottingPhase?: DoublePottingPhase;
  mixtureState?: MixtureFlowState;
  nextPotLifeRemainingSec?: number;
}

export interface Bucket2TransitionResult {
  doublePottingPhase?: DoublePottingPhase;
  mixtureState?: MixtureFlowState;
  activeMixingBucketTarget?: MixingBucketTarget;
}

export interface DoublePottingAnimPhaseState {
  progress01: number;
  phase: 'lift' | 'pour' | 'return';
  liftT: number;
  pourT: number;
  retT: number;
  completed: boolean;
}

export interface DosageStopEvaluationInput {
  customPctOrLevel?: number;
  activeDosageSourceItem: DosageSourceItem;
  contextualMixingStage: ContextualMixingStage;
  dosageGraduatedLevel: number;
  dosageFillPct: number;
  resinLevel: number;
  catalystLevel: number;
  targetResinLevel: number;
  targetTotalLevel: number;
  dosageQualityScore: DosageQualityScore;
}

export interface DosageStopEvaluationResult {
  nextDosageGraduatedLevel: number;
  nextDosageFillPct: number;
  nextResinLevel: number;
  nextCatalystLevel: number;
  nextTotalLevel: number;
  inGreenZone: boolean;
  overflowed: boolean;
  isCatalystStep: boolean;
  resinGreenMin: number;
  totalGreenMin: number;
  nextContextualStage: ContextualMixingStage;
  nextQualityScore: DosageQualityScore;
  benchReactionType: 'thumbs_up' | 'head_scratch' | null;
  shouldResetReaction: boolean;
  stageAdvancedToHardener: boolean;
  stageAdvancedToPigment: boolean;
  warningMessage: string | null;
  nextBucketState: MixingBucketState;
}

export interface PotLifeTickInput {
  mixingBucketState: MixingBucketState;
  bucket2State: MixingBucketState;
  isFloorEpoxyPoured: boolean;
  potLifeRemainingSec: number;
  isHoldingDoublePottingTransfer: boolean;
  activeEpoxyMiniGame: ActiveEpoxyMiniGameMode;
  isFirstPersonMixingActive: boolean;
  isPlayerDoublePottingPouring: boolean;
  isPotLifeFrozen: boolean;
}

export interface PotLifeTickResult {
  remainingSec: number;
  expiredNow: boolean;
  hudNeedsRefresh: boolean;
  warningMessage: string | null;
}

export interface PotLifeHudModelInput {
  isSimulationPaused: boolean;
  mixingBucketState: MixingBucketState;
  bucket2State: MixingBucketState;
  isFloorEpoxyPoured: boolean;
  isPotLifeFrozen: boolean;
  potLifeRemainingSec: number;
  potLifeStageHint: string | null;
  isBucket2OnFloor: boolean;
}

export interface PotLifeHudModel {
  isVisible: boolean;
  secs: number;
  isUrgent: boolean;
  potMsg: string;
  dotClass: string;
  timePrefix: string;
}

export interface NextBatchCounterResetState {
  resinLevel: number;
  catalystLevel: number;
  totalLevel: number;
  dosageGraduatedLevel: number;
  dosageFillPct: number;
  mixingProgressSec: number;
  drillRpmValue: number;
  drillRpmPct: number;
  taxaBolhasAr: number;
  nivelBolhasAr: number;
  potLifeRemainingSec: number;
  scaleTareOffsetKg: number;
  isScaleTared: boolean;
  activeMixingBucketTarget: MixingBucketTarget;
  doublePottingPhase: DoublePottingPhase;
  mixtureState: MixtureFlowState;
  desperdicioMaterial: boolean;
  desperdicioResina: boolean;
  minResidualRatioB1: number;
  minResidualRatioB2: number;
  realismMode?: RealismMode;
  pourAccuracyScore?: number;
  mixerRpm?: number;
  mixerBubbleScore?: number;
  bucketWallScrapedPct?: number;
}

export interface RpmMixingStepResult {
  mixingProgressSec: number;
  taxaBolhasAr: number;
  canCompleteMix: boolean;
}

export interface PigmentDosageDiagnostic {
  dosagePct: number;
  isOverSaturated: boolean;
  diagText: string;
  diagClass: string;
}

export interface Stage3CompleteSummary {
  quality: 'A+' | 'A';
  qualityLabel: string;
  lastMixedBatchWeightKg: number;
  potLifeRemainingSec: number;
}

// #endregion

// #region Pure Math Helpers

export function clampNumber(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

// #endregion

// #region Scale & 2:1 Proportion Calculations

/**
 * Calcula a divisão estrita 2:1 (Comp. A 66,7% / Comp. B 33,3%) para a batida na balança.
 * No modo padrão trava estritamente entre 15 kg e 20 kg; com medição de área ativa permite
 * pesos exatos por m² (ex.: 7,4 kg Comp. A + 3,7 kg Comp. B = 11,1 kg).
 */
export function computeStandardBatchTargets2to1(kg: number): BatchTargets2to1 {
  const totalKg = Number(
    clampNumber(kg, MIXING_BATCH_STANDARD_MIN_KG, MIXING_BATCH_MAX_KG).toFixed(2)
  );
  const resinKg = Number((totalKg * MIXING_RATIO_RESIN_FRACTION).toFixed(2));
  const catalystKg = Number((totalKg - resinKg).toFixed(2));
  return { resinKg, catalystKg, totalKg };
}

export function computeDosageTargets2to1(
  resinTarget: number,
  catalystTarget: number,
  hasMeasuredScaleOverride: boolean
): BatchTargets2to1 {
  const rawTotal = resinTarget + catalystTarget;
  const minClamp = hasMeasuredScaleOverride
    ? MIXING_DOSAGE_MEASURED_MIN_KG
    : MIXING_BATCH_STANDARD_MIN_KG;
  const decimals = hasMeasuredScaleOverride ? 3 : 2;
  const totalKg = Number(
    clampNumber(rawTotal > 0 ? rawTotal : 5.0, minClamp, MIXING_BATCH_MAX_KG).toFixed(decimals)
  );
  const resinKg = Number((totalKg * MIXING_RATIO_RESIN_FRACTION).toFixed(decimals));
  const catalystKg = Number(Math.max(0.001, totalKg - resinKg).toFixed(decimals));
  return { resinKg, catalystKg, totalKg };
}

export function computeThicknessBatchTargetKg(mm: 1 | 2): {
  thicknessMm: 1 | 2;
  nextBatchKg: number;
} {
  const normalized: 1 | 2 = mm === 2 ? 2 : 1;
  return {
    thicknessMm: normalized,
    nextBatchKg: normalized === 2 ? 5.0 : 4.5,
  };
}

export function computeDigitalScaleState(
  input: DigitalScaleStateInput
): DigitalScaleStateSnapshot {
  const area =
    input.measuredAreaM2 && input.measuredAreaM2 > 0 ? input.measuredAreaM2 : 18;
  const targetTotalKg = input.hasMeasuredScaleOverride
    ? Number(
        clampNumber(
          input.batchTargetKg,
          MIXING_BATCH_MEASURED_MIN_KG,
          MIXING_BATCH_MAX_KG
        ).toFixed(2)
      )
    : Number(
        clampNumber(
          input.batchTargetKg,
          MIXING_BATCH_STANDARD_MIN_KG,
          MIXING_BATCH_MAX_KG
        ).toFixed(2)
      );
  const resinTargetKg = Number((targetTotalKg * MIXING_RATIO_RESIN_FRACTION).toFixed(2));
  const catalystTargetKg = Number(Math.max(0.01, targetTotalKg - resinTargetKg).toFixed(2));

  let grossKg = 0;
  if (input.isBucketOnScale) {
    const dirtyBucketResidualKg = input.isBucketDirty ? DIRTY_BUCKET_RESIDUAL_KG : 0;
    const actualPouredKg =
      input.resinLevel > 0 || input.catalystLevel > 0
        ? input.resinLevel + input.catalystLevel
        : input.dosageGraduatedLevel;
    if (actualPouredKg > 0) {
      grossKg = Number(Math.max(0, dirtyBucketResidualKg + actualPouredKg).toFixed(2));
    } else if (input.mixingBucketState === 'com_resina') {
      grossKg = Number((dirtyBucketResidualKg + resinTargetKg).toFixed(2));
    } else if (
      input.mixingBucketState === 'dosado' ||
      input.mixingBucketState === 'misturado_pronto'
    ) {
      grossKg = Number((dirtyBucketResidualKg + targetTotalKg).toFixed(2));
    } else {
      grossKg = dirtyBucketResidualKg;
    }
  }

  const displayKg = input.isScaleTared
    ? Math.max(0, Number((grossKg - input.scaleTareOffsetKg).toFixed(2)))
    : grossKg;

  return {
    grossKg,
    displayKg,
    targetTotalKg,
    resinTargetKg,
    catalystTargetKg,
    isTared: input.isScaleTared,
    tareOffsetKg: input.scaleTareOffsetKg,
    thicknessMm: input.thicknessMm,
    areaM2: area,
    isBucketOnScale: input.isBucketOnScale,
  };
}

export function computeDigitalScaleDisplayModel(
  input: DigitalScaleDisplayModelInput
): DigitalScaleDisplayModel {
  const st = input.scaleState;
  let stepLabel = 'BALANÇA PRONTA';
  if (!st.isBucketOnScale) {
    stepLabel = 'COLOQUE O BALDE 1';
  } else if (input.mixingBucketState === 'vazio') {
    stepLabel = `COMP. A: META ${formatScaleWeight(st.resinTargetKg).fullText}`;
  } else if (input.mixingBucketState === 'com_resina') {
    stepLabel = st.isTared
      ? `TARA ATIVA · +${formatScaleWeight(st.catalystTargetKg).fullText} CAT.`
      : `PESAR CAT. B (+${formatScaleWeight(st.catalystTargetKg).fullText})`;
  } else if (input.mixingBucketState === 'dosado') {
    stepLabel = `2:1 EXATO (${formatScaleWeight(st.targetTotalKg).fullText})`;
  } else if (input.mixingBucketState === 'misturado_pronto') {
    stepLabel = 'PRONTO P/ RECIPIENTE 2';
  }

  const activeComponent: 'A' | 'B' | null =
    input.activeEpoxyMiniGame === 'dosage'
      ? input.activeDosageSourceItem === 'catalyst_bottle'
        ? 'B'
        : 'A'
      : input.mixingBucketState === 'com_resina'
        ? 'B'
        : input.mixingBucketState === 'vazio'
          ? 'A'
          : null;

  const effectiveResinKg =
    input.resinLevel > 0
      ? input.resinLevel
      : input.mixingBucketState === 'com_resina' ||
          input.mixingBucketState === 'dosado' ||
          input.mixingBucketState === 'misturado_pronto'
        ? st.resinTargetKg
        : 0;
  const effectiveCatalystKg =
    input.catalystLevel > 0
      ? input.catalystLevel
      : input.mixingBucketState === 'dosado' || input.mixingBucketState === 'misturado_pronto'
        ? st.catalystTargetKg
        : 0;

  return {
    stepLabel,
    activeComponent,
    effectiveResinKg,
    effectiveCatalystKg,
    targetKg: st.isTared ? st.catalystTargetKg : st.targetTotalKg,
    isCompleted2to1:
      input.mixingBucketState === 'dosado' || input.mixingBucketState === 'misturado_pronto',
  };
}

export function computeDosageFillPctFromGraduatedLevel(
  activeDosageSourceItem: DosageSourceItem,
  dosageGraduatedLevel: number,
  targetResinLevel: number,
  targetTotalLevel: number
): number {
  const resinMin = targetResinLevel - 1.5;
  const resinMax = targetResinLevel + 1.5;
  const totalMin = targetTotalLevel - 1.5;
  const totalMax = targetTotalLevel + 0.5;

  if (activeDosageSourceItem === 'balde_resina') {
    const lvl = dosageGraduatedLevel;
    if (lvl <= resinMin) {
      return (lvl / Math.max(1, resinMin)) * DOSAGE_GREEN_ZONE_MIN_PCT;
    }
    if (lvl <= resinMax) {
      return (
        DOSAGE_GREEN_ZONE_MIN_PCT +
        ((lvl - resinMin) / Math.max(0.5, resinMax - resinMin)) *
          (DOSAGE_GREEN_ZONE_MAX_PCT - DOSAGE_GREEN_ZONE_MIN_PCT)
      );
    }
    return Math.min(
      100,
      DOSAGE_GREEN_ZONE_MAX_PCT +
        ((lvl - resinMax) / Math.max(1, targetTotalLevel - resinMax)) *
          (100 - DOSAGE_GREEN_ZONE_MAX_PCT)
    );
  }

  const lvl = Math.max(targetResinLevel, dosageGraduatedLevel);
  if (lvl <= totalMin) {
    return (
      ((lvl - targetResinLevel) / Math.max(1, totalMin - targetResinLevel)) *
      DOSAGE_GREEN_ZONE_MIN_PCT
    );
  }
  if (lvl <= totalMax) {
    return (
      DOSAGE_GREEN_ZONE_MIN_PCT +
      ((lvl - totalMin) / Math.max(0.5, totalMax - totalMin)) *
        (DOSAGE_GREEN_ZONE_MAX_PCT - DOSAGE_GREEN_ZONE_MIN_PCT)
    );
  }
  return Math.min(
    100,
    DOSAGE_GREEN_ZONE_MAX_PCT + ((lvl - totalMax) / 1.5) * (100 - DOSAGE_GREEN_ZONE_MAX_PCT)
  );
}

export function evaluateDosageStopPure(
  input: DosageStopEvaluationInput
): DosageStopEvaluationResult {
  const resinTarget = input.targetResinLevel;
  const totalTarget = input.targetTotalLevel;
  const resinMin = resinTarget - 1.5;
  const resinMax = resinTarget + 1.5;
  const totalMin = totalTarget - 1.5;
  const rulerCap = totalTarget + 2;

  const isCatalystStep =
    input.activeDosageSourceItem === 'catalyst_bottle' ||
    (input.catalystLevel > 0.05 && input.resinLevel > 0.05);

  let nextDosageGraduatedLevel = input.dosageGraduatedLevel;
  let nextDosageFillPct = input.dosageFillPct;

  if (typeof input.customPctOrLevel === 'number') {
    const custom = input.customPctOrLevel;
    if (!isCatalystStep) {
      if (custom <= totalTarget + 0.5) {
        nextDosageGraduatedLevel = clampNumber(custom, 0, totalTarget);
        nextDosageFillPct = computeDosageFillPctFromGraduatedLevel(
          input.activeDosageSourceItem,
          nextDosageGraduatedLevel,
          resinTarget,
          totalTarget
        );
      } else {
        nextDosageFillPct = clampNumber(custom, 0, 100);
        if (custom >= DOSAGE_GREEN_ZONE_MIN_PCT && custom <= DOSAGE_GREEN_ZONE_MAX_PCT) {
          nextDosageGraduatedLevel = resinTarget;
        } else if (custom > DOSAGE_GREEN_ZONE_MAX_PCT) {
          nextDosageGraduatedLevel = resinMax + 2.0;
        } else {
          nextDosageGraduatedLevel =
            (custom / DOSAGE_GREEN_ZONE_MIN_PCT) * Math.max(1, resinMin - 0.5);
        }
      }
    } else {
      if (custom >= resinTarget - 2 && custom <= rulerCap) {
        nextDosageGraduatedLevel = clampNumber(custom, resinTarget, rulerCap);
        nextDosageFillPct = computeDosageFillPctFromGraduatedLevel(
          input.activeDosageSourceItem,
          nextDosageGraduatedLevel,
          resinTarget,
          totalTarget
        );
      } else {
        nextDosageFillPct = clampNumber(custom, 0, 100);
        if (custom >= DOSAGE_GREEN_ZONE_MIN_PCT && custom <= DOSAGE_GREEN_ZONE_MAX_PCT) {
          nextDosageGraduatedLevel = totalTarget;
        } else if (custom > DOSAGE_GREEN_ZONE_MAX_PCT) {
          nextDosageGraduatedLevel = totalTarget + 1.5;
        } else {
          nextDosageGraduatedLevel =
            resinTarget +
            (custom / DOSAGE_GREEN_ZONE_MIN_PCT) * Math.max(1, totalMin - resinTarget - 0.5);
        }
      }
    }
  }

  let nextResinLevel = input.resinLevel;
  let nextCatalystLevel = input.catalystLevel;
  let nextTotalLevel = input.resinLevel + input.catalystLevel;

  if (isCatalystStep) {
    nextCatalystLevel = Math.max(0, nextDosageGraduatedLevel - nextResinLevel);
    nextTotalLevel = nextDosageGraduatedLevel;
  } else {
    nextResinLevel = nextDosageGraduatedLevel;
    nextTotalLevel = nextResinLevel + nextCatalystLevel;
  }

  const resinGreenMin = resinTarget - DOSAGE_GREEN_TOLERANCE_KG;
  const resinGreenMax = resinTarget + DOSAGE_GREEN_TOLERANCE_KG;
  const totalGreenMin = totalTarget - DOSAGE_GREEN_TOLERANCE_KG;
  const totalGreenMax = totalTarget + DOSAGE_GREEN_TOLERANCE_KG;

  const inGreenZone = isCatalystStep
    ? nextTotalLevel >= totalGreenMin && nextTotalLevel <= totalGreenMax
    : nextResinLevel >= resinGreenMin && nextResinLevel <= resinGreenMax;
  const overflowed = isCatalystStep
    ? nextTotalLevel > totalGreenMax
    : nextResinLevel > resinGreenMax;

  let nextContextualStage: ContextualMixingStage = input.contextualMixingStage;
  let nextQualityScore: DosageQualityScore = input.dosageQualityScore;
  let benchReactionType: 'thumbs_up' | 'head_scratch' | null = null;
  let shouldResetReaction = false;
  let stageAdvancedToHardener = false;
  let stageAdvancedToPigment = false;
  let warningMessage: string | null = null;

  if (input.contextualMixingStage === 'stage_1_resin') {
    if (nextResinLevel >= resinGreenMin) {
      if (inGreenZone) {
        nextQualityScore = 'perfeita';
        benchReactionType = 'thumbs_up';
        warningMessage = `⭐ DOSAGEM PERFEITA! Resina A calibrada em ${nextResinLevel.toFixed(1)} kg. Embalagem A pousada na bancada — siga para Endurecedor B.`;
      } else {
        nextQualityScore = 'padrao';
        benchReactionType = 'head_scratch';
        warningMessage = `⚖️ Resina A dosada (${nextResinLevel.toFixed(1)} kg · Qualidade Padrão). Embalagem A pousada na bancada — siga para Endurecedor B.`;
      }
      nextContextualStage = 'stage_2_hardener';
      stageAdvancedToHardener = true;
    } else if (nextResinLevel > 0.25) {
      shouldResetReaction = true;
      warningMessage = `⚖️ Continue segurando até a faixa verde (~${resinTarget.toFixed(1)} kg).`;
    } else if (nextResinLevel > 0.05) {
      shouldResetReaction = true;
    }
  } else if (input.contextualMixingStage === 'stage_2_hardener') {
    const curTotal = nextResinLevel + nextCatalystLevel;
    if (curTotal >= totalGreenMin) {
      benchReactionType = inGreenZone ? 'thumbs_up' : 'head_scratch';
      if (inGreenZone && nextQualityScore === 'perfeita') {
        warningMessage = `⭐ DOSAGEM PERFEITA 2:1 (${curTotal.toFixed(1)} kg)! Embalagem B pousada na bancada — escolha o Pigmento.`;
      } else {
        nextQualityScore = 'padrao';
        warningMessage = `⚖️ Endurecedor B dosado (${curTotal.toFixed(1)} kg · Qualidade Padrão). Embalagem B pousada na bancada — escolha o Pigmento.`;
      }
      nextContextualStage = 'stage_3_pigment';
      stageAdvancedToPigment = true;
    } else if (nextCatalystLevel > 0.25) {
      shouldResetReaction = true;
      warningMessage = `⚖️ Continue segurando até a faixa verde (~${totalTarget.toFixed(1)} kg total).`;
    } else if (nextCatalystLevel > 0.05) {
      shouldResetReaction = true;
    }
  }

  const nextBucketState: MixingBucketState =
    nextContextualStage === 'stage_3_pigment' ||
    nextContextualStage === 'stage_4_mix_and_double_pot'
      ? 'dosado'
      : nextResinLevel > 0.05 && nextCatalystLevel > 0.05
        ? 'dosado'
        : nextResinLevel > 0.05
          ? 'com_resina'
          : isCatalystStep && nextCatalystLevel > 0.05
            ? 'dosado'
            : 'vazio';

  return {
    nextDosageGraduatedLevel,
    nextDosageFillPct,
    nextResinLevel,
    nextCatalystLevel,
    nextTotalLevel,
    inGreenZone,
    overflowed,
    isCatalystStep,
    resinGreenMin,
    totalGreenMin,
    nextContextualStage,
    nextQualityScore,
    benchReactionType,
    shouldResetReaction,
    stageAdvancedToHardener,
    stageAdvancedToPigment,
    warningMessage,
    nextBucketState,
  };
}

// #endregion

// #region Double Potting & Mixing Flow State Machine

export function resolveMixingBucketTransition(
  state: MixingBucketState,
  bucket2State: MixingBucketState,
  currentPotLifeRemainingSec: number
): MixingBucketTransitionResult {
  if (state === 'vazio' && bucket2State === 'vazio') {
    return { doublePottingPhase: 'vazio', mixtureState: 'IDLE' };
  }
  if (state === 'com_resina') {
    return { doublePottingPhase: 'dosando_a', mixtureState: 'DOSING' };
  }
  if (state === 'dosado') {
    return { doublePottingPhase: 'aguardando_primeira_batida', mixtureState: 'READY_TO_MIX' };
  }
  if (state === 'misturado_pronto' && bucket2State === 'vazio') {
    return {
      doublePottingPhase: 'aguardando_transferencia',
      mixtureState: 'READY_TO_TRANSFER',
      nextPotLifeRemainingSec:
        currentPotLifeRemainingSec <= 0 ? POT_LIFE_DURATION_SEC : currentPotLifeRemainingSec,
    };
  }
  return {};
}

export function resolveBucket2Transition(state: MixingBucketState): Bucket2TransitionResult {
  if (state === 'transferido') {
    return {
      doublePottingPhase: 'aguardando_segunda_batida',
      mixtureState: 'TRANSFERRED',
      activeMixingBucketTarget: 'bucket_2',
    };
  }
  if (state === 'misturado_pronto') {
    return {
      doublePottingPhase: 'pronto_aplicar_piso',
      mixtureState: 'READY_TO_APPLY',
    };
  }
  return {};
}

export function isBucket1ReadyForDoublePottingTransfer(
  mixingBucketState: MixingBucketState,
  mixtureState: MixtureFlowState
): boolean {
  return (
    mixingBucketState === 'misturado_pronto' ||
    mixingBucketState === 'dosado' ||
    mixtureState === 'READY_TO_TRANSFER'
  );
}

/**
 * Calcula fases normalizadas da animação Double Potting (Balde Amarelo -> Balde Azul).
 * Aceita objeto `out` reutilizável para manter Zero-GC dentro do loop por frame.
 */
export function computeDoublePottingTransferAnimPhase(
  elapsedSec: number,
  durationSec: number = DOUBLE_POTTING_TRANSFER_DURATION_SEC,
  out?: DoublePottingAnimPhaseState
): DoublePottingAnimPhaseState {
  const target: DoublePottingAnimPhaseState = out ?? {
    progress01: 0,
    phase: 'lift',
    liftT: 0,
    pourT: 0,
    retT: 0,
    completed: false,
  };
  const p = clampNumber(elapsedSec / Math.max(0.01, durationSec), 0, 1);
  target.progress01 = p;
  target.completed = p >= 1;
  if (p < 0.22) {
    const t1 = clampNumber(p / 0.22, 0, 1);
    target.phase = 'lift';
    target.liftT = t1 * t1 * (3 - 2 * t1);
    target.pourT = 0;
    target.retT = 0;
  } else if (p < 0.82) {
    target.phase = 'pour';
    target.liftT = 1;
    target.pourT = clampNumber((p - 0.22) / 0.6, 0, 1);
    target.retT = 0;
  } else {
    const retRaw = clampNumber((p - 0.82) / 0.18, 0, 1);
    target.phase = 'return';
    target.liftT = 1;
    target.pourT = 1;
    target.retT = retRaw * retRaw * (3 - 2 * retRaw);
  }
  return target;
}

export function computeStage3CompleteSummary(input: {
  opt: MixingPigmentOption;
  dosageQualityScore: DosageQualityScore;
  resinLevel: number;
  catalystLevel: number;
  dosageGraduatedLevel: number;
  targetTotalKg: number;
}): Stage3CompleteSummary {
  const quality: 'A+' | 'A' = input.dosageQualityScore === 'perfeita' ? 'A+' : 'A';
  const qualityLabel =
    quality === 'A+'
      ? `Dosagem Perfeita 2:1 · ${input.opt.shortLabel} (Qualidade A+)`
      : `Mistura Homogênea · ${input.opt.shortLabel} (Qualidade A)`;
  const measuredBatchKg =
    input.resinLevel > 0 || input.catalystLevel > 0
      ? input.resinLevel + input.catalystLevel
      : input.dosageGraduatedLevel > 0
        ? input.dosageGraduatedLevel
        : input.targetTotalKg;
  return {
    quality,
    qualityLabel,
    lastMixedBatchWeightKg: Number(Math.max(MIXING_BATCH_MEASURED_MIN_KG, measuredBatchKg).toFixed(2)),
    potLifeRemainingSec: POT_LIFE_DURATION_SEC,
  };
}

// #endregion

// #region Pot Life, RPM & Batch Cycle (Ciclo de Batidas)

export function createNextBatchCounterResetState(): NextBatchCounterResetState {
  return {
    resinLevel: 0,
    catalystLevel: 0,
    totalLevel: 0,
    dosageGraduatedLevel: 0,
    dosageFillPct: 0,
    mixingProgressSec: 0,
    drillRpmValue: 0,
    drillRpmPct: 0,
    taxaBolhasAr: 0,
    nivelBolhasAr: 0,
    potLifeRemainingSec: 0,
    scaleTareOffsetKg: 0,
    isScaleTared: false,
    activeMixingBucketTarget: 'bucket_1',
    doublePottingPhase: 'vazio',
    mixtureState: 'IDLE',
    desperdicioMaterial: false,
    desperdicioResina: false,
    minResidualRatioB1: 0.06,
    minResidualRatioB2: 0.04,
    realismMode: getRealismMode(),
    pourAccuracyScore: 100,
    mixerRpm: getRealismMode() === 'guided' ? MIXER_GUIDED_RPM : 0,
    mixerBubbleScore: 100,
    bucketWallScrapedPct: getRealismMode() === 'guided' ? 100 : 0,
  };
}

export function shouldTickPotLife(
  mixingBucketState: MixingBucketState,
  bucket2State: MixingBucketState,
  isFloorEpoxyPoured: boolean,
  potLifeRemainingSec: number,
  isHoldingDoublePottingTransfer: boolean,
  activeEpoxyMiniGame: ActiveEpoxyMiniGameMode,
  isFirstPersonMixingActive: boolean,
  isPlayerDoublePottingPouring: boolean,
  isPotLifeFrozen: boolean
): boolean {
  const isPausedForMixOrTransfer =
    isHoldingDoublePottingTransfer ||
    activeEpoxyMiniGame === 'rpm_mixing' ||
    isFirstPersonMixingActive ||
    isPlayerDoublePottingPouring;
  const hasActiveBatch =
    mixingBucketState === 'misturado_pronto' ||
    bucket2State === 'transferido' ||
    bucket2State === 'misturado_pronto' ||
    isFloorEpoxyPoured;
  return (
    hasActiveBatch &&
    potLifeRemainingSec > 0 &&
    !isPausedForMixOrTransfer &&
    !isPotLifeFrozen
  );
}

/**
 * Avança o cronômetro regressivo de Pot Life com Zero-GC (reutiliza objeto `out`).
 */
export function stepPotLifeCountdown(
  currentRemainingSec: number,
  delta: number,
  isFloorEpoxyPoured: boolean,
  out?: PotLifeTickResult
): PotLifeTickResult {
  const target: PotLifeTickResult = out ?? {
    remainingSec: currentRemainingSec,
    expiredNow: false,
    hudNeedsRefresh: false,
    warningMessage: null,
  };
  const dtPot = Math.max(0, Math.min(delta, 0.25));
  const prevCeil = Math.ceil(currentRemainingSec);
  const wasPositive = currentRemainingSec > 0;
  const nextRemaining = Math.max(0, currentRemainingSec - dtPot);
  const expiredNow = wasPositive && nextRemaining <= 0;
  target.remainingSec = nextRemaining;
  target.expiredNow = expiredNow;
  target.hudNeedsRefresh = Math.ceil(nextRemaining) !== prevCeil || nextRemaining <= 0;
  target.warningMessage = expiredNow
    ? isFloorEpoxyPoured
      ? '⏳ Pot Life esgotado no piso! A resina começou a gelar — espalhamento ficará mais pesado e fosco.'
      : '⏳ Pot Life esgotado! A resina endureceu no balde — descarte-o no Saco de Lixo 200L [E] para liberar um novo balde limpo!'
    : null;
  return target;
}

export function computePotLifeHudModel(input: PotLifeHudModelInput): PotLifeHudModel {
  const isAnyBucketReady =
    input.mixingBucketState === 'misturado_pronto' ||
    input.bucket2State === 'transferido' ||
    input.bucket2State === 'misturado_pronto';
  const isPotLifeVisible = isAnyBucketReady || input.isFloorEpoxyPoured;
  const isVisible = !(
    input.isSimulationPaused ||
    !isPotLifeVisible ||
    (!input.isPotLifeFrozen && input.potLifeRemainingSec <= 0 && !input.isFloorEpoxyPoured)
  );
  const secs = Math.max(0, Math.ceil(input.potLifeRemainingSec));
  const isUrgent = !input.isPotLifeFrozen && secs <= 25;
  const potMsg = input.isPotLifeFrozen
    ? input.potLifeStageHint || 'Etapa 5 concluída! Clique em Avançar Cura Final e Emitir Laudo.'
    : input.isFloorEpoxyPoured
      ? input.potLifeStageHint ||
        'Resina despejada! Espalhe com Rodo Nivelador ou Rodo Dentado 2mm'
      : input.bucket2State === 'misturado_pronto'
        ? '✅ Balde Azul pronto! Aproxime-se do piso e segure [X / R2] para despejar.'
        : input.bucket2State === 'transferido'
          ? 'Passo 4: Equipe o Misturador Mecânico [E] e faça a 2ª batida final (2s) no Recipiente 2 no chão!'
          : !input.isBucket2OnFloor
            ? 'Passo 3: Pegue o Recipiente 2 vazio na bancada [E] e coloque-o no chão [P] antes de despejar!'
            : 'Passo 3: Pegue o Recipiente 1 batido [E] e segure [A] perto do Recipiente 2 no chão!';
  const dotClass = input.isPotLifeFrozen
    ? 'bg-emerald-400'
    : isUrgent
      ? 'bg-rose-500 animate-ping'
      : 'bg-emerald-400 animate-pulse';
  const timePrefix = input.isPotLifeFrozen
    ? `⏸️ <span data-testid="pot-life-seconds">${secs}s</span> (congelado)`
    : secs > 0
      ? `⏱️ <span data-testid="pot-life-seconds">${secs}s</span> restantes`
      : `⚠️ <span data-testid="pot-life-seconds">0s</span> (Pot Life estourado)`;

  return {
    isVisible,
    secs,
    isUrgent,
    potMsg,
    dotClass,
    timePrefix,
  };
}

export function computeDrillRpmBand(drillRpmValue: number): EpoxyRpmBand {
  if (drillRpmValue > 550) return 'vermelha';
  if (drillRpmValue >= 350 && drillRpmValue <= 550) return 'verde';
  return 'azul';
}

export function computeCurrentMixDurationSec(target: MixingBucketTarget): number {
  return target === 'bucket_2' ? DRILL_SECOND_MIX_DURATION_SEC : DRILL_MIXING_DURATION_SEC;
}

export function computeMixingProgressPct(
  mixingProgressSec: number,
  target: MixingBucketTarget
): number {
  const dur = Math.max(0.1, computeCurrentMixDurationSec(target));
  return Math.min(100, (mixingProgressSec / dur) * 100);
}

export function areAllScrapedEdgesComplete(edges: ScrapedEdgesState): boolean {
  return edges.norte && edges.sul && edges.leste && edges.oeste;
}

export function countScrapedEdges(edges: ScrapedEdgesState): number {
  return (
    (edges.norte ? 1 : 0) +
    (edges.sul ? 1 : 0) +
    (edges.leste ? 1 : 0) +
    (edges.oeste ? 1 : 0)
  );
}

export function clampMixerShaftOffsetInto(
  offsetX: number,
  offsetZ: number,
  out: { x: number; z: number }
): void {
  const dist = Math.hypot(offsetX, offsetZ);
  const scale = dist > MIXER_SHAFT_MAX_RADIUS && dist > 1e-5 ? MIXER_SHAFT_MAX_RADIUS / dist : 1;
  out.x = Number((offsetX * scale).toFixed(4));
  out.z = Number((offsetZ * scale).toFixed(4));
}

export function computeRpmMixingStep(
  dt: number,
  drillRpmValue: number,
  band: EpoxyRpmBand,
  allEdgesScraped: boolean,
  scrapedEdgesCount: number,
  currentTaxaBolhasAr: number,
  currentMixingProgressSec: number,
  targetDuration: number,
  activeMixingBucketTarget: MixingBucketTarget,
  out?: RpmMixingStepResult
): RpmMixingStepResult {
  const target: RpmMixingStepResult = out ?? {
    mixingProgressSec: currentMixingProgressSec,
    taxaBolhasAr: currentTaxaBolhasAr,
    canCompleteMix: false,
  };
  const edgeBonus = allEdgesScraped ? 1.15 : scrapedEdgesCount > 0 ? 1.05 : 1.0;
  let nextProgress = currentMixingProgressSec;
  let nextBolhas = currentTaxaBolhasAr;

  if (band === 'verde') {
    nextProgress += dt * 1.0 * edgeBonus;
  } else if (band === 'vermelha') {
    const excessRatio = clampNumber((drillRpmValue - 550) / 350, 0, 1);
    nextProgress += dt * 0.72 * edgeBonus;
    nextBolhas = Number((nextBolhas + dt * (11 + excessRatio * 15)).toFixed(2));
  } else if (drillRpmValue > 20) {
    nextProgress += dt * 0.28 * edgeBonus;
  }

  if (activeMixingBucketTarget === 'bucket_1' && !allEdgesScraped) {
    nextProgress = Math.min(nextProgress, targetDuration * 0.96);
  }

  target.mixingProgressSec = nextProgress;
  target.taxaBolhasAr = nextBolhas;
  target.canCompleteMix =
    nextProgress >= targetDuration &&
    (activeMixingBucketTarget === 'bucket_2' || allEdgesScraped);
  return target;
}

// #endregion

// #region Pigment Selection, Dosage (%) & >5% Chemical Saturation Alert

export function resolveMixingPigmentOption(pigmentId: MixingPigmentId): MixingPigmentOption {
  return (
    MIXING_PIGMENT_OPTIONS.find((p) => p.id === pigmentId) ?? MIXING_PIGMENT_OPTIONS[0]
  );
}

export function cycleMixingPigmentId(
  currentId: MixingPigmentId,
  delta: 1 | -1
): MixingPigmentId {
  const idx = MIXING_PIGMENT_OPTIONS.findIndex((p) => p.id === currentId);
  const baseIdx = idx >= 0 ? idx : 0;
  const nextIdx =
    (baseIdx + delta + MIXING_PIGMENT_OPTIONS.length) % MIXING_PIGMENT_OPTIONS.length;
  return MIXING_PIGMENT_OPTIONS[nextIdx].id;
}

export function clampPigmentDosagePct(opt: MixingPigmentOption, pct: number): number {
  if (opt.mode === 'crystal') {
    return 0;
  }
  const safePct = Number.isFinite(pct) ? pct : opt.defaultPct;
  return Number(clampNumber(safePct, PIGMENT_DOSAGE_MIN_PCT, PIGMENT_DOSAGE_MAX_PCT).toFixed(1));
}

export function isPigmentOverSaturated(
  mode: MixingPigmentOption['mode'],
  dosagePct: number
): boolean {
  return mode !== 'crystal' && dosagePct > PIGMENT_OVER_SATURATION_PCT;
}

export function evaluatePigmentDosageDiagnostic(
  opt: MixingPigmentOption,
  selectedPigmentDosagePct: number
): PigmentDosageDiagnostic {
  const dosagePct = selectedPigmentDosagePct > 0 ? selectedPigmentDosagePct : opt.defaultPct;
  const isOverSaturated = dosagePct > PIGMENT_OVER_SATURATION_PCT;
  let diagText = 'Faixa técnica ideal (até 5%)';
  let diagClass = 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30';
  if (dosagePct <= 0.5) {
    diagText = 'Véu translúcido suave';
    diagClass = 'text-sky-300 bg-sky-500/10 border-sky-500/30';
  } else if (dosagePct <= 1.5) {
    diagText = opt.mode === 'dye' ? 'Profundidade / efeito vidro' : 'Cobertura leve';
    diagClass = 'text-sky-300 bg-sky-500/10 border-sky-500/30';
  } else if (isOverSaturated) {
    diagText = '⚠️ >5% SATURAÇÃO QUÍMICA — Risco de cura incompleta / pegajoso!';
    diagClass = 'text-amber-200 bg-red-500/20 border-red-400/70 font-bold';
  }
  return {
    dosagePct,
    isOverSaturated,
    diagText,
    diagClass,
  };
}

export function getPigmentConfirmationFeedback(
  opt: MixingPigmentOption,
  selectedPigmentDosagePct: number
): { isOverSaturated: boolean; message: string } {
  const over = isPigmentOverSaturated(opt.mode, selectedPigmentDosagePct);
  return {
    isOverSaturated: over,
    message: over
      ? '⚠️ Excesso (>5%): saturação química pode impedir a cura total (piso mole/blushing)!'
      : `🎨 Acabamento ${opt.label} confirmado! Segure [✕ / Espaço] para bater e concluir o Double Potting no Balde Azul.`,
  };
}

// #endregion

// #region TECNOPOXI_V1_1_PARAMS
export const TECNOPOXI_PRIMER_YIELD_KG_M2 = 1.5;
export const TECNOPOXI_RESIN_YIELD_KG_M2 = 1.3;
export const TECNOPOXI_MAX_BATCH_KG = 5.0;
export const TECNOPOXI_MIX_DURATION_SEC = 120;
export const TECNOPOXI_POT_LIFE_SEC = 1500;
export const TECNOPOXI_TAPE_REMOVAL_LIMIT_SEC = 1500;
export const TECNOPOXI_MARBLE_BASE_LIMIT_SEC = 1200;
export const TECNOPOXI_MARBLE_VEIN_LIMIT_SEC = 300;
export const TECNOPOXI_GUIDED_RESIN_KG = 3.34;
export const TECNOPOXI_GUIDED_HARDENER_KG = 1.66;
export const TECNOPOXI_STICKER_WALL_MARGIN_CM = 2.0;
export const TECNOPOXI_STICKER_MIN_CURE_DAYS = 5;

export type PrimerSystemType = 'tricomponent_calcita' | 'adhesion_promoter';
export type MixingStageType = 'primer' | 'topcoat';

export interface TecnopoxiBatchPlan {
  areaM2: number;
  stage: MixingStageType;
  yieldKgM2: number;
  totalKg: number;
  batchCount: number;
  kgPerBatch: number;
  resinAKg: number;
  hardenerBKg: number;
}

export interface TecnopoxiV11State {
  activeStage: MixingStageType;
  primerSystem: PrimerSystemType;
  abHomogenized: boolean;
  calcitaAddedPct: number;
  exothermicOverloadWarning: boolean;
  potLifeRemainingSec: number;
  tapeRemovedWithinLimit: boolean;
}

export const tecnopoxiV11State: TecnopoxiV11State = {
  activeStage: 'topcoat',
  primerSystem: 'tricomponent_calcita',
  abHomogenized: false,
  calcitaAddedPct: 0,
  exothermicOverloadWarning: false,
  potLifeRemainingSec: TECNOPOXI_POT_LIFE_SEC,
  tapeRemovedWithinLimit: true,
};

const _tecnopoxiBatchPlanScratch: TecnopoxiBatchPlan = {
  areaM2: 0,
  stage: 'topcoat',
  yieldKgM2: TECNOPOXI_RESIN_YIELD_KG_M2,
  totalKg: 0,
  batchCount: 1,
  kgPerBatch: 0,
  resinAKg: 0,
  hardenerBKg: 0,
};

export function resetTecnopoxiV11State(
  stage: MixingStageType = 'topcoat',
  primerSystem: PrimerSystemType = 'tricomponent_calcita',
): void {
  tecnopoxiV11State.activeStage = stage;
  tecnopoxiV11State.primerSystem = primerSystem;
  tecnopoxiV11State.abHomogenized = false;
  tecnopoxiV11State.calcitaAddedPct = 0;
  tecnopoxiV11State.exothermicOverloadWarning = false;
  tecnopoxiV11State.potLifeRemainingSec = TECNOPOXI_POT_LIFE_SEC;
  tecnopoxiV11State.tapeRemovedWithinLimit = true;
}

export function calculateTecnopoxiBatchPlan(
  areaM2: number,
  stage: MixingStageType,
  outTarget: TecnopoxiBatchPlan = _tecnopoxiBatchPlanScratch,
): TecnopoxiBatchPlan {
  const safeArea = areaM2 > 0 ? areaM2 : 0;
  const yieldKgM2 =
    stage === 'primer' ? TECNOPOXI_PRIMER_YIELD_KG_M2 : TECNOPOXI_RESIN_YIELD_KG_M2;
  const totalKg = Math.round(safeArea * yieldKgM2 * 100) / 100;
  const batchCount = totalKg > 0 ? Math.max(1, Math.ceil(totalKg / TECNOPOXI_MAX_BATCH_KG)) : 1;
  const kgPerBatch = Math.min(
    TECNOPOXI_MAX_BATCH_KG,
    Math.round((totalKg / batchCount) * 100) / 100,
  );
  const resinAKg = Math.round(kgPerBatch * MIXING_RATIO_RESIN_FRACTION * 100) / 100;
  const hardenerBKg = Math.round((kgPerBatch - resinAKg) * 100) / 100;

  outTarget.areaM2 = safeArea;
  outTarget.stage = stage;
  outTarget.yieldKgM2 = yieldKgM2;
  outTarget.totalKg = totalKg;
  outTarget.batchCount = batchCount;
  outTarget.kgPerBatch = kgPerBatch;
  outTarget.resinAKg = resinAKg;
  outTarget.hardenerBKg = hardenerBKg;
  return outTarget;
}

export function checkExothermicBatchOverload(
  bucketTotalKg: number,
  mode: RealismMode,
): boolean {
  const overloaded = mode === 'real_job' && bucketTotalKg > TECNOPOXI_MAX_BATCH_KG;
  tecnopoxiV11State.exothermicOverloadWarning = overloaded;
  return overloaded;
}

export function canAddPrimerCalcita(state: TecnopoxiV11State = tecnopoxiV11State): boolean {
  return (
    state.activeStage === 'primer' &&
    state.primerSystem === 'tricomponent_calcita' &&
    state.abHomogenized
  );
}

export function isTapeRemovalWithinLimit(elapsedPrimerSec: number): boolean {
  const within = elapsedPrimerSec <= TECNOPOXI_TAPE_REMOVAL_LIMIT_SEC;
  tecnopoxiV11State.tapeRemovedWithinLimit = within;
  return within;
}
// #endregion TECNOPOXI_V1_1_PARAMS

// #region TECNOPOXI_V1_1_SECTOR_PREMIX
export type TecnopoxiSectorBucketStatus =
  | 'empty'
  | 'premixed_no_catalyst'
  | 'catalyzed_active'
  | 'applied'
  | 'overheated';

export interface TecnopoxiSectorBucket {
  sectorIndex: number;
  targetTotalKg: number;
  targetPartAKg: number;
  targetPartBKg: number;
  hasPartAAndPigment: boolean;
  hasCatalystB: boolean;
  potLifeRemainingSec: number;
  status: TecnopoxiSectorBucketStatus;
}

export interface TecnopoxiSectorPremixAlert {
  simultaneousCatalyzedCount: number;
  hasSimultaneousCatalystRisk: boolean;
  canSafelyWaitWithoutCatalyst: boolean;
}

export const TECNOPOXI_MAX_BUCKET_KG = 5.0;
export const TECNOPOXI_SECTOR_POT_LIFE_SEC = 1500; // 25 min apos adicionar Componente B

/**
 * Divide a massa total da obra em baldes por setor (maximo 5,0 kg cada),
 * preparados inicialmente apenas com Componente A + Pigmento (sem catalisador).
 */
export function buildTecnopoxiSectorBuckets(totalMassKg: number): TecnopoxiSectorBucket[] {
  const safeTotal = Math.max(0.1, totalMassKg);
  const sectorCount = Math.max(1, Math.ceil(safeTotal / TECNOPOXI_MAX_BUCKET_KG));
  const perBucketTotal = Number((safeTotal / sectorCount).toFixed(2));
  const perBucketA = Number(((perBucketTotal * 2) / 3).toFixed(2));
  const perBucketB = Number((perBucketTotal - perBucketA).toFixed(2));

  const buckets: TecnopoxiSectorBucket[] = [];
  for (let i = 0; i < sectorCount; i++) {
    buckets.push({
      sectorIndex: i + 1,
      targetTotalKg: perBucketTotal,
      targetPartAKg: perBucketA,
      targetPartBKg: perBucketB,
      hasPartAAndPigment: false,
      hasCatalystB: false,
      potLifeRemainingSec: TECNOPOXI_SECTOR_POT_LIFE_SEC,
      status: 'empty',
    });
  }
  return buckets;
}

/**
 * Marca o balde do setor como pre-misturado (Componente A + Pigmento, sem Componente B).
 * Sem catalisador, o timer de 25 min permanece pausado e a cor fica uniforme entre setores.
 */
export function markSectorPremixedNoCatalyst(bucket: TecnopoxiSectorBucket): void {
  if (bucket.hasCatalystB) return;
  bucket.hasPartAAndPigment = true;
  bucket.potLifeRemainingSec = TECNOPOXI_SECTOR_POT_LIFE_SEC;
  bucket.status = 'premixed_no_catalyst';
}

/**
 * Adiciona o Componente B (catalisador) somente no setor que vai ser aplicado agora,
 * iniciando o cronometro de pot life (25 min) exclusivamente para este balde.
 */
export function activateSectorCatalystB(bucket: TecnopoxiSectorBucket): boolean {
  if (!bucket.hasPartAAndPigment || bucket.hasCatalystB) return false;
  bucket.hasCatalystB = true;
  bucket.potLifeRemainingSec = TECNOPOXI_SECTOR_POT_LIFE_SEC;
  bucket.status = 'catalyzed_active';
  return true;
}

/**
 * Zero-GC: avalia risco de catalisar multiplos setores ao mesmo tempo (reacao exotermica / perda de pot life).
 */
export function evaluateSectorPremixAlert(
  buckets: readonly TecnopoxiSectorBucket[],
  out: TecnopoxiSectorPremixAlert
): TecnopoxiSectorPremixAlert {
  let catalyzedActive = 0;
  let waitingPremixed = 0;
  for (let i = 0; i < buckets.length; i++) {
    const st = buckets[i].status;
    if (st === 'catalyzed_active') catalyzedActive++;
    else if (st === 'premixed_no_catalyst') waitingPremixed++;
  }
  out.simultaneousCatalyzedCount = catalyzedActive;
  out.hasSimultaneousCatalystRisk = catalyzedActive > 1;
  out.canSafelyWaitWithoutCatalyst = waitingPremixed > 0 && catalyzedActive <= 1;
  return out;
}
// #endregion TECNOPOXI_V1_1_SECTOR_PREMIX
