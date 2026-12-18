import type {
  BudgetEstimate,
  CampaignContractSpec,
  CareerLevel,
  CareerTitle,
  DefectState,
  EnvironmentId,
  EnvironmentSpec,
  PaulaoPowerUp,
  PaulaoSkinConfig,
  PaulaoSkinPreset,
  MeasurementMode,
  ShowroomTechnicalBudget,
  SubstrateAdhesionReport,
  SubstrateSpec,
  WeatherSpec,
} from '../types.ts';

export const TOOL_PRICES: Record<string, number> = {
  'sapato-prego': 150,
  'rolo-23': 200,
  'rodo-40': 350,
  'espatula-10': 80,
  'espatula-20': 110,
  'fita-5m': 45,
  'joelheiras': 95,
  'haste-mistura': 120,
  'macacao-pintura': 130,
  'espatula-manual': 55,
  'espatula-eva': 75,
};

export const CORE_TOOL_IDS = ['rodo-40', 'rolo-23', 'sapato-prego'] as const;

export const CONTRACT_ENVIRONMENTS: EnvironmentId[] = ['bathroom', 'kitchen', 'living_room'];

/**
 * Função centralizada de configuração de Skins Dinâmicas e Power-Ups do Paulão
 * mantendo a anatomia compacta da malha base intacta.
 */
export function getPaulaoSkinConfig(
  preset: PaulaoSkinPreset,
  powerUp: PaulaoPowerUp = 'none'
): PaulaoSkinConfig {
  let config: PaulaoSkinConfig;

  if (preset === 'level1') {
    // Nível 1 (Paulão Aprendiz): Regata clara, colete camuflado sem mangas, calça jeans rasgada com luvas de trabalho
    config = {
      preset,
      powerUp,
      overallsColor: 0x3a5373,
      shirtColor: 0xe2e8f0,
      gloveColor: 0xd8d1c5,
      gloveDetailColor: 0x9e9384,
      bootColor: 0x5c2c16,
      hasClassicCap: false,
      classicCapColor: 0x4a5d3f,
      hasHardHat: false,
      hardHatColor: 0xfed542,
      hasRedTie: false,
      hasFrogSuit: false,
      hasFeatherCape: false,
      hasStarStrobe: false,
      useWornDenim: true,
      useDirtyShirt: true,
    };
  } else if (preset === 'level2') {
    // Nível 2 (Paulão Profissional): Regata clara limpa, macacão jeans profissional e luvas de trabalho
    config = {
      preset,
      powerUp,
      overallsColor: 0x0055d4,
      shirtColor: 0xffffff,
      gloveColor: 0xffffff,
      gloveDetailColor: 0xd1d5db,
      bootColor: 0x6b2d14,
      hasClassicCap: false,
      classicCapColor: 0x4a5d3f,
      hasHardHat: false,
      hardHatColor: 0xfed542,
      hasRedTie: true,
      hasFrogSuit: false,
      hasFeatherCape: false,
      hasStarStrobe: false,
      useWornDenim: false,
      useDirtyShirt: false,
    };
  } else if (preset === 'level3') {
    // Nível 3 (Mestre Paulão): Capacete de Obras Amarelo brilhante com emblema "P", regata limpa, gravata vermelha e luvas de trabalho
    config = {
      preset,
      powerUp,
      overallsColor: 0x0055d4,
      shirtColor: 0xffffff,
      gloveColor: 0xffffff,
      gloveDetailColor: 0xd1d5db,
      bootColor: 0x6b2d14,
      hasClassicCap: false,
      classicCapColor: 0x4a5d3f,
      hasHardHat: true,
      hardHatColor: 0xfed542,
      hasRedTie: true,
      hasFrogSuit: false,
      hasFeatherCape: false,
      hasStarStrobe: false,
      useWornDenim: false,
      useDirtyShirt: false,
    };
  } else {
    // Malha Base (Paulão Tradicional): Regata clara, colete camuflado sem mangas, jeans e tênis
    config = {
      preset: 'classic',
      powerUp,
      overallsColor: 0x3a5373,
      shirtColor: 0xe2e8f0,
      gloveColor: 0xffffff,
      gloveDetailColor: 0xd1d5db,
      bootColor: 0x6b2d14,
      hasClassicCap: true,
      classicCapColor: 0x4a5d3f,
      hasHardHat: false,
      hardHatColor: 0xfed542,
      hasRedTie: false,
      hasFrogSuit: false,
      hasFeatherCape: false,
      hasStarStrobe: false,
      useWornDenim: false,
      useDirtyShirt: false,
    };
  }

  // Aplica Power-Ups sobre a skin atual sem alterar a anatomia compacta do corpo
  if (powerUp === 'frog') {
    config.overallsColor = 0x15803d;
    config.shirtColor = 0x4ade80;
    config.classicCapColor = 0x16a34a;
    config.hardHatColor = 0x22c55e;
    config.gloveDetailColor = 0x86efac;
    config.useWornDenim = false;
    config.useDirtyShirt = false;
    config.hasFrogSuit = true;
  } else if (powerUp === 'feather') {
    config.hasFeatherCape = true;
  } else if (powerUp === 'star') {
    config.hasStarStrobe = true;
  }

  return config;
}

