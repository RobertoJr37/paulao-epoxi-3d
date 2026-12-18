import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  EyeOff,
  Image as ImageIcon,
  MoveHorizontal,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';

// #region BeforeAfterPhotoModal Types
export interface BeforeAfterPhotoModalProps {
  isOpen: boolean;
  beforePhotoUrl: string | null;
  afterPhotoUrl: string | null;
  roomLabel?: string;
  finishLabel?: string;
  onUpdateAfterPhoto: () => void;
  onUpdateBeforePhoto?: () => void;
  onClose: () => void;
}
// #endregion

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao decodificar imagem para comparativo.'));
    img.src = src;
  });
}

function drawRoundedBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: 'left' | 'right',
  scale: number,
  accentBorderColor: string
) {
  const fontSize = Math.round(14 * scale);
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
  const textMetrics = ctx.measureText(text);
  const padX = Math.round(12 * scale);
  const padY = Math.round(7 * scale);
  const boxW = textMetrics.width + padX * 2;
  const boxH = fontSize + padY * 2;
  const boxX = align === 'left' ? x : x - boxW;
  const radius = Math.round(8 * scale);

  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.strokeStyle = accentBorderColor;
  ctx.lineWidth = Math.max(1, 1.5 * scale);
  ctx.beginPath();
  ctx.roundRect(boxX, y, boxW, boxH, radius);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, boxX + padX, y + boxH / 2 + 0.5);
  ctx.restore();
}

// #region Android WebView / Native File Share Detection
function checkCanSharePngFile(): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    typeof File === 'undefined'
  ) {
    return false;
  }
  try {
    const dummyFile = new File([''], 'paulao-share-test.png', { type: 'image/png' });
    return navigator.canShare({ files: [dummyFile] });
  } catch {
    return false;
  }
}
// #endregion

