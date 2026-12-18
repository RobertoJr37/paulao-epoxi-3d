import type {
  SubstrateAdhesionReport,
  SubstrateCareState,
  SubstrateCareStepId,
  SubstrateProfileKey,
  SubstrateTechProfile,
  SubstrateTechStepStatus,
  SubstrateType,
} from '../types.ts';

export const SUBSTRATE_TECH_PROFILES: Record<SubstrateType, SubstrateTechProfile> = {
  ceramic: {
    id: 'ceramic',
    profileKey: 'ceramica',
    title: 'Cerâmica Existente',
    shortLabel: 'Cerâmica',
    swatch: '#c7bba9',
    mainChallenge: 'Superfície lisa/esmaltada de baixa aderência e risco de peças ocas ou soltas.',
    recommendedSystem: 'Argamassa AC-III / dupla colagem ou primer epóxi de alta ancoragem',
    essentialSummary: [
      'Limpeza química com desengraxante',
      'Verificação de peças ocas (teste de batida)',
      'Abrasão leve opcional para quebrar o brilho do esmalte',
      'Adesão recomendada: AC-III / dupla colagem',
    ],
    extraCareNotice: 'Atenção à elevação de altura (1,5 cm a 2,5 cm): revisar portas, soleiras e rodapés.',
    heightElevationNotice: 'Elevação estimada de 1,5 cm a 2,5 cm no nível final do piso (ajuste portas e soleiras).',
    sandingLabel: 'Abrasão leve do esmalte (opcional — Lixadeira)',
    primerLabel: 'Adesão AC-III / Primer e rejuntes (Desempenadeira)',
    levelingLabel: 'Regularização de rejuntes (Régua de Nível)',
    cleaningLabel: 'Aspiração e base livre de partículas',
  },
  burnt_cement: {
    id: 'burnt_cement',
    profileKey: 'cimento_queimado',
    title: 'Cimento Queimado',
    shortLabel: 'Cimento Queimado',
    swatch: '#94a3b8',
    mainChallenge: 'Baixa porosidade por vitrificação superficial e presença de seladores/ceras.',
    recommendedSystem: 'Desgaste mecânico (abrir poros) + remoção de cera + Primer promotor de aderência',
    essentialSummary: [
      'Desgaste mecânico/lixamento para abrir porosidade',
      'Remoção completa de cera, resina ou selador antigo',
      'Aspiração rigorosa do pó fino gerado',
      'Aplicação de primer promotor de aderência',
    ],
    extraCareNotice: 'Sem abrir poros e aplicar primer promotor, a película pode desplacar em placas.',
    sandingLabel: 'Desgaste mecânico / abrir poros (Lixadeira)',
    primerLabel: 'Primer promotor de aderência (Desempenadeira)',
    levelingLabel: 'Conferência de planicidade (Régua de Nível)',
    cleaningLabel: 'Aspiração fina pós-lixamento',
  },
  concrete: {
    id: 'concrete',
    profileKey: 'concreto_bruto',
    title: 'Concreto Bruto',
    shortLabel: 'Concreto Bruto',
    swatch: '#78716c',
    mainChallenge: 'Desníveis estruturais, poeira solta/nata de cimento e controle de cura/umidade.',
    recommendedSystem: 'Nivelamento prévio se desnível > 3 mm–5 mm + AC-II ou AC-III sobre base úmida sem encharcar',
    essentialSummary: [
      'Verificação de cura e estabilidade estrutural',
      'Conferência de desnível com régua (> 3 mm–5 mm pede nivelamento)',
      'Limpeza e aspiração completa de poeira/nata solta',
      'Umedecimento leve sem encharcar (AC-II ou AC-III)',
    ],
    extraCareNotice: 'Desníveis acima de 3 mm–5 mm exigem regularização antes da camada final.',
    sandingLabel: 'Quebra de nata/rebarbas (opcional — Lixadeira)',
    primerLabel: 'Regularização / ponte de aderência AC-II ou AC-III',
    levelingLabel: 'Conferência de desnível (> 3–5 mm) com Régua',
    cleaningLabel: 'Limpeza e aspiração de poeira do concreto',
  },
  old_wood: {
    id: 'old_wood',
    profileKey: 'madeira_antiga',
    title: 'Madeira Antiga',
    shortLabel: 'Madeira Antiga',
    swatch: '#7c4a27',
    mainChallenge: 'Flexibilidade das tábuas/tacos, sensibilidade à umidade e dilatação térmica.',
    recommendedSystem: 'Travamento estrutural + Camada de desacoplamento (chapa cimentícia/manta) + Sistema flexível/PU',
    essentialSummary: [
      'Fixação e travamento de tábuas ou tacos soltos',
      'Remoção de verniz e cera com lixamento',
      'Camada de desacoplamento (chapa cimentícia ou manta)',
      'Sistema flexível / poliuretano (PU) para absorver movimentação',
    ],
    extraCareNotice: 'Aplicação rígida direta sobre madeira sem desacoplamento e PU tende a trincar.',
    sandingLabel: 'Remoção de verniz/cera (Lixadeira)',
    primerLabel: 'Sistema flexível / PU e selamento (Desempenadeira)',
    levelingLabel: 'Conferência de empenamento (Régua de Nível)',
    cleaningLabel: 'Aspiração de pó de madeira/verniz',
  },
};

