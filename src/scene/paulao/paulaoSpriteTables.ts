/**
 * SISTEMA DE MOVIMENTAÇÃO 2.5D DO PAULÃO NAS 4 DIREÇÕES (CICLO COMPLETO PÉ DIREITO / PÉ ESQUERDO)
 *
 * 1. ESTADO PARADO (Idle):
 *    - Frente (Baixo): /sprites/paulao_frente.png
 *    - Costas (Cima):  /sprites/paulao_costas.png
 *    - Direita:        /sprites/paulao_direita.png
 *    - Esquerda:       /sprites/paulao_esquerda.png
 *
 * 2. ESTADO ANDANDO (Ciclo de 4 fases a cada 180ms: [Pé Direito -> Parado -> Pé Esquerdo -> Parado]):
 *    - Frente (Baixo): paulao_andando_frente_pe_direito <-> paulao_andando_frente_pe_esquerdo
 *    - Costas (Cima):  paulao_andando_costas_pe_direito <-> paulao_andando_costas_pe_esquerdo
 *    - Direita:        paulao_andando_direita_pe_direito <-> paulao_andando_direita_pe_esquerdo
 *    - Esquerda:       paulao_andando_esquerda_pe_direito <-> paulao_andando_esquerda_pe_esquerdo
 *    - Ré (Trás):      paulao_andando_tras_pe_direito <-> paulao_andando_tras_pe_esquerdo
 */

export type PaulaoViewMode = 'DIALOG' | 'APPLICATION';
export type GameStep = 'CLEANING' | 'MIXING' | 'POURING' | 'SPREADING';
export type PaulaoQuadrant = 'frente' | 'costas' | 'esquerda' | 'direita';

export const STANDING_MESH_SCALE_X = 1.0;
export const WALKING_MESH_SCALE_X = 1.0;
export const STEP_INTERVAL_SEC = 0.18; // 180ms por troca de pose (dentro da janela natural de 150ms a 200ms)
export const DEFAULT_PAULAO_GLB_URL = "/models/paulao_expressoes.glb";

export const PAULAO_SPRITES = {
  PARADO: {
    frente: '/sprites/paulao_frente.png',
    costas: '/sprites/paulao_costas.png',
    direita: '/sprites/paulao_direita.png',
    esquerda: '/sprites/paulao_esquerda.png',
  },
  ANDANDO: {
    frente_pe_direito: '/sprites/paulao_andando_frente_pe_direito.png',
    frente_pe_esquerdo: '/sprites/paulao_andando_frente_pe_esquerdo.png',
    costas_pe_direito: '/sprites/paulao_andando_costas_pe_direito.png',
    costas_pe_esquerdo: '/sprites/paulao_andando_costas_pe_esquerdo.png',
    direita_pe_direito: '/sprites/paulao_andando_direita_pe_direito.png',
    direita_pe_esquerdo: '/sprites/paulao_andando_direita_pe_esquerdo.png',
    esquerda_pe_direito: '/sprites/paulao_andando_esquerda_pe_direito.png',
    esquerda_pe_esquerdo: '/sprites/paulao_andando_esquerda_pe_esquerdo.png',
    tras_pe_direito: '/sprites/paulao_andando_tras_pe_direito.png',
    tras_pe_esquerdo: '/sprites/paulao_andando_tras_pe_esquerdo.png',
    // Aliases compatíveis com referências diretas por quadrante
    frente: '/sprites/paulao_andando_frente_pe_direito.png',
    costas: '/sprites/paulao_andando_costas_pe_direito.png',
    direita: '/sprites/paulao_andando_direita_pe_direito.png',
    esquerda: '/sprites/paulao_andando_esquerda_pe_direito.png',
    tras: '/sprites/paulao_andando_tras_pe_direito.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/sprites/paulao_andando_frente_pe_direito.png',
      '/sprites/paulao_frente.png',
      '/sprites/paulao_andando_frente_pe_esquerdo.png',
      '/sprites/paulao_frente.png',
    ],
    costas: [
      '/sprites/paulao_andando_costas_pe_direito.png',
      '/sprites/paulao_costas.png',
      '/sprites/paulao_andando_costas_pe_esquerdo.png',
      '/sprites/paulao_costas.png',
    ],
    // Tecla D / Seta Direita (eixo +X): exibe os sprites de perfil esquerdo (que olham para a direita da tela)
    direita: [
      '/sprites/paulao_andando_esquerda_pe_direito.png',
      '/sprites/paulao_esquerda.png',
      '/sprites/paulao_andando_esquerda_pe_esquerdo.png',
      '/sprites/paulao_esquerda.png',
    ],
    // Tecla A / Seta Esquerda (eixo -X): exibe os sprites de perfil direito (que olham para a esquerda da tela)
    esquerda: [
      '/sprites/paulao_andando_direita_pe_direito.png',
      '/sprites/paulao_direita.png',
      '/sprites/paulao_andando_direita_pe_esquerdo.png',
      '/sprites/paulao_direita.png',
    ],
    tras: [
      '/sprites/paulao_andando_tras_pe_direito.png',
      '/sprites/paulao_frente.png',
      '/sprites/paulao_andando_tras_pe_esquerdo.png',
      '/sprites/paulao_frente.png',
    ],
  },
  BASE: {
    frente_parado: '/sprites/paulao_frente.png',
    frente_andando: '/sprites/paulao_andando_frente_pe_direito.png',
    frente_pe_direito: '/sprites/paulao_andando_frente_pe_direito.png',
    frente_pe_esquerdo: '/sprites/paulao_andando_frente_pe_esquerdo.png',
    costas_parado: '/sprites/paulao_costas.png',
    costas_andando: '/sprites/paulao_andando_costas_pe_direito.png',
    costas_pe_direito: '/sprites/paulao_andando_costas_pe_direito.png',
    costas_pe_esquerdo: '/sprites/paulao_andando_costas_pe_esquerdo.png',
    tras_andando: '/sprites/paulao_andando_tras_pe_direito.png',
    tras_pe_direito: '/sprites/paulao_andando_tras_pe_direito.png',
    tras_pe_esquerdo: '/sprites/paulao_andando_tras_pe_esquerdo.png',
    direita_parado: '/sprites/paulao_direita.png',
    direita_andando: '/sprites/paulao_andando_direita_pe_direito.png',
    direita_pe_direito: '/sprites/paulao_andando_direita_pe_direito.png',
    direita_pe_esquerdo: '/sprites/paulao_andando_direita_pe_esquerdo.png',
    esquerda_parado: '/sprites/paulao_esquerda.png',
    esquerda_andando: '/sprites/paulao_andando_esquerda_pe_direito.png',
    esquerda_pe_direito: '/sprites/paulao_andando_esquerda_pe_direito.png',
    esquerda_pe_esquerdo: '/sprites/paulao_andando_esquerda_pe_esquerdo.png',
    centerY: 0.5,
  },
} as const;

