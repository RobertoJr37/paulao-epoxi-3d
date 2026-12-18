export type WindowLeafSide = 'left' | 'right';

export interface BodyLocalPlanarSpeeds {
  forwardDot: number;
  rightDot: number;
  planarSpeed: number;
}

export interface TargetLocomotionGaitWeights {
  forwardWeight: number;
  reverseWeight: number;
  sideStepWeight: number;
  isReverseDominant: boolean;
  isSideStepDominant: boolean;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Projeta o deslocamento real no piso (deltaX, deltaZ) sobre a frente e a direita
 * da orientação atual do corpo do Paulão (yaw = 0 aponta para +Z em Three.js).
 */
export function computeBodyLocalPlanarSpeeds(
  deltaX: number,
  deltaZ: number,
  dt: number,
  bodyYawRad: number
): BodyLocalPlanarSpeeds {
  if (!(dt > 1e-5)) {
    return { forwardDot: 0, rightDot: 0, planarSpeed: 0 };
  }
  const vx = deltaX / dt;
  const vz = deltaZ / dt;
  const sinYaw = Math.sin(bodyYawRad);
  const cosYaw = Math.cos(bodyYawRad);

  // Frente do corpo: (sinYaw, cosYaw); Direita do corpo (forward x up): (-cosYaw, sinYaw)
  const forwardDot = vx * sinYaw + vz * cosYaw;
  const rightDot = -vx * cosYaw + vz * sinYaw;
  const planarSpeed = Math.hypot(forwardDot, rightDot);

  return { forwardDot, rightDot, planarSpeed };
}

/**
 * Calcula pesos alvo [0..1] para caminhada frontal, marcha à ré (forwardDot < -0.2)
 * e passo lateral dedicado (|rightDot| > |forwardDot|) com transição suave em diagonais.
 */
export function computeTargetLocomotionWeights(
  forwardDot: number,
  rightDot: number,
  isAdvancing: boolean,
  isStrafeMode: boolean = false
): TargetLocomotionGaitWeights {
  const planarSpeed = Math.hypot(forwardDot, rightDot);
  if (!isAdvancing || planarSpeed <= 0.035) {
    return {
      forwardWeight: 0,
      reverseWeight: 0,
      sideStepWeight: 0,
      isReverseDominant: false,
      isSideStepDominant: false,
    };
  }

  const absFwd = Math.abs(forwardDot);
  const absRight = Math.abs(rightDot);
  const latRatio = absRight / (planarSpeed + 1e-5);

  const isPureForwardOrReverse = absFwd > absRight * 1.4 && (!isStrafeMode || absRight < 0.03);
  const isSideStepDominant = !isPureForwardOrReverse && (isStrafeMode || absRight > absFwd * 0.6) && absRight > 0.025;
  const isReverseDominant = !isSideStepDominant && forwardDot < -0.15;

  const sideStepWeight = isSideStepDominant
    ? smoothstep01(0.18, 0.68, latRatio)
    : 0;

  const remaining = Math.max(0, 1 - sideStepWeight);
  const reverseFactor =
    !isSideStepDominant && forwardDot < -0.15 ? 1 : forwardDot < -0.05 ? smoothstep01(-0.05, -0.15, forwardDot) : 0;

  return {
    forwardWeight: remaining * (1 - reverseFactor),
    reverseWeight: remaining * reverseFactor,
    sideStepWeight,
    isReverseDominant,
    isSideStepDominant,
  };
}

/**
 * Seleciona qual folha da janela ('left' | 'right') deve responder à interação:
 * prioriza a folha diretamente mirada pela câmera e usa a maçaneta mais próxima como fallback.
 */
export function resolveTargetedWindowLeaf(params: {
  aimedLeaf?: WindowLeafSide | null;
  playerPos?: { x: number; z: number } | null;
  leftHandlePos: { x: number; z: number };
  rightHandlePos: { x: number; z: number };
}): WindowLeafSide {
  if (params.aimedLeaf === 'left' || params.aimedLeaf === 'right') {
    return params.aimedLeaf;
  }
  if (!params.playerPos) {
    return 'left';
  }
  const distLeft = Math.hypot(
    params.playerPos.x - params.leftHandlePos.x,
    params.playerPos.z - params.leftHandlePos.z
  );
  const distRight = Math.hypot(
    params.playerPos.x - params.rightHandlePos.x,
    params.playerPos.z - params.rightHandlePos.z
  );
  return distRight < distLeft ? 'right' : 'left';
}

export interface ArchHandleBlendInput {
  phase: 'active' | 'releasing' | 'idle';
  elapsedSec: number;
  releaseElapsedSec: number;
  blendInSec?: number;
  blendOutSec?: number;
}

/**
 * Curva suave de entrada (~0.12s) e saída (~0.18s) para a IK da mão direita nos puxadores.
 */
export function computeArchHandleIkBlend(input: ArchHandleBlendInput): number {
  const blendInSec = Math.max(0.01, input.blendInSec ?? 0.12);
  const blendOutSec = Math.max(0.01, input.blendOutSec ?? 0.18);
  if (input.phase === 'idle') return 0;
  const inWeight = smoothstep01(0, blendInSec, Math.max(0, input.elapsedSec));
  if (input.phase === 'active') {
    return inWeight;
  }
  const outFade = 1 - smoothstep01(0, blendOutSec, Math.max(0, input.releaseElapsedSec));
  return clamp01(inWeight * outFade);
}

export interface AssistedWindowStepInput {
  isWindowAction: boolean;
  hasManualInput: boolean;
  handleDeltaX: number;
  handleDeltaZ: number;
  trackDirX: number;
  trackDirZ: number;
  stepRatio?: number;
}

/**
 * Deslocamento lateral curto sincronizado EXCLUSIVO para a janela de 2 folhas:
 * - Retorna { dx: 0, dz: 0 } para porta de correr (isWindowAction === false)
 * - Cancela imediatamente (0, 0) quando o jogador aplica comando manual (WASD / analógico esquerdo)
 * - Projeta exclusivamente sobre a direção paralela ao trilho da janela
 */
export function computeAssistedWindowSideStepDelta(
  input: AssistedWindowStepInput
): { dx: number; dz: number } {
  if (!input.isWindowAction || input.hasManualInput) {
    return { dx: 0, dz: 0 };
  }
  const trackLen = Math.hypot(input.trackDirX, input.trackDirZ);
  if (trackLen < 1e-5) {
    return { dx: 0, dz: 0 };
  }
  const tx = input.trackDirX / trackLen;
  const tz = input.trackDirZ / trackLen;
  const proj = input.handleDeltaX * tx + input.handleDeltaZ * tz;
  const ratio = Math.max(0, Math.min(1, input.stepRatio ?? 0.42));
  const scaled = proj * ratio;
  return {
    dx: tx * scaled,
    dz: tz * scaled,
  };
}

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * Solver analítico de IK de 2 ossos (ombro -> cotovelo -> punho) pela lei dos cossenos,
 * com projeção ortogonal do pole vector e clamp físico em [minReach, maxReach] para zero deformação.
 */
export function solveAnalyticalTwoBonePositions(params: {
  shoulderPos: Vec3Like;
  targetPos: Vec3Like;
  upperLen: number;
  lowerLen: number;
  poleDir: Vec3Like;
}): {
  elbowPos: Vec3Like;
  clampedWristPos: Vec3Like;
  reachedDistance: number;
} | null {
  const l1 = Math.max(0.05, params.upperLen);
  const l2 = Math.max(0.05, params.lowerLen);
  const toX = params.targetPos.x - params.shoulderPos.x;
  const toY = params.targetPos.y - params.shoulderPos.y;
  const toZ = params.targetPos.z - params.shoulderPos.z;
  const rawDist = Math.hypot(toX, toY, toZ);
  if (rawDist < 1e-4) return null;

  const dirX = toX / rawDist;
  const dirY = toY / rawDist;
  const dirZ = toZ / rawDist;

  const minReach = Math.abs(l1 - l2) + 0.02;
  const maxReach = (l1 + l2) * 0.988;
  const d = Math.max(minReach, Math.min(maxReach, rawDist));

  const cosAlpha = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  const poleDot = params.poleDir.x * dirX + params.poleDir.y * dirY + params.poleDir.z * dirZ;
  let px = params.poleDir.x - poleDot * dirX;
  let py = params.poleDir.y - poleDot * dirY;
  let pz = params.poleDir.z - poleDot * dirZ;
  let poleLen = Math.hypot(px, py, pz);
  if (poleLen < 1e-5) {
    px = 0;
    py = -1;
    pz = 0;
    const fbDot = py * dirY;
    px -= fbDot * dirX;
    py -= fbDot * dirY;
    pz -= fbDot * dirZ;
    poleLen = Math.hypot(px, py, pz);
    if (poleLen < 1e-5) {
      px = 1;
      py = 0;
      pz = 0;
      poleLen = 1;
    }
  }
  px /= poleLen;
  py /= poleLen;
  pz /= poleLen;

  return {
    elbowPos: {
      x: params.shoulderPos.x + dirX * (l1 * cosAlpha) + px * (l1 * sinAlpha),
      y: params.shoulderPos.y + dirY * (l1 * cosAlpha) + py * (l1 * sinAlpha),
      z: params.shoulderPos.z + dirZ * (l1 * cosAlpha) + pz * (l1 * sinAlpha),
    },
    clampedWristPos: {
      x: params.shoulderPos.x + dirX * d,
      y: params.shoulderPos.y + dirY * d,
      z: params.shoulderPos.z + dirZ * d,
    },
    reachedDistance: d,
  };
}

