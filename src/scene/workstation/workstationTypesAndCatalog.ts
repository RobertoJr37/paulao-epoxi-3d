import type * as THREE from 'three';
import {
  BUCKET_DROP_OFFSET_DISTANCE,
  BUCKET_PICKUP_RADIUS,
} from '../paulao';
import { STRICT_INTERACT_REACH_M } from '../../utils/dualHandSystem';
import {
  MIXER_CARDBOARD_TOP_LOCAL_Y,
  MIXER_SUPPORT_STATION_LAYOUT,
} from '../jobsiteLogistics3D';

export const DEFAULT_MISTURADOR_GLB_URL = '';
export const DEFAULT_VAPO_GLB_URL = '';
export const DEFAULT_TOOLBOX_GLB_URL = '';

export type StationItemId =
  | 'toolbox'
  | 'aspirador'
  | 'balde_resina'
  | 'mixing_bucket'
  | 'bucket_2'
  | 'catalyst_bottle'
  | 'drill_mixer'
  | 'rodo_dentado'
  | 'rodo_nivelador'
  | 'rolo_quebra_bolhas'
  | 'escada'
  | 'desempenadeira'
  | 'espatula_acabamento'
  | 'misturador_espiral'
  | 'soprador_termico'
  | 'laser_meter'
  | 'manual_tape'
  | 'orbital_sander'
  | 'spirit_level'
  | 'rubber_mallet'
  | 'degreaser_bottle'
  | 'primer_gallon'
  | 'primer_putty'
  | 'pressure_washer'
  | 'spiked_shoes'
  | 'knee_pads'
  | 'workbench'
  | 'jobsite_radio'
  | 'digital_scale'
  | 'pallet_gallons'
  | 'estilete'
  | 'arch_door'
  | 'arch_window'
  | 'arch_window_left'
  | 'arch_window_right'
  | 'arch_door_delivery'
  | 'arch_empty_delivery_box'
  | 'trash_bag_200l'
  | 'masking_tape'
  // #region Rolo de Primer Anti-Gota (12º Item da Caixa)
  | 'rolo_primer';
  // #endregion

export type ArchTargetItemId =
  | 'arch_door'
  | 'arch_window'
  | 'arch_window_left'
  | 'arch_window_right'
  | 'arch_door_delivery'
  | 'arch_empty_delivery_box'
  | 'trash_bag_200l';

export interface ExternalArchCandidate {
  id: ArchTargetItemId;
  worldPos: THREE.Vector3;
  dist: number;
  ringRadius: number;
  label: string;
  shortLabel: string;
  actionHint: string;
}

export interface ExternalArchTargetProvider {
  getArchCandidates: (playerPos: THREE.Vector3, maxRadius: number) => ExternalArchCandidate[];
  interactWithArchTarget: (id: ArchTargetItemId) => boolean;
  raycastArchTarget: (raycaster: THREE.Raycaster) => ArchTargetItemId | null;
  getArchTargetWorldPos: (id: ArchTargetItemId) => THREE.Vector3 | null;
  isCarryingDeliveryGallon: () => boolean;
  getCarriedDeliveryComponent: () => 'A' | 'B' | null;
  tryDepositDeliveryAtStation: (playerPos: THREE.Vector3) => boolean;
  isCarryingEmptyCarton?: () => boolean;
  isCarryingTiedTrashBag?: () => boolean;
  tryDepositTiedTrashBagAtDoor?: (playerPos: THREE.Vector3) => boolean;
  isWorkstationItemDiscardable?: (itemId: StationItemId) => boolean;
}

export type MixingBucketState =
  | 'vazio'
  | 'com_resina'
  | 'dosado'
  | 'transferido'
  | 'misturado_pronto';
export type DoublePottingPhase =
  | 'vazio'
  | 'dosando_a'
  | 'dosando_1'
  | 'aguardando_primeira_batida'
  | 'primeira_batida_100'
  | 'aguardando_transferencia'
  | 'transferir_balde2'
  | 'aguardando_segunda_batida'
  | 'pronto_aplicar_piso';
export type EpoxyRpmBand = 'azul' | 'verde' | 'vermelha';

export const DOSAGE_GREEN_ZONE_MIN_PCT = 65;
export const DOSAGE_GREEN_ZONE_MAX_PCT = 85;
export const DRILL_RPM_GREEN_MIN_PCT = (350 / 1200) * 100;
export const DRILL_RPM_GREEN_MAX_PCT = (850 / 1200) * 100;
export const DRILL_MIXING_DURATION_SEC = 11.0;
export const DRILL_SECOND_MIX_DURATION_SEC = 2.0;

export const VACUUM_CARRY_SPEED_MULTIPLIER = 0.85;
export const WORKBENCH_BUCKET_INTERACT_RADIUS = STRICT_INTERACT_REACH_M;
export const POT_LIFE_DURATION_SEC = 180;
export { BUCKET_DROP_OFFSET_DISTANCE, BUCKET_PICKUP_RADIUS };

export type ToolboxViewAngle = 'frente' | 'costas' | 'direita' | 'esquerda';

export interface ToolboxDiegeticInteractData {
  kind: 'drawer' | 'tool' | 'store_slot' | 'external_bracket' | 'prop';
  drawerIndex?: number;
  itemId?: StationItemId;
  label: string;
  actionHint: string;
  hoverGroup?: THREE.Object3D;
}

