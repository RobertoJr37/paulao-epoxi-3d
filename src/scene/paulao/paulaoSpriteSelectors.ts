import {
  type PaulaoQuadrant,
  PAULAO_AGACHADO_SPRITES,
  ALLOWED_PAULAO_SPRITE_FILES,
  RECIPIENTE_IMAGE_ASSET_ALIASES,
  MISTURADOR_IMAGE_ASSET_ALIASES,
  GALAO_IMAGE_ASSET_ALIASES,
  AGACHADO_IMAGE_ASSET_ALIASES,
} from './paulaoSpriteTables';

export function getCrouchSpriteForQuadrant(quadrant: PaulaoQuadrant): string {
  return PAULAO_AGACHADO_SPRITES[quadrant] || PAULAO_AGACHADO_SPRITES.frente;
}

export const PREPARANDO_MISTURA_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente_misturador_usando.png':
    '/assets/aistudio/paulao_frente_misturador_usando_c2bc570b.png',
  'paulao_costas_misturador_usando.png':
    '/assets/aistudio/paulao_costas_misturador_usando_89819b96.png',
  'paulao_direita_misturador_usando.png':
    '/assets/aistudio/paulao_direita_misturador_usando_2de56bc9.png',
  'paulao_esquerda_misturador_usando.png':
    '/assets/aistudio/paulao_esquerda_misturador_usando_944ed312.png',
  '/sprites/paulao_frente_misturador_usando.png':
    '/assets/aistudio/paulao_frente_misturador_usando_c2bc570b.png',
  '/sprites/paulao_costas_misturador_usando.png':
    '/assets/aistudio/paulao_costas_misturador_usando_89819b96.png',
  '/sprites/paulao_direita_misturador_usando.png':
    '/assets/aistudio/paulao_direita_misturador_usando_2de56bc9.png',
  '/sprites/paulao_esquerda_misturador_usando.png':
    '/assets/aistudio/paulao_esquerda_misturador_usando_944ed312.png',
  '/assets/aistudio/paulao_frente_misturador_usando_c2bc570b.png':
    '/assets/aistudio/paulao_frente_misturador_usando_c2bc570b.png',
  '/assets/aistudio/paulao_costas_misturador_usando_89819b96.png':
    '/assets/aistudio/paulao_costas_misturador_usando_89819b96.png',
  '/assets/aistudio/paulao_direita_misturador_usando_2de56bc9.png':
    '/assets/aistudio/paulao_direita_misturador_usando_2de56bc9.png',
  '/assets/aistudio/paulao_esquerda_misturador_usando_944ed312.png':
    '/assets/aistudio/paulao_esquerda_misturador_usando_944ed312.png',
};

/**
 * Mapeamento Direcional dos 4 Sprites de Preparação com Furadeira Misturadora (`preparando_mistura`):
 * - Frente (Sul): `paulao_frente_misturador_usando.png`
 * - Costas (Norte): `paulao_costas_misturador_usando.png`
 * - Oeste (Esquerda da Tela / quadrante 'esquerda'): `paulao_direita_misturador_usando.png`
 * - Leste (Direita da Tela / quadrante 'direita'): `paulao_esquerda_misturador_usando.png`
 */
export const PAULAO_PREPARANDO_MISTURA_SPRITES: Record<PaulaoQuadrant, string> = {
  frente: '/assets/aistudio/paulao_frente_misturador_usando_c2bc570b.png',
  costas: '/assets/aistudio/paulao_costas_misturador_usando_89819b96.png',
  esquerda: '/assets/aistudio/paulao_direita_misturador_usando_2de56bc9.png',
  direita: '/assets/aistudio/paulao_esquerda_misturador_usando_944ed312.png',
} as const;

export function getPreparingMixerSpriteForQuadrant(quadrant: PaulaoQuadrant): string {
  return (
    PAULAO_PREPARANDO_MISTURA_SPRITES[quadrant] || PAULAO_PREPARANDO_MISTURA_SPRITES.frente
  );
}

export const DOUBLE_POTTING_BOTTOM_CUT_RATIO = 0.74;

export const DESPEJANDO_BALDE_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_direita_despejando_balde.png':
    '/assets/aistudio/paulao_direita_despejando_balde_24ae169e.png',
  'paulao_esquerda_despejando_balde.png':
    '/assets/aistudio/paulao_esquerda_despejando_balde_93dfc79a.png',
  '/sprites/paulao_direita_despejando_balde.png':
    '/assets/aistudio/paulao_direita_despejando_balde_24ae169e.png',
  '/sprites/paulao_esquerda_despejando_balde.png':
    '/assets/aistudio/paulao_esquerda_despejando_balde_93dfc79a.png',
  '/assets/aistudio/paulao_direita_despejando_balde_24ae169e.png':
    '/assets/aistudio/paulao_direita_despejando_balde_24ae169e.png',
  '/assets/aistudio/paulao_esquerda_despejando_balde_93dfc79a.png':
    '/assets/aistudio/paulao_esquerda_despejando_balde_93dfc79a.png',
  'paulao_direita_aplicando_mistura.png':
    '/assets/aistudio/paulao_direita_aplicando_mistura_1f495a46.png',
  'paulao_esquerda_aplicando_mistura.png':
    '/assets/aistudio/paulao_esquerda_aplicando_mistura_74ba5674.png',
  'paulao_frente_aplicando_mistura.png':
    '/assets/aistudio/paulao_frente_aplicando_mistura_311b598e.png',
  '/sprites/paulao_direita_aplicando_mistura.png':
    '/assets/aistudio/paulao_direita_aplicando_mistura_1f495a46.png',
  '/sprites/paulao_esquerda_aplicando_mistura.png':
    '/assets/aistudio/paulao_esquerda_aplicando_mistura_74ba5674.png',
  '/sprites/paulao_frente_aplicando_mistura.png':
    '/assets/aistudio/paulao_frente_aplicando_mistura_311b598e.png',
  '/assets/aistudio/paulao_direita_aplicando_mistura_1f495a46.png':
    '/assets/aistudio/paulao_direita_aplicando_mistura_1f495a46.png',
  '/assets/aistudio/paulao_esquerda_aplicando_mistura_74ba5674.png':
    '/assets/aistudio/paulao_esquerda_aplicando_mistura_74ba5674.png',
  '/assets/aistudio/paulao_frente_aplicando_mistura_311b598e.png':
    '/assets/aistudio/paulao_frente_aplicando_mistura_311b598e.png',
};

/**
 * Mapeamento dos 2 sprites de Despejo de Balde (Double Potting entre recipientes):
 * - Quadrante 'esquerda' (Paulão à direita do Balde 2 olhando/despejando para a ESQUERDA): `paulao_direita_despejando_balde_24ae169e.png`
 * - Quadrante 'direita' (Paulão à esquerda do Balde 2 olhando/despejando para a DIREITA): `paulao_esquerda_despejando_balde_93dfc79a.png`
 */
export const PAULAO_DESPEJANDO_BALDE_SPRITES: Record<PaulaoQuadrant, string> = {
  frente: '/assets/aistudio/paulao_direita_despejando_balde_24ae169e.png',
  costas: '/assets/aistudio/paulao_direita_despejando_balde_24ae169e.png',
  esquerda: '/assets/aistudio/paulao_direita_despejando_balde_24ae169e.png',
  direita: '/assets/aistudio/paulao_esquerda_despejando_balde_93dfc79a.png',
} as const;

/**
 * Mapeamento dos 3 sprites oficiais do Paulão ajoelhado despejando porcelanato líquido branco no piso:
 * - Quadrante 'esquerda' (Paulão olhando/despejando para a ESQUERDA): `paulao_direita_aplicando_mistura_1f495a46.png`
 * - Quadrante 'direita' (Paulão olhando/despejando para a DIREITA): `paulao_esquerda_aplicando_mistura_74ba5674.png`
 * - Quadrante 'frente' (Paulão de frente para a câmera despejando à frente): `paulao_frente_aplicando_mistura_311b598e.png`
 */
