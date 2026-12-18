import type {
  EnvironmentId,
  PaulaoSkinPreset,
  PreparationState,
  SubstrateType,
  TechnicalWorkReport,
} from '../types.ts';
import type { CompactToolId } from '../components/ToolboxModal.tsx';

/**
 * Chave exclusiva de persistência da Campanha v2 (isolada de saves legados).
 */
export const CAMPAIGN_V2_STORAGE_KEY = 'epoxipro_campaign_v2_career_state';
export const CAMPAIGN_V2_SCHEMA_VERSION = 2;
export const CAMPAIGN_MIN_PASS_STARS = 3.0;
export const CAMPAIGN_MIN_PASS_SCORE = 60;
export const CAMPAIGN_MIN_FINISH_PROGRESS_PCT = 50;

export type CampaignUpgradeId =
  | 'laser_meter'
  | 'pro_spreader'
  | 'metallic_3d_kit'
  | 'pro_blower_vent';

export type CampaignContractId =
  | 'c1_solid_room'
  | 'c2_marble_suite'
  | 'c3_metallic_kitchen'
  | 'c4_garage_high_res'
  | 'c5_showcase_3d';

export type CampaignCompanyTierId = 'iniciante' | 'bairro' | 'especialista_3d' | 'mestre_epoxi';

export interface CampaignCompanyTier {
  id: CampaignCompanyTierId;
  levelNumber: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  skinPreset: PaulaoSkinPreset;
}

export interface CampaignUpgradeSpec {
  id: CampaignUpgradeId;
  catalogCode: string;
  name: string;
  shortLabel: string;
  category: 'Medição' | 'Aplicação' | 'Acabamento' | 'Qualidade';
  technicalStage: 'Medição' | 'Preparo & Controle' | 'Proporção 2:1 & Aplicação' | 'Acabamento 3D';
  priceBRL: number;
  description: string;
  gameplayEffect: string;
  worksiteUtilitySummary: string;
  worksiteChecklistTip: string;
  requirementLabel: string;
  recommendedAfterContractIndex: number;
}

export interface CampaignContractV2 {
  id: CampaignContractId;
  order: 1 | 2 | 3 | 4 | 5;
  title: string;
  shortTitle: string;
  clientName: string;
  clientRoleLabel: string;
  clientStatusText: string;
  clientAvatarInitials: string;
  clientNeighborhood: string;
  receivedTimeLabel: string;
  environmentId: EnvironmentId;
  environmentLabel: string;
  substrateId: SubstrateType;
  substrateLabel: string;
  finishId: string;
  finishLabel: string;
  finishSwatch: string;
  nominalAreaM2: number;
  physicalFloorAreaM2: number;
  estimatedResinTotalKg: number;
  expectedBatches: number;
  basePayoutBRL: number;
  maxExcellenceBonusBRL: number;
  messagePreview: string;
  lockedPreview?: string;
  clientBriefing: string;
  technicalHighlights: string[];
  recommendsSubtraction?: boolean;
  recommendedUpgradeId?: CampaignUpgradeId;
  requiredUpgradeId?: CampaignUpgradeId;
}

export interface CampaignContractRecord {
  contractId: CampaignContractId;
  completionsCount: number;
  bestStars: number; // 0.0..5.0
  bestOverallScore: number; // 0..100
  bestPayoutBRL: number;
  lastCompletedAtIso: string;
}

export interface CampaignCareerStateV2 {
  version: number;
  prologueSeen: boolean;
  cashBRL: number;
  unlockedUpgradeIds: CampaignUpgradeId[];
  contractRecords: Partial<Record<CampaignContractId, CampaignContractRecord>>;
  totalEarnedBRL: number;
  totalJobsDelivered: number;
  activeContractId: CampaignContractId | null;
}

export interface CampaignEvaluationCriterion {
  id: 'measurement' | 'scale_ratio' | 'prep_dust' | 'final_finish';
  label: string;
  score: number; // 0..100
  weightPct: number;
  status: 'excelente' | 'bom' | 'atencao' | 'critico';
  detail: string;
}

export interface CampaignDeliveryEvaluation {
  contractId: CampaignContractId;
  contractTitle: string;
  clientName: string;
  passed: boolean;
  minPassStars: number;
  minPassScore: number;
  failReason: string | null;
  overallScore: number; // 0..100
  stars: number; // 0.0..5.0 (step 0.1)
  basePayoutBRL: number;
  excellenceBonusBRL: number;
  totalPayoutBRL: number;
  isFirstCompletion: boolean;
  criteria: CampaignEvaluationCriterion[];
  clientComment: string;
  unlockedNextContractTitle: string | null;
}

export interface CampaignDerivedStats {
  completedUniqueCount: number;
  totalContractsCount: number;
  reputationStars: number; // 0.0..5.0
  tier: CampaignCompanyTier;
  nextContractId: CampaignContractId | null;
}

export interface CampaignEngineModifiers {
  isCampaignMode: boolean;
  lockedItems: CompactToolId[];
  spreadEfficiencyMult: number;
  finishEfficiencyMult: number;
  dustPenaltyMult: number;
}

export const CAMPAIGN_COMPANY_TIERS: Record<CampaignCompanyTierId, CampaignCompanyTier> = {
  iniciante: {
    id: 'iniciante',
    levelNumber: 1,
    title: 'Iniciante',
    subtitle: 'Ferramentas básicas e primeiras obras do bairro',
    skinPreset: 'level1',
  },
  bairro: {
    id: 'bairro',
    levelNumber: 2,
    title: 'Aplicador de Bairro',
    subtitle: 'Carteira ativa e recomendações na vizinhança',
    skinPreset: 'level2',
  },
  especialista_3d: {
    id: 'especialista_3d',
    levelNumber: 3,
    title: 'Especialista 3D',
    subtitle: 'Obras residenciais complexas, metalizados e grandes áreas',
    skinPreset: 'level2',
  },
  mestre_epoxi: {
    id: 'mestre_epoxi',
    levelNumber: 4,
    title: 'Mestre Epóxi',
    subtitle: 'Referência em porcelanato líquido vitrificado e Piso 3D',
    skinPreset: 'level3',
  },
};

