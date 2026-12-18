import React, { useState, useEffect } from 'react';
import {
  Coins,
  ArrowRight,
  ArrowLeft,
  Award,
  Volume2,
  VolumeX,
  Music,
  Radio,
  PenTool,
} from 'lucide-react';
import { TOAD_LOAN_PRINCIPAL, TOAD_INITIAL_DEBT, formatCurrencyBRL } from '../utils/pricing.ts';

interface ToadCutsceneModalProps {
  onAcceptLoan: () => void;
}

export type CutsceneFrameId =
  | 'frame_1_a_queda'
  | 'frame_2_o_reconhecimento'
  | 'frame_3_o_resgate'
  | 'frame_4_a_viagem'
  | 'frame_5_a_ideia'
  | 'frame_6_o_dia_da_mudanca'
  | 'frame_7_a_matricula'
  | 'frame_8_theoretical_quiz';

export interface DialogueBeat {
  id: number;
  actor: 'narrator' | 'juninho' | 'paulao' | 'atendente';
  speaker: string;
  badgeLabel: string;
  stageDirection: string;
  text: string;
  moodBadge: string;
}

export interface CutsceneSceneData {
  title: string;
  chapterLabel: string;
  imageSrc: string;
  fallbackImageSrc?: string;
  sfxDescription: string;
  musicDescription: string;
  soundCategory: 'storm' | 'car' | 'fireplace' | 'shower' | 'office';
  beats: DialogueBeat[];
}

// =============================================================================
// ESTRUTURA UNIFICADA DO CAPÍTULO 1 (SEQUÊNCIA DE SLIDES)
// =============================================================================
export interface ChapterSceneStep {
  image: string;
  fallbackImage?: string;
  speaker: string;
  text: string;
}

export const chapterOneScenes: ChapterSceneStep[] = [
  {
    image: '/assets/aistudio/cena1_new.jpg',
    fallbackImage: 'https://i.imgur.com/mOkJ9Xq.jpeg',
    speaker: 'Narrador',
    text: 'Depois de anos esgotado no telemarketing e meses desempregado, Paulo — o nosso querido Paulão — viu sua vida desabar. A calçada fria sob a marquise de um banco virou seu único teto. Mas, naquela noite chuvosa, o destino parou no meio-fio.',
  },
  {
    image: '/assets/aistudio/cena1_new.jpg',
    fallbackImage: 'https://i.imgur.com/mOkJ9Xq.jpeg',
    speaker: 'Juninho',
    text: '“Não acredito... Paulão?! É você mesmo, irmão?”',
  },
  {
    image: '/assets/aistudio/cena2_new.jpg',
    fallbackImage: 'https://i.imgur.com/RSy7tOO.jpeg',
    speaker: 'Juninho',
    text: '“Paulão do céu, o que aconteceu contigo, cara? Eu te procurei por todo canto depois que você saiu daquela empresa de telemarketing!”',
  },
  {
    image: '/assets/aistudio/cena2_new.jpg',
    fallbackImage: 'https://i.imgur.com/RSy7tOO.jpeg',
    speaker: 'Paulão',
    text: '“Juninho... as coisas ficaram difíceis demais depois que perdi o emprego. Não consegui pagar o aluguel e acabei aqui.”',
  },
  {
    image: '/assets/aistudio/cena3_new.jpg',
    fallbackImage: 'https://i.imgur.com/b0jll6f.jpeg',
    speaker: 'Juninho',
    text: '“Acabou esse sofrimento hoje, irmão. Amigo de verdade não deixa o outro na chuva. Pega sua mochila, você vai lá pra casa comigo agora!”',
  },
  {
    image: '/assets/aistudio/cena4_new.jpg',
    fallbackImage: 'https://i.imgur.com/PaIRwac.jpeg',
    speaker: 'Paulão',
    text: '“Obrigado, Juninho... Fui demitido do atendimento, passei meses ouvindo desaforo no telefone para no fim ser descartado. A crise levou tudo o que eu tinha...”',
  },
  {
    image: '/assets/aistudio/cena4_new.jpg',
    fallbackImage: 'https://i.imgur.com/PaIRwac.jpeg',
    speaker: 'Juninho',
    text: '“Esquece essa vida de fone de ouvido e meta de ligação, Paulão. Sua sorte acabou de mudar. Eu tenho um plano para você dar a volta por cima de cabeça erguida.”',
  },
  {
    image: '/assets/aistudio/cena5_new.jpg',
    fallbackImage: 'https://i.imgur.com/E5T88wP.jpeg',
    speaker: 'Juninho',
    text: '“Beba isto, vai te aquecer. Escute, Paulão: a construção civil mudou e existe um mercado gigante que está enriquecendo muita gente. É o Porcelanato Líquido 3D! Olha, eu confio no seu talento. Estou te emprestando R$ 1.500 do meu próprio bolso para você comprar seu kit inicial de ferramentas e insumos e pegar a primeira obra!”',
  },
  {
    image: '/assets/aistudio/cena5_new.jpg',
    fallbackImage: 'https://i.imgur.com/E5T88wP.jpeg',
    speaker: 'Paulão',
    text: '“Juninho... Eu nem sei como te agradecer. Eu vou me dedicar 100% a cada obra. Vou me tornar o melhor aplicador que este lugar já viu!”',
  },
  {
    image: '/assets/aistudio/cena6_new.jpg',
    fallbackImage: 'https://i.imgur.com/Fk2eyzg.jpeg',
    speaker: 'Narrador',
    text: 'Depois de um banho revigorante e de recuperar a sua dignidade, o peso do passado foi lavado. Paulão já não era mais um desabrigado sem rumo. Ele agora tinha uma missão.',
  },
  {
    image: '/assets/aistudio/cena7_new.jpg',
    fallbackImage: 'https://i.imgur.com/I9TBl5h.jpeg',
    speaker: 'Juninho',
    text: '“Aqui estão os R$ 1.500 para garantir seus primeiros equipamentos e insumos, irmão!”',
  },
  {
    image: '/assets/aistudio/cena7_new.jpg',
    fallbackImage: 'https://i.imgur.com/I9TBl5h.jpeg',
    speaker: 'Atendente',
    text: '“Tudo certo, Sr. Paulo! Seu kit inicial e seu cadastro profissional de aplicador em Porcelanato Líquido estão confirmados. O primeiro cliente já está aguardando o serviço. Boa sorte na sua nova carreira!”',
  },
];

