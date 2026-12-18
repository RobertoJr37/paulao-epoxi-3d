import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  GripHorizontal,
  X,
  Layers,
  Home,
  Sun,
  Moon,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Play,
  Palette,
} from 'lucide-react';
import {
  PorcelainFinish,
  WallFinish,
  ToolType,
  MeasurementMode,
  EnvironmentId,
  SubstrateType,
  DefectState,
  CareerLevel,
  CareerTitle,
  PaulaoPowerUp,
  PaulaoSkinPreset,
  PaulaoState,
} from '../types.ts';
import {
  ENVIRONMENTS_MAP,
  ENVIRONMENTS_LIST,
  SUBSTRATES_LIST,
  TOOL_PRICES,
  WALL_PRICE_PER_M2_MAP,
} from '../utils/pricing.ts';
import { ResinDropIcon } from './ResinDropIcon.tsx';
import { getSubstrateTechProfile } from '../utils/substratePrep.ts';
import { useGamepadMenuNavigation } from '../utils/useGamepadMenuNavigation.ts';

export interface WorkToolItem {
  id: string;
  icon: string;
  count: string;
  name: string;
  price: number;
  defectSolved?: string;
  category: 'Aplicação' | 'Acabamento' | 'Preparo' | 'EPI';
  toolType?: ToolType;
  epiType?: 'boots' | 'kneepads' | 'paintersuit';
}

export const WORK_TOOLS_LIST: WorkToolItem[] = [
  {
    id: 'sapato-prego',
    icon: '👟',
    count: '(1x)',
    name: 'Sapato de Prego (Elimina marcas de pegadas na resina fresca — Atinge 100%)',
    price: TOOL_PRICES['sapato-prego'],
    defectSolved: 'Elimina Pegadas no Piso',
    category: 'EPI',
    epiType: 'boots',
  },
  {
    id: 'rolo-23',
    icon: '🛞',
    count: '(1x)',
    name: 'Rolo Fura-Bolhas 23cm (Remove as esferas de BOLHAS DE AR — Sobe p/ 70%)',
    price: TOOL_PRICES['rolo-23'],
    defectSolved: 'Elimina Bolhas de Ar (70%)',
    category: 'Acabamento',
    toolType: 'roller',
  },
  {
    id: 'rodo-40',
    icon: '🛠️',
    count: '(1x)',
    name: 'Rodo Dentado 40cm (~2mm) (Remove ondulações das mãos — Sobe p/ 40%)',
    price: TOOL_PRICES['rodo-40'],
    defectSolved: 'Remove Ondulações (40%)',
    category: 'Aplicação',
    toolType: 'squeegee',
  },
  {
    id: 'espatula-10',
    icon: '📐',
    count: '(1x)',
    name: 'Espátula Dentada 10cm para atingir aproximadamente ~2mm',
    price: TOOL_PRICES['espatula-10'],
    category: 'Aplicação',
    toolType: 'spatu10',
  },
  {
    id: 'espatula-20',
    icon: '📐',
    count: '(1x)',
    name: 'Espátula Dentada 20cm para atingir aproximadamente ~ 2mm',
    price: TOOL_PRICES['espatula-20'],
    category: 'Aplicação',
    toolType: 'spatu20',
  },
  {
    id: 'fita-5m',
    icon: '🧻',
    count: '(1x)',
    name: 'Rolo Fita Delimitadora 5m',
    price: TOOL_PRICES['fita-5m'],
    category: 'Preparo',
    toolType: 'tape5m',
  },
  {
    id: 'joelheiras',
    icon: '🦵',
    count: '(1x)',
    name: 'Par de Joelheiras J-1',
    price: TOOL_PRICES['joelheiras'],
    category: 'EPI',
    epiType: 'kneepads',
  },
  {
    id: 'haste-mistura',
    icon: '🌀',
    count: '(1x)',
    name: 'Haste de Mistura Helicoidal',
    price: TOOL_PRICES['haste-mistura'],
    category: 'Preparo',
    toolType: 'mixer',
  },
  {
    id: 'macacao-pintura',
    icon: '👕',
    count: '(1x)',
    name: 'Macacão de Pintura',
    price: TOOL_PRICES['macacao-pintura'],
    category: 'EPI',
    epiType: 'paintersuit',
  },
  {
    id: 'espatula-manual',
    icon: '🥄',
    count: '(1x)',
    name: 'Espátula de Mistura Manual',
    price: TOOL_PRICES['espatula-manual'],
    category: 'Preparo',
    toolType: 'manual_spatula',
  },
  {
    id: 'espatula-eva',
    icon: '🧽',
    count: '(1x)',
    name: 'Espátula Flexível Eva',
    price: TOOL_PRICES['espatula-eva'],
    category: 'Acabamento',
    toolType: 'eva_spatula',
  },
];

