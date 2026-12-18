export type MixingRpmBand = 'slow' | 'ideal' | 'over';

export interface MixingFpCameraConfig {
  fov: number;
  near: number;
  camOffsetX: number;
  camOffsetY: number;
  camOffsetZ: number;
  targetOffsetX: number;
  targetOffsetY: number;
  targetOffsetZ: number;
}

/**
 * Enquadramento 100% diegético calibrado da Mistura 3D em 1ª Pessoa:
 * - FOV 45° com altura camOffsetY 1.57m, distância camOffsetZ 0.39m e alvo targetOffsetZ -0.40m
 * - Destaca intensamente o interior do balde + visor LCD 3D no topo do misturador
 * - Mantém os braços contínuos saindo pelas bordas inferiores com zero cortes
 */
export const MIXING_FP_CAMERA_CONFIG: MixingFpCameraConfig = {
  fov: 45,
  near: 0.03,
  camOffsetX: 0,
  camOffsetY: 1.57,
  camOffsetZ: 0.39,
  targetOffsetX: 0,
  targetOffsetY: 0.48,
  targetOffsetZ: -0.4,
};

export interface MixingLcdTheme {
  band: MixingRpmBand;
  blinkOn: boolean;
  bgHex: string;
  borderHex: string;
  rpmTextHex: string;
  timeTextHex: string;
}

export function getMixingRpmBand(rpmValue: number): MixingRpmBand {
  const safeRpm = Number.isFinite(rpmValue) ? Math.max(0, rpmValue) : 0;
  if (safeRpm > 550) return 'over';
  if (safeRpm >= 350) return 'ideal';
  return 'slow';
}

export function getMixingRpmLcdTheme(rpmValue: number, elapsedSec: number): MixingLcdTheme {
  const band = getMixingRpmBand(rpmValue);
  if (band === 'over') {
    const blinkOn = Math.floor(Math.max(0, elapsedSec) * 6) % 2 === 0;
    return {
      band,
      blinkOn,
      bgHex: blinkOn ? '#b91c1c' : '#450a0a',
      borderHex: blinkOn ? '#fca5a5' : '#ef4444',
      rpmTextHex: blinkOn ? '#ffffff' : '#fecaca',
      timeTextHex: blinkOn ? '#fee2e2' : '#fca5a5',
    };
  }
  if (band === 'ideal') {
    return {
      band,
      blinkOn: false,
      bgHex: '#052e16',
      borderHex: '#22c55e',
      rpmTextHex: '#4ade80',
      timeTextHex: '#bbf7d0',
    };
  }
  // Rotação lenta (< 350 RPM): azul/âmbar legível
  return {
    band,
    blinkOn: false,
    bgHex: '#0c2340',
    borderHex: '#38bdf8',
    rpmTextHex: '#fbbf24',
    timeTextHex: '#bae6fd',
  };
}

export function formatMixingLcdTime(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface ResinHomogenizationVisuals {
  blend01: number;
  unblended01: number;
  streakContrast: number;
  foamIntensity: number;
  isOverRpm: boolean;
}

export function computeResinHomogenizationVisuals(
  mixProgressPct: number,
  rpmValue: number,
  bubbleRate: number
): ResinHomogenizationVisuals {
  const blend01 = Math.min(1, Math.max(0, (Number.isFinite(mixProgressPct) ? mixProgressPct : 0) / 100));
  const unblended01 = Math.pow(Math.max(0, 1 - blend01), 0.85);
  const streakContrast = Math.min(1, Math.max(0, unblended01));
  const safeRpm = Math.max(0, Number.isFinite(rpmValue) ? rpmValue : 0);
  const isOverRpm = safeRpm > 550;
  const overRatio = isOverRpm ? Math.min(1, (safeRpm - 550) / 350) : 0;
  const bubbleNorm = Math.min(1, Math.max(0, (Number.isFinite(bubbleRate) ? bubbleRate : 0) / 28));
  const foamIntensity = Math.min(1, Math.max(overRatio * 0.92, bubbleNorm * 0.85));
  return {
    blend01,
    unblended01,
    streakContrast,
    foamIntensity,
    isOverRpm,
  };
}

export interface DrillMotorAudioParams {
  baseFreq: number;
  harmonicFreq: number;
  filterFreq: number;
  filterQ: number;
  gain: number;
}

export function computeDrillMotorAudioParams(rpmValue: number): DrillMotorAudioParams {
  const clampedRpm = Math.min(900, Math.max(0, Number.isFinite(rpmValue) ? rpmValue : 0));
  const rpmNorm = clampedRpm / 900;
  const overRatio = clampedRpm > 550 ? Math.min(1, (clampedRpm - 550) / 350) : 0;

  // Acima de 550 RPM o motor ganha timbre bem mais agudo e tenso (alerta sonoro de excesso de rotação)
  const baseFreq = 68 + rpmNorm * 310 + overRatio * 270;
  const harmonicFreq = baseFreq * (2.02 + overRatio * 0.68);
  const filterFreq = 520 + rpmNorm * 420 + overRatio * 1050;
  const filterQ = 1.4 + overRatio * 1.6;
  const gain = 0.02 + rpmNorm * 0.062 + overRatio * 0.018;

  return {
    baseFreq,
    harmonicFreq,
    filterFreq,
    filterQ,
    gain,
  };
}

export type BucketEdgeKey = 'norte' | 'sul' | 'leste' | 'oeste';

export function detectNewlyScrapedEdges(
  prev: Record<BucketEdgeKey, boolean>,
  next: Record<BucketEdgeKey, boolean>
): BucketEdgeKey[] {
  const keys: BucketEdgeKey[] = ['norte', 'sul', 'leste', 'oeste'];
  const newlyCleaned: BucketEdgeKey[] = [];
  for (const key of keys) {
    if (!prev[key] && next[key]) {
      newlyCleaned.push(key);
    }
  }
  return newlyCleaned;
}