export const PAULAO_APLICANDO_MISTURA_SPRITES: Record<PaulaoQuadrant, string> = {
  frente: '/assets/aistudio/paulao_frente_aplicando_mistura_311b598e.png',
  costas: '/assets/aistudio/paulao_frente_aplicando_mistura_311b598e.png',
  esquerda: '/assets/aistudio/paulao_direita_aplicando_mistura_1f495a46.png',
  direita: '/assets/aistudio/paulao_esquerda_aplicando_mistura_74ba5674.png',
} as const;

export function getDoublePottingPourSpriteForQuadrant(quadrant: PaulaoQuadrant): string {
  return (
    PAULAO_DESPEJANDO_BALDE_SPRITES[quadrant] ||
    PAULAO_DESPEJANDO_BALDE_SPRITES.esquerda
  );
}

export function getFloorPourSpriteForQuadrant(quadrant: PaulaoQuadrant): string {
  return (
    PAULAO_APLICANDO_MISTURA_SPRITES[quadrant] ||
    PAULAO_APLICANDO_MISTURA_SPRITES.frente
  );
}

/**
 * Aplica máscara de recorte horizontal em canvas offscreen para remover exclusivamente a poça/respingo
 * no chão na faixa inferior (`y > cutRatio * height`) durante o Double Potting na bancada,
 * preservando 100% do Paulão, suas botas apoiadas no piso, o balde inclinado e o jato superior.
 */
export function applyBottomCutMaskToImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  cutSide: 'left' | 'right' | 'full' = 'full',
  cutRatio: number = DOUBLE_POTTING_BOTTOM_CUT_RATIO
): void {
  if (width <= 0 || height <= 0) return;
  const cutStartY = Math.floor(height * cutRatio);
  const featherRows = 3;
  const featherStartY = Math.max(0, cutStartY - featherRows);
  const leftSplashMaxX = Math.round(width * 0.50);
  const rightSplashMinX = Math.round(width * 0.64);

  for (let y = featherStartY; y < height; y++) {
    const isBelowCut = y > cutStartY;
    const alphaScale = isBelowCut
      ? 0
      : Math.max(0, (cutStartY - y) / Math.max(1, cutStartY - featherStartY));

    const xFrom = cutSide === 'right' ? rightSplashMinX : 0;
    const xTo = cutSide === 'left' ? leftSplashMaxX : width;

    for (let x = xFrom; x < xTo; x++) {
      const idx = (y * width + x) * 4;
      if (isBelowCut) {
        data[idx + 3] = 0;
      } else {
        data[idx + 3] = Math.round(data[idx + 3] * alphaScale);
      }
    }
  }
}

export const SPIRIT_LEVEL_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente_nivelador.png': '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png',
  'paulao_costas_nivelador.png': '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png',
  'paulao_direita_nivelador.png': '/assets/aistudio/paulao_direita_nivelador_c32777d3.png',
  'paulao_esquerda_nivelador.png': '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png',
  'paulao_frente_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_frente_andando_nivelador_pe_direito_89c5da7b.png',
  'paulao_frente_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_nivelador_pe_esquerdo_2a3361bd.png',
  'paulao_costas_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_costas_andando_nivelador_pe_direito_af36db2b.png',
  'paulao_costas_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_costas_andando_nivelador_pe_esquerdo_f1b6bf96.png',
  'paulao_direita_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_direita_andando_pe_direito_64886bd4.png',
  'paulao_direita_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_direita_andando_nivelador_pe_esquerdo_68202fe6.png',
  'paulao_esquerda_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_esquerda_andando_nivelador_pe_direito_e81b754c.png',
  'paulao_esquerda_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_pe_esquerdo_f216aab2.png',
  '/sprites/paulao_frente_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_frente_andando_nivelador_pe_direito_89c5da7b.png',
  '/sprites/paulao_frente_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_nivelador_pe_esquerdo_2a3361bd.png',
  '/sprites/paulao_costas_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_costas_andando_nivelador_pe_direito_af36db2b.png',
  '/sprites/paulao_costas_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_costas_andando_nivelador_pe_esquerdo_f1b6bf96.png',
  '/sprites/paulao_direita_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_direita_andando_pe_direito_64886bd4.png',
  '/sprites/paulao_direita_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_direita_andando_nivelador_pe_esquerdo_68202fe6.png',
  '/sprites/paulao_esquerda_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_esquerda_andando_nivelador_pe_direito_e81b754c.png',
  '/sprites/paulao_esquerda_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_pe_esquerdo_f216aab2.png',
  'paulao_frente_agachado_nivelador.png': '/assets/aistudio/paulao_frente_agachado_nivelador_70dd59af.png',
  'paulao_costas_agachado_nivelador.png': '/assets/aistudio/paulao_costas_agachado_nivelador_144b9fba.png',
  'paulao_direita_agachado_nivelador.png': '/assets/aistudio/paulao_direita_agachado_nivelador_2a6d97cf.png',
  'paulao_esquerda_agachado_nivelador.png': '/assets/aistudio/paulao_esquerda_agachado_nivelador_c5296967.png',
  'paulao_nivel_frente_em_pe.png': '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png',
  'paulao_nivel_costas_em_pe.png': '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png',
  'paulao_nivel_esquerda_em_pe.png': '/assets/aistudio/paulao_direita_nivelador_c32777d3.png',
  'paulao_nivel_direita_em_pe.png': '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png',
  'paulao_nivel_frente_agachado.png': '/assets/aistudio/paulao_frente_agachado_nivelador_70dd59af.png',
  'paulao_nivel_costas_agachado.png': '/assets/aistudio/paulao_costas_agachado_nivelador_144b9fba.png',
  'paulao_nivel_esquerda_agachado.png': '/assets/aistudio/paulao_direita_agachado_nivelador_2a6d97cf.png',
  'paulao_nivel_direita_agachado.png': '/assets/aistudio/paulao_esquerda_agachado_nivelador_c5296967.png',
  '/sprites/paulao_nivel_frente_em_pe.png': '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png',
  '/sprites/paulao_nivel_costas_em_pe.png': '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png',
  '/sprites/paulao_nivel_esquerda_em_pe.png': '/assets/aistudio/paulao_direita_nivelador_c32777d3.png',
  '/sprites/paulao_nivel_direita_em_pe.png': '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png',
  '/sprites/paulao_nivel_frente_agachado.png': '/assets/aistudio/paulao_frente_agachado_nivelador_70dd59af.png',
  '/sprites/paulao_nivel_costas_agachado.png': '/assets/aistudio/paulao_costas_agachado_nivelador_144b9fba.png',
  '/sprites/paulao_nivel_esquerda_agachado.png': '/assets/aistudio/paulao_direita_agachado_nivelador_2a6d97cf.png',
  '/sprites/paulao_nivel_direita_agachado.png': '/assets/aistudio/paulao_esquerda_agachado_nivelador_c5296967.png',
};

