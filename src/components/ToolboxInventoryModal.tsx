import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  PackageCheck,
  Shield,
  Ruler,
  Wrench,
  Sparkles,
  X,
  CheckCircle2,
  Lock,
  Gamepad2,
  Keyboard,
  ChevronLeft,
  ChevronRight,
  Hand,
  FolderOpen,
} from 'lucide-react';
import { ToolThumbnail } from './ToolThumbnail.tsx';
import type { ToolboxInventorySnapshot } from '../scene/engine.ts';

export type ToolboxCategoryKey = 'epis' | 'medicao' | 'preparacao' | 'aplicacao';

export interface ToolboxInventoryItemDef {
  id: string;
  name: string;
  subtitle: string;
  kind: 'epi' | 'hand_tool';
  kitBadge?: string;
  kitIconSrcs?: string[];
  kitFanType?: 'reparo_3x1' | 'primer_2x1';
}

export interface ToolboxCategoryDef {
  key: ToolboxCategoryKey;
  label: string;
  shortLabel: string;
  items: ToolboxInventoryItemDef[];
}

const TOOLBOX_CATEGORIES: ToolboxCategoryDef[] = [
  {
    key: 'epis',
    label: 'EPIs / Proteção',
    shortLabel: 'EPIs',
    items: [
      {
        id: 'knee_pads',
        name: 'Joelheira em Gel',
        subtitle: 'Protege os joelhos ao lixar, aplicar primer e nivelar (+3.5x resistência).',
        kind: 'epi',
      },
      {
        id: 'spiked_shoes',
        name: 'Sapato Prego',
        subtitle: 'Permite caminhar sobre a resina fresca sem deixar marcas de pisada.',
        kind: 'epi',
      },
      {
        id: 'oculos_protecao',
        name: 'Óculos de Proteção',
        subtitle: 'Protege os olhos contra respingos de resina epóxi e poeira de lixamento.',
        kind: 'epi',
      },
    ],
  },
  {
    key: 'medicao',
    label: 'Medição',
    shortLabel: 'Medição',
    items: [
      {
        id: 'laser_meter',
        name: 'Trena a Laser',
        subtitle: 'Mede comprimento e largura com feixe digital para calcular os m².',
        kind: 'hand_tool',
      },
      {
        id: 'manual_tape',
        name: 'Trena Manual 5m',
        subtitle: 'Fita métrica física 3D para travar na parede e medir o cômodo.',
        kind: 'hand_tool',
      },
      {
        id: 'spirit_level',
        name: 'Régua de Nível',
        subtitle: 'Confere caimento e nivela pontos altos no contrapiso ou massa.',
        kind: 'hand_tool',
      },
    ],
  },
  {
    key: 'preparacao',
    label: 'Preparação & Acabamento',
    shortLabel: 'Preparação',
    items: [
      {
        id: 'degreaser_bottle',
        name: 'Desengraxante',
        subtitle: 'Borrifador alcalino que remove gordura, óleo e sujeira pesada do piso.',
        kind: 'hand_tool',
      },
      {
        id: 'primer_gallon',
        name: 'Kit Primer Selador + Rolo Anti-Gota',
        subtitle: 'Aplica o Primer Selador no piso e já espalha/sela com o Rolo Anti-Gota.',
        kind: 'hand_tool',
        kitBadge: 'KIT 2×1',
        kitIconSrcs: [
          '/assets/icons/kit_primer_rolo.webp',
          '/assets/icons/kit_primer_rolo.webp.webp',
        ],
        kitFanType: 'primer_2x1',
      },
      {
        id: 'primer_putty',
        name: 'Kit Reparo: Espátula + Massa Epóxi + Desempenadeira',
        subtitle: 'Remove placas ocas com a espátula, preenche com massa epóxi e nivela com a desempenadeira.',
        kind: 'hand_tool',
        kitBadge: 'KIT 3×1',
        kitIconSrcs: [
          '/assets/icons/kit_reparo_triplo.webp',
          '/assets/icons/kit_reparo_triplo.webp.webp',
        ],
        kitFanType: 'reparo_3x1',
      },
      {
        id: 'orbital_sander',
        name: 'Lixadeira Orbital',
        subtitle: 'Abre micro-ranhuras na cerâmica removendo o brilho para ancoragem.',
        kind: 'hand_tool',
      },
      {
        id: 'rubber_mallet',
        name: 'Martelo de Borracha',
        subtitle: 'Inspeciona som oco em placas cerâmicas soltas antes do preparo.',
        kind: 'hand_tool',
      },
    ],
  },
  {
    key: 'aplicacao',
    label: 'Aplicação',
    shortLabel: 'Aplicação',
    items: [
      {
        id: 'rodo_nivelador',
        name: 'Rodo Nivelador',
        subtitle: 'Lâmina lisa para abrir e distribuir a poça inicial de epóxi.',
        kind: 'hand_tool',
      },
      {
        id: 'rodo_dentado',
        name: 'Rodo Dentado 2mm',
        subtitle: 'Calibra a espessura uniforme da camada autonivelante de resina.',
        kind: 'hand_tool',
      },
      {
        id: 'rolo_quebra_bolhas',
        name: 'Rolo Fura-Bolhas',
        subtitle: 'Desaera a resina fresca eliminando microbolhas aprisionadas.',
        kind: 'hand_tool',
      },
      {
        id: 'soprador_termico',
        name: 'Soprador Térmico',
        subtitle: 'Acabamento final com ar quente para estourar bolhas superficiais.',
        kind: 'hand_tool',
      },
    ],
  },
];

const DRILL_MIXER_ITEM: ToolboxInventoryItemDef = {
  id: 'drill_mixer',
  name: 'Misturador Mecânico',
  subtitle: 'Mistura Componente A + B em RPM controlado antes de despejar no piso.',
  kind: 'hand_tool',
};

export interface ToolboxInventoryModalProps {
  isOpen: boolean;
  snapshot: ToolboxInventorySnapshot;
  isGamepadConnected?: boolean;
  recommendedItemIds?: string[];
  onEquipTool: (toolId: string) => void;
  onStoreTool: (toolId: string) => void;
  onClose: () => void;
}

type ToolboxGamepadAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'tab_prev'
  | 'tab_next'
  | 'equip'
  | 'store'
  | 'close'
  | 'slot_next';

function renderCategoryIcon(key: ToolboxCategoryKey) {
  switch (key) {
    case 'epis':
      return <Shield className="w-3.5 h-3.5 shrink-0" />;
    case 'medicao':
      return <Ruler className="w-3.5 h-3.5 shrink-0" />;
    case 'preparacao':
      return <Wrench className="w-3.5 h-3.5 shrink-0" />;
    case 'aplicacao':
      return <Sparkles className="w-3.5 h-3.5 shrink-0" />;
  }
}

