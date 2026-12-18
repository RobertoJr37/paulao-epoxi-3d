import type { EnvironmentId } from '../types.ts';

export const CERAMIC_CANVAS_SIZE = 1024;
export const CERAMIC_GRID_COUNT = 6;
export const CERAMIC_CELL_PX = CERAMIC_CANVAS_SIZE / CERAMIC_GRID_COUNT;
// Rejunte fino e natural (~2.4px em 1024px) no lugar das linhas grossas pretas antigas
export const CERAMIC_GROUT_PX = 2.4;
export const CERAMIC_TILE_PX = CERAMIC_CELL_PX - CERAMIC_GROUT_PX;
export const CERAMIC_REPEAT = 3.5;

// Paleta base: Cerâmica Bege Claro / Creme Clássico Residencial (calibrada para ACES Filmic)
export const CERAMIC_BASE_RGB = { r: 206, g: 193, b: 173 } as const;
// Rejunte fino em cinza/bege encardido (tom sobre tom com a cerâmica)
export const CERAMIC_GROUT_RGB = { r: 146, g: 136, b: 122 } as const;

// Contraste PBR de rugosidade (0..255 -> 0.0..1.0 em espaço linear)
// Cerâmica intacta acetinada: 0.45–0.55 (115..140)
// Rejunte, poeira e trincas totalmente foscos: ~0.95 (242)
export const CERAMIC_INTACT_ROUGHNESS_MIN = 0.45;
export const CERAMIC_INTACT_ROUGHNESS_MAX = 0.55;
export const CERAMIC_MATTE_FEATURE_ROUGHNESS = 0.95;

export interface AngularCrackPath {
  points: Array<{ x: number; y: number }>;
  width: number;
}

export interface DryPlasterPatch {
  x: number;
  y: number;
  alpha: number;
  warmTint: number;
  lobes: Array<{
    dx: number;
    dy: number;
    rx: number;
    ry: number;
    rot: number;
  }>;
}

export interface RealisticCeramicTile {
  gx: number;
  gy: number;
  px: number;
  py: number;
  r: number;
  g: number;
  b: number;
  /** Fator de variação tonal relativa em relação à base (ex: 0.96..1.04 => ±3%..5%) */
  toneScale: number;
  /** Rugosidade linear da peça intacta (0.45..0.55) */
  intactRoughness: number;
  /** Altura base no mapa de relevo (224..238) */
  baseHeight: number;
  /** Sutil variação de orientação do gradiente acetinado */
  gradOffsetX: number;
  /** Leve encardimento apenas rente ao rejunte (muito sutil, tom sobre tom) */
  edgeDustStrength: number;
  /** Trincas finas e angulares presentes apenas em 10%–15% das peças */
  cracks: AngularCrackPath[];
  /** Micro-riscos quase imperceptíveis de uso residencial */
  microScratches: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    width: number;
    light: boolean;
  }>;
}

export interface SubtleDustVeil {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  alpha: number;
}

export interface RealisticCeramicLayout {
  tiles: RealisticCeramicTile[];
  crackedTileCount: number;
  crackedTileRatio: number;
  dustVeils: SubtleDustVeil[];
  seamContinuations: AngularCrackPath[];
  dryPlasterPatches: DryPlasterPatch[];
}

export type ClosedInteriorRoomId = 'living_room' | 'kitchen' | 'bathroom' | 'school';
export type ClosedRoomEnvId = ClosedInteriorRoomId;
export type WallSide = 'back' | 'right' | 'left';

export interface WindowArchitectureSpec {
  wall: WallSide;
  /** Coordenada ao longo da parede (X na parede back; Z nas paredes left/right) */
  alongCoord: number;
  centerY: number;
  width: number;
  height: number;
  paneCols: number;
  paneRows: number;
  /** Alcance da projeção suave de claridade no piso a partir da parede */
  lightPoolDepth: number;
  lightPoolWidth: number;
  lightPoolOpacity: number;
}