export type VacuumStateFSM = 'LIVRE' | 'CARREGANDO_ASPIRADOR' | 'ASPIRANDO_PRIMEIRA_PESSOA';
export const VACUUM_CARRY_SPEED_MULTIPLIER = 0.85;

/**
 * Conjunto completo e exclusivo dos 12 sprites 2D dedicados para o Paulão carregando o Aspirador Industrial
 * nas 4 direções (Parado, Pé Direito e Pé Esquerdo), respeitando estritamente os nomes literais dos arquivos.
 */
export const PAULAO_ASPIRADOR_SPRITES = {
  PARADO: {
    frente: '/sprites/paulao_frente_aspirador.png',
    costas: '/sprites/paulao_costas_aspirador.png',
    // Perfil olhando para a esquerda da tela (arquivo com 'direita' no nome)
    direita: '/sprites/paulao_direita_aspirador.png',
    // Perfil olhando para a direita da tela (arquivo com 'esquerda' no nome)
    esquerda: '/sprites/paulao_esquerda_aspirador.png',
  },
  ANDANDO: {
    frente_pe_direito: '/sprites/paulao_frente_andando_pe_direito_aspirador.png',
    frente_pe_esquerdo: '/sprites/paulao_frente_andando_pe_esquerdo_aspirador.png',
    costas_pe_direito: '/sprites/paulao_costas_andando_pe_direito_aspirador.png',
    costas_pe_esquerdo: '/sprites/paulao_costas_andando_pe_esquerdo_aspirador.png',
    // Perfil olhando para a esquerda da tela (arquivos com 'direita' no nome)
    direita_pe_direito: '/sprites/paulao_direita_andando_pe_direito.png',
    direita_pe_esquerdo: '/sprites/paulao_direita_andando_pe_esquerdo_aspirador.png',
    // Perfil olhando para a direita da tela (arquivos com 'esquerda' no nome)
    esquerda_pe_direito: '/sprites/paulao_esquerda_andando_pe_direito_aspirador.png',
    esquerda_pe_esquerdo: '/sprites/paulo_esquerda_andando_pe_esquerdo.png',
  },
  CICLO_PASSOS: {
    // Passada em 4 tempos claros: [0: Parado -> 1: Passo Direito -> 2: Parado -> 3: Passo Esquerdo]
    frente: [
      '/sprites/paulao_frente_aspirador.png',
      '/sprites/paulao_frente_andando_pe_direito_aspirador.png',
      '/sprites/paulao_frente_aspirador.png',
      '/sprites/paulao_frente_andando_pe_esquerdo_aspirador.png',
    ],
    // Costas com aspirador: alterna fluidamente entre Parado -> Passo Esquerdo -> Parado -> Passo Direito (com compensação)
    costas: [
      '/sprites/paulao_costas_aspirador.png',
      '/sprites/paulao_costas_andando_pe_esquerdo_aspirador.png',
      '/sprites/paulao_costas_aspirador.png',
      '/sprites/paulao_costas_andando_pe_direito_aspirador.png',
    ],
    // Tecla D / Seta Direita (eixo +X, quadrante 'direita'): exibe os sprites olhando para a direita da tela (arquivos com 'esquerda' no nome)
    direita: [
      '/sprites/paulao_esquerda_andando_pe_direito_aspirador.png',
      '/sprites/paulao_esquerda_aspirador.png',
      '/sprites/paulo_esquerda_andando_pe_esquerdo.png',
      '/sprites/paulao_esquerda_aspirador.png',
    ],
    // Tecla A / Seta Esquerda (eixo -X, quadrante 'esquerda'): exibe os sprites olhando para a esquerda da tela (arquivos com 'direita' no nome)
    esquerda: [
      '/sprites/paulao_direita_andando_pe_direito.png',
      '/sprites/paulao_direita_aspirador.png',
      '/sprites/paulao_direita_andando_pe_esquerdo_aspirador.png',
      '/sprites/paulao_direita_aspirador.png',
    ],
  },
} as const;

export const BUCKET_IDLE_FRAME_DURATION_SEC = 0.18; // Frames de apoio [0 e 2]: 0.18s (sensação de pé plantado)
export const BUCKET_STEP_FRAME_DURATION_SEC = 0.11; // Frames de transição [1 e 3]: 0.11s (quadro rápido de passagem, anti-marcha)
export const BUCKET_ASYMMETRIC_FRAME_DURATIONS = [
  BUCKET_IDLE_FRAME_DURATION_SEC,
  BUCKET_STEP_FRAME_DURATION_SEC,
  BUCKET_IDLE_FRAME_DURATION_SEC,
  BUCKET_STEP_FRAME_DURATION_SEC,
] as const;
export const BUCKET_TOTAL_CYCLE_DURATION_SEC =
  BUCKET_IDLE_FRAME_DURATION_SEC * 2 + BUCKET_STEP_FRAME_DURATION_SEC * 2; // 0.58s
export const BUCKET_STEP_INTERVAL_SEC = 0.15;
export const BUCKET_WALK_STEP_INTERVAL_SEC = 0.22; // Alterna a cada 0.22s entre pe_esquerdo e pe_direito com o balde
export const BUCKET_CARRY_SPEED_MULTIPLIER = 0.85; // Multiplicador de 0.85x na velocidade padrão ao carregar o balde cheio
export const BUCKET_DROP_OFFSET_DISTANCE = 1.2; // Distância à frente do personagem (1.2m no plano X/Z) ao soltar o balde
export const BUCKET_PICKUP_RADIUS = 1.95; // Raio de ação consistente (1.95m no plano X/Z) para pegar baldes e itens no cenário

/**
 * Calcula o índice da fase [0: Idle, 1: Passo Direito, 2: Idle, 3: Passo Esquerdo]
 * usando o tempo assimétrico [0.18s, 0.11s, 0.18s, 0.11s] para eliminar o efeito de "passada esticada / marcha".
 */
export const MIXER_PROFILE_ASYMMETRIC_FRAME_DURATIONS = [0.17, 0.10, 0.17, 0.10] as const;
export const MIXER_PROFILE_TOTAL_CYCLE_DURATION_SEC = 0.54; // 0.17 + 0.10 + 0.17 + 0.10

