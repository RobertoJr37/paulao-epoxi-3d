/**
 * Sistema modular de Colisão 3D, Drop Seguro (Anti-Sobreposição),
 * Física Leve de Esbarrão no Chão e Seleção Cíclica de Alvos Próximos.
 *
 * Módulo puro (sem dependência de DOM/WebGL) para execução determinística no loop
 * e validação unitária direta via Node (`tsx --test`).
 */

export interface Aabb2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CircleObstacle2D {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface RoomBounds2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface LooseFloorBumpSpec {
  /** Raio horizontal de ocupação (metros) */
  radius: number;
  /** Massa base (kg) quando vazio / peso padrão */
  baseMassKg: number;
  /** Atrito exponencial no piso (1/s) — maior = para mais rápido */
  floorFriction: number;
  /** Inclinação máxima segura ao caminhar devagar (radianos, sem tombar) */
  maxTiltRad: number;
  /** Se true, som procedural de balde plástico oco; se false, som de galão HDPE mais encorpado */
  isHollowPlastic: boolean;
  /** Elevação vertical (m) do pivô da base quando deitado a ~87° para não afundar no piso */
  sideLiftRadius?: number;
}

export interface LooseFloorBody {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  tiltX: number;
  tiltZ: number;
  tiltVelX: number;
  tiltVelZ: number;
  radius: number;
  massKg: number;
  floorFriction: number;
  maxTiltRad: number;
  isHollowPlastic: boolean;
  bumpCooldownSec: number;
  sideLiftRadius?: number;
  isToppled?: boolean;
  toppleDirX?: number;
  toppleDirZ?: number;
  toppleAngleRad?: number;
  toppleVelRad?: number;
  toppleBounceCount?: number;
  rollAngleRad?: number;
  rollVelRad?: number;
  yOffset?: number;
  /** Peso atual do conteúdo líquido/produto dentro do recipiente (kg). */
  contentsKg?: number;
  /** Nível atual de preenchimento do líquido (0.0 a 1.0). */
  fillRatio01?: number;
}

export interface LooseBumpEvent {
  id: string;
  intensity01: number;
  isHollowPlastic: boolean;
}

export interface PlayerMotion2D {
  x: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
}

export interface StepLooseFloorResult {
  bumpEvents: LooseBumpEvent[];
  playerPushbackX: number;
  playerPushbackZ: number;
  anyMoved: boolean;
}

/**
 * Raio de ocupação horizontal realista (m) para anti-sobreposição no chão e na bancada.
 */
export const ITEM_OCCUPANCY_RADIUS: Record<string, number> = {
  mixing_bucket: 0.22,
  bucket_2: 0.22,
  balde_resina: 0.18,
  catalyst_bottle: 0.16,
  drill_mixer: 0.20,
  aspirador: 0.28,
  pressure_washer: 0.26,
  spirit_level: 0.26,
  rodo_dentado: 0.24,
  rodo_nivelador: 0.24,
  rolo_quebra_bolhas: 0.24,
  desempenadeira: 0.16,
  espatula_acabamento: 0.14,
  orbital_sander: 0.17,
  soprador_termico: 0.16,
  laser_meter: 0.13,
  manual_tape: 0.13,
  rubber_mallet: 0.15,
  degreaser_bottle: 0.13,
  primer_gallon: 0.16,
  misturador_espiral: 0.16,
  digital_scale: 0.24,
  jobsite_radio: 0.16,
};

/**
 * Raio visual do anel diegético no chão / superfície para cada alvo selecionável.
 */
export const DIEGETIC_RING_RADIUS: Record<string, number> = {
  workbench: 0.96,
  pallet_gallons: 0.78,
  toolbox: 0.52,
  aspirador: 0.35,
  pressure_washer: 0.33,
  mixing_bucket: 0.29,
  bucket_2: 0.29,
  balde_resina: 0.25,
  catalyst_bottle: 0.23,
  primer_gallon: 0.22,
  drill_mixer: 0.27,
  spirit_level: 0.34,
  rodo_dentado: 0.28,
  rodo_nivelador: 0.28,
  rolo_quebra_bolhas: 0.28,
  rubber_mallet: 0.22,
  degreaser_bottle: 0.20,
  manual_tape: 0.20,
  laser_meter: 0.20,
};

/**
 * Especificação física para objetos soltos no chão que reagem ao esbarrão do Paulão.
 */
export const LOOSE_BUMP_SPECS: Record<string, LooseFloorBumpSpec> = {
  mixing_bucket: {
    radius: 0.21,
    baseMassKg: 1.15,
    floorFriction: 7.4,
    maxTiltRad: 0.22,
    isHollowPlastic: true,
    sideLiftRadius: 0.165,
  },
  bucket_2: {
    radius: 0.21,
    baseMassKg: 1.15,
    floorFriction: 7.4,
    maxTiltRad: 0.22,
    isHollowPlastic: true,
    sideLiftRadius: 0.165,
  },
  balde_resina: {
    radius: 0.18,
    baseMassKg: 9.5,
    floorFriction: 10.2,
    maxTiltRad: 0.13,
    isHollowPlastic: false,
    sideLiftRadius: 0.145,
  },
  catalyst_bottle: {
    radius: 0.16,
    baseMassKg: 4.8,
    floorFriction: 9.2,
    maxTiltRad: 0.16,
    isHollowPlastic: false,
    sideLiftRadius: 0.135,
  },
  primer_gallon: {
    radius: 0.16,
    baseMassKg: 3.8,
    floorFriction: 8.8,
    maxTiltRad: 0.17,
    isHollowPlastic: false,
    sideLiftRadius: 0.132,
  },
  degreaser_bottle: {
    radius: 0.12,
    baseMassKg: 1.4,
    floorFriction: 8.5,
    maxTiltRad: 0.19,
    isHollowPlastic: true,
    sideLiftRadius: 0.095,
  },
};

/** Ângulo alvo de tombamento lateral no chão (~87.1°, dentro da faixa 85°–90°) */
export const TOPPLE_REST_ANGLE_RAD = (87.1 * Math.PI) / 180;

/** Velocidade mínima do Paulão (m/s) para caracterizar esbarrão em velocidade de corrida que tomba o objeto */
export const RUNNING_TOPPLE_SPEED_THRESHOLD = 2.65;

/** Peso mínimo de conteúdo (kg) acima do qual baldes/galões se comportam como obstáculo pesado e estável */
export const HEAVY_OBSTACLE_WEIGHT_KG = 0.5;

/** Fração mínima de preenchimento (10%) acima da qual baldes/galões se comportam como obstáculo pesado e estável */
export const HEAVY_OBSTACLE_FILL_RATIO = 0.1;

/**
 * Retorna true quando o balde/galão está cheio ou contém produto suficiente
 * (pesoAtual > 0.5 kg OU nível de líquido > 10%) para se comportar como obstáculo pesado
 * e estável no piso — sem tombar, cair nem deslizar facilmente ao esbarrar no Paulão.
 * Somente quando vazio (pesoAtual <= 0.5 kg e nível <= 10%) pode tombar, inclinar ou rolar.
 */
export function isLooseBodyHeavyStable(
  body: Pick<LooseFloorBody, 'contentsKg' | 'fillRatio01'>
): boolean {
  const kg =
    typeof body.contentsKg === 'number' && Number.isFinite(body.contentsKg)
      ? Math.max(0, body.contentsKg)
      : 0;
  const fill =
    typeof body.fillRatio01 === 'number' && Number.isFinite(body.fillRatio01)
      ? Math.max(0, body.fillRatio01)
      : 0;
  return kg > HEAVY_OBSTACLE_WEIGHT_KG || fill > HEAVY_OBSTACLE_FILL_RATIO;
}

/**
 * Restaura instantaneamente um corpo solto para a posição em pé (rotation.x = 0, rotation.z = 0, yOffset = 0).
 */
export function resetLooseFloorBodyUpright(body: LooseFloorBody): void {
  body.vx = 0;
  body.vz = 0;
  body.tiltX = 0;
  body.tiltZ = 0;
  body.tiltVelX = 0;
  body.tiltVelZ = 0;
  body.isToppled = false;
  body.toppleAngleRad = 0;
  body.toppleVelRad = 0;
  body.toppleBounceCount = 0;
  body.rollAngleRad = 0;
  body.rollVelRad = 0;
  body.yOffset = 0;
}

export function getItemOccupancyRadius(itemId: string): number {
  return ITEM_OCCUPANCY_RADIUS[itemId] ?? 0.20;
}

export function getDiegeticRingRadius(itemId: string): number {
  return DIEGETIC_RING_RADIUS[itemId] ?? 0.26;
}

export function getEffectiveLooseBodyMass(itemId: string, extraContentsKg: number = 0): number {
  const spec = LOOSE_BUMP_SPECS[itemId];
  const base = spec ? spec.baseMassKg : 2.0;
  return Math.max(0.8, base + Math.max(0, extraContentsKg));
}

/**
 * Alterna ciclicamente para o próximo alvo quando há 2 ou mais objetos interativos ao alcance.
 */
export function cycleNearbyTargetId<T extends string>(
  candidateIds: readonly T[],
  currentId: T | null
): T | null {
  if (candidateIds.length === 0) return null;
  if (candidateIds.length === 1) return candidateIds[0];
  const idx = currentId ? candidateIds.indexOf(currentId) : -1;
  return candidateIds[(idx + 1) % candidateIds.length];
}

function clamp(v: number, min: number, max: number): number {
  if (min > max) return (min + max) * 0.5;
  return Math.max(min, Math.min(max, v));
}

export function circleIntersectsAabb2D(
  x: number,
  z: number,
  radius: number,
  box: Aabb2D
): boolean {
  const closestX = clamp(x, box.minX, box.maxX);
  const closestZ = clamp(z, box.minZ, box.maxZ);
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

/**
 * Empurra um círculo 2D para fora de um retângulo sólido (AABB) pelo menor caminho,
 * mantendo deslizamento suave ao longo das bordas.
 */
export function resolveCircleOutOfAabb2D(
  x: number,
  z: number,
  radius: number,
  box: Aabb2D
): { x: number; z: number; collided: boolean; nx: number; nz: number } {
  const closestX = clamp(x, box.minX, box.maxX);
  const closestZ = clamp(z, box.minZ, box.maxZ);
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z, collided: false, nx: 0, nz: 0 };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const nz = dz / dist;
    const push = radius - dist + 0.002;
    return { x: x + nx * push, z: z + nz * push, collided: true, nx, nz };
  }