export interface Equipped3DItemTransform {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
}

export const TOOLBOX_COUPLED_TOOLS = [
  'rodo_nivelador',
  'rodo_dentado',
  'rolo_quebra_bolhas',
] as const;

export type ToolboxCoupledToolId = (typeof TOOLBOX_COUPLED_TOOLS)[number];

export interface ToolboxInventoryItem {
  id: StationItemId;
  name: string;
  subtitle: string;
  badge: string;
  icon: string;
  iconImg?: string;
  isExternal: boolean;
}

export interface ToolboxInventoryCategory {
  id: 'externos' | 'internos' | 'produtos' | 'ferramentas' | 'preparacao' | string;
  name: string;
  subtitle: string;
  items: ToolboxInventoryItem[];
}

export const TOOLBOX_INVENTORY_CATEGORIES: ToolboxInventoryCategory[] = [
  {
    id: 'preparacao',
    name: '📐 PREPARAÇÃO (Medição, Lixamento & Nivelamento)',
    subtitle: 'Trena a Laser, Lixadeira Orbital, Desempenadeira e Régua de Nível',
    items: [
      {
        id: 'laser_meter',
        name: 'Trena a Laser',
        subtitle: '[Clique] Medir 2 eixos (X e Z)',
        badge: '📐 PREPARAÇÃO',
        icon: '📐',
        isExternal: false,
      },
      {
        id: 'manual_tape',
        name: 'Trena Manual (5m)',
        subtitle: '[Clique / E] Travar gancho & puxar fita',
        badge: '📏 PREPARAÇÃO',
        icon: '📏',
        isExternal: false,
      },
      {
        id: 'orbital_sander',
        name: 'Lixadeira Orbital',
        subtitle: '[A] Lixar Cerâmica',
        badge: '🌀 PREPARAÇÃO',
        icon: '🌀',
        iconImg: '/assets/aistudio/lixadeira_ce37b145.png',
        isExternal: false,
      },
      {
        id: 'desempenadeira',
        name: 'Desempenadeira / Espátula',
        subtitle: '[A] Primer & Regularizar Rejuntes',
        badge: '🧱 PREPARAÇÃO',
        icon: '🧱',
        isExternal: false,
      },
      {
        id: 'spirit_level',
        name: 'Régua de Nível',
        subtitle: '[A] Sarrafear e Nivelar (1.20m)',
        badge: '📏 PREPARAÇÃO',
        icon: '📏',
        isExternal: false,
      },
      {
        id: 'rubber_mallet',
        name: 'Martelo de Borracha',
        subtitle: '[A] Teste de Percussão (Cerâmica Oca)',
        badge: '🔨 CERÂMICA',
        icon: '🔨',
        isExternal: false,
      },
      {
        id: 'degreaser_bottle',
        name: 'Desengraxante Alcalino',
        subtitle: '[A] Remover Gordura (Zero Cera/Silicone)',
        badge: '🧴 CERÂMICA',
        icon: '🧴',
        isExternal: true,
      },
      {
        id: 'primer_gallon',
        name: 'Galão de Primer Epóxi',
        subtitle: '[A] Promotor de Aderência Epóxi',
        badge: '🧪 PREPARAÇÃO',
        icon: '🧪',
        isExternal: true,
      },
      {
        id: 'primer_putty',
        name: 'Massa Epóxi Niveladora',
        subtitle: '[A] Corrigir Buracos, Trincas e Placas Ocas',
        badge: '🧱 PREPARAÇÃO',
        icon: '🪣',
        isExternal: true,
      },
      // #region Rolo de Primer Anti-Gota (12º Item da Caixa)
      {
        id: 'rolo_primer',
        name: 'Rolo Epóxi Anti-Gota (23cm)',
        subtitle: '[A / X] Aplicar Selador/Primer Sem Respingos',
        badge: '🖌️ PRIMER',
        icon: '🖌️',
        isExternal: false,
      },
      // #endregion
      {
        id: 'pressure_washer',
        name: 'Lavadora Alta Pressão (Vapo)',
        subtitle: '[A] Lavar Cerâmica e Rejuntes',
        badge: '💦 CERÂMICA',
        icon: '💦',
        isExternal: true,
      },
    ],
  },
  {
    id: 'ferramentas',
    name: '🛠️ FERRAMENTAS OPERACIONAIS & EPI',
    subtitle: 'Sapato Prego, Joelheira, 1º Rodo Nivelador, 2º Rodo Dentado, 3º Rolo Fura-Bolhas',
    items: [
      {
        id: 'spiked_shoes',
        name: 'Sapato Prego',
        subtitle: 'EPI • Pisar na resina fresca',
        badge: '🥾 EPI',
        icon: '🥾',
        isExternal: false,
      },
      {
        id: 'knee_pads',
        name: 'Joelheira em Gel',
        subtitle: 'EPI • Resistência ajoelhado',
        badge: '🦵 EPI',
        icon: '🦵',
        isExternal: false,
      },
      {
        id: 'rodo_nivelador',
        name: 'Rodo Nivelador',
        subtitle: '1º Passo • Espalhamento liso [A]',
        badge: '📏 1º PASSO',
        icon: '📏',
        isExternal: true,
      },
      {
        id: 'rodo_dentado',
        name: 'Rodo Dentado',
        subtitle: '2º Passo • Calibração 2mm [A]',
        badge: '🦷 2º PASSO',
        icon: '🦷',
        isExternal: true,
      },
      {
        id: 'rolo_quebra_bolhas',
        name: 'Rolo Fura-Bolhas',
        subtitle: '3º Passo • Eliminar bolhas [A]',
        badge: '🪡 3º PASSO',
        icon: '🪡',
        isExternal: true,
      },
      {
        id: 'drill_mixer',
        name: 'Misturador Mecânico',
        subtitle: '[E] Homogeneização A+B',
        badge: '🛠️ MISTURA',
        icon: '🌀',
        isExternal: false,
      },
      {
        id: 'soprador_termico',
        name: 'Soprador Térmico',
        subtitle: '[A] Varredura térmica final',
        badge: '🔥 ACABAMENTO',
        icon: '🔥',
        isExternal: false,
      },
    ],
  },
];