export const SPIRIT_LEVEL_SPRITE_FALLBACK_MAP: Record<string, string> = {
  '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png': '/sprites/paulao_frente.png',
  '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png': '/sprites/paulao_costas.png',
  '/assets/aistudio/paulao_direita_nivelador_c32777d3.png': '/sprites/paulao_direita.png',
  '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png': '/sprites/paulao_esquerda.png',
  '/assets/aistudio/paulao_frente_agachado_nivelador_70dd59af.png': '/assets/aistudio/paulao_agachado_frente_9e9d4816.png',
  '/assets/aistudio/paulao_costas_agachado_nivelador_144b9fba.png': '/assets/aistudio/paulao_agachado_costas_7db22711.png',
  '/assets/aistudio/paulao_direita_agachado_nivelador_2a6d97cf.png': '/assets/aistudio/paulao_agachado_direita_24352788.png',
  '/assets/aistudio/paulao_esquerda_agachado_nivelador_c5296967.png': '/assets/aistudio/paulao_agachado_esquerda_7519e107.png',
  '/assets/aistudio/paulao_frente_andando_nivelador_pe_direito_89c5da7b.png': '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png',
  '/assets/aistudio/paulao_frente_andando_nivelador_pe_esquerdo_2a3361bd.png': '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png',
  '/assets/aistudio/paulao_costas_andando_nivelador_pe_direito_af36db2b.png': '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png',
  '/assets/aistudio/paulao_costas_andando_nivelador_pe_esquerdo_f1b6bf96.png': '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png',
  '/assets/aistudio/paulao_direita_andando_pe_direito_64886bd4.png': '/assets/aistudio/paulao_direita_nivelador_c32777d3.png',
  '/assets/aistudio/paulao_direita_andando_nivelador_pe_esquerdo_68202fe6.png': '/assets/aistudio/paulao_direita_nivelador_c32777d3.png',
  '/assets/aistudio/paulao_esquerda_andando_nivelador_pe_direito_e81b754c.png': '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png',
  '/assets/aistudio/paulao_esquerda_andando_pe_esquerdo_f216aab2.png': '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png',
  '/sprites/paulao_frente_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_frente_andando_nivelador_pe_direito_89c5da7b.png',
  '/sprites/paulao_frente_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_nivelador_pe_esquerdo_2a3361bd.png',
  '/sprites/paulao_costas_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_costas_andando_nivelador_pe_direito_af36db2b.png',
  '/sprites/paulao_costas_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_costas_andando_nivelador_pe_esquerdo_f1b6bf96.png',
  '/sprites/paulao_direita_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_direita_andando_pe_direito_64886bd4.png',
  '/sprites/paulao_direita_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_direita_andando_nivelador_pe_esquerdo_68202fe6.png',
  '/sprites/paulao_esquerda_andando_nivelador_pe_direito.png': '/assets/aistudio/paulao_esquerda_andando_nivelador_pe_direito_e81b754c.png',
  '/sprites/paulao_esquerda_andando_nivelador_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_pe_esquerdo_f216aab2.png',
};

/**
 * Mapeamento Direcional dos 4 Sprites Oficiais da Régua de Nível em Pé (`estado: 'nivelando'`):
 * - Frente (Sul): `paulao_frente_nivelador_19a6bdda.png`
 * - Costas (Norte): `paulao_costas_nivelador_80a7e7b0.png`
 * - Esquerda (Oeste / olhando para a esquerda da tela): `paulao_direita_nivelador_c32777d3.png`
 * - Direita (Leste / olhando para a direita da tela): `paulao_esquerda_nivelador_133bca3f.png`
 */
export const PAULAO_NIVELANDO_SPRITES: Record<PaulaoQuadrant, string> = {
  frente: '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png',
  costas: '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png',
  esquerda: '/assets/aistudio/paulao_direita_nivelador_c32777d3.png',
  direita: '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png',
} as const;

/**
 * Mapeamento Direcional dos 4 Sprites Oficiais da Régua de Nível Agachado (`estado: 'medindo_nivel'`):
 * - Frente (Sul): `paulao_frente_agachado_nivelador_70dd59af.png`
 * - Costas (Norte): `paulao_costas_agachado_nivelador_144b9fba.png`
 * - Esquerda (Oeste / olhando para a esquerda da tela): `paulao_direita_agachado_nivelador_2a6d97cf.png`
 * - Direita (Leste / olhando para a direita da tela): `paulao_esquerda_agachado_nivelador_c5296967.png`
 */
export const PAULAO_MEDINDO_NIVEL_SPRITES: Record<PaulaoQuadrant, string> = {
  frente: '/assets/aistudio/paulao_frente_agachado_nivelador_70dd59af.png',
  costas: '/assets/aistudio/paulao_costas_agachado_nivelador_144b9fba.png',
  esquerda: '/assets/aistudio/paulao_direita_agachado_nivelador_2a6d97cf.png',
  direita: '/assets/aistudio/paulao_esquerda_agachado_nivelador_c5296967.png',
} as const;

export const SPIRIT_LEVEL_STEP_INTERVAL_SEC = 0.16;

/**
 * Conjunto completo dos 16 sprites 2D da Régua de Nível (`spirit_level`):
 * - PARADO (4 em pé)
 * - ANDANDO (8 de passo: pe_direito / pe_esquerdo por quadrante)
 * - CICLO_PASSOS (4 fases por quadrante a cada 0.16s: walkRight -> idle -> walkLeft -> idle)
 * - AGACHADO (4 medindo nível no piso)
 */
export const PAULAO_NIVELADOR_SPRITES = {
  PARADO: PAULAO_NIVELANDO_SPRITES,
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_frente_andando_nivelador_pe_direito_89c5da7b.png',
    frente_pe_esquerdo: '/assets/aistudio/paulao_frente_andando_nivelador_pe_esquerdo_2a3361bd.png',
    costas_pe_direito: '/assets/aistudio/paulao_costas_andando_nivelador_pe_direito_af36db2b.png',
    costas_pe_esquerdo: '/assets/aistudio/paulao_costas_andando_nivelador_pe_esquerdo_f1b6bf96.png',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_andando_pe_direito_64886bd4.png',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_andando_nivelador_pe_esquerdo_68202fe6.png',
    direita_pe_direito: '/assets/aistudio/paulao_esquerda_andando_nivelador_pe_direito_e81b754c.png',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_andando_pe_esquerdo_f216aab2.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_frente_andando_nivelador_pe_direito_89c5da7b.png',
      PAULAO_NIVELANDO_SPRITES.frente,
      '/assets/aistudio/paulao_frente_andando_nivelador_pe_esquerdo_2a3361bd.png',
      PAULAO_NIVELANDO_SPRITES.frente,
    ],
    costas: [
      '/assets/aistudio/paulao_costas_andando_nivelador_pe_direito_af36db2b.png',
      PAULAO_NIVELANDO_SPRITES.costas,
      '/assets/aistudio/paulao_costas_andando_nivelador_pe_esquerdo_f1b6bf96.png',
      PAULAO_NIVELANDO_SPRITES.costas,
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_andando_pe_direito_64886bd4.png',
      PAULAO_NIVELANDO_SPRITES.esquerda,
      '/assets/aistudio/paulao_direita_andando_nivelador_pe_esquerdo_68202fe6.png',
      PAULAO_NIVELANDO_SPRITES.esquerda,
    ],
    direita: [
      '/assets/aistudio/paulao_esquerda_andando_nivelador_pe_direito_e81b754c.png',
      PAULAO_NIVELANDO_SPRITES.direita,
      '/assets/aistudio/paulao_esquerda_andando_pe_esquerdo_f216aab2.png',
      PAULAO_NIVELANDO_SPRITES.direita,
    ],
  },
  AGACHADO: PAULAO_MEDINDO_NIVEL_SPRITES,
} as const;

export function getNivelandoSpriteForQuadrant(quadrant: PaulaoQuadrant): string {
  return PAULAO_NIVELANDO_SPRITES[quadrant] || PAULAO_NIVELANDO_SPRITES.frente;
}

export function getMedindoNivelSpriteForQuadrant(quadrant: PaulaoQuadrant): string {
  return PAULAO_MEDINDO_NIVEL_SPRITES[quadrant] || PAULAO_MEDINDO_NIVEL_SPRITES.frente;
}

export const TRENA_STEP_INTERVAL_SEC = 0.16;