export interface DoorArchitectureSpec {
  wall: WallSide;
  /** Coordenada ao longo da parede (X na parede back; Z nas paredes left/right) */
  alongCoord: number;
  width: number;
  height: number;
  hingeSide: 'left' | 'right';
}

export interface BaseboardWallSegment {
  wall: WallSide;
  start: number;
  end: number;
}

export interface ClosedRoomArchitectureSpec {
  envId: ClosedInteriorRoomId;
  roomWidth: number;
  roomDepth: number;
  roomHeight: number;
  /** Se verdadeiro, garante uma parede esquerda FrontSide para fechar o cômodo e gerar reflexo */
  ensureLeftWall: boolean;
  leftWallColorHex: number;
  leftWallRoughness: number;
  window: WindowArchitectureSpec;
  door: DoorArchitectureSpec;
  baseboardHeight: number;
  baseboardColorHex: number;
  /** Posição e alvo coerentes da luz direcional natural entrando pela janela */
  daylightPos: { x: number; y: number; z: number };
  daylightTarget: { x: number; y: number; z: number };
  daylightColorHex: number;
  daylightIntensity: number;
}

function createDeterministicRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildFineAngularCrack(
  rand: () => number,
  px: number,
  py: number,
  tileSize: number
): { paths: AngularCrackPath[]; seamContinuations: AngularCrackPath[] } {
  const paths: AngularCrackPath[] = [];
  const seamContinuations: AngularCrackPath[] = [];
  const edge = Math.floor(rand() * 4);
  let curX: number;
  let curY: number;
  let angle: number;

  // Origina exatamente na borda do rejunte para que a fissura nunca pareça "flutuando" na peça
  if (edge === 0) {
    curX = px + tileSize * (0.2 + rand() * 0.6);
    curY = py - 0.5;
    angle = Math.PI * (0.34 + rand() * 0.32);
  } else if (edge === 1) {
    curX = px + tileSize * (0.2 + rand() * 0.6);
    curY = py + tileSize + 0.5;
    angle = -Math.PI * (0.34 + rand() * 0.32);
  } else if (edge === 2) {
    curX = px - 0.5;
    curY = py + tileSize * (0.2 + rand() * 0.6);
    angle = (rand() - 0.5) * 0.62;
  } else {
    curX = px + tileSize + 0.5;
    curY = py + tileSize * (0.2 + rand() * 0.6);
    angle = Math.PI + (rand() - 0.5) * 0.62;
  }

  const startX = curX;
  const startY = curY;
  const startAngle = angle;

  // Continuação cruzando a linha do rejunte para o azulejo vizinho em ângulo defletido (±20°–42°)
  const deflectSign = rand() < 0.5 ? -1 : 1;
  const deflectRad = 0.35 + rand() * 0.38;
  let crossAngle = startAngle + Math.PI + deflectSign * deflectRad;
  let cx = startX;
  let cy = startY;
  const crossPts: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];
  const crossSegs = 2 + Math.floor(rand() * 3);
  for (let c = 0; c < crossSegs; c++) {
    crossAngle += (rand() - 0.5) * 0.32;
    const cStep = tileSize * (0.11 + rand() * 0.08);
    cx += Math.cos(crossAngle) * cStep;
    cy += Math.sin(crossAngle) * cStep;
    crossPts.push({ x: cx, y: cy });
  }
  seamContinuations.push({
    points: crossPts,
    width: 0.78 + rand() * 0.24,
  });

  // Traço fino e angular principal dentro da placa (segmentos retos com quebras secas)
  const mainPoints: Array<{ x: number; y: number }> = [{ x: curX, y: curY }];
  const segCount = 5 + Math.floor(rand() * 4);
  const baseStep = tileSize * (0.12 + rand() * 0.05);

  for (let i = 0; i < segCount; i++) {
    const turnDir = rand() < 0.5 ? -1 : 1;
    angle += turnDir * (0.14 + rand() * 0.34);
    const step = baseStep * (0.68 + rand() * 0.65);
    const rawNx = curX + Math.cos(angle) * step;
    const rawNy = curY + Math.sin(angle) * step;
    const hitEdge =
      i > 1 &&
      (rawNx <= px + 0.5 ||
        rawNx >= px + tileSize - 0.5 ||
        rawNy <= py + 0.5 ||
        rawNy >= py + tileSize - 0.5);

    const nx = clampVal(rawNx, px - 0.5, px + tileSize + 0.5);
    const ny = clampVal(rawNy, py - 0.5, py + tileSize + 0.5);
    mainPoints.push({ x: nx, y: ny });

    // Ocasional bifurcação curta e fina em ângulo agudo
    if (i === 2 && rand() < 0.65 && paths.length < 2) {
      let bAngle = angle + (rand() < 0.5 ? 1 : -1) * (0.48 + rand() * 0.42);
      let bx = nx;
      let by = ny;
      const bPts: Array<{ x: number; y: number }> = [{ x: bx, y: by }];
      for (let b = 0; b < 3; b++) {
        bAngle += (rand() - 0.5) * 0.36;
        const bStep = 10 + rand() * 14;
        bx = clampVal(bx + Math.cos(bAngle) * bStep, px + 1.0, px + tileSize - 1.0);
        by = clampVal(by + Math.sin(bAngle) * bStep, py + 1.0, py + tileSize - 1.0);
        bPts.push({ x: bx, y: by });
      }
      paths.push({ points: bPts, width: 0.68 + rand() * 0.22 });
    }

    curX = nx;
    curY = ny;
    if (hitEdge) {
      // Ao alcançar o rejunte oposto, continua de leve no azulejo seguinte em ângulo desviado
      let exitAngle = angle + (rand() < 0.5 ? 1 : -1) * (0.34 + rand() * 0.32);
      let ex = nx;
      let ey = ny;
      const exitPts: Array<{ x: number; y: number }> = [{ x: ex, y: ey }];
      for (let e = 0; e < 2; e++) {
        exitAngle += (rand() - 0.5) * 0.28;
        const eStep = tileSize * (0.10 + rand() * 0.07);
        ex += Math.cos(exitAngle) * eStep;
        ey += Math.sin(exitAngle) * eStep;
        exitPts.push({ x: ex, y: ey });
      }
      seamContinuations.push({
        points: exitPts,
        width: 0.72 + rand() * 0.22,
      });
      break;
    }
  }

  paths.unshift({
    points: mainPoints,
    width: 0.96 + rand() * 0.28,
  });

  return { paths, seamContinuations };
}

