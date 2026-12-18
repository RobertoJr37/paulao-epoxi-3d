import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Home,
  ImagePlus,
  Layers,
  Lightbulb,
  Moon,
  PaintBucket,
  Play,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import type { PorcelainFinish, PortfolioViewMode, WallFinish } from '../types.ts';
import { PORTFOLIO_PHOTO_PRESETS } from '../scene/portfolioPhotoPresets.ts';
import {
  PORCELAIN_FINISHES,
  SHOWROOM_FLOOR_CATEGORIES,
  SHOWROOM_WALL_CATEGORIES,
  WALL_FINISHES,
} from './DraggableMenu.tsx';
import { MenuMusicMuteButton } from './MenuMusicMuteButton.tsx';
import {
  PRICE_PER_M2_MAP,
  SHOWROOM_BRANDING,
  WALL_PRICE_PER_M2_MAP,
  calculateShowroomTechnicalBudget,
  formatCurrencyBRL,
} from '../utils/pricing.ts';
import {
  SHOWROOM_ROOM_PRESETS,
  type ShowroomCustomSurfaceTarget,
  type ShowroomCustomTextureSettings,
  type ShowroomLightingPreset,
  type ShowroomRoomPresetId,
} from '../utils/showroomCustomUpload.ts';

export type PortfolioCameraPreset =
  | 'overview'
  | 'grazing'
  | 'veins'
  | 'diagonal'
  | 'first_person';

export type ShowroomTabId = 'floor' | 'wall' | 'upload3d' | 'budget';

interface PortfolioShowcaseBarProps {
  selectedFinish: PorcelainFinish;
  selectedWall: WallFinish;
  areaM2: number;
  environmentLabel?: string;
  viewMode?: PortfolioViewMode;
  onChangeViewMode?: (mode: PortfolioViewMode) => void;
  photoPresetId?: string;
  onChangePhotoPreset?: (id: string) => void;
  splitRatio: number;
  activeCameraPreset: PortfolioCameraPreset;
  isNight: boolean;
  roomPreset: ShowroomRoomPresetId;
  lightingPreset: ShowroomLightingPreset;
  glossLevel: number;
  floorUpload: ShowroomCustomTextureSettings;
  wallUpload: ShowroomCustomTextureSettings;
  isHudHidden?: boolean;
  onToggleHudHidden?: () => void;
  onCapturePhoto?: () => void;
  onSelectRoomPreset: (preset: ShowroomRoomPresetId) => void;
  onSelectLightingPreset: (preset: ShowroomLightingPreset) => void;
  onChangeGlossLevel: (gloss01: number) => void;
  onUpdateCustomUpload: (
    target: ShowroomCustomSurfaceTarget,
    patch: Partial<ShowroomCustomTextureSettings>
  ) => void;
  onClearCustomUpload: (target: ShowroomCustomSurfaceTarget) => void;
  onSelectFinish: (finish: PorcelainFinish) => void;
  onSelectWall: (wall: WallFinish) => void;
  onChangeAreaM2: (area: number) => void;
  onChangeSplitRatio: (ratio: number) => void;
  onSelectCameraPreset: (preset: PortfolioCameraPreset) => void;
  onSetNightMode: (isNight: boolean) => void;
  onApplyInSandbox: (finish: PorcelainFinish, wall: WallFinish) => void;
  onBackToMenu: () => void;
}

const CAMERA_PRESETS: Array<{ id: PortfolioCameraPreset; label: string; isFirstPerson?: boolean }> =
  [
    { id: 'overview', label: 'Orbital Geral' },
    { id: 'first_person', label: '1ª Pessoa (Piso)', isFirstPerson: true },
    { id: 'grazing', label: 'Brilho Rasante' },
    { id: 'veins', label: 'Detalhe Veios' },
    { id: 'diagonal', label: 'Corte Diagonal' },
  ];

const SPLIT_OPTIONS: Array<{ ratio: number; label: string }> = [
  { ratio: 0.0, label: '100% Showroom' },
  { ratio: 0.5, label: '50/50 Antes & Depois' },
  { ratio: 1.0, label: '100% Piso Antigo' },
];

const LIGHTING_OPTIONS: Array<{
  id: ShowroomLightingPreset;
  label: string;
  icon: 'daylight' | 'warm_spots' | 'cool_light';
}> = [
  { id: 'daylight', label: 'Luz do Dia', icon: 'daylight' },
  { id: 'warm_spots', label: 'Spots Quentes', icon: 'warm_spots' },
  { id: 'cool_light', label: 'Luz Fria', icon: 'cool_light' },
];

const ROTATION_STEPS: Array<0 | 90 | 180 | 270> = [0, 90, 180, 270];

/**
 * Gera um thumbnail CSS realista para cada acabamento de piso epóxi/porcelanato líquido.
 */