export const TRENA_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente_trena.png': '/assets/aistudio/paulao_frente_trena_1bac8050.png',
  'paulao_frente_andnado_trena_pe_direito.png': '/assets/aistudio/paulao_frente_andnado_trena_pe_direito_5fd6bfba.png',
  'paulao_frente_andando_trena_pe_direito.png': '/assets/aistudio/paulao_frente_andnado_trena_pe_direito_5fd6bfba.png',
  'paulao_frente_andando_trena_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_trena_pe_esquerdo_83b6b851.png',
  'paulao_costas_trena.png': '/assets/aistudio/paulao_costas_trena_d6445da9.png',
  'paulao_costas_andando_trena_pe_direito.png': '/assets/aistudio/paulao_costas_andando_trena_pe_direito_cbfb8471.png',
  'paulao_costas_andando_trena_pe_esquerdo.png': '/assets/aistudio/paulao_costas_andando_trena_pe_esquerdo_1d520b70.png',
  'paulao_dirieta_trena.png': '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
  'paulao_direita_trena.png': '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
  'paulao_direita_andando_trena_pé_direito.png': '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png',
  'paulao_direita_andando_trena_p__direito.png': '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png',
  'paulao_direita_andando_trena_pe_direito.png': '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png',
  'paulao_direita_andando_trena_pe_esquerdo.png': '/assets/aistudio/paulao_direita_andando_trena_pe_esquerdo_e1e0e287.png',
  'paulao_esquerda_trena.png': '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png',
  'paulao_esquerda_andando_trena_pe_direito.png': '/assets/aistudio/paulao_esquerda_andando_trena_pe_direito_e1a6df10.png',
  'paulao_esquerda_andando_trena_pé_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png',
  'paulao_esquerda_andando_trena_p__esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png',
  'paulao_esquerda_andando_trena_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png',
  '/sprites/paulao_frente_trena.png': '/assets/aistudio/paulao_frente_trena_1bac8050.png',
  '/sprites/paulao_frente_andnado_trena_pe_direito.png': '/assets/aistudio/paulao_frente_andnado_trena_pe_direito_5fd6bfba.png',
  '/sprites/paulao_frente_andando_trena_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_trena_pe_esquerdo_83b6b851.png',
  '/sprites/paulao_costas_trena.png': '/assets/aistudio/paulao_costas_trena_d6445da9.png',
  '/sprites/paulao_costas_andando_trena_pe_direito.png': '/assets/aistudio/paulao_costas_andando_trena_pe_direito_cbfb8471.png',
  '/sprites/paulao_costas_andando_trena_pe_esquerdo.png': '/assets/aistudio/paulao_costas_andando_trena_pe_esquerdo_1d520b70.png',
  '/sprites/paulao_dirieta_trena.png': '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
  '/sprites/paulao_direita_andando_trena_pé_direito.png': '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png',
  '/sprites/paulao_direita_andando_trena_pe_esquerdo.png': '/assets/aistudio/paulao_direita_andando_trena_pe_esquerdo_e1e0e287.png',
  '/sprites/paulao_esquerda_trena.png': '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png',
  '/sprites/paulao_esquerda_andando_trena_pe_direito.png': '/assets/aistudio/paulao_esquerda_andando_trena_pe_direito_e1a6df10.png',
  '/sprites/paulao_esquerda_andando_trena_pé_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png',
};

export const TRENA_SPRITE_FALLBACK_MAP: Record<string, string> = {
  '/assets/aistudio/paulao_frente_trena_1bac8050.png': '/sprites/paulao_frente.png',
  '/assets/aistudio/paulao_costas_trena_d6445da9.png': '/sprites/paulao_costas.png',
  '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png': '/sprites/paulao_direita.png',
  '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png': '/sprites/paulao_esquerda.png',
  '/assets/aistudio/paulao_frente_andnado_trena_pe_direito_5fd6bfba.png': '/assets/aistudio/paulao_frente_trena_1bac8050.png',
  '/assets/aistudio/paulao_frente_andando_trena_pe_esquerdo_83b6b851.png': '/assets/aistudio/paulao_frente_trena_1bac8050.png',
  '/assets/aistudio/paulao_costas_andando_trena_pe_direito_cbfb8471.png': '/assets/aistudio/paulao_costas_trena_d6445da9.png',
  '/assets/aistudio/paulao_costas_andando_trena_pe_esquerdo_1d520b70.png': '/assets/aistudio/paulao_costas_trena_d6445da9.png',
  '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png': '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
  '/assets/aistudio/paulao_direita_andando_trena_pe_esquerdo_e1e0e287.png': '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
  '/assets/aistudio/paulao_esquerda_andando_trena_pe_direito_e1a6df10.png': '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png',
  '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png': '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png',
};

/**
 * Conjunto completo dos 12 sprites 2D da Trena a Laser (`laser_meter` / `carregando_trena`):
 * - Frente (Sul): Parado + Passada Direita + Passada Esquerda
 * - Costas (Norte): Parado + Passada Direita + Passada Esquerda
 * - Oeste (quadrante 'esquerda', olhando para a esquerda da tela): arquivos `paulao_dirieta_trena` / `paulao_direita_...`
 * - Leste (quadrante 'direita', olhando para a direita da tela): arquivos `paulao_esquerda_trena` / `paulao_esquerda_...`
 */
export const PAULAO_TRENA_SPRITES = {
  PARADO: {
    frente: '/assets/aistudio/paulao_frente_trena_1bac8050.png',
    costas: '/assets/aistudio/paulao_costas_trena_d6445da9.png',
    esquerda: '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
    direita: '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png',
  },
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_frente_andnado_trena_pe_direito_5fd6bfba.png',
    frente_pe_esquerdo: '/assets/aistudio/paulao_frente_andando_trena_pe_esquerdo_83b6b851.png',
    costas_pe_direito: '/assets/aistudio/paulao_costas_andando_trena_pe_direito_cbfb8471.png',
    costas_pe_esquerdo: '/assets/aistudio/paulao_costas_andando_trena_pe_esquerdo_1d520b70.png',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_andando_trena_pe_esquerdo_e1e0e287.png',
    direita_pe_direito: '/assets/aistudio/paulao_esquerda_andando_trena_pe_direito_e1a6df10.png',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_frente_andnado_trena_pe_direito_5fd6bfba.png',
      '/assets/aistudio/paulao_frente_trena_1bac8050.png',
      '/assets/aistudio/paulao_frente_andando_trena_pe_esquerdo_83b6b851.png',
      '/assets/aistudio/paulao_frente_trena_1bac8050.png',
    ],
    costas: [
      '/assets/aistudio/paulao_costas_andando_trena_pe_direito_cbfb8471.png',
      '/assets/aistudio/paulao_costas_trena_d6445da9.png',
      '/assets/aistudio/paulao_costas_andando_trena_pe_esquerdo_1d520b70.png',
      '/assets/aistudio/paulao_costas_trena_d6445da9.png',
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png',
      '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
      '/assets/aistudio/paulao_direita_andando_trena_pe_esquerdo_e1e0e287.png',
      '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
    ],
    direita: [
      '/assets/aistudio/paulao_esquerda_andando_trena_pe_direito_e1a6df10.png',
      '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png',
      '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png',
      '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png',
    ],
  },
} as const;

export const DESEMPENADEIRA_STEP_INTERVAL_SEC = 0.16;