export const SUBSTRATE_PROFILES_BY_KEY: Record<SubstrateProfileKey, SubstrateTechProfile> = {
  ceramica: SUBSTRATE_TECH_PROFILES.ceramic,
  cimento_queimado: SUBSTRATE_TECH_PROFILES.burnt_cement,
  concreto_bruto: SUBSTRATE_TECH_PROFILES.concrete,
  madeira_antiga: SUBSTRATE_TECH_PROFILES.old_wood,
};

export const SUBSTRATE_CARE_STEP_LABELS: Record<SubstrateCareStepId, string> = {
  chemical_degrease: 'Limpeza química / desengraxante',
  hollow_tile_check: 'Verificação de peças ocas (percussão)',
  wax_sealer_removal: 'Remoção de cera/resina/selador',
  cure_stability_check: 'Verificação de cura e estabilidade',
  light_dampening: 'Umedecimento leve sem encharcar',
  plank_locking: 'Fixação/travamento de tábuas e tacos',
  decoupling_layer: 'Camada de desacoplamento (chapa cimentícia/manta)',
};

export function createDefaultSubstrateCareState(): SubstrateCareState {
  return {
    chemical_degrease: false,
    hollow_tile_check: false,
    wax_sealer_removal: false,
    cure_stability_check: false,
    light_dampening: false,
    plank_locking: false,
    decoupling_layer: false,
  };
}

export function getSubstrateTechProfile(substrate: SubstrateType): SubstrateTechProfile {
  return SUBSTRATE_TECH_PROFILES[substrate] ?? SUBSTRATE_TECH_PROFILES.ceramic;
}

export interface SubstrateAdhesionSignals {
  isFloorSanded: boolean;
  sandingPct: number;
  isFloorClean: boolean;
  isPrimerApplied: boolean;
  primerPct: number;
  isFloorLeveled: boolean;
  leveledSpotsCount: number;
  totalSpotsCount: number;
  care: SubstrateCareState;
  ceramicHollowFoundCount?: number;
  ceramicHollowFixedCount?: number;
  ceramicHollowTotalCount?: number;
  ceramicGreaseDegreasedCount?: number;
  ceramicGreaseWashedCount?: number;
  ceramicGreaseTotalCount?: number;
  ceramicMoisturePct?: number;
}