export const PORCELAIN_FINISHES: PorcelainFinish[] = [
  // --- Cores Sólidas ---
  {
    id: 'reference',
    name: 'Branco Neve',
    swatch: '#f8fafc',
    color: 0xf8fafc,
    roughness: 0.01,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.56,
    type: 'solid',
    description: 'Branco Neve monolítico de alto brilho espelhado sem juntas.',
  },
  {
    id: 'burnt_cement_floor',
    name: 'Cinza Cimento Queimado',
    swatch: '#7c858e',
    color: 0xffffff,
    roughness: 0.015,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    ior: 1.55,
    type: 'solid',
    description: 'Cimento queimado urbano encapsulado sob camada vítrea de resina.',
  },
  {
    id: 'solid_onyx',
    name: 'Preto Ônix',
    swatch: '#090b10',
    color: 0x090b10,
    roughness: 0.008,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.006,
    ior: 1.58,
    type: 'solid',
    description: 'Preto Ônix sólido espelhado de profundidade absoluta.',
  },
  {
    id: 'sand',
    name: 'Bege Areia',
    swatch: '#d6c7b2',
    color: 0xd9cdb8,
    roughness: 0.01,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.54,
    type: 'solid',
    description: 'Tom Bege Areia aquecido e sofisticado com brilho espelhado.',
  },
  {
    id: 'platinum',
    name: 'Cinza Platinum',
    swatch: '#9ca3af',
    color: 0x9ca3af,
    roughness: 0.01,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.54,
    type: 'solid',
    description: 'Visual industrial contemporâneo espelhado.',
  },

  // --- Metalizados & Marmorizados ---
  {
    id: 'carrara',
    name: 'Mármore Carrara',
    swatch: '#f1f5f9',
    color: 0xf7f8fa,
    roughness: 0.01,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.56,
    type: 'marble',
    description: 'Mármore italiano branco perolado com veios cinza-prata suaves.',
  },
  {
    id: 'onix',
    name: 'Ouro Negro',
    swatch: '#111114',
    color: 0x0a0a0c,
    roughness: 0.01,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.58,
    type: 'marble',
    description: 'Preto espelhado nobre atravessado por veios dourados e brancos.',
  },
  {
    id: 'metallic_ocean',
    name: 'Azul Oceano Metálico',
    swatch: '#0284c7',
    color: 0xffffff,
    roughness: 0.01,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.58,
    type: 'metallic',
    description: 'Pigmento metálico perolado em ondas de azul cobalto e turquesa.',
  },
  {
    id: 'emerald',
    name: 'Esmeralda',
    swatch: '#0f382c',
    color: 0x0f382c,
    roughness: 0.01,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.56,
    type: 'metallic',
    description: 'Profundidade translúcida metalizada inspirada em esmeralda.',
  },
  {
    id: 'calacatta',
    name: 'Calacatta Ouro',
    swatch: '#ffffff',
    color: 0xffffff,
    roughness: 0.01,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.56,
    type: 'marble',
    description: 'Mármore nobre espelhado com veios dourados e cinzas.',
  },
  {
    id: 'corten',
    name: 'Cobre Corten',
    swatch: '#854d0e',
    color: 0x854d0e,
    roughness: 0.01,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.54,
    type: 'metallic',
    description: 'Efeito metal oxidado com brilho vitrificado.',
  },
  {
    id: 'sahara',
    name: 'Sahara Noir',
    swatch: '#181310',
    color: 0x181310,
    roughness: 0.01,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.58,
    type: 'marble',
    description: 'Preto profundo atravessado por veios retos âmbar e brancos.',
  },
  {
    id: 'kintsugi',
    name: 'Kintsugi Gold',
    swatch: '#fef3c7',
    color: 0xffffff,
    roughness: 0.01,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.58,
    type: 'marble',
    description: 'Arte japonesa com filamentos de ouro fundido em base branca.',
  },
  {
    id: 'quartz',
    name: 'Rosa Quartz',
    swatch: '#f3e3e0',
    color: 0xf3e3e0,
    roughness: 0.01,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.54,
    type: 'marble',
    description: 'Rosa pálido suave com reflexos translúcidos refinados.',
  },

  // --- 3D Prontos (Vitrine) ---
  {
    id: 'ocean',
    name: 'Fundo do Mar',
    swatch: '#0077b6',
    color: 0xffffff,
    roughness: 0.01,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.58,
    type: 'ocean3d',
    description: 'Porcelanato Líquido 3D com recife luminoso e efeito profundo de oceano.',
  },
  {
    id: 'river_pebbles_3d',
    name: 'Pedras no Riacho',
    swatch: '#4a6b72',
    color: 0xffffff,
    roughness: 0.01,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.58,
    type: 'ocean3d',
    description: 'Seixos naturais tridimensionais sob lâmina cristalina de resina epóxi.',
  },
  {
    id: 'geometric_3d_floor',
    name: 'Geométrico 3D',
    swatch: '#334155',
    color: 0xffffff,
    roughness: 0.01,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.58,
    type: 'ocean3d',
    description: 'Ilusão óptica arquitetônica de prismas 3D encapsulados em alto brilho.',
  },
  {
    id: 'flake_garage',
    name: 'Epóxi Flake',
    swatch: '#64748b',
    color: 0xffffff,
    roughness: 0.01,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.55,
    type: 'flake',
    description: 'Epóxi de Alta Resistência com flocos (Flake) para tráfego pesado.',
  },
  {
    id: 'terrazzo',
    name: 'Granilite',
    swatch: '#e2ddd5',
    color: 0xe2ddd5,
    roughness: 0.01,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    ior: 1.54,
    type: 'terrazzo',
    description: 'Pedras e agregados minerais resinados autonivelantes.',
  },
];

