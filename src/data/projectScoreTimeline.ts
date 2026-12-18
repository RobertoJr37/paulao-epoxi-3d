export type ProjectMilestoneStatus = 'done' | 'current' | 'upcoming';

export interface ProjectScoreSummary {
  overallScore: number;
  maxScore: number;
  stageLabel: string;
  updatedAt: string;
}

export interface ProjectScorePillar {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  summary: string;
}

export interface ProjectTimelineMilestone {
  id: string;
  phase: string;
  title: string;
  period: string;
  score: string;
  status: ProjectMilestoneStatus;
  highlights: string[];
}

export const PROJECT_SCORE_SUMMARY: ProjectScoreSummary = {
  overallScore: 8.4,
  maxScore: 10,
  stageLabel: 'Beta Avançado (Pré-RC v1.0)',
  updatedAt: '04/12/2026',
};

export const PROJECT_SCORE_PILLARS: ReadonlyArray<ProjectScorePillar> = [
  {
    id: 'proposta_nicho',
    label: 'Proposta e Nicho',
    score: 9.5,
    maxScore: 10,
    summary: 'Simulador inédito de porcelanato líquido 3D com identidade forte e foco técnico real.',
  },
  {
    id: 'identidade_visual_assets',
    label: 'Identidade Visual e Assets (.glb)',
    score: 8.8,
    maxScore: 10,
    summary: 'Modelos .glb com Draco, ícones .webp padronizados, galão sem tampa e régua de nível.',
  },
  {
    id: 'mecanicas_realismo',
    label: 'Mecânicas e Realismo',
    score: 8.6,
    maxScore: 10,
    summary: 'Proporção 2:1 em peso na balança, 4 passos de mistura, Etapas 1–6 e Laudo Técnico.',
  },
  {
    id: 'animacoes_polimento',
    label: 'Animações e Polimento',
    score: 8.0,
    maxScore: 10,
    summary: 'Quaternion SLERP sem torção, dedos/polegares calibráveis e postura 3ª pessoa na bancada.',
  },
  {
    id: 'ferramentas_internas_f9',
    label: 'Ferramentas Internas (F9)',
    score: 9.2,
    maxScore: 10,
    summary: 'Calibrador universal ao vivo (Gizmo 3D, poses, EPIs, bancada 3P, importação .glb).',
  },
  {
    id: 'arquitetura_manutencao',
    label: 'Arquitetura e Manutenção',
    score: 6.5,
    maxScore: 10,
    summary: 'Módulos extensos exigem disciplina de edições cirúrgicas e travas de segurança.',
  },
];

export const PROJECT_TIMELINE_MILESTONES: ReadonlyArray<ProjectTimelineMilestone> = [
  {
    id: 'fase_1',
    phase: 'Fase 1',
    title: 'Conceito, Roteiro e Protótipo 2.5D',
    period: 'Nov/2026',
    score: 'Score 3.0/10',
    status: 'done',
    highlights: [
      'Identidade do Paulão (sprites 2.5D).',
      'Roteiro da campanha e pesquisa técnica da proporção 2:1 em peso.',
      'Definição dos ambientes iniciais do simulador.',
    ],
  },
  {
    id: 'fase_2',
    phase: 'Fase 2',
    title: 'Motor 3D, Mecânicas Core e Campanha 1–6',
    period: 'Nov/2026',
    score: 'Score 6.2/10',
    status: 'done',
    highlights: [
      'Three.js + React + TS com Etapas 1 a 6 e Simulador Livre.',
      'Estação de Mistura (balança 2:1 e 4 passos) e Snap do Palete.',
      'Caixa de Ferramentas, Celular do Paulão e Laudo Técnico unificado.',
    ],
  },
  {
    id: 'fase_3',
    phase: 'Fase 3',
    title: 'Assets .glb (Draco), Painel F9 e Travas',
    period: 'Nov–Dez/2026',
    score: 'Score 7.6/10',
    status: 'done',
    highlights: [
      '5 modelos .glb iniciais com compressão Draco e ícones .webp padronizados.',
      'Calibrador ao vivo F9 integrado ao cenário 3D.',
      'Criação de REGRAS_SEGURANCA.md e EPOXIPRO3D_DOSSIE_PROJETO.md.',
    ],
  },
  {
    id: 'fase_4',
    phase: 'Fase 4',
    title: 'Polimento 3ª Pessoa na Bancada e Novos .glb',
    period: 'Dez/2026',
    score: 'Score 8.4/10',
    status: 'current',
    highlights: [
      'Quaternion SLERP sem torção, dedos/polegares calibráveis e postura real corrigida.',
      'Resina A calibrada (0.00 e 1.00) e perfil separado do Endurecedor B.',
      'Integração de regua_nivel.glb e galao_resina_sem_tampa.glb na bancada.',
    ],
  },
  {
    id: 'fase_5',
    phase: 'Fase 5',
    title: 'Fechamento da Bancada e QA Ponta a Ponta',
    period: 'Próximo Marco',
    score: 'Meta 9.2/10',
    status: 'upcoming',
    highlights: [
      'Validação visual final de galao_resina_sem_tampa.glb (alça/jato) e regua_nivel.glb.',
      'Calibração definitiva do Endurecedor B na bancada.',
      'Jogada completa da Etapa 1 ao Laudo Técnico sem Modo Dev.',
    ],
  },
  {
    id: 'fase_6',
    phase: 'Fase 6',
    title: 'Release Candidate v1.0 e Deploy na Vercel',
    period: 'Marco Final',
    score: 'Meta 9.6–10.0/10',
    status: 'upcoming',
    highlights: [
      'Auditoria de assets sem 404 e validação de FPS em notebooks comuns.',
      'Higiene do modo Dev para jogadores finais.',
      'Build limpo no GitHub e publicação oficial na Vercel.',
    ],
  },
];

const STATUS_LABEL_PT: Readonly<Record<ProjectMilestoneStatus, string>> = {
  done: 'Concluído',
  current: 'Marco Atual',
  upcoming: 'Próximos Passos',
};

export function buildProjectScoreTimelineMarkdown(): string {
  const pct = Math.round(
    (PROJECT_SCORE_SUMMARY.overallScore / PROJECT_SCORE_SUMMARY.maxScore) * 100
  );
  const lines: string[] = [
    '## Medidor de Score e Linha do Tempo do Projeto',
    '',
    `- **Score Geral:** ${PROJECT_SCORE_SUMMARY.overallScore.toFixed(1)} / ${PROJECT_SCORE_SUMMARY.maxScore} (${pct}%)`,
    `- **Estágio Atual:** ${PROJECT_SCORE_SUMMARY.stageLabel}`,
    `- **Atualizado em:** ${PROJECT_SCORE_SUMMARY.updatedAt}`,
    '',
    '### Notas por Pilar',
    '',
  ];

  for (const pillar of PROJECT_SCORE_PILLARS) {
    lines.push(
      `- **${pillar.label}:** ${pillar.score.toFixed(1)} / ${pillar.maxScore} — ${pillar.summary}`
    );
  }

  lines.push('', '### Linha do Tempo (Fase 1 → Fase 6)', '');

  for (const m of PROJECT_TIMELINE_MILESTONES) {
    lines.push(
      `- **${m.phase} — ${m.title}** (${m.period} | ${m.score} | ${STATUS_LABEL_PT[m.status]})`
    );
    for (const h of m.highlights) {
      lines.push(`  - ${h}`);
    }
  }

  return lines.join('\n');
}
