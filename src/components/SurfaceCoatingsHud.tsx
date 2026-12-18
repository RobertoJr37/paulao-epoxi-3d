import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Grid3X3,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minimize2,
  PaintRoller,
  RotateCcw,
  RotateCw,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  WALL_RESIN_COLORS,
  WALL_RESIN_STYLES,
  WALL_WALLPAPER_PATTERNS,
  type WallApplicationConfig,
  type WallApplicationHudState,
  type WallResinStage,
  type WallSideId,
  type WallSurfaceMode,
  type WallWallpaperStage,
} from '../scene/wallApplication3D.ts';
import {
  FLOOR_WALLPAPER_ARTS,
  type FloorWallpaperConfig,
  type FloorWallpaperHudState,
  type FloorWallpaperStage,
} from '../scene/floorWallpaper3D.ts';

type CoatingTabId = 'wall' | 'floor';

export interface SurfaceCoatingsHudProps {
  wallState: WallApplicationHudState | null;
  floorState: FloorWallpaperHudState | null;
  onSetWallModeEnabled: (enabled: boolean) => void;
  onUpdateWallConfig: (partial: Partial<WallApplicationConfig>) => void;
  onSelectWall: (wallId: WallSideId | null) => void;
  onResetWall: () => void;
  onApplyWallQuickStep: () => void;
  onSetFloorModeEnabled: (enabled: boolean) => void;
  onUpdateFloorConfig: (partial: Partial<FloorWallpaperConfig>) => void;
  onRotateFloorCustom90: () => void;
  onUploadFloorCustomImage: (file: File) => void;
  onResetFloor: () => void;
  onApplyFloorQuickStep: () => void;
}

const RESIN_STAGES: Array<{ id: WallResinStage; step: string; label: string }> = [
  { id: 'primer', step: '1', label: 'Selador' },
  { id: 'color', step: '2', label: 'Cor/Efeito' },
  { id: 'varnish', step: '3', label: 'Verniz PBR' },
];

const WALLPAPER_STAGES: Array<{ id: WallWallpaperStage; step: string; label: string }> = [
  { id: 'strips', step: '1', label: 'Faixas' },
  { id: 'smoothing', step: '2', label: 'Alisar Bolhas' },
];

const FLOOR_STAGES: Array<{ id: FloorWallpaperStage; step: string; label: string }> = [
  { id: 'strips', step: '1', label: 'Adesivo 3D' },
  { id: 'smoothing', step: '2', label: 'Alisar' },
  { id: 'crystal_resin', step: '3', label: 'Resina Cristal' },
];