export interface ShowroomFloorCategory {
  id: 'cores_solidas' | 'metalizados_marmorizados' | 'vitrine_3d';
  label: string;
  finishIds: string[];
}

export const SHOWROOM_FLOOR_CATEGORIES: ShowroomFloorCategory[] = [
  {
    id: 'cores_solidas',
    label: 'Cores Sólidas',
    finishIds: ['reference', 'burnt_cement_floor', 'solid_onyx', 'sand', 'platinum'],
  },
  {
    id: 'metalizados_marmorizados',
    label: 'Metalizados & Marmorizados',
    finishIds: ['carrara', 'onix', 'metallic_ocean', 'emerald', 'calacatta', 'corten', 'sahara', 'kintsugi'],
  },
  {
    id: 'vitrine_3d',
    label: '3D Prontos (Vitrine)',
    finishIds: ['ocean', 'river_pebbles_3d', 'geometric_3d_floor', 'flake_garage', 'terrazzo'],
  },
];

export const WALL_FINISHES: WallFinish[] = [
  // 1. Pintura Acetinada
  {
    id: 'paint',
    name: 'Off-White',
    swatch: '#f5f2eb',
    type: 'paint',
    color: 0xf5f2eb,
    category: 'satin_paint',
    description: 'Pintura acetinada lavável em tom off-white arquitetônico.',
    pricePerM2: WALL_PRICE_PER_M2_MAP.paint,
  },
  {
    id: 'paint-ice',
    name: 'Gelo',
    swatch: '#e8eef3',
    type: 'paint',
    color: 0xe8eef3,
    category: 'satin_paint',
    description: 'Pintura acetinada fria branco-gelo para máxima amplitude luminosa.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['paint-ice'],
  },
  {
    id: 'paint-urban-gray',
    name: 'Cinza Urbano',
    swatch: '#78818c',
    type: 'paint',
    color: 0x78818c,
    category: 'satin_paint',
    description: 'Pintura acetinada cinza contemporâneo de alto contraste.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['paint-urban-gray'],
  },
  // 2. Painel Ripado de Madeira
  {
    id: 'wood-slats',
    name: 'Ripado Freijó',
    swatch: '#9c663b',
    type: 'wood-slats',
    color: 0xffffff,
    category: 'wood_slats',
    variant: 'freijo',
    description: 'Painel ripado acústico em madeira Freijó natural aquecida.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['wood-slats'],
  },
  {
    id: 'wood-slats-imbuia',
    name: 'Ripado Imbuia',
    swatch: '#4a2b1a',
    type: 'wood-slats',
    color: 0xffffff,
    category: 'wood_slats',
    variant: 'imbuia',
    description: 'Ripado nobre em madeira Imbuia escura com alto contraste sofisticado.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['wood-slats-imbuia'],
  },
  {
    id: 'wood-slats-marupa',
    name: 'Ripado Marupá',
    swatch: '#d6bc96',
    type: 'wood-slats',
    color: 0xffffff,
    category: 'wood_slats',
    variant: 'marupa',
    description: 'Ripado claro em madeira Marupá com estética escandinava leve.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['wood-slats-marupa'],
  },
  // 3. Papel de Parede 3D
  {
    id: 'wallpaper-3d-geo',
    name: 'Geométrico 3D Prisma',
    swatch: '#dce3ec',
    type: 'wallpaper-3d',
    color: 0xffffff,
    category: 'wallpaper_3d',
    variant: 'geo',
    description: 'Relevo tridimensional facetado geométrico em acabamento mineral.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['wallpaper-3d-geo'],
  },
  {
    id: 'wallpaper-3d-waves',
    name: 'Ondas Esculpidas 3D',
    swatch: '#cfd8e3',
    type: 'wallpaper-3d',
    color: 0xffffff,
    category: 'wallpaper_3d',
    variant: 'waves',
    description: 'Textura 3D orgânica de ondas contínuas com jogo suave de sombras.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['wallpaper-3d-waves'],
  },
  {
    id: 'wallpaper-3d-modern',
    name: 'Padrão Moderno Hexa',
    swatch: '#2a3340',
    type: 'wallpaper-3d',
    color: 0xffffff,
    category: 'wallpaper_3d',
    variant: 'modern',
    description: 'Painel 3D hexagonal grafite com frisos metálicos champanhe.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['wallpaper-3d-modern'],
  },
  // 4. Cimento Queimado / Concreto Arquitetônico
  {
    id: 'cement',
    name: 'Cimento Queimado',
    swatch: '#8a8d91',
    type: 'cement',
    color: 0xffffff,
    category: 'concrete',
    description: 'Acabamento artesanal aveludado em cimento queimado contemporâneo.',
    pricePerM2: WALL_PRICE_PER_M2_MAP.cement,
  },
  {
    id: 'architectural-concrete',
    name: 'Concreto Arquitetônico',
    swatch: '#7d838a',
    type: 'architectural-concrete',
    color: 0xffffff,
    category: 'concrete',
    description: 'Concreto aparente moldado em placas com furos de tirante.',
    pricePerM2: WALL_PRICE_PER_M2_MAP['architectural-concrete'],
  },
  // Revestimentos marmorizados legados mantidos para compatibilidade
  {
    id: 'calacatta',
    name: 'Mármore Calacatta',
    swatch: '#ffffff',
    type: 'calacatta',
    color: 0xffffff,
    category: 'marble',
    pricePerM2: WALL_PRICE_PER_M2_MAP.calacatta,
  },
  {
    id: 'onix',
    name: 'Mármore Nero',
    swatch: '#16161a',
    type: 'onix',
    color: 0xffffff,
    category: 'marble',
    pricePerM2: WALL_PRICE_PER_M2_MAP.onix,
  },
];