  // Centro dentro do AABB: empurra pela face mais próxima
  const penLeft = Math.abs(x - box.minX);
  const penRight = Math.abs(box.maxX - x);
  const penBack = Math.abs(z - box.minZ);
  const penFront = Math.abs(box.maxZ - z);
  const minPen = Math.min(penLeft, penRight, penBack, penFront);

  if (minPen === penLeft) {
    return { x: box.minX - radius - 0.002, z, collided: true, nx: -1, nz: 0 };
  }
  if (minPen === penRight) {
    return { x: box.maxX + radius + 0.002, z, collided: true, nx: 1, nz: 0 };
  }
  if (minPen === penBack) {
    return { x, z: box.minZ - radius - 0.002, collided: true, nx: 0, nz: -1 };
  }
  return { x, z: box.maxZ + radius + 0.002, collided: true, nx: 0, nz: 1 };
}

export interface SafeFloorDropParams {
  desiredX: number;
  desiredZ: number;
  itemRadius: number;
  roomBounds?: RoomBounds2D;
  solidBoxes: readonly Aabb2D[];
  otherCircles: readonly CircleObstacle2D[];
  playerCircle?: { x: number; z: number; radius: number } | null;
  wallMargin?: number;
  itemGap?: number;
}

/**
 * Anti-Sobreposição no Chão (Drop Seguro):
 * Verifica colisão contra paredes, móveis, bancada, palete, carrinho e outros itens pousados.
 * Se a posição desejada estiver ocupada, desloca automaticamente para o espaço livre mais próximo
 * dentro do cômodo via busca espiral radial densa.
 */