export interface StationItemHudMeta {
  id: StationItemId;
  label: string;
  shortLabel: string;
  actionHint: string;
  accentColor: string;
  category?: 'produto' | 'ferramenta' | 'preparacao';
  categoryBadge?: string;
}

export const STATION_ITEM_HUD_META: Record<StationItemId, StationItemHudMeta> = {
  balde_resina: {
    id: 'balde_resina',
    label: 'Galão Comp. A (Resina Epóxi 2:1)',
    shortLabel: 'Galão A',
    actionHint: '[X / E] Despejar na Balança | [P] Devolver à Bancada',
    accentColor: '#3b82f6',
    category: 'produto',
    categoryBadge: '🧪 PRODUTO',
  },
  rodo_nivelador: {
    id: 'rodo_nivelador',
    label: 'Rodo Nivelador',
    shortLabel: 'Rodo Nivelador',
    actionHint: '[A] 1ª Pessoa | [X] Nivelar Piso | [P/E] Guardar na Caixa',
    accentColor: '#38bdf8',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  rodo_dentado: {
    id: 'rodo_dentado',
    label: 'Rodo Dentado',
    shortLabel: 'Rodo Dentado',
    actionHint: '[A] 1ª Pessoa | [X] Espalhar Resina | [P/E] Guardar na Caixa',
    accentColor: '#f59e0b',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  rolo_quebra_bolhas: {
    id: 'rolo_quebra_bolhas',
    label: 'Rolo Fura-Bolhas',
    shortLabel: 'Rolo Fura-Bolhas',
    actionHint: '[A] 1ª Pessoa | [X] Eliminar Bolhas | [P/E] Guardar na Caixa',
    accentColor: '#f43f5e',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  escada: {
    id: 'escada',
    label: 'Escada de Alumínio',
    shortLabel: 'Escada (Paredes)',
    actionHint: '[A] 1ª Pessoa | [X] Aplicar na Parede | [P] Soltar no Chão',
    accentColor: '#60a5fa',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  aspirador: {
    id: 'aspirador',
    label: 'Aspirador Industrial',
    shortLabel: 'Aspirador',
    actionHint: '[A] Alternar 1ª Pessoa | Segure [X / Clique] para Aspirar | [P] Guardar',
    accentColor: '#fbbf24',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  toolbox: {
    id: 'toolbox',
    label: 'Caixa de Ferramentas',
    shortLabel: 'Caixa de Ferramentas',
    actionHint: '[E] Mover Caixa | [X] Abrir Gavetas',
    accentColor: '#eab308',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  desempenadeira: {
    id: 'desempenadeira',
    label: 'Desempenadeira de Aço / Espátula',
    shortLabel: 'Desempenadeira',
    actionHint: '[A] 1ª Pessoa | [X] Aplicar Primer e Regularizar Rejuntes | [P] Guardar na Caixa',
    accentColor: '#38bdf8',
    category: 'preparacao',
    categoryBadge: '📐 PREPARAÇÃO',
  },
  orbital_sander: {
    id: 'orbital_sander',
    label: 'Lixadeira Orbital',
    shortLabel: 'Lixadeira',
    actionHint: '[A] 1ª Pessoa | [X] Lixar Cerâmica | [P] Guardar na Caixa',
    accentColor: '#f59e0b',
    category: 'preparacao',
    categoryBadge: '📐 PREPARAÇÃO',
  },
  spiked_shoes: {
    id: 'spiked_shoes',
    label: 'Sapato Prego (EPI)',
    shortLabel: 'Sapato Prego',
    actionHint: 'Calçar / Remover EPI nos pés (slot independente)',
    accentColor: '#10b981',
    category: 'ferramenta',
    categoryBadge: '🥾 EPI',
  },
  knee_pads: {
    id: 'knee_pads',
    label: 'Joelheira Profissional em Gel (EPI)',
    shortLabel: 'Joelheira',
    actionHint: 'Equipar / Remover proteção nos joelhos (alta resistência ajoelhado)',
    accentColor: '#f97316',
    category: 'ferramenta',
    categoryBadge: '🦵 EPI',
  },
  espatula_acabamento: {
    id: 'espatula_acabamento',
    label: 'Espátula de Precisão',
    shortLabel: 'Espátula',
    actionHint: '[A] 1ª Pessoa | [X] Retoques Finos | [P] Guardar na Caixa',
    accentColor: '#fb923c',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  misturador_espiral: {
    id: 'misturador_espiral',
    label: 'Misturador Helicoidal',
    shortLabel: 'Misturador',
    actionHint: '[A] 1ª Pessoa | [X] Misturar A+B | [P] Guardar na Caixa',
    accentColor: '#a855f7',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  soprador_termico: {
    id: 'soprador_termico',
    label: 'Soprador Térmico Industrial',
    shortLabel: 'Soprador Térmico',
    actionHint: '[A] 1ª Pessoa | [X] Eliminar Microbolhas | [P] Guardar na Caixa',
    accentColor: '#f97316',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  mixing_bucket: {
    id: 'mixing_bucket',
    label: 'Balde 1 Graduado (Na Balança)',
    shortLabel: 'Balde 1',
    actionHint: '[X / E] Dosar / Bater / Transferir | [P] Soltar no Chão',
    accentColor: '#06b6d4',
    category: 'produto',
    categoryBadge: '🧪 PRODUTO',
  },
  bucket_2: {
    id: 'bucket_2',
    label: 'Balde 2 Limpo (Double Potting)',
    shortLabel: 'Balde 2 Limpo',
    actionHint: '[X / E] Receber Mistura / Bater 2s / Aplicar | [P] Soltar',
    accentColor: '#10b981',
    category: 'produto',
    categoryBadge: '🧪 PRODUTO',
  },
  catalyst_bottle: {
    id: 'catalyst_bottle',
    label: 'Galão Comp. B (Galão Catalisador 2:1)',
    shortLabel: 'Galão Catalisador',
    actionHint: '[X / E] Despejar na Balança | [P] Devolver à Bancada',
    accentColor: '#10b981',
    category: 'produto',
    categoryBadge: '🧪 PRODUTO',
  },
  drill_mixer: {
    id: 'drill_mixer',
    label: 'Misturador Mecânico',
    shortLabel: 'Misturador Mecânico',
    actionHint: '[A] 1ª Pessoa | [X] Bater Resina no Chão | [P] Soltar no Chão',
    accentColor: '#f59e0b',
    category: 'ferramenta',
    categoryBadge: '🛠️ FERRAMENTA',
  },
  laser_meter: {
    id: 'laser_meter',
    label: 'Trena a Laser',
    shortLabel: 'Trena a Laser',
    actionHint: '[A] 1ª Pessoa | [X / Clique] Medir 2 Eixos | [P] Guardar na Caixa',
    accentColor: '#eab308',
    category: 'preparacao',
    categoryBadge: '📐 PREPARAÇÃO',
  },
  manual_tape: {
    id: 'manual_tape',
    label: 'Trena Manual 5m (Fita Amarela)',
    shortLabel: 'Trena Manual',
    actionHint: '[A] 1ª Pessoa | [X / E / Clique] Travar Ponta & Medir | [P] Guardar',
    accentColor: '#facc15',
    category: 'preparacao',
    categoryBadge: '📏 PREPARAÇÃO',
  },
  spirit_level: {
    id: 'spirit_level',
    label: 'Régua de Nível Alumínio 1.20m',
    shortLabel: 'Régua de Nível',
    actionHint: '[A] 1ª Pessoa | [X] Sarrafear Massa com Régua | [P] Guardar na Caixa',
    accentColor: '#22c55e',
    category: 'preparacao',
    categoryBadge: '📐 PREPARAÇÃO',
  },
  rubber_mallet: {
    id: 'rubber_mallet',
    label: 'Martelo de Borracha (Percussão)',
    shortLabel: 'Martelo Borracha',
    actionHint: '[A] 1ª Pessoa | [X / Clique] Bater nas Cerâmicas | [P] Guardar',
    accentColor: '#f59e0b',
    category: 'preparacao',
    categoryBadge: '🔨 CERÂMICA',
  },
  degreaser_bottle: {
    id: 'degreaser_bottle',
    label: 'Desengraxante Alcalino Industrial',
    shortLabel: 'Desengraxante',
    actionHint: '[A] 1ª Pessoa | [X / Clique] Borrifar nas Manchas | [P] Soltar',
    accentColor: '#14b8a6',
    category: 'preparacao',
    categoryBadge: '🧴 CERÂMICA',
  },
  primer_gallon: {
    id: 'primer_gallon',
    label: 'Galão de Primer Epóxi (Promotor de Aderência)',
    shortLabel: 'Galão de Primer',
    actionHint: '[A / X] Aplicar Primer no Piso | [P] Soltar / Guardar',
    accentColor: '#0284c7',
    category: 'preparacao',
    categoryBadge: '🧪 PRIMER',
  },
  primer_putty: {
    id: 'primer_putty',
    label: 'Massa Epóxi Niveladora (Balde)',
    shortLabel: 'Massa Epóxi',
    actionHint: '[A / X] Aplicar Massa Epóxi com Desempenadeira | [P] Soltar / Guardar',
    accentColor: '#f97316',
    category: 'preparacao',
    categoryBadge: '🧱 MASSA EPÓXI',
  },
  // #region Rolo de Primer Anti-Gota (12º Item da Caixa)
  rolo_primer: {
    id: 'rolo_primer',
    label: 'Rolo Epóxi Anti-Gota (23cm)',
    shortLabel: 'Rolo de Primer',
    actionHint: '[A] 1ª Pessoa | [X / Clique] Selar Substrato | [E] Descartar na Lixeira após Uso',
    accentColor: '#0284c7',
    category: 'preparacao',
    categoryBadge: '🖌️ PRIMER',
  },
  // #endregion
  pressure_washer: {
    id: 'pressure_washer',
    label: 'Lavadora de Alta Pressão (Vapo)',
    shortLabel: 'Lavadora Vapo',
    actionHint: '[A] 1ª Pessoa | Segure [X / Clique] para Lavar | [P] Guardar | [F/E] Mover',
    accentColor: '#38bdf8',
    category: 'preparacao',
    categoryBadge: '💦 CERÂMICA',
  },
  workbench: {
    id: 'workbench',
    label: 'Bancada Rústica Móvel',
    shortLabel: 'Bancada',
    actionHint: '[E] Mover / Posicionar Bancada com Rodinhas',
    accentColor: '#d97706',
    category: 'preparacao',
    categoryBadge: '🪵 BANCADA',
  },
  jobsite_radio: {
    id: 'jobsite_radio',
    label: 'Caixinha Bluetooth',
    shortLabel: 'Caixinha Som',
    actionHint: '[□ / E] Ligar/Desligar Caixinha Bluetooth',
    accentColor: '#38bdf8',
    category: 'preparacao',
    categoryBadge: '📻 BLUETOOTH',
  },
  digital_scale: {
    id: 'digital_scale',
    label: 'Balança Digital 2:1',
    shortLabel: 'Balança 3D',
    actionHint: '[Clique] Entrar no Modo de Pesagem Diegética',
    accentColor: '#10b981',
    category: 'preparacao',
    categoryBadge: '⚖️ BALANÇA',
  },
  pallet_gallons: {
    id: 'pallet_gallons',
    label: 'Palete de Galões (Kit 45 m²)',
    shortLabel: 'Palete 45 m²',
    actionHint: '[Clique / E] Pegar Galão Cheio (Comp. A ou B) para a Bancada',
    accentColor: '#2563eb',
    category: 'produto',
    categoryBadge: '📦 PALETE 45 m²',
  },
  arch_door: {
    id: 'arch_door',
    label: 'Porta de Correr do Cômodo',
    shortLabel: 'Porta de Correr',
    actionHint: '[□ / E] Abrir ou Fechar Porta de Correr',
    accentColor: '#f59e0b',
    category: 'preparacao',
    categoryBadge: '🚪 PORTA 3D',
  },
  arch_window: {
    id: 'arch_window',
    label: 'Janela Ampla Alumínio Preto',
    shortLabel: 'Janela 3D',
    actionHint: '[□ / E] Abrir ou Fechar Folha de Correr',
    accentColor: '#38bdf8',
    category: 'preparacao',
    categoryBadge: '🪟 JANELA 3D',
  },
  arch_window_left: {
    id: 'arch_window_left',
    label: 'Folha Esquerda da Janela',
    shortLabel: 'Folha Esquerda',
    actionHint: '[□ / E] Abrir ou Fechar Folha Esquerda',
    accentColor: '#38bdf8',
    category: 'preparacao',
    categoryBadge: '🪟 JANELA ESQ.',
  },
  arch_window_right: {
    id: 'arch_window_right',
    label: 'Folha Direita da Janela',
    shortLabel: 'Folha Direita',
    actionHint: '[□ / E] Abrir ou Fechar Folha Direita',
    accentColor: '#38bdf8',
    category: 'preparacao',
    categoryBadge: '🪟 JANELA DIR.',
  },
  arch_door_delivery: {
    id: 'arch_door_delivery',
    label: 'Entrega de Reposição na Porta',
    shortLabel: 'Entrega Obra',
    actionHint: '[✕ / F] Pegar Caixa ou Galão na Soleira',
    accentColor: '#10b981',
    category: 'produto',
    categoryBadge: '📦 ENTREGA OBRA',
  },
  arch_empty_delivery_box: {
    id: 'arch_empty_delivery_box',
    label: 'Caixa de Papelão Vazia da Entrega',
    shortLabel: 'Caixa Vazia',
    actionHint: '[✕ / F] Pegar Caixa Vazia e Descartar na Lixeira',
    accentColor: '#d97706',
    category: 'preparacao',
    categoryBadge: '📦 DESCARTE OBRA',
  },
  trash_bag_200l: {
    id: 'trash_bag_200l',
    label: 'Saco de Lixo 200L Reforçado de Obra',
    shortLabel: 'Saco Lixo 200L',
    actionHint: '[□ / E] Descartar Embalagem / Fechar Saco 200L',
    accentColor: '#f59e0b',
    category: 'preparacao',
    categoryBadge: '🗑️ LIXO OBRA 200L',
  },
  estilete: {
    id: 'estilete',
    label: 'Estilete Profissional (Bolso)',
    shortLabel: 'Estilete',
    actionHint: '[L1 / 1] Guardar no Bolso | [R2 / Clique] Cortar Caixa',
    accentColor: '#f59e0b',
    category: 'ferramenta',
    categoryBadge: '🔪 ESTILETE',
  },
  masking_tape: {
    id: 'masking_tape',
    label: 'Rolo de Fita Crepe Automotiva',
    shortLabel: 'Fita Crepe',
    actionHint: '[E / X] Pegar | [Clique / X / R2] Isolar Rodapés e Soleira',
    accentColor: '#eab308',
    category: 'preparacao',
    categoryBadge: '🟨 ISOLAMENTO',
  },
};

export const RESIN_BUCKET_SPRITE_BLUE_HEX = 0x5d7e95;
export const RESIN_BUCKET_SPRITE_RIM_HEX = 0x4b6382;
export const RESIN_BUCKET_SPRITE_LID_TOP_HEX = 0x888c97;

export const VACUUM_3D_MODEL_SCALE = 0.78;

export type MixingPigmentId =
  | 'crystal'
  | 'dye_ocean'
  | 'dye_emerald'
  | 'dye_amber'
  | 'pigment_white'
  | 'pigment_gray'
  | 'pigment_black'
  | 'pigment_beige'
  | 'pigment_metallic'
  | 'ral_1013'
  | 'ral_1015'
  | 'ral_1028'
  | 'ral_5005'
  | 'ral_5012'
  | 'ral_7021'
  | 'ral_7031'
  | 'ral_7044'
  | 'smartmix_tiffany'
  | 'smartmix_cimento'
  | 'metallic_gold'
  | 'metallic_copper'
  | 'metallic_silver'
  | 'metallic_pearl'
  | 'glitter_silver'
  | 'glitter_gold'
  | 'glitter_holographic';

export interface MixingPigmentOption {
  id: MixingPigmentId;
  label: string;
  shortLabel: string;
  colorHex: string;
  swatchCss: string;
  mode: 'crystal' | 'dye' | 'solid' | 'metallic';
  category: 'crystal' | 'dye' | 'pigment';
  defaultPct: number;
  ralCode?: string;
  smartMixLine?: 'ral' | 'metallic' | 'glitter';
}

export const MIXING_PIGMENT_OPTIONS: MixingPigmentOption[] = [
  {
    id: 'crystal',
    label: 'Cristal (Transparente)',
    shortLabel: 'Cristal',
    colorHex: '#e0f2fe',
    swatchCss: 'linear-gradient(135deg, rgba(224,242,254,0.85), rgba(186,230,253,0.45))',
    mode: 'crystal',
    category: 'crystal',
    defaultPct: 0,
  },
  {
    id: 'dye_ocean',
    label: 'Corante Azul Oceano',
    shortLabel: 'Azul Oceano',
    colorHex: '#0284c7',
    swatchCss: 'radial-gradient(circle at 35% 35%, rgba(56,189,248,0.85), rgba(2,132,199,0.75))',
    mode: 'dye',
    category: 'dye',
    defaultPct: 1.0,
  },
  {
    id: 'dye_emerald',
    label: 'Corante Verde Esmeralda',
    shortLabel: 'Esmeralda',
    colorHex: '#059669',
    swatchCss: 'radial-gradient(circle at 35% 35%, rgba(52,211,153,0.85), rgba(5,150,105,0.75))',
    mode: 'dye',
    category: 'dye',
    defaultPct: 1.0,
  },
  {
    id: 'dye_amber',
    label: 'Corante Âmbar Mel',
    shortLabel: 'Âmbar',
    colorHex: '#d97706',
    swatchCss: 'radial-gradient(circle at 35% 35%, rgba(251,191,36,0.85), rgba(217,119,6,0.75))',
    mode: 'dye',
    category: 'dye',
    defaultPct: 0.8,
  },
  {
    id: 'pigment_white',
    label: 'Branco',
    shortLabel: 'Branco',
    colorHex: '#f8fafc',
    swatchCss: '#f8fafc',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
  },
  {
    id: 'pigment_gray',
    label: 'Cinza',
    shortLabel: 'Cinza',
    colorHex: '#6b7280',
    swatchCss: '#6b7280',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
  },
  {
    id: 'pigment_black',
    label: 'Preto',
    shortLabel: 'Preto',
    colorHex: '#18181b',
    swatchCss: '#18181b',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 2.0,
  },
  {
    id: 'pigment_beige',
    label: 'Bege',
    shortLabel: 'Bege',
    colorHex: '#d4b996',
    swatchCss: '#d4b996',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
  },
  {
    id: 'pigment_metallic',
    label: 'Metálico',
    shortLabel: 'Metálico',
    colorHex: '#38bdf8',
    swatchCss: 'linear-gradient(135deg, #38bdf8 0%, #94a3b8 50%, #0284c7 100%)',
    mode: 'metallic',
    category: 'pigment',
    defaultPct: 2.5,
  },
  {
    id: 'ral_1013',
    label: 'Branco Perola (RAL 1013)',
    shortLabel: 'RAL 1013',
    colorHex: '#e3d9c6',
    swatchCss: '#e3d9c6',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    ralCode: 'RAL 1013',
    smartMixLine: 'ral',
  },
  {
    id: 'ral_1015',
    label: 'Marfim Claro (RAL 1015)',
    shortLabel: 'RAL 1015',
    colorHex: '#e6d2b5',
    swatchCss: '#e6d2b5',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    ralCode: 'RAL 1015',
    smartMixLine: 'ral',
  },
  {
    id: 'ral_1028',
    label: 'Amarelo Melao (RAL 1028)',
    shortLabel: 'RAL 1028',
    colorHex: '#f59f00',
    swatchCss: '#f59f00',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    ralCode: 'RAL 1028',
    smartMixLine: 'ral',
  },
  {
    id: 'ral_5005',
    label: 'Azul Sinal (RAL 5005)',
    shortLabel: 'RAL 5005',
    colorHex: '#005387',
    swatchCss: '#005387',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    ralCode: 'RAL 5005',
    smartMixLine: 'ral',
  },
  {
    id: 'ral_5012',
    label: 'Azul Claro (RAL 5012)',
    shortLabel: 'RAL 5012',
    colorHex: '#0089b6',
    swatchCss: '#0089b6',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    ralCode: 'RAL 5012',
    smartMixLine: 'ral',
  },
  {
    id: 'ral_7021',
    label: 'Cinza Escuro (RAL 7021)',
    shortLabel: 'RAL 7021',
    colorHex: '#2f3234',
    swatchCss: '#2f3234',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    ralCode: 'RAL 7021',
    smartMixLine: 'ral',
  },
  {
    id: 'ral_7031',
    label: 'Cinza Azulado (RAL 7031)',
    shortLabel: 'RAL 7031',
    colorHex: '#5b686d',
    swatchCss: '#5b686d',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    ralCode: 'RAL 7031',
    smartMixLine: 'ral',
  },
  {
    id: 'ral_7044',
    label: 'Cinza Seda (RAL 7044)',
    shortLabel: 'RAL 7044',
    colorHex: '#b8b799',
    swatchCss: '#b8b799',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    ralCode: 'RAL 7044',
    smartMixLine: 'ral',
  },
  {
    id: 'smartmix_tiffany',
    label: 'Verde Tiffany (SmartMix)',
    shortLabel: 'Tiffany',
    colorHex: '#0abab5',
    swatchCss: '#0abab5',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    smartMixLine: 'ral',
  },
  {
    id: 'smartmix_cimento',
    label: 'Cinza Cimento (SmartMix)',
    shortLabel: 'Cimento',
    colorHex: '#8e918f',
    swatchCss: '#8e918f',
    mode: 'solid',
    category: 'pigment',
    defaultPct: 3.0,
    smartMixLine: 'ral',
  },
  {
    id: 'metallic_gold',
    label: 'Ouro Rico Metalico',
    shortLabel: 'Ouro Rico',
    colorHex: '#d4af37',
    swatchCss: 'linear-gradient(135deg, #f7e27c 0%, #d4af37 50%, #996515 100%)',
    mode: 'metallic',
    category: 'pigment',
    defaultPct: 2.5,
    smartMixLine: 'metallic',
  },
  {
    id: 'metallic_copper',
    label: 'Cobre Metalico',
    shortLabel: 'Cobre',
    colorHex: '#b87333',
    swatchCss: 'linear-gradient(135deg, #e59866 0%, #b87333 50%, #6e3b17 100%)',
    mode: 'metallic',
    category: 'pigment',
    defaultPct: 2.5,
    smartMixLine: 'metallic',
  },
  {
    id: 'metallic_silver',
    label: 'Prata Metalico',
    shortLabel: 'Prata',
    colorHex: '#cbd5e1',
    swatchCss: 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 50%, #64748b 100%)',
    mode: 'metallic',
    category: 'pigment',
    defaultPct: 2.5,
    smartMixLine: 'metallic',
  },
  {
    id: 'metallic_pearl',
    label: 'Perola Branca Metalica',
    shortLabel: 'Perola',
    colorHex: '#f3f1eb',
    swatchCss: 'linear-gradient(135deg, #ffffff 0%, #f3f1eb 55%, #d6d3cb 100%)',
    mode: 'metallic',
    category: 'pigment',
    defaultPct: 2.5,
    smartMixLine: 'metallic',
  },
  {
    id: 'glitter_silver',
    label: 'Glitter Prata SmartMix',
    shortLabel: 'Glit Prata',
    colorHex: '#e2e8f0',
    swatchCss: 'radial-gradient(circle at 30% 30%, #ffffff 0%, #cbd5e1 45%, #475569 100%)',
    mode: 'metallic',
    category: 'pigment',
    defaultPct: 1.5,
    smartMixLine: 'glitter',
  },
  {
    id: 'glitter_gold',
    label: 'Glitter Dourado SmartMix',
    shortLabel: 'Glit Ouro',
    colorHex: '#fbbf24',
    swatchCss: 'radial-gradient(circle at 30% 30%, #fef08a 0%, #fbbf24 50%, #92400e 100%)',
    mode: 'metallic',
    category: 'pigment',
    defaultPct: 1.5,
    smartMixLine: 'glitter',
  },
  {
    id: 'glitter_holographic',
    label: 'Glitter Holografico SmartMix',
    shortLabel: 'Glit Holo',
    colorHex: '#a855f7',
    swatchCss: 'linear-gradient(135deg, #f472b6 0%, #38bdf8 35%, #a855f7 70%, #facc15 100%)',
    mode: 'metallic',
    category: 'pigment',
    defaultPct: 1.5,
    smartMixLine: 'glitter',
  },
];

// #region Workstation Item Origin Transforms & Initial Room Positions

export interface WorkstationPositionCoordinate {
  x: number;
  y: number;
  z: number;
}

export type WorkstationPositionMap = Record<string, WorkstationPositionCoordinate>;

/**
 * Coordenadas originais exatas de cada equipamento 3D na Estação de Trabalho,
 * utilizadas para restaurar a posição, rotação e escala de origem quando o jogador
 * pressiona [P] próximo à estação.
 */
export const WORKSTATION_ITEM_ORIGIN_TRANSFORMS: Record<StationItemId, Equipped3DItemTransform> = {
  workbench: {
    position: { x: -0.90, y: 0, z: -0.58 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  toolbox: {
    position: { x: -3.62, y: 0, z: -0.58 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  aspirador: {
    position: { x: -4.56, y: 0, z: -0.58 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: VACUUM_3D_MODEL_SCALE, y: VACUUM_3D_MODEL_SCALE, z: VACUUM_3D_MODEL_SCALE },
  },
  balde_resina: {
    position: { x: -1.24, y: 0.800, z: -0.58 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1.51, y: 1.51, z: 1.51 },
  },
  mixing_bucket: {
    position: { x: -0.72, y: 0.882, z: -0.56 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1.38, y: 1.38, z: 1.38 },
  },
  bucket_2: {
    position: { x: -1.92, y: 0.008, z: -1.38 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1.38, y: 1.38, z: 1.38 },
  },
  catalyst_bottle: {
    position: { x: -1.62, y: 0.800, z: -0.58 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1.10, y: 1.10, z: 1.10 },
  },
  drill_mixer: {
    position: {
      x: MIXER_SUPPORT_STATION_LAYOUT.cardboard.x,
      y: MIXER_CARDBOARD_TOP_LOCAL_Y,
      z: MIXER_SUPPORT_STATION_LAYOUT.cardboard.z,
    },
    rotation: { x: 0, y: 0.22, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  escada: {
    position: { x: 1.53, y: 0, z: 1.80 },
    rotation: { x: 0, y: Math.PI / 2, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  rolo_quebra_bolhas: {
    position: { x: -0.39, y: 0.01, z: -0.02 },
    rotation: { x: 0, y: Math.PI / 2, z: 0.06 },
    scale: { x: 1, y: 1, z: 1 },
  },
  rodo_dentado: {
    position: { x: 0.39, y: 0.01, z: -0.14 },
    rotation: { x: 0, y: -Math.PI / 2, z: -0.06 },
    scale: { x: 1, y: 1, z: 1 },
  },
  rodo_nivelador: {
    position: { x: 0.39, y: 0.01, z: 0.12 },
    rotation: { x: 0, y: -Math.PI / 2, z: -0.08 },
    scale: { x: 1, y: 1, z: 1 },
  },
  desempenadeira: {
    position: { x: 0.08, y: 0.40, z: -0.58 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  espatula_acabamento: {
    position: { x: 0.04, y: 0.685, z: 0.07 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 0.62, y: 0.62, z: 0.62 },
  },
  misturador_espiral: {
    position: { x: 0.08, y: 0.40, z: -0.58 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  soprador_termico: {
    position: { x: 0.08, y: 0.40, z: -0.58 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  laser_meter: {
    position: { x: 0.06, y: 0.325, z: -0.05 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  manual_tape: {
    position: { x: -0.06, y: 0.325, z: -0.05 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  spirit_level: {
    position: { x: 0.08, y: 0.40, z: -0.58 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  rubber_mallet: {
    position: { x: 0.08, y: 0.40, z: -0.58 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  degreaser_bottle: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: -0.32, z: 0 },
    scale: { x: 0.68, y: 0.68, z: 0.68 },
  },
  primer_gallon: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0.14, z: 0 },
    scale: { x: 0.64, y: 0.64, z: 0.64 },
  },
  primer_putty: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  pressure_washer: {
    position: { x: -5.32, y: 0, z: -0.58 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  orbital_sander: {
    position: { x: -0.06, y: 0.505, z: 0.04 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  spiked_shoes: {
    position: { x: 0.08, y: 0.40, z: -0.58 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  knee_pads: {
    position: { x: 0.08, y: 0.40, z: -0.58 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  jobsite_radio: {
    position: { x: 0.48, y: 0.72, z: -0.58 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  digital_scale: {
    position: { x: -0.72, y: 0.800, z: -0.56 },
    rotation: { x: 0, y: Math.PI, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  pallet_gallons: {
    position: { x: 1.56, y: 0, z: -0.58 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  estilete: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  arch_door: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  arch_window: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  arch_window_left: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  arch_window_right: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  arch_door_delivery: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  arch_empty_delivery_box: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  trash_bag_200l: {
    position: { x: -0.16, y: 0, z: -0.44 },
    rotation: { x: 0, y: 0.45, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  masking_tape: {
    position: { x: -0.97, y: 0.80, z: 0.22 },
    rotation: { x: 0, y: 0.34, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
  // #region Rolo de Primer Anti-Gota (12º Item da Caixa)
  rolo_primer: {
    position: { x: -0.39, y: 0.01, z: 0.14 },
    rotation: { x: 0, y: Math.PI / 2, z: 0.06 },
    scale: { x: 1, y: 1, z: 1 },
  },
  // #endregion
};

/**
 * Coordenadas iniciais na Área de Apoio / Recuo externa de cada cômodo,
 * mantendo 100% do piso interno livre para aspiração, lavagem e aplicação.
 */
export const WORKSTATION_POSITIONS: Record<string, { x: number; y: number; z: number }> = {
  school: { x: 0.25, y: 0.005, z: 5.95 },
  living_room: { x: 4.2, y: 0.005, z: 10.45 },
  kitchen: { x: 1.6, y: 0.005, z: 8.05 },
  bathroom: { x: 1.6, y: 0.005, z: 8.05 },
  garage: { x: 2.8, y: 0.005, z: 9.35 },
  backyard: { x: 0.3, y: 0.005, z: 8.65 },
};

// #endregion