export function getBucketAsymmetricPhaseIndex(
  walkCycleTimer: number,
  isMixerProfile = false
): 0 | 1 | 2 | 3 {
  const durations = isMixerProfile
    ? MIXER_PROFILE_ASYMMETRIC_FRAME_DURATIONS
    : BUCKET_ASYMMETRIC_FRAME_DURATIONS;
  const total = isMixerProfile
    ? MIXER_PROFILE_TOTAL_CYCLE_DURATION_SEC
    : BUCKET_TOTAL_CYCLE_DURATION_SEC;
  const t = (((walkCycleTimer + 1e-6) % total) + total) % total;
  const d0 = durations[0];
  const d1 = d0 + durations[1];
  const d2 = d1 + durations[2];
  if (t < d0) return 0;
  if (t < d1) return 1;
  if (t < d2) return 2;
  return 3;
}

export const RECIPIENTE_PRESERVED_MARKER = true;

/**
 * Conjunto completo dos sprites 2D dedicados para o Paulão carregando o Recipiente Graduado Transparente
 * (`mixing_bucket` / `bucket_2` / `carregando_recipiente`):
 * - Frente (Sul): Idle (`paulao_frente_recipiente_6babe046.jpg`), Andando (`paulao_andando_frente_recipiente_83af65ad.jpg`)
 * - Costas (Norte): Idle (`paulao_costas_recipiente.png`), Passo Direito e Passo Esquerdo
 * - Esquerda (Oeste / olhando para a esquerda da tela): `paulao_direita_andando_recipiente_b6e58d87.jpg`
 * Sprites PNG transparentes oficiais do Paulão carregando o Recipiente (Cheio vs. Vazio):
 */
export const PAULAO_RECIPIENTE_CHEIO_SPRITES = {
  PARADO: {
    frente: '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
    costas: '/sprites/paulao_costas_recipiente.png',
    direita: '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
    esquerda: '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  },
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
    frente_pe_esquerdo: '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_esquerdo_a21321ea.png',
    costas_pe_direito: '/sprites/paulao_andando_costas_recipiente_pe_direito.png',
    costas_pe_esquerdo: '/sprites/paulao_costas_andando_recipiente_pe_esquerdo.png',
    direita_pe_direito: '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_balde_cheio_pe_esquerdo_5b1d508e.png',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_balde_cheio_pe_direito_a8125938.png',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
      '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
      '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
      '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_esquerdo_a21321ea.png',
    ],
    costas: [
      '/sprites/paulao_costas_recipiente.png',
      '/sprites/paulao_andando_costas_recipiente_pe_direito.png',
      '/sprites/paulao_costas_recipiente.png',
      '/sprites/paulao_costas_andando_recipiente_pe_esquerdo.png',
    ],
    direita: [
      '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
      '/assets/aistudio/paulao_esquerda_balde_cheio_pe_esquerdo_5b1d508e.png',
      '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
      '/assets/aistudio/paulao_esquerda_balde_cheio_pe_esquerdo_5b1d508e.png',
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_balde_cheio_pe_direito_a8125938.png',
      '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
      '/assets/aistudio/paulao_direita_balde_cheio_pe_direito_a8125938.png',
      '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
    ],
  },
} as const;

export const PAULAO_RECIPIENTE_VAZIO_SPRITES = {
  PARADO: {
    frente: '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png',
    costas: '/sprites/paulao_costas_recipiente.png',
    direita: '/assets/aistudio/paulao_esquerda_balde_vazio_14c981bf.png',
    esquerda: '/assets/aistudio/paulao_direita_balde_vazio_ddc4ef18.png',
  },
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_frente_balde_vazio_andando_pe_direito.png',
    frente_pe_esquerdo: '/assets/aistudio/paulao_frente_balde_vazio_andando_pe_esquerdo.png',
    costas_pe_direito: '/sprites/paulao_andando_costas_recipiente_pe_direito.png',
    costas_pe_esquerdo: '/sprites/paulao_costas_andando_recipiente_pe_esquerdo.png',
    direita_pe_direito: '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_direito_3f26a1cd.png',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_esquerdo_becfde0e.png',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_balde_vazio_andando_pe_direito_f73fa905.png',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_balde_vazio_andando_pe_esquerdo_b45cbbe1.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png',
      '/assets/aistudio/paulao_frente_balde_vazio_andando_pe_direito.png',
      '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png',
      '/assets/aistudio/paulao_frente_balde_vazio_andando_pe_esquerdo.png',
    ],
    costas: [
      '/sprites/paulao_costas_recipiente.png',
      '/sprites/paulao_andando_costas_recipiente_pe_direito.png',
      '/sprites/paulao_costas_recipiente.png',
      '/sprites/paulao_costas_andando_recipiente_pe_esquerdo.png',
    ],
    direita: [
      '/assets/aistudio/paulao_esquerda_balde_vazio_14c981bf.png',
      '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_direito_3f26a1cd.png',
      '/assets/aistudio/paulao_esquerda_balde_vazio_14c981bf.png',
      '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_esquerdo_becfde0e.png',
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_balde_vazio_ddc4ef18.png',
      '/assets/aistudio/paulao_direita_balde_vazio_andando_pe_direito_f73fa905.png',
      '/assets/aistudio/paulao_direita_balde_vazio_ddc4ef18.png',
      '/assets/aistudio/paulao_direita_balde_vazio_andando_pe_esquerdo_b45cbbe1.png',
    ],
  },
} as const;

export const PAULAO_RECIPIENTE_SPRITES = PAULAO_RECIPIENTE_CHEIO_SPRITES;