export const SurfaceCoatingsHud: React.FC<SurfaceCoatingsHudProps> = ({
  wallState,
  floorState,
  onSetWallModeEnabled,
  onUpdateWallConfig,
  onSelectWall,
  onResetWall,
  onApplyWallQuickStep,
  onSetFloorModeEnabled,
  onUpdateFloorConfig,
  onRotateFloorCustom90,
  onUploadFloorCustomImage,
  onResetFloor,
  onApplyFloorQuickStep,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<CoatingTabId>('wall');
  const [isMinimized, setIsMinimized] = useState(false);

  const hasWall = Boolean(wallState && wallState.hasApplicableWalls);
  const hasFloor = Boolean(floorState && floorState.areaM2 > 0);

  const isWallOpen = Boolean(wallState?.enabled);
  const isFloorOpen = Boolean(floorState?.enabled);
  const isOpen = isWallOpen || isFloorOpen;

  // Sincroniza aba caso o estado 3D seja alternado externamente
  useEffect(() => {
    if (isWallOpen && !isFloorOpen && activeTab !== 'wall') {
      setActiveTab('wall');
    } else if (isFloorOpen && !isWallOpen && activeTab !== 'floor') {
      setActiveTab('floor');
    }
  }, [isWallOpen, isFloorOpen, activeTab]);

  // Se a aba ativa não estiver disponível no ambiente atual, ajusta para a disponível
  useEffect(() => {
    if (activeTab === 'wall' && !hasWall && hasFloor) {
      setActiveTab('floor');
    } else if (activeTab === 'floor' && !hasFloor && hasWall) {
      setActiveTab('wall');
    }
  }, [activeTab, hasWall, hasFloor]);

  if (!hasWall && !hasFloor) return null;

  const isApplyingNow = Boolean(wallState?.isApplyingNow || floorState?.isApplyingNow);

  const handleOpenDrawer = () => {
    const targetTab: CoatingTabId =
      activeTab === 'wall' && hasWall
        ? 'wall'
        : activeTab === 'floor' && hasFloor
          ? 'floor'
          : hasWall
            ? 'wall'
            : 'floor';
    setActiveTab(targetTab);
    setIsMinimized(false);
    if (targetTab === 'wall') {
      onSetFloorModeEnabled(false);
      onSetWallModeEnabled(true);
    } else {
      onSetWallModeEnabled(false);
      onSetFloorModeEnabled(true);
    }
  };

  const handleSwitchTab = (tab: CoatingTabId) => {
    if (tab === 'wall' && !hasWall) return;
    if (tab === 'floor' && !hasFloor) return;
    setActiveTab(tab);
    if (tab === 'wall') {
      onSetFloorModeEnabled(false);
      onSetWallModeEnabled(true);
    } else {
      onSetWallModeEnabled(false);
      onSetFloorModeEnabled(true);
    }
  };

  const handleCloseDrawer = () => {
    setIsMinimized(false);
    onSetWallModeEnabled(false);
    onSetFloorModeEnabled(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFloorCustomImage(file);
    }
    e.target.value = '';
  };

  // Botão único discreto no canto superior direito quando fechado
  if (!isOpen) {
    return (
      <div className="fixed top-20 right-4 z-30 pointer-events-auto">
        <button
          type="button"
          onClick={handleOpenDrawer}
          className="group flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/92 hover:bg-slate-900 border border-sky-500/45 hover:border-sky-400 text-slate-100 shadow-lg transition-colors cursor-pointer"
          title="Abrir Revestimentos 3D (Parede e Piso 3D)"
        >
          <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-400/30">
            <Layers className="w-3.5 h-3.5" />
          </span>
          <div className="text-left leading-tight">
            <div className="text-[11px] font-semibold tracking-wide text-white whitespace-nowrap">
              Revestimentos 3D
            </div>
            <div className="text-[9.5px] text-slate-400 whitespace-nowrap">
              Parede · Piso 3D
            </div>
          </div>
        </button>
      </div>
    );
  }

  // Cálculo de progresso ativo para barra minimizada e cabeçalho
  const wallIsResin = wallState?.config.surfaceMode === 'resin';
  const activeWall = wallState?.activeWall ?? null;
  const wallStagePct = activeWall && wallState
    ? wallIsResin
      ? wallState.config.resinStage === 'primer'
        ? activeWall.primerPct
        : wallState.config.resinStage === 'color'
          ? activeWall.colorPct
          : activeWall.varnishPct
      : wallState.config.wallpaperStage === 'strips'
        ? activeWall.coveragePct
        : activeWall.smoothingPct
    : 0;

  const floorStagePct = floorState?.activeStagePct ?? 0;
  const activeTabPct = activeTab === 'wall' ? wallStagePct : floorStagePct;
  const activeTabStageName =
    activeTab === 'wall'
      ? wallIsResin
        ? wallState?.config.resinStage === 'primer'
          ? 'Selador'
          : wallState?.config.resinStage === 'color'
            ? 'Cor/Efeito'
            : 'Verniz PBR'
        : wallState?.config.wallpaperStage === 'strips'
          ? 'Faixas 3D'
          : 'Alisar Bolhas'
      : floorState?.config.stage === 'strips'
        ? 'Adesivo 3D'
        : floorState?.config.stage === 'smoothing'
          ? 'Alisar'
          : 'Resina Cristal';

  // Modo Minimizado: barra compacta de 1 linha deixando o viewport 3D totalmente livre
  if (isMinimized) {
    return (
      <div
        className={`fixed top-20 right-4 z-30 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/94 border border-slate-700/85 shadow-xl text-slate-100 select-none transition-opacity duration-150 ${
          isApplyingNow ? 'opacity-20 pointer-events-none' : 'opacity-100 pointer-events-auto'
        }`}
      >
        <span
          className={`flex items-center justify-center w-6 h-6 rounded-lg border ${
            activeTab === 'wall'
              ? 'bg-sky-500/15 border-sky-400/35 text-sky-400'
              : 'bg-teal-500/15 border-teal-400/35 text-teal-400'
          }`}
        >
          {activeTab === 'wall' ? (
            <PaintRoller className="w-3.5 h-3.5" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
        </span>
        <div className="leading-tight pr-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white whitespace-nowrap">
            <span>{activeTab === 'wall' ? 'Parede' : 'Piso 3D'}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300 font-medium">{activeTabStageName}</span>
            <span
              className={`font-bold tabular-nums ${
                activeTab === 'wall' ? 'text-sky-300' : 'text-teal-300'
              }`}
            >
              {activeTabPct}%
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Expandir painel Revestimentos 3D"
          aria-label="Expandir Revestimentos 3D"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleCloseDrawer}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Fechar Revestimentos 3D (mantém acabamentos aplicados)"
          aria-label="Fechar Revestimentos 3D"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Revestimentos 3D — Parede e Piso 3D"
      className={`fixed top-20 right-4 z-30 w-[296px] max-h-[calc(100vh-104px)] overflow-y-auto rounded-2xl bg-slate-950/94 border border-slate-700/80 shadow-2xl text-slate-100 select-none transition-all duration-150 ${
        isApplyingNow
          ? 'opacity-20 scale-[0.985] pointer-events-none'
          : 'opacity-100 scale-100 pointer-events-auto'
      }`}
    >
      {/* Cabeçalho compacto com 2 abas (Parede | Piso 3D) + Minimizar + Fechar */}
      <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 border-b border-slate-800 bg-slate-900/95">
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800 flex-1">
          <button
            type="button"
            disabled={!hasWall}
            onClick={() => handleSwitchTab('wall')}
            className={`flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
              !hasWall
                ? 'text-slate-600 cursor-not-allowed'
                : activeTab === 'wall'
                  ? 'bg-sky-500 text-slate-950 shadow-sm cursor-pointer'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 cursor-pointer'
            }`}
          >
            <PaintRoller className="w-3 h-3" />
            Parede
          </button>
          <button
            type="button"
            disabled={!hasFloor}
            onClick={() => handleSwitchTab('floor')}
            className={`flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
              !hasFloor
                ? 'text-slate-600 cursor-not-allowed'
                : activeTab === 'floor'
                  ? 'bg-teal-400 text-slate-950 shadow-sm cursor-pointer'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 cursor-pointer'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            Piso 3D
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsMinimized(true)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Minimizar painel (mantém aplicação ativa com visão livre)"
          aria-label="Minimizar painel"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleCloseDrawer}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Fechar Revestimentos 3D (mantém acabamentos aplicados)"
          aria-label="Fechar Revestimentos 3D"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Conteúdo da Aba: PAREDE */}
      {activeTab === 'wall' && wallState && (
        <div className="p-2.5 space-y-2">
          {/* Seletor de Parede + Telemetria enxuta */}
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                Parede Alvo · Arraste ou R2
              </span>
              {activeWall && (
                <span className="text-[10.5px] font-semibold text-sky-300 tabular-nums whitespace-nowrap">
                  {activeWall.usableAreaM2.toFixed(1)} m²
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => onSelectWall(null)}
                className={`px-1 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  wallState.lockedWallId === null
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Auto
              </button>
              {wallState.walls.map((w) => {
                const isSelected = activeWall?.id === w.id;
                const shortLabel =
                  w.id === 'back' ? 'Fundo' : w.id === 'right' ? 'Direita' : 'Esquerda';
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWall(w.id)}
                    className={`px-1 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>

            {activeWall && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="font-medium text-slate-200 truncate">
                    {activeWall.label}
                    {activeWall.hasWindowCutout && (
                      <span className="ml-1 text-[9.5px] text-slate-400">(janela)</span>
                    )}
                    {activeWall.hasDoorCutout && (
                      <span className="ml-1 text-[9.5px] text-slate-400">(porta)</span>
                    )}
                  </span>
                  <span className="font-bold text-white tabular-nums">{wallStagePct}%</span>
                </div>
                <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      wallIsResin ? 'bg-sky-400' : 'bg-amber-400'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, wallStagePct))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[9.5px] text-slate-400 tabular-nums">
                  <span>
                    {activeWall.widthM.toFixed(1)}×{activeWall.heightM.toFixed(1)}m
                  </span>
                  {wallIsResin ? (
                    <span>
                      Sel {activeWall.primerPct}% · Cor {activeWall.colorPct}% · Vern{' '}
                      {activeWall.varnishPct}%
                    </span>
                  ) : (
                    <span>
                      Faixas {activeWall.stripsApplied}/{activeWall.totalStrips} · Bolhas{' '}
                      {activeWall.bubblesRemaining}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Modo da Superfície (Resina Vertical | Papel 3D) */}
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            {(
              [
                { id: 'resin', label: 'Resina Vertical', Icon: Sparkles },
                { id: 'wallpaper_3d', label: 'Papel 3D', Icon: Grid3X3 },
              ] as Array<{
                id: WallSurfaceMode;
                label: string;
                Icon: React.FC<{ className?: string }>;
              }>
            ).map(({ id, label, Icon }) => {
              const active = wallState.config.surfaceMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateWallConfig({ surfaceMode: id })}
                  className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? id === 'resin'
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {label}
                </button>
              );
            })}
          </div>

          {wallIsResin ? (
            <div className="space-y-2">
              {/* Etapas da Resina */}
              <div className="grid grid-cols-3 gap-1">
                {RESIN_STAGES.map((st) => {
                  const active = wallState.config.resinStage === st.id;
                  const pct = activeWall
                    ? st.id === 'primer'
                      ? activeWall.primerPct
                      : st.id === 'color'
                        ? activeWall.colorPct
                        : activeWall.varnishPct
                    : 0;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onUpdateWallConfig({ resinStage: st.id })}
                      className={`px-1.5 py-1 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/20 border-sky-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9.5px] font-bold">
                        <span>{st.step}.</span>
                        <span className="tabular-nums text-[9px] text-sky-300">{pct}%</span>
                      </div>
                      <div className="text-[10px] font-medium truncate">{st.label}</div>
                    </button>
                  );
                })}
              </div>

              {/* 4 Efeitos do Revestimento */}
              <div className="grid grid-cols-2 gap-1">
                {WALL_RESIN_STYLES.map((st) => {
                  const active = wallState.config.resinStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        onUpdateWallConfig({
                          resinStyle: st.id,
                          resinStage:
                            wallState.config.resinStage === 'primer'
                              ? 'color'
                              : wallState.config.resinStage,
                        })
                      }
                      className={`px-2 py-1 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/15 border-sky-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[10.5px] font-semibold truncate">{st.label}</div>
                      <div className="text-[8.5px] text-slate-400 truncate">{st.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* 7 Cores */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Cor
                  </span>
                  <span className="text-[9.5px] text-slate-300">
                    {WALL_RESIN_COLORS.find((c) => c.id === wallState.config.resinColorId)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {WALL_RESIN_COLORS.map((c) => {
                    const active = wallState.config.resinColorId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          onUpdateWallConfig({
                            resinColorId: c.id,
                            resinStage:
                              wallState.config.resinStage === 'primer'
                                ? 'color'
                                : wallState.config.resinStage,
                          })
                        }
                        title={c.label}
                        aria-label={c.label}
                        className={`relative h-6 rounded-md border transition-transform cursor-pointer flex items-center justify-center ${
                          active
                            ? 'border-white ring-1 ring-sky-400 scale-105'
                            : 'border-slate-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {active && (
                          <Check className="w-3 h-3 text-slate-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Etapas do Papel 3D */}
              <div className="grid grid-cols-2 gap-1">
                {WALLPAPER_STAGES.map((st) => {
                  const active = wallState.config.wallpaperStage === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onUpdateWallConfig({ wallpaperStage: st.id })}
                      className={`px-2 py-1 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-[10.5px] font-semibold">
                        {st.step}. {st.label}
                      </div>
                      <div className="text-[9px] text-slate-400 tabular-nums">
                        {st.id === 'strips'
                          ? `${activeWall?.stripsApplied ?? 0}/${activeWall?.totalStrips ?? 0} faixas`
                          : `${activeWall?.bubblesRemaining ?? 0} bolhas`}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 4 Padrões 3D com Relevo PBR */}
              <div className="grid grid-cols-2 gap-1">
                {WALL_WALLPAPER_PATTERNS.map((pat) => {
                  const active = wallState.config.wallpaperPatternId === pat.id;
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() =>
                        onUpdateWallConfig({
                          wallpaperPatternId: pat.id,
                          wallpaperStage: 'strips',
                        })
                      }
                      className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500/15 border-amber-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded shrink-0 border border-white/20"
                        style={{
                          background: `linear-gradient(135deg, ${pat.swatchHex} 0%, ${pat.accentHex} 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-semibold truncate">{pat.label}</div>
                        <div className="text-[8.5px] text-slate-400 truncate">{pat.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ações Rápidas da Parede */}
          <div className="pt-1.5 border-t border-slate-800 flex items-center gap-1.5">
            <button
              type="button"
              onClick={onApplyWallQuickStep}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                wallIsResin
                  ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
              title="Aplica esta etapa completa na parede selecionada"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Aplicar Etapa
            </button>
            <button
              type="button"
              onClick={onResetWall}
              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-500/60 text-slate-200 hover:text-rose-200 text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              title="Limpar somente o revestimento da parede selecionada"
            >
              <RotateCcw className="w-3 h-3" />
              Limpar
            </button>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba: PISO 3D */}
      {activeTab === 'floor' && floorState && (
        <div className="p-2.5 space-y-2">
          {/* Telemetria enxuta do Piso 3D */}
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2 space-y-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                Piso 3D · Arraste ou R2
              </span>
              <span className="text-[10.5px] font-semibold text-teal-300 tabular-nums whitespace-nowrap">
                {floorState.areaM2.toFixed(1)} m²
              </span>
            </div>

            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-medium text-slate-200 truncate">
                {floorState.config.stage === 'strips'
                  ? '1 · Faixas Alinhadas'
                  : floorState.config.stage === 'smoothing'
                    ? '2 · Remoção de Bolhas'
                    : '3 · Resina Cristal'}
              </span>
              <span className="font-bold text-white tabular-nums">{floorStagePct}%</span>
            </div>

            <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  floorState.config.stage === 'crystal_resin'
                    ? 'bg-sky-400'
                    : floorState.config.stage === 'smoothing'
                      ? 'bg-emerald-400'
                      : 'bg-teal-400'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, floorStagePct))}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[9.5px] text-slate-400 tabular-nums">
              <span>
                {floorState.widthM.toFixed(1)}×{floorState.depthM.toFixed(1)}m
              </span>
              <span>
                Faixas {floorState.stripsApplied}/{floorState.totalStrips} · Bolhas{' '}
                {floorState.bubblesRemaining} · Cristal {floorState.resinPct}%
              </span>
            </div>
          </div>

          {/* 3 Etapas Sequenciais */}
          <div className="grid grid-cols-3 gap-1">
            {FLOOR_STAGES.map((st) => {
              const active = floorState.config.stage === st.id;
              const pct =
                st.id === 'strips'
                  ? floorState.stickerPct
                  : st.id === 'smoothing'
                    ? floorState.smoothingPct
                    : floorState.resinPct;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onUpdateFloorConfig({ stage: st.id })}
                  className={`px-1.5 py-1 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? st.id === 'crystal_resin'
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-teal-500/20 border-teal-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9.5px] font-bold">
                    <span>{st.step}.</span>
                    <span className="tabular-nums text-[9px] text-teal-300">{pct}%</span>
                  </div>
                  <div className="text-[10px] font-medium truncate">{st.label}</div>
                </button>
              );
            })}
          </div>

          {/* 4 Artes 3D Procedurais */}
          <div className="grid grid-cols-2 gap-1">
            {FLOOR_WALLPAPER_ARTS.map((art) => {
              const active = floorState.config.artId === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onUpdateFloorConfig({ artId: art.id })}
                  className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-500/15 border-teal-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded shrink-0 border border-white/20"
                    style={{
                      background: `linear-gradient(135deg, ${art.swatchStart} 0%, ${art.swatchEnd} 100%)`,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-semibold truncate">{art.label}</div>
                    <div className="text-[8.5px] text-slate-400 truncate">{art.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Upload de Imagem Própria + Girar 90° */}
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                Imagem Própria (Cover)
              </span>
              {floorState.hasCustomImage && (
                <span className="text-[9.5px] text-teal-300 tabular-nums">
                  {floorState.config.customImageRotationDeg}°
                </span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3 h-3 text-teal-400" />
                Carregar Imagem
              </button>

              <button
                type="button"
                onClick={onRotateFloorCustom90}
                disabled={!floorState.hasCustomImage}
                className={`flex items-center justify-center gap-1 py-1 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                  floorState.hasCustomImage
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100 cursor-pointer'
                    : 'bg-slate-950/60 border-slate-800 text-slate-600 cursor-not-allowed'
                }`}
                title="Girar imagem própria em 90 graus"
              >
                <RotateCw className="w-3 h-3" />
                90°
              </button>
            </div>

            {floorState.hasCustomImage && (
              <button
                type="button"
                onClick={() => onUpdateFloorConfig({ artId: 'custom' })}
                className={`w-full flex items-center gap-1.5 px-2 py-1 rounded-md border text-left text-[9.5px] transition-colors cursor-pointer ${
                  floorState.config.artId === 'custom'
                    ? 'bg-teal-500/15 border-teal-400 text-teal-200'
                    : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <ImageIcon className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {floorState.config.customImageLabel || 'Imagem personalizada'}
                </span>
              </button>
            )}

            {floorState.customImageError && (
              <p className="text-[9.5px] text-rose-400 leading-snug">
                {floorState.customImageError}
              </p>
            )}
          </div>

          {/* Ações Rápidas do Piso 3D */}
          <div className="pt-1.5 border-t border-slate-800 flex items-center gap-1.5">
            <button
              type="button"
              onClick={onApplyFloorQuickStep}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                floorState.config.stage === 'crystal_resin'
                  ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  : 'bg-teal-400 hover:bg-teal-300 text-slate-950'
              }`}
              title="Aplica esta etapa completa no piso 3D do ambiente"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Aplicar Etapa
            </button>

            <button
              type="button"
              onClick={onResetFloor}
              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-500/60 text-slate-200 hover:text-rose-200 text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              title="Limpar somente o adesivo 3D e resina cristal (sem afetar paredes ou sala)"
            >
              <RotateCcw className="w-3 h-3" />
              Limpar Piso 3D
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
