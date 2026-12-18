import * as THREE from 'three';
import {
  type PaulaoQuadrant,
  STEP_INTERVAL_SEC,
  PAULAO_SPRITES,
  PAULAO_ASPIRADOR_SPRITES,
  BUCKET_DROP_OFFSET_DISTANCE,
  PAULAO_RECIPIENTE_CHEIO_SPRITES,
  PAULAO_RECIPIENTE_VAZIO_SPRITES,
  PAULAO_GALAO_SPRITES,
  PAULAO_MISTURADOR_SPRITES,
} from './paulaoSpriteTables';
import {
  PAULAO_NIVELANDO_SPRITES,
  PAULAO_NIVELADOR_SPRITES,
  PAULAO_TRENA_SPRITES,
  PAULAO_DESEMPENADEIRA_SPRITES,
  PAULAO_RODO_DENTADO_SPRITES,
  PAULAO_RODO_NIVELADOR_SPRITES,
  PAULAO_LIXADEIRA_SPRITES,
  PAULAO_SAPATO_PREGO_SPRITES,
  PAULAO_ROLO_SPRITES,
  PAULAO_SOPRADOR_SPRITES,
} from './paulaoSpriteSelectors';

/**
 * Retorna o sprite parado (Idle) correspondente à direção de movimento na tela:
 * - Quando `isCarryingCatalyst = true`: usa `PAULAO_CATALISADOR_SPRITES.PARADO`
 * - Quando `isCarryingRecipient = true`: usa `PAULAO_RECIPIENTE_SPRITES.PARADO`
 * - Quando `isCarryingBucket = true`: usa `PAULAO_BALDE_SPRITES.PARADO`
 * - No estado base ou com aspirador:
 *   - Direita (+X, Tecla D / Seta Direita): usa `paulao_esquerda*.png` (olhando para a direita da tela)
 *   - Esquerda (-X, Tecla A / Seta Esquerda): usa `paulao_direita*.png` (olhando para a esquerda da tela)
 *   - Frente (+Z, Tecla S / Seta Baixo): usa `paulao_frente*.png`
 *   - Costas (-Z, Tecla W / Seta Cima): usa `paulao_costas*.png`
 */
export function getIdleSpriteForQuadrant(
  quadrant: PaulaoQuadrant,
  isCarryingVacuum = false,
  _isCarryingBucket = false,
  isCarryingRecipient = false,
  _isCarryingCatalyst = false,
  isCarryingMixer = false,
  isCarryingSpiritLevel = false,
  isCarryingLaserMeter = false,
  hasBucketLiquid = true,
  isCarryingDesempenadeira = false,
  isCarryingRodoDentado = false,
  isCarryingRolo = false,
  isCarryingSoprador = false,
  isHeatGunActive = false,
  isCarryingRodoNivelador = false,
  isCarryingOrbitalSander = false,
  hasSpikedShoes = false
): string {
  if (isCarryingOrbitalSander) {
    const safeQuad: PaulaoQuadrant = quadrant === 'costas' ? 'frente' : quadrant;
    return PAULAO_LIXADEIRA_SPRITES.PARADO[safeQuad] || PAULAO_LIXADEIRA_SPRITES.PARADO.frente;
  }
  if (isCarryingSoprador) {
    return isHeatGunActive
      ? PAULAO_SOPRADOR_SPRITES.ATIVO
      : PAULAO_SOPRADOR_SPRITES.PARADO;
  }
  if (isCarryingRolo) {
    return PAULAO_ROLO_SPRITES.PARADO[quadrant] || PAULAO_ROLO_SPRITES.PARADO.frente;
  }
  if (isCarryingRodoNivelador) {
    return (
      PAULAO_RODO_NIVELADOR_SPRITES.PARADO[quadrant] ||
      PAULAO_RODO_NIVELADOR_SPRITES.PARADO.frente
    );
  }
  if (isCarryingRodoDentado) {
    return (
      PAULAO_RODO_DENTADO_SPRITES.PARADO[quadrant] ||
      PAULAO_RODO_DENTADO_SPRITES.PARADO.frente
    );
  }
  if (isCarryingDesempenadeira) {
    return (
      PAULAO_DESEMPENADEIRA_SPRITES.PARADO[quadrant] ||
      PAULAO_DESEMPENADEIRA_SPRITES.PARADO.frente
    );
  }
  if (isCarryingLaserMeter) {
    return PAULAO_TRENA_SPRITES.PARADO[quadrant] || PAULAO_TRENA_SPRITES.PARADO.frente;
  }
  if (isCarryingSpiritLevel) {
    return PAULAO_NIVELANDO_SPRITES[quadrant] || PAULAO_NIVELANDO_SPRITES.frente;
  }
  if (isCarryingMixer) {
    return PAULAO_MISTURADOR_SPRITES.PARADO[quadrant];
  }
  if (isCarryingRecipient) {
    const recipientSet = hasBucketLiquid
      ? PAULAO_RECIPIENTE_CHEIO_SPRITES
      : PAULAO_RECIPIENTE_VAZIO_SPRITES;
    return recipientSet.PARADO[quadrant];
  }
  if (_isCarryingBucket || _isCarryingCatalyst) {
    return PAULAO_GALAO_SPRITES.PARADO[quadrant] || PAULAO_GALAO_SPRITES.PARADO.esquerda;
  }
  if (!isCarryingVacuum && hasSpikedShoes) {
    const safeQuad: PaulaoQuadrant = quadrant === 'costas' ? 'frente' : quadrant;
    return (
      PAULAO_SAPATO_PREGO_SPRITES.PARADO[safeQuad] ||
      PAULAO_SAPATO_PREGO_SPRITES.PARADO.frente
    );
  }
  const spriteSet = isCarryingVacuum ? PAULAO_ASPIRADOR_SPRITES.PARADO : PAULAO_SPRITES.PARADO;
  if (quadrant === 'direita') {
    return spriteSet.esquerda;
  }
  if (quadrant === 'esquerda') {
    return spriteSet.direita;
  }
  return spriteSet[quadrant];
}