let cachedRealisticCeramicLayout: RealisticCeramicLayout | null = null;

/**
 * Gera o layout determinístico da cerâmica bege/creme antiga:
 * - Variação tonal sutil de ~3% a 5% entre peças (sem aspecto artificial)
 * - Trincas finas e angulares concentradas em exatamente 5 de 36 peças (13.9%, dentro da faixa 10%–15%),
 *   com origem/término no rejunte, continuação defletida na placa vizinha e relevo real
 * - Poeira difusa e manchas secas de poeira/gesso foscas integradas ao PBR
 * - Roughness linear da cerâmica intacta em 0.45–0.55
 */
export function generateRealisticCeramicLayout(): RealisticCeramicLayout {
  if (cachedRealisticCeramicLayout) return cachedRealisticCeramicLayout;

  const rand = createDeterministicRng(52913);
  const totalTiles = CERAMIC_GRID_COUNT * CERAMIC_GRID_COUNT; // 36

  // Exatamente 5 peças bem distribuídas na grade 6x6 (5/36 = 13.89%, dentro de 10%–15%)
  const crackedTileIndices = new Set<number>([
    0 * CERAMIC_GRID_COUNT + 2,
    1 * CERAMIC_GRID_COUNT + 5,
    3 * CERAMIC_GRID_COUNT + 1,
    4 * CERAMIC_GRID_COUNT + 4,
    5 * CERAMIC_GRID_COUNT + 2,
  ]);

  const tiles: RealisticCeramicTile[] = [];
  const seamContinuations: AngularCrackPath[] = [];

  for (let gx = 0; gx < CERAMIC_GRID_COUNT; gx++) {
    for (let gy = 0; gy < CERAMIC_GRID_COUNT; gy++) {
      const idx = gx * CERAMIC_GRID_COUNT + gy;
      const px = gx * CERAMIC_CELL_PX + CERAMIC_GROUT_PX * 0.5;
      const py = gy * CERAMIC_CELL_PX + CERAMIC_GROUT_PX * 0.5;

      // Variação natural de tonalidade entre placas: ~3% a 5% (0.955 .. 1.045)
      const sign = rand() < 0.5 ? -1 : 1;
      const mag = 0.012 + rand() * 0.034; // até ±4.6%
      const toneScale = 1.0 + sign * mag;
      const warmTint = (rand() - 0.5) * 4.5;

      const r = Math.round(clampVal(CERAMIC_BASE_RGB.r * toneScale + warmTint * 0.55, 182, 224));
      const g = Math.round(clampVal(CERAMIC_BASE_RGB.g * toneScale + warmTint * 0.22, 170, 212));
      const b = Math.round(clampVal(CERAMIC_BASE_RGB.b * toneScale - warmTint * 0.45, 152, 194));

      const intactRoughness = Number(
        (
          CERAMIC_INTACT_ROUGHNESS_MIN +
          rand() * (CERAMIC_INTACT_ROUGHNESS_MAX - CERAMIC_INTACT_ROUGHNESS_MIN)
        ).toFixed(3)
      );

      let cracks: AngularCrackPath[] = [];
      if (crackedTileIndices.has(idx)) {
        const crackData = buildFineAngularCrack(rand, px, py, CERAMIC_TILE_PX);
        cracks = crackData.paths;
        seamContinuations.push(...crackData.seamContinuations);
      }

      // Apenas 1–2 micro-riscos muito discretos por peça
      const microScratches: RealisticCeramicTile['microScratches'] = [];
      const scratchCount = 1 + Math.floor(rand() * 2);
      for (let s = 0; s < scratchCount; s++) {
        const x1 = px + 10 + rand() * (CERAMIC_TILE_PX - 20);
        const y1 = py + 10 + rand() * (CERAMIC_TILE_PX - 20);
        const ang = rand() * Math.PI * 2;
        const len = 10 + rand() * 26;
        microScratches.push({
          x1,
          y1,
          x2: clampVal(x1 + Math.cos(ang) * len, px + 4, px + CERAMIC_TILE_PX - 4),
          y2: clampVal(y1 + Math.sin(ang) * len, py + 4, py + CERAMIC_TILE_PX - 4),
          width: 0.45 + rand() * 0.35,
          light: s % 2 === 0,
        });
      }

      tiles.push({
        gx,
        gy,
        px,
        py,
        r,
        g,
        b,
        toneScale: Number(toneScale.toFixed(4)),
        intactRoughness,
        baseHeight: Math.round(228 + (rand() - 0.5) * 8),
        gradOffsetX: (rand() - 0.5) * 28,
        edgeDustStrength: 0.06 + rand() * 0.05,
        cracks,
        microScratches,
      });
    }
  }

  // Poeira difusa bem leve (véus amplos de baixíssima opacidade atravessando peças, sem círculos marcados)
  const dustVeils: SubtleDustVeil[] = [];
  for (let i = 0; i < 6; i++) {
    dustVeils.push({
      x: rand() * CERAMIC_CANVAS_SIZE,
      y: rand() * CERAMIC_CANVAS_SIZE,
      rx: 145 + rand() * 140,
      ry: 90 + rand() * 110,
      rot: rand() * Math.PI,
      alpha: 0.045 + rand() * 0.04,
    });
  }

  // Manchas secas sutis de poeira/gesso (bege-claro/acinzentado muito fosco, bordas em degradê suave)
  const dryPlasterPatches: DryPlasterPatch[] = [];
  for (let i = 0; i < 6; i++) {
    const baseRx = 42 + rand() * 48;
    const lobes: DryPlasterPatch['lobes'] = [];
    const lobeCount = 4 + (i % 2);
    for (let l = 0; l < lobeCount; l++) {
      const a = (l / lobeCount) * Math.PI * 2 + rand() * 0.8;
      const dist = baseRx * (0.18 + rand() * 0.42);
      lobes.push({
        dx: Math.cos(a) * dist,
        dy: Math.sin(a) * dist,
        rx: baseRx * (0.45 + rand() * 0.5),
        ry: baseRx * (0.3 + rand() * 0.38),
        rot: rand() * Math.PI,
      });
    }
    dryPlasterPatches.push({
      x: (0.12 + rand() * 0.76) * CERAMIC_CANVAS_SIZE,
      y: (0.12 + rand() * 0.76) * CERAMIC_CANVAS_SIZE,
      alpha: 0.16 + rand() * 0.11,
      warmTint: rand(),
      lobes,
    });
  }

  const crackedTileCount = tiles.filter((t) => t.cracks.length > 0).length;
  cachedRealisticCeramicLayout = {
    tiles,
    crackedTileCount,
    crackedTileRatio: crackedTileCount / totalTiles,
    dustVeils,
    seamContinuations,
    dryPlasterPatches,
  };
  return cachedRealisticCeramicLayout;
}