export const RECIPIENTE_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente_recipiente.png': '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
  'paulao_frente_recipiente.jpg': '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
  'paulao_frente_balde_cheio.png': '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
  'paulao_andando_frente_recipiente.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
  'paulao_andando_frente_recipiente.jpg': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
  'paulao_frente_andando_recipiente_pe_direito.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
  'paulao_andando_frente_pe_direito_recipiente.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
  'paulao_frente_andando_balde_cheio_pe_direito.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
  'paulao_frente_andando_recipiente_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_esquerdo_a21321ea.png',
  'paulao_andando_frente_pe_esquerdo_recipiente.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_esquerdo_a21321ea.png',
  'paulao_frente_andando_balde_cheio_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_esquerdo_a21321ea.png',
  'paulao_balde_cheio_andando_pe_direito.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
  'paulao_balde_cheio_andando_pe_esquerdo.png': '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_esquerdo_a21321ea.png',
  'paulao_costas_recipiente.png': '/sprites/paulao_costas_recipiente.png',
  'paulao_direita_recipiente.png': '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  'paulao_direita_andando_recipiente.png': '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  'paulao_direita_andando_recipiente.jpg': '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  'paulao_esquerda_recipiente.png': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
  'paulao_esquerda_andando_recipiente.png': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
  'paulao_esquerda_andando_recipiente.jpg': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
  'paulao_andando_costas_recipiente_pe_direito.png': '/sprites/paulao_andando_costas_recipiente_pe_direito.png',
  'paulao_costas_andando_recipiente_pe_esquerdo.png': '/sprites/paulao_costas_andando_recipiente_pe_esquerdo.png',
  'paulao_andando_costas_pe_esquerdo.png': '/sprites/paulao_costas_andando_recipiente_pe_esquerdo.png',
  'paulao_direita_andando_recipiente_pe_direito.png': '/assets/aistudio/paulao_direita_balde_cheio_pe_direito_a8125938.png',
  'paulao_direita_andando_recipiente_pe_esquerdo.png': '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  'paulao_esquerda_andando_recipiente_pe_direito.png': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
  'paulao_esquerda_andando_recipiente_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_esquerdo_5b1d508e.png',
  'paulao_frente_balde_vazio.png': '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png',
  'paulao_frente_balde_vazio_andando_pe_direito.png': '/assets/aistudio/paulao_frente_balde_vazio_andando_pe_direito.png',
  'paulao_frente_balde_vazio_andando_pe_esquerdo.png': '/assets/aistudio/paulao_frente_balde_vazio_andando_pe_esquerdo.png',
  'paulao_direita_balde_vazio.png': '/assets/aistudio/paulao_direita_balde_vazio_ddc4ef18.png',
  'paulao_direita_balde_vazio_andando_pe_direito.png': '/assets/aistudio/paulao_direita_balde_vazio_andando_pe_direito_f73fa905.png',
  'paulao_direita_balde_vazio_andando_pe_esquerdo.png': '/assets/aistudio/paulao_direita_balde_vazio_andando_pe_esquerdo_b45cbbe1.png',
  'paulao_esquerda_balde_vazio.png': '/assets/aistudio/paulao_esquerda_balde_vazio_14c981bf.png',
  'paulao_esquerda_balde_vazio_andando_pe_direito.png': '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_direito_3f26a1cd.png',
  'paulao_esquerda_balde_vazio_andando_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_esquerdo_becfde0e.png',
  'paulao_direita_balde_cheio_pe_direito.png': '/assets/aistudio/paulao_direita_balde_cheio_pe_direito_a8125938.png',
  'paulao_direita_balde_cheio_pe_esquerdo.png': '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  'paulao_esquerda_balde_cheio_pe_direito.png': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
  'paulao_esquerda_balde_cheio_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_esquerdo_5b1d508e.png',
  'paulao_direita_balde_cheio_andando_pe_esquerda.png': '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  'paulao_direita_balde_cheio_direita_andando_pe_direito.png': '/assets/aistudio/paulao_direita_balde_cheio_pe_direito_a8125938.png',
  'paulao_esquerda_balde_cheio_andando_pe_direito.png': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
  'paulao_esquerda_balde_cheio_direita_andando_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_balde_cheio_pe_esquerdo_5b1d508e.png',
  'recipiente.jpg': '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
  'recipiente.png': '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
};

/**
 * Conjunto oficial dos 6 sprites PNG anexados do Paulão carregando Galão (Resina A ou Galão Catalisador B).
 */
export const PAULAO_GALAO_SPRITES = {
  PARADO: {
    frente: '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
    costas: '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
    esquerda: '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
    direita: '/assets/aistudio/paulao_esquerda_resina_056630ca.png',
  },
  ANDANDO: {
    frente_pe_direito: '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
    frente_pe_esquerdo: '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png',
    costas_pe_direito: '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
    costas_pe_esquerdo: '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
    esquerda_pe_direito: '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
    esquerda_pe_esquerdo: '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png',
    direita_pe_direito: '/assets/aistudio/paulao_esquerda_resina_pe_direito_bbe97fba.png',
    direita_pe_esquerdo: '/assets/aistudio/paulao_esquerda_resina_pe_esquerdo_cffa7d98.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
      '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png',
      '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
      '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png',
    ],
    costas: [
      '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
      '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
      '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
      '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
    ],
    esquerda: [
      '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
      '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png',
      '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
      '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png',
    ],
    direita: [
      '/assets/aistudio/paulao_esquerda_resina_056630ca.png',
      '/assets/aistudio/paulao_esquerda_resina_pe_direito_bbe97fba.png',
      '/assets/aistudio/paulao_esquerda_resina_056630ca.png',
      '/assets/aistudio/paulao_esquerda_resina_pe_esquerdo_cffa7d98.png',
    ],
  },
} as const;

export const GALAO_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_costas_resina.png': '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
  'paulao_direita_resina.png': '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
  'paulao_direita_resina_pe_esquerdo.png': '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png',
  'paulao_esquerda_resina.png': '/assets/aistudio/paulao_esquerda_resina_056630ca.png',
  'paulao_esquerda_resina_pe_direito.png': '/assets/aistudio/paulao_esquerda_resina_pe_direito_bbe97fba.png',
  'paulao_esquerda_resina_pe_esquerdo.png': '/assets/aistudio/paulao_esquerda_resina_pe_esquerdo_cffa7d98.png',
};

/**
 * Conjunto completo dos 12 sprites 2D dedicados para o Paulão carregando o Misturador Mecânico (Furadeira com Haste)
 * (`drill_mixer` / `misturador` / `carregando_misturador`):
 * - Frente (Sul): [0: Idle -> 1: Passo Direito -> 2: Idle -> 3: Passo Esquerdo (composto)]
 * - Costas (Norte): [0: Idle -> 1: Passo Direito -> 2: Idle -> 3: Passo Esquerdo (composto)]
 * - Esquerda (Oeste): [0: Idle -> 1: Passo Esquerdo à frente -> 2: Idle -> 3: Passo Direito à frente (composto)]
 * - Direita (Leste): [0: Idle -> 1: Passo Direito -> 2: Idle -> 3: Passo Esquerdo (composto)]
 */