// =============================================================================
// ROTEIRO E DIÁLOGOS DA CUTSCENE "O RECOMEÇO" (7 CENAS - PAULÃO & JUNINHO)
// =============================================================================
export const CUTSCENE_SCENES: Record<CutsceneFrameId, CutsceneSceneData> = {
  frame_1_a_queda: {
    title: 'Cena 1 · O Fundo do Poço e o Encontro',
    chapterLabel: 'Capítulo 1: O Recomeço · Slide 1 de 7',
    imageSrc: '/assets/aistudio/cena1_new.jpg',
    fallbackImageSrc: 'https://i.imgur.com/mOkJ9Xq.jpeg',
    sfxDescription: 'Chuva forte noturna, trovão distante e freio de carro no asfalto molhado.',
    musicDescription: 'Piano melancólico e lento.',
    soundCategory: 'storm',
    beats: [
      {
        id: 1,
        actor: 'narrator',
        speaker: 'Narrador',
        badgeLabel: '[NARRADOR]',
        stageDirection: 'Paulão deitado na calçada sob tempestade implacável',
        moodBadge: 'O Fim no Call Center',
        text: 'Depois de anos esgotado no telemarketing e meses desempregado, Paulo — o nosso querido Paulão — viu sua vida desabar. A calçada fria sob a marquise de um banco virou seu único teto. Mas, naquela noite chuvosa, o destino parou no meio-fio.',
      },
      {
        id: 2,
        actor: 'juninho',
        speaker: 'Juninho',
        badgeLabel: '[JUNINHO]',
        stageDirection: 'Voz abafada de dentro do carro, surpresa ao olhar pela janela',
        moodBadge: 'Surpresa no Meio-Fio',
        text: '“Não acredito... Paulão?! É você mesmo, irmão?”',
      },
    ],
  },
  frame_2_o_reconhecimento: {
    title: 'Cena 2 · O Reconhecimento',
    chapterLabel: 'Capítulo 1: O Recomeço · Slide 2 de 7',
    imageSrc: '/assets/aistudio/cena2_new.jpg',
    fallbackImageSrc: 'https://i.imgur.com/RSy7tOO.jpeg',
    sfxDescription: 'Porta do carro abrindo/fechando e passos rápidos na poça d’água.',
    musicDescription: 'Acorde de esperança suave.',
    soundCategory: 'storm',
    beats: [
      {
        id: 1,
        actor: 'juninho',
        speaker: 'Juninho',
        badgeLabel: '[JUNINHO]',
        stageDirection: 'Saindo do carro rápido e correndo preocupado sob a chuva',
        moodBadge: 'Preocupação & Resgate',
        text: '“Paulão do céu, o que aconteceu contigo, cara? Eu te procurei por todo canto depois que você saiu daquela empresa de telemarketing!”',
      },
      {
        id: 2,
        actor: 'paulao',
        speaker: 'Paulão',
        badgeLabel: '[PAULÃO]',
        stageDirection: 'Voz cansada, mas aliviada sob a chuva',
        moodBadge: 'Desabafo do Amigo',
        text: '“Juninho... as coisas ficaram difíceis demais depois que perdi o emprego. Não consegui pagar o aluguel e acabei aqui.”',
      },
    ],
  },
  frame_3_o_resgate: {
    title: 'Cena 3 · O Resgate da Amizade',
    chapterLabel: 'Capítulo 1: O Recomeço · Slide 3 de 7',
    imageSrc: '/assets/aistudio/cena3_new.jpg',
    fallbackImageSrc: 'https://i.imgur.com/b0jll6f.jpeg',
    sfxDescription: 'Som de tecido no abraço e chuva suavizada.',
    musicDescription: 'Crescendo de cordas emocionantes.',
    soundCategory: 'storm',
    beats: [
      {
        id: 1,
        actor: 'juninho',
        speaker: 'Juninho',
        badgeLabel: '[JUNINHO]',
        stageDirection: 'Abraçando o amigo com firmeza sob o guarda-chuva',
        moodBadge: 'Aliança Verdadeira',
        text: '“Acabou esse sofrimento hoje, irmão. Amigo de verdade não deixa o outro na chuva. Pega sua mochila, você vai lá pra casa comigo agora!”',
      },
    ],
  },
  frame_4_a_viagem: {
    title: 'Cena 4 · A Viagem para o Recomeço',
    chapterLabel: 'Capítulo 1: O Recomeço · Slide 4 de 7',
    imageSrc: '/assets/aistudio/cena4_new.jpg',
    fallbackImageSrc: 'https://i.imgur.com/PaIRwac.jpeg',
    sfxDescription: 'Limpadores de para-brisa ritmados e motor abafado roncando baixo.',
    musicDescription: 'Piano suave trazendo sensação de alívio.',
    soundCategory: 'car',
    beats: [
      {
        id: 1,
        actor: 'paulao',
        speaker: 'Paulão',
        badgeLabel: '[PAULÃO]',
        stageDirection: 'Voz fraca, tirando o gorro molhado no banco do carona',
        moodBadge: 'Desabafo & Desilusão',
        text: '“Obrigado, Juninho... Fui demitido do atendimento, passei meses ouvindo desaforo no telefone para no fim ser descartado. A crise levou tudo o que eu tinha...”',
      },
      {
        id: 2,
        actor: 'juninho',
        speaker: 'Juninho',
        badgeLabel: '[JUNINHO]',
        stageDirection: 'Segurando o volante com firmeza e sorrindo com confiança',
        moodBadge: 'Uma Nova Saída',
        text: '“Esquece essa vida de fone de ouvido e meta de ligação, Paulão. Sua sorte acabou de mudar. Eu tenho um plano para você dar a volta por cima de cabeça erguida.”',
      },
    ],
  },
  frame_5_a_ideia: {
    title: 'Cena 5 · A Ideia do Porcelanato Líquido',
    chapterLabel: 'Capítulo 1: O Recomeço · Slide 5 de 7',
    imageSrc: '/assets/aistudio/cena5_new.jpg',
    fallbackImageSrc: 'https://i.imgur.com/E5T88wP.jpeg',
    sfxDescription: 'Estalar de madeira queimando na lareira e chá quente sendo servido.',
    musicDescription: 'Melodia calorosa, reconfortante e inspiradora.',
    soundCategory: 'fireplace',
    beats: [
      {
        id: 1,
        actor: 'juninho',
        speaker: 'Juninho',
        badgeLabel: '[JUNINHO]',
        stageDirection: 'Servindo xícara quente perto da lareira acesa',
        moodBadge: 'Empréstimo Amigo (R$ 1.500)',
        text: '“Beba isto, vai te aquecer. Escute, Paulão: a construção civil mudou e existe um mercado gigante que está enriquecendo muita gente. É o Porcelanato Líquido 3D! Olha, eu confio no seu talento. Estou te emprestando R$ 1.500 do meu próprio bolso para você montar seu kit de trabalho e começar nas obras!”',
      },
      {
        id: 2,
        actor: 'paulao',
        speaker: 'Paulão',
        badgeLabel: '[PAULÃO]',
        stageDirection: 'Segurando a xícara fumegante com olhar determinado',
        moodBadge: 'Determinação & Gratidão',
        text: '“Juninho... Eu nem sei como te agradecer. Eu vou me dedicar 100% a cada obra. Vou me tornar o melhor aplicador que este lugar já viu!”',
      },
    ],
  },
  frame_6_o_dia_da_mudanca: {
    title: 'Cena 6 · O Dia da Mudança',
    chapterLabel: 'Capítulo 1: O Recomeço · Slide 6 de 7',
    imageSrc: '/assets/aistudio/cena6_new.jpg',
    fallbackImageSrc: 'https://i.imgur.com/Fk2eyzg.jpeg',
    sfxDescription: 'Som de água quente correndo no banho e eco relaxante.',
    musicDescription: 'Melodia inspiradora de renovação.',
    soundCategory: 'shower',
    beats: [
      {
        id: 1,
        actor: 'narrator',
        speaker: 'Narrador',
        badgeLabel: '[NARRADOR]',
        stageDirection: 'Banheiro aconchegante sob vapor d’água e iluminação renovadora',
        moodBadge: 'Dignidade Restaurada',
        text: 'Depois de um banho revigorante e de recuperar a sua dignidade, o peso do passado foi lavado. Paulão já não era mais um desabrigado sem rumo. Ele agora tinha uma missão.',
      },
    ],
  },
  frame_7_a_matricula: {
    title: 'Cena 7 · O Equipamento Inicial e a Primeira Obra',
    chapterLabel: 'Capítulo 1: O Recomeço · Slide 7 de 7',
    imageSrc: '/assets/aistudio/cena7_new.jpg',
    fallbackImageSrc: 'https://i.imgur.com/I9TBl5h.jpeg',
    sfxDescription: 'Som de dinheiro em espécie contado na mesa e caneta assinando papel.',
    musicDescription: 'Música animada de início de jornada RPG (Fase 1-1).',
    soundCategory: 'office',
    beats: [
      {
        id: 1,
        actor: 'juninho',
        speaker: 'Juninho',
        badgeLabel: '[JUNINHO]',
        stageDirection: 'Entregando os R$ 1.500 em espécie no balcão da distribuidora',
        moodBadge: 'Investimento de R$ 1.500',
        text: '“Aqui estão os R$ 1.500 para garantir seus equipamentos e o primeiro contrato, irmão!”',
      },
      {
        id: 2,
        actor: 'atendente',
        speaker: 'Atendente da Obra',
        badgeLabel: '[ATENDENTE]',
        stageDirection: 'Carimbando a ficha de cadastro e sorrindo cordialmente',
        moodBadge: 'Cadastro Confirmado',
        text: '“Perfeito! Tudo liberado para o Sr. Paulo começar como Aplicador Profissional de Porcelanato Líquido. O primeiro cliente já está esperando na obra. Boa sorte na sua nova carreira!”',
      },
    ],
  },
  frame_8_theoretical_quiz: {
    title: 'Avaliação Técnica de Aplicador',
    chapterLabel: 'Conhecimentos Essenciais em Campo',
    imageSrc: '/assets/aistudio/cena7_new.jpg',
    fallbackImageSrc: 'https://i.imgur.com/I9TBl5h.jpeg',
    sfxDescription: 'Ambiente silencioso de preparação. Áudios da cutscene completamente desligados.',
    musicDescription: 'AUDIO_MASTER_KILL_ALL · Som totalmente desativado para foco.',
    soundCategory: 'office',
    beats: [
      {
        id: 1,
        actor: 'narrator',
        speaker: 'Checklist Técnico · Campo',
        badgeLabel: '[AVALIAÇÃO]',
        stageDirection: 'Revisão Técnica para Início das Obras em Porcelanato Líquido',
        moodBadge: 'Prova Técnica de Porcelanato',
        text: 'Antes de assumir o primeiro contrato de cliente, Paulão precisa demonstrar domínio técnico sobre preparo de substrato, mistura de resina epóxi, rodo dentado e eliminação de bolhas.',
      },
    ],
  },
};