export const DESEMPENADEIRA_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente_desempenadeira.png': '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
  'paulao_direita_desempenadeira.png': '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
  'paulao_esquerda_desempenadeira.png': '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
  'paulao_frente_andando_desempenadeira_pe_direito.png': '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_direito_92ff06b8.png',
  'paulao_frente_andando_desempenadeira_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_esquerdo_6930c1f7.png',
  'paulao_direita_andando_desempenadeira_pe_direito.png': '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_direito_97d239eb.png',
  'paulao_direita_andando_desempenadeira_pe_esquerdo.png': '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_esquerdo_b426f1f0.png',
  'paulao_esquerdo_andando_desempenadeira_pe_direito.png': '/assets/aistudio/paulao_esquerdo_andando_desempenadeira_pe_direito_ccd05b05.png',
  'paulao_esquerda_andando_desempenadeira_pe_direito.png': '/assets/aistudio/paulao_esquerdo_andando_desempenadeira_pe_direito_ccd05b05.png',
  'paulao_esquerda_andando_desempenadeira_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_desempenadeira_pe_esquerdo_5430cdad.png',
  '/sprites/paulao_frente_desempenadeira.png': '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
  '/sprites/paulao_direita_desempenadeira.png': '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
  '/sprites/paulao_esquerda_desempenadeira.png': '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
  '/sprites/paulao_frente_andando_desempenadeira_pe_direito.png': '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_direito_92ff06b8.png',
  '/sprites/paulao_frente_andando_desempenadeira_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_esquerdo_6930c1f7.png',
  '/sprites/paulao_direita_andando_desempenadeira_pe_direito.png': '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_direito_97d239eb.png',
  '/sprites/paulao_direita_andando_desempenadeira_pe_esquerdo.png': '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_esquerdo_b426f1f0.png',
  '/sprites/paulao_esquerdo_andando_desempenadeira_pe_direito.png': '/assets/aistudio/paulao_esquerdo_andando_desempenadeira_pe_direito_ccd05b05.png',
  '/sprites/paulao_esquerda_andando_desempenadeira_pe_direito.png': '/assets/aistudio/paulao_esquerdo_andando_desempenadeira_pe_direito_ccd05b05.png',
  '/sprites/paulao_esquerda_andando_desempenadeira_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_desempenadeira_pe_esquerdo_5430cdad.png',
  'paulao_frente_agachado_desempenadeira.png': '/assets/aistudio/paulao_frente_agachado_desempenadeira_b6538ced.png',
  'paulao_direita_agachado_desempenadeira.png': '/assets/aistudio/paulao_direita_agachado_desempenadeira_e8bf5df2.png',
  'paulao_esquerda_abaixado_desempenadeira.png': '/assets/aistudio/paulao_esquerda_abaixado_desempenadeira_e69775f6.png',
  'paulao_esquerda_agachado_desempenadeira.png': '/assets/aistudio/paulao_esquerda_abaixado_desempenadeira_e69775f6.png',
  '/sprites/paulao_frente_agachado_desempenadeira.png': '/assets/aistudio/paulao_frente_agachado_desempenadeira_b6538ced.png',
  '/sprites/paulao_direita_agachado_desempenadeira.png': '/assets/aistudio/paulao_direita_agachado_desempenadeira_e8bf5df2.png',
  '/sprites/paulao_esquerda_abaixado_desempenadeira.png': '/assets/aistudio/paulao_esquerda_abaixado_desempenadeira_e69775f6.png',
  '/assets/aistudio/paulao_frente_agachado_desempenadeira_b6538ced.png': '/assets/aistudio/paulao_frente_agachado_desempenadeira_b6538ced.png',
  '/assets/aistudio/paulao_direita_agachado_desempenadeira_e8bf5df2.png': '/assets/aistudio/paulao_direita_agachado_desempenadeira_e8bf5df2.png',
  '/assets/aistudio/paulao_esquerda_abaixado_desempenadeira_e69775f6.png': '/assets/aistudio/paulao_esquerda_abaixado_desempenadeira_e69775f6.png',
};

export const DESEMPENADEIRA_SPRITE_FALLBACK_MAP: Record<string, string> = {
  '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png': '/sprites/paulao_frente.png',
  '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png': '/sprites/paulao_direita.png',
  '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png': '/sprites/paulao_esquerda.png',
  '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_direito_92ff06b8.png': '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
  '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_esquerdo_6930c1f7.png': '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
  '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_direito_97d239eb.png': '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
  '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_esquerdo_b426f1f0.png': '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
  '/assets/aistudio/paulao_esquerdo_andando_desempenadeira_pe_direito_ccd05b05.png': '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
  '/assets/aistudio/paulao_esquerda_andando_desempenadeira_pe_esquerdo_5430cdad.png': '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
  '/assets/aistudio/paulao_frente_agachado_desempenadeira_b6538ced.png': '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
  '/assets/aistudio/paulao_direita_agachado_desempenadeira_e8bf5df2.png': '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
  '/assets/aistudio/paulao_esquerda_abaixado_desempenadeira_e69775f6.png': '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
};

/**
 * Conjunto completo dos 12 sprites 2D da Desempenadeira de Aço (`desempenadeira`):
 * - PARADO (frente, esquerda, direita; costas mapeado para frente pois não há sprite de costas)
 * - ANDANDO (frente_pe_esquerdo, frente_pe_direito, esquerda_pe_esquerdo, esquerda_pe_direito, direita_pe_esquerdo, direita_pe_direito)
 * - AGACHADO (3 sprites agachados aplicando massa/primer no chão: frente, direita [olhando esq], esquerda [olhando dir])
 */
export const PAULAO_DESEMPENADEIRA_SPRITES = {
  PARADO: {
    frente: '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
    costas: '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
    esquerda: '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
    direita: '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
  },
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_direito_92ff06b8.png',
    frente_pe_esquerdo: '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_esquerdo_6930c1f7.png',
    costas_pe_direito: '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_direito_92ff06b8.png',
    costas_pe_esquerdo: '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_esquerdo_6930c1f7.png',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_direito_97d239eb.png',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_esquerdo_b426f1f0.png',
    direita_pe_direito: '/assets/aistudio/paulao_esquerdo_andando_desempenadeira_pe_direito_ccd05b05.png',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_andando_desempenadeira_pe_esquerdo_5430cdad.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_direito_92ff06b8.png',
      '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
      '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_esquerdo_6930c1f7.png',
      '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
    ],
    costas: [
      '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_direito_92ff06b8.png',
      '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
      '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_esquerdo_6930c1f7.png',
      '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_direito_97d239eb.png',
      '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
      '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_esquerdo_b426f1f0.png',
      '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
    ],
    direita: [
      '/assets/aistudio/paulao_esquerdo_andando_desempenadeira_pe_direito_ccd05b05.png',
      '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
      '/assets/aistudio/paulao_esquerda_andando_desempenadeira_pe_esquerdo_5430cdad.png',
      '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
    ],
  },
  AGACHADO: {
    frente: '/assets/aistudio/paulao_frente_agachado_desempenadeira_b6538ced.png',
    costas: '/assets/aistudio/paulao_frente_agachado_desempenadeira_b6538ced.png',
    esquerda: '/assets/aistudio/paulao_direita_agachado_desempenadeira_e8bf5df2.png',
    direita: '/assets/aistudio/paulao_esquerda_abaixado_desempenadeira_e69775f6.png',
  },
} as const;

export function getDesempenadeiraCrouchSpriteForQuadrant(quadrant: PaulaoQuadrant): string {
  const safeQuad: PaulaoQuadrant = quadrant === 'costas' ? 'frente' : quadrant;
  return (
    PAULAO_DESEMPENADEIRA_SPRITES.AGACHADO[safeQuad] ||
    PAULAO_DESEMPENADEIRA_SPRITES.AGACHADO.frente
  );
}

export const RODO_DENTADO_STEP_INTERVAL_SEC = 0.22;