export function getWalkCycleSpriteForPhase(
  quadrant: PaulaoQuadrant,
  stepPhaseIndex: number,
  isRecuoMoonwalk = false,
  isCarryingVacuum = false,
  _isCarryingBucket = false,
  isCarryingRecipient = false,
  _isCarryingCatalyst = false,
  isCarryingMixer = false,
  isCarryingSpiritLevel = false,
  isCarryingLaserMeter = false,
  hasBucketLiquid = true,
  isCarryingDesempenadeira = false,
  isCarryingRodoDentado = false,
  isCarryingRolo = false,
  isCarryingSoprador = false,
  isCarryingRodoNivelador = false,
  isCarryingOrbitalSander = false,
  hasSpikedShoes = false
): { spritePath: string; posture: 'pe_direito' | 'parado' | 'pe_esquerdo' } {
  const normalizedPhase = ((stepPhaseIndex % 4) + 4) % 4;
  if (isCarryingOrbitalSander) {
    const safeQuad: PaulaoQuadrant = quadrant === 'costas' ? 'frente' : quadrant;
    const sanderCycle = PAULAO_LIXADEIRA_SPRITES.CICLO_PASSOS[safeQuad];
    const sanderPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'pe_direito',
      'pe_esquerdo',
      'pe_direito',
      'pe_esquerdo',
    ];
    return {
      spritePath: sanderCycle[normalizedPhase],
      posture: sanderPostureMap[normalizedPhase],
    };
  }
  if (isCarryingSoprador) {
    const sopradorPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'pe_direito',
      'parado',
      'pe_esquerdo',
      'parado',
    ];
    return {
      spritePath: PAULAO_SOPRADOR_SPRITES.CICLO_PASSOS[normalizedPhase],
      posture: sopradorPostureMap[normalizedPhase],
    };
  }
  if (isCarryingRolo) {
    const roloCycle = PAULAO_ROLO_SPRITES.CICLO_PASSOS[quadrant];
    const roloPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'pe_direito',
      'parado',
      'pe_esquerdo',
      'parado',
    ];
    return {
      spritePath: roloCycle[normalizedPhase],
      posture: roloPostureMap[normalizedPhase],
    };
  }
  if (isCarryingRodoNivelador) {
    const niveladorCycle = PAULAO_RODO_NIVELADOR_SPRITES.CICLO_PASSOS[quadrant];
    const niveladorPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'pe_direito',
      'pe_esquerdo',
      'pe_direito',
      'pe_esquerdo',
    ];
    return {
      spritePath: niveladorCycle[normalizedPhase],
      posture: niveladorPostureMap[normalizedPhase],
    };
  }
  if (isCarryingRodoDentado) {
    const rodoCycle = PAULAO_RODO_DENTADO_SPRITES.CICLO_PASSOS[quadrant];
    const rodoPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'pe_direito',
      'pe_esquerdo',
      'pe_direito',
      'pe_esquerdo',
    ];
    return {
      spritePath: rodoCycle[normalizedPhase],
      posture: rodoPostureMap[normalizedPhase],
    };
  }
  if (isCarryingDesempenadeira) {
    const desempenadeiraCycle = PAULAO_DESEMPENADEIRA_SPRITES.CICLO_PASSOS[quadrant];
    const desempenadeiraPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'pe_direito',
      'parado',
      'pe_esquerdo',
      'parado',
    ];
    return {
      spritePath: desempenadeiraCycle[normalizedPhase],
      posture: desempenadeiraPostureMap[normalizedPhase],
    };
  }
  if (isCarryingLaserMeter) {
    const trenaCycle = PAULAO_TRENA_SPRITES.CICLO_PASSOS[quadrant];
    const trenaPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'pe_direito',
      'parado',
      'pe_esquerdo',
      'parado',
    ];
    return {
      spritePath: trenaCycle[normalizedPhase],
      posture: trenaPostureMap[normalizedPhase],
    };
  }
  if (isCarryingSpiritLevel) {
    const levelCycle = PAULAO_NIVELADOR_SPRITES.CICLO_PASSOS[quadrant];
    const levelPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'pe_direito',
      'parado',
      'pe_esquerdo',
      'parado',
    ];
    return {
      spritePath: levelCycle[normalizedPhase],
      posture: levelPostureMap[normalizedPhase],
    };
  }
  if (isCarryingMixer) {
    const mixerCycle = PAULAO_MISTURADOR_SPRITES.CICLO_PASSOS[quadrant];
    let posture: 'pe_direito' | 'parado' | 'pe_esquerdo' = 'parado';
    if (normalizedPhase === 1) {
      posture = quadrant === 'esquerda' ? 'pe_esquerdo' : 'pe_direito';
    } else if (normalizedPhase === 3) {
      posture = quadrant === 'esquerda' ? 'pe_direito' : 'pe_esquerdo';
    }
    return {
      spritePath: mixerCycle[normalizedPhase],
      posture,
    };
  }

  if (isCarryingRecipient) {
    const recipientSet = hasBucketLiquid
      ? PAULAO_RECIPIENTE_CHEIO_SPRITES
      : PAULAO_RECIPIENTE_VAZIO_SPRITES;
    const recipientCycle = recipientSet.CICLO_PASSOS[quadrant];
    const recipientPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'parado',
      'pe_direito',
      'parado',
      'pe_esquerdo',
    ];
    return {
      spritePath: recipientCycle[normalizedPhase],
      posture: recipientPostureMap[normalizedPhase],
    };
  }

  if (_isCarryingBucket || _isCarryingCatalyst) {
    const galaoCycle = PAULAO_GALAO_SPRITES.CICLO_PASSOS[quadrant];
    const galaoPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] = [
      'parado',
      'pe_direito',
      'parado',
      'pe_esquerdo',
    ];
    return {
      spritePath: galaoCycle[normalizedPhase],
      posture: galaoPostureMap[normalizedPhase],
    };
  }

  if (!isCarryingVacuum && hasSpikedShoes) {
    const safeQuad: PaulaoQuadrant = quadrant === 'costas' ? 'frente' : quadrant;
    const spikedCycle = PAULAO_SAPATO_PREGO_SPRITES.CICLO_PASSOS[safeQuad];
    const spikedPostureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] =
      safeQuad === 'frente'
        ? ['pe_direito', 'parado', 'pe_esquerdo', 'parado']
        : ['pe_direito', 'pe_esquerdo', 'pe_direito', 'pe_esquerdo'];
    return {
      spritePath: spikedCycle[normalizedPhase],
      posture: spikedPostureMap[normalizedPhase],
    };
  }

  const cycle = isCarryingVacuum
    ? PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS[quadrant]
    : isRecuoMoonwalk
      ? PAULAO_SPRITES.CICLO_PASSOS.tras
      : PAULAO_SPRITES.CICLO_PASSOS[quadrant];

  const postureMap: readonly ('pe_direito' | 'parado' | 'pe_esquerdo')[] =
    isCarryingVacuum && quadrant === 'costas'
      ? ['parado', 'pe_esquerdo', 'parado', 'pe_direito']
      : isCarryingVacuum && quadrant === 'frente'
        ? ['parado', 'pe_direito', 'parado', 'pe_esquerdo']
        : ['pe_direito', 'parado', 'pe_esquerdo', 'parado'];

  return {
    spritePath: cycle[normalizedPhase],
    posture: postureMap[normalizedPhase],
  };
}