export const CAMPAIGN_UPGRADES_V2: CampaignUpgradeSpec[] = [
  {
    id: 'laser_meter',
    catalogCode: 'EPX-01',
    name: 'Trena a Laser Profissional',
    shortLabel: 'Trena a Laser',
    category: 'Medição',
    technicalStage: 'Medição',
    priceBRL: 1050,
    description:
      'Desbloqueia a Trena a Laser na Gaveta 5 da Caixa de Ferramentas e no menu rápido durante a Campanha.',
    gameplayEffect: 'Medição parede-a-parede instantânea com referência traseira e feixe 3D.',
    worksiteUtilitySummary:
      'Apoie a traseira do equipamento na parede e dispare o laser até a parede oposta para registrar Comprimento × Largura em segundos. Alimenta automaticamente o cálculo de área útil (m²) e a meta de pesagem 2:1 (1,2 kg/m²) na Balança Digital.',
    worksiteChecklistTip:
      'Também aceita o modo "- Subtrair" para descontar ilhas de cozinha e pilares sem esticar fita no chão.',
    requirementLabel: 'Sem requisito de nível · Recomendado a partir do Contrato 2',
    recommendedAfterContractIndex: 1,
  },
  {
    id: 'pro_spreader',
    catalogCode: 'EPX-02',
    name: 'Rodo & Desempenadeira Pro',
    shortLabel: 'Kit Rodo Pro',
    category: 'Aplicação',
    technicalStage: 'Proporção 2:1 & Aplicação',
    priceBRL: 1650,
    description:
      'Lâminas profissionais de alumínio calibrado para nivelar e espalhar resina com mais rendimento.',
    gameplayEffect: '+35% de velocidade no espalhamento e calibração 2 mm em obras médias e grandes.',
    worksiteUtilitySummary:
      'Aumenta a velocidade real de espalhamento da resina 2:1 já derramada no piso, ajudando você a fechar ambientes maiores (como a Cozinha Gourmet e a Sala 45 m²) antes que o pot-life da batida avance.',
    worksiteChecklistTip:
      'Funciona automaticamente assim que você equipa o Rodo Dentado na bancada ou na Caixa de Ferramentas.',
    requirementLabel: 'Sem requisito de nível · Ideal para Cozinha e Sala 45 m²',
    recommendedAfterContractIndex: 2,
  },
  {
    id: 'pro_blower_vent',
    catalogCode: 'EPX-03',
    name: 'Ventilação & Soprador Otimizado',
    shortLabel: 'Soprador Pro',
    category: 'Qualidade',
    technicalStage: 'Preparo & Controle',
    priceBRL: 2100,
    description:
      'Soprador térmico de fluxo controlado e filtro portátil que reduz poeira suspensa na cura.',
    gameplayEffect: '+40% de eficiência contra microbolhas e -45% de penalidade por poeira de janela.',
    worksiteUtilitySummary:
      'Acelera a eliminação de microbolhas na etapa de acabamento com Soprador Térmico e reduz em 45% o impacto de partículas trazidas pela janela caso ela fique aberta durante o preparo ou aplicação.',
    worksiteChecklistTip:
      'Mantém o critério "Preparo & Controle de Poeira" e "Acabamento Final" muito mais protegidos em obras exigentes.',
    requirementLabel: 'Sem requisito de nível · Recomendado para Garagem (Contrato 4)',
    recommendedAfterContractIndex: 3,
  },
  {
    id: 'metallic_3d_kit',
    catalogCode: 'EPX-04',
    name: 'Kit Acabamento Metalizado & 3D',
    shortLabel: 'Kit Metalizado & 3D',
    category: 'Acabamento',
    technicalStage: 'Acabamento 3D',
    priceBRL: 2800,
    description:
      'Pigmentos perolizados, adesivo de alta definição e resina cristal encapsulada para pisos 3D.',
    gameplayEffect:
      'Obrigatório para o Contrato 5 (Sala 3D) e concede +12% na nota de acabamento final.',
    worksiteUtilitySummary:
      'Habilita sua empresa a executar encapsulamento vitrificado de alto padrão e Piso 3D. Além de liberar o contrato final VIP, adiciona +12% de bônus técnico na pontuação de Acabamento Final em qualquer obra com cobertura ativa.',
    worksiteChecklistTip:
      'Combine com pesagem exata 2:1 na Balança Digital e janela fechada para bater nota máxima (5,0 ★).',
    requirementLabel: 'Obrigatório para aceitar o Contrato 5 (Sala Piso 3D Vitrine)',
    recommendedAfterContractIndex: 2,
  },
];