export const PAULAO_MISTURADOR_SPRITES = {
  PARADO: {
    frente: '/sprites/paulao_frente_misturador.png',
    costas: '/sprites/paulao_costas_misturador.png',
    esquerda: '/sprites/paulao_direita_misturador.png',
    direita: '/sprites/paulao_esquerda_misturador.png',
  },
  ANDANDO: {
    frente_pe_direito: '/sprites/paulao_frente_andando_misturador_pe_direito.png',
    frente_pe_esquerdo: '/sprites/paulao_frente_andando_misturador_pe_esquerdo.png',
    costas_pe_direito: '/sprites/paulao_costas_andando_misturador_pe_direito.png',
    costas_pe_esquerdo: '/sprites/paulao_costas_andando_misturador_pe_esquerdo.png',
    esquerda_pe_direito: '/sprites/paulao_direita_andando_misturador_pe_direito.png',
    esquerda_pe_esquerdo: '/sprites/paulao_direita_andando_misturador_pe_esquerdo.png',
    direita_pe_direito: '/sprites/paulao_esquerda_andando_misturador_pe_direito.png',
    direita_pe_esquerdo: '/sprites/paulao_esquerda_andando_misturador_pe_esquerdo.png',
  },
  CICLO_PASSOS: {
    frente: [
      '/sprites/paulao_frente_misturador.png',
      '/sprites/paulao_frente_andando_misturador_pe_direito.png',
      '/sprites/paulao_frente_misturador.png',
      '/sprites/paulao_frente_andando_misturador_pe_esquerdo.png',
    ],
    costas: [
      '/sprites/paulao_costas_misturador.png',
      '/sprites/paulao_costas_andando_misturador_pe_direito.png',
      '/sprites/paulao_costas_misturador.png',
      '/sprites/paulao_costas_andando_misturador_pe_esquerdo.png',
    ],
    esquerda: [
      '/sprites/paulao_direita_misturador.png',
      '/sprites/paulao_direita_andando_misturador_pe_esquerdo.png',
      '/sprites/paulao_direita_misturador.png',
      '/sprites/paulao_direita_andando_misturador_pe_direito.png',
    ],
    direita: [
      '/sprites/paulao_esquerda_misturador.png',
      '/sprites/paulao_esquerda_andando_misturador_pe_direito.png',
      '/sprites/paulao_esquerda_misturador.png',
      '/sprites/paulao_esquerda_andando_misturador_pe_esquerdo.png',
    ],
  },
} as const;

export const MISTURADOR_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_frente_misturador.png': '/sprites/paulao_frente_misturador.png',
  'paulao_frente_andando_misturador_pe_direito.png': '/sprites/paulao_frente_andando_misturador_pe_direito.png',
  'paulao_frente_andando_misturador_pe_esquerdo.png': '/sprites/paulao_frente_andando_misturador_pe_esquerdo.png',
  'paulao_costas_misturador.png': '/sprites/paulao_costas_misturador.png',
  'paulao_costas_andando_misturador_pe_direito.png': '/sprites/paulao_costas_andando_misturador_pe_direito.png',
  'paulao_costas_andando_misturador_pe_esquerdo.png': '/sprites/paulao_costas_andando_misturador_pe_esquerdo.png',
  'paulao_direita_misturador.png': '/sprites/paulao_direita_misturador.png',
  'paulao_direita_andando_misturador_pe_direito.png': '/sprites/paulao_direita_andando_misturador_pe_direito.png',
  'paulao_direita_andando_misturador_pe_direito_2.png': '/sprites/paulao_direita_andando_misturador_pe_direito.png',
  'paulao_direita_andando_misturador_pe_esquerdo.png': '/sprites/paulao_direita_andando_misturador_pe_esquerdo.png',
  'paulao_esquerda_misturador.png': '/sprites/paulao_esquerda_misturador.png',
  'paulao_esquerda_andando_misturador_pe_direito.png': '/sprites/paulao_esquerda_andando_misturador_pe_direito.png',
  'paulao_esquerda_andando_misturador_pe_esquerdo.png': '/sprites/paulao_esquerda_andando_misturador_pe_esquerdo.png',
  'paulao_misturador.png': '/sprites/paulao_frente_misturador.png',
  'paulao_misturador_andando.png': '/sprites/paulao_frente_andando_misturador_pe_direito.png',
  'paulao_parado_misturador.png': '/sprites/paulao_frente_misturador.png',
  'paulao_parado_misturador.jpg': '/sprites/paulao_frente_misturador.png',
};

/**
 * Apenas estes dois frames de pé esquerdo (frente e costas com aspirador) possuem a arte original
 * espelhada horizontalmente e recebem `wrapS = RepeatWrapping`, `repeat.x = -1`, `offset.x = 1`.
 */
export const MIRRORED_VACUUM_LEFT_FOOT_SPRITES = [
  '/sprites/paulao_frente_andando_pe_esquerdo_aspirador.png',
  '/sprites/paulao_costas_andando_pe_esquerdo_aspirador.png',
] as const;

export function isMirroredVacuumLeftFootSprite(url: string | null | undefined): boolean {
  if (!url) return false;
  return (MIRRORED_VACUUM_LEFT_FOOT_SPRITES as readonly string[]).includes(url);
}