/**
 * Calcula a posição de descarte dinâmica à frente do Paulão (`dropPos = player.position + directionOffset * 1.2`
 * no plano X/Z, mantendo `Y = 0` cravado no solo).
 */
export function computeDynamicDropPosition(
  playerPosition: { x: number; y?: number; z: number },
  playerDirection: PaulaoQuadrant | { x: number; z: number } = 'frente',
  offsetDistance: number = BUCKET_DROP_OFFSET_DISTANCE,
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number }
): THREE.Vector3 {
  let dirX = 0;
  let dirZ = 1;

  if (typeof playerDirection === 'string') {
    if (playerDirection === 'frente') {
      dirX = 0;
      dirZ = 1;
    } else if (playerDirection === 'costas') {
      dirX = 0;
      dirZ = -1;
    } else if (playerDirection === 'esquerda') {
      dirX = -1;
      dirZ = 0;
    } else if (playerDirection === 'direita') {
      dirX = 1;
      dirZ = 0;
    }
  } else {
    const len = Math.hypot(playerDirection.x, playerDirection.z);
    if (len > 1e-4) {
      dirX = playerDirection.x / len;
      dirZ = playerDirection.z / len;
    }
  }

  let finalX = playerPosition.x + dirX * offsetDistance;
  let finalZ = playerPosition.z + dirZ * offsetDistance;
  if (bounds) {
    finalX = Math.max(bounds.minX, Math.min(bounds.maxX, finalX));
    finalZ = Math.max(bounds.minZ, Math.min(bounds.maxZ, finalZ));
  }

  return new THREE.Vector3(
    Number(finalX.toFixed(6)),
    0,
    Number(finalZ.toFixed(6))
  );
}