export function findNearestFreeFloorPosition(params: SafeFloorDropParams): {
  x: number;
  z: number;
  shifted: boolean;
} {
  const {
    desiredX,
    desiredZ,
    itemRadius,
    roomBounds,
    solidBoxes,
    otherCircles,
    playerCircle = null,
    wallMargin = 0.08,
    itemGap = 0.06,
  } = params;

  const clampRoom = (cx: number, cz: number) => {
    if (!roomBounds) return { x: cx, z: cz };
    const pad = itemRadius + wallMargin;
    return {
      x: clamp(cx, roomBounds.minX + pad, roomBounds.maxX - pad),
      z: clamp(cz, roomBounds.minZ + pad, roomBounds.maxZ - pad),
    };
  };

  const isFree = (cx: number, cz: number, checkPlayer: boolean): boolean => {
    if (roomBounds) {
      const pad = itemRadius + wallMargin - 1e-4;
      if (
        cx < roomBounds.minX + pad ||
        cx > roomBounds.maxX - pad ||
        cz < roomBounds.minZ + pad ||
        cz > roomBounds.maxZ - pad
      ) {
        return false;
      }
    }

    const solidPad = itemRadius + 0.05;
    for (let i = 0; i < solidBoxes.length; i++) {
      if (circleIntersectsAabb2D(cx, cz, solidPad, solidBoxes[i])) {
        return false;
      }
    }

    for (let i = 0; i < otherCircles.length; i++) {
      const o = otherCircles[i];
      const minDist = itemRadius + o.radius + itemGap;
      const dx = cx - o.x;
      const dz = cz - o.z;
      if (dx * dx + dz * dz < minDist * minDist) {
        return false;
      }
    }

    if (checkPlayer && playerCircle) {
      const minPlayerDist = itemRadius + playerCircle.radius * 0.72;
      const dx = cx - playerCircle.x;
      const dz = cz - playerCircle.z;
      if (dx * dx + dz * dz < minPlayerDist * minPlayerDist) {
        return false;
      }
    }

    return true;
  };

  const initial = clampRoom(desiredX, desiredZ);
  if (isFree(initial.x, initial.z, true)) {
    const shifted = Math.hypot(initial.x - desiredX, initial.z - desiredZ) > 0.015;
    return { x: initial.x, z: initial.z, shifted };
  }

  // Busca espiral em anéis concêntricos crescentes ordenados pela menor distância real ao ponto desejado
  const ringRadii = [0.22, 0.36, 0.50, 0.66, 0.84, 1.04, 1.26, 1.50, 1.78, 2.10, 2.45];
  const angleSteps = 16;

  for (const requirePlayerClear of [true, false]) {
    let best: { x: number; z: number; distSq: number } | null = null;
    for (let rIdx = 0; rIdx < ringRadii.length; rIdx++) {
      const r = ringRadii[rIdx];
      const phaseOffset = (rIdx % 2) * (Math.PI / angleSteps);
      for (let a = 0; a < angleSteps; a++) {
        const theta = (a / angleSteps) * Math.PI * 2 + phaseOffset;
        const cand = clampRoom(initial.x + Math.cos(theta) * r, initial.z + Math.sin(theta) * r);
        if (!isFree(cand.x, cand.z, requirePlayerClear)) continue;
        const dSq = (cand.x - desiredX) ** 2 + (cand.z - desiredZ) ** 2;
        if (!best || dSq < best.distSq) {
          best = { x: cand.x, z: cand.z, distSq: dSq };
        }
      }
      if (best) {
        return { x: best.x, z: best.z, shifted: true };
      }
    }
  }

  // Fallback seguro: empurra para fora dos obstáculos sólidos e clamps do cômodo
  let fx = initial.x;
  let fz = initial.z;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < solidBoxes.length; i++) {
      const res = resolveCircleOutOfAabb2D(fx, fz, itemRadius + 0.05, solidBoxes[i]);
      fx = res.x;
      fz = res.z;
    }
    const clamped = clampRoom(fx, fz);
    fx = clamped.x;
    fz = clamped.z;
  }
  return { x: fx, z: fz, shifted: true };
}