// =============================================================================
// BANCO DE 15 PERGUNTAS DO EXAME TEÓRICO EM PAPEL SULFITE A4
// =============================================================================
export interface QuizQuestion {
  id: number;
  question: string;
  options: { label: string; text: string; isCorrect: boolean }[];
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: 'Qual é o primeiro passo fundamental no preparo do substrato (contrapiso/cerâmica) antes de aplicar o primer epóxi?',
    options: [
      { label: 'A', text: 'Molhar o piso com água e sabão e aplicar o epóxi com o piso úmido.', isCorrect: false },
      { label: 'B', text: 'Limpeza profunda, lixamento mecânico para abrir porosidade (mordência) e remoção 100% de poeira e oleosidade.', isCorrect: true },
      { label: 'C', text: 'Passar uma camada de tinta acrílica residencial comum sem lixar.', isCorrect: false },
      { label: 'D', text: 'Aplicar a resina direto sobre poeira, graxa e pisos soltos.', isCorrect: false },
    ],
    explanation: 'A abertura de porosidade pelo lixamento e a limpeza 100% isenta de pó e óleo são vitais para a ancoragem química do epóxi.',
  },
  {
    id: 2,
    question: 'Qual é a proporção técnica padrão de mistura entre a Resina Epóxi (Componente A) e o Galão Catalisador (Componente B)?',
    options: [
      { label: 'A', text: '100g de Resina (Comp. A) para 50g de Catalisador (Comp. B) — proporção 2:1 em peso pesados em balança de precisão.', isCorrect: true },
      { label: 'B', text: 'Misturar a olho nu em volume sem necessidade de balança digital.', isCorrect: false },
      { label: 'C', text: 'Adicionar o dobro de catalisador para acelerar a secagem para 2 minutos.', isCorrect: false },
      { label: 'D', text: 'Diluir a mistura com 50% de água de torneira ou álcool doméstico.', isCorrect: false },
    ],
    explanation: 'A reação epóxi exige precisão estequiométrica de 2:1 em peso pesados em balança digital.',
  },
  {
    id: 3,
    question: 'Qual ferramenta é indispensável logo após espalhar a resina no piso para eliminar as microbolhas de ar aprisionadas?',
    options: [
      { label: 'A', text: 'Pincel de cerda dura de pintura residencial.', isCorrect: false },
      { label: 'B', text: 'Rolo Fura-Bolhas (Spike Roller) utilizado em conjunto com Sapato de Prego.', isCorrect: true },
      { label: 'C', text: 'Rolo de lã de carneiro para tinta acrílica de parede.', isCorrect: false },
      { label: 'D', text: 'Soprador de ar gelado encostado no piso.', isCorrect: false },
    ],
    explanation: 'O Rolo Fura-Bolhas rompe a tensão superficial da resina autonivelante, liberando todo o ar aprisionado.',
  },
  {
    id: 4,
    question: 'O que significa o conceito técnico "Pot Life" (Tempo de Pote) na aplicação de porcelanato líquido?',
    options: [
      { label: 'A', text: 'O tempo total de garantia comercial oferecido ao cliente (5 anos).', isCorrect: false },
      { label: 'B', text: 'O tempo útil de manuseio (20 a 30 min) para aplicar e espalhar a mistura antes de iniciar a gelificação.', isCorrect: true },
      { label: 'C', text: 'O tempo de prateleira da embalagem lacrada no depósito.', isCorrect: false },
      { label: 'D', text: 'O tempo necessário para a cura química total (7 dias).', isCorrect: false },
    ],
    explanation: 'Pot Life é a janela de trabalho em que a reação permite espalhar e nivelar a resina com fluidez.',
  },
  {
    id: 5,
    question: 'Como garantir um acabamento espelhado e vitrificado com espessura uniforme (ex: 2mm a 3mm) sem ondulações?',
    options: [
      { label: 'A', text: 'Espalhar a resina com Rodo Dentado de Alumínio calibrado na espessura desejada e permitir o autonivelamento fluido.', isCorrect: true },
      { label: 'B', text: 'Espátula de plástico flexível pressionando com força máxima contra o contrapiso.', isCorrect: false },
      { label: 'C', text: 'Rolo de espuma fina esfregando em movimentos circulares.', isCorrect: false },
      { label: 'D', text: 'Soprar a resina quente com secador de cabelo doméstico.', isCorrect: false },
    ],
    explanation: 'O Rodo Dentado garante a distribuição da quantidade exata de resina por m² para o autonivelamento espelhado.',
  },
  {
    id: 6,
    question: 'Qual é o limite máximo de umidade residual aceitável no contrapiso de concreto antes da aplicação do epóxi?',
    options: [
      { label: 'A', text: 'No máximo 4% de umidade residual (acima disso há risco de descolamento e bolhas de vapor em pressão osmótica).', isCorrect: true },
      { label: 'B', text: 'Até 50% de umidade residual no concreto.', isCorrect: false },
      { label: 'C', text: 'Até 90% de umidade residual (o epóxi reage melhor em superfícies molhadas).', isCorrect: false },
      { label: 'D', text: 'Não existe limite de umidade para resinas autonivelantes.', isCorrect: false },
    ],
    explanation: 'Umidade superior a 4% no contrapiso gera pressão osmótica negativa, provocando bolhas e descolamento da camada epóxi.',
  },
  {
    id: 7,
    question: 'Qual é o tempo e rotação recomendados para a homogeneização da Resina (A) com o Catalisador (B) usando hélice misturadora?',
    options: [
      { label: 'A', text: '3 a 5 minutos em baixa rotação (300 a 500 RPM), raspando o fundo e as laterais do balde.', isCorrect: true },
      { label: 'B', text: '30 segundos em altíssima rotação (3000 RPM) para injetar ar na mistura.', isCorrect: false },
      { label: 'C', text: 'Agitar a lata manualmente por 5 segundos com um sarrafo de madeira.', isCorrect: false },
      { label: 'D', text: 'Deixar os componentes descansarem no balde sem misturar.', isCorrect: false },
    ],
    explanation: 'A baixa rotação por 3 a 5 minutos assegura a reação estequiométrica completa sem incorporar microbolhas excessivas.',
  },
  {
    id: 8,
    question: 'Qual é a função primária da camada de Primer Epóxi aplicada antes da camada autonivelante?',
    options: [
      { label: 'A', text: 'Selar os poros do substrato, bloquear a subida de bolhas de ar e promover a ancoragem química.', isCorrect: true },
      { label: 'B', text: 'Dar a cor final brilhante do piso sem precisar de outra camada.', isCorrect: false },
      { label: 'C', text: 'Substituir o contrapiso de cimento e tapar buracos de 10 cm.', isCorrect: false },
      { label: 'D', text: 'Servir apenas como desmoldante para remover o epóxi depois.', isCorrect: false },
    ],
    explanation: 'O primer penetra nos capilares do concreto, bloqueando o ar retido e criando a ponte de aderência indispensável.',
  },
  {
    id: 9,
    question: 'Para que serve o Sapato de Prego durante a aplicação da camada autonivelante?',
    options: [
      { label: 'A', text: 'Permitir que o aplicador caminhe sobre a resina fresca sem criar pegadas nem deformar a camada em nivelamento.', isCorrect: true },
      { label: 'B', text: 'Quebrar o piso antigo e furar os azulejos soltos.', isCorrect: false },
      { label: 'C', text: 'Aumentar a aderência do sapato do aplicador na escada.', isCorrect: false },
      { label: 'D', text: 'Lixar a resina enquanto ela endurece.', isCorrect: false },
    ],
    explanation: 'Os pregos finos entram na resina líquida tocando apenas o contrapiso, permitindo a recomposição autonivelante imediata.',
  },
  {
    id: 10,
    question: 'Como são obtidos os efeitos marmorizados, metalizados ou 3D no porcelanato líquido?',
    options: [
      { label: 'A', text: 'Adicionando pigmentos metálicos em pó (mica/pérola) com técnica de dispersão ou adesivo vinílico de alta resolução selado por verniz transparente.', isCorrect: true },
      { label: 'B', text: 'Pintando o piso curado com lápis de cor comum e esmalte de unha.', isCorrect: false },
      { label: 'C', text: 'Jogando tinta guache diluída em água sobre a resina seca.', isCorrect: false },
      { label: 'D', text: 'Misturando areia de construção grossa sem peneirar.', isCorrect: false },
    ],
    explanation: 'Os efeitos visuais nobres resultam da dispersão de pigmentos metálicos orientados por solventes ou da vitrificação de adesivos vinílicos 3D.',
  },
  {
    id: 11,
    question: 'Qual a faixa de temperatura ambiente ideal para a aplicação da resina epóxi?',
    options: [
      { label: 'A', text: 'Entre 18°C e 30°C (temperaturas baixas retardam a cura e muito altas reduzem drasticamente o Pot Life).', isCorrect: true },
      { label: 'B', text: 'Abaixo de 5°C para congelar a resina rapidamente.', isCorrect: false },
      { label: 'C', text: 'Acima de 60°C sob maçarico direto durante a aplicação.', isCorrect: false },
      { label: 'D', text: 'A temperatura não influencia o tempo de reação dos polímeros.', isCorrect: false },
    ],
    explanation: 'A reatividade epóxi é altamente sensível à temperatura ambiente; a faixa de 18°C a 30°C garante o equilíbrio entre cura e trabalhabilidade.',
  },
  {
    id: 12,
    question: 'Quanto tempo leva, em média, a cura ao toque (tráfego leve) e a cura química total (resistência mecânica e química máxima)?',
    options: [
      { label: 'A', text: 'Cura ao toque em 24h; Cura química total em 7 dias.', isCorrect: true },
      { label: 'B', text: 'Cura ao toque em 10 minutos; Cura total em 1 hora.', isCorrect: false },
      { label: 'C', text: 'Cura ao toque em 30 dias; Cura total em 1 ano.', isCorrect: false },
      { label: 'D', text: 'O epóxi seca instantaneamente ao entrar em contato com o ar.', isCorrect: false },
    ],
    explanation: 'Embora o piso admita pisadas leves após 24 horas, a reticulação polimérica máxima é atingida aos 7 dias.',
  },
  {
    id: 13,
    question: 'O que deve ser feito com as juntas de dilatação existentes no contrapiso antes de aplicar o porcelanato líquido?',
    options: [
      { label: 'A', text: 'Tratar e preencher com selante flexível de poliuretano (PU) para respeitar a movimentação e evitar trincas.', isCorrect: true },
      { label: 'B', text: 'Cobrir com resina rígida sem nenhum tratamento prévio.', isCorrect: false },
      { label: 'C', text: 'Preencher com gesso rápido ou massa de parede.', isCorrect: false },
      { label: 'D', text: 'Ignorar as juntas pois o epóxi absorve flexões de metros sem trincar.', isCorrect: false },
    ],
    explanation: 'A movimentação térmica da estrutura exige que as juntas sejam devidamente tratadas com selante flexível de PU para não trincar a resina.',
  },
  {
    id: 14,
    question: 'Como devem ser limpos o rodo dentado, a hélice misturadora e o rolo fura-bolhas logo após a aplicação?',
    options: [
      { label: 'A', text: 'Limpar imediatamente com solvente específico (solvente epóxi ou diluente de PU) antes da gelificação da resina.', isCorrect: true },
      { label: 'B', text: 'Deixar a resina secar totalmente nas ferramentas para lavar com água mineral depois.', isCorrect: false },
      { label: 'C', text: 'Lavar com sabão em pó e deixar secar ao sol.', isCorrect: false },
      { label: 'D', text: 'Não é necessário limpar ferramentas de epóxi.', isCorrect: false },
    ],
    explanation: 'Após a cura, o epóxi só pode ser removido mecanicamente; por isso as ferramentas devem ser lavadas imediatamente com solvente apropriado.',
  },
  {
    id: 15,
    question: 'Qual é o consumo médio estimado de resina epóxi autonivelante para atingir 1mm de espessura por m² de área?',
    options: [
      { label: 'A', text: 'Aproximadamente 1,0 kg a 1,1 kg de mistura (A+B) por m² para cada 1mm de espessura.', isCorrect: true },
      { label: 'B', text: '10 gramas por m² para qualquer espessura.', isCorrect: false },
      { label: 'C', text: '20 kg por m² para cada 1mm de espessura.', isCorrect: false },
      { label: 'D', text: '100 litros de resina por metro quadrado.', isCorrect: false },
    ],
    explanation: 'A densidade média da mistura epóxi autonivelante é de ~1,05 g/cm³, totalizando ~1,05 kg por m² a cada 1 milímetro de altura.',
  },
];