// #region BeforeAfterPhotoModal Component
export const BeforeAfterPhotoModal: React.FC<BeforeAfterPhotoModalProps> = React.memo(
  ({
    isOpen,
    beforePhotoUrl,
    afterPhotoUrl,
    roomLabel,
    finishLabel,
    onUpdateAfterPhoto,
    onUpdateBeforePhoto,
    onClose,
  }) => {
    const [sliderPct, setSliderPct] = useState<number>(50);
    const [isCleanMode, setIsCleanMode] = useState<boolean>(false);
    const [showCleanHint, setShowCleanHint] = useState<boolean>(false);
    const [isExporting, setIsExporting] = useState<boolean>(false);
    const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
    const [canShareMobile, setCanShareMobile] = useState<boolean>(() => {
      if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
      const isMobile =
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0;
      return Boolean(isMobile && checkCanSharePngFile());
    });

    const stageRef = useRef<HTMLDivElement | null>(null);
    const pointerDragRef = useRef<{
      active: boolean;
      pointerId: number | null;
      startX: number;
      startY: number;
      moved: boolean;
    }>({
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      moved: false,
    });
    const feedbackTimerRef = useRef<number | null>(null);
    const cleanHintTimerRef = useRef<number | null>(null);

    const pushFeedback = useCallback((message: string) => {
      setStatusFeedback(message);
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setStatusFeedback(null);
        feedbackTimerRef.current = null;
      }, 2600);
    }, []);

    useEffect(() => {
      if (!isOpen) {
        setIsCleanMode(false);
        setShowCleanHint(false);
        setStatusFeedback(null);
        return;
      }
      setSliderPct(50);
    }, [isOpen]);

    useEffect(() => {
      if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
      const isMobile =
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0;
      setCanShareMobile(Boolean(isMobile && checkCanSharePngFile()));
    }, []);

    useEffect(() => {
      return () => {
        if (feedbackTimerRef.current !== null) {
          window.clearTimeout(feedbackTimerRef.current);
        }
        if (cleanHintTimerRef.current !== null) {
          window.clearTimeout(cleanHintTimerRef.current);
        }
      };
    }, []);

    useEffect(() => {
      if (!isOpen) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          if (isCleanMode) {
            setIsCleanMode(false);
            setShowCleanHint(false);
          } else {
            onClose();
          }
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setSliderPct((prev) => Math.max(0, Math.round((prev - 4) * 10) / 10));
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          setSliderPct((prev) => Math.min(100, Math.round((prev + 4) * 10) / 10));
        }
      };
      window.addEventListener('keydown', handleKeyDown, true);
      return () => window.removeEventListener('keydown', handleKeyDown, true);
    }, [isOpen, isCleanMode, onClose]);

    const updateSliderFromClientX = useCallback((clientX: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setSliderPct(Math.max(0, Math.min(100, pct)));
    }, []);

    const handleStagePointerDown = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        pointerDragRef.current = {
          active: true,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
        };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture pode não estar disponível em ambientes sintéticos
        }
        if (!isCleanMode) {
          updateSliderFromClientX(e.clientX);
        }
      },
      [isCleanMode, updateSliderFromClientX]
    );

    const handleStagePointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const drag = pointerDragRef.current;
        if (!drag.active) return;
        if (drag.pointerId !== null && e.pointerId !== drag.pointerId) return;
        const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
        if (dist >= 5) {
          drag.moved = true;
        }
        if (!isCleanMode || drag.moved) {
          updateSliderFromClientX(e.clientX);
        }
      },
      [isCleanMode, updateSliderFromClientX]
    );

    const handleStagePointerUp = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const drag = pointerDragRef.current;
        if (!drag.active) return;
        const wasSimpleTap = !drag.moved;
        pointerDragRef.current = {
          active: false,
          pointerId: null,
          startX: 0,
          startY: 0,
          moved: false,
        };
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignora caso já tenha sido liberado
        }
        if (isCleanMode && wasSimpleTap) {
          setIsCleanMode(false);
          setShowCleanHint(false);
        }
      },
      [isCleanMode]
    );

    const handleEnterCleanMode = useCallback(() => {
      setIsCleanMode(true);
      setShowCleanHint(true);
      if (cleanHintTimerRef.current !== null) {
        window.clearTimeout(cleanHintTimerRef.current);
      }
      cleanHintTimerRef.current = window.setTimeout(() => {
        setShowCleanHint(false);
        cleanHintTimerRef.current = null;
      }, 2200);
    }, []);

    const handleUpdateAfterClick = useCallback(() => {
      onUpdateAfterPhoto();
      pushFeedback('Foto DEPOIS atualizada com o ângulo atual.');
    }, [onUpdateAfterPhoto, pushFeedback]);

    const handleUpdateBeforeClick = useCallback(() => {
      if (!onUpdateBeforePhoto) return;
      onUpdateBeforePhoto();
      pushFeedback('Foto ANTES capturada com o ângulo atual.');
    }, [onUpdateBeforePhoto, pushFeedback]);

    const handleDownloadPng = useCallback(async () => {
      if (isExporting) return;
      if (!beforePhotoUrl && !afterPhotoUrl) {
        pushFeedback('Nenhuma foto disponível para exportação.');
        return;
      }

      setIsExporting(true);
      let tempCanvas: HTMLCanvasElement | null = document.createElement('canvas');
      let objectUrlToRevoke: string | null = null;

      try {
        const [beforeImg, afterImg] = await Promise.all([
          beforePhotoUrl ? loadImageElement(beforePhotoUrl) : Promise.resolve(null),
          afterPhotoUrl ? loadImageElement(afterPhotoUrl) : Promise.resolve(null),
        ]);

        const refImg = afterImg ?? beforeImg;
        if (!refImg || !tempCanvas) {
          pushFeedback('Falha ao compor imagem PNG.');
          return;
        }

        const outW = Math.max(640, refImg.naturalWidth || 1280);
        const outH = Math.max(360, refImg.naturalHeight || 720);
        tempCanvas.width = outW;
        tempCanvas.height = outH;

        const ctx = tempCanvas.getContext('2d');
        if (!ctx) {
          pushFeedback('Contexto 2D indisponível para exportação.');
          return;
        }

        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, outW, outH);

        const drawCover = (img: HTMLImageElement) => {
          const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
          const canvasRatio = outW / outH;
          let drawW = outW;
          let drawH = outH;
          let offsetX = 0;
          let offsetY = 0;

          if (imgRatio > canvasRatio) {
            drawW = outH * imgRatio;
            offsetX = (outW - drawW) / 2;
          } else {
            drawH = outW / Math.max(0.01, imgRatio);
            offsetY = (outH - drawH) / 2;
          }
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        };

        if (afterImg) {
          drawCover(afterImg);
        }

        const splitX = Math.round((sliderPct / 100) * outW);
        if (beforeImg && splitX > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, splitX, outH);
          ctx.clip();
          drawCover(beforeImg);
          ctx.restore();
        } else if (!beforeImg && splitX > 0 && afterImg) {
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.fillRect(0, 0, splitX, outH);
          ctx.restore();
        }

        const uiScale = Math.max(0.85, Math.min(2.2, outW / 1280));
        if (splitX > 2 && splitX < outW - 2) {
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
          ctx.shadowBlur = Math.round(10 * uiScale);
          ctx.fillStyle = '#ffffff';
          const lineW = Math.max(2, Math.round(3 * uiScale));
          ctx.fillRect(splitX - lineW / 2, 0, lineW, outH);

          const knobR = Math.round(16 * uiScale);
          ctx.beginPath();
          ctx.arc(splitX, outH / 2, knobR, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = Math.max(1.5, 2 * uiScale);
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = `900 ${Math.round(12 * uiScale)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('‹ ›', splitX, outH / 2 + 0.5);
          ctx.restore();
        }

        const margin = Math.round(20 * uiScale);
        if (sliderPct > 8) {
          drawRoundedBadge(
            ctx,
            'ANTES',
            margin,
            margin,
            'left',
            uiScale,
            'rgba(248, 250, 252, 0.35)'
          );
        }
        if (sliderPct < 92) {
          drawRoundedBadge(
            ctx,
            'DEPOIS',
            outW - margin,
            margin,
            'right',
            uiScale,
            'rgba(52, 211, 153, 0.65)'
          );
        }

        // Marca d'água discreta Paulao Epoxi 3D
        const wmText = 'Paulao Epoxi 3D';
        const wmFontSize = Math.round(14 * uiScale);
        ctx.save();
        ctx.font = `700 ${wmFontSize}px system-ui, -apple-system, sans-serif`;
        const wmWidth = ctx.measureText(wmText).width;
        const wmPadX = Math.round(12 * uiScale);
        const wmPadY = Math.round(6 * uiScale);
        const wmBoxW = wmWidth + wmPadX * 2;
        const wmBoxH = wmFontSize + wmPadY * 2;
        const wmX = outW - margin - wmBoxW;
        const wmY = outH - margin - wmBoxH;

        ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = Math.max(1, uiScale);
        ctx.beginPath();
        ctx.roundRect(wmX, wmY, wmBoxW, wmBoxH, Math.round(8 * uiScale));
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(wmText, wmX + wmPadX, wmY + wmBoxH / 2 + 0.5);
        ctx.restore();

        const blob = await new Promise<Blob | null>((resolve) =>
          tempCanvas?.toBlob((b) => resolve(b), 'image/png')
        );

        // #region Android WebView / Native Share Flow
        let sharedViaNative = false;
        const isMobileOrTouch =
          typeof window !== 'undefined' &&
          (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
            'ontouchstart' in window ||
            navigator.maxTouchPoints > 0);

        if (
          blob &&
          isMobileOrTouch &&
          typeof navigator !== 'undefined' &&
          typeof navigator.share === 'function' &&
          typeof navigator.canShare === 'function' &&
          typeof File !== 'undefined'
        ) {
          try {
            const file = new File([blob], 'paulao-epoxi-antes-depois.png', {
              type: 'image/png',
            });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                title: 'Paulão Epóxi 3D — Antes e Depois',
                files: [file],
              });
              sharedViaNative = true;
              pushFeedback('Comparativo compartilhado com sucesso!');
            }
          } catch (shareErr: unknown) {
            const isAbort =
              (shareErr instanceof Error &&
                (shareErr.name === 'AbortError' || shareErr.name === 'NotAllowedError')) ||
              (typeof shareErr === 'object' &&
                shareErr !== null &&
                'name' in shareErr &&
                ((shareErr as { name: string }).name === 'AbortError' ||
                  (shareErr as { name: string }).name === 'NotAllowedError'));

            if (isAbort) {
              // Tratando AbortError silenciosamente caso o usuario feche a gaveta de compartilhamento
              return;
            }
            // Em caso de falha no WebView, segue para o fallback via <a download>
          }
        }
        // #endregion

        if (!sharedViaNative) {
          const link = document.createElement('a');
          link.download = `paulao-epoxi-3d-antes-depois-${Date.now()}.png`;
          if (blob) {
            objectUrlToRevoke = URL.createObjectURL(blob);
            link.href = objectUrlToRevoke;
          } else {
            link.href = tempCanvas.toDataURL('image/png');
          }
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          pushFeedback('Comparativo PNG baixado.');
        }
      } catch {
        pushFeedback('Não foi possível gerar o arquivo PNG.');
      } finally {
        if (objectUrlToRevoke) {
          const urlToFree = objectUrlToRevoke;
          window.setTimeout(() => URL.revokeObjectURL(urlToFree), 1000);
        }
        if (tempCanvas) {
          tempCanvas.width = 0;
          tempCanvas.height = 0;
          tempCanvas = null;
        }
        setIsExporting(false);
      }
    }, [afterPhotoUrl, beforePhotoUrl, isExporting, pushFeedback, sliderPct]);

    if (!isOpen) return null;

    const subtitleParts = [roomLabel, finishLabel].filter(Boolean).join(' · ');

    return (
      <div
        data-testid="before-after-photo-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="before-after-photo-title"
        className={`fixed inset-0 z-[125] flex items-center justify-center pointer-events-auto ${
          isCleanMode ? 'bg-black p-0' : 'bg-slate-950/90 backdrop-blur-md p-2 sm:p-5'
        }`}
      >
        <div
          className={
            isCleanMode
              ? 'w-full h-full flex flex-col bg-black'
              : 'w-full max-w-5xl max-h-[94dvh] flex flex-col rounded-2xl bg-slate-950 border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.92)] overflow-hidden text-slate-100'
          }
        >
          {/* Cabeçalho do Modal (oculto no Modo Limpo) */}
          {!isCleanMode && (
            <header className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-white/10 bg-slate-900/80">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="before-after-photo-title"
                    className="text-sm sm:text-base font-extrabold text-white truncate"
                  >
                    Comparativo Antes e Depois
                  </h2>
                  <p className="text-[11px] text-slate-400 truncate">
                    {subtitleParts || 'Arraste o divisor vertical para gravar clipes ou exportar em PNG'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="before-after-close-btn"
                onClick={onClose}
                aria-label="Fechar modo foto Antes e Depois"
                className="min-w-[48px] min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </header>
          )}

          {/* Área de Comparação Interativa */}
          <div
            className={`relative flex-1 min-h-0 flex items-center justify-center overflow-hidden ${
              isCleanMode ? 'bg-black' : 'bg-slate-900/70 p-2 sm:p-4'
            }`}
          >
            <div
              ref={stageRef}
              data-testid="before-after-photo-stage"
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerCancel={handleStagePointerUp}
              className={`relative w-full h-full max-w-full max-h-full overflow-hidden select-none touch-none cursor-ew-resize flex items-center justify-center bg-slate-950 ${
                isCleanMode
                  ? ''
                  : 'rounded-xl border border-white/12 shadow-2xl aspect-video max-h-[64dvh]'
              }`}
            >
              {/* Camada DEPOIS (Piso curado espelhado) */}
              {afterPhotoUrl ? (
                <img
                  src={afterPhotoUrl}
                  alt="Piso epóxi finalizado após cura"
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900 text-slate-400 p-6 text-center pointer-events-none">
                  <ImageIcon className="w-8 h-8 text-slate-500" />
                  <span className="text-xs font-semibold">
                    Foto DEPOIS ainda não capturada. Use "Atualizar DEPOIS" para registrar a cena atual.
                  </span>
                </div>
              )}

              {/* Camada ANTES (Piso bruto/inicial recortado pelo slider vertical) */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none select-none"
                style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
              >
                {beforePhotoUrl ? (
                  <img
                    src={beforePhotoUrl}
                    alt="Piso bruto antes da aplicação"
                    draggable={false}
                    className="w-full h-full object-cover pointer-events-none select-none"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-900/95 flex flex-col items-center justify-center gap-2 p-6 text-center text-slate-300">
                    <ImageIcon className="w-8 h-8 text-amber-400/80" />
                    <span className="text-xs font-bold text-slate-200">
                      Snapshot inicial (ANTES) indisponível
                    </span>
                    <span className="text-[11px] text-slate-400 max-w-xs">
                      Capture um novo ângulo ou inicie uma nova obra para registrar o piso bruto.
                    </span>
                  </div>
                )}
              </div>

              {/* Etiquetas discretas ANTES / DEPOIS */}
              {sliderPct > 6 && (
                <span
                  data-testid="before-after-label-before"
                  className="pointer-events-none absolute top-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-sm border border-white/20 text-[11px] font-extrabold tracking-wider text-slate-100 shadow-md"
                >
                  ANTES
                </span>
              )}
              {sliderPct < 94 && (
                <span
                  data-testid="before-after-label-after"
                  className="pointer-events-none absolute top-3 right-3 z-20 px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-sm border border-emerald-400/45 text-[11px] font-extrabold tracking-wider text-emerald-200 shadow-md"
                >
                  DEPOIS
                </span>
              )}

              {/* Divisor Vertical Arrastável (0% a 100%) */}
              <div
                role="slider"
                tabIndex={0}
                data-testid="before-after-vertical-slider"
                aria-label="Controle deslizante Antes e Depois"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(sliderPct)}
                style={{ left: `${sliderPct}%` }}
                className="absolute top-0 bottom-0 z-30 w-0.5 -ml-px bg-white shadow-[0_0_14px_rgba(0,0,0,0.85)] pointer-events-none"
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 min-w-[48px] min-h-[48px] rounded-full bg-white/95 text-slate-950 border border-slate-900/20 shadow-2xl flex items-center justify-center">
                  <MoveHorizontal className="w-5 h-5" />
                </div>
              </div>

              {/* Dica temporária de 2,2s ao entrar no Modo Limpo */}
              {isCleanMode && showCleanHint && (
                <div
                  data-testid="before-after-clean-hint"
                  className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-lg bg-black/75 border border-white/20 text-[11px] font-semibold text-white whitespace-nowrap shadow-lg"
                >
                  Toque simples na tela ou ESC para restaurar controles
                </div>
              )}
            </div>
          </div>

          {/* Barra de Controles Inferior (oculta no Modo Limpo) */}
          {!isCleanMode && (
            <footer className="shrink-0 px-4 sm:px-5 py-3 border-t border-white/10 bg-slate-900/85 flex flex-col gap-2.5">
              {statusFeedback && (
                <div
                  role="status"
                  className="text-center text-xs font-semibold text-emerald-300"
                >
                  {statusFeedback}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="before-after-clean-mode-btn"
                    onClick={handleEnterCleanMode}
                    className="min-h-[48px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <EyeOff className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span>Modo Limpo (Gravar Clipe)</span>
                  </button>

                  <button
                    type="button"
                    data-testid="before-after-update-after-btn"
                    onClick={handleUpdateAfterClick}
                    className="min-h-[48px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Atualizar Foto DEPOIS</span>
                  </button>

                  {!beforePhotoUrl && onUpdateBeforePhoto && (
                    <button
                      type="button"
                      data-testid="before-after-capture-before-btn"
                      onClick={handleUpdateBeforeClick}
                      className="min-h-[48px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>Capturar ANTES</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                  <span className="text-xs font-mono font-bold text-slate-400 tabular-nums hidden sm:inline">
                    {Math.round(sliderPct)}%
                  </span>
                  {/* #region Botao de Compartilhamento / Download com deteccao inteligente */}
                  <button
                    type="button"
                    data-testid="before-after-download-png-btn"
                    disabled={isExporting || (!beforePhotoUrl && !afterPhotoUrl)}
                    onClick={handleDownloadPng}
                    className="min-h-[48px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 text-xs font-extrabold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
                  >
                    {canShareMobile ? (
                      <Share2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Download className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {isExporting
                        ? 'Exportando...'
                        : canShareMobile
                          ? 'Compartilhar / Salvar PNG'
                          : 'Baixar Comparativo (PNG)'}
                    </span>
                  </button>
                  {/* #endregion */}
                </div>
              </div>
            </footer>
          )}
        </div>
      </div>
    );
  }
);

BeforeAfterPhotoModal.displayName = 'BeforeAfterPhotoModal';
// #endregion