/**
 * Quantidade localizada de manchas reais de gordura/óleo no piso (em coordenadas de mundo).
 * Mantida propositalmente entre 2 e 3 manchas orgânicas para valorizar o desengraxante e a Vapo
 * sem poluir ou repetir borrões em todos os azulejos.
 */
export function getLocalizedGreaseCount(envId: EnvironmentId): number {
  if (envId === 'school' || envId === 'bathroom') {
    return 2;
  }
  return 3;
}

/**
 * Especificação arquitetônica completa para a Sala Principal (45 m²) e demais cômodos internos fechados:
 * - Janela 3D ampla com moldura em alumínio preto e luz do dia natural suave
 * - Porta 3D com batente e maçaneta em outra parede visível (sem colidir com móveis ou área de recuo)
 * - Rodapés discretos contínuos com vão recortado exatamente onde a porta encosta no piso
 */
export const CLOSED_ROOM_ARCHITECTURE_SPECS: Record<
  ClosedInteriorRoomId,
  ClosedRoomArchitectureSpec
> = {
  living_room: {
    envId: 'living_room',
    roomWidth: 20.0,
    roomDepth: 15.0,
    roomHeight: 5.8,
    ensureLeftWall: false, // Sala já possui parede esquerda com painel de TV
    leftWallColorHex: 0xf7f4ee,
    leftWallRoughness: 0.85,
    // Janela panorâmica ampla na parede do fundo (visível logo de frente e refletida direto no centro do epóxi)
    window: {
      wall: 'back',
      alongCoord: 2.1,
      centerY: 2.38,
      width: 5.8,
      height: 2.55,
      paneCols: 3,
      paneRows: 2,
      lightPoolDepth: 5.6,
      lightPoolWidth: 6.4,
      lightPoolOpacity: 0.14,
    },
    // Porta 3D com batente e maçaneta em outra parede (parede direita livre)
    door: {
      wall: 'right',
      alongCoord: -2.4,
      width: 1.04,
      height: 2.24,
      hingeSide: 'left',
    },
    baseboardHeight: 0.09,
    baseboardColorHex: 0xbda891,
    // Luz natural suave alinhada exatamente com a janela da parede de fundo
    daylightPos: { x: 2.2, y: 3.75, z: -6.95 },
    daylightTarget: { x: 0.6, y: 0.0, z: 1.4 },
    daylightColorHex: 0xf2f7ff,
    daylightIntensity: 1.85,
  },
  kitchen: {
    envId: 'kitchen',
    roomWidth: 12.4,
    roomDepth: 10.2,
    roomHeight: 4.0,
    ensureLeftWall: true,
    leftWallColorHex: 0xf1f5f9,
    leftWallRoughness: 0.78,
    // Parede do fundo tem armários -> Janela ampla na parede direita (livre e clara)
    window: {
      wall: 'right',
      alongCoord: -0.3,
      centerY: 2.08,
      width: 4.2,
      height: 1.85,
      paneCols: 3,
      paneRows: 2,
      lightPoolDepth: 4.4,
      lightPoolWidth: 4.8,
      lightPoolOpacity: 0.13,
    },
    // Porta 3D na parede esquerda, livre da ilha e longe do recuo (+Z)
    door: {
      wall: 'left',
      alongCoord: 1.8,
      width: 0.96,
      height: 2.18,
      hingeSide: 'right',
    },
    baseboardHeight: 0.09,
    baseboardColorHex: 0xbda891,
    daylightPos: { x: 5.75, y: 3.05, z: -0.3 },
    daylightTarget: { x: -0.8, y: 0.0, z: 0.1 },
    daylightColorHex: 0xf0f7ff,
    daylightIntensity: 1.85,
  },
  bathroom: {
    envId: 'bathroom',
    roomWidth: 12.2,
    roomDepth: 10.2,
    roomHeight: 3.9,
    ensureLeftWall: true,
    leftWallColorHex: 0xf5f0e6,
    leftWallRoughness: 0.42,
    // Janela panorâmica elevada na parede direita (acima/livre da área seca do spa)
    window: {
      wall: 'right',
      alongCoord: 1.3,
      centerY: 2.38,
      width: 3.6,
      height: 1.5,
      paneCols: 3,
      paneRows: 1,
      lightPoolDepth: 4.1,
      lightPoolWidth: 4.2,
      lightPoolOpacity: 0.12,
    },
    // Porta 3D na parede esquerda (longe da banheira em z = -0.85)
    door: {
      wall: 'left',
      alongCoord: 2.55,
      width: 0.92,
      height: 2.16,
      hingeSide: 'right',
    },
    baseboardHeight: 0.09,
    baseboardColorHex: 0xbda891,
    daylightPos: { x: 5.65, y: 3.15, z: 1.3 },
    daylightTarget: { x: -0.6, y: 0.0, z: 0.4 },
    daylightColorHex: 0xeef8ff,
    daylightIntensity: 1.65,
  },
  school: {
    envId: 'school',
    roomWidth: 7.0,
    roomDepth: 6.0,
    roomHeight: 3.8,
    ensureLeftWall: true,
    leftWallColorHex: 0xf1f5f9,
    leftWallRoughness: 0.84,
    // Parede do fundo tem lousa; parede direita tem rack/diploma -> Janela ampla na parede esquerda
    window: {
      wall: 'left',
      alongCoord: -0.25,
      centerY: 2.02,
      width: 3.1,
      height: 1.65,
      paneCols: 3,
      paneRows: 2,
      lightPoolDepth: 3.4,
      lightPoolWidth: 3.5,
      lightPoolOpacity: 0.14,
    },
    // Porta 3D na parede direita perto da frente (z = +1.95, longe do rack em -0.8 e diploma em +0.8)
    door: {
      wall: 'right',
      alongCoord: 1.95,
      width: 0.94,
      height: 2.16,
      hingeSide: 'left',
    },
    baseboardHeight: 0.09,
    baseboardColorHex: 0x475569,
    daylightPos: { x: -3.15, y: 2.95, z: -0.25 },
    daylightTarget: { x: 0.8, y: 0.0, z: 0.2 },
    daylightColorHex: 0xf0f7ff,
    daylightIntensity: 1.85,
  },
};