interface KitThumbnailProps {
  toolId: string;
  alt: string;
  iconSrcs: string[];
  fanType: 'reparo_3x1' | 'primer_2x1';
  highlighted?: boolean;
  className?: string;
}

const KitThumbnail: React.FC<KitThumbnailProps> = ({
  toolId,
  alt,
  iconSrcs,
  fanType,
  highlighted = false,
  className = 'w-16 h-16 rounded-xl shrink-0',
}) => {
  const [srcIdx, setSrcIdx] = useState(0);
  const [failedFanAssets, setFailedFanAssets] = useState<Record<string, boolean>>({});

  const activeSrc = srcIdx < iconSrcs.length ? iconSrcs[srcIdx] : null;
  const frameClass = highlighted
    ? 'bg-slate-800/95 border border-amber-400/60 shadow-md shadow-amber-500/15'
    : 'bg-slate-900/90 border border-slate-700/80';

  if (activeSrc) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center p-1 ${frameClass} ${className}`}
      >
        <img
          src={activeSrc}
          alt={alt}
          draggable={false}
          onError={() => setSrcIdx((prev) => prev + 1)}
          className="w-full h-full object-contain drop-shadow-sm select-none"
        />
      </div>
    );
  }

  const markFanAssetFailed = (key: string) => {
    setFailedFanAssets((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  if (fanType === 'reparo_3x1') {
    return (
      <div
        aria-label={alt}
        className={`relative overflow-hidden flex items-center justify-center ${frameClass} ${className}`}
      >
        {!failedFanAssets.espatula && (
          <img
            src="/assets/icons/espatula.webp"
            alt=""
            aria-hidden="true"
            draggable={false}
            onError={() => markFanAssetFailed('espatula')}
            className="absolute left-0.5 bottom-1 w-9 h-9 object-contain -rotate-12 opacity-90 drop-shadow-sm pointer-events-none select-none"
          />
        )}
        {!failedFanAssets.desempenadeira && (
          <img
            src="/assets/icons/desempenadeira.webp"
            alt=""
            aria-hidden="true"
            draggable={false}
            onError={() => markFanAssetFailed('desempenadeira')}
            className="absolute right-0.5 bottom-1 w-9 h-9 object-contain rotate-12 opacity-90 drop-shadow-sm pointer-events-none select-none"
          />
        )}
        <div className="relative z-10 w-10 h-10 translate-y-0.5 drop-shadow-md pointer-events-none">
          <ToolThumbnail
            toolId={toolId}
            alt={alt}
            highlighted={false}
            className="w-full h-full rounded-lg"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label={alt}
      className={`relative overflow-hidden flex items-center justify-center ${frameClass} ${className}`}
    >
      {!failedFanAssets.rolo && (
        <img
          src="/assets/icons/rolo_fura_bolhas.webp"
          alt=""
          aria-hidden="true"
          draggable={false}
          onError={() => markFanAssetFailed('rolo')}
          className="absolute right-0.5 top-1 w-10 h-10 object-contain rotate-12 opacity-95 drop-shadow-sm pointer-events-none select-none"
        />
      )}
      <div className="relative z-10 w-10 h-10 -translate-x-1.5 translate-y-1 -rotate-6 drop-shadow-md pointer-events-none">
        <ToolThumbnail
          toolId={toolId}
          alt={alt}
          highlighted={false}
          className="w-full h-full rounded-lg"
        />
      </div>
    </div>
  );
};

function normalizeStageText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ');
}

function classifyStageCategoryFromText(rawText: string): ToolboxCategoryKey | null {
  const text = normalizeStageText(rawText);
  if (!text.trim()) return null;

  if (
    /\b(rodo|fura\s+bolhas?|quebra\s+bolhas?|soprador|termic\w*|drill\s+mixer|misturador|heat\s+gun)\b/.test(
      text
    )
  ) {
    return 'aplicacao';
  }

  if (
    /\b(limp\w*|desengrax\w*|degreas\w*|aspirad\w*|aspirar|vacuum|martel\w*|mallet|espatul\w*|spatul\w*|massa|putty|desempenad\w*|trowel|primer|selador|anti\s+gota|antigota|lixad\w*|lixar|lixamento|sander)\b/.test(
      text
    )
  ) {
    return 'preparacao';
  }

  if (
    /\b(medic\w*|medir|trena|laser|tape|spirit\s+level|regua\s+de\s+nivel|nivel|level)\b/.test(
      text
    )
  ) {
    return 'medicao';
  }

  if (
    /\b(epi|epis|joelheir\w*|knee\s+pads?|sapato\s+prego|spiked\s+shoes?|oculos|safety\s+glasses)\b/.test(
      text
    )
  ) {
    return 'epis';
  }

  return null;
}

function classifyUnambiguousHudCategory(rawText: string): ToolboxCategoryKey | null {
  const text = normalizeStageText(rawText);
  if (!text.trim()) return null;

  const matches: ToolboxCategoryKey[] = [];
  if (
    /\b(rodo|fura\s+bolhas?|quebra\s+bolhas?|soprador|termic\w*|drill\s+mixer|misturador|heat\s+gun)\b/.test(
      text
    )
  ) {
    matches.push('aplicacao');
  }
  if (
    /\b(limp\w*|desengrax\w*|degreas\w*|aspirad\w*|aspirar|vacuum|martel\w*|mallet|espatul\w*|spatul\w*|massa|putty|desempenad\w*|trowel|primer|selador|anti\s+gota|antigota|lixad\w*|lixar|lixamento|sander)\b/.test(
      text
    )
  ) {
    matches.push('preparacao');
  }
  if (
    /\b(medic\w*|medir|trena|laser|tape|spirit\s+level|regua\s+de\s+nivel|nivel|level)\b/.test(
      text
    )
  ) {
    matches.push('medicao');
  }

  return matches.length === 1 ? matches[0] : null;
}

function resolveInitialToolboxTabIndex(
  categories: ToolboxCategoryDef[],
  recommendedItemIds: string[],
  snapshot: ToolboxInventorySnapshot
): number {
  const findTabIndexByKey = (key: ToolboxCategoryKey): number => {
    const idx = categories.findIndex((cat) => cat.key === key);
    return idx >= 0 ? idx : 0;
  };

  const findCategoryKeyByItemId = (itemId: string): ToolboxCategoryKey | null => {
    for (const cat of categories) {
      if (cat.items.some((item) => item.id === itemId)) {
        return cat.key;
      }
    }
    return classifyStageCategoryFromText(itemId);
  };

  // 1. Prioriza a aba da etapa ativa a partir dos itens recomendados (Medição / Preparação / Aplicação antes de EPIs)
  let hasRecommendedEpi = false;
  for (const id of recommendedItemIds) {
    const catKey = findCategoryKeyByItemId(id);
    if (catKey && catKey !== 'epis') {
      return findTabIndexByKey(catKey);
    }
    if (catKey === 'epis') {
      hasRecommendedEpi = true;
    }
  }
  if (hasRecommendedEpi) {
    return findTabIndexByKey('epis');
  }

  // 2. Verifica campos de etapa/missão eventualmente expostos no snapshot em runtime
  const snapshotRecord = snapshot as unknown as Record<string, unknown>;
  const stageFieldKeys = [
    'activeStage',
    'currentStage',
    'stage',
    'currentStep',
    'missionStep',
    'step',
    'activeMission',
    'mission',
    'missionTitle',
    'missionLabel',
    'objective',
    'phase',
    'currentPhase',
  ];
  for (const fieldKey of stageFieldKeys) {
    const val = snapshotRecord[fieldKey];
    if (typeof val === 'string' && val.trim()) {
      const catKey = classifyStageCategoryFromText(val);
      if (catKey) return findTabIndexByKey(catKey);
    }
  }

  // 3. Fallback seguro: lê banner curto de missão/objetivo ativo no HUD (fora do modal)
  if (typeof document !== 'undefined') {
    const hudCandidates = document.querySelectorAll<HTMLElement>(
      '[data-testid*="mission"], [data-testid*="objective"], [data-testid*="active-step"], [data-testid*="current-step"], [data-testid*="stage"], [data-testid*="task"]'
    );
    for (const el of Array.from(hudCandidates)) {
      if (el.closest('[data-testid="toolbox-inventory-modal"]')) continue;
      const text = (el.textContent ?? '').trim();
      if (!text || text.length > 220) continue;
      const catKey = classifyUnambiguousHudCategory(text);
      if (catKey) {
        return findTabIndexByKey(catKey);
      }
    }
  }

  // 4. Fallback final: aba da ferramenta atualmente empunhada nas mãos (quando não for EPI)
  for (const handId of [snapshot.rightItemId, snapshot.leftItemId]) {
    if (!handId) continue;
    const catKey = findCategoryKeyByItemId(handId);
    if (catKey && catKey !== 'epis') {
      return findTabIndexByKey(catKey);
    }
  }

  return findTabIndexByKey('epis');
}

export const ToolboxInventoryModal: React.FC<ToolboxInventoryModalProps> = ({
  isOpen,
  snapshot,
  isGamepadConnected = false,
  recommendedItemIds = [],
  onEquipTool,
  onStoreTool,
  onClose,
}) => {
  const [activeTabIdx, setActiveTabIdx] = useState<number>(() =>
    resolveInitialToolboxTabIndex(TOOLBOX_CATEGORIES, recommendedItemIds, snapshot)
  );
  const [focusedItemIdx, setFocusedItemIdx] = useState<number>(0);
  const [isStoreCurrentFocused, setIsStoreCurrentFocused] = useState<boolean>(false);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const storeCurrentBtnRef = useRef<HTMLButtonElement | null>(null);

  const equippedToolIds = useMemo(() => {
    const ids: string[] = [];
    if (snapshot.rightItemId) ids.push(snapshot.rightItemId);
    if (snapshot.leftItemId && snapshot.leftItemId !== snapshot.rightItemId) {
      ids.push(snapshot.leftItemId);
    }
    return ids;
  }, [snapshot.rightItemId, snapshot.leftItemId]);
  const equippedToolId = equippedToolIds[0] ?? null;
  const hasEquippedTool = Boolean(equippedToolId);
  const effectiveStoreCurrentFocused = isStoreCurrentFocused && hasEquippedTool;

  const categories = useMemo(() => {
    return TOOLBOX_CATEGORIES.map((cat) => {
      if (cat.key === 'aplicacao' && snapshot.isDrillStoredInToolbox) {
        return {
          ...cat,
          items: [...cat.items, DRILL_MIXER_ITEM],
        };
      }
      return cat;
    });
  }, [snapshot.isDrillStoredInToolbox]);

  const activeCategory = categories[activeTabIdx] ?? categories[0];
  const items = activeCategory.items;
  const clampedItemIdx = Math.min(focusedItemIdx, Math.max(0, items.length - 1));
  const focusedItem = items[clampedItemIdx] ?? items[0];

  const lockedSet = useMemo(() => new Set(snapshot.lockedToolIds), [snapshot.lockedToolIds]);
  const recommendedSet = useMemo(() => new Set(recommendedItemIds), [recommendedItemIds]);

  const getItemStatus = useCallback(
    (item: ToolboxInventoryItemDef) => {
      const isLocked = lockedSet.has(item.id);
      if (isLocked) {
        return {
          status: 'locked' as const,
          label: 'Bloqueado na Loja',
          locationBadge: 'Loja Supply',
          canEquip: false,
          canStore: false,
          handLabel: null as string | null,
        };
      }

      if (item.id === 'knee_pads') {
        const equipped = snapshot.hasKneePads;
        return {
          status: equipped ? ('equipped' as const) : ('available' as const),
          label: equipped ? 'Equipado nos Joelhos' : 'Disponível na Caixa',
          locationBadge: equipped ? 'Nos Joelhos' : 'Na Caixa',
          canEquip: !equipped,
          canStore: equipped,
          handLabel: null,
        };
      }

      if (item.id === 'spiked_shoes') {
        const equipped = snapshot.hasSpikedShoes;
        return {
          status: equipped ? ('equipped' as const) : ('available' as const),
          label: equipped ? 'Equipado nos Pés' : 'Disponível na Caixa',
          locationBadge: equipped ? 'Nos Pés' : 'Na Caixa',
          canEquip: !equipped,
          canStore: equipped,
          handLabel: null,
        };
      }

      if (item.id === 'oculos_protecao') {
        const equipped = snapshot.hasSafetyGlasses;
        return {
          status: equipped ? ('equipped' as const) : ('available' as const),
          label: equipped ? 'Equipado no Rosto' : 'Disponível na Caixa',
          locationBadge: equipped ? 'No Rosto' : 'Na Caixa',
          canEquip: !equipped,
          canStore: equipped,
          handLabel: null,
        };
      }

      const inRight = snapshot.rightItemId === item.id;
      const inLeft = snapshot.leftItemId === item.id;
      const inBoth = inRight && inLeft;
      const inHand = inRight || inLeft;

      let handLabel: string | null = null;
      let locationBadge = 'Na Caixa';
      let label = 'Disponível na Caixa';

      if (inBoth) {
        handLabel = 'Ambas as Mãos';
        locationBadge = 'Bimanual';
        label = 'Equipado (Bimanual)';
      } else if (inRight) {
        handLabel = 'Mão Direita';
        locationBadge = 'Mão Direita';
        label = 'Equipado (Mão Dir.)';
      } else if (inLeft) {
        handLabel = 'Mão Esquerda';
        locationBadge = 'Mão Esquerda';
        label = 'Equipado (Mão Esq.)';
      }

      return {
        status: inHand ? ('in_hand' as const) : ('available' as const),
        label,
        locationBadge,
        canEquip: !inHand,
        canStore: inHand,
        handLabel,
      };
    },
    [lockedSet, snapshot.hasKneePads, snapshot.hasSpikedShoes, snapshot.hasSafetyGlasses, snapshot.leftItemId, snapshot.rightItemId]
  );

  // Sincroniza refs para leitura atômica sem recriar listeners a cada render
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const clampedItemIdxRef = useRef(clampedItemIdx);
  clampedItemIdxRef.current = clampedItemIdx;
  const activeTabIdxRef = useRef(activeTabIdx);
  activeTabIdxRef.current = activeTabIdx;
  const categoriesRef = useRef(categories);
  categoriesRef.current = categories;
  const getItemStatusRef = useRef(getItemStatus);
  getItemStatusRef.current = getItemStatus;
  const equippedToolIdsRef = useRef(equippedToolIds);
  equippedToolIdsRef.current = equippedToolIds;
  const hasEquippedToolRef = useRef(hasEquippedTool);
  hasEquippedToolRef.current = hasEquippedTool;
  const isStoreCurrentFocusedRef = useRef(effectiveStoreCurrentFocused);
  isStoreCurrentFocusedRef.current = effectiveStoreCurrentFocused;
  const onEquipToolRef = useRef(onEquipTool);
  onEquipToolRef.current = onEquipTool;
  const onStoreToolRef = useRef(onStoreTool);
  onStoreToolRef.current = onStoreTool;
  const recommendedItemIdsRef = useRef(recommendedItemIds);
  recommendedItemIdsRef.current = recommendedItemIds;
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Debounce atômico para eventos discretos e rastreamento da origem de navegação
  const lastKeyboardTimeRef = useRef<number>(0);
  const lastGamepadTimeRef = useRef<number>(0);
  const lastNonPointerNavTimeRef = useRef<number>(0);
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const navSourceRef = useRef<'keyboard' | 'gamepad' | 'pointer'>('keyboard');

  // Seleciona automaticamente a aba da etapa/missão ativa e posiciona foco inicial ao abrir o modal
  useEffect(() => {
    if (isOpen) {
      navSourceRef.current = 'keyboard';
      lastNonPointerNavTimeRef.current = performance.now();
      setActiveTabIdx(
        resolveInitialToolboxTabIndex(
          categoriesRef.current,
          recommendedItemIdsRef.current,
          snapshotRef.current
        )
      );
      setFocusedItemIdx(0);
      setIsStoreCurrentFocused(hasEquippedToolRef.current);
    }
  }, [isOpen]);

  // Limpa foco do botão de devolução se as mãos ficarem livres com o modal aberto
  useEffect(() => {
    if (!hasEquippedTool && isStoreCurrentFocused) {
      setIsStoreCurrentFocused(false);
    }
  }, [hasEquippedTool, isStoreCurrentFocused]);

  // Rolagem vertical automática para manter o slot focado visível dentro do contêiner
  useEffect(() => {
    if (!isOpen) return;
    if (navSourceRef.current === 'pointer') return;
    const rafId = requestAnimationFrame(() => {
      if (effectiveStoreCurrentFocused) {
        if (gridRef.current) gridRef.current.scrollTop = 0;
        storeCurrentBtnRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return;
      }
      const targetEl = cardRefs.current[clampedItemIdx];
      if (!targetEl) return;
      targetEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(rafId);
  }, [clampedItemIdx, isOpen, activeTabIdx, effectiveStoreCurrentFocused]);

  const handleSwitchTab = useCallback((nextIdx: number) => {
    const total = categoriesRef.current.length;
    const normalized = ((nextIdx % total) + total) % total;
    navSourceRef.current = 'keyboard';
    lastNonPointerNavTimeRef.current = performance.now();
    setActiveTabIdx(normalized);
    setFocusedItemIdx(0);
    setIsStoreCurrentFocused(false);
  }, []);

  // Devolve imediatamente a(s) ferramenta(s) atualmente equipada(s) nas mãos e fecha o modal
  const triggerStoreCurrentAndClose = useCallback(() => {
    const currentEquippedIds = equippedToolIdsRef.current;
    if (currentEquippedIds.length === 0) return;
    for (const prevId of currentEquippedIds) {
      onStoreToolRef.current(prevId);
    }
    setIsStoreCurrentFocused(false);
    onCloseRef.current();
  }, []);

  // Troca automática: ao equipar qualquer kit/ferramenta de mão, devolve automaticamente o item anterior
  const equipItemWithAutoSwap = useCallback((item: ToolboxInventoryItemDef) => {
    const info = getItemStatusRef.current(item);
    if (!info.canEquip) return;
    if (item.kind === 'hand_tool') {
      for (const prevId of equippedToolIdsRef.current) {
        if (prevId !== item.id) {
          onStoreToolRef.current(prevId);
        }
      }
    }
    onEquipToolRef.current(item.id);
  }, []);

  const triggerEquipSlot = useCallback(
    (slotIdx: number) => {
      const currentItems = itemsRef.current;
      const item = currentItems[slotIdx];
      if (!item) return;
      equipItemWithAutoSwap(item);
    },
    [equipItemWithAutoSwap]
  );

  const triggerStoreSlot = useCallback((slotIdx: number) => {
    const currentItems = itemsRef.current;
    const item = currentItems[slotIdx];
    if (!item) return;
    const info = getItemStatusRef.current(item);
    if (!info.canStore) return;
    onStoreToolRef.current(item.id);
  }, []);

  const triggerToggleSlot = useCallback(
    (slotIdx: number) => {
      const currentItems = itemsRef.current;
      const item = currentItems[slotIdx];
      if (!item) return;
      const info = getItemStatusRef.current(item);
      if (info.canEquip) {
        equipItemWithAutoSwap(item);
      } else if (info.canStore) {
        onStoreToolRef.current(item.id);
      }
    },
    [equipItemWithAutoSwap]
  );

  const getGridColumnCount = useCallback((): number => {
    const first = cardRefs.current[0];
    const second = cardRefs.current[1];
    if (first && second) {
      const r0 = first.getBoundingClientRect();
      const r1 = second.getBoundingClientRect();
      if (r0.width > 0 && r1.width > 0) {
        return Math.abs(r1.top - r0.top) < 12 ? 2 : 1;
      }
    }
    if (typeof window === 'undefined') return 2;
    return window.innerWidth >= 640 ? 2 : 1;
  }, []);

  const moveFocus = useCallback((dir: 'up' | 'down' | 'left' | 'right', source: 'keyboard' | 'gamepad' = 'keyboard') => {
    const currentItems = itemsRef.current;
    const total = currentItems.length;
    if (total === 0) return;

    navSourceRef.current = source;
    lastNonPointerNavTimeRef.current = performance.now();

    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    // Se foco está no botão de devolução rápida no topo, ArrowDown desce para o Slot #1
    if (isStoreCurrentFocusedRef.current) {
      if (dir === 'down') {
        setIsStoreCurrentFocused(false);
        setFocusedItemIdx(0);
      }
      return;
    }

    const cols = getGridColumnCount();
    const curIdx = Math.max(0, Math.min(clampedItemIdxRef.current, total - 1));

    // Na primeira linha de slots, ArrowUp sobe para o botão de devolução rápida se houver ferramenta equipada
    if (dir === 'up' && curIdx - cols < 0 && hasEquippedToolRef.current) {
      setIsStoreCurrentFocused(true);
      return;
    }

    if (total <= 1) return;

    setFocusedItemIdx((prev) => {
      const cur = Math.max(0, Math.min(prev, total - 1));
      if (dir === 'left') {
        return cur > 0 ? cur - 1 : 0;
      }
      if (dir === 'right') {
        return cur + 1 < total ? cur + 1 : total - 1;
      }
      if (dir === 'up') {
        const next = cur - cols;
        return next >= 0 ? next : cur;
      }
      const currentRow = Math.floor(cur / cols);
      const nextRowStart = (currentRow + 1) * cols;
      if (nextRowStart < total) {
        return Math.min(cur + cols, total - 1);
      }
      return cur;
    });
  }, [getGridColumnCount]);

  // Navegação unificada por teclado:
  // - Teclas [1..9]: Selecionam o Slot #1..#9 da categoria ativa. Se já estiver selecionado, equipa/usa direto!
  // - Tab / Shift+Tab ou [ / ]: Alternam abas de categoria (sem conflito com slots numéricos)
  // - Setas ou WASD: Navegam entre o botão de guardar rápido no topo e os cards
  // - Enter / X: Confirma o botão de guardar focado ou equipa o slot focado (com troca automática)
  // - R / Backspace: Guarda imediatamente a ferramenta equipada nas mãos (Mãos Livres) e fecha
  // - Q / G / Delete: Guarda o slot focado na caixa
  // - Esc: Fecha o inventário
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const key = e.key.toLowerCase();
      const isArrowOrWasd =
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        key === 'a' ||
        key === 'd' ||
        key === 'w' ||
        key === 's';
      const isTabKey =
        e.key === 'Tab' || e.key === '[' || e.key === ']' || e.key === 'PageUp' || e.key === 'PageDown';
      const isSlotNumberKey = /^[1-9]$/.test(e.key);
      const isEquipKey = e.key === 'Enter' || key === 'x' || e.key === ' ' || e.code === 'Space';
      const isQuickStoreCurrentKey = key === 'r' || e.key === 'Backspace';
      const isStoreKey = key === 'q' || key === 'g' || e.key === 'Delete';
      const isCloseKey = e.key === 'Escape';

      if (
        !isArrowOrWasd &&
        !isTabKey &&
        !isSlotNumberKey &&
        !isEquipKey &&
        !isQuickStoreCurrentKey &&
        !isStoreKey &&
        !isCloseKey
      ) {
        return;
      }

      // Bloqueia propagação/comportamento padrão imediatamente antes do debounce para impedir vazamento ao fundo
      e.preventDefault();
      e.stopPropagation();

      const now = performance.now();
      if (now - lastKeyboardTimeRef.current < 65) return;
      lastKeyboardTimeRef.current = now;

      // Fechar modal
      if (isCloseKey) {
        onCloseRef.current();
        return;
      }

      // Alternar abas de categoria: Tab / Shift+Tab ou [ / ]
      if (isTabKey) {
        const curTab = activeTabIdxRef.current;
        if (e.key === '[' || e.key === 'PageUp' || (e.key === 'Tab' && e.shiftKey)) {
          handleSwitchTab(curTab - 1);
        } else {
          handleSwitchTab(curTab + 1);
        }
        return;
      }

      // Seleção rápida de slots por teclas 1..9
      if (isSlotNumberKey) {
        if (e.repeat) return;
        const slotIdx = Number(e.key) - 1;
        const currentItems = itemsRef.current;
        if (slotIdx >= 0 && slotIdx < currentItems.length) {
          navSourceRef.current = 'keyboard';
          lastNonPointerNavTimeRef.current = now;
          if (!isStoreCurrentFocusedRef.current && clampedItemIdxRef.current === slotIdx) {
            // Já estava selecionado: aciona uso/equipe direto!
            triggerToggleSlot(slotIdx);
          } else {
            // Seleciona o slot especificado
            setIsStoreCurrentFocused(false);
            setFocusedItemIdx(slotIdx);
          }
        }
        return;
      }

      // Movimentação de foco pelos slots e botão rápido no topo
      if (e.key === 'ArrowLeft' || key === 'a') {
        moveFocus('left', 'keyboard');
        return;
      }
      if (e.key === 'ArrowRight' || key === 'd') {
        moveFocus('right', 'keyboard');
        return;
      }
      if (e.key === 'ArrowUp' || key === 'w') {
        moveFocus('up', 'keyboard');
        return;
      }
      if (e.key === 'ArrowDown' || key === 's') {
        moveFocus('down', 'keyboard');
        return;
      }

      // Ação rápida de devolução da ferramenta atual (Mãos Livres) e fechamento
      if (isQuickStoreCurrentKey) {
        if (e.repeat) return;
        if (hasEquippedToolRef.current) {
          triggerStoreCurrentAndClose();
        } else {
          triggerStoreSlot(clampedItemIdxRef.current);
        }
        return;
      }

      // Ações discretas de equipar e guardar
      if (isEquipKey) {
        if (e.repeat) return;
        if (isStoreCurrentFocusedRef.current && hasEquippedToolRef.current) {
          triggerStoreCurrentAndClose();
        } else {
          triggerEquipSlot(clampedItemIdxRef.current);
        }
        return;
      }
      if (isStoreKey) {
        if (e.repeat) return;
        if (isStoreCurrentFocusedRef.current && hasEquippedToolRef.current) {
          triggerStoreCurrentAndClose();
        } else {
          triggerStoreSlot(clampedItemIdxRef.current);
        }
        return;
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    isOpen,
    handleSwitchTab,
    moveFocus,
    triggerEquipSlot,
    triggerStoreSlot,
    triggerToggleSlot,
    triggerStoreCurrentAndClose,
  ]);

  // Navegação unificada por Gamepad PS4:
  // - L1 / R1: Abas de categoria
  // - D-Pad / Stick: Navega entre botão de guardar rápido e slots
  // - Quadrado (▢): Guarda imediatamente a ferramenta atual (Mãos Livres) e fecha, ou cicla slot se mãos livres
  // - Cruz (✕): Confirma devolução rápida se focado ou equipa slot focado (troca automática)
  // - Triângulo (△): Guarda slot focado
  // - Círculo (⭕): Fecha modal
  useEffect(() => {
    if (!isOpen) return;

    const onGamepadAction = (ev: Event) => {
      const action = (ev as CustomEvent<{ action?: ToolboxGamepadAction }>).detail?.action;
      if (!action) return;

      ev.preventDefault();
      ev.stopPropagation();

      const now = performance.now();
      if (now - lastGamepadTimeRef.current < 75) return;
      lastGamepadTimeRef.current = now;

      if (action === 'close') {
        onCloseRef.current();
      } else if (action === 'tab_prev') {
        handleSwitchTab(activeTabIdxRef.current - 1);
      } else if (action === 'tab_next') {
        handleSwitchTab(activeTabIdxRef.current + 1);
      } else if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
        moveFocus(action, 'gamepad');
      } else if (action === 'slot_next') {
        if (hasEquippedToolRef.current) {
          triggerStoreCurrentAndClose();
          return;
        }
        const currentItems = itemsRef.current;
        if (currentItems.length > 0) {
          navSourceRef.current = 'gamepad';
          lastNonPointerNavTimeRef.current = now;
          setIsStoreCurrentFocused(false);
          setFocusedItemIdx((prev) => (prev + 1) % currentItems.length);
        }
      } else if (action === 'equip') {
        if (isStoreCurrentFocusedRef.current && hasEquippedToolRef.current) {
          triggerStoreCurrentAndClose();
        } else {
          triggerEquipSlot(clampedItemIdxRef.current);
        }
      } else if (action === 'store') {
        if (isStoreCurrentFocusedRef.current && hasEquippedToolRef.current) {
          triggerStoreCurrentAndClose();
        } else {
          triggerStoreSlot(clampedItemIdxRef.current);
        }
      }
    };

    window.addEventListener('epoxipro:toolbox-gamepad', onGamepadAction);
    return () => window.removeEventListener('epoxipro:toolbox-gamepad', onGamepadAction);
  }, [isOpen, handleSwitchTab, moveFocus, triggerEquipSlot, triggerStoreSlot, triggerStoreCurrentAndClose]);

  if (!isOpen) return null;

  const equippedRightName = snapshot.rightItemId
    ? TOOLBOX_CATEGORIES.flatMap((c) => c.items)
        .concat(DRILL_MIXER_ITEM)
        .find((i) => i.id === snapshot.rightItemId)?.name ?? snapshot.rightItemId
    : null;

  const equippedLeftName = snapshot.leftItemId
    ? TOOLBOX_CATEGORIES.flatMap((c) => c.items)
        .concat(DRILL_MIXER_ITEM)
        .find((i) => i.id === snapshot.leftItemId)?.name ?? snapshot.leftItemId
    : null;

  const hasAnyEquippedInHands = Boolean(equippedRightName || equippedLeftName);

  return (
    <div
      data-testid="toolbox-inventory-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm pointer-events-auto select-none"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Inventário da Caixa de Ferramentas"
        className="w-full max-w-4xl lg:max-w-5xl max-h-[88vh] flex flex-col rounded-2xl bg-slate-900/95 backdrop-blur-md border border-slate-700/80 shadow-2xl text-slate-100 overflow-hidden"
      >
        {/* Cabeçalho */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800/90 bg-slate-950/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0 shadow-sm">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                  Caixa de Ferramentas — Slots de Inventário
                </h2>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-[10px] font-bold text-amber-300">
                  {items.length} Slots nesta aba
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate flex items-center gap-2 mt-0.5">
                {hasAnyEquippedInHands ? (
                  <span className="flex items-center gap-1.5 text-emerald-300">
                    <Hand className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Em mãos:{' '}
                      {equippedRightName && equippedLeftName
                        ? `${equippedRightName} (Dir) + ${equippedLeftName} (Esq)`
                        : equippedRightName || equippedLeftName}
                    </span>
                  </span>
                ) : (
                  <span>Nenhum item empunhado nas mãos no momento</span>
                )}
                {snapshot.hasSpikedShoes && (
                  <span className="hidden md:inline-flex text-[11px] text-sky-300 bg-sky-950/60 px-1.5 py-0.2 rounded border border-sky-500/30">
                    🥾 Pés protegidos
                  </span>
                )}
                {snapshot.hasKneePads && (
                  <span className="hidden md:inline-flex text-[11px] text-amber-300 bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-500/30">
                    🦵 Joelhos protegidos
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="toolbox-inventory-close"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600/80 text-xs font-bold text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-sm"
          >
            <X className="w-3.5 h-3.5" />
            <span>Fechar (Esc / ⭕)</span>
          </button>
        </div>

        {/* Botão de Ação Rápida no topo quando há ferramenta equipada nas mãos */}
        {hasEquippedTool && (
          <div className="px-4 sm:px-5 py-2.5 border-b border-amber-500/30 bg-amber-950/35">
            <button
              ref={storeCurrentBtnRef}
              type="button"
              data-testid="toolbox-store-current-btn"
              onMouseEnter={(e) => {
                if (performance.now() - lastNonPointerNavTimeRef.current < 450) return;
                const last = lastPointerPosRef.current;
                if (last && Math.abs(e.clientX - last.x) <= 2 && Math.abs(e.clientY - last.y) <= 2) return;
                lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
                navSourceRef.current = 'pointer';
                setIsStoreCurrentFocused(true);
              }}
              onClick={triggerStoreCurrentAndClose}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-between gap-3 cursor-pointer transition-all ${
                effectiveStoreCurrentFocused
                  ? 'bg-amber-500/30 border-2 border-amber-400 text-white shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/50'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/55 text-amber-100'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="truncate">📦 Guardar Ferramenta Atual (Mãos Livres)</span>
                {effectiveStoreCurrentFocused && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9px] font-extrabold uppercase tracking-wider animate-pulse shrink-0">
                    Ativo
                  </span>
                )}
              </span>
              <span className="flex items-center gap-2 text-[11px] font-bold text-amber-200/95 shrink-0">
                <span className="hidden md:inline text-amber-100/80 font-semibold truncate max-w-[220px]">
                  {equippedRightName || equippedLeftName}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-950/70 border border-amber-400/50 font-mono text-[10px] text-amber-200">
                  ▢ · R · Backspace
                </span>
              </span>
            </button>
          </div>
        )}

        {/* Abas das 4 categorias com atalhos L1 / R1 e Tab */}
        <div
          role="tablist"
          aria-label="Categorias da Caixa de Ferramentas"
          className="px-4 sm:px-5 py-2.5 border-b border-slate-800/75 bg-slate-950/40 flex items-center gap-2 overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => handleSwitchTab(activeTabIdx - 1)}
            title="Aba anterior (L1 ou Shift+Tab)"
            className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer transition-colors shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>L1 · Shift+Tab</span>
          </button>

          <div className="flex items-center gap-2 flex-1 overflow-x-auto">
            {categories.map((cat, idx) => {
              const isTabActive = idx === activeTabIdx;
              const hasRecommendedInTab = cat.items.some((catItem) => {
                if (!recommendedSet.has(catItem.id)) return false;
                const st = getItemStatus(catItem);
                return st.canEquip;
              });
              return (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={isTabActive}
                  data-testid={`toolbox-tab-${cat.key}`}
                  onClick={() => handleSwitchTab(idx)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors border shrink-0 ${
                    isTabActive
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-sm ring-1 ring-amber-400/30'
                      : hasRecommendedInTab
                        ? 'bg-cyan-950/55 border-cyan-400/70 text-cyan-200 hover:bg-cyan-900/60 ring-1 ring-cyan-400/30'
                        : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {renderCategoryIcon(cat.key)}
                  <span>{cat.label}</span>
                  {hasRecommendedInTab && (
                    <span className="px-1.5 py-0.5 rounded bg-cyan-400/25 border border-cyan-300/60 text-[9px] font-extrabold uppercase tracking-wider text-cyan-200">
                      Usar
                    </span>
                  )}
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      isTabActive ? 'bg-amber-400/25 text-amber-100 font-extrabold' : 'bg-slate-700/60 text-slate-400'
                    }`}
                  >
                    {cat.items.length}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleSwitchTab(activeTabIdx + 1)}
            title="Próxima aba (R1 ou Tab)"
            className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer transition-colors shrink-0 ml-auto"
          >
            <span>R1 · Tab</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Barra Visual de Acesso Rápido aos Slots [1..5] */}
        <div
          data-testid="toolbox-quick-slot-bar"
          className="px-4 sm:px-5 py-2 sm:py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex items-center gap-2 overflow-x-hidden flex-wrap"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 shrink-0 mr-1">
            <span className="hidden sm:inline">Slots Rápidos:</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap flex-1 overflow-x-hidden">
            {items.map((item, idx) => {
              const info = getItemStatus(item);
              const isSlotActive = !effectiveStoreCurrentFocused && idx === clampedItemIdx;
              const slotNumber = idx + 1;

              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`toolbox-quick-slot-${slotNumber}`}
                  onClick={() => {
                    if (!effectiveStoreCurrentFocused && clampedItemIdx === idx) {
                      triggerToggleSlot(idx);
                    } else {
                      setIsStoreCurrentFocused(false);
                      setFocusedItemIdx(idx);
                    }
                  }}
                  className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer transition-all border shrink-0 ${
                    isSlotActive
                      ? 'bg-amber-500/30 border-amber-400 text-white shadow-md ring-2 ring-amber-400/40'
                      : info.status === 'equipped' || info.status === 'in_hand'
                        ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200 hover:bg-emerald-900/60'
                        : info.status === 'locked'
                          ? 'bg-slate-900/60 border-slate-800 text-slate-500 hover:bg-slate-800/40'
                          : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded flex items-center justify-center font-mono text-[10px] font-extrabold ${
                      isSlotActive
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'bg-slate-700/80 text-slate-200'
                    }`}
                  >
                    {slotNumber}
                  </span>
                  <span className="max-w-[130px] sm:max-w-[160px] truncate">{item.name}</span>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      info.status === 'equipped' || info.status === 'in_hand'
                        ? 'bg-emerald-400 ring-2 ring-emerald-400/40'
                        : info.status === 'locked'
                          ? 'bg-amber-500/60'
                          : 'bg-slate-500'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Grade de Cards dos Slots */}
        <div ref={gridRef} className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 scroll-smooth">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {items.map((item, idx) => {
              const info = getItemStatus(item);
              const isFocused = !effectiveStoreCurrentFocused && idx === clampedItemIdx;
              const slotNumber = idx + 1;

              const isEquipped = info.status === 'equipped' || info.status === 'in_hand';
              const isRecommendedNow =
                recommendedSet.has(item.id) && !isEquipped && info.status !== 'locked';

              const cardBorderClass =
                info.status === 'locked'
                  ? isFocused
                    ? 'border-2 border-amber-500/80 bg-slate-900/85 ring-2 ring-amber-500/30'
                    : 'border border-slate-800 bg-slate-950/70 opacity-75'
                  : isFocused
                    ? 'border-2 border-amber-400 bg-slate-850/90 shadow-xl shadow-amber-500/15 ring-2 ring-amber-400/50'
                    : isRecommendedNow
                      ? 'border-2 border-cyan-400/85 bg-cyan-950/30 shadow-lg shadow-cyan-500/15 ring-1 ring-cyan-400/45 hover:border-cyan-300'
                      : isEquipped
                        ? 'border border-emerald-500/50 bg-slate-800/70 hover:border-emerald-400/70'
                        : 'border border-slate-700/80 bg-slate-800/45 hover:border-slate-500/80 hover:bg-slate-800/65';

              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  data-testid={`toolbox-card-${item.id}`}
                  onMouseEnter={(e) => {
                    if (performance.now() - lastNonPointerNavTimeRef.current < 450) return;
                    const last = lastPointerPosRef.current;
                    if (last && Math.abs(e.clientX - last.x) <= 2 && Math.abs(e.clientY - last.y) <= 2) return;
                    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
                    navSourceRef.current = 'pointer';
                    setIsStoreCurrentFocused(false);
                    setFocusedItemIdx(idx);
                  }}
                  onClick={() => {
                    navSourceRef.current = 'pointer';
                    setIsStoreCurrentFocused(false);
                    setFocusedItemIdx(idx);
                  }}
                  className={`rounded-2xl p-4 flex flex-col justify-between gap-3.5 transition-all cursor-pointer ${cardBorderClass}`}
                >
                  {/* Cabeçalho do Card: Slot #, Tecla e Badge de Status */}
                  <div className="flex items-center justify-between gap-2 border-b border-slate-700/40 pb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-[11px] font-extrabold text-amber-300">
                        SLOT #{slotNumber}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-slate-300">
                        [{slotNumber}]
                      </span>
                      {item.kitBadge && (
                        <span
                          data-testid={`toolbox-kit-badge-${item.id}`}
                          className="px-1.5 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/45 text-[9px] font-extrabold uppercase tracking-wider text-indigo-200"
                        >
                          {item.kitBadge}
                        </span>
                      )}
                      {isRecommendedNow && (
                        <span
                          data-testid={`toolbox-recommended-${item.id}`}
                          className="px-1.5 py-0.5 rounded-md bg-cyan-400/25 border border-cyan-300/70 text-cyan-200 text-[9px] font-extrabold uppercase tracking-wider"
                        >
                          Recomendada
                        </span>
                      )}
                      {isFocused && (
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9px] font-extrabold uppercase tracking-wider animate-pulse">
                          Ativo
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {info.status === 'locked' ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-950/60 border border-amber-500/40 text-[10px] font-bold text-amber-300 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          <span>Bloqueado</span>
                        </span>
                      ) : isEquipped ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-950/70 border border-emerald-400/60 text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{info.locationBadge}</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-[10px] font-bold text-slate-400 flex items-center gap-1">
                          <FolderOpen className="w-3 h-3" />
                          <span>Na Caixa</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Informações centrais com Miniatura */}
                  <div className="flex items-start gap-3.5">
                    {item.kitIconSrcs && item.kitFanType ? (
                      <KitThumbnail
                        toolId={item.id}
                        alt={item.name}
                        iconSrcs={item.kitIconSrcs}
                        fanType={item.kitFanType}
                        highlighted={isFocused || isEquipped}
                        className="w-16 h-16 rounded-xl shrink-0"
                      />
                    ) : (
                      <ToolThumbnail
                        toolId={item.id}
                        alt={item.name}
                        highlighted={isFocused || isEquipped}
                        className="w-16 h-16 rounded-xl shrink-0"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-bold text-white leading-snug truncate">
                          {item.name}
                        </h3>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed mt-1 line-clamp-2">
                        {info.status === 'locked'
                          ? 'Desbloqueie este equipamento no Catálogo EpóxiPro Supply (Celular).'
                          : item.subtitle}
                      </p>
                    </div>
                  </div>

                  {/* Botões de Ação do Slot */}
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-700/45">
                    <button
                      type="button"
                      data-testid={`toolbox-equip-${item.id}`}
                      disabled={!info.canEquip}
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsStoreCurrentFocused(false);
                        setFocusedItemIdx(idx);
                        equipItemWithAutoSwap(item);
                      }}
                      className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-sm flex items-center justify-center gap-1.5 ${
                        info.canEquip
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer active:scale-[0.98]'
                          : 'bg-slate-800/80 text-slate-500 border border-slate-700/60 cursor-not-allowed'
                      }`}
                    >
                      {info.status === 'locked' ? (
                        <span>Bloqueado</span>
                      ) : isEquipped ? (
                        <span>Já em Uso</span>
                      ) : (
                        <span>Equipar Slot [{slotNumber}] (✕)</span>
                      )}
                    </button>

                    <button
                      type="button"
                      data-testid={`toolbox-store-${item.id}`}
                      disabled={!info.canStore}
                      onClick={(e) => {
                        e.stopPropagation();
                        setFocusedItemIdx(idx);
                        onStoreTool(item.id);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-sm ${
                        info.canStore
                          ? 'bg-amber-600/90 hover:bg-amber-500 text-white cursor-pointer active:scale-[0.98]'
                          : 'bg-slate-800/50 text-slate-600 border border-slate-800 cursor-not-allowed'
                      }`}
                    >
                      Guardar (△)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rodapé / Guia de Controles e Atalhos */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-800/90 bg-slate-950/70 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="flex items-center gap-1">
              <strong className="text-amber-300 font-extrabold">[1–5]:</strong>
              <span className="text-slate-300">Slots Rápidos</span>
            </span>
            <span className="flex items-center gap-1">
              <strong className="text-slate-200">[Setas / D-Pad]:</strong>
              <span className="text-slate-300">Navegar</span>
            </span>
            <span className="flex items-center gap-1">
              <strong className="text-slate-200">[Tab ↹ / L1·R1]:</strong>
              <span className="text-slate-300">Abas</span>
            </span>
            <span className="flex items-center gap-1">
              <strong className="text-emerald-300 font-bold">[Enter / X / ✕]:</strong>
              <span className="text-slate-300">Equipar</span>
            </span>
            <span className="flex items-center gap-1">
              <strong className="text-amber-300 font-bold">[R / Backspace / ▢]:</strong>
              <span className="text-slate-300">Mãos Livres</span>
            </span>
            <span className="flex items-center gap-1">
              <strong className="text-amber-300 font-bold">[Q / △]:</strong>
              <span className="text-slate-300">Guardar</span>
            </span>
            <span className="flex items-center gap-1">
              <strong className="text-rose-300 font-bold">[Esc / ⭕]:</strong>
              <span className="text-slate-300">Fechar</span>
            </span>
          </div>

          <div className="flex items-center gap-2 font-semibold">
            {isGamepadConnected ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/40 text-emerald-300">
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Gamepad PS4 Ativo</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-300">
                <Keyboard className="w-3.5 h-3.5" />
                <span>Teclado / Mouse</span>
              </span>
            )}
            <span className="text-slate-300 font-medium hidden lg:inline">
              {effectiveStoreCurrentFocused
                ? 'Ação Ativa: Guardar Ferramenta Atual (Mãos Livres)'
                : `Slot Selecionado: #${clampedItemIdx + 1} (${focusedItem?.name})`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