export const ALLOWED_PAULAO_SPRITE_FILES = [
  '/sprites/paulao_frente.png',
  '/sprites/paulao_costas.png',
  '/sprites/paulao_direita.png',
  '/sprites/paulao_esquerda.png',
  '/sprites/paulao_andando_frente_pe_direito.png',
  '/sprites/paulao_andando_frente_pe_esquerdo.png',
  '/sprites/paulao_andando_costas_pe_direito.png',
  '/sprites/paulao_andando_costas_pe_esquerdo.png',
  '/sprites/paulao_andando_direita_pe_direito.png',
  '/sprites/paulao_andando_direita_pe_esquerdo.png',
  '/sprites/paulao_andando_esquerda_pe_direito.png',
  '/sprites/paulao_andando_esquerda_pe_esquerdo.png',
  '/sprites/paulao_andando_tras_pe_direito.png',
  '/sprites/paulao_andando_tras_pe_esquerdo.png',
  // 12 sprites exclusivos do Aspirador Industrial:
  '/sprites/paulao_frente_aspirador.png',
  '/sprites/paulao_frente_andando_pe_direito_aspirador.png',
  '/sprites/paulao_frente_andando_pe_esquerdo_aspirador.png',
  '/sprites/paulao_costas_aspirador.png',
  '/sprites/paulao_costas_andando_pe_direito_aspirador.png',
  '/sprites/paulao_costas_andando_pe_esquerdo_aspirador.png',
  '/sprites/paulao_direita_aspirador.png',
  '/sprites/paulao_direita_andando_pe_direito.png',
  '/sprites/paulao_direita_andando_pe_esquerdo_aspirador.png',
  '/sprites/paulao_esquerda_aspirador.png',
  '/sprites/paulao_esquerda_andando_pe_direito_aspirador.png',
  '/sprites/paulo_esquerda_andando_pe_esquerdo.png',
  // Sprites PNG reais exclusivos do Recipiente Graduado (Cheio Branco Nativo e Vazio):
  '/assets/aistudio/paulao_frente_balde_cheio_ba7d7078.png',
  '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_direito_bb31772a.png',
  '/assets/aistudio/paulao_frente_andando_balde_cheio_pe_esquerdo_a21321ea.png',
  '/assets/aistudio/paulao_direita_balde_cheio_pe_direito_a8125938.png',
  '/assets/aistudio/paulao_direita_balde_cheio_pe_esquerdo_a9b1da2a.png',
  '/assets/aistudio/paulao_esquerda_balde_cheio_pe_direito_5820bcf3.png',
  '/assets/aistudio/paulao_esquerda_balde_cheio_pe_esquerdo_5b1d508e.png',
  '/assets/aistudio/paulao_direita_balde_cheio_andando_pe_esquerda_525e0273.png',
  '/assets/aistudio/paulao_direita_balde_cheio_direita_andando_pe_direito_18ec1708.png',
  '/assets/aistudio/paulao_esquerda_balde_cheio_andando_pe_direito_55658da7.png',
  '/assets/aistudio/paulao_esquerda_balde_cheio_direita_andando_pe_esquerdo_48068b90.png',
  '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png',
  '/assets/aistudio/paulao_frente_balde_vazio_andando_pe_direito.png',
  '/assets/aistudio/paulao_frente_balde_vazio_andando_pe_esquerdo.png',
  '/assets/aistudio/paulao_direita_balde_vazio_ddc4ef18.png',
  '/assets/aistudio/paulao_direita_balde_vazio_andando_pe_direito_f73fa905.png',
  '/assets/aistudio/paulao_direita_balde_vazio_andando_pe_esquerdo_b45cbbe1.png',
  '/assets/aistudio/paulao_esquerda_balde_vazio_14c981bf.png',
  '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_direito_3f26a1cd.png',
  '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_esquerdo_becfde0e.png',
  '/sprites/paulao_frente_recipiente.png',
  '/sprites/paulao_frente_andando_recipiente_pe_direito.png',
  '/sprites/paulao_frente_andando_recipiente_pe_esquerdo.png',
  '/sprites/paulao_costas_recipiente.png',
  '/sprites/paulao_andando_costas_recipiente_pe_direito.png',
  '/sprites/paulao_costas_andando_recipiente_pe_esquerdo.png',
  '/sprites/paulao_direita_recipiente.png',
  '/sprites/paulao_direita_andando_recipiente_pe_direito.png',
  '/sprites/paulao_direita_andando_recipiente_pe_esquerdo.png',
  '/sprites/paulao_esquerda_recipiente.png',
  '/sprites/paulao_esquerda_andando_recipiente_pe_direito.png',
  '/sprites/paulao_esquerda_andando_recipiente_pe_esquerdo.png',
  // 12 sprites exclusivos do Misturador Mecânico (drill_mixer / misturador / carregando_misturador):
  '/sprites/paulao_frente_misturador.png',
  '/sprites/paulao_frente_andando_misturador_pe_direito.png',
  '/sprites/paulao_frente_andando_misturador_pe_esquerdo.png',
  '/sprites/paulao_costas_misturador.png',
  '/sprites/paulao_costas_andando_misturador_pe_direito.png',
  '/sprites/paulao_costas_andando_misturador_pe_esquerdo.png',
  '/sprites/paulao_direita_misturador.png',
  '/sprites/paulao_direita_andando_misturador_pe_direito.png',
  '/sprites/paulao_direita_andando_misturador_pe_direito_2.png',
  '/sprites/paulao_direita_andando_misturador_pe_esquerdo.png',
  '/sprites/paulao_esquerda_misturador.png',
  '/sprites/paulao_esquerda_andando_misturador_pe_direito.png',
  '/sprites/paulao_esquerda_andando_misturador_pe_esquerdo.png',
  '/sprites/paulao_misturador.png',
  '/sprites/paulao_misturador_andando.png',
  '/sprites/paulao_parado_misturador.png',
  // 6 sprites PNG reais exclusivos dos Galões (Resina e Galão Catalisador):
  '/assets/aistudio/paulao_costas_resina_25bf8d4a.png',
  '/assets/aistudio/paulao_direita_resina_7e25be0c.png',
  '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png',
  '/assets/aistudio/paulao_esquerda_resina_056630ca.png',
  '/assets/aistudio/paulao_esquerda_resina_pe_direito_bbe97fba.png',
  '/assets/aistudio/paulao_esquerda_resina_pe_esquerdo_cffa7d98.png',
  // 4 sprites universais do Paulão Agachado (assets anexados oficiais):
  '/assets/aistudio/paulao_agachado_frente_9e9d4816.png',
  '/assets/aistudio/paulao_agachado_costas_7db22711.png',
  '/assets/aistudio/paulao_agachado_direita_24352788.png',
  '/assets/aistudio/paulao_agachado_esquerda_7519e107.png',
  '/sprites/paulao_agachado_frente.png',
  '/sprites/paulao_agachado_costas.png',
  '/sprites/paulao_agachado_direita.png',
  '/sprites/paulao_agachado_esquerda.png',
  // 8 sprites direcionais oficiais do Paulão com Régua de Nível (`nivelando` em pé e `medindo_nivel` agachado):
  '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png',
  '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png',
  '/assets/aistudio/paulao_direita_nivelador_c32777d3.png',
  '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png',
  '/assets/aistudio/paulao_frente_agachado_nivelador_70dd59af.png',
  '/assets/aistudio/paulao_costas_agachado_nivelador_144b9fba.png',
  '/assets/aistudio/paulao_direita_agachado_nivelador_2a6d97cf.png',
  '/assets/aistudio/paulao_esquerda_agachado_nivelador_c5296967.png',
  // 8 sprites direcionais de caminhada oficiais do Paulão com Régua de Nível (`spirit_level`):
  '/assets/aistudio/paulao_frente_andando_nivelador_pe_direito_89c5da7b.png',
  '/assets/aistudio/paulao_frente_andando_nivelador_pe_esquerdo_2a3361bd.png',
  '/assets/aistudio/paulao_costas_andando_nivelador_pe_direito_af36db2b.png',
  '/assets/aistudio/paulao_costas_andando_nivelador_pe_esquerdo_f1b6bf96.png',
  '/assets/aistudio/paulao_direita_andando_pe_direito_64886bd4.png',
  '/assets/aistudio/paulao_direita_andando_nivelador_pe_esquerdo_68202fe6.png',
  '/assets/aistudio/paulao_esquerda_andando_nivelador_pe_direito_e81b754c.png',
  '/assets/aistudio/paulao_esquerda_andando_pe_esquerdo_f216aab2.png',
  '/sprites/paulao_frente_andando_nivelador_pe_direito.png',
  '/sprites/paulao_frente_andando_nivelador_pe_esquerdo.png',
  '/sprites/paulao_costas_andando_nivelador_pe_direito.png',
  '/sprites/paulao_costas_andando_nivelador_pe_esquerdo.png',
  '/sprites/paulao_direita_andando_nivelador_pe_direito.png',
  '/sprites/paulao_direita_andando_nivelador_pe_esquerdo.png',
  '/sprites/paulao_esquerda_andando_nivelador_pe_direito.png',
  '/sprites/paulao_esquerda_andando_nivelador_pe_esquerdo.png',
  '/sprites/paulao_nivel_frente_em_pe.png',
  '/sprites/paulao_nivel_costas_em_pe.png',
  '/sprites/paulao_nivel_esquerda_em_pe.png',
  '/sprites/paulao_nivel_direita_em_pe.png',
  '/sprites/paulao_nivel_frente_agachado.png',
  '/sprites/paulao_nivel_costas_agachado.png',
  '/sprites/paulao_nivel_esquerda_agachado.png',
  '/sprites/paulao_nivel_direita_agachado.png',
  // 12 sprites direcionais oficiais da Trena a Laser (`laser_meter` / `carregando_trena`):
  '/assets/aistudio/paulao_frente_trena_1bac8050.png',
  '/assets/aistudio/paulao_frente_andnado_trena_pe_direito_5fd6bfba.png',
  '/assets/aistudio/paulao_frente_andando_trena_pe_esquerdo_83b6b851.png',
  '/assets/aistudio/paulao_costas_trena_d6445da9.png',
  '/assets/aistudio/paulao_costas_andando_trena_pe_direito_cbfb8471.png',
  '/assets/aistudio/paulao_costas_andando_trena_pe_esquerdo_1d520b70.png',
  '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png',
  '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png',
  '/assets/aistudio/paulao_direita_andando_trena_pe_esquerdo_e1e0e287.png',
  '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png',
  '/assets/aistudio/paulao_esquerda_andando_trena_pe_direito_e1a6df10.png',
  '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png',
  // 4 sprites direcionais de Preparação do Misturador (`preparando_mistura`):
  '/assets/aistudio/paulao_frente_misturador_usando_c2bc570b.png',
  '/assets/aistudio/paulao_costas_misturador_usando_89819b96.png',
  '/assets/aistudio/paulao_direita_misturador_usando_2de56bc9.png',
  '/assets/aistudio/paulao_esquerda_misturador_usando_944ed312.png',
  '/sprites/paulao_frente_misturador_usando.png',
  '/sprites/paulao_costas_misturador_usando.png',
  '/sprites/paulao_direita_misturador_usando.png',
  '/sprites/paulao_esquerda_misturador_usando.png',
  // 2 sprites oficiais de Despejo de Balde (Double Potting na bancada com recorte de respingo + despejo no piso):
  '/assets/aistudio/paulao_direita_despejando_balde_24ae169e.png',
  '/assets/aistudio/paulao_esquerda_despejando_balde_93dfc79a.png',
  // 9 sprites oficiais da Desempenadeira de Aço (`desempenadeira`):
  '/assets/aistudio/paulao_frente_desempenadeira_22c12bf3.png',
  '/assets/aistudio/paulao_direita_desempenadeira_aa9a841a.png',
  '/assets/aistudio/paulao_esquerda_desempenadeira_4a66d581.png',
  '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_direito_92ff06b8.png',
  '/assets/aistudio/paulao_frente_andando_desempenadeira_pe_esquerdo_6930c1f7.png',
  '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_direito_97d239eb.png',
  '/assets/aistudio/paulao_direita_andando_desempenadeira_pe_esquerdo_b426f1f0.png',
  '/assets/aistudio/paulao_esquerdo_andando_desempenadeira_pe_direito_ccd05b05.png',
  '/assets/aistudio/paulao_esquerda_andando_desempenadeira_pe_esquerdo_5430cdad.png',
  '/sprites/paulao_frente_desempenadeira.png',
  '/sprites/paulao_direita_desempenadeira.png',
  '/sprites/paulao_esquerda_desempenadeira.png',
  '/sprites/paulao_frente_andando_desempenadeira_pe_direito.png',
  '/sprites/paulao_frente_andando_desempenadeira_pe_esquerdo.png',
  '/sprites/paulao_direita_andando_desempenadeira_pe_direito.png',
  '/sprites/paulao_direita_andando_desempenadeira_pe_esquerdo.png',
  '/sprites/paulao_esquerdo_andando_desempenadeira_pe_direito.png',
  '/sprites/paulao_esquerda_andando_desempenadeira_pe_direito.png',
  '/sprites/paulao_esquerda_andando_desempenadeira_pe_esquerdo.png',
  // 3 sprites agachados oficiais da Desempenadeira de Aço (`isApplyingPutty`):
  '/assets/aistudio/paulao_frente_agachado_desempenadeira_b6538ced.png',
  '/assets/aistudio/paulao_direita_agachado_desempenadeira_e8bf5df2.png',
  '/assets/aistudio/paulao_esquerda_abaixado_desempenadeira_e69775f6.png',
  '/sprites/paulao_frente_agachado_desempenadeira.png',
  '/sprites/paulao_direita_agachado_desempenadeira.png',
  '/sprites/paulao_esquerda_abaixado_desempenadeira.png',
  // 8 sprites oficiais da Lixadeira Orbital (`orbital_sander`): parado, 6 caminhada (frente/direita/esquerda) e agachado com máscara
  '/assets/aistudio/paulao_frente_lixadeira_a38f8b6b.png',
  '/assets/aistudio/paulao_frente_andando_lixadeira_pe_direito_ed67202f.png',
  '/assets/aistudio/paulao_frente_andando_lixadeira_pe_esquerdo_84d6abe6.png',
  '/assets/aistudio/paulao_direita_andando_lixadeira_pe_direito_756d94ed.png',
  '/assets/aistudio/paulao_direita_andando_lixadeira_pe_esquerdo_e92d103f.png',
  '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_direito_341e3ee6.png',
  '/assets/aistudio/paulao_esquerda_andando_lixadeira_pe_esquerdo_dfdb4ba8.png',
  '/assets/aistudio/paulao_frente_agachado_usando_lixadeira_9b8d75ca.png',
  // 12 sprites oficiais do Rodo Dentado (`rodo_dentado` — JPG com remoção automática de fundo branco + novo PNG pé esquerdo frente):
  '/assets/aistudio/paulao_frente_rodo_dentado_f71e599a.jpg',
  '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_direito_954e2848.jpg',
  '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_esquerdo_c527e0f6.png',
  '/assets/aistudio/paulao_frente_andando_rodo_dentado_pe_esquerdo_c9f81ad5.jpg',
  '/assets/aistudio/paulao_costas_rodo_dentado_97437ce4.jpg',
  '/assets/aistudio/paulao_costas_andando_pe_direito_24da7026.jpg',
  '/assets/aistudio/paulao_costas_andando_pe_esquerdo_88f4c221.jpg',
  '/assets/aistudio/paulao_direita_rodo_dentado_83903a1b.jpg',
  '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_direito_b3f28222.jpg',
  '/assets/aistudio/paulao_direita_andando_rodo_dentado_pe_esquerdo_c26e3d42.jpg',
  '/assets/aistudio/paulao_esquerda_rodo_dentado_5be1ec8c.jpg',
  '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_direito_7924c195.jpg',
  '/assets/aistudio/paulao_esquerda_andando_rodo_dentado_pe_esquerdo_fa5030af.jpg',
  '/sprites/paulao_frente_parado_rodo_dentado.png',
  '/sprites/paulao_frente_andando_pe_direito_rodo_dentado.png',
  '/sprites/paulao_frente_andando_pe_esquerdo_rodo_dentado.png',
  '/sprites/paulao_costas_parado_rodo_dentado.png',
  '/sprites/paulao_costas_andando_pe_direito_rodo_dentado.png',
  '/sprites/paulao_costas_andando_pe_esquerdo_rodo_dentado.png',
  '/sprites/paulao_direita_parado_rodo_dentado.png',
  '/sprites/paulao_direita_andando_pe_direito_rodo_dentado.png',
  '/sprites/paulao_direita_andando_pe_esquerdo_rodo_dentado.png',
  '/sprites/paulao_esquerda_parado_rodo_dentado.png',
  '/sprites/paulao_esquerda_andando_pe_direito_rodo_dentado.png',
  '/sprites/paulao_esquerda_andando_pe_esquerdo_rodo_dentado.png',
  // 12 sprites oficiais do Rolo Fura-Bolhas (`rolo_quebra_bolhas`):
  '/sprites/paulao_frente_parado_rolo.png',
  '/sprites/paulao_frente_andando_pe_direito_rolo.png',
  '/sprites/paulao_frente_andando_pe_esquerdo_rolo.png',
  '/sprites/paulao_costas_parado_rolo.png',
  '/sprites/paulao_costas_andando_pe_direito_rolo.png',
  '/sprites/paulao_costas_andando_pe_esquerdo_rolo.png',
  '/sprites/paulao_direita_parado_rolo.png',
  '/sprites/paulao_direita_andando_pe_direito_rolo.png',
  '/sprites/paulao_direita_andando_pe_esquerdo_rolo.png',
  '/sprites/paulao_esquerda_parado_rolo.png',
  '/sprites/paulao_esquerda_andando_pe_direito_rolo.png',
  '/sprites/paulao_esquerda_andando_pe_esquerdo_rolo.png',
  // 2 sprites oficiais do Soprador Térmico (`soprador_termico`):
  '/sprites/paulao_parado_soprador_termico.png',
  '/sprites/paulao_soprador_termico.png',
  // 3 sprites oficiais do Paulão ajoelhado aplicando/despejando porcelanato líquido branco no piso:
  '/assets/aistudio/paulao_direita_aplicando_mistura_1f495a46.png',
  '/assets/aistudio/paulao_esquerda_aplicando_mistura_74ba5674.png',
  '/assets/aistudio/paulao_frente_aplicando_mistura_311b598e.png',
  '/sprites/paulao_direita_aplicando_mistura.png',
  '/sprites/paulao_esquerda_aplicando_mistura.png',
  '/sprites/paulao_frente_aplicando_mistura.png',
  // 7 sprites nativos oficiais do Sapato Prego (`hasSpikedShoes === true`):
  '/assets/aistudio/paulao_frente__sapato_prego_e6d6bf04.png',
  '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_dirieto_266e1fda.png',
  '/assets/aistudio/paulao_frente_andando_sapato_prego_pe_esquerdo_e43dd1f5.png',
  '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_direito_1298ff25.png',
  '/assets/aistudio/paulao_direita_andando_sapato_prego_pe_esquerdo_a24d83bf.png',
  '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_direito_7565c707.png',
  '/assets/aistudio/paulao_esquerda_andando_sapato_prego_pe_esquerdo_ba765238.png',
] as const;