export interface PaulaoRigProportions {
  capPositionY: number;
  capPositionZ: number;
  capRotationX: number;
  mustacheLobesCount: number;
  has3DLowerLip: boolean;
  smileSpanX: number;
  eyeScale: number;
  eyebrowOffsetX: number;
  torsoRotationX: number;
  chestForwardOffsetZ: number;
  hasSlopedShoulderTransition: boolean;
  shoulderOffsetX: number;
  relaxedArmAngleZ: number;
  legCylinderLength: number;
  thighLength: number;
  calfLength: number;
  hasArticulatedKnee: boolean;
  bootPositionY: number;
  bootOutwardAngleDeg: number;
  bootOutwardAngleRad: number;
  legPivotY: number;
  baseTorsoY: number;
}

/**
 * Calcula os ângulos de quadril (coxa), flexão de joelho (panturrilha), tornozelo e salto vertical
 * para o ciclo de caminhada saltitante de desenho animado do Paulão.
 */
export function computeWalkKneeAngles(walkCycle: number): {
  hipL: number;
  hipR: number;
  kneeL: number;
  kneeR: number;
  ankleL: number;
  ankleR: number;
  bounceY: number;
} {
  const hipL = Math.sin(walkCycle) * 0.48;
  const hipR = -Math.sin(walkCycle) * 0.48;

  // Flexão do joelho para trás (rotation.x negativo) na fase de balanço e extensão ao tocar o chão
  const swingL = Math.max(0, Math.cos(walkCycle - 0.35));
  const swingR = Math.max(0, Math.cos(walkCycle + Math.PI - 0.35));
  const kneeL = -(swingL * 0.64 + Math.abs(Math.sin(walkCycle)) * 0.12);
  const kneeR = -(swingR * 0.64 + Math.abs(Math.sin(walkCycle)) * 0.12);

  const ankleL = Math.sin(walkCycle + 0.4) * 0.16 - kneeL * 0.35;
  const ankleR = -Math.sin(walkCycle + 0.4) * 0.16 - kneeR * 0.35;

  const bounceY = Math.abs(Math.sin(walkCycle)) * 0.032;

  return {
    hipL,
    hipR,
    kneeL,
    kneeR,
    ankleL,
    ankleR,
    bounceY,
  };
}

/**
 * Retorna os parâmetros rígidos de modelagem 3D, rotação e eixos do esqueleto do Paulão
 * alinhados com a imagem oficial de referência.
 */
export function getPaulaoRigProportions(): PaulaoRigProportions {
  const baseLegLen = 0.285 * 1.35; // 0.38475
  const legCylinderLength = Number((baseLegLen * 1.20).toFixed(5)); // +20% adicional = 0.4617
  const thighLength = Number((legCylinderLength * 0.5).toFixed(5));
  const calfLength = Number((legCylinderLength * 0.5).toFixed(5));
  const bootPositionY = Number((-(calfLength - 0.180)).toFixed(5)); // Encaixe na base da panturrilha
  const bootOutwardAngleDeg = 24.0; // Entre 20 e 25 graus para as laterais
  const bootOutwardAngleRad = Number(((bootOutwardAngleDeg * Math.PI) / 180).toFixed(5));
  const eyeScale = Number((1.20 * 1.15).toFixed(4)); // +15% adicional = 1.38

  return {
    capPositionY: 0.074,
    capPositionZ: -0.014,
    capRotationX: -0.14,
    mustacheLobesCount: 6,
    has3DLowerLip: true,
    smileSpanX: 0.092,
    eyeScale,
    eyebrowOffsetX: 0.095,
    torsoRotationX: 0,
    chestForwardOffsetZ: 0.046,
    hasSlopedShoulderTransition: true,
    shoulderOffsetX: 0.198,
    relaxedArmAngleZ: 0.52,
    legCylinderLength,
    thighLength,
    calfLength,
    hasArticulatedKnee: true,
    bootPositionY,
    bootOutwardAngleDeg,
    bootOutwardAngleRad,
    legPivotY: 0.652,
    baseTorsoY: 0.805,
  };
}