/**
 * Calcula a oscilação vertical senoidal suave (Bobbing Vertical) durante a caminhada com o balde:
 * `Math.abs(Math.sin(walkTime * 10)) * 0.04` na posição Y do sprite para acentuar o peso dos passos,
 * sem alterar as pernas de frente/costas ou aplicar compressão artificial de escala.
 */
export function computeBucketWalkBobbing(
  walkTime: number,
  isMoving: boolean,
  isCarryingBucket = true
): number {
  if (!isMoving || !isCarryingBucket) return 0;
  return Number((Math.abs(Math.sin(walkTime * 10)) * 0.04).toFixed(6));
}

// CACHE GLOBAL DE TEXTURAS PRÉ-CARREGADAS (EVITA FLICKER / PISCAR NA TROCA DE FRAMES)
export const textureCache = new Map<string, THREE.Texture>();
export const SPRITE_CACHE_BUST_VERSION = 'v=rodo_cutout_v36';

/**
 * Remove exclusivamente o fundo branco sólido conectado às bordas da imagem via BFS Flood-Fill
 * (`R > 238 && G > 238 && B > 238`), mantendo camiseta branca e reflexos internos 100% intactos.
 */
export function floodFillWhiteBackgroundToAlpha(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  threshold: number = 238
): { minX: number; maxX: number; minY: number; maxY: number } {
  const total = width * height;
  if (total <= 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgPixel = (pixelIdx: number): boolean => {
    const i = pixelIdx * 4;
    return data[i] > threshold && data[i + 1] > threshold && data[i + 2] > threshold;
  };

  const tryEnqueue = (pixelIdx: number) => {
    if (visited[pixelIdx] || !isBgPixel(pixelIdx)) return;
    visited[pixelIdx] = 1;
    queue[tail++] = pixelIdx;
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x);
    tryEnqueue((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(y * width);
    tryEnqueue(y * width + (width - 1));
  }

  while (head < tail) {
    const p = queue[head++];
    data[p * 4 + 3] = 0;

    const px = p % width;
    const py = (p - px) / width;

    if (px > 0) tryEnqueue(p - 1);
    if (px + 1 < width) tryEnqueue(p + 1);
    if (py > 0) tryEnqueue(p - width);
    if (py + 1 < height) tryEnqueue(p + width);
  }

  // Suavização de 1px na borda imediata para evitar halo branco sem invadir o interior
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (visited[p]) continue;
      const hasClearedNeighbor =
        visited[p - 1] || visited[p + 1] || visited[p - width] || visited[p + width];
      if (!hasClearedNeighbor) continue;
      const i = p * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      if (r > 224 && g > 224 && b > 224 && spread < 18) {
        data[i + 3] = 0;
      }
    }
  }

  let minX = width - 1;
  let maxX = 0;
  let minY = height - 1;
  let maxY = 0;
  let found = false;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) {
    return { minX: 0, maxX: width - 1, minY: 0, maxY: height - 1 };
  }
  return { minX, maxX, minY, maxY };
}