function getFloorThumbnailStyle(finish: PorcelainFinish): React.CSSProperties {
  switch (finish.id) {
    case 'reference':
      return {
        background: 'linear-gradient(135deg, #ffffff 0%, #f4f6f9 52%, #e6ebf1 100%)',
      };
    case 'burnt_cement_floor':
      return {
        background:
          'radial-gradient(circle at 32% 36%, #949ba3 0%, #7d848c 48%, #636970 100%)',
      };
    case 'solid_onyx':
      return {
        background: 'linear-gradient(135deg, #16181d 0%, #0b0c0f 55%, #050608 100%)',
      };
    case 'sand':
      return {
        background: 'linear-gradient(135deg, #efe5d4 0%, #e4d5be 52%, #d2bfa3 100%)',
      };
    case 'carrara':
      return {
        background:
          'linear-gradient(118deg, #f8fafc 0%, #e5e9ef 32%, rgba(120,130,145,0.42) 46%, #f8fafc 58%, rgba(148,163,184,0.36) 76%, #edf1f6 100%)',
      };
    case 'onix':
      return {
        background:
          'linear-gradient(132deg, #090a0d 0%, #17191f 38%, rgba(212,175,55,0.72) 46%, #0b0c10 54%, rgba(245,158,11,0.58) 72%, #111318 100%)',
      };
    case 'metallic_ocean':
      return {
        background:
          'linear-gradient(128deg, #031326 0%, #073b6b 34%, #38bdf8 48%, #0284c7 62%, #041d38 100%)',
      };
    case 'emerald':
      return {
        background:
          'linear-gradient(135deg, #06281e 0%, #0f513c 44%, #10b981 62%, #083024 100%)',
      };
    case 'calacatta':
      return {
        background:
          'linear-gradient(125deg, #ffffff 0%, #f1f5f9 36%, rgba(212,175,55,0.45) 48%, #ffffff 56%, rgba(148,163,184,0.35) 74%, #f8fafc 100%)',
      };
    case 'kintsugi':
      return {
        background:
          'linear-gradient(122deg, #ffffff 0%, #faf7f0 36%, #d4af37 44%, #f59e0b 47%, #fffdf7 52%, #d4af37 78%, #fef3c7 100%)',
      };
    case 'sahara':
      return {
        background:
          'linear-gradient(128deg, #120e0b 0%, #1c1612 38%, rgba(217,119,6,0.75) 45%, #120e0b 50%, rgba(255,255,255,0.4) 68%, #181310 100%)',
      };
    case 'ocean':
      return {
        background:
          'radial-gradient(circle at 28% 30%, #67e8f9 0%, #0284c7 38%, #0c4a6e 76%, #d6b884 100%)',
      };
    case 'river_pebbles_3d':
      return {
        backgroundColor: '#1a3836',
        backgroundImage:
          'radial-gradient(circle at 25% 32%, #8a7f72 4px, transparent 5px), radial-gradient(circle at 65% 48%, #b9aa96 5px, transparent 6px), radial-gradient(circle at 42% 72%, #685e54 4.5px, transparent 5.5px), linear-gradient(135deg, rgba(56,189,248,0.28) 0%, rgba(15,118,110,0.45) 100%)',
        backgroundSize: '20px 20px, 24px 24px, 18px 18px, 100% 100%',
      };
    case 'geometric_3d_floor':
      return {
        backgroundColor: '#0f172a',
        backgroundImage:
          'linear-gradient(30deg, #1e293b 12%, transparent 12.5%, transparent 87%, #1e293b 87.5%, #1e293b), linear-gradient(150deg, #334155 12%, transparent 12.5%, transparent 87%, #334155 87.5%, #334155), linear-gradient(60deg, rgba(212,175,55,0.45) 25%, transparent 25.5%, transparent 75%, rgba(0,162,255,0.35) 75%)',
        backgroundSize: '18px 30px',
      };
    case 'platinum':
      return {
        background: 'linear-gradient(135deg, #cbd5e1 0%, #9ca3af 48%, #64748b 100%)',
      };
    case 'corten':
      return {
        background:
          'linear-gradient(130deg, #431c0d 0%, #9a4a1a 42%, #c26a2b 62%, #5c2710 100%)',
      };
    case 'flake_garage':
      return {
        backgroundColor: '#475569',
        backgroundImage:
          'radial-gradient(#f8fafc 1.2px, transparent 1.2px), radial-gradient(#0f172a 1.4px, transparent 1.4px), radial-gradient(#94a3b8 1.2px, transparent 1.2px)',
        backgroundSize: '12px 12px, 16px 16px, 10px 10px',
        backgroundPosition: '0 0, 5px 6px, 3px 2px',
      };
    case 'terrazzo':
      return {
        backgroundColor: '#e7e2d9',
        backgroundImage:
          'radial-gradient(#334155 1.8px, transparent 1.8px), radial-gradient(#b45309 1.5px, transparent 1.5px), radial-gradient(#94a3b8 2px, transparent 2px)',
        backgroundSize: '15px 15px, 19px 19px, 13px 13px',
        backgroundPosition: '2px 3px, 8px 10px, 5px 1px',
      };
    default:
      return { backgroundColor: finish.swatch };
  }
}

/**
 * Gera um thumbnail CSS realista para cada estilo arquitetônico de parede.
 */
function getWallThumbnailStyle(wall: WallFinish): React.CSSProperties {
  switch (wall.id) {
    case 'wallpaper-3d-geo':
      return {
        backgroundColor: '#e2e8f0',
        backgroundImage:
          'linear-gradient(135deg, #f8fafc 25%, transparent 25%), linear-gradient(225deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, #b8c4d4 25%, transparent 25%), linear-gradient(315deg, #e2e8f0 25%, #f1f5f9 25%)',
        backgroundSize: '18px 18px',
      };
    case 'wallpaper-3d-waves':
      return {
        background:
          'repeating-linear-gradient(180deg, #f8fafc 0px, #e2e8f0 6px, #b8c4d3 10px, #f1f5f9 14px)',
      };
    case 'wallpaper-3d-modern':
      return {
        backgroundColor: '#1f2733',
        backgroundImage:
          'linear-gradient(135deg, rgba(212,175,55,0.28) 1px, transparent 1px), linear-gradient(45deg, #334155 25%, #1e293b 75%)',
        backgroundSize: '14px 14px, 100% 100%',
      };
    case 'wood-slats':
      return {
        background:
          'repeating-linear-gradient(90deg, #1b120b 0px, #1b120b 3px, #a56e3d 3px, #8f5b30 11px)',
      };
    case 'wood-slats-imbuia':
      return {
        background:
          'repeating-linear-gradient(90deg, #0d0805 0px, #0d0805 3px, #52301d 3px, #3b2012 11px)',
      };
    case 'wood-slats-marupa':
      return {
        background:
          'repeating-linear-gradient(90deg, #2b2319 0px, #2b2319 3px, #dec7a3 3px, #cbb086 11px)',
      };
    case 'cement':
      return {
        background:
          'radial-gradient(circle at 30% 35%, #a1a6ac 0%, #83888f 55%, #6d7279 100%)',
      };
    case 'architectural-concrete':
      return {
        backgroundColor: '#868b92',
        backgroundImage:
          'linear-gradient(to bottom, transparent 48%, rgba(28,32,38,0.45) 50%, transparent 52%), linear-gradient(to right, transparent 48%, rgba(28,32,38,0.45) 50%, transparent 52%)',
        backgroundSize: '26px 22px',
      };
    case 'paint':
      return {
        background: 'linear-gradient(135deg, #faf8f4 0%, #f1ede4 100%)',
      };
    case 'paint-ice':
      return {
        background: 'linear-gradient(135deg, #f3f7fa 0%, #dce6ef 100%)',
      };
    case 'paint-urban-gray':
      return {
        background: 'linear-gradient(135deg, #8b949f 0%, #656e79 100%)',
      };
    default:
      return { backgroundColor: wall.swatch };
  }
}