export const PICKUP_DROP_CROUCH_DURATION_SEC = 0.35;

export const AGACHADO_IMAGE_ASSET_ALIASES: Record<string, string> = {
  'paulao_agachado_frente.png': '/assets/aistudio/paulao_agachado_frente_9e9d4816.png',
  'paulao_agachado_costas.png': '/assets/aistudio/paulao_agachado_costas_7db22711.png',
  'paulao_agachado_direita.png': '/assets/aistudio/paulao_agachado_direita_24352788.png',
  'paulao_agachado_esquerda.png': '/assets/aistudio/paulao_agachado_esquerda_7519e107.png',
  '/sprites/paulao_agachado_frente.png': '/assets/aistudio/paulao_agachado_frente_9e9d4816.png',
  '/sprites/paulao_agachado_costas.png': '/assets/aistudio/paulao_agachado_costas_7db22711.png',
  '/sprites/paulao_agachado_direita.png': '/assets/aistudio/paulao_agachado_direita_24352788.png',
  '/sprites/paulao_agachado_esquerda.png': '/assets/aistudio/paulao_agachado_esquerda_7519e107.png',
  '/assets/aistudio/paulao_agachado_frente_9e9d4816.png': '/assets/aistudio/paulao_agachado_frente_9e9d4816.png',
  '/assets/aistudio/paulao_agachado_costas_7db22711.png': '/assets/aistudio/paulao_agachado_costas_7db22711.png',
  '/assets/aistudio/paulao_agachado_direita_24352788.png': '/assets/aistudio/paulao_agachado_direita_24352788.png',
  '/assets/aistudio/paulao_agachado_esquerda_7519e107.png': '/assets/aistudio/paulao_agachado_esquerda_7519e107.png',
};

/**
 * Mapeamento Direcional dos 4 Sprites Universais do Paulão Agachado (`paulao_agachado_...`):
 * - Frente (Sul): `/assets/aistudio/paulao_agachado_frente_9e9d4816.png` (`paulao_agachado_frente.png`)
 * - Costas (Norte): `/assets/aistudio/paulao_agachado_costas_7db22711.png` (`paulao_agachado_costas.png`)
 * - Olhando para a Esquerda da Tela (Oeste / quadrante 'esquerda'): `/assets/aistudio/paulao_agachado_direita_24352788.png` (`paulao_agachado_direita.png`)
 * - Olhando para a Direita da Tela (Leste / quadrante 'direita'): `/assets/aistudio/paulao_agachado_esquerda_7519e107.png` (`paulao_agachado_esquerda.png`)
 */
export const PAULAO_AGACHADO_SPRITES: Record<PaulaoQuadrant, string> = {
  frente: '/assets/aistudio/paulao_agachado_frente_9e9d4816.png',
  costas: '/assets/aistudio/paulao_agachado_costas_7db22711.png',
  esquerda: '/assets/aistudio/paulao_agachado_direita_24352788.png',
  direita: '/assets/aistudio/paulao_agachado_esquerda_7519e107.png',
} as const;