/**
 * Calcula os segmentos contínuos de rodapé para as paredes (back, right, left),
 * recortando automaticamente o vão da porta 3D para que o rodapé nunca atravesse a folha.
 */
export function computeRoomBaseboardSegments(
  spec: ClosedRoomArchitectureSpec
): BaseboardWallSegment[] {
  const halfW = spec.roomWidth * 0.5;
  const halfD = spec.roomDepth * 0.5;
  const doorClearHalf = spec.door.width * 0.5 + 0.075; // inclui guarnição lateral do batente

  const walls: Array<{ wall: WallSide; min: number; max: number }> = [
    { wall: 'back', min: -halfW, max: halfW },
    { wall: 'right', min: -halfD, max: halfD },
    { wall: 'left', min: -halfD, max: halfD },
  ];

  const segments: BaseboardWallSegment[] = [];
  for (const w of walls) {
    if (spec.door.wall !== w.wall) {
      segments.push({ wall: w.wall, start: w.min, end: w.max });
      continue;
    }
    const gapMin = clampVal(spec.door.alongCoord - doorClearHalf, w.min, w.max);
    const gapMax = clampVal(spec.door.alongCoord + doorClearHalf, w.min, w.max);
    if (gapMin - w.min > 0.08) {
      segments.push({ wall: w.wall, start: w.min, end: gapMin });
    }
    if (w.max - gapMax > 0.08) {
      segments.push({ wall: w.wall, start: gapMax, end: w.max });
    }
  }
  return segments;
}