export function calculateCareerLevel(
  purchasedToolIds: string[],
  experiencia: number
): { level: CareerLevel; title: CareerTitle } {
  const hasAllCoreTools = CORE_TOOL_IDS.every((id) => purchasedToolIds.includes(id));
  if (hasAllCoreTools || (purchasedToolIds.length >= 4 && experiencia >= 150)) {
    return {
      level: 3,
      title: 'Engenheiro Mestre de Obras',
    };
  }
  if (purchasedToolIds.length >= 2) {
    return {
      level: 2,
      title: 'Aplicador Autônomo',
    };
  }
  return {
    level: 1,
    title: 'Aprendiz',
  };
}

export function evaluateFloorQuality(
  purchasedToolIds: string[],
  nivelProfissional: CareerLevel = 1,
  adhesionReport?: SubstrateAdhesionReport
): DefectState {
  const hasRodo = purchasedToolIds.includes('rodo-40');
  const hasRolo = purchasedToolIds.includes('rolo-23');
  const hasSapato = purchasedToolIds.includes('sapato-prego');

  const hasUndulations = !hasRodo;
  const hasAirBubbles = !hasRolo;
  const hasFootprints = !hasSapato;

  // Determine payout percentage and PBR finish realism based on owned core tools:
  // - Bare hands (0 core tools): 10% payout, high roughness (0.50), undulations + air bubbles + footprints
  // - With Rodo Dentado: removes floor undulations -> 40% payout
  // - With Rolo Fura-Bolhas: eliminates air bubbles -> 70% payout
  // - With Sapato de Prego + Rodo + Rolo: eliminates footprints + bubbles + undulations -> 100% payout & mirror finish (roughness 0.01)
  let payoutPercentage = 10;
  let roughness = 0.50;
  let metalness = 0.02;
  let qualityLabel = 'Acabamento Precário (Mãos Nuas)';
  let clientFeedback =
    'Reclamação do Cliente: Piso cheio de ondulações dos dedos, bolhas de ar presas e marcas de pegadas! Pagamento reduzido a 10%.';

  if (hasRodo && hasRolo && hasSapato) {
    payoutPercentage = 100;
    roughness = nivelProfissional === 3 ? 0.01 : 0.015;
    metalness = 0.15;
    qualityLabel = 'Padrão Mestre Vitrificado (100% Perfeito)';
    clientFeedback =
      'Cliente Encantado! Nivelamento milimétrico sem bolhas e sem pegadas. Pagamento integral de 100% liberado!';
  } else if (hasRolo && (hasRodo || hasSapato)) {
    payoutPercentage = 70;
    roughness = 0.10;
    metalness = 0.11;
    qualityLabel = 'Bom Acabamento (Sem Bolhas de Ar — 70%)';
    clientFeedback = hasUndulations
      ? 'As bolhas sumiram com o Rolo Fura-Bolhas, mas faltou o Rodo Dentado para nivelar 100% (70% pago).'
      : 'Resina nivelada e sem bolhas, mas ficaram pegadas por falta do Sapato de Prego (70% pago).';
  } else if (hasRolo) {
    payoutPercentage = 70;
    roughness = 0.14;
    metalness = 0.10;
    qualityLabel = 'Resina Desairada (Rolo Fura-Bolhas — 70%)';
    clientFeedback =
      'O Rolo Fura-Bolhas eliminou as bolhas de ar! Adquira o Rodo Dentado e o Sapato de Prego para atingir 100%.';
  } else if (hasRodo && hasSapato) {
    payoutPercentage = 70;
    roughness = 0.12;
    metalness = 0.10;
    qualityLabel = 'Nivelado e Sem Pegadas (Falta Rolo Fura-Bolhas — 70%)';
    clientFeedback =
      'Piso nivelado e sem pegadas, porém restaram microbolhas de ar na resina. Compre o Rolo Fura-Bolhas!';
  } else if (hasRodo) {
    payoutPercentage = 40;
    roughness = 0.24;
    metalness = 0.06;
    qualityLabel = 'Nivelamento Base (Rodo Dentado — 40%)';
    clientFeedback =
      'O Rodo Dentado eliminou as ondulações! Mas ainda há bolhas de ar e marcas de pegadas (40% pago).';
  } else if (hasSapato) {
    payoutPercentage = 40;
    roughness = 0.28;
    metalness = 0.05;
    qualityLabel = 'Trânsito Seguro (Sapato de Prego — 40%)';
    clientFeedback =
      'Sem marcas de pegadas graças ao Sapato de Prego! Falta Rodo Dentado e Rolo Fura-Bolhas (40% pago).';
  }

  let adhesionIndex: number | undefined;
  let adhesionNote: string | undefined;

  if (adhesionReport) {
    adhesionIndex = adhesionReport.adhesionIndex;
    const adjustedPayout = Math.max(
      10,
      Math.min(100, Math.round(payoutPercentage * adhesionReport.qualityMultiplier))
    );
    payoutPercentage = adjustedPayout;

    if (adhesionReport.adhesionIndex < 72) {
      const adhesionRoughnessPenalty = (1 - adhesionReport.adhesionIndex / 100) * 0.12;
      roughness = Math.min(0.55, Number((roughness + adhesionRoughnessPenalty).toFixed(3)));
    }

    adhesionNote =
      adhesionReport.warnings.length > 0
        ? `Aderência ${adhesionReport.adhesionIndex}% (${adhesionReport.qualityLabel}) — ${adhesionReport.warnings[0]}`
        : `Aderência ${adhesionReport.adhesionIndex}% (${adhesionReport.qualityLabel}).`;

    if (adhesionReport.adhesionIndex < 72) {
      qualityLabel = `${qualityLabel} · Aderência ${adhesionReport.adhesionIndex}%`;
      clientFeedback = `${clientFeedback} ${adhesionNote}`;
    } else if (adhesionReport.adhesionIndex >= 90) {
      clientFeedback = `${clientFeedback} Ancoragem técnica excelente (${adhesionReport.adhesionIndex}%).`;
    }
  }

  return {
    hasUndulations,
    hasAirBubbles,
    hasFootprints,
    roughness,
    metalness,
    payoutPercentage,
    qualityLabel,
    clientFeedback,
    ...(adhesionIndex !== undefined ? { adhesionIndex, adhesionNote } : {}),
  };
}