export interface ShowroomWallCategory {
  id: 'wallpaper_3d' | 'wood_slats' | 'concrete' | 'satin_paint';
  label: string;
  subtitle: string;
  wallIds: string[];
}

export const SHOWROOM_WALL_CATEGORIES: ShowroomWallCategory[] = [
  {
    id: 'wallpaper_3d',
    label: 'Papel de Parede 3D',
    subtitle: 'Texturas tridimensionais, geométricos e padrões modernos',
    wallIds: ['wallpaper-3d-geo', 'wallpaper-3d-waves', 'wallpaper-3d-modern'],
  },
  {
    id: 'wood_slats',
    label: 'Painel Ripado de Madeira',
    subtitle: 'Freijó, Imbuia e Marupá',
    wallIds: ['wood-slats', 'wood-slats-imbuia', 'wood-slats-marupa'],
  },
  {
    id: 'concrete',
    label: 'Cimento Queimado / Concreto Arquitetônico',
    subtitle: 'Estética mineral e industrial contemporânea',
    wallIds: ['cement', 'architectural-concrete'],
  },
  {
    id: 'satin_paint',
    label: 'Pintura Acetinada',
    subtitle: 'Off-White, Gelo e Cinza Urbano',
    wallIds: ['paint', 'paint-ice', 'paint-urban-gray'],
  },
];