export function evaluateSubstrateAdhesion(
  substrate: SubstrateType,
  signals: SubstrateAdhesionSignals
): SubstrateAdhesionReport {
  const profile = getSubstrateTechProfile(substrate);
  const sandedDone = signals.isFloorSanded || signals.sandingPct >= 95;
  const sandedPartial = !sandedDone && signals.sandingPct >= 35;
  const primerDone = signals.isPrimerApplied || signals.primerPct >= 95;
  const primerPartial = !primerDone && signals.primerPct >= 35;
  const leveledDone =
    signals.isFloorLeveled ||
    (signals.totalSpotsCount > 0 && signals.leveledSpotsCount >= signals.totalSpotsCount);
  const leveledPartial = !leveledDone && signals.leveledSpotsCount > 0;
  const cleanDone = signals.isFloorClean;
  const care = signals.care;

  let steps: SubstrateTechStepStatus[] = [];
  const warnings: string[] = [];

  if (substrate === 'ceramic') {
    const hollowTotal = signals.ceramicHollowTotalCount ?? 4;
    const hollowFixed = signals.ceramicHollowFixedCount ?? (care.hollow_tile_check ? hollowTotal : 0);
    const hollowFound = Math.max(
      hollowFixed,
      signals.ceramicHollowFoundCount ?? (care.hollow_tile_check ? hollowTotal : 0)
    );
    const hollowInspectDone = care.hollow_tile_check || (hollowTotal > 0 && hollowFound >= hollowTotal);
    const hollowDone = care.hollow_tile_check || (hollowTotal > 0 && hollowFixed >= hollowTotal);

    const levelingTotal = Math.max(0, signals.totalSpotsCount);
    const levelingChecked = Math.min(
      levelingTotal,
      signals.isFloorLeveled ? levelingTotal : Math.max(0, signals.leveledSpotsCount)
    );
    const repairDone = hollowDone && (levelingTotal === 0 || leveledDone);
    const sandingPctRounded = Math.max(0, Math.min(100, Math.round(signals.sandingPct)));

    const greaseTotal = signals.ceramicGreaseTotalCount ?? 4;
    const greaseDegreased = signals.ceramicGreaseDegreasedCount ?? (care.chemical_degrease ? greaseTotal : 0);
    const greaseWashed = signals.ceramicGreaseWashedCount ?? (care.chemical_degrease ? greaseTotal : 0);
    const moisturePct = Math.max(0, Math.round(signals.ceramicMoisturePct ?? 0));
    const isDryDone = moisturePct === 0;
    const greaseDone =
      care.chemical_degrease ||
      (greaseTotal > 0 &&
        (greaseWashed >= greaseTotal ||
          (greaseDegreased >= greaseTotal && sandedDone && cleanDone && isDryDone)));

    steps = [
      {
        id: 'hollow_tile_check',
        label: `1.º Inspeção de Aderência: Martelo de Borracha (${hollowFound}/${hollowTotal})`,
        essential: true,
        weight: 14,
        done: hollowInspectDone,
        source: 'tool',
        hint: 'Use o Martelo de Borracha [P] para bater nas peças [A]/clique e detectar peças ocas antes da correção.',
      },
      {
        id: 'ceramic_leveling',
        label:
          levelingTotal > 0
            ? `2.º Inspeção de Planicidade: Régua de Nível (${levelingChecked}/${levelingTotal})`
            : '2.º Inspeção de Planicidade: Régua de Nível',
        essential: true,
        weight: 14,
        done: leveledDone,
        source: 'tool',
        hint: 'Use a Régua de Nível [A] para verificar e demarcar depressões/calombos com giz antes da correção.',
      },
      {
        id: 'ceramic_repair_regularization',
        label: `3.º Reparo & Regularização: Kit Reparo (${hollowFixed}/${hollowTotal})`,
        essential: true,
        weight: 16,
        done: repairDone,
        source: 'tool',
        hint: 'Use o Kit Reparo (Espátula + Massa + Desempenadeira) para remover placas ocas, preencher cavidades e nivelar depressões demarcadas.',
      },
      {
        id: 'ceramic_abrasion',
        label: `4.º Desbaste & Lixamento: Lixadeira (${sandingPctRounded}%)`,
        essential: true,
        weight: 12,
        done: sandedDone,
        source: 'tool',
        hint: 'Use a Lixadeira para desbastar calombos demarcados e lixar a massa curada antes do Kit Primer.',
      },
      {
        id: 'chemical_degrease',
        label: `Desengraxante + Vapo (${greaseDegreased}/${greaseTotal} deseng. · ${greaseWashed}/${greaseTotal} lav.)`,
        essential: true,
        weight: 14,
        done: greaseDone,
        source: 'tool',
        hint: 'Aplique o Desengraxante Alcalino [A] nas áreas engorduradas e lave os rejuntes com a Lavadora Vapo [A].',
      },
      {
        id: 'ceramic_dry',
        label: `Secagem obrigatória da base (${moisturePct}% umidade)`,
        essential: true,
        weight: 10,
        done: isDryDone && greaseDone,
        source: 'tool',
        hint:
          moisturePct > 0
            ? 'Piso úmido! Seque até 0% com Rodo, Aspirador, Soprador ou aguarde secagem antes de primer/resina.'
            : 'Após lavar com a Vapo, seque a base até 0% de umidade para evitar bolhas e desplacamento.',
      },
      {
        id: 'ceramic_clean',
        label: 'Aspiração da superfície',
        essential: false,
        weight: 6,
        done: cleanDone,
        source: 'tool',
        hint: 'Use o Aspirador Industrial para eliminar poeira do lixamento, resíduos ou água restante antes do Kit Primer.',
      },
      {
        id: 'ceramic_primer_ac3',
        label: 'Adesão AC-III / dupla colagem (Kit Primer)',
        essential: true,
        weight: 14,
        done: primerDone,
        source: 'tool',
        hint: 'Com a base reparada, lixada e 100% seca, use a Desempenadeira [A] para ponte de ancoragem AC-III / Kit Primer e rejuntes.',
      },
    ];

    warnings.push('Elevação de altura prevista: 1,5 cm a 2,5 cm (ajuste portas e soleiras).');
    if (!hollowInspectDone) {
      warnings.push(`1.º Inspeção de Aderência pendente (${hollowFound}/${hollowTotal} peças ocas detectadas com Martelo de Borracha).`);
    }
    if (!leveledDone) {
      warnings.push('2.º Inspeção de Planicidade pendente: use a Régua de Nível para verificar e demarcar depressões/calombos com giz.');
    }
    if (!repairDone) {
      warnings.push(`3.º Reparo & Regularização pendente (${hollowFixed}/${hollowTotal} placas ocas corrigidas com Kit Reparo).`);
    }
    if (!sandedDone) {
      warnings.push('4.º Desbaste & Lixamento pendente: use a Lixadeira para desbastar calombos e lixar a massa curada antes do Kit Primer.');
    }
    if (!greaseDone) {
      warnings.push('Aplique o Desengraxante Alcalino Industrial e lave com a Lavadora Vapo sobre a cerâmica.');
    }
    if (moisturePct > 0) {
      warnings.push(`Piso úmido (${moisturePct}%): risco crítico de bolhas e desplacamento! Seque até 0% antes de primer/resina.`);
    }
    if (!primerDone) {
      warnings.push('Aplique adesão AC-III / dupla colagem (Kit Primer) com a Desempenadeira.');
    }
  } else if (substrate === 'burnt_cement') {
    const waxRemoved = care.wax_sealer_removal || sandedDone || signals.sandingPct >= 60;
    steps = [
      {
        id: 'burnt_sanding',
        label: 'Desgaste mecânico / abrir poros (Lixadeira)',
        essential: true,
        weight: 30,
        done: sandedDone,
        source: 'tool',
        hint: 'Use a Lixadeira Orbital [A] para quebrar a vitrificação e abrir poros.',
      },
      {
        id: 'wax_sealer_removal',
        label: 'Remoção de cera / selador / resina',
        essential: true,
        weight: 20,
        done: waxRemoved,
        source: 'care',
        careStepId: 'wax_sealer_removal',
        hint: 'Elimina películas impermeáveis que bloqueiam a ancoragem química.',
      },
      {
        id: 'burnt_clean',
        label: 'Aspiração pós-lixamento',
        essential: true,
        weight: 18,
        done: cleanDone,
        source: 'tool',
        hint: 'Use o Aspirador Industrial para retirar o pó fino dos poros abertos.',
      },
      {
        id: 'burnt_primer',
        label: 'Primer promotor de aderência',
        essential: true,
        weight: 32,
        done: primerDone,
        source: 'tool',
        hint: 'Aplique com a Desempenadeira [A] antes de assentar/aplicar o sistema.',
      },
    ];

    if (!sandedDone) {
      warnings.push('Cimento queimado vitrificado exige lixamento mecânico para abrir poros.');
    }
    if (!waxRemoved) {
      warnings.push('Resíduos de cera/selador impedem a ancoragem do porcelanato líquido.');
    }
    if (!primerDone) {
      warnings.push('Falta aplicar primer promotor de aderência (risco de desplacamento).');
    }
  } else if (substrate === 'concrete') {
    steps = [
      {
        id: 'cure_stability_check',
        label: 'Verificação de cura e estabilidade',
        essential: true,
        weight: 24,
        done: care.cure_stability_check,
        source: 'care',
        careStepId: 'cure_stability_check',
        hint: 'Confirma cura mínima (28 dias) e ausência de umidade ascendente.',
      },
      {
        id: 'concrete_leveling',
        label: 'Conferência com Régua (> 3–5 mm nivelar)',
        essential: true,
        weight: 32,
        done: leveledDone,
        source: 'tool',
        hint: 'Use a Régua de Nível [A] nos pontos do contrapiso para corrigir desníveis.',
      },
      {
        id: 'concrete_clean',
        label: 'Limpeza e aspiração de poeira',
        essential: true,
        weight: 22,
        done: cleanDone,
        source: 'tool',
        hint: 'Use o Aspirador Industrial para remover poeira e nata solta do concreto.',
      },
      {
        id: 'light_dampening',
        label: 'Umedecimento leve sem encharcar (AC-II/AC-III)',
        essential: true,
        weight: 22,
        done: care.light_dampening,
        source: 'care',
        careStepId: 'light_dampening',
        hint: 'Controla sucção do concreto bruto sem deixar poças de água.',
      },
    ];

    if (!care.cure_stability_check) {
      warnings.push('Verifique a cura/estabilidade do concreto bruto para evitar bolhas osmóticas.');
    }
    if (!leveledDone) {
      warnings.push('Confira desníveis com a Régua: desvios > 3 mm–5 mm pedem nivelamento.');
    }
    if (!cleanDone) {
      warnings.push('Poeira solta no concreto bruto reduz drasticamente a aderência.');
    }
    if (!care.light_dampening) {
      warnings.push('Faça umedecimento leve sem encharcar (adesão AC-II ou AC-III).');
    }
  } else {
    // old_wood (madeira_antiga)
    steps = [
      {
        id: 'plank_locking',
        label: 'Fixação / travamento de tábuas e tacos',
        essential: true,
        weight: 25,
        done: care.plank_locking,
        source: 'care',
        careStepId: 'plank_locking',
        hint: 'Elimina movimentação vertical e rangidos antes do revestimento.',
      },
      {
        id: 'wood_sanding',
        label: 'Remoção de verniz e cera (Lixadeira)',
        essential: true,
        weight: 23,
        done: sandedDone,
        source: 'tool',
        hint: 'Use a Lixadeira Orbital [A] para remover verniz/cera das tábuas.',
      },
      {
        id: 'decoupling_layer',
        label: 'Camada de desacoplamento (chapa/manta)',
        essential: true,
        weight: 28,
        done: care.decoupling_layer,
        source: 'care',
        careStepId: 'decoupling_layer',
        hint: 'Chapa cimentícia ou manta absorve dilatação e umidade da madeira.',
      },
      {
        id: 'wood_flexible_pu',
        label: 'Sistema flexível / PU (Desempenadeira)',
        essential: true,
        weight: 24,
        done: primerDone,
        source: 'tool',
        hint: 'Aplique base flexível PU com a Desempenadeira [A] para evitar trincas.',
      },
    ];

    if (!care.plank_locking) {
      warnings.push('Tábuas/tacos sem travamento geram flexão e fissuras imediatas.');
    }
    if (!sandedDone) {
      warnings.push('Remova verniz e cera da madeira com a Lixadeira antes da ancoragem.');
    }
    if (!care.decoupling_layer) {
      warnings.push('Madeira exige camada de desacoplamento (chapa cimentícia ou manta).');
    }
    if (!primerDone) {
      warnings.push('Aplique sistema flexível / PU para absorver dilatação da madeira.');
    }
  }

  let earnedWeight = 0;
  let totalWeight = 0;
  for (const step of steps) {
    totalWeight += step.weight;
    if (step.done) {
      earnedWeight += step.weight;
    } else if (
      (step.id.includes('sanding') || step.id === 'ceramic_abrasion') &&
      sandedPartial
    ) {
      earnedWeight += step.weight * 0.45;
    } else if (
      (step.id.includes('primer') || step.id === 'wood_flexible_pu') &&
      primerPartial
    ) {
      earnedWeight += step.weight * 0.45;
    } else if (step.id.includes('leveling') && leveledPartial) {
      earnedWeight += step.weight * 0.45;
    }
  }

  // Base floor always retains a minimum physical adhesion floor of 18% (so 0 steps shows realistic risk, not NaN)
  const rawPct = totalWeight > 0 ? (earnedWeight / totalWeight) * 100 : 100;
  const adhesionIndex = Math.max(15, Math.min(100, Math.round(15 + rawPct * 0.85)));

  const essentialSteps = steps.filter((s) => s.essential);
  const completedEssentials = essentialSteps.filter((s) => s.done).length;
  const totalEssentials = essentialSteps.length;

  let riskLevel: SubstrateAdhesionReport['riskLevel'] = 'critico';
  let qualityLabel = 'Risco Crítico de Desplacamento';
  if (adhesionIndex >= 90) {
    riskLevel = 'otimo';
    qualityLabel = 'Aderência Máxima (Ancoragem Técnica)';
  } else if (adhesionIndex >= 72) {
    riskLevel = 'bom';
    qualityLabel = 'Boa Aderência (Cuidados Atendidos)';
  } else if (adhesionIndex >= 48) {
    riskLevel = 'atencao';
    qualityLabel = 'Aderência Moderada (Cuidado Extra)';
  }

  // Realistic quality multiplier applied when finalizing the work (0.62 to 1.00)
  const qualityMultiplier = Number((0.62 + (adhesionIndex / 100) * 0.38).toFixed(3));

  return {
    substrate,
    profileKey: profile.profileKey,
    adhesionIndex,
    riskLevel,
    qualityLabel,
    qualityMultiplier,
    completedEssentials,
    totalEssentials,
    steps,
    warnings: warnings.slice(0, 3),
  };
}

export function getSubstrateSelectionToast(substrate: SubstrateType): string {
  const profile = getSubstrateTechProfile(substrate);
  if (substrate === 'ceramic') {
    return `🧱 Base: ${profile.title} — Atenção a peças ocas, desengraxante, AC-III/dupla colagem e elevação de 1,5–2,5 cm.`;
  }
  if (substrate === 'burnt_cement') {
    return `🏗️ Base: ${profile.title} — Baixa porosidade/vitrificação: lixe para abrir poros, remova cera e aplique primer promotor.`;
  }
  if (substrate === 'concrete') {
    return `🪨 Base: ${profile.title} — Verifique cura, confira desníveis com Régua (> 3–5 mm nivelar), aspire e umedeça sem encharcar.`;
  }
  return `🪵 Base: ${profile.title} — Trave tábuas/tacos, remova verniz, aplique camada de desacoplamento e sistema flexível/PU.`;
}