export function calculateContractPayout(
  totalBudgetCost: number,
  purchasedToolIds: string[],
  nivelProfissional: CareerLevel = 1,
  adhesionReport?: SubstrateAdhesionReport
): {
  payoutBRL: number;
  xpEarned: number;
  defectState: DefectState;
} {
  const defectState = evaluateFloorQuality(purchasedToolIds, nivelProfissional, adhesionReport);
  const levelBonusMultiplier = nivelProfissional === 3 ? 1.2 : nivelProfissional === 2 ? 1.1 : 1.0;
  const rawPayout = totalBudgetCost * (defectState.payoutPercentage / 100) * levelBonusMultiplier;
  const payoutBRL = Math.round(rawPayout * 100) / 100;
  const xpEarned =
    defectState.payoutPercentage >= 95
      ? 60
      : defectState.payoutPercentage >= 65
      ? 40
      : defectState.payoutPercentage >= 35
      ? 25
      : 15;

  return {
    payoutBRL,
    xpEarned,
    defectState,
  };
}


export const ENVIRONMENTS_LIST: EnvironmentSpec[] = [
  {
    id: 'living_room',
    name: 'Sala de Estar Ampliada',
    shortLabel: 'Sala Ampliada',
    areaM2: 45,
    widthM: 12.0,
    depthM: 10.0,
    wallHeightM: 3.8,
    defaultFinishId: 'calacatta',
    description: 'Living amplo com lareira moderna embutida, rack com TV 4K, sanca iluminada e tapete geométrico.',
  },
  {
    id: 'kitchen',
    name: 'Cozinha Gourmet Planejada',
    shortLabel: 'Cozinha',
    areaM2: 24,
    widthM: 8.5,
    depthM: 7.5,
    wallHeightM: 3.4,
    defaultFinishId: 'kintsugi',
    description: 'Bancadas integradas em quartzo, armários aéreos planejados e ilha gourmet central sobre epóxi marmorizado.',
  },
  {
    id: 'bathroom',
    name: 'Banheiro Spa 3D',
    shortLabel: 'Banheiro',
    areaM2: 6,
    widthM: 5.8,
    depthM: 5.4,
    wallHeightM: 3.0,
    defaultFinishId: 'ocean',
    description: 'Bancada com cuba esculpida, espelho retroiluminado, vaso sanitário e box de vidro com Porcelanato Líquido 3D.',
  },
  {
    id: 'garage',
    name: 'Garagem Industrial Flake',
    shortLabel: 'Garagem',
    areaM2: 25,
    widthM: 9.0,
    depthM: 8.0,
    wallHeightM: 3.5,
    defaultFinishId: 'flake_garage',
    description: 'Paredes industriais e piso em Epóxi de Alta Resistência com flocos (Flake) para tráfego pesado.',
  },
  {
    id: 'backyard',
    name: 'Quintal com Jardim Externo',
    shortLabel: 'Quintal',
    areaM2: 120,
    widthM: 15.0,
    depthM: 8.0,
    wallHeightM: 3.2,
    defaultFinishId: 'terrazzo',
    description: 'Área externa de alto padrão (120m²) com pátio para resina epóxi, piscina profunda, playground e pergolado gourmet.',
  },
];