// =============================================================================
// SINTETIZADOR DE ÁUDIO AMBIENTE E SFX COM WEB AUDIO API
// =============================================================================
class CutsceneAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private noiseNode: AudioNode | null = null;
  private activeOscillators: OscillatorNode[] = [];
  private isMuted: boolean = false;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopAll();
    }
  }

  // AUDIO_MASTER_KILL_ALL: Encerra 100% de todos os canais de áudio ativos
  public stopAll() {
    if (this.noiseNode) {
      try { (this.noiseNode as AudioBufferSourceNode).stop(); } catch {}
      this.noiseNode = null;
    }
    this.activeOscillators.forEach((osc) => {
      try { osc.stop(); } catch {}
    });
    this.activeOscillators = [];
  }

  public playSceneCategory(category: CutsceneSceneData['soundCategory']) {
    this.stopAll();
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    if (category === 'storm') {
      // Noise de chuva + acorde de piano melancólico C menor (C3, Eb3, G3)
      this.playPinkNoise(0.08, 600);
      this.playChords([130.81, 155.56, 196.0], 'sine', 0.05);
    } else if (category === 'car') {
      // Barulho suave de motor / wipers + piano suave
      this.playPinkNoise(0.05, 300);
      this.playChords([146.83, 174.61, 220.0], 'sine', 0.04);
    } else if (category === 'fireplace') {
      // Estalar suave + melodia de piano calorosa F maior / C maior
      this.playPinkNoise(0.03, 1200);
      this.playChords([261.63, 329.63, 392.0], 'triangle', 0.07);
    } else if (category === 'shower') {
      // Som de água fervilhando / banho
      this.playPinkNoise(0.07, 1800);
      this.playChords([293.66, 369.99, 440.0], 'triangle', 0.06);
    } else if (category === 'office') {
      // Acorde alegre de início de jornada RPG / Matrícula
      this.playArpeggio([261.63, 329.63, 392.0, 523.25], 0.08);
    }
  }

  public playAdvanceClickSFX() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch {}
  }

  private playPinkNoise(volume: number, cutoff: number) {
    if (!this.ctx) return;
    try {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.15;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start();
      this.noiseNode = noise;
    } catch {}
  }

  private playChords(freqs: number[], type: OscillatorType, volume: number) {
    if (!this.ctx) return;
    freqs.forEach((freq) => {
      try {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime);
        gain.gain.setValueAtTime(volume, this.ctx!.currentTime);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start();
        this.activeOscillators.push(osc);
      } catch {}
    });
  }

  private playArpeggio(freqs: number[], volume: number) {
    if (!this.ctx) return;
    freqs.forEach((freq, idx) => {
      try {
        const startTime = this.ctx!.currentTime + idx * 0.12;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.3);
        this.activeOscillators.push(osc);
      } catch {}
    });
  }
}