interface DraggableMenuProps {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  isCampaignMode?: boolean;
  onOpenCampaignOffice?: () => void;
  onSwitchToSandbox?: () => void;
  activeEnvironment: EnvironmentId;
  onSelectEnvironment?: (envId: EnvironmentId) => void;
  activeSubstrate?: SubstrateType;
  onSelectSubstrate?: (substrate: SubstrateType) => void;
  isSimActive?: boolean;
  onToggleSim?: () => void;
  isNight?: boolean;
  onToggleNight?: () => void;
  onSetNightMode?: (isNight: boolean) => void;
  isRoomCleared?: boolean;
  onToggleClearRoom?: () => void;
  onResetCamera?: () => void;
  onBackToMenu?: () => void;
  onSwitchToCampaign?: () => void;
  onOpenPortfolio?: () => void;
  areaM2: number;
  onChangeAreaM2: (area: number) => void;
  currentFinish: PorcelainFinish;
  onSelectFinish: (finish: PorcelainFinish) => void;
  currentWall: WallFinish;
  onSelectWall: (wall: WallFinish) => void;
  isWallPorcelainEnabled: boolean;
  onToggleWallPorcelain: (enabled: boolean) => void;
  currentTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  isSpikedShoesEquipped: boolean;
  onToggleSpikedShoes: (equipped: boolean) => void;
  isKneePadsEquipped: boolean;
  onToggleKneePads: (equipped: boolean) => void;
  isPainterSuitEquipped: boolean;
  onTogglePainterSuit: (equipped: boolean) => void;
  dinheiro: number;
  nivelProfissional: CareerLevel;
  tituloProfissional: CareerTitle;
  purchasedToolIds: string[];
  defectState: DefectState;
  onBuyTool: (toolId: string) => void;
  measurementMode: MeasurementMode;
  onStartMeasurement: (mode: MeasurementMode) => void;
  isSweeping: boolean;
  onToggleSweep: () => void;
  onFocusFace: () => void;
  onMovePaulao: (preset: 'center' | 'deck' | 'face' | 'boots' | 'profile' | 'fullbody') => void;
  onToggleLaser: () => void;
  isLaserOn: boolean;
  onDropWine: () => void;
  onCleanWine: () => void;
  activeSkinPreset: PaulaoSkinPreset;
  onSelectSkinPreset: (preset: PaulaoSkinPreset) => void;
  activePowerUp: PaulaoPowerUp;
  onSelectPowerUp: (powerUp: PaulaoPowerUp) => void;
  paulaoState?: PaulaoState;
  onUpdatePaulaoState?: (state: string) => void;
  isToolboxDropped?: boolean;
  onDropToolbox?: () => void;
  onCollectToolbox?: () => void;
}