export const ENVIRONMENTS_MAP: Record<EnvironmentId, EnvironmentSpec> = {
  school: ENVIRONMENTS_LIST[0],
  living_room: ENVIRONMENTS_LIST[0],
  kitchen: ENVIRONMENTS_LIST[1],
  bathroom: ENVIRONMENTS_LIST[2],
  garage: ENVIRONMENTS_LIST[3],
  backyard: ENVIRONMENTS_LIST[4],
};

export const SUBSTRATES_LIST: SubstrateSpec[] = [
  {
    id: 'ceramic',
    name: 'Cerâmica Antiga',
    shortLabel: 'Cerâmica Antiga',
    swatch: '#c7bba9',
    description: 'Piso cerâmico bege tradicional com juntas de rejunte escuro.',
  },
  {
    id: 'concrete',
    name: 'Contrapiso de Concreto Bruto',
    shortLabel: 'Concreto Bruto',
    swatch: '#78716c',
    description: 'Textura cinza fosca sarrafeada de argamassa e concreto estrutural.',
  },
  {
    id: 'burnt_cement',
    name: 'Cimento Queimado',
    shortLabel: 'Cimento Queimado',
    swatch: '#94a3b8',
    description: 'Visual moderno e urbano com nuances aveludadas e manchas suaves.',
  },
  {
    id: 'old_wood',
    name: 'Contrapiso de Madeira Antiga',
    shortLabel: 'Madeira Antiga',
    swatch: '#7c4a27',
    description: 'Tábuas corridas em tons amadeirados rústicos antes da regularização.',
  },
];

export const WEATHER_LIST: WeatherSpec[] = [
  {
    id: 'sunny',
    name: 'Ensolarado',
    icon: '☀️',
    description: 'Luz solar intensa e quente com sombras bem definidas.',
  },
  {
    id: 'rainy',
    name: 'Chuvoso',
    icon: '������️',
    description: 'Iluminação fria azulada com partículas de chuva caindo lá fora.',
  },
  {
    id: 'snowy',
    name: 'Neve',
    icon: '❄️',
    description: 'Luz difusa esbranquiçada de inverno e flocos lentos de neve.',
  },
  {
    id: 'windy',
    name: 'Ventando',
    icon: '💨',
    description: 'Brisa dinâmica que movimenta suavemente as folhas das plantas e arbustos.',
  },
];

export const PRICE_PER_M2_MAP: Record<string, number> = {
  reference: 220,
  burnt_cement_floor: 230,
  solid_onyx: 235,
  calacatta: 250,
  carrara: 245,
  onix: 260,
  metallic_ocean: 275,
  ocean: 280,
  river_pebbles_3d: 285,
  geometric_3d_floor: 290,
  emerald: 270,
  platinum: 230,
  sand: 220,
  corten: 240,
  terrazzo: 265,
  quartz: 245,
  sahara: 275,
  kintsugi: 290,
  flake_garage: 255,
};