export interface SafeBenchDropParams {
  desiredLocalX: number;
  desiredLocalZ: number;
  itemRadius: number;
  halfW: number;
  halfD: number;
  occupiedLocalCircles: readonly CircleObstacle2D[];
  itemGap?: number;
}

/**
 * Anti-Sobreposição sobre o Tampo da Bancada:
 * Procura a coordenada local livre mais próxima no tampo respeitando a balança digital
 * e todos os galões/baldes/ferramentas já apoiados. Retorna `null` se o tampo estiver cheio.
 */
export function findNearestFreeBenchPosition(
  params: SafeBenchDropParams
): { localX: number; localZ: number; shifted: boolean } | null {
  const {
    desiredLocalX,
    desiredLocalZ,
    itemRadius,
    halfW,
    halfD,
    occupiedLocalCircles,
    itemGap = 0.04,
  } = params;

  const minX = -halfW + itemRadius;
  const maxX = halfW - itemRadius;
  const minZ = -halfD + itemRadius;
  const maxZ = halfD - itemRadius;
  if (minX > maxX || minZ > maxZ) return null;

  const isFree = (lx: number, lz: number): boolean => {
    if (lx < minX - 1e-4 || lx > maxX + 1e-4 || lz < minZ - 1e-4 || lz > maxZ + 1e-4) {
      return false;
    }
    for (let i = 0; i < occupiedLocalCircles.length; i++) {
      const o = occupiedLocalCircles[i];
      const minDist = itemRadius + o.radius + itemGap;
      const dx = lx - o.x;
      const dz = lz - o.z;
      if (dx * dx + dz * dz < minDist * minDist) {
        return false;
      }
    }
    return true;
  };

  const initX = clamp(desiredLocalX, minX, maxX);
  const initZ = clamp(desiredLocalZ, minZ, maxZ);
  if (isFree(initX, initZ)) {
    return {
      localX: initX,
      localZ: initZ,
      shifted: Math.hypot(initX - desiredLocalX, initZ - desiredLocalZ) > 0.015,
    };
  }

  // Varre grade fina no tampo e escolhe o ponto livre mais próximo do desejado
  let best: { localX: number; localZ: number; distSq: number } | null = null;
  const stepsX = 17;
  const stepsZ = 7;
  for (let ix = 0; ix < stepsX; ix++) {
    const tx = ix / (stepsX - 1);
    const lx = minX + (maxX - minX) * tx;
    for (let iz = 0; iz < stepsZ; iz++) {
      const tz = iz / (stepsZ - 1);
      const lz = minZ + (maxZ - minZ) * tz;
      if (!isFree(lx, lz)) continue;
      const dSq = (lx - desiredLocalX) ** 2 + (lz - desiredLocalZ) ** 2;
      if (!best || dSq < best.distSq) {
        best = { localX: lx, localZ: lz, distSq: dSq };
      }
    }
  }

  if (!best) return null;
  return { localX: best.localX, localZ: best.localZ, shifted: true };
}