export const DraggableMenu: React.FC<DraggableMenuProps> = ({
  isOpen,
  onOpenChange,
  isCampaignMode = false,
  onOpenCampaignOffice,
  onSwitchToSandbox,
  activeEnvironment,
  onSelectEnvironment,
  activeSubstrate = 'ceramic',
  onSelectSubstrate,
  isNight = false,
  onToggleNight,
  onSetNightMode,
  onResetCamera,
  onBackToMenu,
  onSwitchToCampaign,
  onOpenPortfolio,
  areaM2,
  currentFinish,
  currentWall,
}) => {
  const [position, setPosition] = useState({ x: 12, y: 12 });
  // Inicia recolhido por padrão para manter o viewport 3D livre
  const [internalMinimized, setInternalMinimized] = useState(true);
  const isMinimized = isOpen !== undefined ? !isOpen : internalMinimized;

  const setExpanded = useCallback(
    (open: boolean) => {
      if (isOpen === undefined) {
        setInternalMinimized(!open);
      }
      onOpenChange?.(open);
    },
    [isOpen, onOpenChange]
  );

  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, initialX: 0, initialY: 0 });
  const menuRef = useRef<HTMLDivElement>(null);

  useGamepadMenuNavigation({
    enabled: !isMinimized,
    containerRef: menuRef,
    onBack: () => setExpanded(false),
    allowStartAsBack: false,
    focusResetKey: `${!isMinimized}-${isCampaignMode ? 'campaign' : 'sandbox'}`,
  });

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isCampaignMode && !isMinimized) return;
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      initialX: position.x,
      initialY: position.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    const width = menuRef.current?.offsetWidth || 356;
    const height = menuRef.current?.offsetHeight || 60;

    const maxX = Math.max(12, window.innerWidth - width - 12);
    const maxY = Math.max(12, window.innerHeight - height - 20);

    const newX = Math.max(12, Math.min(maxX, dragStartRef.current.initialX + dx));
    const newY = Math.max(12, Math.min(maxY, dragStartRef.current.initialY + dy));

    setPosition({ x: newX, y: newY });
  }, []);

  const handlePointerUp = useCallback((e: PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement)?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [handlePointerMove, handlePointerUp]);

  const envSpec = ENVIRONMENTS_MAP[activeEnvironment];
  const subProfile = getSubstrateTechProfile(activeSubstrate);

  const containerStyle: React.CSSProperties =
    isCampaignMode && isMinimized
      ? { left: '14px', bottom: '56px' }
      : isCampaignMode && !isMinimized
        ? {
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            maxHeight: 'calc(100vh - 32px)',
          }
        : {
            left: `${position.x}px`,
            top: `${position.y}px`,
            maxHeight: isMinimized ? undefined : `calc(100vh - ${Math.max(position.y, 12) + 20}px)`,
          };

  return (
    <div
      ref={menuRef}
      data-testid="porcelanato-menu"
      data-minimized={isMinimized ? 'true' : 'false'}
      style={containerStyle}
      className={`fixed select-none transition-all pointer-events-auto ${
        isMinimized
          ? 'z-40 w-auto bg-transparent border-0 shadow-none'
          : 'z-[80] w-80 sm:w-[376px] flex flex-col epoxi-glass-panel rounded-2xl overflow-hidden'
      }`}
    >
      {isMinimized ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="toggle-porcelanato-menu-btn"
            onClick={() => setExpanded(true)}
            className="group relative w-11 h-11 rounded-2xl bg-slate-950/85 hover:bg-slate-900/95 border border-[#00A2FF]/45 hover:border-[#D4AF37]/75 shadow-[0_12px_28px_rgba(0,0,0,0.72)] backdrop-blur-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A2FF]"
            title="Abrir Menu da Gota / Pausa (Start)"
            aria-label="Abrir Menu da Gota"
          >
            <ResinDropIcon
              size={30}
              className="w-7 h-7 transition-all duration-200 group-hover:scale-105"
            />
          </button>
        </div>
      ) : (
        <>
          {/* Cabeçalho Profissional EPOXI PRO 3D */}
          <div
            onPointerDown={handlePointerDown}
            className={`flex-shrink-0 px-4 py-3 bg-white/[0.03] border-b border-white/10 ${
              isCampaignMode ? '' : 'cursor-grab active:cursor-grabbing'
            }`}
            title={isCampaignMode ? 'Menu de Pausa da Obra' : 'Arraste para mover o painel'}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {!isCampaignMode && (
                  <GripHorizontal className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-epoxi-display text-sm font-extrabold tracking-[0.12em] uppercase text-white leading-none flex items-center gap-1.5">
                    <span>EPOXI PRO</span>
                    <span className="text-[#00A2FF]">3D</span>
                  </div>
                  <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#D4AF37]/90 mt-1 truncate">
                    {isCampaignMode ? 'PAUSA · MENU DA GOTA' : 'PAUSA · CONTROLE DE CENÁRIO & OBRA'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onBackToMenu && (
                  <button
                    type="button"
                    data-testid="menu-header-exit-mode-btn"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={onBackToMenu}
                    className="w-8 h-8 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-white border border-white/10 hover:border-rose-400/50 transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A2FF]"
                    title="Voltar ao Menu Inicial"
                    aria-label="Voltar ao Menu Inicial"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  data-testid="toggle-porcelanato-menu-btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setExpanded(false)}
                  className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white border border-white/10 transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A2FF]"
                  title="Retomar Obra / Minimizar"
                  aria-label="Retomar Obra"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Identificação do Ambiente Atual */}
            <div className="mt-2.5 pt-2 border-t border-white/[0.07] flex items-center gap-2 text-[11px] text-slate-200">
              <Home className="w-3.5 h-3.5 text-[#00A2FF] shrink-0" />
              <span className="text-slate-400 font-medium">Ambiente Atual:</span>
              <span className="font-bold text-white truncate">
                {envSpec.shortLabel} ({areaM2} m²)
              </span>
            </div>
          </div>

          {/* Corpo do Painel de Cenário / Pausa */}
          <div className="flex-1 min-h-0 p-4 overflow-y-auto epoxi-scroll space-y-4 text-xs">
            {/* Ação principal de Pausa: Retomar Obra */}
            <button
              type="button"
              data-testid="resume-work-btn"
              data-gp-autofocus="true"
              onClick={() => setExpanded(false)}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs tracking-wide uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>Retomar Obra</span>
            </button>

            {!isCampaignMode && (
              <>
                {/* Atalho Direto para o Showroom & Orçamento (Modo Portfólio & Visualização) */}
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-400 font-medium">Especificação Ativa</span>
                    <span className="text-[#00A2FF] font-semibold">Showroom</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-200">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                      style={{ backgroundColor: currentFinish.swatch }}
                    />
                    <span className="font-semibold text-white truncate">{currentFinish.name}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-300 truncate">{currentWall.name}</span>
                  </div>
                  {onOpenPortfolio && (
                    <button
                      type="button"
                      data-testid="sandbox-open-portfolio-showroom-btn"
                      onClick={onOpenPortfolio}
                      className="w-full py-2 px-3 rounded-xl bg-[#00A2FF] hover:bg-[#1bb0ff] text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Abrir Showroom, Catálogo &amp; Orçamento</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}
                </div>

                {/* 1. Seletor de Ambientes */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Ambiente 3D</span>
                    </span>
                    <span className="font-epoxi-mono text-[11px] text-slate-400">{envSpec.areaM2} m²</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ENVIRONMENTS_LIST.map((env) => {
                      const isActive = env.id === activeEnvironment;
                      return (
                        <button
                          key={env.id}
                          type="button"
                          data-testid={`env-btn-${env.id}`}
                          onClick={() => onSelectEnvironment?.(env.id)}
                          className={`px-2 py-2 rounded-xl text-[11px] font-semibold transition-colors truncate border cursor-pointer ${
                            isActive
                              ? 'bg-[#00A2FF]/18 text-white border-[#00A2FF]/70'
                              : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border-white/10'
                          }`}
                          title={`${env.name} (${env.areaM2} m²)`}
                        >
                          {env.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Seletor de Substrato Base */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#00A2FF]" />
                      <span>Substrato Base</span>
                    </span>
                    <span className="text-[10.5px] text-slate-400">{subProfile.shortLabel}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SUBSTRATES_LIST.map((sub) => {
                      const isActive = sub.id === activeSubstrate;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          data-testid={`substrate-btn-${sub.id}`}
                          onClick={() => onSelectSubstrate?.(sub.id)}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-[11px] font-semibold transition-colors border text-left cursor-pointer ${
                            isActive
                              ? 'bg-[#00A2FF]/18 text-white border-[#00A2FF]/70'
                              : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border-white/10'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/35 flex-shrink-0"
                            style={{ backgroundColor: sub.swatch }}
                          />
                          <span className="truncate">{sub.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div
                    data-testid="menu-substrate-tech-summary"
                    className="p-2.5 rounded-xl bg-slate-950/65 border border-white/10 text-[10.5px] leading-relaxed space-y-1 text-slate-300"
                  >
                    <div className="font-semibold text-[#D4AF37]">
                      Ficha Técnica · {subProfile.shortLabel}
                    </div>
                    <p>
                      <strong className="text-slate-100">Desafio:</strong> {subProfile.mainChallenge}
                    </p>
                    <p>
                      <strong className="text-[#00A2FF]">Sistema:</strong> {subProfile.recommendedSystem}
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* 3. Iluminação: Dia / Noite + Resetar Câmera */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                <span className="flex items-center gap-1.5">
                  {isNight ? (
                    <Moon className="w-3.5 h-3.5 text-indigo-300" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-[#D4AF37]" />
                  )}
                  <span>Iluminação: Dia / Noite</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div
                  role="group"
                  aria-label="Controle de Iluminação Dia e Noite"
                  className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950/60 border border-white/10"
                >
                  <button
                    type="button"
                    data-testid="lighting-day-btn"
                    onClick={() =>
                      onSetNightMode ? onSetNightMode(false) : isNight && onToggleNight?.()
                    }
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      !isNight
                        ? 'bg-[#D4AF37] text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Dia</span>
                  </button>

                  <button
                    type="button"
                    data-testid="lighting-night-btn"
                    onClick={() =>
                      onSetNightMode ? onSetNightMode(true) : !isNight && onToggleNight?.()
                    }
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      isNight
                        ? 'bg-indigo-500 text-white'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Noite</span>
                  </button>
                </div>

                {onResetCamera && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetCamera();
                      if (isCampaignMode) setExpanded(false);
                    }}
                    className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 border border-white/10 transition-colors cursor-pointer"
                    title="Resetar ângulo da câmera"
                    aria-label="Resetar câmera"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* 4. Alternar Modo ou Voltar ao Menu Inicial */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              {!isCampaignMode && onSwitchToCampaign && (
                <button
                  type="button"
                  data-testid="sandbox-switch-to-campaign-btn"
                  onClick={onSwitchToCampaign}
                  className="w-full py-2 px-3 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#f3d474] border border-[#D4AF37]/40 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Ir para Ordem de Serviço (Modo Campanha)</span>
                </button>
              )}

              {isCampaignMode && onOpenCampaignOffice && (
                <button
                  type="button"
                  data-testid="pause-open-campaign-office-btn"
                  onClick={() => {
                    setExpanded(false);
                    onOpenCampaignOffice();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-400/50 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Abrir Celular / Escritório da Campanha</span>
                </button>
              )}

              {isCampaignMode && onSwitchToSandbox && (
                <button
                  type="button"
                  data-testid="campaign-switch-to-sandbox-btn"
                  onClick={() => {
                    setExpanded(false);
                    onSwitchToSandbox();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-[#00A2FF]/15 hover:bg-[#00A2FF]/25 text-[#7dd3fc] border border-[#00A2FF]/40 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Ir para Simulador Livre</span>
                </button>
              )}

              {onBackToMenu && (
                <button
                  type="button"
                  data-testid="pause-back-to-menu-btn"
                  onClick={() => {
                    setExpanded(false);
                    onBackToMenu();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/40 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar ao Menu Inicial</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
