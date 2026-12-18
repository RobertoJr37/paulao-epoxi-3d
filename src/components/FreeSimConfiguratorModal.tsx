import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import type { SandboxCustomRoomSelectionId } from '../scene/engine.ts';
import type { CoberturaDuplexVinyl3DPresetId } from '../scene/customRooms.ts';
// #region Free Sim Default Substrate Imports
import type { SubstrateType } from '../types.ts';
import { SUBSTRATES_LIST } from '../utils/pricing.ts';
// #endregion

// #region Free Sim Configurator Types & Catalogs
export interface FreeSimRoomOption {
  id: SandboxCustomRoomSelectionId;
  name: string;
  areaLabel: string;
  dimensionsLabel: string;
  summary: string;
  badge?: string;
}

export interface Vinyl3DArtOption {
  id: CoberturaDuplexVinyl3DPresetId;
  label: string;
  depthLabel: string;
  description: string;
  previewGradient: string;
}

const FREE_SIM_ROOM_OPTIONS: readonly FreeSimRoomOption[] = [
  {
    id: 'dona_marta',
    name: 'Sala Dona Marta',
    areaLabel: '19,2 m²',
    dimensionsLabel: '4,8 × 4,0 m',
    summary: 'Sala residencial compacta com janela basculante, corredor e varanda de apoio.',
    badge: 'Obra 01',
  },
  {
    id: 'banheiro_suite_16m2',
    name: 'Banheiro Suíte',
    areaLabel: '16 m²',
    dimensionsLabel: '4,0 × 4,0 m',
    summary: 'Suíte com box de vidro, degrau rebaixado, bancada esculpida e área molhada.',
  },
  {
    id: 'cozinha_gourmet_ilha_24m2',
    name: 'Cozinha Gourmet',
    areaLabel: '24 m²',
    dimensionsLabel: '6,0 × 4,0 m',
    summary: 'Ilha central com desconto de metragem na trena, bancada norte e torre gourmet.',
  },
  {
    id: 'oficina_garagem_35m2',
    name: 'Oficina & Garagem',
    areaLabel: '35 m²',
    dimensionsLabel: '7,0 × 5,0 m',
    summary: 'Concreto bruto de alta exigência com manchas de óleo, bancada e portão amplo.',
  },
  {
    id: 'cobertura_duplex_45m2_piso_3d',
    name: 'Cobertura Duplex Piso 3D',
    areaLabel: '45 m²',
    dimensionsLabel: '7,5 × 6,0 m',
    summary: 'Living VIP com escada duplex, adesivo vinílico 3D e encapsulamento cristal.',
    badge: 'Piso 3D',
  },
  {
    id: 'classic_loft',
    name: 'Loft Clássico',
    areaLabel: '45 m²',
    dimensionsLabel: 'Ambiente Padrão',
    summary: 'Salão amplo tradicional do simulador para testes livres de cores e acabamentos.',
  },
] as const;

const VINYL_3D_ART_OPTIONS: readonly Vinyl3DArtOption[] = [
  {
    id: 'ocean_reef_3d',
    label: 'Oceano Abissal & Recife de Corais 3D',
    depthLabel: 'Profundidade Óptica Alta (2,4 m)',
    description: 'Recife tropical cristalino com corais iluminados e perspectiva submarina.',
    previewGradient: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 48%, #22d3ee 100%)',
  },
  {
    id: 'abyssal_dolphin_lagoon_3d',
    label: 'Lagoa Cristalina & Golfinhos 3D',
    depthLabel: 'Profundidade Óptica Máxima (2,8 m)',
    description: 'Águas turquesa translúcidas com cardume e efeito de profundidade máxima.',
    previewGradient: 'linear-gradient(135deg, #064e3b 0%, #0d9488 45%, #38bdf8 100%)',
  },
  {
    id: 'architectural_geode_3d',
    label: 'Geodo de Quartzo & Ouro Líquido 3D',
    depthLabel: 'Profundidade Mineral (2,1 m)',
    description: 'Veios minerais profundos com cristais de quartzo e filamentos dourados.',
    previewGradient: 'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 48%, #f59e0b 100%)',
  },
] as const;