export const RODO_DENTADO_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente_parado_rodo_dentado.png': '/assets/aistudio/paulao_frente_rodo_dentado_f71e599a.jpg',
  'paulao_frente_rodo_dentado.png': '/assets/aistudio/paulao_frente_rodo_dentado_f71e599a.jpg',
  '/sprites/paulao_frente_parado_rodo_dentado.png': '/assets/aistudio/paulao_frente_rodo_dentado_f71e599a.jpg',
  'paulao_frente_andando_pe_direito_rodo_dentado.png': '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_direito_954e2848.jpg',
  'paulao_frente_andando_rodo_dentado_pe_direito.png': '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_direito_954e2848.jpg',
  '/sprites/paulao_frente_andando_pe_direito_rodo_dentado.png': '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_direito_954e2848.jpg',
  'paulao_frente_andando_pe_esquerdo_rodo_dentado.png': '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_esquerdo_c527e0f6.png',
  'paulao_frente_andando_rodo_dentado_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_esquerdo_c527e0f6.png',
  '/sprites/paulao_frente_andando_pe_esquerdo_rodo_dentado.png': '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_esquerdo_c527e0f6.png',
  'paulao_costas_parado_rodo_dentado.png': '/assets/aistudio/paulao_costas_rodo_dentado_97437ce4.jpg',
  'paulao_costas_rodo_dentado.png': '/assets/aistudio/paulao_costas_rodo_dentado_97437ce4.jpg',
  '/sprites/paulao_costas_parado_rodo_dentado.png': '/assets/aistudio/paulao_costas_rodo_dentado_97437ce4.jpg',
  'paulao_costas_andando_pe_direito_rodo_dentado.png': '/assets/aistudio/paulao_costas_andando_pe_direito_24da7026.jpg',
  '/sprites/paulao_costas_andando_pe_direito_rodo_dentado.png': '/assets/aistudio/paulao_costas_andando_pe_direito_24da7026.jpg',
  'paulao_costas_andando_pe_esquerdo_rodo_dentado.png': '/assets/aistudio/paulao_costas_andando_pe_esquerdo_88f4c221.jpg',
  '/sprites/paulao_costas_andando_pe_esquerdo_rodo_dentado.png': '/assets/aistudio/paulao_costas_andando_pe_esquerdo_88f4c221.jpg',
  'paulao_direita_parado_rodo_dentado.png': '/assets/aistudio/paulao_direita_rodo_dentado_83903a1b.jpg',
  'paulao_direita_rodo_dentado.png': '/assets/aistudio/paulao_direita_rodo_dentado_83903a1b.jpg',
  '/sprites/paulao_direita_parado_rodo_dentado.png': '/assets/aistudio/paulao_direita_rodo_dentado_83903a1b.jpg',
  'paulao_direita_andando_pe_direito_rodo_dentado.png': '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_direito_b3f28222.jpg',
  'paulao_direita_andando_rodo_dentado_pe_direito.png': '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_direito_b3f28222.jpg',
  '/sprites/paulao_direita_andando_pe_direito_rodo_dentado.png': '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_direito_b3f28222.jpg',
  'paulao_direita_andando_pe_esquerdo_rodo_dentado.png': '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_esquerdo_c26e3d42.jpg',
  'paulao_direita_andando_rodo_dentado_pe_esquerdo.png': '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_esquerdo_c26e3d42.jpg',
  '/sprites/paulao_direita_andando_pe_esquerdo_rodo_dentado.png': '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_esquerdo_c26e3d42.jpg',
  'paulao_esquerda_parado_rodo_dentado.png': '/assets/aistudio/paulao_esquerda_rodo_dentado_5be1ec8c.jpg',
  'paulao_esquerda_rodo_dentado.png': '/assets/aistudio/paulao_esquerda_rodo_dentado_5be1ec8c.jpg',
  '/sprites/paulao_esquerda_parado_rodo_dentado.png': '/assets/aistudio/paulao_esquerda_rodo_dentado_5be1ec8c.jpg',
  'paulao_esquerda_andando_pe_direito_rodo_dentado.png': '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_direito_7924c195.jpg',
  'paulao_esquerda_andando_rodo_dentado_pe_direito.png': '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_direito_7924c195.jpg',
  '/sprites/paulao_esquerda_andando_pe_direito_rodo_dentado.png': '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_direito_7924c195.jpg',
  'paulao_esquerda_andando_pe_esquerdo_rodo_dentado.png': '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_esquerdo_fa5030af.jpg',
  'paulao_esquerda_andando_rodo_dentado_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_esquerdo_fa5030af.jpg',
  '/sprites/paulao_esquerda_andando_pe_esquerdo_rodo_dentado.png': '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_esquerdo_fa5030af.jpg',
};

/**
 * Conjunto completo dos 12 sprites 2D oficiais do Rodo Dentado (`rodo_dentado` / `rodo_nivelador`):
 * - esquerda (olhando p/ esquerda da tela): arquivos `paulao_direita_*_rodo_dentado*.jpg`
 * - direita (olhando p/ direita da tela): arquivos `paulao_esquerda_*_rodo_dentado*.jpg`
 * Alternância fluida a cada 0.22s entre *_pe_direito e *_pe_esquerdo nas 4 direções.
 */
export const PAULAO_RODO_DENTADO_SPRITES = {
  PARADO: {
    frente: '/assets/aistudio/paulao_frente_rodo_dentado_f71e599a.jpg',
    costas: '/assets/aistudio/paulao_costas_rodo_dentado_97437ce4.jpg',
    esquerda: '/assets/aistudio/paulao_direita_rodo_dentado_83903a1b.jpg',
    direita: '/assets/aistudio/paulao_esquerda_rodo_dentado_5be1ec8c.jpg',
  },
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_direito_954e2848.jpg',
    frente_pe_esquerdo: '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_esquerdo_c527e0f6.png',
    costas_pe_direito: '/assets/aistudio/paulao_costas_andando_pe_direito_24da7026.jpg',
    costas_pe_esquerdo: '/assets/aistudio/paulao_costas_andando_pe_esquerdo_88f4c221.jpg',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_direito_b3f28222.jpg',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_esquerdo_c26e3d42.jpg',
    direita_pe_direito: '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_direito_7924c195.jpg',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_esquerdo_fa5030af.jpg',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_direito_954e2848.jpg',
      '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_esquerdo_c527e0f6.png',
      '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_direito_954e2848.jpg',
      '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_esquerdo_c527e0f6.png',
    ],
    costas: [
      '/assets/aistudio/paulao_costas_andando_pe_direito_24da7026.jpg',
      '/assets/aistudio/paulao_costas_andando_pe_esquerdo_88f4c221.jpg',
      '/assets/aistudio/paulao_costas_andando_pe_direito_24da7026.jpg',
      '/assets/aistudio/paulao_costas_andando_pe_esquerdo_88f4c221.jpg',
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_direito_b3f28222.jpg',
      '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_esquerdo_c26e3d42.jpg',
      '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_direito_b3f28222.jpg',
      '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_esquerdo_c26e3d42.jpg',
    ],
    direita: [
      '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_direito_7924c195.jpg',
      '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_esquerdo_fa5030af.jpg',
      '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_direito_7924c195.jpg',
      '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_esquerdo_fa5030af.jpg',
    ],
  },
} as const;

export const RODO_NIVELADOR_PROCEDURAL_PREFIX = 'procedural://rodo_nivelador|';

/**
 * Conjunto completo dos 12 sprites procedurais do Rodo Nivelador (`rodo_nivelador`):
 * Reaproveita os 12 sprites já carregados do Rodo Dentado em um HTMLCanvasElement offscreen,
 * substituindo a base amarela e os dentes vermelhos serrilhados por uma lâmina lisa de borracha
 * grafite escura (#1e293b) com leve reflexo metálico no suporte, preservando o cabo e o Paulão.
 */