// =============================================================================
// 3. INTERAÇÃO FÍSICA E DE ILUMINAÇÃO DA PORTA 3D (0°–85°) E JANELA DE CORRER
// =============================================================================

export const DOOR_MAX_OPEN_DEG = 85;
export const DOOR_MAX_OPEN_RAD = (DOOR_MAX_OPEN_DEG * Math.PI) / 180;
export const DOOR_INTERACT_RADIUS_M = 2.15;
export const WINDOW_INTERACT_RADIUS_M = 2.45;
export const DOOR_DELIVERY_INTERACT_RADIUS_M = 2.25;

export interface DoorWindowInteractiveState {
  envId: ClosedRoomEnvId;
  isDoorOpen: boolean;
  doorOpenRatio: number; // 0.0 (0° fechada) .. 1.0 (85° aberta)
  doorAngleDeg: number; // 0 .. 85
  doorAngleRad: number; // 0 .. 1.48353
  isWindowOpen: boolean;
  windowOpenRatio: number; // 0.0 (fechada) .. 1.0 (folha de vidro aberta no trilho)
  windowSlideOffsetM: number;
  hasPendingDelivery: boolean;
  pendingDeliveryComponent: 'A' | 'B';
  pendingDeliveryCount: number;
  totalDeliveriesClaimed: number;
}