export const PAULAO_STATIC_SPRITE_WIDTH = 1.66;
export const PAULAO_STATIC_SPRITE_HEIGHT = 2.23;

/**
 * Calcula dinamicamente a largura do sprite a partir da razão de aspecto real da textura
 * (`baseHeight * (texture.image.width / texture.image.height)`), mantendo a altura (`scale.y`)
 * 100% fixa e idêntica ao Paulão normal para impedir qualquer encolhimento ao pegar o aspirador.
 */
export function computeProportionalSpriteDimensions(
  textureOrWidth?: THREE.Texture | { image?: { width?: number; height?: number } } | number | null,
  heightOrBaseHeight: number = PAULAO_STATIC_SPRITE_HEIGHT,
  basePlaneWidth: number = PAULAO_STATIC_SPRITE_WIDTH
): { worldWidth: number; worldHeight: number; scaleX: number; scaleY: number } {
  let imgW = 166;
  let imgH = 223;
  let baseHeight = heightOrBaseHeight;

  if (typeof textureOrWidth === 'number') {
    imgW = textureOrWidth > 0 ? textureOrWidth : 166;
    imgH = heightOrBaseHeight > 0 ? heightOrBaseHeight : 223;
    baseHeight = PAULAO_STATIC_SPRITE_HEIGHT;
  } else {
    const img = textureOrWidth?.image as { width?: number; height?: number } | undefined;
    imgW = img && typeof img.width === 'number' && img.width > 0 ? img.width : 166;
    imgH = img && typeof img.height === 'number' && img.height > 0 ? img.height : 223;
  }

  const worldWidth = Number((baseHeight * (imgW / imgH)).toFixed(6));
  const worldHeight = baseHeight;
  const scaleX = Number((worldWidth / basePlaneWidth).toFixed(6));
  const scaleY = 1.0;
  return { worldWidth, worldHeight, scaleX, scaleY };
}

export function isProfileSpriteUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return (
    url.includes('paulao_direita') ||
    url.includes('paulao_dirieta') ||
    url.includes('paulao_esquerda') ||
    url.includes('paulao_esquerdo') ||
    url.includes('paulo_esquerda') ||
    url.includes('paulao_andando_direita_') ||
    url.includes('paulao_andando_esquerda_') ||
    url.includes('paulao_nivel_esquerda') ||
    url.includes('paulao_nivel_direita')
  );
}

/**
 * Compensação vertical exata da margem transparente inferior dos PNGs (`-0.125m` sobre `1.115m`),
 * cravando a âncora base em `0.99m` (dentro da faixa `0.96` a `1.02`) para que a sola das botas
 * do Paulão e as rodinhas do aspirador toquem firmemente o piso (`y = 0`).
 */
export const PAULAO_GROUND_OFFSET_Y = -0.125;
export const STANDING_ANCHOR_Y = 0.99;
export const COSTAS_STANDING_ANCHOR_Y = 0.99;

/**
 * Offset vertical de correção da linha de base (ponto de apoio dos pés / origem Y do plano 3D)
 * exclusivo para os frames de caminhada de costas.
 */
export const COSTAS_WALK_BASELINE_OFFSET_Y = 0.0;