export const WALL_PRICE_PER_M2_MAP: Record<string, number> = {
  paint: 45,
  'paint-ice': 48,
  'paint-urban-gray': 52,
  cement: 118,
  'architectural-concrete': 148,
  'wood-slats': 295,
  'wood-slats-imbuia': 325,
  'wood-slats-marupa': 275,
  'wallpaper-3d-geo': 168,
  'wallpaper-3d-waves': 176,
  'wallpaper-3d-modern': 184,
  calacatta: 260,
  onix: 270,
};

/**
 * Calcula em tempo real o orçamento técnico completo do Showroom EPOXI PRO 3D:
 * - Consumo de Resina Epóxi segmentado em kg (Primer + Base + Acabamento)
 * - Custo estimado de materiais (piso + parede de destaque)
 * - Custo estimado de mão de obra especializada
 * - Valor total atualizado dinamicamente conforme revestimento de piso e parede
 */
export function calculateShowroomTechnicalBudget(
  areaM2: number,
  floorFinishId: string,
  wallFinishId: string,
  wallAreaM2?: number
): ShowroomTechnicalBudget {
  const safeFloorArea = Math.max(1, Math.round(areaM2 * 10) / 10);
  // Parede arquitetônica de destaque proporcional ao ambiente (~42% da metragem do piso, ex.: ~19 m² p/ sala 45 m²)
  const safeWallArea =
    wallAreaM2 !== undefined
      ? Math.max(0, Math.round(wallAreaM2 * 10) / 10)
      : Math.max(6, Math.round(safeFloorArea * 0.42));

  const floorPricePerM2 = PRICE_PER_M2_MAP[floorFinishId] ?? 240;
  const wallPricePerM2 = WALL_PRICE_PER_M2_MAP[wallFinishId] ?? 55;

  // Consumo técnico de resina epóxi em kg (padrão profissional autonivelante 2mm):
  // Primer: 0,25 kg/m² | Base autonivelante: 1,80 kg/m² | Acabamento PU/Topcoat: 0,45 kg/m²
  const primerKg = Math.round(safeFloorArea * 0.25 * 10) / 10;
  const baseResinKg = Math.round(safeFloorArea * 1.8 * 10) / 10;
  const topcoatKg = Math.round(safeFloorArea * 0.45 * 10) / 10;
  const totalResinKg = Math.round((primerKg + baseResinKg + topcoatKg) * 10) / 10;

  // Composição financeira (62% insumos/materiais nobres + 38% mão de obra especializada)
  const floorTotal = safeFloorArea * floorPricePerM2;
  const wallTotal = safeWallArea * wallPricePerM2;

  const floorMaterialCostBRL = Math.round(floorTotal * 0.62);
  const wallMaterialCostBRL = Math.round(wallTotal * 0.60);
  const materialsCostBRL = floorMaterialCostBRL + wallMaterialCostBRL;

  const floorLaborCostBRL = Math.round(floorTotal * 0.38);
  const wallLaborCostBRL = Math.round(wallTotal * 0.40);
  const laborCostBRL = floorLaborCostBRL + wallLaborCostBRL;

  const totalCostBRL = materialsCostBRL + laborCostBRL;
  const discountedCashBRL = Math.round(totalCostBRL * 0.95 * 100) / 100;
  const installments12xBRL = Math.round((totalCostBRL / 12) * 100) / 100;

  return {
    floorAreaM2: safeFloorArea,
    wallAreaM2: safeWallArea,
    floorFinishId,
    wallFinishId,
    floorPricePerM2,
    wallPricePerM2,
    primerKg,
    baseResinKg,
    topcoatKg,
    totalResinKg,
    floorMaterialCostBRL,
    wallMaterialCostBRL,
    materialsCostBRL,
    laborCostBRL,
    totalCostBRL,
    discountedCashBRL,
    installments12xBRL,
  };
}

export function calculateBudget(
  areaM2: number,
  finishId: string,
  wallAreaM2 = 0
): BudgetEstimate {
  const safeFloorArea = Math.max(1, areaM2);
  const safeWallArea = Math.max(0, wallAreaM2);
  const totalAreaM2 = Math.round((safeFloorArea + safeWallArea) * 100) / 100;
  const basePricePerM2 = PRICE_PER_M2_MAP[finishId] || 230;

  const totalCost = Math.round(totalAreaM2 * basePricePerM2);
  const discountedCash = Math.round(totalCost * 0.95 * 100) / 100;
  const installments12x = Math.round((totalCost / 12) * 100) / 100;

  // Consumption formulas:
  // ~2.5L resin per m² and ~0.25kg primer per m²
  const resinLiters = Math.round(totalAreaM2 * 2.5 * 10) / 10;
  const primerKg = Math.round(totalAreaM2 * 0.25 * 10) / 10;

  return {
    areaM2: safeFloorArea,
    wallAreaM2: safeWallArea,
    totalAreaM2,
    pricePerM2: basePricePerM2,
    totalCost,
    discountedCash,
    installments12x,
    resinLiters,
    primerKg,
  };
}