export const CAMPAIGN_CONTRACTS_V2: CampaignContractV2[] = [
  {
    id: 'c1_solid_room',
    order: 1,
    title: 'Sala Compacta — Cor Sólida',
    shortTitle: '1. Sala Cor Sólida',
    clientName: 'Dona Marta',
    clientRoleLabel: 'Moradora · Vila Nova',
    clientStatusText: 'Reformando a sala sem quebra-quebra ✨',
    clientAvatarInitials: 'DM',
    clientNeighborhood: 'Vila Nova · 2 quadras',
    receivedTimeLabel: 'Agora',
    environmentId: 'living_room',
    environmentLabel: 'Sala Residencial',
    substrateId: 'ceramic',
    substrateLabel: 'Cerâmica Antiga',
    finishId: 'reference',
    finishLabel: 'Branco Neve Sólido',
    finishSwatch: '#f8fafc',
    nominalAreaM2: 45,
    physicalFloorAreaM2: 45,
    estimatedResinTotalKg: 54,
    expectedBatches: 3,
    basePayoutBRL: 1200,
    maxExcellenceBonusBRL: 400,
    messagePreview: 'Oi Paulão! Quero dar um jeito nessa cerâmica velha da sala sem quebra-quebra...',
    clientBriefing:
      'Oi Paulão! Peguei seu contato no grupo da rua. Não aguento mais o rejunte encardido dessa cerâmica velha da minha sala! Quero aquele porcelanato líquido Branco Neve bem lisinho e sem quebra-quebra. Só fica esperto com a janela aberta porque venta muito aqui e junta poeira rápido, tá? Caprichando no brilho te pago R$ 1.200 na mão e ainda te indico pro meu genro!',
    technicalHighlights: [
      'Comece medindo o piso com a Trena Manual (Gaveta 5 ou Bancada).',
      'Mantenha a janela fechada ao aplicar para evitar poeira na resina.',
      'Siga a proporção exata 2:1 (1,2 kg/m²) na Balança Digital.',
    ],
  },
  {
    id: 'c2_marble_suite',
    order: 2,
    title: 'Banheiro Suíte — Marmorizado',
    shortTitle: '2. Banheiro Marmorizado',
    clientName: 'Dr. Henrique',
    clientRoleLabel: 'Médico · Jardim Europa',
    clientStatusText: 'Em consulta · respondo no intervalo',
    clientAvatarInitials: 'DH',
    clientNeighborhood: 'Jardim Europa',
    receivedTimeLabel: 'Hoje · 09:40',
    environmentId: 'bathroom',
    environmentLabel: 'Banheiro / Suíte (6 m²)',
    substrateId: 'ceramic',
    substrateLabel: 'Cerâmica Esmaltada',
    finishId: 'calacatta',
    finishLabel: 'Mármore Calacatta',
    finishSwatch: '#f1efe9',
    nominalAreaM2: 6,
    physicalFloorAreaM2: 18,
    estimatedResinTotalKg: 7.2,
    expectedBatches: 1,
    basePayoutBRL: 1500,
    maxExcellenceBonusBRL: 500,
    lockedPreview: '🔒 Conclua a Sala da Dona Marta para receber novas indicações.',
    messagePreview: 'Fala Paulão! Vi o piso da minha sogra Dona Marta e preciso de um Calacatta...',
    clientBriefing:
      'Fala Paulão, tudo certo? Passei domingo na casa da Dona Marta, minha sogra, e fiquei impressionado com o espelho que ficou aquela sala! Tô reformando o banheiro da minha suíte (uns 16 m²) e quero aquele efeito Marmorizado Calacatta chique, estilo hotel 5 estrelas. Como o espaço é cheio de cantinhos, mede certinho pra não faltar resina no meio dos veios, combinado?',
    technicalHighlights: [
      'Pesagem fina em gramas na Balança Digital (2 partes A : 1 parte B).',
      'Lixe e aspire a cerâmica antes do primer para aderência total.',
      'Dica: já dá para investir na Trena a Laser na Loja do Escritório!',
    ],
    recommendedUpgradeId: 'laser_meter',
  },
  {
    id: 'c3_metallic_kitchen',
    order: 3,
    title: 'Cozinha Moderna com Ilha — Metalizado',
    shortTitle: '3. Cozinha Metalizada',
    clientName: 'Chef Camila',
    clientRoleLabel: 'Chef de Cozinha · Alto da Boa Vista',
    clientStatusText: 'Testando cardápio novo na cozinha gourmet',
    clientAvatarInitials: 'CC',
    clientNeighborhood: 'Alto da Boa Vista',
    receivedTimeLabel: 'Hoje · 13:15',
    environmentId: 'kitchen',
    environmentLabel: 'Cozinha Gourmet (24 m²)',
    substrateId: 'burnt_cement',
    substrateLabel: 'Cimento Queimado',
    finishId: 'metallic_ocean',
    finishLabel: 'Azul Oceano Metalizado',
    finishSwatch: '#0284c7',
    nominalAreaM2: 24,
    physicalFloorAreaM2: 24,
    estimatedResinTotalKg: 28.8,
    expectedBatches: 2,
    basePayoutBRL: 2100,
    maxExcellenceBonusBRL: 650,
    lockedPreview: '🔒 Aumente sua reputação concluindo a obra do Dr. Henrique.',
    messagePreview: 'Oiê! Preciso de um piso metalizado lindo na minha cozinha, mas tem a ilha no meio...',
    clientBriefing:
      'Oiê Paulão! Gravei uns vídeos lá na casa do Dr. Henrique e todo mundo perguntou quem fez aquele piso! Quero aplicar um efeito Metalizado incrível aqui na minha cozinha gourmet pra aparecer nas minhas receitas. O detalhe é que tem uma ilha fixa bem no meio da cozinha — você consegue descontar a área dela na medição pra eu não pagar material à toa?',
    technicalHighlights: [
      'Use "- Subtrair" na Trena Manual ou Laser para descontar a ilha central.',
      'Controle o pot-life entre batidas no acabamento Azul Metalizado.',
      'Rodo Pro e Kit Metalizado aumentam o brilho e velocidade de aplicação.',
    ],
    recommendsSubtraction: true,
    recommendedUpgradeId: 'pro_spreader',
  },
  {
    id: 'c4_garage_high_res',
    order: 4,
    title: 'Garagem Residencial — Alta Resistência',
    shortTitle: '4. Garagem Alta Resistência',
    clientName: 'Roberto Motores',
    clientRoleLabel: 'Colecionador · Cond. Parque Sul',
    clientStatusText: 'Na garagem cuidando dos clássicos',
    clientAvatarInitials: 'RM',
    clientNeighborhood: 'Condomínio Parque Sul',
    receivedTimeLabel: 'Ontem · 17:50',
    environmentId: 'garage',
    environmentLabel: 'Garagem Industrial (25 m²)',
    substrateId: 'concrete',
    substrateLabel: 'Concreto Bruto',
    finishId: 'flake_garage',
    finishLabel: 'Epóxi Flake Alta Resistência',
    finishSwatch: '#475569',
    nominalAreaM2: 25,
    physicalFloorAreaM2: 25,
    estimatedResinTotalKg: 30,
    expectedBatches: 2,
    basePayoutBRL: 2800,
    maxExcellenceBonusBRL: 800,
    lockedPreview: '🔒 Desbloqueie equipamentos mais rápidos e vença a obra da Chef Camila.',
    messagePreview: 'E aí mestre! Aguenta peso de dois carros antigos? Preciso de epóxi pesado aqui...',
    clientBriefing:
      'E aí mestre Paulão! Falaram que você é o cara mais técnico da região na balança. Seguinte: tenho dois carros antigos pesados na minha garagem e o cimento tá soltando muita areia. Preciso de um piso Epóxi de Alta Resistência no capricho! Aqui não pode ter falha de preparação no fundo nem bolha de ar, senão o pneu quente arranca tudo. Topa encarar?',
    technicalHighlights: [
      'Divida o volume em batidas de até 20 kg respeitando a proporção 2:1.',
      'Prepare o concreto bruto (lixar, aspirar, primer) para máxima ancoragem.',
      'Elimine microbolhas com Rolo Fura-Bolhas e Soprador Térmico.',
    ],
    recommendedUpgradeId: 'pro_blower_vent',
  },
  {
    id: 'c5_showcase_3d',
    order: 5,
    title: 'Sala Alto Padrão — Piso 3D Vitrine',
    shortTitle: '5. Sala Piso 3D Vitrine',
    clientName: 'Arq. Beatriz & Marcos',
    clientRoleLabel: 'Arquiteta & Empresário · Mirante',
    clientStatusText: 'Projetos autorais · Residencial Mirante',
    clientAvatarInitials: 'BM',
    clientNeighborhood: 'Residencial Mirante',
    receivedTimeLabel: 'Destaque VIP',
    environmentId: 'living_room',
    environmentLabel: 'Sala Ampliada (45 m²)',
    substrateId: 'burnt_cement',
    substrateLabel: 'Cimento Queimado',
    finishId: 'ocean',
    finishLabel: 'Porcelanato Líquido 3D Oceano',
    finishSwatch: '#0ea5e9',
    nominalAreaM2: 45,
    physicalFloorAreaM2: 45,
    estimatedResinTotalKg: 54,
    expectedBatches: 3,
    basePayoutBRL: 4500,
    maxExcellenceBonusBRL: 1500,
    lockedPreview: '🔒 Contrato Final da Temporada • Exige reputação de Mestre Epóxi.',
    messagePreview: 'Olá Paulão! Queremos fechar o maior projeto do ano com você: nossa sala 3D de 45 m²!',
    clientBriefing:
      'Olá Paulão! Acompanhamos sua evolução desde as primeiras casas e seu acabamento hoje é impecável. Estamos finalizando uma sala ampliada de 45 m² para capa de revista e o cliente exigiu o famoso Piso 3D Vitrine com camada cristalina transparente. A área é enorme, o tempo de cura é curto e o nível de exigência é máximo. Pronto para se consagrar como Mestre Epóxi da cidade?',
    technicalHighlights: [
      'Requisito obrigatório: Kit Acabamento Metalizado & 3D (Loja do Escritório).',
      '45 m² em múltiplas batidas 2:1 com controle rígido de poeira e bolhas.',
      'Entregue com excelência para coroar a empresa como Mestre Epóxi!',
    ],
    requiredUpgradeId: 'metallic_3d_kit',
  },
];