/**
 * Física Leve de Esbarrão no Chão:
 * - Quando o Paulão esbarra andando/correndo em baldes ou galões soltos no piso, aplica impulso
 *   proporcional à velocidade e inversamente proporcional à massa, gerando deslocamento curto
 *   com atrito/desaceleração realista e leve inclinação que retorna suavemente à vertical.
 * - Respeita rigorosamente paredes (roomBounds), obstáculos sólidos (bancada, palete, carrinho,
 *   móveis) e anti-sobreposição entre objetos soltos.
 * - Retorna pushback para o Paulão caso o objeto esteja encostado em parede/obstáculo sólido.
 */
export function stepLooseFloorPhysics(
  bodies: LooseFloorBody[],
  player: PlayerMotion2D,
  roomBounds: RoomBounds2D | undefined,
  solidBoxes: readonly Aabb2D[],
  dtRaw: number
): StepLooseFloorResult {
  const dt = clamp(dtRaw, 0.001, 0.05);
  const bumpEvents: LooseBumpEvent[] = [];
  let playerPushbackX = 0;
  let playerPushbackZ = 0;
  let anyMoved = false;

  const playerSpeed = Math.hypot(player.vx, player.vz);

  // 1. Contato do Paulão com cada objeto solto no chão
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (b.bumpCooldownSec > 0) {
      b.bumpCooldownSec = Math.max(0, b.bumpCooldownSec - dt);
    }

    const dx = b.x - player.x;
    const dz = b.z - player.z;
    const dist = Math.hypot(dx, dz);
    const minDist = player.radius + b.radius;

    if (dist < minDist) {
      let nx: number;
      let nz: number;
      if (dist > 1e-4) {
        nx = dx / dist;
        nz = dz / dist;
      } else if (playerSpeed > 0.1) {
        nx = player.vx / playerSpeed;
        nz = player.vz / playerSpeed;
      } else {
        nx = 1;
        nz = 0;
      }

      const overlap = minDist - dist;
      // Direção combinada: normal de contato + vetor de velocidade do Paulão
      let pushX = nx;
      let pushZ = nz;
      if (playerSpeed > 0.25) {
        const vnx = player.vx / playerSpeed;
        const vnz = player.vz / playerSpeed;
        const approach = Math.max(0, vnx * nx + vnz * nz);
        if (approach > 0.08) {
          pushX = nx * 0.68 + vnx * 0.32;
          pushZ = nz * 0.68 + vnz * 0.32;
          const plen = Math.hypot(pushX, pushZ) || 1;
          pushX /= plen;
          pushZ /= plen;
        }
      }

      const isHeavyStable = isLooseBodyHeavyStable(b);

      if (isHeavyStable) {
        // Balde/galão cheio ou com produto (> 0.5 kg ou > 10%):
        // comporta-se como obstáculo pesado e estável — NÃO tomba, NÃO cai e NÃO desliza;
        // apenas bloqueia suavemente o avanço do Paulão.
        if (b.isToppled || Math.abs(b.tiltX) > 1e-4 || Math.abs(b.tiltZ) > 1e-4) {
          resetLooseFloorBodyUpright(b);
          anyMoved = true;
        }
        b.vx = 0;
        b.vz = 0;
        playerPushbackX -= nx * overlap;
        playerPushbackZ -= nz * overlap;

        if (b.bumpCooldownSec <= 0 && playerSpeed >= 0.85) {
          const intensity01 = clamp((playerSpeed - 0.55) / 3.8, 0.16, 0.65);
          bumpEvents.push({
            id: b.id,
            intensity01,
            isHollowPlastic: false,
          });
          b.bumpCooldownSec = 0.34;
        }
        continue;
      }

      // Somente quando VAZIO (pesoAtual <= 0.5 kg e nível <= 10%):
      // pode inclinar, deslizar, tombar e rolar naturalmente ao esbarrar no Paulão.
      const effectiveEmptyMassKg = Math.min(b.massKg, 1.35);
      const massMobility = clamp(1.04 / Math.sqrt(Math.max(0.55, effectiveEmptyMassKg)), 0.72, 1.18);

      // Separação imediata suave para evitar clipping durante o esbarrão
      const bodySep = overlap * (0.68 + 0.28 * Math.min(1, massMobility));
      b.x += pushX * bodySep;
      b.z += pushZ * bodySep;
      anyMoved = true;

      // Impulso de velocidade proporcional à velocidade do Paulão (mais expressivo ao correr)
      if (playerSpeed >= 0.35) {
        const isRunningBump = playerSpeed >= RUNNING_TOPPLE_SPEED_THRESHOLD;
        const sprintBoost = isRunningBump ? 1.24 : 1.0;
        const impulseSpeed = clamp(playerSpeed * 0.92 * massMobility * sprintBoost, 0.32, 3.6);
        const curAlong = b.vx * pushX + b.vz * pushZ;
        if (curAlong < impulseSpeed) {
          const addSpeed = impulseSpeed - curAlong;
          b.vx += pushX * addSpeed;
          b.vz += pushZ * addSpeed;
        }

        if (isRunningBump) {
          // Tombamento físico realista (~85°–90°) na direção do impacto + quique e rolamento amortecido
          if (!b.isToppled) {
            b.isToppled = true;
            b.toppleDirX = pushX;
            b.toppleDirZ = pushZ;
            const initialTilt = Math.hypot(b.tiltX, b.tiltZ);
            b.toppleAngleRad = Math.max(b.toppleAngleRad ?? 0, initialTilt);
            b.toppleVelRad = Math.max(
              b.toppleVelRad ?? 0,
              6.2 + Math.min(3.6, (playerSpeed - RUNNING_TOPPLE_SPEED_THRESHOLD) * 1.45)
            );
            b.toppleBounceCount = 0;
            b.rollAngleRad = b.rollAngleRad ?? 0;
            b.rollVelRad = (b.rollVelRad ?? 0) + 2.1;
          } else {
            // Objeto já tombado no chão: aplica rolamento amortecido lateral ao ser chutado novamente
            b.rollVelRad = clamp((b.rollVelRad ?? 0) + 3.2 * massMobility, -6.0, 6.0);
          }
        } else if (!b.isToppled) {
          // Esbarrão leve caminhando: inclina naturalmente e retorna à vertical
          const tiltKick = clamp((impulseSpeed / 2.2) * b.maxTiltRad * 8.5, 0.35, 3.8);
          b.tiltVelX += pushZ * tiltKick;
          b.tiltVelZ -= pushX * tiltKick;
        }

        if (b.bumpCooldownSec <= 0 && playerSpeed >= 0.65) {
          const intensity01 = clamp((playerSpeed - 0.45) / 3.4, 0.18, 1.0);
          bumpEvents.push({
            id: b.id,
            intensity01,
            isHollowPlastic: b.isHollowPlastic,
          });
          b.bumpCooldownSec = 0.24;
        }
      }
    }
  }

  // 2. Integração de movimento + atrito exponencial no piso + tombamento/quique ou mola vertical
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (isLooseBodyHeavyStable(b)) {
      // Obstáculo pesado com produto permanece estável e em pé sem escorregar ou tombar
      if (
        b.isToppled ||
        Math.abs(b.tiltX) > 1e-4 ||
        Math.abs(b.tiltZ) > 1e-4 ||
        Math.abs(b.yOffset ?? 0) > 1e-4
      ) {
        resetLooseFloorBodyUpright(b);
        anyMoved = true;
      }
      b.vx = 0;
      b.vz = 0;
      continue;
    }

    const speed = Math.hypot(b.vx, b.vz);
    if (speed > 0.004) {
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const effectiveFriction = b.isToppled ? b.floorFriction * 0.78 : b.floorFriction;
      const damp = Math.exp(-effectiveFriction * dt);
      b.vx *= damp;
      b.vz *= damp;
      if (Math.hypot(b.vx, b.vz) < 0.012) {
        b.vx = 0;
        b.vz = 0;
      }
      anyMoved = true;
    } else {
      b.vx = 0;
      b.vz = 0;
    }

    if (b.isToppled) {
      const dirX = b.toppleDirX ?? 1;
      const dirZ = b.toppleDirZ ?? 0;
      let angle = b.toppleAngleRad ?? 0;
      let vel = b.toppleVelRad ?? 0;
      const bounces = b.toppleBounceCount ?? 0;

      // Torque gravitacional cresce conforme o centro de massa pende para o lado
      const gravityTorque = 15.5 * Math.sin(Math.max(0.22, angle));
      if (angle < TOPPLE_REST_ANGLE_RAD || Math.abs(vel) > 0.04) {
        vel += gravityTorque * dt;
        angle += vel * dt;

        if (angle >= TOPPLE_REST_ANGLE_RAD) {
          angle = TOPPLE_REST_ANGLE_RAD;
          if (vel > 0.72 && bounces < 2) {
            // Pequeno quique amortecido ao bater de lado no chão + som de impacto lateral
            vel = -vel * (bounces === 0 ? 0.34 : 0.18);
            b.toppleBounceCount = bounces + 1;
            b.rollVelRad =
              (b.rollVelRad ?? 0) + (bounces === 0 ? 2.45 : -1.15);
            if (bounces === 0) {
              bumpEvents.push({
                id: b.id,
                intensity01: clamp(Math.abs(vel) * 0.22, 0.24, 0.78),
                isHollowPlastic: b.isHollowPlastic,
              });
            }
          } else {
            vel = 0;
          }
        }
        anyMoved = true;
      } else {
        angle = TOPPLE_REST_ANGLE_RAD;
        vel = 0;
      }

      // Rolamento lateral amortecido enquanto o cilindro/galão repousa de lado no piso
      let rollAngle = b.rollAngleRad ?? 0;
      let rollVel = b.rollVelRad ?? 0;
      const rollSpringK = 26.0;
      const rollDamp = 6.2;
      rollVel += (-rollSpringK * rollAngle - rollDamp * rollVel) * dt;
      rollAngle = clamp(rollAngle + rollVel * dt, -0.28, 0.28);
      if (Math.abs(rollAngle) < 0.001 && Math.abs(rollVel) < 0.006) {
        rollAngle = 0;
        rollVel = 0;
      } else {
        anyMoved = true;
      }

      b.toppleAngleRad = angle;
      b.toppleVelRad = vel;
      b.rollAngleRad = rollAngle;
      b.rollVelRad = rollVel;

      const perpX = -dirZ;
      const perpZ = dirX;
      b.tiltX = dirZ * angle + perpZ * rollAngle;
      b.tiltZ = -dirX * angle - perpX * rollAngle;

      // Ajuste vertical (Y) proporcional ao seno do ângulo + leve quique para a lateral nunca afundar no piso
      const sideLiftR =
        b.sideLiftRadius ??
        LOOSE_BUMP_SPECS[b.id]?.sideLiftRadius ??
        b.radius * 0.76;
      const bounceLift =
        vel < 0
          ? Math.min(0.032, (TOPPLE_REST_ANGLE_RAD - angle) * 0.14 + Math.abs(vel) * 0.008)
          : 0;
      b.yOffset = sideLiftR * Math.sin(Math.min(Math.PI * 0.5, Math.max(0, angle))) + bounceLift;
    } else {
      // Mola sub-amortecida para inclinação leve que volta suavemente à vertical (0, 0)
      const springK = 52.0;
      const springDamp = 9.5;
      b.tiltVelX += (-springK * b.tiltX - springDamp * b.tiltVelX) * dt;
      b.tiltVelZ += (-springK * b.tiltZ - springDamp * b.tiltVelZ) * dt;
      b.tiltX = clamp(b.tiltX + b.tiltVelX * dt, -b.maxTiltRad, b.maxTiltRad);
      b.tiltZ = clamp(b.tiltZ + b.tiltVelZ * dt, -b.maxTiltRad, b.maxTiltRad);
      b.yOffset = 0;
      if (
        Math.abs(b.tiltX) < 0.0008 &&
        Math.abs(b.tiltZ) < 0.0008 &&
        Math.abs(b.tiltVelX) < 0.005 &&
        Math.abs(b.tiltVelZ) < 0.005
      ) {
        b.tiltX = 0;
        b.tiltZ = 0;
        b.tiltVelX = 0;
        b.tiltVelZ = 0;
      } else {
        anyMoved = true;
      }
    }
  }

  // 3 & 4. Solucionador iterativo (3 passadas): anti-sobreposição entre objetos soltos + paredes e obstáculos sólidos
  const pinnedToBoundary = new Array<boolean>(bodies.length).fill(false);

  const clampBodyToWorld = (b: LooseFloorBody, idx: number) => {
    let clamped = false;
    for (let s = 0; s < solidBoxes.length; s++) {
      const res = resolveCircleOutOfAabb2D(b.x, b.z, b.radius + 0.02, solidBoxes[s]);
      if (res.collided) {
        b.x = res.x;
        b.z = res.z;
        const vn = b.vx * res.nx + b.vz * res.nz;
        if (vn < 0) {
          b.vx -= 1.15 * vn * res.nx;
          b.vz -= 1.15 * vn * res.nz;
        }
        clamped = true;
        anyMoved = true;
      }
    }

    if (roomBounds) {
      const pad = b.radius + 0.06;
      const minX = roomBounds.minX + pad;
      const maxX = roomBounds.maxX - pad;
      const minZ = roomBounds.minZ + pad;
      const maxZ = roomBounds.maxZ - pad;
      if (b.x < minX) {
        b.x = minX;
        if (b.vx < 0) b.vx *= -0.18;
        clamped = true;
        anyMoved = true;
      } else if (b.x > maxX) {
        b.x = maxX;
        if (b.vx > 0) b.vx *= -0.18;
        clamped = true;
        anyMoved = true;
      }
      if (b.z < minZ) {
        b.z = minZ;
        if (b.vz < 0) b.vz *= -0.18;
        clamped = true;
        anyMoved = true;
      } else if (b.z > maxZ) {
        b.z = maxZ;
        if (b.vz > 0) b.vz *= -0.18;
        clamped = true;
        anyMoved = true;
      }
    }
    if (clamped) pinnedToBoundary[idx] = true;
  };

  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < bodies.length; i++) {
      clampBodyToWorld(bodies[i], i);
    }

    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = a.radius + b.radius + 0.02;
        if (dist < minDist) {
          const nx = dist > 1e-4 ? dx / dist : 1;
          const nz = dist > 1e-4 ? dz / dist : 0;
          const overlap = minDist - dist;
          const heavyA = isLooseBodyHeavyStable(a);
          const heavyB = isLooseBodyHeavyStable(b);
          const fixedA = pinnedToBoundary[i] || heavyA;
          const fixedB = pinnedToBoundary[j] || heavyB;
          const totalInvMass = 1 / a.massKg + 1 / b.massKg;
          let shareA = (1 / a.massKg) / totalInvMass;
          let shareB = (1 / b.massKg) / totalInvMass;
          if (fixedA && !fixedB) {
            shareA = 0;
            shareB = 1;
          } else if (fixedB && !fixedA) {
            shareA = 1;
            shareB = 0;
          } else if (heavyA && heavyB) {
            shareA = 0;
            shareB = 0;
          }

          a.x -= nx * overlap * shareA;
          a.z -= nz * overlap * shareA;
          b.x += nx * overlap * shareB;
          b.z += nz * overlap * shareB;

          if (pass === 0 && !(heavyA && heavyB)) {
            const relVn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
            if (relVn < 0) {
              const restitution = 0.28;
              const effInvMass = (heavyA ? 0 : 1 / a.massKg) + (heavyB ? 0 : 1 / b.massKg);
              if (effInvMass > 1e-6) {
                const jImp = (-(1 + restitution) * relVn) / effInvMass;
                if (!heavyA) {
                  a.vx -= (jImp / a.massKg) * nx;
                  a.vz -= (jImp / a.massKg) * nz;
                }
                if (!heavyB) {
                  b.vx += (jImp / b.massKg) * nx;
                  b.vz += (jImp / b.massKg) * nz;
                }
              }
            }
          }
          if (shareA > 0 || shareB > 0) {
            anyMoved = true;
          }
        }
      }
    }

    for (let i = 0; i < bodies.length; i++) {
      clampBodyToWorld(bodies[i], i);
    }
  }

  // 5. Se um objeto ficou prensado contra parede/obstáculo sólido, separa gentilmente o Paulão
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    const dx = player.x + playerPushbackX - b.x;
    const dz = player.z + playerPushbackZ - b.z;
    const dist = Math.hypot(dx, dz);
    const minDist = player.radius + b.radius - 0.01;
    if (dist < minDist) {
      const nx = dist > 1e-4 ? dx / dist : 0;
      const nz = dist > 1e-4 ? dz / dist : 1;
      const pen = minDist - dist;
      playerPushbackX += nx * pen;
      playerPushbackZ += nz * pen;
    }
  }

  return {
    bumpEvents,
    playerPushbackX,
    playerPushbackZ,
    anyMoved,
  };
}