export interface DoorExteriorLightingParams {
  openRatio01: number;
  doorAngleDeg: number;
  spotIntensity: number;
  floorBeamOpacity: number;
  floorBeamLengthScale: number;
  floorBeamWidthScale: number;
  backdropEmissiveIntensity: number;
  castsDynamicShadow: boolean;
}

export interface WindowSlidingAndLightParams {
  openRatio01: number;
  maxSlideOffsetM: number;
  slideOffsetM: number;
  daylightIntensity: number;
  fillLightIntensity: number;
  lightPoolOpacity: number;
  breezeParticlesVisible: boolean;
  breezeParticleOpacity: number;
}

export function createInitialDoorWindowState(
  envId: ClosedRoomEnvId = 'living_room'
): DoorWindowInteractiveState {
  return {
    envId,
    isDoorOpen: false,
    doorOpenRatio: 0,
    doorAngleDeg: 0,
    doorAngleRad: 0,
    isWindowOpen: false,
    windowOpenRatio: 0,
    windowSlideOffsetM: 0,
    hasPendingDelivery: false,
    pendingDeliveryComponent: 'A',
    pendingDeliveryCount: 0,
    totalDeliveriesClaimed: 0,
  };
}

/**
 * Calcula o ângulo assinado (em radianos) de rotação da folha da porta em torno do pivô da dobradiça
 * entre 0° (fechada) e 85° (aberta).
 */