// #region Card Background Image Maps
const FREE_SIM_ROOM_CARD_IMAGES: Record<SandboxCustomRoomSelectionId, string> = {
  dona_marta: '/images/cards/card_cenario_sala_dona_marta.webp',
  dona_marta_sala: '/images/cards/card_cenario_sala_dona_marta.webp',
  banheiro_suite_16m2: '/images/cards/card_cenario_banheiro_suite.webp',
  cozinha_gourmet_ilha_24m2: '/images/cards/card_cenario_cozinha_gourmet.webp',
  oficina_garagem_35m2: '/images/cards/card_cenario_oficina.webp',
  cobertura_duplex_45m2_piso_3d: '/images/cards/card_cenario_cobertura_duplex.webp',
  classic_loft: '/images/cards/card_cenario_loft_classico.webp',
  default: '/images/cards/card_cenario_loft_classico.webp',
};

const SUBSTRATE_CARD_IMAGES: Record<SubstrateType, string> = {
  ceramic: '/images/cards/card_substrato_ceramica_antiga.webp',
  concrete: '/images/cards/card_substrato_concreto_bruto.webp',
  burnt_cement: '/images/cards/card_substrato_cimento_queimado.webp',
  old_wood: '/images/cards/card_substrato_madeira_antiga.webp',
};

const SO_RESINA_CARD_IMAGE = '/images/cards/card_modo_so_resina.webp';
// #endregion

// #region Default Substrate Mapping by Room
export const DEFAULT_SUBSTRATE_BY_ROOM: Record<SandboxCustomRoomSelectionId, SubstrateType> = {
  dona_marta: 'ceramic',
  dona_marta_sala: 'ceramic',
  banheiro_suite_16m2: 'ceramic',
  cozinha_gourmet_ilha_24m2: 'ceramic',
  oficina_garagem_35m2: 'concrete',
  cobertura_duplex_45m2_piso_3d: 'concrete',
  classic_loft: 'burnt_cement',
  default: 'burnt_cement',
};
// #endregion

export interface FreeSimConfiguratorModalProps {
  isOpen: boolean;
  initialRoomId: SandboxCustomRoomSelectionId;
  initialSubstrate?: SubstrateType;
  initialPreppedBaseOnlyResin: boolean;
  initialVinyl3DPreset: CoberturaDuplexVinyl3DPresetId;
  onConfirm: (config: {
    roomId: SandboxCustomRoomSelectionId;
    substrate: SubstrateType;
    preppedBaseOnlyResin: boolean;
    initialVinyl3DPreset: CoberturaDuplexVinyl3DPresetId;
  }) => void;
  onClose: () => void;
}
// #endregion

