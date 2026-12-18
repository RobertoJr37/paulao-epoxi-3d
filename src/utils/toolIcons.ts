export const ASSET_ICON_PATHS = {
  espatula: '/assets/icons/espatula.webp',
  joelheira: '/assets/icons/joelheira.webp',
  kit_metalizado: '/assets/icons/kit_metalizado.webp',
  lixadeira: '/assets/icons/lixadeira.webp',
  regua_nivel: '/assets/icons/regua_nivel.webp',
  rodo_nivelador: '/assets/icons/rodo_nivelador.webp',
  rolo_fura_bolhas: '/assets/icons/rolo_fura_bolhas.webp',
  sapato_prego: '/assets/icons/sapato_prego.webp',
  soprador_termico: '/assets/icons/soprador_termico.webp',
  trena_laser: '/assets/icons/trena_laser.webp',
  trena_comum: '/assets/icons/trena_comum.webp',
  desempenadeira: '/assets/icons/desempenadeira.webp',
  martelo_borracha: '/assets/icons/martelo_borracha.webp',
  rodo_dentado: '/assets/icons/rodo_dentado.webp',
  oculos_protecao: '/assets/icons/oculos_protecao.webp',
} as const;

export interface ToolIconEntry {
  src: string | null;
  alt: string;
  fallbackId: string;
}

export const TOOL_ICON_MAP: Record<string, ToolIconEntry> = {
  // EPIs / Proteção
  knee_pads: {
    src: ASSET_ICON_PATHS.joelheira,
    alt: 'Joelheira em Gel (EPI)',
    fallbackId: 'knee_pads',
  },
  spiked_shoes: {
    src: ASSET_ICON_PATHS.sapato_prego,
    alt: 'Sapato Prego (EPI)',
    fallbackId: 'spiked_shoes',
  },
  oculos_protecao: {
    src: ASSET_ICON_PATHS.oculos_protecao,
    alt: 'Óculos de Proteção (EPI)',
    fallbackId: 'oculos_protecao',
  },

  // Medição
  laser_meter: {
    src: ASSET_ICON_PATHS.trena_laser,
    alt: 'Trena a Laser Profissional',
    fallbackId: 'laser_meter',
  },
  manual_tape: {
    src: ASSET_ICON_PATHS.trena_comum,
    alt: 'Trena Manual (5m)',
    fallbackId: 'manual_tape',
  },
  trena_manual: {
    src: ASSET_ICON_PATHS.trena_comum,
    alt: 'Trena Manual (5m)',
    fallbackId: 'manual_tape',
  },
  spirit_level: {
    src: ASSET_ICON_PATHS.regua_nivel,
    alt: 'Régua de Nível (1.20m)',
    fallbackId: 'spirit_level',
  },

  // Preparação & Acabamento
  degreaser_bottle: {
    src: null,
    alt: 'Desengraxante Alcalino',
    fallbackId: 'degreaser_bottle',
  },
  primer_gallon: {
    src: null,
    alt: 'Galão de Primer Epóxi',
    fallbackId: 'primer_gallon',
  },
  orbital_sander: {
    src: ASSET_ICON_PATHS.lixadeira,
    alt: 'Lixadeira Orbital',
    fallbackId: 'orbital_sander',
  },
  desempenadeira: {
    src: ASSET_ICON_PATHS.desempenadeira,
    alt: 'Desempenadeira',
    fallbackId: 'desempenadeira',
  },
  desempenadeira_manual: {
    src: ASSET_ICON_PATHS.desempenadeira,
    alt: 'Desempenadeira',
    fallbackId: 'desempenadeira',
  },
  espatula_acabamento: {
    src: ASSET_ICON_PATHS.espatula,
    alt: 'Espátula de Acabamento',
    fallbackId: 'espatula_acabamento',
  },
  rubber_mallet: {
    src: ASSET_ICON_PATHS.martelo_borracha,
    alt: 'Martelo de Borracha',
    fallbackId: 'rubber_mallet',
  },

  // Aplicação
  rodo_nivelador: {
    src: ASSET_ICON_PATHS.rodo_nivelador,
    alt: 'Rodo Nivelador',
    fallbackId: 'rodo_nivelador',
  },
  leveling_squeegee: {
    src: ASSET_ICON_PATHS.rodo_nivelador,
    alt: 'Rodo Nivelador',
    fallbackId: 'rodo_nivelador',
  },
  rodo_dentado: {
    src: ASSET_ICON_PATHS.rodo_dentado,
    alt: 'Rodo Dentado (2mm)',
    fallbackId: 'rodo_dentado',
  },
  rolo_quebra_bolhas: {
    src: ASSET_ICON_PATHS.rolo_fura_bolhas,
    alt: 'Rolo Fura-Bolhas',
    fallbackId: 'rolo_quebra_bolhas',
  },
  soprador_termico: {
    src: ASSET_ICON_PATHS.soprador_termico,
    alt: 'Soprador Térmico',
    fallbackId: 'soprador_termico',
  },
  drill_mixer: {
    src: null,
    alt: 'Misturador Mecânico',
    fallbackId: 'drill_mixer',
  },

  // Loja do Paulão (Catálogo EpóxiPro Supply)
  pro_spreader: {
    src: ASSET_ICON_PATHS.rodo_dentado,
    alt: 'Rodo & Desempenadeira Pro (EPX-02)',
    fallbackId: 'pro_spreader',
  },
  pro_blower_vent: {
    src: ASSET_ICON_PATHS.soprador_termico,
    alt: 'Ventilação & Soprador Otimizado (EPX-03)',
    fallbackId: 'pro_blower_vent',
  },
  metallic_3d_kit: {
    src: ASSET_ICON_PATHS.kit_metalizado,
    alt: 'Kit Acabamento Metalizado & 3D (EPX-04)',
    fallbackId: 'metallic_3d_kit',
  },
  kit_metalizado: {
    src: ASSET_ICON_PATHS.kit_metalizado,
    alt: 'Kit Acabamento Metalizado & 3D',
    fallbackId: 'metallic_3d_kit',
  },
};

export function getToolIconEntry(id: string): ToolIconEntry {
  const normalized = id.trim();
  const entry = TOOL_ICON_MAP[normalized];
  if (entry) return entry;
  return {
    src: null,
    alt: normalized || 'Ferramenta',
    fallbackId: normalized,
  };
}

const FAILED_ICON_URLS = new Set<string>();
const PRELOADED_ICON_IMAGES = new Map<string, HTMLImageElement>();

export function hasToolIconFailed(src: string | null | undefined): boolean {
  if (!src) return false;
  return FAILED_ICON_URLS.has(src);
}

export function markToolIconFailed(src: string | null | undefined): void {
  if (!src) return;
  if (!FAILED_ICON_URLS.has(src)) {
    FAILED_ICON_URLS.add(src);
    console.warn('[IconMissing]', src);
  }
}

export function preloadToolIcons(): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  for (const src of Object.values(ASSET_ICON_PATHS)) {
    if (!src || PRELOADED_ICON_IMAGES.has(src)) continue;
    const img = new Image();
    img.decoding = 'async';
    img.onerror = () => {
      markToolIconFailed(src);
    };
    img.src = src;
    PRELOADED_ICON_IMAGES.set(src, img);
  }
}

preloadToolIcons();

