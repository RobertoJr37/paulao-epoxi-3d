import React, { memo, useEffect, useState } from 'react';
import { Lock, Maximize2, X } from 'lucide-react';
import type {
  CampaignClientReaction,
  CampaignContractId,
  CampaignContractV2,
  CampaignUpgradeId,
} from '../utils/campaignV2';
import donaMartaImg from '../assets/images/client_dona_marta_1796074424313.jpg';
import drHenriqueImg from '../assets/images/client_dr_henrique_1796074425097.jpg';
import chefCamilaImg from '../assets/images/client_chef_camila_1796074425787.jpg';
import robertoMotoresImg from '../assets/images/client_roberto_motores_1796074427285.jpg';
import beatrizMarcosImg from '../assets/images/client_beatriz_marcos_1796074427147.jpg';
import {
  getToolIconEntry,
  hasToolIconFailed,
  markToolIconFailed,
  TOOL_ICON_MAP,
} from '../utils/toolIcons.ts';

interface ClientPortraitSpec {
  src: string;
  imageClass: string;
  alt: string;
}

const CLIENT_PORTRAITS: Record<CampaignContractId, ClientPortraitSpec> = {
  c1_solid_room: {
    src: donaMartaImg,
    imageClass: 'object-cover object-top scale-105',
    alt: 'Foto de perfil de Dona Marta',
  },
  c2_marble_suite: {
    src: drHenriqueImg,
    imageClass: 'object-cover object-center scale-110',
    alt: 'Foto de perfil do Dr. Henrique',
  },
  c3_metallic_kitchen: {
    src: chefCamilaImg,
    imageClass: 'object-cover object-top scale-110',
    alt: 'Foto de perfil da Chef Camila',
  },
  c4_garage_high_res: {
    src: robertoMotoresImg,
    imageClass: 'object-cover object-top scale-105',
    alt: 'Foto de perfil de Roberto Motores',
  },
  c5_showcase_3d: {
    src: beatrizMarcosImg,
    imageClass: 'object-cover object-top scale-105',
    alt: 'Foto de perfil de Arq. Beatriz e Marcos',
  },
};

export interface CampaignClientAvatarProps {
  contract: CampaignContractV2;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  locked?: boolean;
  completed?: boolean;
  onClick?: () => void;
  showZoomCue?: boolean;
  className?: string;
}

const SIZE_CLASS_MAP: Record<NonNullable<CampaignClientAvatarProps['size']>, string> = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-12 h-12 text-xs',
  lg: 'w-14 h-14 text-sm',
  xl: 'w-48 h-48 sm:w-56 sm:h-56 text-3xl',
};

export const CampaignClientAvatar: React.FC<CampaignClientAvatarProps> = ({
  contract,
  size = 'md',
  locked = false,
  completed = false,
  onClick,
  showZoomCue = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const portrait = CLIENT_PORTRAITS[contract.id];

  useEffect(() => {
    setImgFailed(false);
  }, [contract.id]);

  const ringClass = completed
    ? 'ring-2 ring-emerald-400/75'
    : locked
      ? 'ring-1 ring-slate-700'
      : 'ring-2 ring-slate-600/80';

  const avatarInner = (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 bg-slate-800 flex items-center justify-center font-extrabold text-slate-200 select-none ${SIZE_CLASS_MAP[size]} ${ringClass} ${className}`}
    >
      {!imgFailed && portrait ? (
        <img
          src={portrait.src}
          alt={portrait.alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`w-full h-full ${portrait.imageClass} ${
            locked ? 'grayscale brightness-50' : ''
          }`}
        />
      ) : (
        <span className="tracking-tight">{contract.clientAvatarInitials}</span>
      )}

      {locked && (
        <span className="absolute inset-0 bg-slate-950/45 flex items-center justify-center text-slate-200">
          <Lock className={size === 'xl' ? 'w-7 h-7' : 'w-3.5 h-3.5'} />
        </span>
      )}

      {showZoomCue && !locked && (
        <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-slate-950/90 border border-slate-600 flex items-center justify-center text-slate-200">
          <Maximize2 className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Ampliar foto de perfil de ${contract.clientName}`}
        title={`Ver perfil de ${contract.clientName}`}
        data-testid={`client-avatar-zoom-${contract.id}`}
        className="group relative rounded-full min-w-[44px] min-h-[44px] inline-flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-transform hover:scale-[1.03]"
      >
        {avatarInner}
      </button>
    );
  }

  return avatarInner;
};

export interface CampaignClientPortraitModalProps {
  contract: CampaignContractV2;
  reaction: CampaignClientReaction;
  locked?: boolean;
  zIndexClass?: string;
  onClose: () => void;
}