// #region FreeSimConfiguratorModal Component
export const FreeSimConfiguratorModal: React.FC<FreeSimConfiguratorModalProps> = React.memo(
  ({
    isOpen,
    initialRoomId,
    initialSubstrate,
    initialPreppedBaseOnlyResin,
    initialVinyl3DPreset,
    onConfirm,
    onClose,
  }) => {
    const [selectedRoomId, setSelectedRoomId] =
      useState<SandboxCustomRoomSelectionId>(initialRoomId);
    // #region Free Sim Substrate Selection & Auto-Sync by Room
    const [selectedSubstrate, setSelectedSubstrate] = useState<SubstrateType>(
      initialSubstrate ?? DEFAULT_SUBSTRATE_BY_ROOM[initialRoomId] ?? 'ceramic'
    );
    // #endregion
    const [preppedBaseOnlyResin, setPreppedBaseOnlyResin] = useState<boolean>(
      initialPreppedBaseOnlyResin
    );
    const [selectedVinylPreset, setSelectedVinylPreset] =
      useState<CoberturaDuplexVinyl3DPresetId>(initialVinyl3DPreset);

    // #region Sync Modal Draft State on Open (Respecting Recommended Substrate Default)
    useEffect(() => {
      if (!isOpen) return;
      setSelectedRoomId(initialRoomId);
      setSelectedSubstrate(
        initialSubstrate ?? DEFAULT_SUBSTRATE_BY_ROOM[initialRoomId] ?? 'ceramic'
      );
      setPreppedBaseOnlyResin(initialPreppedBaseOnlyResin);
      setSelectedVinylPreset(initialVinyl3DPreset);
    }, [isOpen, initialRoomId, initialSubstrate, initialPreppedBaseOnlyResin, initialVinyl3DPreset]);
    // #endregion

    useEffect(() => {
      if (!isOpen) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const isCoberturaSelected = selectedRoomId === 'cobertura_duplex_45m2_piso_3d';
    const activeRoomMeta =
      FREE_SIM_ROOM_OPTIONS.find((room) => room.id === selectedRoomId) ??
      FREE_SIM_ROOM_OPTIONS[0];
    // #region Recommended Substrate Resolution & Room Click Handler
    const recommendedSubstrateId: SubstrateType =
      DEFAULT_SUBSTRATE_BY_ROOM[selectedRoomId] ?? 'ceramic';
    const activeSubstrateMeta =
      SUBSTRATES_LIST.find((sub) => sub.id === selectedSubstrate) ?? SUBSTRATES_LIST[0];

    const handleSelectRoom = (roomId: SandboxCustomRoomSelectionId) => {
      setSelectedRoomId(roomId);
      setSelectedSubstrate(DEFAULT_SUBSTRATE_BY_ROOM[roomId] ?? 'ceramic');
    };
    // #endregion

    const handleConfirmClick = () => {
      onConfirm({
        roomId: selectedRoomId,
        substrate: selectedSubstrate,
        preppedBaseOnlyResin,
        initialVinyl3DPreset: selectedVinylPreset,
      });
    };

    return (
      <div
        data-testid="free-sim-configurator-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="free-sim-config-title"
        className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-5 pointer-events-auto"
      >
        <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-950 border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.9)] overflow-hidden text-slate-100">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 bg-slate-900/75 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                  Simulador Livre · Configuração de Obra
                </p>
                <h2
                  id="free-sim-config-title"
                  className="text-base sm:text-lg font-extrabold text-white truncate"
                >
                  Escolha o Ambiente e o Modo de Início
                </h2>
              </div>
            </div>

            <button
              type="button"
              data-testid="free-sim-config-close-btn"
              onClick={onClose}
              aria-label="Fechar configurador do Simulador Livre"
              className="min-w-[48px] min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5">
            {/* 1. Seleção de Ambiente */}
            <section aria-label="Seleção de Ambiente">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <span>1. Ambiente da Obra</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  {activeRoomMeta.name} ({activeRoomMeta.areaLabel})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {/* #region Scenario Cards with Background Images */}
                {FREE_SIM_ROOM_OPTIONS.map((room) => {
                  const isSelected = room.id === selectedRoomId;
                  const roomImage = FREE_SIM_ROOM_CARD_IMAGES[room.id];
                  return (
                    <button
                      key={room.id}
                      type="button"
                      data-testid={`free-sim-room-option-${room.id}`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectRoom(room.id)}
                      className={`min-h-[84px] text-left rounded-xl border p-3 transition-all cursor-pointer flex flex-col justify-between gap-2 relative overflow-hidden group ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
                          : 'bg-slate-900/90 hover:bg-slate-900 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {roomImage && (
                        <img
                          src={roomImage}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-300 ${
                            isSelected ? 'scale-105' : 'group-hover:scale-105'
                          }`}
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/65 to-slate-950/40 pointer-events-none" />
                      <div className="relative z-10 flex flex-col justify-between gap-2 h-full">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-sm font-extrabold leading-tight ${
                                  isSelected ? 'text-amber-200' : 'text-white'
                                }`}
                              >
                                {room.name}
                              </span>
                              {room.badge && (
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide border ${
                                    room.id === 'cobertura_duplex_45m2_piso_3d'
                                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                                      : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                                  }`}
                                >
                                  {room.badge}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-bold text-cyan-300 mt-0.5 tabular-nums">
                              {room.areaLabel} · {room.dimensionsLabel}
                            </div>
                          </div>

                          <div
                            className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                              isSelected
                                ? 'bg-amber-400 border-amber-300 text-slate-950'
                                : 'bg-slate-950/60 border-white/20 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={3} />
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-300 leading-snug">{room.summary}</p>
                      </div>
                    </button>
                  );
                })}
                {/* #endregion */}
              </div>
            </section>

            {/* 2. Seletor Condicional de Arte 3D (Cobertura Duplex 45m2) */}
            {isCoberturaSelected && (
              <section
                data-testid="free-sim-vinyl-3d-selector"
                aria-label="Seleção de Arte 3D para Cobertura Duplex"
                className="rounded-2xl bg-cyan-950/30 border border-cyan-400/40 p-3.5 sm:p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-200">
                      Arte do Adesivo Vinílico 3D (Piso Cristal)
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-cyan-300/90">
                    Resina Cristal Pura 2:1 (0% pigmento)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {VINYL_3D_ART_OPTIONS.map((art) => {
                    const isArtSelected = art.id === selectedVinylPreset;
                    return (
                      <button
                        key={art.id}
                        type="button"
                        data-testid={`free-sim-vinyl-option-${art.id}`}
                        aria-pressed={isArtSelected}
                        onClick={() => setSelectedVinylPreset(art.id)}
                        className={`min-h-[84px] text-left rounded-xl border p-2.5 transition-all cursor-pointer flex flex-col gap-2 ${
                          isArtSelected
                            ? 'bg-cyan-500/20 border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                            : 'bg-slate-900/90 hover:bg-slate-900 border-white/10 hover:border-cyan-400/40'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="w-9 h-9 rounded-lg border border-white/25 shrink-0 shadow-inner"
                            style={{ backgroundImage: art.previewGradient }}
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-xs font-extrabold leading-tight ${
                                isArtSelected ? 'text-cyan-100' : 'text-white'
                              }`}
                            >
                              {art.label}
                            </div>
                            <div className="text-[10px] font-semibold text-cyan-300 mt-0.5">
                              {art.depthLabel}
                            </div>
                          </div>
                        </div>
                        <p className="text-[10.5px] text-slate-300 leading-snug">
                          {art.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* #region Substrato Base Selector with Recommended Badge */}
            <section
              data-testid="free-sim-substrate-selector"
              aria-label="Seleção de Substrato Base"
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>2. Substrato Base</span>
                  </span>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    Substrato Base (ajustado automaticamente por ambiente — toque para personalizar)
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-slate-300 shrink-0">
                  {activeSubstrateMeta.shortLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* #region Substrate Cards with Background Images */}
                {SUBSTRATES_LIST.map((sub) => {
                  const isSelected = sub.id === selectedSubstrate;
                  const isRecommended = sub.id === recommendedSubstrateId;
                  const subImage = SUBSTRATE_CARD_IMAGES[sub.id];
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      data-testid={`free-sim-substrate-option-${sub.id}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedSubstrate(sub.id)}
                      className={`min-h-[76px] text-left rounded-xl border p-3 transition-all cursor-pointer flex flex-col justify-between gap-1.5 relative overflow-hidden group ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/60 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
                          : 'bg-slate-900/90 hover:bg-slate-900 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {subImage && (
                        <img
                          src={subImage}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-300 ${
                            isSelected ? 'scale-105' : 'group-hover:scale-105'
                          }`}
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/65 to-slate-950/40 pointer-events-none" />
                      <div className="relative z-10 flex flex-col justify-between gap-1.5 h-full">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              aria-hidden="true"
                              className="w-6 h-6 rounded-lg border border-white/25 shrink-0 shadow-inner"
                              style={{ backgroundColor: sub.swatch }}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`text-xs sm:text-sm font-extrabold leading-tight ${
                                    isSelected ? 'text-amber-200' : 'text-white'
                                  }`}
                                >
                                  {sub.shortLabel}
                                </span>
                                {isRecommended && (
                                  <span
                                    data-testid={`free-sim-substrate-recommended-badge-${sub.id}`}
                                    className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide border bg-amber-500/15 border-amber-400/45 text-amber-300 whitespace-nowrap"
                                  >
                                    <span className="hidden sm:inline">★ Padrão Recomendado</span>
                                    <span className="sm:hidden">★ Recomendado</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                              isSelected
                                ? 'bg-amber-400 border-amber-300 text-slate-950'
                                : 'bg-slate-950/60 border-white/20 text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-300 leading-snug">
                          {sub.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
                {/* #endregion */}
              </div>
            </section>
            {/* #endregion */}

            {/* #region Base Pronta: Só Resina 2:1 Card with Background Image and A+B Drops Icon */}
            <section
              aria-label="Modo de Preparação da Base"
              className="rounded-2xl bg-slate-900/85 border border-white/12 p-3.5 sm:p-4 relative overflow-hidden group"
            >
              <img
                src={SO_RESINA_CARD_IMAGE}
                alt=""
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-300 ${
                  preppedBaseOnlyResin ? 'scale-105' : 'group-hover:scale-105'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/65 to-slate-950/40 pointer-events-none" />
              <button
                type="button"
                role="switch"
                aria-checked={preppedBaseOnlyResin}
                data-testid="toggle-prepped-base-resin"
                onClick={() => setPreppedBaseOnlyResin((prev) => !prev)}
                className="w-full min-h-[56px] flex items-center justify-between gap-4 text-left cursor-pointer relative z-10"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                      preppedBaseOnlyResin
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                        : 'bg-slate-800/90 border-white/15 text-amber-300'
                    }`}
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      {/* Drop A (Resina A - Ciano/Azul) */}
                      <path d="M9 3C9 3 4 8.5 4 13.5C4 16.5376 6.46243 19 9.5 19C12.5376 19 15 16.5376 15 13.5C15 8.5 9 3 9 3Z" fill="#38BDF8" fillOpacity="0.4" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      {/* Drop B (Endurecedor B - Âmbar/Dourado) */}
                      <path d="M17 9C17 9 13.5 12.5 13.5 15C13.5 16.6569 14.8431 18 16.5 18C18.1569 18 19.5 16.6569 19.5 15C19.5 12.5 17 9 17 9Z" fill="#F59E0B" fillOpacity="0.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-white">
                        Base Pronta: Só Resina 2:1
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${
                          preppedBaseOnlyResin
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                            : 'bg-slate-800/90 border-white/15 text-slate-300'
                        }`}
                      >
                        {preppedBaseOnlyResin ? 'Ativado · Etapa 4' : 'Fluxo Completo 1–6'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {preppedBaseOnlyResin
                        ? 'Ambiente entregue limpo, lixado, nivelado e com primer aplicado — inicia direto na Bancada de Mistura 2:1 (Etapa 4).'
                        : 'Inicia no fluxo completo de obra (Etapas 1 a 6): medição com trena, lixamento, aspiração, primer, mistura 2:1 e acabamento.'}
                    </p>
                  </div>
                </div>

                <div
                  aria-hidden="true"
                  className={`w-14 h-8 rounded-full p-1 transition-colors shrink-0 border ${
                    preppedBaseOnlyResin
                      ? 'bg-emerald-500 border-emerald-300'
                      : 'bg-slate-700 border-white/15'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full bg-white shadow-md transition-transform ${
                      preppedBaseOnlyResin ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>
            </section>
            {/* #endregion */}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-white/10 bg-slate-900/75 shrink-0">
            <button
              type="button"
              data-testid="free-sim-config-cancel-btn"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 font-bold text-xs sm:text-sm cursor-pointer transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              data-testid="confirm-free-sim-config-btn"
              onClick={handleConfirmClick}
              className="min-h-[48px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm tracking-wide shadow-lg cursor-pointer transition-colors flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" strokeWidth={3} />
              <span>Iniciar em {activeRoomMeta.name}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
);

FreeSimConfiguratorModal.displayName = 'FreeSimConfiguratorModal';
// #endregion