export const PAULAO_RODO_NIVELADOR_SPRITES = {
  PARADO: {
    frente: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.PARADO.frente}`,
    costas: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.PARADO.costas}`,
    esquerda: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.PARADO.esquerda}`,
    direita: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.PARADO.direita}`,
  },
  ANDANDO: {
    frente_pe_direito: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.ANDANDO.frente_pe_direito}`,
    frente_pe_esquerdo: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.ANDANDO.frente_pe_esquerdo}`,
    costas_pe_direito: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.ANDANDO.costas_pe_direito}`,
    costas_pe_esquerdo: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.ANDANDO.costas_pe_esquerdo}`,
    esquerda_pe_direito: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.ANDANDO.esquerda_pe_direito}`,
    esquerda_pe_esquerdo: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.ANDANDO.esquerda_pe_esquerdo}`,
    direita_pe_direito: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.ANDANDO.direita_pe_direito}`,
    direita_pe_esquerdo: `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${PAULAO_RODO_DENTADO_SPRITES.ANDANDO.direita_pe_esquerdo}`,
  },
  CICLO_PASSOS: {
    frente: PAULAO_RODO_DENTADO_SPRITES.CICLO_PASSOS.frente.map(
      (u) => `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${u}`
    ),
    costas: PAULAO_RODO_DENTADO_SPRITES.CICLO_PASSOS.costas.map(
      (u) => `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${u}`
    ),
    esquerda: PAULAO_RODO_DENTADO_SPRITES.CICLO_PASSOS.esquerda.map(
      (u) => `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${u}`
    ),
    direita: PAULAO_RODO_DENTADO_SPRITES.CICLO_PASSOS.direita.map(
      (u) => `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${u}`
    ),
  },
} as const;

export const ORBITAL_SANDER_STEP_INTERVAL_SEC = 0.22;

export const LIXADEIRA_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente_lixadeira.png': '/assets/aistudio/paulao_frente_lixadeira_a38f8b6b.png',
  'paulao_frente_andando_lixadeira_pe_direito.png':
    '/assets/aistudio/paulao_frente_andando_lixadeira_pe_direito_ed67202f.png',
  'paulao_frente_andando_lixadeira_pe_esquerdo.png':
    '/assets/aistudio/paulao_frente_andando_lixadeira_pe_esquerdo_84d6abe6.png',
  'paulao_direita_andando_lixadeira_pe_direito.png':
    '/assets/aistudio/paulao_direita_andando_lixadeira_pe_direito_756d94ed.png',
  'paulao_direita_andando_lixadeira_pe_esquerdo.png':
    '/assets/aistudio/paulao_direita_andando_lixadeira_pe_esquerdo_e92d103f.png',
  'paulao_esquerda_andando_lixadeira_pe_direito.png':
    '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_direito_341e3ee6.png',
  'paulao_esquerda_andando_lixadeira_pe_esquerdo.png':
    '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_esquerdo_dfdb4ba8.png',
  'paulao_frente_agachado_usando_lixadeira.png':
    '/assets/aistudio/paulao_frente_agachado_usando_lixadeira_9b8d75ca.png',
};

/**
 * Conjunto completo dos 8 sprites oficiais da Lixadeira Orbital (`orbital_sander`):
 * - esquerda (olhando p/ esquerda da tela): `paulao_direita_andando_lixadeira_*.png`
 * - direita (olhando p/ direita da tela): `paulao_esquerda_andando_lixadeira_*.png`
 * - frente (parado e caminhando): `paulao_frente_lixadeira` + `pe_direito` / `pe_esquerdo`
 * - agachado: `paulao_frente_agachado_usando_lixadeira`
 */
export const PAULAO_LIXADEIRA_SPRITES = {
  PARADO: {
    frente: '/assets/aistudio/paulao_frente_lixadeira_a38f8b6b.png',
    costas: '/assets/aistudio/paulao_frente_lixadeira_a38f8b6b.png',
    esquerda: '/assets/aistudio/paulao_direita_andando_lixadeira_pe_direito_756d94ed.png',
    direita: '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_direito_341e3ee6.png',
  },
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_frente_andando_lixadeira_pe_direito_ed67202f.png',
    frente_pe_esquerdo: '/assets/aistudio/paulao_frente_andando_lixadeira_pe_esquerdo_84d6abe6.png',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_andando_lixadeira_pe_direito_756d94ed.png',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_andando_lixadeira_pe_esquerdo_e92d103f.png',
    direita_pe_direito: '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_direito_341e3ee6.png',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_esquerdo_dfdb4ba8.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_frente_andando_lixadeira_pe_direito_ed67202f.png',
      '/assets/aistudio/paulao_frente_andando_lixadeira_pe_esquerdo_84d6abe6.png',
      '/assets/aistudio/paulao_frente_andando_lixadeira_pe_direito_ed67202f.png',
      '/assets/aistudio/paulao_frente_andando_lixadeira_pe_esquerdo_84d6abe6.png',
    ],
    costas: [
      '/assets/aistudio/paulao_frente_andando_lixadeira_pe_direito_ed67202f.png',
      '/assets/aistudio/paulao_frente_andando_lixadeira_pe_esquerdo_84d6abe6.png',
      '/assets/aistudio/paulao_frente_andando_lixadeira_pe_direito_ed67202f.png',
      '/assets/aistudio/paulao_frente_andando_lixadeira_pe_esquerdo_84d6abe6.png',
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_andando_lixadeira_pe_direito_756d94ed.png',
      '/assets/aistudio/paulao_direita_andando_lixadeira_pe_esquerdo_e92d103f.png',
      '/assets/aistudio/paulao_direita_andando_lixadeira_pe_direito_756d94ed.png',
      '/assets/aistudio/paulao_direita_andando_lixadeira_pe_esquerdo_e92d103f.png',
    ],
    direita: [
      '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_direito_341e3ee6.png',
      '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_esquerdo_dfdb4ba8.png',
      '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_direito_341e3ee6.png',
      '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_esquerdo_dfdb4ba8.png',
    ],
  },
  AGACHADO: '/assets/aistudio/paulao_frente_agachado_usando_lixadeira_9b8d75ca.png',
} as const;

export const SAPATO_PREGO_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente _sapato_prego.png': '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
  'paulao_frente__sapato_prego.png': '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
  'paulao_frente_sapato_prego.png': '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
  'paulao_frente_andando_sapato_prego_pe_dirieto.png':
    '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_dirieto_266e1fda.png',
  'paulao_frente_andando_sapato_prego_pe_direito.png':
    '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_dirieto_266e1fda.png',
  'paulao_frente_andando_sapato_prego_pe_esquerdo.png':
    '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_esquerdo_e43dd1f5.png',
  'paulao_direita_andando_sapato_prego_pe_direito.png':
    '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_direito_1298ff25.png',
  'paulao_direita_andando_sapato_prego_pe_esquerdo.png':
    '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_esquerdo_a24d83bf.png',
  'paulao_esquerda_andando_sapato_prego_pe_direito.png':
    '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_direito_7565c707.png',
  'paulao_esquerda_andando_sapato_prego_pe_esquerdo.png':
    '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_esquerdo_ba765238.png',
};

/**
 * Conjunto completo dos 7 sprites nativos do Sapato Prego (`hasSpikedShoes === true`):
 * - esquerda (olhando p/ esquerda da tela): arquivos `paulao_direita_andando_sapato_prego_*.png`
 * - direita (olhando p/ direita da tela): arquivos `paulao_esquerda_andando_sapato_prego_*.png`
 *   (com `paulao_esquerda_andando_sapato_prego_pe_esquerdo_ba765238.png` espelhado horizontalmente no carregamento).
 */
export const PAULAO_SAPATO_PREGO_SPRITES = {
  PARADO: {
    frente: '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
    costas: '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
    esquerda: '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_direito_1298ff25.png',
    direita: '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_direito_7565c707.png',
  },
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_dirieto_266e1fda.png',
    frente_pe_esquerdo: '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_esquerdo_e43dd1f5.png',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_direito_1298ff25.png',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_esquerdo_a24d83bf.png',
    direita_pe_direito: '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_direito_7565c707.png',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_esquerdo_ba765238.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_dirieto_266e1fda.png',
      '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
      '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_esquerdo_e43dd1f5.png',
      '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
    ],
    costas: [
      '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_dirieto_266e1fda.png',
      '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
      '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_esquerdo_e43dd1f5.png',
      '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_direito_1298ff25.png',
      '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_esquerdo_a24d83bf.png',
      '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_direito_1298ff25.png',
      '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_esquerdo_a24d83bf.png',
    ],
    direita: [
      '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_direito_7565c707.png',
      '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_esquerdo_ba765238.png',
      '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_direito_7565c707.png',
      '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_esquerdo_ba765238.png',
    ],
  },
} as const;

/**
 * Conjunto completo dos 12 sprites 2D do Rolo Fura-Bolhas (`rolo_quebra_bolhas`):
 */
export const PAULAO_ROLO_SPRITES = {
  PARADO: {
    frente: '/sprites/paulao_frente_parado_rolo.png',
    costas: '/sprites/paulao_costas_parado_rolo.png',
    esquerda: '/sprites/paulao_direita_parado_rolo.png',
    direita: '/sprites/paulao_esquerda_parado_rolo.png',
  },
  ANDANDO: {
    frente_pe_direito: '/sprites/paulao_frente_andando_pe_direito_rolo.png',
    frente_pe_esquerdo: '/sprites/paulao_frente_andando_pe_esquerdo_rolo.png',
    costas_pe_direito: '/sprites/paulao_costas_andando_pe_direito_rolo.png',
    costas_pe_esquerdo: '/sprites/paulao_costas_andando_pe_esquerdo_rolo.png',
    esquerda_pe_direito: '/sprites/paulao_direita_andando_pe_direito_rolo.png',
    esquerda_pe_esquerdo: '/sprites/paulao_direita_andando_pe_esquerdo_rolo.png',
    direita_pe_direito: '/sprites/paulao_esquerda_andando_pe_direito_rolo.png',
    direita_pe_esquerdo: '/sprites/paulao_esquerda_andando_pe_esquerdo_rolo.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/sprites/paulao_frente_andando_pe_direito_rolo.png',
      '/sprites/paulao_frente_parado_rolo.png',
      '/sprites/paulao_frente_andando_pe_esquerdo_rolo.png',
      '/sprites/paulao_frente_parado_rolo.png',
    ],
    costas: [
      '/sprites/paulao_costas_andando_pe_direito_rolo.png',
      '/sprites/paulao_costas_parado_rolo.png',
      '/sprites/paulao_costas_andando_pe_esquerdo_rolo.png',
      '/sprites/paulao_costas_parado_rolo.png',
    ],
    esquerda: [
      '/sprites/paulao_direita_andando_pe_direito_rolo.png',
      '/sprites/paulao_direita_parado_rolo.png',
      '/sprites/paulao_direita_andando_pe_esquerdo_rolo.png',
      '/sprites/paulao_direita_parado_rolo.png',
    ],
    direita: [
      '/sprites/paulao_esquerda_andando_pe_direito_rolo.png',
      '/sprites/paulao_esquerda_parado_rolo.png',
      '/sprites/paulao_esquerda_andando_pe_esquerdo_rolo.png',
      '/sprites/paulao_esquerda_parado_rolo.png',
    ],
  },
} as const;

export const PAULAO_SOPRADOR_SPRITES = {
  PARADO: '/sprites/paulao_parado_soprador_termico.png',
  ATIVO: '/sprites/paulao_soprador_termico.png',
  CICLO_PASSOS: [
    '/sprites/paulao_soprador_termico.png',
    '/sprites/paulao_parado_soprador_termico.png',
    '/sprites/paulao_soprador_termico.png',
    '/sprites/paulao_parado_soprador_termico.png',
  ],
} as const;

export const DEFAULT_PAULAO_SPRITE = '/sprites/paulao_frente.png';

/**
 * Normaliza qualquer nome de arquivo (com ou sem diretório `/sprites/`, com extensão `.jpg` ou `.png`,
 * ou sem extensão) para o caminho oficial em `/sprites/*.png`.
 */