export function formatMeasurementBanner(
  mode: MeasurementMode,
  env: EnvironmentSpec
): string {
  if (mode === 'wall_ladder') {
    const wallArea = (env.widthM * env.wallHeightM).toFixed(2);
    return `📐 Altura da Parede Medida: ${env.wallHeightM.toFixed(2)} m (Parede: ${wallArea} m²) - Clique para fechar [X]`;
  }
  const toolLabel = mode === 'laser_meter' ? 'Trena a Laser' : 'Fita Métrica';
  return `📏 Área Medida (${env.shortLabel} - ${toolLabel}): ${env.areaM2.toFixed(2)} m² - Clique para fechar [X]`;
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// ============================================================================
// MODO CAMPANHA: EMPRÉSTIMO DO TOAD E CONTRATOS DE CLIENTES
// ============================================================================
export const TOAD_LOAN_PRINCIPAL = 1500; // R$ 1.500 pegos com o Toad como capital inicial de ferramentas e insumos
export const TOAD_INITIAL_DEBT = 1800; // R$ 1.800 de dívida total no Banco Cogumelo com juros camaradas

/**
 * Nível de prestígio mínimo exigido para comprar cada ferramenta na Loja do Modo Campanha.
 * No Nível 1 (Aprendiz), as 3 ferramentas essenciais de piso e itens básicos estão disponíveis
 * para compra com o empréstimo do Toad e os primeiros contratos; ferramentas avançadas desbloqueiam nos Níveis 2 e 3.
 */
export const TOOL_REQUIRED_LEVEL: Record<string, CareerLevel> = {
  'sapato-prego': 1,
  'rolo-23': 1,
  'rodo-40': 1,
  'fita-5m': 1,
  'espatula-manual': 1,
  'espatula-10': 2,
  'espatula-20': 2,
  'joelheiras': 2,
  'espatula-eva': 2,
  'haste-mistura': 3,
  'macacao-pintura': 3,
};

/**
 * Nível de prestígio exigido para liberar cada cor/resina de Porcelanato Líquido no Modo Campanha.
 */
export const FINISH_REQUIRED_LEVEL: Record<string, CareerLevel> = {
  reference: 1, // Branco Real
  platinum: 1, // Cinza Platinum
  sand: 1, // Bege Romano
  calacatta: 2, // Calacatta Ouro
  carrara: 2, // Carrara Clássico
  flake_garage: 2, // Epóxi Flake Garagem
  emerald: 2, // Verde Esmeralda
  corten: 2, // Cobre Corten
  terrazzo: 2, // Granilite Terrazzo
  onix: 3, // Nero Marquina
  ocean: 3, // Azul Oceano 3D
  quartz: 3, // Rosa Quartz
  sahara: 3, // Sahara Noir
  kintsugi: 3, // Kintsugi Ouro
};

export function isToolUnlockedForLevel(toolId: string, level: CareerLevel): boolean {
  const req = TOOL_REQUIRED_LEVEL[toolId] ?? 1;
  return level >= req;
}

export function isFinishUnlockedForLevel(finishId: string, level: CareerLevel): boolean {
  const req = FINISH_REQUIRED_LEVEL[finishId] ?? 1;
  return level >= req;
}

export const CAMPAIGN_CONTRACTS: CampaignContractSpec[] = [
  {
    id: 'contract-toadette-bath',
    clientName: 'Condomínio Toadstool (Apto 102)',
    clientRole: 'Cliente Nível 1 — Reforma Rápida',
    environmentId: 'bathroom',
    substrateId: 'ceramic',
    requiredLevel: 1,
    preferredFinishId: 'reference',
    allowedFinishIds: ['reference', 'platinum', 'sand'],
    prestigeBonusBRL: 0,
    briefing:
      'Cobrir a cerâmica antiga do banheiro (12 m²) com resina monolítica clara sem quebrar pisos.',
  },
  {
    id: 'contract-luigi-kitchen',
    clientName: 'Trattoria Irmãos Bros',
    clientRole: 'Cliente Nível 1 — Cozinha Gourmet',
    environmentId: 'kitchen',
    substrateId: 'concrete',
    requiredLevel: 1,
    preferredFinishId: 'sand',
    allowedFinishIds: ['sand', 'reference', 'platinum'],
    prestigeBonusBRL: 80,
    briefing:
      'Impermeabilizar o contrapiso de concreto da cozinha (24 m²) com acabamento fácil de limpar.',
  },
  {
    id: 'contract-yoshi-garage',
    clientName: 'Oficina Kart & Cia',
    clientRole: 'Cliente Nível 2 — Alta Resistência',
    environmentId: 'garage',
    substrateId: 'burnt_cement',
    requiredLevel: 2,
    preferredFinishId: 'flake_garage',
    allowedFinishIds: ['flake_garage', 'calacatta', 'corten', 'terrazzo'],
    prestigeBonusBRL: 220,
    briefing:
      'Aplicar Epóxi Flake de alto tráfego na garagem (36 m²) para suportar karts e ferramentas.',
  },
  {
    id: 'contract-peach-living',
    clientName: 'Cobertura Real Peach',
    clientRole: 'Cliente Nível 2 — Padrão Luxo',
    environmentId: 'living_room',
    substrateId: 'old_wood',
    requiredLevel: 2,
    preferredFinishId: 'calacatta',
    allowedFinishIds: ['calacatta', 'emerald', 'terrazzo', 'reference'],
    prestigeBonusBRL: 350,
    briefing:
      'Transformar a sala ampliada (45 m²) com Porcelanato Líquido Calacatta Ouro vitrificado.',
  },
  {
    id: 'contract-bowser-backyard',
    clientName: ' Mansão Koopa Lounge & Deck',
    clientRole: 'Cliente Nível 3 — Mestre de Obras VIP',
    environmentId: 'backyard',
    substrateId: 'ceramic',
    requiredLevel: 3,
    preferredFinishId: 'ocean',
    allowedFinishIds: ['ocean', 'kintsugi', 'onix', 'sahara', 'quartz'],
    prestigeBonusBRL: 650,
    briefing:
      'Executar obra-prima 3D espelhada na área externa gourmet (60 m²) com brilho 100% vitrificado.',
  },
];

export function applyToadDebtPayment(
  currentMoney: number,
  currentDebt: number,
  requestedAmount: number
): {
  nextMoney: number;
  nextDebt: number;
  paidAmount: number;
} {
  if (currentDebt <= 0 || currentMoney <= 0 || requestedAmount <= 0) {
    return { nextMoney: currentMoney, nextDebt: currentDebt, paidAmount: 0 };
  }
  const paidAmount = Math.min(currentMoney, currentDebt, requestedAmount);
  const nextMoney = Math.round((currentMoney - paidAmount) * 100) / 100;
  const nextDebt = Math.round((currentDebt - paidAmount) * 100) / 100;
  return { nextMoney, nextDebt, paidAmount };
}

export interface PorcelanatoBranding {
  fireBlock: string; // 'PORCE'
  waterBlock: string; // 'LANA'
  iceBlock: string; // 'TO'
  fullWord: string; // 'PORCELANATO'
  subtitle: string; // 'SIMULADOR ARQUITETÔNICO - REVESTIMENTOS ESPECIAIS'
}

export const PORCELANATO_BRANDING: PorcelanatoBranding = {
  fireBlock: 'PORCE',
  waterBlock: 'LANA',
  iceBlock: 'TO',
  fullWord: 'PORCELANATO',
  subtitle: 'SIMULADOR ARQUITETÔNICO - REVESTIMENTOS ESPECIAIS',
};

export interface ShowroomBranding {
  brandPrimary: string;
  brandAccent: string;
  fullTitle: string;
  showroomSubtitle: string;
  campaignTitle: string;
  accentBlueHex: string;
  accentGoldHex: string;
}

export const SHOWROOM_BRANDING: ShowroomBranding = {
  brandPrimary: 'PAULAO EPOXI',
  brandAccent: '3D',
  fullTitle: 'PAULAO EPOXI 3D',
  showroomSubtitle: 'SHOWROOM & VISUALIZADOR INTERATIVO',
  campaignTitle: 'ORDEM DE SERVIÇO / CRONOGRAMA',
  accentBlueHex: '#00A2FF',
  accentGoldHex: '#D4AF37',
};