export const CampaignClientPortraitModal: React.FC<CampaignClientPortraitModalProps> = ({
  contract,
  reaction,
  locked = false,
  zIndexClass = 'z-[118]',
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const reactionColorClass =
    reaction.tone === 'positive'
      ? 'text-emerald-300'
      : reaction.tone === 'warning'
        ? 'text-amber-300'
        : reaction.tone === 'locked'
          ? 'text-slate-400'
          : 'text-sky-300';

  return (
    <div
      data-testid="client-portrait-lightbox"
      onClick={onClose}
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-4 bg-slate-950/88 backdrop-blur-xs`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-white truncate">
              {contract.clientName}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {contract.clientRoleLabel}
            </div>
          </div>
          <button
            type="button"
            data-testid="close-portrait-lightbox-btn"
            data-gp-autofocus="true"
            onClick={onClose}
            aria-label="Fechar foto de perfil"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <CampaignClientAvatar contract={contract} size="xl" locked={locked} />

          <div className="w-full space-y-2.5 text-left">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Recado do perfil
              </div>
              <p className="text-xs text-slate-100 mt-1 leading-relaxed">
                {contract.clientStatusText}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className={`text-[11px] font-bold ${reactionColorClass}`}>
                {reaction.label}
              </div>
              <p className="text-[11.5px] text-slate-300 mt-0.5 leading-relaxed">
                {reaction.message}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface ShopCatalogImageConfig {
  /** Caminho/URL ou import estático da foto da ferramenta (null/undefined ativa fallback automático) */
  src?: string | null;
  alt: string;
  catalogCode?: string;
}

/**
 * Mapa configurável de imagens dos equipamentos do catálogo "EpóxiPro Supply" por ID.
 * Basta informar `src` aqui (ex.: '/assets/shop/epx-01.png' ou import estático) ou colocar
 * o arquivo em `src/assets/shop/<id>.(png|jpg|webp)` / `src/assets/shop/<codigo>.(png|jpg|webp)`.
 */
export const SHOP_CATALOG_ITEM_IMAGES: Record<string, ShopCatalogImageConfig> = {
  laser_meter: {
    src: TOOL_ICON_MAP.laser_meter.src,
    alt: 'Trena a Laser Profissional (EPX-01)',
    catalogCode: 'EPX-01',
  },
  pro_spreader: {
    src: TOOL_ICON_MAP.pro_spreader.src,
    alt: 'Rodo & Desempenadeira Pro (EPX-02)',
    catalogCode: 'EPX-02',
  },
  pro_blower_vent: {
    src: TOOL_ICON_MAP.pro_blower_vent.src,
    alt: 'Ventilação & Soprador Otimizado (EPX-03)',
    catalogCode: 'EPX-03',
  },
  metallic_3d_kit: {
    src: TOOL_ICON_MAP.metallic_3d_kit.src,
    alt: 'Kit Acabamento Metalizado & 3D (EPX-04)',
    catalogCode: 'EPX-04',
  },
};

const DISCOVERED_SHOP_IMAGES = import.meta.glob<string>(
  '../assets/shop/*.{png,jpg,jpeg,webp,avif}',
  { eager: true, import: 'default' }
);

function resolveShopCatalogImage(
  upgradeId: string,
  catalogCode?: string,
  overrideSrc?: string | null
): { src: string | null; alt: string } {
  const entry = SHOP_CATALOG_ITEM_IMAGES[upgradeId];
  const mappedFallback = getToolIconEntry(upgradeId);
  const alt = entry?.alt ?? mappedFallback.alt ?? `Equipamento ${catalogCode ?? upgradeId}`;

  if (overrideSrc && overrideSrc.trim().length > 0) {
    return { src: overrideSrc.trim(), alt };
  }

  if (entry?.src && entry.src.trim().length > 0) {
    return { src: entry.src.trim(), alt };
  }

  if (mappedFallback.src && mappedFallback.src.trim().length > 0) {
    return { src: mappedFallback.src.trim(), alt };
  }

  const normalizedId = upgradeId.toLowerCase();
  const normalizedCode = (catalogCode ?? entry?.catalogCode ?? '').toLowerCase();

  for (const [assetPath, assetUrl] of Object.entries(DISCOVERED_SHOP_IMAGES)) {
    const fileName = assetPath.split('/').pop()?.toLowerCase() ?? '';
    const stem = fileName.replace(/\.[^.]+$/, '');
    if (
      stem === normalizedId ||
      (normalizedCode && (stem === normalizedCode || stem.startsWith(`${normalizedCode}-`) || stem.startsWith(`${normalizedCode}_`)))
    ) {
      return { src: assetUrl, alt };
    }
  }

  return { src: null, alt };
}

export interface ShopCatalogItemVisualProps {
  upgradeId: CampaignUpgradeId | string;
  catalogCode?: string;
  itemName?: string;
  imageSrc?: string | null;
  owned?: boolean;
  size?: 'card' | 'detail';
}

const ShopCatalogFallbackSvg: React.FC<{ upgradeId: string }> = ({ upgradeId }) => {
  if (upgradeId === 'laser_meter') {
    return (
      <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
        <rect x="24" y="18" width="26" height="48" rx="6" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.2" />
        <rect x="29" y="25" width="16" height="16" rx="2.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
        <text x="37" y="36" textAnchor="middle" fill="#38bdf8" fontSize="6.5" fontFamily="monospace" fontWeight="bold">
          4.50m
        </text>
        <circle cx="37" cy="49" r="3.4" fill="#ef4444" />
        <rect x="31" y="56" width="5" height="3.2" rx="1" fill="#64748b" />
        <rect x="38" y="56" width="5" height="3.2" rx="1" fill="#64748b" />
        <line x1="37" y1="18" x2="37" y2="6" stroke="#ef4444" strokeWidth="2" strokeDasharray="3 2" />
        <circle cx="37" cy="6" r="2.6" fill="#f87171" />
      </svg>
    );
  }

  if (upgradeId === 'pro_spreader') {
    return (
      <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
        <line x1="40" y1="10" x2="40" y2="43" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
        <rect x="14" y="42" width="52" height="10" rx="3" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="1.8" />
        <path
          d="M16 52 L16 61 L20 61 L20 55 L24 55 L24 61 L28 61 L28 55 L32 55 L32 61 L36 61 L36 55 L40 55 L40 61 L44 61 L44 55 L48 55 L48 61 L52 61 L52 55 L56 55 L56 61 L60 61 L60 55 L64 55 L64 61 L64 52 Z"
          fill="#38bdf8"
        />
        <rect x="33" y="38" width="14" height="6" rx="1.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
        <text x="40" y="71" textAnchor="middle" fill="#7dd3fc" fontSize="6.5" fontFamily="monospace" fontWeight="bold">
          CALIBRADO 2MM
        </text>
      </svg>
    );
  }

  if (upgradeId === 'pro_blower_vent') {
    return (
      <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
        <rect x="14" y="24" width="34" height="17" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
        <polygon points="48,27 60,29 60,36 48,38" fill="#cbd5e1" />
        <path d="M24 41 L20 60 L30 60 L33 41 Z" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
        <rect x="27" y="45" width="5" height="6" rx="1.5" fill="#f59e0b" />
        <path d="M63 26 C68 25, 70 28, 73 27" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        <path d="M63 32.5 C68 31.5, 70 34.5, 74 33" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
        <path d="M63 39 C68 38, 70 41, 73 39.5" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (upgradeId === 'metallic_3d_kit') {
    return (
      <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
        <rect x="13" y="24" width="24" height="40" rx="5" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="2" />
        <rect x="19" y="17" width="12" height="7" rx="2" fill="#e2e8f0" />
        <text x="25" y="46" textAnchor="middle" fill="#e0f2fe" fontSize="8" fontFamily="monospace" fontWeight="bold">
          3D
        </text>
        <rect x="42" y="31" width="25" height="33" rx="5" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
        <rect x="49" y="24" width="11" height="7" rx="2" fill="#fbbf24" />
        <path d="M46 47 C51 43, 58 51, 63 46" fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M46 53 C51 49, 58 57, 63 52" fill="none" stroke="#7dd3fc" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 80" className="w-full h-full p-2.5" aria-hidden="true">
      <rect x="14" y="22" width="52" height="38" rx="7" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
      <path d="M28 22 V16 H52 V22" fill="none" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="16" y1="38" x2="64" y2="38" stroke="#475569" strokeWidth="2" />
      <rect x="35" y="34" width="10" height="8" rx="2" fill="#f59e0b" />
    </svg>
  );
};

export const ShopCatalogItemVisual: React.FC<ShopCatalogItemVisualProps> = memo(({
  upgradeId,
  catalogCode,
  itemName,
  imageSrc,
  owned = false,
  size = 'card',
}) => {
  const resolved = resolveShopCatalogImage(upgradeId, catalogCode, imageSrc);
  const [, setFailureVersion] = useState(0);

  const boxClass =
    size === 'detail'
      ? 'w-24 h-24 sm:w-28 sm:h-28 rounded-2xl'
      : 'w-16 h-16 sm:w-20 sm:h-20 rounded-xl';

  const shouldShowImage = Boolean(resolved.src) && !hasToolIconFailed(resolved.src);

  return (
    <div
      data-testid={`shop-item-media-${upgradeId}`}
      data-media-mode={shouldShowImage ? 'image' : 'fallback'}
      className={`relative ${boxClass} shrink-0 border flex items-center justify-center overflow-hidden select-none ${
        owned
          ? 'bg-emerald-950/35 border-emerald-500/40'
          : 'bg-slate-950 border-slate-700/80'
      }`}
    >
      {/* Renderiza a miniatura diretamente sem piscar SVG enquanto carrega; fallback apenas em onError real */}
      {shouldShowImage && resolved.src ? (
        <img
          src={resolved.src}
          alt={itemName ?? resolved.alt}
          referrerPolicy="no-referrer"
          loading="eager"
          decoding="async"
          onLoad={(event) => {
            if (event.currentTarget.naturalWidth === 0) {
              markToolIconFailed(resolved.src);
              setFailureVersion((v) => v + 1);
            }
          }}
          onError={() => {
            markToolIconFailed(resolved.src);
            setFailureVersion((v) => v + 1);
          }}
          className="w-full h-full p-1.5 object-contain"
        />
      ) : (
        <ShopCatalogFallbackSvg upgradeId={upgradeId} />
      )}
    </div>
  );
});
ShopCatalogItemVisual.displayName = 'ShopCatalogItemVisual';