export const PortfolioShowcaseBar: React.FC<PortfolioShowcaseBarProps> = ({
  selectedFinish,
  selectedWall,
  areaM2,
  environmentLabel = 'Sala de Estar',
  viewMode = 'model3d',
  onChangeViewMode,
  photoPresetId = PORTFOLIO_PHOTO_PRESETS[0]?.id ?? 'sala-estar-moderna',
  onChangePhotoPreset,
  splitRatio = 0,
  onChangeSplitRatio,
  activeCameraPreset,
  roomPreset,
  lightingPreset,
  glossLevel,
  floorUpload,
  wallUpload,
  isHudHidden = false,
  onToggleHudHidden,
  onCapturePhoto,
  onSelectRoomPreset,
  onSelectLightingPreset,
  onChangeGlossLevel,
  onUpdateCustomUpload,
  onClearCustomUpload,
  onSelectFinish,
  onSelectWall,
  onChangeAreaM2,
  onSelectCameraPreset,
  onApplyInSandbox,
  onBackToMenu,
}) => {
  const [activeTab, setActiveTab] = useState<ShowroomTabId>('floor');
  const [uploadTarget, setUploadTarget] = useState<ShowroomCustomSurfaceTarget>('floor');
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [isControlsExpanded, setIsControlsExpanded] = useState(true);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updateSplitFromClientX = (clientX: number) => {
    const viewportW = Math.max(1, window.innerWidth);
    const nextRatio = Math.min(0.95, Math.max(0.05, clientX / viewportW));
    onChangeSplitRatio?.(nextRatio);
  };

  const finishMap = useMemo(() => {
    const map = new Map<string, PorcelainFinish>();
    PORCELAIN_FINISHES.forEach((f) => map.set(f.id, f));
    return map;
  }, []);

  const wallMap = useMemo(() => {
    const map = new Map<string, WallFinish>();
    WALL_FINISHES.forEach((w) => map.set(w.id, w));
    return map;
  }, []);

  const technicalBudget = useMemo(
    () => calculateShowroomTechnicalBudget(areaM2, selectedFinish.id, selectedWall.id),
    [areaM2, selectedFinish.id, selectedWall.id]
  );

  const activeUploadSettings = uploadTarget === 'floor' ? floorUpload : wallUpload;
  const hasAnyUploadActive =
    (floorUpload.enabled && Boolean(floorUpload.dataUrl)) ||
    (wallUpload.enabled && Boolean(wallUpload.dataUrl));

  const handleProcessFile = (file: File, targetSurface: ShowroomCustomSurfaceTarget) => {
    setUploadError(null);
    const validMime =
      file.type === 'image/png' ||
      file.type === 'image/jpeg' ||
      file.type === 'image/webp' ||
      /\.(png|jpe?g|webp)$/i.test(file.name);
    if (!validMime) {
      setUploadError('Formato inválido. Envie uma imagem PNG, JPG ou WebP.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) {
        setUploadError('Não foi possível ler a imagem selecionada.');
        return;
      }
      // Redimensiona em canvas para alta definição segura (máx 2048px) garantindo persistência rápida
      const img = new Image();
      img.onload = () => {
        const maxDim = 2048;
        let w = img.naturalWidth || img.width || 1024;
        let h = img.naturalHeight || img.height || 1024;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.92);
          onUpdateCustomUpload(targetSurface, {
            enabled: true,
            dataUrl: optimizedDataUrl,
            fileName: file.name,
          });
        } else {
          onUpdateCustomUpload(targetSurface, {
            enabled: true,
            dataUrl: result,
            fileName: file.name,
          });
        }
      };
      img.onerror = () => {
        onUpdateCustomUpload(targetSurface, {
          enabled: true,
          dataUrl: result,
          fileName: file.name,
        });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file, uploadTarget);
    }
    e.target.value = '';
  };

  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file, uploadTarget);
    }
  };

  // Modo Apresentação (HUD Oculto para cliente): exibe apenas barra flutuante discreta no canto superior
  if (isHudHidden) {
    return (
      <div
        data-testid="portfolio-showcase-hidden-hud"
        className="fixed inset-0 z-40 pointer-events-none select-none flex items-start justify-between p-3 sm:p-4"
      >
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="portfolio-show-hud-btn"
            onClick={onToggleHudHidden}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/95 hover:bg-slate-900 border border-white/15 text-xs font-bold text-white shadow-lg cursor-pointer transition-colors"
          >
            <Eye className="w-4 h-4 text-[#00A2FF]" />
            <span>Mostrar Interface (HUD)</span>
          </button>

          {onCapturePhoto && (
            <button
              type="button"
              data-testid="portfolio-capture-photo-hidden-btn"
              onClick={onCapturePhoto}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#e3be42] text-slate-950 text-xs font-extrabold shadow-lg cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4" />
              <span>Capturar Foto (.PNG)</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="portfolio-showcase-overlay"
      className="fixed inset-0 z-40 pointer-events-none select-none flex justify-between p-3 sm:p-4 gap-3"
    >
      {/* Input oculto para Upload de Imagem 3D (PNG, JPG, WebP) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Divisor Vertical Arrastável Antes / Depois no modo Foto Realista 2D */}
      {viewMode === 'photo2d' && splitRatio > 0 && !isHudHidden && (
        <div
          data-testid="portfolio-photo2d-split-divider"
          style={{ left: `${splitRatio * 100}%` }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsDraggingSplit(true);
            updateSplitFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!isDraggingSplit) return;
            e.preventDefault();
            updateSplitFromClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setIsDraggingSplit(false);
          }}
          onPointerCancel={() => setIsDraggingSplit(false)}
          className="fixed top-0 bottom-0 z-30 -translate-x-1/2 w-8 cursor-ew-resize pointer-events-auto flex items-center justify-center group"
        >
          <div className="h-full w-0.5 bg-white/90 shadow-[0_0_12px_rgba(0,162,255,0.85)]" />
          <div className="absolute top-1/2 -translate-y-1/2 flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-slate-950/90 border border-white/20 text-[10px] font-extrabold tracking-wider text-slate-200 shadow-md">
              ANTES
            </span>
            <div className="w-7 h-7 rounded-full bg-[#D4AF37] text-slate-950 border-2 border-white shadow-lg flex items-center justify-center text-xs font-black">
              ↔
            </div>
            <span className="px-2 py-0.5 rounded-md bg-slate-950/90 border border-[#00A2FF]/50 text-[10px] font-extrabold tracking-wider text-[#00A2FF] shadow-md">
              DEPOIS
            </span>
          </div>
        </div>
      )}

      {/* Lado Esquerdo Livre: Navegação Topo + Seletor de Cômodo + Dock Compacto de Câmera e Iluminação no Rodapé */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        {/* Topo Esquerdo: Voltar ao Menu + Seletor Segmentado 2D/3D + Modo Apresentação / Foto */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="portfolio-back-menu-btn"
              onClick={onBackToMenu}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl epoxi-glass-panel hover:bg-slate-900/95 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A2FF]"
            >
              <ArrowLeft className="w-4 h-4 text-[#00A2FF]" />
              <span>Voltar ao Menu</span>
            </button>

            {/* Seletor Segmentado: Foto Realista vs Maquete 3D */}
            <div
              role="group"
              aria-label="Modo de Visualização do Portfólio"
              data-testid="portfolio-view-mode-selector"
              className="inline-flex items-center p-1 rounded-xl epoxi-glass-panel border border-white/15 gap-1"
            >
              <button
                type="button"
                data-testid="portfolio-view-mode-photo2d"
                onClick={() => onChangeViewMode?.('photo2d')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'photo2d'
                    ? 'bg-[#00A2FF] text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                Foto Realista
              </button>
              <button
                type="button"
                data-testid="portfolio-view-mode-model3d"
                onClick={() => onChangeViewMode?.('model3d')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'model3d'
                    ? 'bg-[#00A2FF] text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                Maquete 3D
              </button>
            </div>

            <MenuMusicMuteButton variant="showroom" />

            {onToggleHudHidden && (
              <button
                type="button"
                data-testid="portfolio-hide-hud-btn"
                onClick={onToggleHudHidden}
                title="Ocultar menus para apresentar o ambiente em tela limpa ao cliente"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl epoxi-glass-panel hover:bg-slate-900/95 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <EyeOff className="w-3.5 h-3.5 text-[#00A2FF]" />
                <span>Ocultar HUD</span>
              </button>
            )}

            {onCapturePhoto && (
              <button
                type="button"
                data-testid="portfolio-capture-photo-btn"
                onClick={onCapturePhoto}
                title="Baixar imagem .PNG limpa da cena 3D atual sem botões na frente"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#e3be42] active:bg-[#c29e2b] text-slate-950 text-xs font-extrabold shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Capturar Foto</span>
              </button>
            )}
          </div>

          {/* Seletor Rápido de Ambiente: Cenários Fotográficos (photo2d) vs Maquete 3D (model3d) */}
          {viewMode === 'model3d' && (
            <div
              role="group"
              aria-label="Seletor de Cômodo Meu Ambiente"
              data-testid="showroom-room-preset-bar"
              className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl epoxi-glass-panel self-start"
            >
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-[#D4AF37] uppercase tracking-wider">
                <Home className="w-3.5 h-3.5 text-[#00A2FF]" />
                <span>Meu Ambiente:</span>
              </span>
              {SHOWROOM_ROOM_PRESETS.map((room) => {
                const isSelected = roomPreset === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    data-testid={`showroom-room-${room.id}`}
                    onClick={() => onSelectRoomPreset(room.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#00A2FF] text-slate-950 shadow-sm'
                        : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.1] hover:text-white border border-white/10'
                    }`}
                  >
                    <span>{room.shortLabel}</span>
                    <span
                      className={`ml-1.5 font-epoxi-mono text-[10px] ${
                        isSelected ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {room.defaultAreaM2}m²
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Rodapé Esquerdo: Controles de Transição Antes/Depois, Cenários Foto Realista ou Câmera Orbital/1ª Pessoa e Iluminação (Retrátil) */}
        <div className="flex flex-col items-start pointer-events-none">
          <button
            type="button"
            onClick={() => setIsControlsExpanded((prev) => !prev)}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-950/95 hover:bg-slate-900 border border-white/12 text-[11px] font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            {isControlsExpanded ? (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-[#00A2FF]" />
                <span>Ocultar Câmera, Luz &amp; Transição</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-[#00A2FF]" />
                <span>Câmera, Luz &amp; Transição</span>
              </>
            )}
          </button>

          {isControlsExpanded && (
            <div className="pointer-events-auto max-w-full epoxi-glass-panel rounded-2xl p-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
              {viewMode === 'photo2d' ? (
                <>
                  {/* Cenários Fotográficos no lugar dos presets de câmera */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 mr-0.5 whitespace-nowrap">
                      <Camera className="w-3.5 h-3.5 text-[#00A2FF]" />
                      <span>Cenário:</span>
                    </span>
                    {PORTFOLIO_PHOTO_PRESETS.map((preset) => {
                      const active = photoPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`portfolio-photo-preset-${preset.id}`}
                          onClick={() => onChangePhotoPreset?.(preset.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#00A2FF] text-slate-950'
                              : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] hover:text-white border border-white/10'
                          }`}
                        >
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Toggle Rápido Comparar Antes / Depois */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      data-testid="portfolio-photo2d-compare-toggle"
                      onClick={() => onChangeSplitRatio?.(splitRatio > 0 ? 0 : 0.5)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        splitRatio > 0
                          ? 'bg-[#D4AF37] text-slate-950 shadow-sm'
                          : 'bg-white/[0.06] text-slate-200 hover:bg-white/[0.12] border border-white/15'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Comparar Antes / Depois</span>
                    </button>
                  </div>
                </>
              ) : (
                /* Câmera Orbital + Visão Altura de Pessoa (1ª Pessoa) no modo Maquete 3D 360 */
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 mr-0.5 whitespace-nowrap">
                    <Eye className="w-3.5 h-3.5 text-[#00A2FF]" />
                    <span>Câmera:</span>
                  </span>
                  {CAMERA_PRESETS.map((preset) => {
                    const active = activeCameraPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`showroom-camera-${preset.id}`}
                        onClick={() => onSelectCameraPreset(preset.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? preset.isFirstPerson
                              ? 'bg-[#D4AF37] text-slate-950'
                              : 'bg-[#00A2FF] text-slate-950'
                            : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] hover:text-white border border-white/10'
                        }`}
                      >
                        {preset.isFirstPerson && <User className="w-3 h-3" />}
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Seletor Rápido de Iluminação do Ambiente (Luz do Dia / Spots Quentes / Luz Fria) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 mr-0.5 whitespace-nowrap">
                  <Lightbulb className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Iluminação:</span>
                </span>
                <div
                  role="group"
                  aria-label="Iluminação do Ambiente"
                  className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/10"
                >
                  {LIGHTING_OPTIONS.map((opt) => {
                    const active = lightingPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`showroom-lighting-${opt.id}`}
                        onClick={() => onSelectLightingPreset(opt.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? opt.id === 'warm_spots'
                              ? 'bg-amber-500 text-slate-950'
                              : opt.id === 'cool_light'
                                ? 'bg-sky-400 text-slate-950'
                                : 'bg-[#D4AF37] text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                        }`}
                      >
                        {opt.icon === 'daylight' && <Sun className="w-3 h-3" />}
                        {opt.icon === 'warm_spots' && <Lightbulb className="w-3 h-3" />}
                        {opt.icon === 'cool_light' && <Moon className="w-3 h-3" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transição Antes & Depois */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 mr-0.5">
                  <Layers className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Transição:</span>
                </span>
                {SPLIT_OPTIONS.map((opt) => {
                  const active = Math.abs(splitRatio - opt.ratio) < 0.05;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onChangeSplitRatio?.(opt.ratio)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#D4AF37] text-slate-950'
                          : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] hover:text-white border border-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Painel Lateral Direito: Configurador Interativo / Showroom PAULAO EPOXI 3D */}
      <div className="pointer-events-auto flex flex-col items-end shrink-0">
        {!isDrawerOpen ? (
          <button
            type="button"
            data-testid="showroom-expand-drawer-btn"
            onClick={() => setIsDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl epoxi-glass-panel hover:bg-slate-900/95 text-xs font-bold text-white cursor-pointer transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#00A2FF]" />
            <span>Abrir Configurador Showroom</span>
          </button>
        ) : (
          <aside
            data-testid="showroom-configurator-panel"
            className="w-[375px] sm:w-[426px] max-w-[94vw] max-h-[calc(100vh-24px)] flex flex-col epoxi-glass-panel rounded-2xl overflow-hidden"
          >
            {/* 1. Cabeçalho Profissional PAULAO EPOXI 3D */}
            <header className="flex-shrink-0 px-4 pt-3.5 pb-3 bg-white/[0.03] border-b border-white/10">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    data-testid="showroom-brand-title"
                    className="font-epoxi-display text-lg font-extrabold tracking-[0.12em] uppercase text-white leading-none flex items-center gap-1.5"
                  >
                    <span>{SHOWROOM_BRANDING.brandPrimary}</span>
                    <span className="text-[#00A2FF]">{SHOWROOM_BRANDING.brandAccent}</span>
                  </h2>
                  <p
                    data-testid="showroom-brand-subtitle"
                    className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#D4AF37] mt-1"
                  >
                    {SHOWROOM_BRANDING.showroomSubtitle}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="showroom-collapse-drawer-btn"
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-slate-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
                  title="Recolher Configurador"
                  aria-label="Recolher Configurador"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Identificação do Ambiente Atual + Atalho de Brilho */}
              <div
                data-testid="showroom-environment-bar"
                className="mt-2.5 pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[11.5px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Home className="w-3.5 h-3.5 text-[#00A2FF] shrink-0" />
                  <span className="font-bold text-white truncate">
                    {environmentLabel} ({areaM2} m²)
                  </span>
                </div>
                <span className="font-epoxi-mono text-[10.5px] text-emerald-400 font-semibold whitespace-nowrap">
                  Brilho Resina: {Math.round(glossLevel * 100)}%
                </span>
              </div>
            </header>

            {/* 2. Abas Principais do Configurador (4 Abas: Piso, Parede, Upload 3D, Orçamento) */}
            <div
              role="tablist"
              aria-label="Configurador do Showroom PAULAO EPOXI 3D"
              className="flex-shrink-0 grid grid-cols-4 gap-1 p-1.5 bg-slate-950/80 border-b border-white/10"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'floor'}
                data-testid="showroom-tab-floor"
                onClick={() => setActiveTab('floor')}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'floor'
                    ? 'bg-[#00A2FF] text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="truncate max-w-full">Piso Epóxi</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'wall'}
                data-testid="showroom-tab-wall"
                onClick={() => setActiveTab('wall')}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'wall'
                    ? 'bg-[#00A2FF] text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <PaintBucket className="w-3.5 h-3.5" />
                <span className="truncate max-w-full">Parede 3D</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'upload3d'}
                data-testid="showroom-tab-upload3d"
                onClick={() => setActiveTab('upload3d')}
                className={`relative flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'upload3d'
                    ? 'bg-emerald-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span className="truncate max-w-full">Upload 3D</span>
                {hasAnyUploadActive && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-slate-950"
                    title="Imagem 3D personalizada ativa"
                  />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'budget'}
                data-testid="showroom-tab-budget"
                onClick={() => setActiveTab('budget')}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'budget'
                    ? 'bg-[#D4AF37] text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                <span className="truncate max-w-full">Orçamento</span>
              </button>
            </div>

            {/* 3. Conteúdo Dinâmico das 4 Abas */}
            <div className="flex-1 min-h-0 overflow-y-auto epoxi-scroll p-4 space-y-4 text-xs">
              {/* ABA 1: [PISO / REVESTIMENTOS] */}
              {activeTab === 'floor' && (
                <div data-testid="showroom-floor-panel" className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="truncate">
                      Piso:{' '}
                      <strong className="text-white">
                        {floorUpload.enabled && floorUpload.dataUrl
                          ? `Upload 3D (${floorUpload.fileName || 'Personalizado'})`
                          : selectedFinish.name}
                      </strong>
                    </span>
                    <span className="font-epoxi-mono text-[#00A2FF] font-semibold shrink-0">
                      {formatCurrencyBRL(PRICE_PER_M2_MAP[selectedFinish.id] ?? 240)}/m²
                    </span>
                  </div>

                  {/* Atalho rápido para Upload de Imagem no Piso 3D */}
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-emerald-300 block">
                        {floorUpload.enabled && floorUpload.dataUrl
                          ? 'Imagem Própria Ativa no Piso 3D'
                          : 'Quer testar sua arte no Piso 3D?'}
                      </span>
                      <span className="text-[10px] text-slate-300 truncate block">
                        {floorUpload.enabled && floorUpload.dataUrl
                          ? floorUpload.fileName || 'Resina epóxi cristal aplicada por cima'
                          : 'Envie PNG, JPG ou WebP com resina alto brilho'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {floorUpload.enabled && floorUpload.dataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCustomUpload('floor', { enabled: false })
                          }
                          className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-[10px] font-semibold text-slate-300 border border-white/10 cursor-pointer"
                        >
                          Usar Catálogo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUploadTarget('floor');
                          setActiveTab('upload3d');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10.5px] font-bold cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload Piso 3D</span>
                      </button>
                    </div>
                  </div>

                  {SHOWROOM_FLOOR_CATEGORIES.map((category) => (
                    <section key={category.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[11px] font-bold tracking-wide text-slate-200">
                          {category.label}
                        </h3>
                        <span className="text-[10px] text-slate-500">
                          {category.finishIds.length} opções
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {category.finishIds.map((fid) => {
                          const finish = finishMap.get(fid);
                          if (!finish) return null;
                          const isSelected =
                            selectedFinish.id === finish.id &&
                            !(floorUpload.enabled && floorUpload.dataUrl);
                          const priceM2 = PRICE_PER_M2_MAP[finish.id] ?? 240;

                          return (
                            <button
                              key={finish.id}
                              type="button"
                              data-testid={`portfolio-swatch-${finish.id}`}
                              onClick={() => {
                                if (floorUpload.enabled) {
                                  onUpdateCustomUpload('floor', { enabled: false });
                                }
                                onSelectFinish(finish);
                              }}
                              title={`${finish.name} — ${finish.description}`}
                              className={`group rounded-xl overflow-hidden border text-left transition-all cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A2FF] ${
                                isSelected
                                  ? 'border-[#00A2FF] bg-[#00A2FF]/12 shadow-[0_0_0_1px_rgba(0,162,255,0.45)]'
                                  : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                              }`}
                            >
                              <div
                                className="relative w-full h-14 border-b border-white/10 overflow-hidden"
                                style={getFloorThumbnailStyle(finish)}
                              >
                                <div
                                  className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/25 pointer-events-none"
                                  aria-hidden="true"
                                />
                                {isSelected && (
                                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#00A2FF] text-slate-950 flex items-center justify-center shadow">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                )}
                              </div>

                              <div className="p-2 flex-1 flex flex-col justify-between gap-0.5">
                                <span className="text-[10.5px] font-bold text-white leading-tight line-clamp-2">
                                  {finish.name}
                                </span>
                                <span className="font-epoxi-mono text-[9.5px] text-slate-400">
                                  R$ {priceM2}/m²
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* ABA 2: [PAREDES & ESTILOS] */}
              {activeTab === 'wall' && (
                <div data-testid="showroom-wall-panel" className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="truncate">
                      Parede:{' '}
                      <strong className="text-white">
                        {wallUpload.enabled && wallUpload.dataUrl
                          ? `Upload 3D (${wallUpload.fileName || 'Painel 3D'})`
                          : selectedWall.name}
                      </strong>
                    </span>
                    <span className="font-epoxi-mono text-[#D4AF37] font-semibold shrink-0">
                      {formatCurrencyBRL(WALL_PRICE_PER_M2_MAP[selectedWall.id] ?? 55)}/m²
                    </span>
                  </div>

                  {/* Atalho rápido para Upload de Imagem na Parede 3D */}
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-emerald-300 block">
                        {wallUpload.enabled && wallUpload.dataUrl
                          ? 'Painel 3D Personalizado Ativo'
                          : 'Parede 3D com Imagem Própria'}
                      </span>
                      <span className="text-[10px] text-slate-300 truncate block">
                        {wallUpload.enabled && wallUpload.dataUrl
                          ? wallUpload.fileName || 'Acabamento resinado na parede principal'
                          : 'Aplique foto ou painel decorativo encapsulado'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {wallUpload.enabled && wallUpload.dataUrl && (
                        <button
                          type="button"
                          onClick={() => onUpdateCustomUpload('wall', { enabled: false })}
                          className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-[10px] font-semibold text-slate-300 border border-white/10 cursor-pointer"
                        >
                          Usar Catálogo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUploadTarget('wall');
                          setActiveTab('upload3d');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10.5px] font-bold cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload Parede 3D</span>
                      </button>
                    </div>
                  </div>

                  {SHOWROOM_WALL_CATEGORIES.map((category) => (
                    <section key={category.id} className="space-y-2">
                      <div>
                        <h3 className="text-[11px] font-bold tracking-wide text-slate-200">
                          {category.label}
                        </h3>
                        <p className="text-[10px] text-slate-400 mt-0.5">{category.subtitle}</p>
                      </div>

                      <div
                        className={`grid gap-2 ${
                          category.wallIds.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                        }`}
                      >
                        {category.wallIds.map((wid) => {
                          const wall = wallMap.get(wid);
                          if (!wall) return null;
                          const isSelected =
                            selectedWall.id === wall.id &&
                            !(wallUpload.enabled && wallUpload.dataUrl);
                          const wallPrice = WALL_PRICE_PER_M2_MAP[wall.id] ?? 55;

                          return (
                            <button
                              key={wall.id}
                              type="button"
                              data-testid={`portfolio-wall-${wall.id}`}
                              onClick={() => {
                                if (wallUpload.enabled) {
                                  onUpdateCustomUpload('wall', { enabled: false });
                                }
                                onSelectWall(wall);
                              }}
                              title={wall.description ?? wall.name}
                              className={`group rounded-xl overflow-hidden border text-left transition-all cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A2FF] ${
                                isSelected
                                  ? 'border-[#00A2FF] bg-[#00A2FF]/12 shadow-[0_0_0_1px_rgba(0,162,255,0.45)]'
                                  : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                              }`}
                            >
                              <div
                                className="relative w-full h-14 border-b border-white/10 overflow-hidden"
                                style={getWallThumbnailStyle(wall)}
                              >
                                {isSelected && (
                                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#00A2FF] text-slate-950 flex items-center justify-center shadow">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                )}
                              </div>

                              <div className="p-2 flex-1 flex flex-col justify-between gap-0.5">
                                <span className="text-[10.5px] font-bold text-white leading-tight line-clamp-2">
                                  {wall.name}
                                </span>
                                <span className="font-epoxi-mono text-[9.5px] text-slate-400">
                                  R$ {wallPrice}/m²
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* ABA 3: [UPLOAD DE IMAGEM PRÓPRIA (PISO 3D E PAREDE 3D) + BRILHO DA RESINA] */}
              {activeTab === 'upload3d' && (
                <div data-testid="showroom-upload3d-panel" className="space-y-4">
                  {/* Seletor de Superfície Alvo: Piso 3D vs Parede 3D */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-200 block">
                      1. Onde aplicar a imagem personalizada?
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="upload-target-floor-btn"
                        onClick={() => setUploadTarget('floor')}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                          uploadTarget === 'floor'
                            ? 'border-emerald-400 bg-emerald-400/15 text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                        }`}
                      >
                        <div>
                          <span className="text-[11px] font-bold block">Aplicar no Piso 3D</span>
                          <span className="text-[9.5px] text-slate-400">
                            {floorUpload.dataUrl
                              ? floorUpload.enabled
                                ? 'Ativo no chão'
                                : 'Salvo (pausado)'
                              : 'Sem imagem'}
                          </span>
                        </div>
                        {floorUpload.enabled && floorUpload.dataUrl && (
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                        )}
                      </button>

                      <button
                        type="button"
                        data-testid="upload-target-wall-btn"
                        onClick={() => setUploadTarget('wall')}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                          uploadTarget === 'wall'
                            ? 'border-emerald-400 bg-emerald-400/15 text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                        }`}
                      >
                        <div>
                          <span className="text-[11px] font-bold block">Aplicar na Parede 3D</span>
                          <span className="text-[9.5px] text-slate-400">
                            {wallUpload.dataUrl
                              ? wallUpload.enabled
                                ? 'Ativo na parede'
                                : 'Salvo (pausado)'
                              : 'Sem imagem'}
                          </span>
                        </div>
                        {wallUpload.enabled && wallUpload.dataUrl && (
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Área de Upload por Botão ou Drag & Drop */}
                  <div
                    data-testid="showroom-upload-dropzone"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingFile(true);
                    }}
                    onDragLeave={() => setIsDraggingFile(false)}
                    onDrop={handleDropFile}
                    className={`p-3.5 rounded-xl border-2 border-dashed transition-colors ${
                      isDraggingFile
                        ? 'border-emerald-400 bg-emerald-400/15'
                        : 'border-white/20 bg-white/[0.03] hover:border-emerald-400/60'
                    }`}
                  >
                    {activeUploadSettings.dataUrl ? (
                      <div className="flex items-center gap-3">
                        <img
                          src={activeUploadSettings.dataUrl}
                          alt={activeUploadSettings.fileName || 'Preview 3D'}
                          className="w-16 h-16 rounded-lg object-cover border border-white/20 shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-white truncate">
                              {activeUploadSettings.fileName || 'Imagem 3D Carregada'}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                                activeUploadSettings.enabled
                                  ? 'bg-emerald-400/20 text-emerald-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {activeUploadSettings.enabled ? 'Ativa' : 'Oculta'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10px] font-bold cursor-pointer"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Trocar Imagem</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onUpdateCustomUpload(uploadTarget, {
                                  enabled: !activeUploadSettings.enabled,
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-white text-[10px] font-semibold border border-white/10 cursor-pointer"
                            >
                              {activeUploadSettings.enabled ? 'Pausar' : 'Ativar'}
                            </button>

                            <button
                              type="button"
                              onClick={() => onClearCustomUpload(uploadTarget)}
                              title="Remover imagem enviada"
                              className="p-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-2 space-y-2">
                        <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto">
                          <ImagePlus className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-[11.5px] font-bold text-white">
                            Arraste sua imagem aqui ou clique para enviar
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Suporta PNG, JPG e WebP · Salvo automaticamente no navegador
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid="showroom-upload-select-file-btn"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-extrabold cursor-pointer transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            Selecionar Imagem ({uploadTarget === 'floor' ? 'Piso 3D' : 'Parede 3D'})
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {uploadError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[11px] text-rose-200">
                      {uploadError}
                    </div>
                  )}

                  {/* Controles Compactos em Tempo Real da Imagem Aplicada (Zoom, Rotação, Alinhamento X/Y) */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-white">
                        2. Ajustes da Imagem ({uploadTarget === 'floor' ? 'Piso 3D' : 'Parede 3D'})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCustomUpload(uploadTarget, {
                            zoom: 1,
                            rotationDeg: 0,
                            offsetX: 0,
                            offsetY: 0,
                          })
                        }
                        className="text-[10px] font-semibold text-[#00A2FF] hover:underline cursor-pointer"
                      >
                        Resetar Enquadramento
                      </button>
                    </div>

                    {/* Zoom / Escala */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="text-slate-300">Zoom / Escala da Arte</span>
                        <span className="font-epoxi-mono font-bold text-[#00A2FF]">
                          {activeUploadSettings.zoom.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="3.0"
                        step="0.05"
                        value={activeUploadSettings.zoom}
                        onChange={(e) =>
                          onUpdateCustomUpload(uploadTarget, {
                            zoom: Number(e.target.value),
                          })
                        }
                        aria-label="Zoom ou escala da imagem 3D"
                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#00A2FF]"
                      />
                    </div>

                    {/* Rotação Rápida (0° / 90° / 180° / 270°) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="text-slate-300 inline-flex items-center gap-1">
                          <RotateCw className="w-3 h-3 text-[#D4AF37]" />
                          <span>Rotação</span>
                        </span>
                        <span className="font-epoxi-mono text-slate-400">
                          {activeUploadSettings.rotationDeg}°
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {ROTATION_STEPS.map((deg) => {
                          const active = activeUploadSettings.rotationDeg === deg;
                          return (
                            <button
                              key={deg}
                              type="button"
                              data-testid={`upload-rotation-${deg}`}
                              onClick={() =>
                                onUpdateCustomUpload(uploadTarget, { rotationDeg: deg })
                              }
                              className={`py-1.5 rounded-lg font-epoxi-mono text-[10.5px] font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#00A2FF] text-slate-950'
                                  : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] border border-white/10'
                              }`}
                            >
                              {deg}°
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Alinhamento Horizontal (X) e Vertical (Y) */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-300">Alinhamento X</span>
                          <span className="font-epoxi-mono text-slate-400">
                            {Math.round(activeUploadSettings.offsetX * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="-0.5"
                          max="0.5"
                          step="0.02"
                          value={activeUploadSettings.offsetX}
                          onChange={(e) =>
                            onUpdateCustomUpload(uploadTarget, {
                              offsetX: Number(e.target.value),
                            })
                          }
                          aria-label="Alinhamento horizontal X"
                          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#00A2FF]"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-300">Alinhamento Y</span>
                          <span className="font-epoxi-mono text-slate-400">
                            {Math.round(activeUploadSettings.offsetY * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="-0.5"
                          max="0.5"
                          step="0.02"
                          value={activeUploadSettings.offsetY}
                          onChange={(e) =>
                            onUpdateCustomUpload(uploadTarget, {
                              offsetY: Number(e.target.value),
                            })
                          }
                          aria-label="Alinhamento vertical Y"
                          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#00A2FF]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Controle de Nível de Brilho da Resina (Alto Brilho Espelhado <-> Acetinado) */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-white">
                        3. Nível de Brilho da Resina Epóxi
                      </span>
                      <span
                        data-testid="showroom-gloss-value"
                        className="font-epoxi-mono text-[11px] font-bold text-emerald-400"
                      >
                        {glossLevel >= 0.85
                          ? `Alto Brilho Espelhado (${Math.round(glossLevel * 100)}%)`
                          : glossLevel >= 0.45
                            ? `Semi-Brilho (${Math.round(glossLevel * 100)}%)`
                            : `Acetinado (${Math.round(glossLevel * 100)}%)`}
                      </span>
                    </div>

                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.02"
                      value={glossLevel}
                      onChange={(e) => onChangeGlossLevel(Number(e.target.value))}
                      aria-label="Nível de brilho da resina epóxi"
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onChangeGlossLevel(1.0)}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                          glossLevel >= 0.9
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] border border-white/10'
                        }`}
                      >
                        Alto Brilho (100%)
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeGlossLevel(0.6)}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                          glossLevel >= 0.45 && glossLevel < 0.9
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] border border-white/10'
                        }`}
                      >
                        Semi-Brilho (60%)
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeGlossLevel(0.15)}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                          glossLevel < 0.45
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] border border-white/10'
                        }`}
                      >
                        Acetinado (15%)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ABA 4: [ORÇAMENTO & FICHA TÉCNICA] */}
              {activeTab === 'budget' && (
                <div data-testid="showroom-budget-panel" className="space-y-4">
                  {/* Ajuste Dinâmico de Área */}
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-300">
                        Área de Aplicação ({environmentLabel})
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          data-testid="showroom-budget-area"
                          className="font-epoxi-mono text-sm font-bold text-[#00A2FF]"
                        >
                          {technicalBudget.floorAreaM2} m²
                        </span>
                      </div>
                    </div>

                    <input
                      type="range"
                      min="6"
                      max="150"
                      step="1"
                      value={areaM2}
                      onChange={(e) => onChangeAreaM2(Number(e.target.value))}
                      aria-label="Área do ambiente em metros quadrados"
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#00A2FF]"
                    />
                    <div className="flex justify-between text-[10px] font-epoxi-mono text-slate-500">
                      <span>6 m²</span>
                      <span>45 m² (Sala)</span>
                      <span>150 m²</span>
                    </div>
                  </div>

                  {/* Resumo dos Acabamentos Escolhidos */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
                      <span className="text-[10px] text-slate-400 block">Piso Selecionado</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                          style={getFloorThumbnailStyle(selectedFinish)}
                        />
                        <span className="text-[11px] font-bold text-white truncate">
                          {floorUpload.enabled && floorUpload.dataUrl
                            ? `3D: ${floorUpload.fileName || 'Upload'}`
                            : selectedFinish.name}
                        </span>
                      </div>
                      <span className="font-epoxi-mono text-[10px] text-slate-400 block">
                        {technicalBudget.floorAreaM2} m² · R$ {technicalBudget.floorPricePerM2}/m²
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
                      <span className="text-[10px] text-slate-400 block">Parede de Destaque</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                          style={getWallThumbnailStyle(selectedWall)}
                        />
                        <span className="text-[11px] font-bold text-white truncate">
                          {wallUpload.enabled && wallUpload.dataUrl
                            ? `3D: ${wallUpload.fileName || 'Upload'}`
                            : selectedWall.name}
                        </span>
                      </div>
                      <span className="font-epoxi-mono text-[10px] text-slate-400 block">
                        {technicalBudget.wallAreaM2} m² · R$ {technicalBudget.wallPricePerM2}/m²
                      </span>
                    </div>
                  </div>

                  {/* Ficha Técnica: Consumo de Resina Epóxi (kg) */}
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
                      <span className="text-[11px] font-bold text-white">
                        Consumo Estimado de Resina Epóxi
                      </span>
                      <span
                        data-testid="showroom-resin-total-kg"
                        className="font-epoxi-mono text-xs font-bold text-[#00A2FF]"
                      >
                        {technicalBudget.totalResinKg.toFixed(1)} kg
                      </span>
                    </div>

                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between text-slate-300">
                        <span>Primer Epóxi (Ancoragem · 0,25 kg/m²)</span>
                        <span className="font-epoxi-mono font-semibold text-white">
                          {technicalBudget.primerKg.toFixed(1)} kg
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span>Base Autonivelante Epóxi (1,80 kg/m²)</span>
                        <span className="font-epoxi-mono font-semibold text-white">
                          {technicalBudget.baseResinKg.toFixed(1)} kg
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span>Acabamento / Topcoat PU (0,45 kg/m²)</span>
                        <span className="font-epoxi-mono font-semibold text-white">
                          {technicalBudget.topcoatKg.toFixed(1)} kg
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Orçamento Financeiro Dinâmico */}
                  <div className="p-3.5 rounded-xl bg-slate-950/85 border border-[#D4AF37]/35 space-y-2.5">
                    <div className="space-y-1.5 text-[11.5px]">
                      <div className="flex items-center justify-between text-slate-300">
                        <span>Custo Estimado de Materiais</span>
                        <span
                          data-testid="showroom-budget-materials"
                          className="font-epoxi-mono font-semibold text-white"
                        >
                          {formatCurrencyBRL(technicalBudget.materialsCostBRL)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pl-2">
                        <span>Piso Epóxi + Parede ({selectedWall.name})</span>
                        <span className="font-epoxi-mono">
                          {formatCurrencyBRL(technicalBudget.floorMaterialCostBRL)} +{' '}
                          {formatCurrencyBRL(technicalBudget.wallMaterialCostBRL)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-300 pt-1">
                        <span>Custo Estimado de Mão de Obra</span>
                        <span
                          data-testid="showroom-budget-labor"
                          className="font-epoxi-mono font-semibold text-white"
                        >
                          {formatCurrencyBRL(technicalBudget.laborCostBRL)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-white/10">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold text-slate-100">
                          Valor Total Estimado
                        </span>
                        <span
                          data-testid="showroom-budget-total"
                          className="font-epoxi-mono text-lg font-bold text-[#D4AF37]"
                        >
                          {formatCurrencyBRL(technicalBudget.totalCostBRL)}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-slate-400 text-right mt-1 font-epoxi-mono">
                        À vista (5% off): {formatCurrencyBRL(technicalBudget.discountedCashBRL)} ·
                        12x de {formatCurrencyBRL(technicalBudget.installments12xBRL)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 4. Rodapé de Ação Principal */}
            <div className="flex-shrink-0 p-3.5 bg-slate-950/90 border-t border-white/10 flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 block">Estimativa Total</span>
                <span className="font-epoxi-mono text-sm font-bold text-[#D4AF37]">
                  {formatCurrencyBRL(technicalBudget.totalCostBRL)}
                </span>
              </div>

              <button
                type="button"
                data-testid="portfolio-apply-sandbox-btn"
                onClick={() => onApplyInSandbox(selectedFinish, selectedWall)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00A2FF] hover:bg-[#1bb0ff] active:bg-[#008cdd] text-slate-950 font-bold text-xs shadow-[0_8px_24px_rgba(0,162,255,0.28)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Aplicar no Simulador</span>
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