/**
 * Impulso procedural de passada ("step/stride") para Frente e Costas com o Aspirador Industrial:
 * - Na visão de **Costas** (`quadrant === 'costas'`): `rotation.z = 0` e `offsetX = 0` (`position.x = 0`),
 *   eliminando qualquer oscilação lateral ou efeito de rebolado no quadril, mantendo o impulso estritamente
 *   vertical (`+0.035m` no `position.y` e `scale.y * 1.02`).
 * - Na visão de **Frente** (`quadrant === 'frente'`): `rotation.z = -0.045` (`pe_direito`) / `+0.045` (`pe_esquerdo`),
 *   `+0.035m` no `position.y` e `scale.y * 1.02`.
 */
export function computeVacuumStepStrideImpulse(
  quadrant: PaulaoQuadrant,
  posture: 'pe_direito' | 'parado' | 'pe_esquerdo',
  isMoving: boolean,
  isCarryingVacuum: boolean
): { scaleY: number; offsetY: number; offsetX: number; rotationZ: number } {
  if (
    !isMoving ||
    !isCarryingVacuum ||
    posture === 'parado' ||
    (quadrant !== 'frente' && quadrant !== 'costas')
  ) {
    return { scaleY: 1.0, offsetY: 0, offsetX: 0, rotationZ: 0 };
  }

  if (quadrant === 'costas') {
    return {
      scaleY: 1.02,
      offsetY: 0.035,
      offsetX: 0,
      rotationZ: 0,
    };
  }

  const isRightFoot = posture === 'pe_direito';
  const rotationZ = isRightFoot ? -0.045 : 0.045;
  const offsetY = 0.035;
  const scaleY = 1.02;
  const offsetX = isRightFoot ? -0.018 : 0.018;

  return {
    scaleY,
    offsetY,
    offsetX,
    rotationZ,
  };
}

/**
 * Calcula o deslocamento procedural de subida e descida (`Math.sin` sincronizado com o tempo de passada)
 * no eixo Y do grupo do personagem (`paulaoGroup.position.y`) durante a caminhada de costas com o aspirador,
 * mantendo o movimento 100% focado no eixo vertical.
 */
export function computeCostasVacuumGroupBobY(
  stepTimerSec: number,
  posture: 'pe_direito' | 'parado' | 'pe_esquerdo',
  isMoving: boolean,
  isCarryingVacuum: boolean,
  quadrant: PaulaoQuadrant
): number {
  if (!isMoving || !isCarryingVacuum || quadrant !== 'costas' || posture === 'parado') {
    return 0;
  }

  const phaseSec = ((stepTimerSec % STEP_INTERVAL_SEC) + STEP_INTERVAL_SEC) % STEP_INTERVAL_SEC;
  const phaseNorm = phaseSec / STEP_INTERVAL_SEC;
  const sinWave = Math.sin(phaseNorm * Math.PI);

  if (posture === 'pe_direito') {
    return Number((0.018 + 0.028 * sinWave).toFixed(6));
  }
  return Number((0.008 + 0.014 * sinWave).toFixed(6));
}

/**
 * Calcula o balanço vertical e ritmo do corpo (bobbing) ao caminhar de costas ou com o aspirador,
 * mantendo `rotationZ = 0` e `offsetX = 0` na visão de costas para evitar balanço lateral do quadril.
 */
export function computeCostasWalkBobbing(
  quadrant: PaulaoQuadrant,
  posture: 'pe_direito' | 'parado' | 'pe_esquerdo',
  isMoving: boolean,
  isCarryingVacuum = false
): { scaleY: number; offsetY: number; offsetX: number; rotationZ: number } {
  if (isCarryingVacuum && (quadrant === 'frente' || quadrant === 'costas')) {
    return computeVacuumStepStrideImpulse(quadrant, posture, isMoving, true);
  }

  if (!isMoving || quadrant !== 'costas' || posture === 'parado') {
    return { scaleY: 1.0, offsetY: 0, offsetX: 0, rotationZ: 0 };
  }

  const scaleY = posture === 'pe_direito' ? 1.016 : 0.986;
  const offsetY =
    COSTAS_WALK_BASELINE_OFFSET_Y + COSTAS_STANDING_ANCHOR_Y * (scaleY - 1.0);

  return {
    scaleY,
    offsetY,
    offsetX: 0,
    rotationZ: 0,
  };
}