export function computeDoorHingeRotationRad(
  openRatio01: number,
  hingeSide: 'left' | 'right' = 'left'
): number {
  const r = clampVal(openRatio01, 0, 1);
  const angleRad = r * DOOR_MAX_OPEN_RAD;
  const sign = hingeSide === 'left' ? -1 : 1;
  return sign * angleRad;
}

/**
 * Calcula os parâmetros do feixe de luz natural externa e sombras dinâmicas que entram pelo vão da porta
 * conforme a folha abre de 0° a 85°.
 */
export function computeDoorExteriorLightingParams(
  openRatio01: number
): DoorExteriorLightingParams {
  const r = clampVal(openRatio01, 0, 1);
  const smooth = r * r * (3 - 2 * r);
  return {
    openRatio01: r,
    doorAngleDeg: Number((r * DOOR_MAX_OPEN_DEG).toFixed(2)),
    spotIntensity: Number((smooth * 2.15).toFixed(4)),
    floorBeamOpacity: Number((smooth * 0.25).toFixed(4)),
    floorBeamLengthScale: Number((0.08 + smooth * 0.92).toFixed(4)),
    floorBeamWidthScale: Number((0.45 + smooth * 0.55).toFixed(4)),
    backdropEmissiveIntensity: Number((0.32 + smooth * 0.68).toFixed(4)),
    castsDynamicShadow: r > 0.04,
  };
}

/**
 * Calcula o deslocamento lateral da folha de correr no trilho de alumínio preto,
 * o ganho sutil de iluminação natural e a ativação das partículas de poeira/brisa no feixe de luz.
 */
export function computeWindowSlidingAndLightParams(
  spec: ClosedRoomArchitectureSpec,
  openRatio01: number
): WindowSlidingAndLightParams {
  const r = clampVal(openRatio01, 0, 1);
  const smooth = r * r * (3 - 2 * r);
  const frameT = 0.07;
  const innerW = Math.max(0.8, spec.window.width - frameT * 2);
  const cols = Math.max(2, spec.window.paneCols);
  const sashW = innerW / cols;
  const maxSlideOffsetM = Number((sashW * 0.88).toFixed(4));
  const slideOffsetM = Number((smooth * maxSlideOffsetM).toFixed(4));

  return {
    openRatio01: r,
    maxSlideOffsetM,
    slideOffsetM,
    daylightIntensity: Number((spec.daylightIntensity * (1 + smooth * 0.24)).toFixed(4)),
    fillLightIntensity: Number((0.85 + smooth * 0.48).toFixed(4)),
    lightPoolOpacity: Number(
      Math.min(0.28, spec.window.lightPoolOpacity * (1 + smooth * 0.45)).toFixed(4)
    ),
    breezeParticlesVisible: r > 0.05,
    breezeParticleOpacity: Number((smooth * 0.62).toFixed(4)),
  };
}

/**
 * Avalia se deve exibir o aviso discreto no rodapé alertando sobre o risco de poeira/vento na resina fresca
 * quando a janela de correr está aberta durante a etapa de aplicação/cura do porcelanato líquido.
 */
export function shouldShowOpenWindowResinWarning(
  isWindowOpen: boolean,
  windowOpenRatio: number,
  context: {
    isApplicationOrCuringStep: boolean;
    isResinReadyOrPoured: boolean;
  }
): boolean {
  const windowEffectivelyOpen = isWindowOpen || windowOpenRatio > 0.12;
  if (!windowEffectivelyOpen) return false;
  return Boolean(context.isApplicationOrCuringStep || context.isResinReadyOrPoured);
}

export function getOpenWindowResinWarningText(): string {
  return '⚠️ Janela aberta na etapa de resina! Risco de poeira e vento no porcelanato líquido — feche a janela [E / P] antes de despejar.';
}