const audioSynth = new CutsceneAudioSynthesizer();

export const ToadCutsceneModal: React.FC<ToadCutsceneModalProps> = ({ onAcceptLoan }) => {
  const [frameId, setFrameId] = useState<CutsceneFrameId>('frame_1_a_queda');
  const [beatIdx, setBeatIdx] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // States do Quiz
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  const currentScene = CUTSCENE_SCENES[frameId] || CUTSCENE_SCENES.frame_1_a_queda;
  const activeBeats = currentScene.beats || [];
  const currentBeat = activeBeats[Math.min(beatIdx, activeBeats.length - 1)] || activeBeats[0];
  const isLastBeatOfFrame = beatIdx >= activeBeats.length - 1;

  // Ordem Cronológica das 7 Cenas da Cutscene + Exame Teórico Final
  const frameOrder: CutsceneFrameId[] = [
    'frame_1_a_queda',
    'frame_2_o_reconhecimento',
    'frame_3_o_resgate',
    'frame_4_a_viagem',
    'frame_5_a_ideia',
    'frame_6_o_dia_da_mudanca',
    'frame_7_a_matricula',
    'frame_8_theoretical_quiz',
  ];

  // Efeito Máquina de Escrever (Typewriter) suave
  useEffect(() => {
    if (frameId === 'frame_8_theoretical_quiz') return;

    let charIndex = 0;
    const fullText = currentBeat.text;
    setDisplayedText('');
    setIsTyping(true);

    const timer = window.setInterval(() => {
      charIndex += 2;
      if (charIndex < fullText.length) {
        setDisplayedText(fullText.slice(0, charIndex));
      } else {
        setDisplayedText(fullText);
        setIsTyping(false);
        window.clearInterval(timer);
      }
    }, 14);

    return () => {
      window.clearInterval(timer);
    };
  }, [frameId, beatIdx, currentBeat]);

  // Efeito Sonoro ao mudar de Cena (AUDIO_MASTER_KILL_ALL na chegada ao Exame Teórico)
  useEffect(() => {
    if (frameId === 'frame_8_theoretical_quiz') {
      audioSynth.stopAll();
    } else {
      audioSynth.playSceneCategory(currentScene.soundCategory);
    }
    setImageLoaded(false);
  }, [frameId, currentScene.soundCategory]);

  useEffect(() => {
    return () => {
      audioSynth.stopAll();
    };
  }, []);

  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    audioSynth.setMuted(nextMute);
  };

  const handleDialogueBoxClick = () => {
    audioSynth.playAdvanceClickSFX();
    if (isTyping) {
      setDisplayedText(currentBeat.text);
      setIsTyping(false);
    } else if (!isLastBeatOfFrame) {
      setBeatIdx((prev) => prev + 1);
    }
  };

  const handleNextBeat = () => {
    audioSynth.playAdvanceClickSFX();
    if (!isLastBeatOfFrame) {
      setBeatIdx((prev) => prev + 1);
    }
  };

  const handlePrevBeat = () => {
    audioSynth.playAdvanceClickSFX();
    if (beatIdx > 0) {
      setBeatIdx((prev) => prev - 1);
    }
  };

  const handleAdvanceToNextFrame = () => {
    audioSynth.playAdvanceClickSFX();
    const currentIdx = frameOrder.indexOf(frameId);
    if (currentIdx < frameOrder.length - 1) {
      const nextFrame = frameOrder[currentIdx + 1];
      setFrameId(nextFrame);
      setBeatIdx(0);
      if (nextFrame === 'frame_8_theoretical_quiz') {
        audioSynth.stopAll();
      }
    }
  };

  // Submissão do Quiz Técnico
  const handleSelectQuizOption = (questionId: number, optionIdx: number) => {
    audioSynth.playAdvanceClickSFX();
    setQuizAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitQuiz = () => {
    audioSynth.playAdvanceClickSFX();
    let score = 0;
    QUIZ_QUESTIONS.forEach((q) => {
      const selectedIdx = quizAnswers[q.id];
      if (selectedIdx !== undefined && q.options[selectedIdx]?.isCorrect) {
        score += 1;
      }
    });

    setQuizScore(score);
    if (score === QUIZ_QUESTIONS.length) {
      setQuizFeedback('🎉 FANTÁSTICO! PAULÃO ACERTOU 100% DA PROVA TEÓRICA E FOI APROVADO COM LOUVOR!');
    } else if (score >= 11) {
      setQuizFeedback(`👍 APROVADO! Paulão acertou ${score} de ${QUIZ_QUESTIONS.length} perguntas!`);
    } else {
      setQuizFeedback(`⚠️ Paulão acertou ${score} de ${QUIZ_QUESTIONS.length}. Revise os conceitos!`);
    }
  };

  const handleStartPracticalLab3D = () => {
    audioSynth.stopAll();
    if (isFadingOut) return;
    setIsFadingOut(true);
    window.setTimeout(() => {
      onAcceptLoan();
    }, 700);
  };

  return (
    <div
      data-testid="toad-cutscene-modal"
      className={`fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/98 pointer-events-auto select-none transition-opacity duration-700 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative w-full max-w-5xl h-[92vh] bg-slate-950 border-2 border-amber-400/80 rounded-2xl shadow-[0_32px_90px_rgba(0,0,0,0.98)] overflow-hidden flex flex-col justify-between">
        {/* IMAGEM DE FUNDO CINEMATOGRÁFICA DE ALTA QUALIDADE */}
        <div className="absolute inset-0 w-full h-full z-0 overflow-hidden bg-slate-950">
          <img
            src={currentScene.imageSrc}
            alt={currentScene.title}
            onLoad={() => setImageLoaded(true)}
            onError={(e) => {
              if (currentScene.fallbackImageSrc && e.currentTarget.src !== currentScene.fallbackImageSrc) {
                e.currentTarget.src = currentScene.fallbackImageSrc;
              }
            }}
            className={`w-full h-full object-cover object-center transition-all duration-700 ${
              imageLoaded ? 'scale-100 opacity-100' : 'scale-105 opacity-40 blur-sm'
            }`}
          />
          {/* Overlay gradiente escuro para legibilidade da interface */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-slate-950/60 pointer-events-none" />
        </div>

        {/* CABEÇALHO COMPACTO SUPERIOR E INDICADORES DE SFX / MÚSICA */}
        <div className="relative z-10 px-4 py-2 bg-slate-950/85 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300 font-black text-xs">
              🎬
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                  Cutscene: "O Recomeço" · {currentScene.chapterLabel}
                </span>
              </div>
              <h2 className="text-xs sm:text-sm font-black text-white">{currentScene.title}</h2>
            </div>
          </div>

          {/* INDICADORES DE ÁUDIO E BOTÃO PULAR */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-amber-300 border border-white/10 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1"
              title={isMuted ? 'Ativar Áudio' : 'Mutar Áudio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              <span className="text-[10px] hidden sm:inline">{isMuted ? 'Mudo' : 'Som On'}</span>
            </button>

            <button
              type="button"
              onClick={handleStartPracticalLab3D}
              className="px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-white/10 text-xs font-bold cursor-pointer transition-colors shadow"
            >
              Pular Cutscene
            </button>
          </div>
        </div>

        {/* EFEITO SONORO & TRILHA - EMBLEMAS AMBIENTAIS NO TOPO DA TELA */}
        <div className="relative z-10 px-4 pt-2 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-sky-400/40 text-[11px] font-semibold text-sky-200 shadow">
            <Radio className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
            <span>
              <strong>SFX:</strong> {currentScene.sfxDescription}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-purple-400/40 text-[11px] font-semibold text-purple-200 shadow">
            <Music className="w-3.5 h-3.5 text-purple-400" />
            <span>
              <strong>Trilha:</strong> {currentScene.musicDescription}
            </span>
          </div>
        </div>

        {/* OVERLAY DE DIÁLOGO COMPACTO NA BASE (HUD UNIFICADO ESTILO RPG / LEGENDA DE CINEMA) */}
        <div className="absolute inset-x-0 bottom-0 z-30 pointer-events-auto flex flex-col justify-end p-2 sm:p-3">
          {frameId !== 'frame_8_theoretical_quiz' && (
            <div
              id="dialog-box"
              data-testid="cutscene-dialogue-box"
              onClick={handleDialogueBoxClick}
              style={{
                background: 'rgba(2, 6, 23, 0.92)',
                backdropFilter: 'blur(8px)',
              }}
              className={`w-[calc(100%-12px)] sm:w-[calc(100%-32px)] mx-auto mb-1.5 p-3 sm:px-5 border ${
                currentBeat.actor === 'paulao'
                  ? 'border-amber-400/60 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                  : currentBeat.actor === 'juninho'
                    ? 'border-sky-400/60 shadow-[0_0_20px_rgba(56,189,248,0.2)]'
                    : currentBeat.actor === 'atendente'
                      ? 'border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                      : 'border-purple-400/60 shadow-[0_0_20px_rgba(168,85,247,0.2)]'
              } rounded-xl shadow-[0_16px_50px_rgba(0,0,0,0.95)] flex flex-col sm:flex-row items-start sm:items-center gap-3 text-slate-100 z-40 cursor-pointer transition-all hover:bg-slate-950/96`}
            >
              {/* ÍCONE OU AVATAR DO PERSONAGEM (SPEAKER AVATAR) */}
              <div
                id="speaker-avatar"
                className="flex items-center gap-2 shrink-0 font-bold min-w-[110px] text-sm"
              >
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-black uppercase tracking-wider ${
                    currentBeat.actor === 'paulao'
                      ? 'bg-amber-500/25 text-amber-300 border border-amber-500/50'
                      : currentBeat.actor === 'juninho'
                        ? 'bg-sky-400/25 text-sky-300 border border-sky-400/50'
                        : currentBeat.actor === 'atendente'
                          ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/50'
                          : 'bg-purple-500/25 text-purple-300 border border-purple-500/50'
                  }`}
                >
                  {currentBeat.speaker}:
                </span>
                {currentBeat.stageDirection && (
                  <span className="text-[10px] text-slate-400 italic hidden lg:inline max-w-[130px] truncate">
                    ({currentBeat.stageDirection})
                  </span>
                )}
              </div>

              {/* TEXTO DA FALA (SPEAKER TEXT) */}
              <div
                id="speaker-text"
                className="text-xs sm:text-sm text-slate-100 leading-relaxed font-medium flex-1"
              >
                {displayedText}
                {isTyping && <span className="inline-block w-1.5 h-3 ml-1 bg-amber-400 align-middle animate-pulse" />}
              </div>

              {/* BOTÃO DE AVANÇAR DISCRETO E CONTROLES */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handlePrevBeat(); }}
                  disabled={beatIdx === 0 && frameOrder.indexOf(frameId) === 0}
                  className="px-2 py-1 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 disabled:opacity-40"
                  title="Fala anterior"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>

                {!isLastBeatOfFrame ? (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleNextBeat(); }}
                    style={{ background: '#2563eb' }}
                    className="px-3.5 py-1.5 rounded-lg text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:bg-blue-600 transition-colors shadow"
                  >
                    <span>Próxima Fala</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : frameId !== 'frame_7_a_matricula' ? (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleAdvanceToNextFrame(); }}
                    className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-lg transition-colors"
                  >
                    <span>Próxima Cena</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      audioSynth.stopAll();
                      setFrameId('frame_8_theoretical_quiz');
                      setBeatIdx(0);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-lg transition-colors"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Pagar & Exame</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ===================================================================
              QUADRO 8: EXAME TEÓRICO EM PAPEL SULFITE RÚSTICO (CANETA BIC & 15 PERGUNTAS)
             =================================================================== */}
          {frameId === 'frame_8_theoretical_quiz' && (
            <div className="relative max-w-4xl mx-auto w-full max-h-[84vh] overflow-y-auto p-2 sm:p-4 rounded-xl border-2 border-amber-950/80 bg-[#120a05] shadow-[0_30px_90px_rgba(0,0,0,0.98)]">
              {/* ESTILOS DE ANIMAÇÃO DE TRAÇOS DE CANETA BIC FEITOS À MÃO */}
              <style>{`
                @keyframes drawHandwrittenStroke1 {
                  0% {
                    stroke-dashoffset: 32;
                    stroke-dasharray: 32;
                  }
                  100% {
                    stroke-dashoffset: 0;
                    stroke-dasharray: 32;
                  }
                }
                @keyframes drawHandwrittenStroke2 {
                  0% {
                    stroke-dashoffset: 32;
                    stroke-dasharray: 32;
                  }
                  100% {
                    stroke-dashoffset: 0;
                    stroke-dasharray: 32;
                  }
                }
              `}</style>

              {/* PAPEL SULFITE RÚSTICO COM CURSOR DA CANETA BIC REAL (IMAGEM ANEXADA) */}
              <div
                style={{
                  cursor: `url('/assets/aistudio/image_1c562979.png') 10 70, url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32' fill='none'><path d='M3 29 L7 25 L24 8 C25.5 6.5 27.5 8.5 26 10 L9 27 L3 29 Z' fill='%231d4ed8' stroke='%230f172a' stroke-width='1.5'/><path d='M3 29 L8 28 L5 25 Z' fill='%23eab308'/><circle cx='2' cy='30' r='1.5' fill='%230d3880'/></svg>") 2 30, crosshair`,
                }}
                className="relative bg-[#f0e6d2] text-slate-900 border-2 border-[#8c7453] rounded-sm p-4 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.85),inset_0_0_60px_rgba(150,110,60,0.3)] font-serif space-y-5 select-text overflow-hidden"
              >
                {/* Textura Rústica de Linhas de Pauta de Prova Escolar */}
                <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#94a3b8_1px,transparent_1px)] [background-size:100%_28px] pointer-events-none opacity-25" />

                {/* ETIQUETA COM FOTO DA CANETA BIC */}
                <div className="absolute top-3 right-4 sm:right-6 flex items-center gap-2 bg-[#e2d6be] border border-[#8c7453] px-3 py-1 rounded-md shadow-sm z-20 pointer-events-none">
                  <img
                    src="/assets/aistudio/image_1c562979.png"
                    alt="Caneta BIC®"
                    className="w-4 h-8 object-contain transform -rotate-45"
                  />
                  <span className="text-[10px] font-sans font-black uppercase tracking-wider text-[#0d3880]">
                    Caneta BIC® Cristal · Assinale com o "X" Feito à Mão
                  </span>
                </div>

                {/* CABEÇALHO DA AVALIAÇÃO TÉCNICA */}
                <div className="border-b-2 border-slate-800 pb-4 relative z-10 space-y-2 font-sans">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-md bg-amber-600 border border-amber-800 flex items-center justify-center font-black text-slate-950 text-xl shadow">
                      P
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase">
                        CERTIFICAÇÃO PRÁTICA · APLICADOR DE RESINA 3D
                      </h2>
                      <p className="text-xs font-bold text-amber-900">
                        Avaliação Técnica de Campo: Porcelanato Líquido 3D &amp; Resinas Epóxi
                      </p>
                    </div>
                  </div>

                  {/* FICHA DO ALUNO / GABARITO ASSINALADO A CANETA */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-[#e5d9c2] border border-[#b39e82] rounded-md p-2.5 text-[11px] font-medium text-slate-900 mt-2">
                    <div className="sm:col-span-2">
                      <span className="text-[9px] text-slate-600 uppercase font-bold block">Nome Completo do Candidato:</span>
                      <strong className="text-[#0d3880] font-bold font-mono text-xs">Paulo Roberto da Silva Júnior</strong>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-600 uppercase font-bold block">Matrícula:</span>
                      <span className="font-mono text-slate-800 font-bold">2026-BROS-015</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-600 uppercase font-bold block">Progresso do Exame:</span>
                      <span className="font-mono font-black text-[#0d3880]">
                        {Object.keys(quizAnswers).length} / {QUIZ_QUESTIONS.length}
                      </span>
                    </div>
                  </div>

                  {/* CARIMBO DE NOTA DO PROFESSOR (QUANDO CORRIGIDO) */}
                  {quizScore !== null && (
                    <div className="mt-3 p-3 rounded-md bg-[#eef2ff] border-2 border-[#0d3880] text-[#0d3880] flex items-center justify-between shadow-inner z-30">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full border-2 border-[#0d3880] flex items-center justify-center font-black text-sm text-[#0d3880] transform -rotate-6">
                          BIC®
                        </div>
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-widest block text-blue-900">
                            PROVA CORRIGIDA A CANETA PELO PROFESSOR
                          </span>
                          <h4 className="text-sm font-black text-[#0d3880]">
                            NÚMERO DE ACERTOS: {quizScore} / {QUIZ_QUESTIONS.length} (
                            {Math.round((quizScore / QUIZ_QUESTIONS.length) * 100)}%)
                          </h4>
                          <p className="text-xs font-semibold text-slate-700">{quizFeedback}</p>
                        </div>
                      </div>

                      {quizScore >= 11 ? (
                        <span className="px-3 py-1.5 rounded bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow transform rotate-3">
                          ✓ APROVADO
                        </span>
                      ) : (
                        <span className="px-3 py-1.5 rounded bg-amber-700 text-white font-black text-xs uppercase tracking-wider shadow transform -rotate-3">
                          ⚠ REVISAR CONCEITOS
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* INSTRUÇÃO TÉCNICA */}
                <div className="relative z-10 text-xs text-slate-800 italic bg-[#e5d9c2]/80 p-2.5 rounded border border-[#b39e82] font-sans">
                  <strong>Instruções do Exame:</strong> Mova o cursor de caneta BIC® e clique no quadrado da alternativa escolhida. A caneta fará a animação orgânica do traço de <strong>"X" feito à mão</strong>. É necessário acertar no mínimo 11 questões para aprovação.
                </div>

                {/* LISTA DE 15 QUESTÕES DA FOLHA SULFITE RÚSTICA */}
                <div className="space-y-4 relative z-10 max-h-[380px] overflow-y-auto pr-2 font-sans">
                  {QUIZ_QUESTIONS.map((q, qIdx) => {
                    const selectedOptIdx = quizAnswers[q.id];
                    return (
                      <div
                        key={q.id}
                        className="p-3.5 bg-[#fbf6ea] border border-[#c7b89f] rounded-md space-y-2 shadow-sm hover:border-[#0d3880] transition-all"
                      >
                        <div className="flex items-start gap-2 text-xs font-bold text-slate-900">
                          <span className="w-5 h-5 rounded bg-slate-900 text-white flex items-center justify-center font-mono text-[10px] shrink-0 mt-0.5">
                            {qIdx + 1}
                          </span>
                          <span className="flex-1 leading-snug">{q.question}</span>
                        </div>

                        {/* OPÇÕES COM QUADRADOS EM BRANCO E ANIMAÇÃO DE X IRREGULAR QUE SOBRESSAI DO QUADRADO */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = selectedOptIdx === optIdx;
                            // 6 variações dinâmicas de traços irregulares de caneta BIC que se sobressaem do quadrado
                            const handwrittenOvershootVariants = [
                              {
                                d1: "M -2.8 -2.2 C 4.5 5.8, 14.8 15.2, 26.8 25.8",
                                d2: "M 25.8 -2.5 C 18.2 6.5, 7.8 16.2, -2.8 25.2",
                                rotation: -4,
                              },
                              {
                                d1: "M -1.8 -1.5 C 5.8 6.2, 16.5 16.8, 25.8 25.2",
                                d2: "M 26.8 -2.8 C 19.5 5.8, 8.2 16.8, -2.2 26.2",
                                rotation: 5,
                              },
                              {
                                d1: "M -2.8 -2.8 C 4.2 4.8, 15.8 15.8, 26.8 26.5",
                                d2: "M 25.2 -1.8 C 17.5 6.2, 6.8 17.2, -1.8 25.8",
                                rotation: -6,
                              },
                              {
                                d1: "M -3.2 -1.8 C 3.8 5.2, 16.2 16.5, 27.2 25.5",
                                d2: "M 24.8 -3.2 C 18.5 4.8, 7.2 15.5, -2.2 24.8",
                                rotation: 3,
                              },
                              {
                                d1: "M -2.0 -2.5 C 5.2 5.5, 15.2 15.2, 25.8 26.2",
                                d2: "M 26.2 -2.0 C 18.8 5.2, 8.5 15.8, -2.5 25.5",
                                rotation: -3,
                              },
                              {
                                d1: "M -2.2 -2.2 C 4.8 4.8, 16.8 16.8, 26.2 26.2",
                                d2: "M 25.5 -2.5 C 17.8 5.8, 7.5 16.2, -3.0 25.8",
                                rotation: 6,
                              },
                            ];
                            const variant = handwrittenOvershootVariants[(q.id * 3 + optIdx) % handwrittenOvershootVariants.length];

                            return (
                              <button
                                key={opt.label}
                                type="button"
                                onClick={() => handleSelectQuizOption(q.id, optIdx)}
                                className={`group p-2.5 rounded-md text-left text-xs transition-all flex items-center gap-2.5 border cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#e3ecfa] border-2 border-[#0d3880] text-[#082b66] font-bold shadow-md'
                                    : 'bg-white hover:bg-[#f0e4cc] text-slate-800 border-[#c5b79e] hover:border-[#0d3880]'
                                }`}
                              >
                                {/* QUADRADO EM BRANCO (OVERFLOW VISIBLE PARA O X EXTRAPOLAR A BORDA) */}
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-extrabold font-mono text-xs text-slate-800">
                                    {opt.label})
                                  </span>
                                  <div className="w-7 h-7 rounded-none border-2 border-slate-700 bg-white flex items-center justify-center relative shadow-inner overflow-visible transition-all group-hover:border-[#0d3880]">
                                    {isSelected ? (
                                      <svg
                                        className="w-7 h-7 text-[#082b66] overflow-visible filter drop-shadow-[0_1px_1px_rgba(13,56,128,0.4)]"
                                        style={{ transform: `rotate(${variant.rotation}deg)` }}
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3.4"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      >
                                        <path
                                          d={variant.d1}
                                          style={{
                                            animation: 'drawHandwrittenStroke1 0.18s ease-out forwards',
                                          }}
                                        />
                                        <path
                                          d={variant.d2}
                                          style={{
                                            animation: 'drawHandwrittenStroke2 0.18s ease-out 0.12s forwards',
                                          }}
                                        />
                                      </svg>
                                    ) : (
                                      /* ANIMAÇÃO DE PREVIEW ORGÂNICO AO PASSAR O MOUSE (HOVER) */
                                      <svg
                                        className="w-7 h-7 text-[#0d3880]/30 opacity-0 group-hover:opacity-100 transition-opacity duration-150 overflow-visible"
                                        style={{ transform: `rotate(${variant.rotation}deg)` }}
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      >
                                        <path d={variant.d1} />
                                        <path d={variant.d2} />
                                      </svg>
                                    )}
                                  </div>
                                </div>

                                <span className="flex-1 text-[11px] leading-snug">{opt.text}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* EXPLICATIVO SE A PROVA JÁ FOI CORRIGIDA */}
                        {quizScore !== null && selectedOptIdx !== undefined && (
                          <div
                            className={`p-2 rounded text-[11px] font-semibold flex items-center gap-2 mt-1 ${
                              q.options[selectedOptIdx]?.isCorrect
                                ? 'bg-emerald-100 text-emerald-950 border border-emerald-400'
                                : 'bg-rose-100 text-rose-950 border border-rose-400'
                            }`}
                          >
                            <span>
                              {q.options[selectedOptIdx]?.isCorrect ? '✓ Correto:' : '✗ Errado:'} {q.explanation}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* BOTÕES DA FOLHA SULFITE RÚSTICA */}
                <div className="pt-3 border-t-2 border-slate-800 flex items-center justify-between gap-3 relative z-10 font-sans">
                  {quizScore === null ? (
                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      disabled={Object.keys(quizAnswers).length < QUIZ_QUESTIONS.length}
                      className={`w-full py-3.5 rounded-md font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all ${
                        Object.keys(quizAnswers).length < QUIZ_QUESTIONS.length
                          ? 'bg-slate-300 text-slate-600 border border-slate-400 cursor-not-allowed'
                          : 'bg-[#0d3880] hover:bg-[#082b66] text-white cursor-pointer shadow-blue-900/30'
                      }`}
                    >
                      <PenTool className="w-4 h-4" />
                      <span>
                        [ CORRIGIR PROVA ASSINALADA COM CANETA BIC ({Object.keys(quizAnswers).length}/15 RESPOSTAS) ]
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStartPracticalLab3D}
                      className="w-full py-3.5 rounded-md bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_10px_35px_rgba(16,185,129,0.4)] cursor-pointer"
                    >
                      <Award className="w-5 h-5" />
                      <span>[ CONCLUIR AVALIAÇÃO E IR PARA O PRIMEIRO CONTRATO 3D ]</span>
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PAINEL INFERIOR DE RESUMO FINANCEIRO DA ALIANÇA */}
          <div className="max-w-4xl mx-auto w-full grid grid-cols-3 gap-2 bg-slate-950/85 backdrop-blur-md border border-white/10 rounded-xl p-2.5 text-center text-xs mt-2">
            <div>
              <div className="text-[9px] font-bold uppercase text-slate-400">Empréstimo Amigo (Juninho)</div>
              <div className="text-xs font-black text-emerald-400 tabular-nums">
                + {formatCurrencyBRL(TOAD_LOAN_PRINCIPAL)}
              </div>
            </div>
            <div className="border-x border-white/10 px-2">
              <div className="text-[9px] font-bold uppercase text-slate-400">Dívida de Aliança</div>
              <div className="text-xs font-black text-rose-400 tabular-nums">
                {formatCurrencyBRL(TOAD_INITIAL_DEBT)}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-bold uppercase text-slate-400">Destino Inicial</div>
              <div className="text-[11px] font-black text-amber-300">Kit &amp; Obras Reais</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