export function validarSpritePermitido(caminhoOuEstado: string): string {
  if (!caminhoOuEstado || typeof caminhoOuEstado !== 'string') {
    return DEFAULT_PAULAO_SPRITE;
  }
  const limpo = caminhoOuEstado.trim();
  if (limpo.startsWith(RODO_NIVELADOR_PROCEDURAL_PREFIX)) {
    const inner = validarSpritePermitido(limpo.slice(RODO_NIVELADOR_PROCEDURAL_PREFIX.length));
    return `${RODO_NIVELADOR_PROCEDURAL_PREFIX}${inner}`;
  }
  if ((ALLOWED_PAULAO_SPRITE_FILES as readonly string[]).includes(limpo)) {
    return limpo;
  }

  // Extrai o nome base sem diretório e sem extensão (.png ou .jpg)
  const baseName = limpo
    .replace(/^.*\/sprites\//, '')
    .replace(/^\//, '')
    .replace(/\.(png|jpg|jpeg)$/i, '');

  const aliasKey = `${baseName}.png`;
  if (RECIPIENTE_IMAGE_ASSET_ALIASES[aliasKey]) {
    return RECIPIENTE_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (RECIPIENTE_IMAGE_ASSET_ALIASES[limpo]) {
    return RECIPIENTE_IMAGE_ASSET_ALIASES[limpo];
  }
  if (MISTURADOR_IMAGE_ASSET_ALIASES[aliasKey]) {
    return MISTURADOR_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (MISTURADOR_IMAGE_ASSET_ALIASES[limpo]) {
    return MISTURADOR_IMAGE_ASSET_ALIASES[limpo];
  }
  if (GALAO_IMAGE_ASSET_ALIASES[aliasKey]) {
    return GALAO_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (GALAO_IMAGE_ASSET_ALIASES[limpo]) {
    return GALAO_IMAGE_ASSET_ALIASES[limpo];
  }
  if (AGACHADO_IMAGE_ASSET_ALIASES[aliasKey]) {
    return AGACHADO_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (AGACHADO_IMAGE_ASSET_ALIASES[limpo]) {
    return AGACHADO_IMAGE_ASSET_ALIASES[limpo];
  }
  if (PREPARANDO_MISTURA_IMAGE_ASSET_ALIASES[aliasKey]) {
    return PREPARANDO_MISTURA_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (PREPARANDO_MISTURA_IMAGE_ASSET_ALIASES[limpo]) {
    return PREPARANDO_MISTURA_IMAGE_ASSET_ALIASES[limpo];
  }
  if (SPIRIT_LEVEL_IMAGE_ASSET_ALIASES[aliasKey]) {
    return SPIRIT_LEVEL_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (SPIRIT_LEVEL_IMAGE_ASSET_ALIASES[limpo]) {
    return SPIRIT_LEVEL_IMAGE_ASSET_ALIASES[limpo];
  }
  if (TRENA_IMAGE_ASSET_ALIASES[aliasKey]) {
    return TRENA_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (TRENA_IMAGE_ASSET_ALIASES[limpo]) {
    return TRENA_IMAGE_ASSET_ALIASES[limpo];
  }
  if (DESPEJANDO_BALDE_IMAGE_ASSET_ALIASES[aliasKey]) {
    return DESPEJANDO_BALDE_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (DESPEJANDO_BALDE_IMAGE_ASSET_ALIASES[limpo]) {
    return DESPEJANDO_BALDE_IMAGE_ASSET_ALIASES[limpo];
  }
  if (DESEMPENADEIRA_IMAGE_ASSET_ALIASES[aliasKey]) {
    return DESEMPENADEIRA_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (DESEMPENADEIRA_IMAGE_ASSET_ALIASES[limpo]) {
    return DESEMPENADEIRA_IMAGE_ASSET_ALIASES[limpo];
  }
  if (RODO_DENTADO_IMAGE_ASSET_ALIASES[aliasKey]) {
    return RODO_DENTADO_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (SAPATO_PREGO_IMAGE_ASSET_ALIASES[aliasKey]) {
    return SAPATO_PREGO_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (SAPATO_PREGO_IMAGE_ASSET_ALIASES[limpo]) {
    return SAPATO_PREGO_IMAGE_ASSET_ALIASES[limpo];
  }
  if (LIXADEIRA_IMAGE_ASSET_ALIASES[aliasKey]) {
    return LIXADEIRA_IMAGE_ASSET_ALIASES[aliasKey];
  }
  if (LIXADEIRA_IMAGE_ASSET_ALIASES[limpo]) {
    return LIXADEIRA_IMAGE_ASSET_ALIASES[limpo];
  }
  if (RODO_DENTADO_IMAGE_ASSET_ALIASES[limpo]) {
    return RODO_DENTADO_IMAGE_ASSET_ALIASES[limpo];
  }

  const candidatoRootPng = `/${baseName}.png`;
  if ((ALLOWED_PAULAO_SPRITE_FILES as readonly string[]).includes(candidatoRootPng)) {
    return candidatoRootPng;
  }

  const candidatoPng = `/sprites/${baseName}.png`;
  if ((ALLOWED_PAULAO_SPRITE_FILES as readonly string[]).includes(candidatoPng)) {
    return candidatoPng;
  }

  return DEFAULT_PAULAO_SPRITE;
}