export function createInitialCampaignCareerState(): CampaignCareerStateV2 {
  return {
    version: CAMPAIGN_V2_SCHEMA_VERSION,
    prologueSeen: false,
    cashBRL: 0,
    unlockedUpgradeIds: [],
    contractRecords: {},
    totalEarnedBRL: 0,
    totalJobsDelivered: 0,
    activeContractId: null,
  };
}

function getSafeStorage(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null) {
  if (storage !== undefined) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function loadCampaignCareerState(
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
): CampaignCareerStateV2 {
  const store = getSafeStorage(storage);
  if (!store) return createInitialCampaignCareerState();

  try {
    const raw = store.getItem(CAMPAIGN_V2_STORAGE_KEY);
    if (!raw) return createInitialCampaignCareerState();
    const parsed = JSON.parse(raw) as Partial<CampaignCareerStateV2>;
    if (!parsed || parsed.version !== CAMPAIGN_V2_SCHEMA_VERSION) {
      return createInitialCampaignCareerState();
    }

    const validUpgradeSet = new Set<CampaignUpgradeId>(CAMPAIGN_UPGRADES_V2.map((u) => u.id));
    const validContractSet = new Set<CampaignContractId>(CAMPAIGN_CONTRACTS_V2.map((c) => c.id));

    const unlockedUpgradeIds = Array.isArray(parsed.unlockedUpgradeIds)
      ? Array.from(
          new Set(
            parsed.unlockedUpgradeIds.filter((id): id is CampaignUpgradeId =>
              validUpgradeSet.has(id as CampaignUpgradeId)
            )
          )
        )
      : [];

    const contractRecords: Partial<Record<CampaignContractId, CampaignContractRecord>> = {};
    if (parsed.contractRecords && typeof parsed.contractRecords === 'object') {
      for (const [key, rec] of Object.entries(parsed.contractRecords)) {
        if (!validContractSet.has(key as CampaignContractId) || !rec) continue;
        contractRecords[key as CampaignContractId] = {
          contractId: key as CampaignContractId,
          completionsCount: Math.max(0, Math.round(Number(rec.completionsCount) || 0)),
          bestStars: clampNumber(Number(rec.bestStars) || 0, 0, 5),
          bestOverallScore: clampNumber(Math.round(Number(rec.bestOverallScore) || 0), 0, 100),
          bestPayoutBRL: Math.max(0, Math.round(Number(rec.bestPayoutBRL) || 0)),
          lastCompletedAtIso:
            typeof rec.lastCompletedAtIso === 'string'
              ? rec.lastCompletedAtIso
              : new Date().toISOString(),
        };
      }
    }

    const activeContractId =
      typeof parsed.activeContractId === 'string' &&
      validContractSet.has(parsed.activeContractId as CampaignContractId)
        ? (parsed.activeContractId as CampaignContractId)
        : null;

    return {
      version: CAMPAIGN_V2_SCHEMA_VERSION,
      prologueSeen: Boolean(parsed.prologueSeen),
      cashBRL: Math.max(0, Math.round(Number(parsed.cashBRL) || 0)),
      unlockedUpgradeIds,
      contractRecords,
      totalEarnedBRL: Math.max(0, Math.round(Number(parsed.totalEarnedBRL) || 0)),
      totalJobsDelivered: Math.max(0, Math.round(Number(parsed.totalJobsDelivered) || 0)),
      activeContractId,
    };
  } catch {
    return createInitialCampaignCareerState();
  }
}

export function saveCampaignCareerState(
  state: CampaignCareerStateV2,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
): void {
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    store.setItem(CAMPAIGN_V2_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetCampaignCareerState(
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
): CampaignCareerStateV2 {
  const fresh = createInitialCampaignCareerState();
  const store = getSafeStorage(storage);
  if (store) {
    try {
      store.removeItem(CAMPAIGN_V2_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return fresh;
}

export function getCampaignContractById(
  contractId: CampaignContractId | null | undefined
): CampaignContractV2 {
  return (
    CAMPAIGN_CONTRACTS_V2.find((c) => c.id === contractId) ?? CAMPAIGN_CONTRACTS_V2[0]
  );
}

export function getCampaignUpgradeById(upgradeId: CampaignUpgradeId): CampaignUpgradeSpec {
  return CAMPAIGN_UPGRADES_V2.find((u) => u.id === upgradeId) ?? CAMPAIGN_UPGRADES_V2[0];
}

export function isContractCompleted(
  state: CampaignCareerStateV2,
  contractId: CampaignContractId
): boolean {
  return (state.contractRecords[contractId]?.completionsCount ?? 0) > 0;
}

/**
 * Desbloqueio sequencial com permissão de repetir qualquer obra já concluída.
 */
export function isContractUnlocked(
  state: CampaignCareerStateV2,
  contractId: CampaignContractId
): boolean {
  const idx = CAMPAIGN_CONTRACTS_V2.findIndex((c) => c.id === contractId);
  if (idx <= 0) return true;
  const previousContract = CAMPAIGN_CONTRACTS_V2[idx - 1];
  return isContractCompleted(state, previousContract.id);
}

export function canAcceptContract(
  state: CampaignCareerStateV2,
  contract: CampaignContractV2
): { allowed: boolean; reason: string | null } {
  if (!isContractUnlocked(state, contract.id)) {
    const prev = CAMPAIGN_CONTRACTS_V2[contract.order - 2];
    return {
      allowed: false,
      reason: prev
        ? `Conclua o Contrato ${prev.order} (${prev.shortTitle}) para liberar.`
        : 'Conclua o contrato anterior para liberar.',
    };
  }
  if (
    contract.requiredUpgradeId &&
    !state.unlockedUpgradeIds.includes(contract.requiredUpgradeId)
  ) {
    const req = getCampaignUpgradeById(contract.requiredUpgradeId);
    return {
      allowed: false,
      reason: `Requer "${req.name}" (${formatCampaignBRL(req.priceBRL)}) na Loja do Escritório.`,
    };
  }
  return { allowed: true, reason: null };
}

export function purchaseCampaignUpgrade(
  state: CampaignCareerStateV2,
  upgradeId: CampaignUpgradeId
): { ok: boolean; state: CampaignCareerStateV2; message: string } {
  const upgrade = getCampaignUpgradeById(upgradeId);
  if (state.unlockedUpgradeIds.includes(upgradeId)) {
    return {
      ok: false,
      state,
      message: `${upgrade.name} já está desbloqueado na sua empresa.`,
    };
  }
  if (state.cashBRL < upgrade.priceBRL) {
    const missing = upgrade.priceBRL - state.cashBRL;
    return {
      ok: false,
      state,
      message: `Saldo insuficiente. Faltam ${formatCampaignBRL(missing)} para comprar ${upgrade.shortLabel}.`,
    };
  }
  const nextState: CampaignCareerStateV2 = {
    ...state,
    cashBRL: state.cashBRL - upgrade.priceBRL,
    unlockedUpgradeIds: [...state.unlockedUpgradeIds, upgradeId],
  };
  return {
    ok: true,
    state: nextState,
    message: `${upgrade.name} adquirido e ativado para suas obras!`,
  };
}

export function deriveCampaignStats(state: CampaignCareerStateV2): CampaignDerivedStats {
  const completedContracts = CAMPAIGN_CONTRACTS_V2.filter((c) => isContractCompleted(state, c.id));
  const completedUniqueCount = completedContracts.length;

  let reputationStars = 0;
  if (completedUniqueCount > 0) {
    const sumStars = completedContracts.reduce(
      (acc, c) => acc + (state.contractRecords[c.id]?.bestStars ?? 0),
      0
    );
    reputationStars = Number((sumStars / completedUniqueCount).toFixed(1));
  }

  let tierId: CampaignCompanyTierId = 'iniciante';
  if (completedUniqueCount >= 5) {
    tierId = 'mestre_epoxi';
  } else if (completedUniqueCount >= 3) {
    tierId = 'especialista_3d';
  } else if (completedUniqueCount >= 2) {
    tierId = 'bairro';
  } else {
    tierId = 'iniciante';
  }

  const nextUncompleted = CAMPAIGN_CONTRACTS_V2.find(
    (c) => !isContractCompleted(state, c.id) && isContractUnlocked(state, c.id)
  );

  return {
    completedUniqueCount,
    totalContractsCount: CAMPAIGN_CONTRACTS_V2.length,
    reputationStars,
    tier: CAMPAIGN_COMPANY_TIERS[tierId],
    nextContractId: nextUncompleted?.id ?? null,
  };
}

export function computeCampaignEngineModifiers(
  isCampaignMode: boolean,
  unlockedUpgradeIds: CampaignUpgradeId[]
): CampaignEngineModifiers {
  if (!isCampaignMode) {
    return {
      isCampaignMode: false,
      lockedItems: [],
      spreadEfficiencyMult: 1,
      finishEfficiencyMult: 1,
      dustPenaltyMult: 1,
    };
  }

  const lockedItems: CompactToolId[] = [];
  if (!unlockedUpgradeIds.includes('laser_meter')) {
    lockedItems.push('laser_meter');
  }

  return {
    isCampaignMode: true,
    lockedItems,
    spreadEfficiencyMult: unlockedUpgradeIds.includes('pro_spreader') ? 1.35 : 1,
    finishEfficiencyMult: unlockedUpgradeIds.includes('pro_blower_vent') ? 1.4 : 1,
    dustPenaltyMult: unlockedUpgradeIds.includes('pro_blower_vent') ? 0.55 : 1,
  };
}

function scoreToStatus(score: number): 'excelente' | 'bom' | 'atencao' | 'critico' {
  if (score >= 88) return 'excelente';
  if (score >= 70) return 'bom';
  if (score >= 45) return 'atencao';
  return 'critico';
}

function clampNumber(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function evaluateCampaignContractDelivery(
  contract: CampaignContractV2,
  prepState: PreparationState,
  techReport: TechnicalWorkReport | null,
  unlockedUpgradeIds: CampaignUpgradeId[],
  isFirstCompletion: boolean
): CampaignDeliveryEvaluation {
  const hasMetallicKit = unlockedUpgradeIds.includes('metallic_3d_kit');
  const hasProBlower = unlockedUpgradeIds.includes('pro_blower_vent');

  // 1. Precisão da Medição (m²) — peso 20%
  const measuredArea =
    prepState.tapeMeasurement?.totalUsefulAreaM2 && prepState.tapeMeasurement.totalUsefulAreaM2 > 0
      ? prepState.tapeMeasurement.totalUsefulAreaM2
      : prepState.measuredAreaM2 ?? 0;
  const didMeasure = Boolean(prepState.isRoomMeasured && measuredArea > 0);
  const subtractedCount = prepState.tapeMeasurement?.subtractedSectionsCount ?? 0;

  let measurementScore = 0;
  let measurementDetail =
    'Medição não realizada: use a Trena Manual ou a Laser para levantar a área útil (m²) do cômodo.';

  if (didMeasure) {
    const errNominal =
      Math.abs(measuredArea - contract.nominalAreaM2) / Math.max(1, contract.nominalAreaM2);
    const errPhysical =
      Math.abs(measuredArea - contract.physicalFloorAreaM2) /
      Math.max(1, contract.physicalFloorAreaM2);
    const bestErr = Math.min(errNominal, errPhysical);

    if (bestErr <= 0.16) {
      measurementScore = 96;
      measurementDetail = `Área útil levantada (${measuredArea.toFixed(2)} m²) com alta precisão.`;
    } else if (bestErr <= 0.32) {
      measurementScore = 84;
      measurementDetail = `Área útil levantada (${measuredArea.toFixed(2)} m²) dentro da margem aceitável.`;
    } else {
      measurementScore = 72;
      measurementDetail = `Medição registrada (${measuredArea.toFixed(2)} m²), porém com desvio em relação ao cômodo.`;
    }

    if (contract.recommendsSubtraction) {
      if (subtractedCount > 0) {
        measurementScore = clampNumber(measurementScore + 10, 0, 100);
        measurementDetail = `Área útil ${measuredArea.toFixed(2)} m² com desconto da ilha central (- Subtrair) aplicado!`;
      } else {
        measurementScore = clampNumber(measurementScore - 14, 0, 100);
        measurementDetail = `Medição feita (${measuredArea.toFixed(2)} m²), mas a ilha central não foi descontada com "- Subtrair".`;
      }
    }
  }

  // 2. Proporção 2:1 na Balança — peso 25%
  const ratioDefectPct = techReport?.defectMetrics.ratioDefectPct ?? 0;
  const hasMixingActivity = Boolean(
    prepState.isStage2Complete ||
      prepState.hasMixingActivity ||
      prepState.isFloorEpoxyPoured ||
      (prepState.completedBatchesCount ?? 0) > 0
  );
  let scaleScore = 0;
  let scaleDetail =
    'Mistura 2:1 não iniciada: pese os componentes A + B (1,2 kg/m²) na Balança Digital.';

  if (hasMixingActivity) {
    const isAccurate = prepState.ratio2to1Accurate !== false && ratioDefectPct < 15;
    scaleScore = isAccurate ? 94 : clampNumber(Math.round(78 - ratioDefectPct * 0.7), 20, 82);
    if (prepState.usedDoublePotting) {
      scaleScore = clampNumber(scaleScore + 6, 0, 100);
    }
    const batchesDone = prepState.completedBatchesCount ?? 0;
    const batchesNeed = Math.max(1, prepState.totalBatchesNeeded ?? contract.expectedBatches);
    if (batchesDone >= batchesNeed) {
      scaleDetail = prepState.usedDoublePotting
        ? `Proporção 2:1 exata com dupla transferência (${batchesDone}/${batchesNeed} batidas).`
        : `Proporção 2:1 respeitada na balança (${batchesDone}/${batchesNeed} batidas).`;
    } else if (isAccurate) {
      scaleScore = clampNumber(scaleScore - 15, 35, 90);
      scaleDetail = `Proporção 2:1 correta, mas faltaram batidas (${batchesDone}/${batchesNeed}).`;
    } else {
      scaleDetail = 'Desvio na proporção 2:1 comprometeu parcialmente a cura da resina.';
    }
  }

  // 3. Preparo & Controle de Poeira — peso 25%
  const prepFlags = [
    Boolean(prepState.isFloorClean),
    Boolean(prepState.isFloorSanded),
    Boolean(prepState.isPrimerApplied),
    Boolean(prepState.isFloorLeveled),
  ];
  const prepCompletedCount = prepFlags.filter(Boolean).length;
  const sandingPct = clampNumber(prepState.sandingPct ?? 0, 0, 100);
  const primerPct = clampNumber(prepState.primerPct ?? 0, 0, 100);
  const leveledSpots = Math.max(0, prepState.leveledSpotsCount ?? 0);
  const hasPrepProgress =
    prepCompletedCount > 0 || sandingPct > 0 || primerPct > 0 || leveledSpots > 0;

  const rawDustPct = techReport?.defectMetrics.windowDustPct ?? 0;
  const prepOpenSec = Math.max(0, prepState.windowOpenDuringPrepSec ?? 0);
  const resinOpenSec = Math.max(0, prepState.windowOpenDuringResinSec ?? 0);
  const hadResinWindowExposure = Boolean(
    prepState.isWindowOpenDuringResinStage || resinOpenSec >= 3
  );
  const hadPrepWindowExposure = Boolean(
    prepState.isWindowOpenDuringPrepStage || prepOpenSec >= 5
  );

  let prepScore = 0;
  let prepDetail =
    'Preparo do substrato não iniciado (limpeza, lixamento, nivelamento e primer pendentes).';

  if (hasPrepProgress) {
    const adhesionIndex = prepState.substrateAdhesion?.adhesionIndex;
    const prepFraction = clampNumber(
      ((prepState.isFloorClean ? 1 : 0) +
        (prepState.isFloorSanded ? 1 : sandingPct / 100) +
        (prepState.isPrimerApplied ? 1 : primerPct / 100) +
        (prepState.isFloorLeveled
          ? 1
          : prepState.totalSpotsCount > 0
            ? clampNumber(leveledSpots / prepState.totalSpotsCount, 0, 1)
            : 0)) /
        4,
      0,
      1
    );
    const prepBase =
      adhesionIndex !== undefined && adhesionIndex > 0 && prepCompletedCount > 0
        ? Math.round(adhesionIndex * 0.65 + prepFraction * 35)
        : Math.round(prepFraction * 100);

    const resinExposurePenalty = hadResinWindowExposure
      ? Math.min(28, Math.max(16, 12 + resinOpenSec * 0.75, rawDustPct * 0.65))
      : rawDustPct * 0.45;
    const prepExposurePenalty = hadPrepWindowExposure
      ? Math.min(12, Math.max(4, prepOpenSec * 0.45))
      : 0;
    const windowPenaltyRaw = resinExposurePenalty + prepExposurePenalty;
    const effectiveDustPenalty = Math.round(windowPenaltyRaw * (hasProBlower ? 0.55 : 1));
    prepScore = clampNumber(prepBase - effectiveDustPenalty, 0, 100);

    prepDetail =
      prepCompletedCount >= 4
        ? 'Substrato lixado, aspirado, nivelado e com primer aplicado.'
        : `Preparo parcial do substrato (${prepCompletedCount}/4 etapas concluídas).`;
  }

  if (hadResinWindowExposure || rawDustPct >= 15) {
    const expNote = resinOpenSec >= 3 ? ` (${Math.round(resinOpenSec)}s aberta)` : '';
    prepDetail += hasProBlower
      ? ` Poeira da janela durante a resina${expNote} amenizada pelo Soprador/Ventilação Pro.`
      : ` Janela aberta durante a aplicação da resina${expNote} trouxe poeira e brisa sobre o epóxi.`;
  } else if (hadPrepWindowExposure) {
    const expNote = prepOpenSec >= 5 ? ` (${Math.round(prepOpenSec)}s aberta)` : '';
    prepDetail += hasProBlower
      ? ` Brisa durante o preparo/lixamento${expNote} controlada pelo Soprador/Ventilação Pro.`
      : ` Janela aberta durante o preparo/lixamento${expNote} dispersou poeira no ambiente.`;
  } else if (prepState.isArchWindowOpen) {
    prepDetail += ' Janela permaneceu aberta ao finalizar — recomenda-se manter fechada.';
  } else if (prepCompletedCount >= 3) {
    prepDetail += ' Janela fechada e controlada sem contaminação por poeira.';
  }

  // 4. Acabamento Final — peso 30%
  const spreadPct = clampNumber(
    Math.max(prepState.totalRoomSpreadPct ?? 0, prepState.squeegeeSpreadPct ?? 0),
    0,
    100
  );
  const bubblesPct = clampNumber(prepState.rollerBubblesPct ?? 0, 0, 100);
  const heatPct = clampNumber(prepState.heatGunFinishPct ?? 0, 0, 100);
  const microbubbleDefect = techReport?.defectMetrics.microbubblePct ?? 0;
  const hasFinishProgress = Boolean(
    prepState.isFloorEpoxyPoured ||
      prepState.isWorkCompleted ||
      spreadPct > 0 ||
      bubblesPct > 0 ||
      heatPct > 0
  );

  let finishScore = 0;
  let finishDetail = 'Aplicação e acabamento da resina ainda não foram iniciados no piso.';

  if (hasFinishProgress) {
    let finishRaw = Math.round(spreadPct * 0.52 + bubblesPct * 0.28 + heatPct * 0.2);
    if (prepState.isWorkCompleted || (prepState.isResinSpread && prepState.isBubblesPopped)) {
      finishRaw = Math.max(finishRaw, 84);
    }
    const bubblePenalty = Math.round(microbubbleDefect * (hasProBlower ? 0.2 : 0.35));
    const finishKitBonus = hasMetallicKit && spreadPct >= 25 ? 12 : 0;
    finishScore = clampNumber(finishRaw - bubblePenalty + finishKitBonus, 0, 100);

    if (spreadPct < 30) {
      finishDetail = `Espalhamento incompleto (${spreadPct}%) — o piso ainda não foi totalmente coberto.`;
    } else if (finishScore >= 88) {
      finishDetail = `Acabamento espelhado de alto padrão (cobertura ${spreadPct}%, bolhas eliminadas).`;
    } else if (finishScore >= 68) {
      finishDetail = `Piso entregue com bom brilho (cobertura ${spreadPct}%, fura-bolhas ${bubblesPct}%, soprador ${heatPct}%).`;
    } else {
      finishDetail = `Cobertura ${spreadPct}% com necessidade de mais atenção ao Rolo Fura-Bolhas e Soprador Térmico.`;
    }
  }

  const criteria: CampaignEvaluationCriterion[] = [
    {
      id: 'measurement',
      label: 'Precisão da Medição (m²)',
      score: measurementScore,
      weightPct: 20,
      status: scoreToStatus(measurementScore),
      detail: measurementDetail,
    },
    {
      id: 'scale_ratio',
      label: 'Proporção 2:1 na Balança',
      score: scaleScore,
      weightPct: 25,
      status: scoreToStatus(scaleScore),
      detail: scaleDetail,
    },
    {
      id: 'prep_dust',
      label: 'Preparo & Controle de Poeira',
      score: prepScore,
      weightPct: 25,
      status: scoreToStatus(prepScore),
      detail: prepDetail,
    },
    {
      id: 'final_finish',
      label: 'Acabamento Final',
      score: finishScore,
      weightPct: 30,
      status: scoreToStatus(finishScore),
      detail: finishDetail,
    },
  ];

  const overallScore = clampNumber(
    Math.round(
      measurementScore * 0.2 + scaleScore * 0.25 + prepScore * 0.25 + finishScore * 0.3
    ),
    0,
    100
  );

  // Nota em estrelas (0,0 a 5,0 com 1 casa decimal — sem piso artificial)
  const stars = Number(clampNumber((overallScore / 100) * 5, 0, 5).toFixed(1));

  // Regra de aprovação mínima: >= 3,0 estrelas (60%) E aplicação mínima do piso (>= 50% de acabamento/cobertura)
  const hasRequiredFinish = Boolean(
    prepState.isWorkCompleted ||
      finishScore >= CAMPAIGN_MIN_FINISH_PROGRESS_PCT ||
      spreadPct >= CAMPAIGN_MIN_FINISH_PROGRESS_PCT
  );
  const passed =
    overallScore >= CAMPAIGN_MIN_PASS_SCORE &&
    stars >= CAMPAIGN_MIN_PASS_STARS &&
    hasRequiredFinish;

  let failReason: string | null = null;
  if (!passed) {
    if (!hasRequiredFinish && overallScore >= CAMPAIGN_MIN_PASS_SCORE) {
      failReason = `O piso precisa ter ao menos ${CAMPAIGN_MIN_FINISH_PROGRESS_PCT}% de aplicação/acabamento concluído para aprovação do cliente.`;
    } else if (!hasRequiredFinish) {
      failReason = `Nota mínima de ${CAMPAIGN_MIN_PASS_STARS.toFixed(1).replace('.', ',')} ★ (${CAMPAIGN_MIN_PASS_SCORE}%) e aplicação do piso (mín. ${CAMPAIGN_MIN_FINISH_PROGRESS_PCT}%) não atingidas. Repita a obra para receber e liberar o próximo contrato.`;
    } else {
      failReason = `Nota geral (${stars.toFixed(1).replace('.', ',')} ★ / ${overallScore}%) abaixo do mínimo de aprovação (${CAMPAIGN_MIN_PASS_STARS.toFixed(1).replace('.', ',')} ★ / ${CAMPAIGN_MIN_PASS_SCORE}%). Repita a obra para liberar o próximo contrato.`;
    }
  }

  // Pagamento justo: somente obras aprovadas recebem pagamento integral + bônus e desbloqueiam o próximo contrato
  const replayFactor = isFirstCompletion ? 1 : 0.75;
  let basePayoutBRL = 0;
  let excellenceBonusBRL = 0;

  if (passed) {
    basePayoutBRL = Math.round(contract.basePayoutBRL * replayFactor);
    const bonusFactor =
      overallScore >= 92
        ? 1
        : overallScore >= 80
          ? 0.7
          : overallScore >= 68
            ? 0.35
            : 0;
    excellenceBonusBRL = Math.round(
      contract.maxExcellenceBonusBRL * bonusFactor * replayFactor
    );
  }
  const totalPayoutBRL = basePayoutBRL + excellenceBonusBRL;

  let clientComment = '';
  if (!passed) {
    clientComment = `"Paulão, infelizmente não posso aprovar nem liberar o pagamento assim — o serviço ainda não atingiu o padrão mínimo combinado. Refaça as etapas pendentes para fecharmos!"`;
  } else if (stars >= 4.6) {
    clientComment = `"Ficou um espelho, Paulão! Serviço impecável, já vou indicar seu contato para o condomínio inteiro."`;
  } else if (stars >= 3.8) {
    clientComment = `"Muito bom o resultado! O brilho do ${contract.finishLabel} valorizou demais o ambiente."`;
  } else {
    clientComment = `"Ficou dentro do mínimo combinado e aprovei a entrega, mas notei pontos a melhorar no preparo e acabamento. Na próxima dá para caprichar mais!"`;
  }

  const nextContract =
    passed && isFirstCompletion && contract.order < CAMPAIGN_CONTRACTS_V2.length
      ? CAMPAIGN_CONTRACTS_V2[contract.order]
      : null;

  return {
    contractId: contract.id,
    contractTitle: contract.title,
    clientName: contract.clientName,
    passed,
    minPassStars: CAMPAIGN_MIN_PASS_STARS,
    minPassScore: CAMPAIGN_MIN_PASS_SCORE,
    failReason,
    overallScore,
    stars,
    basePayoutBRL,
    excellenceBonusBRL,
    totalPayoutBRL,
    isFirstCompletion,
    criteria,
    clientComment,
    unlockedNextContractTitle: nextContract ? nextContract.title : null,
  };
}

export function recordCampaignContractCompletion(
  state: CampaignCareerStateV2,
  evaluation: CampaignDeliveryEvaluation
): CampaignCareerStateV2 {
  // Entregas reprovadas não creditam pagamento, não concluem o contrato nem desbloqueiam o próximo
  if (!evaluation.passed) {
    return {
      ...state,
      activeContractId: evaluation.contractId,
    };
  }

  const prev = state.contractRecords[evaluation.contractId];
  const updatedRecord: CampaignContractRecord = {
    contractId: evaluation.contractId,
    completionsCount: (prev?.completionsCount ?? 0) + 1,
    bestStars: Math.max(prev?.bestStars ?? 0, evaluation.stars),
    bestOverallScore: Math.max(prev?.bestOverallScore ?? 0, evaluation.overallScore),
    bestPayoutBRL: Math.max(prev?.bestPayoutBRL ?? 0, evaluation.totalPayoutBRL),
    lastCompletedAtIso: new Date().toISOString(),
  };

  return {
    ...state,
    cashBRL: state.cashBRL + evaluation.totalPayoutBRL,
    totalEarnedBRL: state.totalEarnedBRL + evaluation.totalPayoutBRL,
    totalJobsDelivered: state.totalJobsDelivered + 1,
    activeContractId: null,
    contractRecords: {
      ...state.contractRecords,
      [evaluation.contractId]: updatedRecord,
    },
  };
}

export interface CampaignClientReaction {
  tone: 'positive' | 'neutral' | 'warning' | 'locked';
  label: string;
  message: string;
}

export function getCampaignClientReaction(params: {
  contract: CampaignContractV2;
  record?: CampaignContractRecord;
  isUnlocked: boolean;
  isActiveJob: boolean;
  hasRequiredUpgrade?: boolean;
  evaluation?: CampaignDeliveryEvaluation;
}): CampaignClientReaction {
  const { contract, record, isUnlocked, isActiveJob, hasRequiredUpgrade = true, evaluation } = params;

  if (evaluation) {
    if (!evaluation.passed) {
      return {
        tone: 'warning',
        label: 'Entrega reprovada · aguardando refazer',
        message: 'Aguarda correção das etapas pendentes para liberar o pagamento.',
      };
    }
    if (evaluation.stars >= 4.6) {
      return {
        tone: 'positive',
        label: 'Encantado com o acabamento',
        message: 'Nota máxima e indicação garantida para os vizinhos.',
      };
    }
    if (evaluation.stars >= 3.8) {
      return {
        tone: 'positive',
        label: 'Aprovado e satisfeito',
        message: 'Brilho aprovado com pagamento e bônus liberados no caixa.',
      };
    }
    return {
      tone: 'neutral',
      label: 'Aprovado no mínimo combinado',
      message: 'Serviço aceito, com margem para elevar a nota em uma repetição.',
    };
  }

  if (!isUnlocked) {
    return {
      tone: 'locked',
      label: 'Contato ainda indisponível',
      message: 'Conclua o contrato anterior para liberar este pedido no WhatsApp.',
    };
  }

  if (isActiveJob) {
    return {
      tone: 'neutral',
      label: 'Obra em andamento',
      message: 'Acompanhando sua equipe no ambiente 3D. Pode retomar quando quiser.',
    };
  }

  if (record && record.completionsCount > 0) {
    const starsFormatted = record.bestStars.toFixed(1).replace('.', ',');
    if (record.bestStars >= 4.6) {
      return {
        tone: 'positive',
        label: `Avaliou ${starsFormatted} ★ · Recomendou seu trabalho`,
        message: 'Cliente super satisfeito! Disponível para repetir a obra se quiser reforçar o caixa.',
      };
    }
    return {
      tone: 'positive',
      label: `Avaliou ${starsFormatted} ★ · Obra concluída`,
      message: 'Serviço entregue e aprovado. Você pode repetir para buscar 5,0 ★.',
    };
  }

  if (contract.requiredUpgradeId && !hasRequiredUpgrade) {
    const req = getCampaignUpgradeById(contract.requiredUpgradeId);
    return {
      tone: 'warning',
      label: 'Aguardando equipamento da loja',
      message: `Adquira "${req.shortLabel}" no Catálogo Comercial para fechar este serviço.`,
    };
  }

  return {
    tone: 'neutral',
    label: 'Aguardando confirmação',
    message: 'Pronto para liberar a entrada na obra assim que você aceitar o contrato.',
  };
}

export function formatCampaignBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}
