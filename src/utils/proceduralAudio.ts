/**
 * Sintetizador Procedural de Música de Abertura (Web Audio API)
 * Gera uma trilha sonora harmônica em loop com pad encorpado, teclado elétrico
 * suave, linha de baixo quente, fade-in gradual, fade-out suave e controle de volume.
 */

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

interface NoteStep {
  leadFreq: number | null;
  harmonyFreq?: number | null;
  bassFreq?: number | null;
  padChord?: number[] | null;
  durationSteps?: number;
}

const MENU_VOLUME_STORAGE_KEY = 'porcelanato3d_menu_volume';
const MENU_MUTED_STORAGE_KEY = 'porcelanato3d_menu_muted';
const MAX_MENU_MASTER_GAIN = 0.24;
const STEP_INTERVAL_MS = 275; // ~109 BPM em colcheias suaves

// Referência da trilha de abertura (Suno) e caminho local padrão em /public/abertura-suno.mp3
export const OPENING_TRACK_SUNO_REFERENCE_URL = 'https://suno.com/s/P4kdXy3XDF3mGoIq';
export const OPENING_TRACK_DEFAULT_LOCAL_URL = '/abertura-suno.mp3';

export type OpeningAudioSource = 'audio' | 'synth';

function resolveConfiguredOpeningAudioUrl(): string {
  try {
    const envUrl = (
      import.meta as unknown as { env?: Record<string, string | undefined> }
    )?.env?.VITE_OPENING_AUDIO_URL;
    if (typeof envUrl === 'string' && envUrl.trim().length > 0) {
      return envUrl.trim();
    }
  } catch {
    // Fallback para caminho local padrão
  }
  return OPENING_TRACK_DEFAULT_LOCAL_URL;
}

// Progressão harmônica suave e envolvente (Cmaj9 -> Am9 -> Fmaj9 -> G13sus4 / G6)
// Frequências em Hz:
// Pad: C3=130.81, E3=164.81, G3=196.00, B3=246.94, D4=293.66, A2=110.00, F2=87.31, G2=98.00
// Lead: C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.00, A4=440.00, B4=493.88, C5=523.25, D5=587.33, E5=659.25, G5=783.99
const THEME_SEQUENCE: NoteStep[] = [
  // Compasso 1: Cmaj9 (Aberto, cristalino e acolhedor)
  {
    leadFreq: 523.25,
    harmonyFreq: 329.63,
    bassFreq: 130.81,
    padChord: [130.81, 196.0, 246.94, 293.66],
    durationSteps: 2.4,
  },
  { leadFreq: null },
  { leadFreq: 659.25, harmonyFreq: 392.0, durationSteps: 2.2 },
  { leadFreq: null },
  { leadFreq: 587.33, harmonyFreq: 392.0, bassFreq: 196.0, durationSteps: 2.2 },
  { leadFreq: 523.25, durationSteps: 1.4 },
  { leadFreq: 493.88, harmonyFreq: 329.63, durationSteps: 2.2 },
  { leadFreq: 392.0, durationSteps: 1.5 },

  // Compasso 2: Am9 (Caloroso, sofisticado e fluido)
  {
    leadFreq: 440.0,
    harmonyFreq: 261.63,
    bassFreq: 110.0,
    padChord: [110.0, 164.81, 246.94, 261.63],
    durationSteps: 2.4,
  },
  { leadFreq: null },
  { leadFreq: 523.25, harmonyFreq: 329.63, durationSteps: 2.0 },
  { leadFreq: 587.33, durationSteps: 1.4 },
  { leadFreq: 659.25, harmonyFreq: 392.0, bassFreq: 164.81, durationSteps: 3.0 },
  { leadFreq: null },
  { leadFreq: 587.33, durationSteps: 1.5 },
  { leadFreq: 523.25, durationSteps: 1.5 },

  // Compasso 3: Fmaj9 (Inspirador e arquitetônico)
  {
    leadFreq: 440.0,
    harmonyFreq: 329.63,
    bassFreq: 87.31,
    padChord: [87.31, 174.61, 220.0, 261.63, 329.63],
    durationSteps: 2.5,
  },
  { leadFreq: null },
  { leadFreq: 523.25, harmonyFreq: 349.23, durationSteps: 2.2 },
  { leadFreq: null },
  { leadFreq: 659.25, harmonyFreq: 329.63, bassFreq: 130.81, durationSteps: 2.2 },
  { leadFreq: 587.33, durationSteps: 1.4 },
  { leadFreq: 523.25, harmonyFreq: 329.63, durationSteps: 2.0 },
  { leadFreq: 392.0, durationSteps: 1.5 },

  // Compasso 4: G13sus4 -> G6 (Resolução suave para o retorno em Cmaj9)
  {
    leadFreq: 440.0,
    harmonyFreq: 293.66,
    bassFreq: 98.0,
    padChord: [98.0, 196.0, 261.63, 293.66, 329.63],
    durationSteps: 2.2,
  },
  { leadFreq: 392.0, durationSteps: 1.4 },
  { leadFreq: 493.88, harmonyFreq: 293.66, durationSteps: 2.2 },
  { leadFreq: 523.25, durationSteps: 1.4 },
  {
    leadFreq: 587.33,
    harmonyFreq: 329.63,
    bassFreq: 146.83,
    padChord: [98.0, 196.0, 246.94, 329.63],
    durationSteps: 3.0,
  },
  { leadFreq: null },
  { leadFreq: 493.88, harmonyFreq: 293.66, durationSteps: 1.8 },
  { leadFreq: null },
];

function readStoredVolume(): number {
  if (typeof window === 'undefined') return 0.72;
  try {
    const raw = window.localStorage.getItem(MENU_VOLUME_STORAGE_KEY);
    if (raw === null) return 0.72;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0.72;
  } catch {
    return 0.72;
  }
}

function readStoredMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MENU_MUTED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

class ProceduralMenuSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private leadFilter: BiquadFilterNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private delayNode: DelayNode | null = null;
  private stepTimer: number | null = null;
  private fadeOutStopTimer: number | null = null;
  private currentStep = 0;
  private isPlaying = false;
  private isMuted = readStoredMuted();
  private volume = readStoredVolume();
  private unlockListenersBound = false;

  // Suporte à trilha de áudio configurada (ex: /abertura-suno.mp3 baixada do link Suno) com fallback automático silencioso para o synth
  private customAudioUrl: string = resolveConfiguredOpeningAudioUrl();
  private audioEl: HTMLAudioElement | null = null;
  private audioLoadState: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
  private audioLoadTimeout: number | null = null;
  private audioFadeRaf: number | null = null;
  private activeSource: OpeningAudioSource = 'synth';
  private sourceListeners = new Set<(source: OpeningAudioSource) => void>();

  private notifySourceChange(next: OpeningAudioSource) {
    if (this.activeSource === next) return;
    this.activeSource = next;
    this.sourceListeners.forEach((cb) => {
      try {
        cb(next);
      } catch {
        // Ignora erro de ouvinte externo
      }
    });
  }

  private getTargetMasterGain(): number {
    if (this.isMuted || this.volume <= 0.001) return 0.0001;
    // Curva exponencial suave para percepção musical natural de volume
    return Math.max(0.0001, Math.pow(this.volume, 1.35) * MAX_MENU_MASTER_GAIN);
  }

  private getTargetHtmlAudioVolume(): number {
    if (this.isMuted || this.volume <= 0.001) return 0;
    return Math.min(1, Math.max(0, Math.pow(this.volume, 1.2) * 0.72));
  }

  private cancelHtmlAudioFade() {
    if (this.audioFadeRaf !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.audioFadeRaf);
      this.audioFadeRaf = null;
    }
  }

  private rampHtmlAudioVolume(targetVol: number, durationSec: number, onComplete?: () => void) {
    const audio = this.audioEl;
    if (!audio || typeof window === 'undefined') {
      onComplete?.();
      return;
    }
    this.cancelHtmlAudioFade();

    const startVol = audio.volume;
    const clampedTarget = Math.min(1, Math.max(0, targetVol));
    const durMs = Math.max(40, durationSec * 1000);
    const startTime = performance.now();

    const step = (now: number) => {
      if (!this.audioEl) {
        this.audioFadeRaf = null;
        return;
      }
      const t = Math.min(1, (now - startTime) / durMs);
      const eased = t * (2 - t);
      this.audioEl.volume = Math.min(1, Math.max(0, startVol + (clampedTarget - startVol) * eased));
      if (t < 1) {
        this.audioFadeRaf = window.requestAnimationFrame(step);
      } else {
        this.audioFadeRaf = null;
        onComplete?.();
      }
    };
    this.audioFadeRaf = window.requestAnimationFrame(step);
  }

  private clearAudioLoadTimeout() {
    if (this.audioLoadTimeout !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.audioLoadTimeout);
      this.audioLoadTimeout = null;
    }
  }

  private handleExternalAudioFailure() {
    this.clearAudioLoadTimeout();
    this.cancelHtmlAudioFade();
    if (this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {
        // Ignora erro ao pausar elemento inválido
      }
    }
    this.audioLoadState = 'failed';
    this.notifySourceChange('synth');
    if (this.isPlaying && this.stepTimer === null) {
      this.startProceduralSynthLoop();
    }
  }

  private tryStartExternalAudio(): boolean {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;
    if (!this.customAudioUrl || this.audioLoadState === 'failed') return false;

    if (!this.audioEl) {
      const audio = new Audio();
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;

      const onCanPlay = () => {
        if (this.audioLoadState === 'failed') return;
        this.clearAudioLoadTimeout();
        this.audioLoadState = 'ready';
        if (this.isPlaying) {
          this.stopProceduralSynthOnly();
          this.notifySourceChange('audio');
          audio.muted = false;
          const playPromise = audio.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise
              .then(() => {
                if (this.isPlaying && this.activeSource === 'audio') {
                  this.rampHtmlAudioVolume(this.getTargetHtmlAudioVolume(), 1.0);
                }
              })
              .catch((err: unknown) => {
                const name = (err as { name?: string } | null)?.name;
                if (name !== 'NotAllowedError') {
                  this.handleExternalAudioFailure();
                }
              });
          } else {
            this.rampHtmlAudioVolume(this.getTargetHtmlAudioVolume(), 1.0);
          }
        }
      };

      const onError = () => {
        this.handleExternalAudioFailure();
      };

      audio.addEventListener('canplay', onCanPlay);
      audio.addEventListener('error', onError);
      this.audioEl = audio;
      this.audioLoadState = 'loading';
      audio.src = this.customAudioUrl;
      audio.load();

      // Timeout silencioso (1.6s) para evitar silêncio prolongado caso o arquivo não exista ou retorne HTML/404
      this.clearAudioLoadTimeout();
      this.audioLoadTimeout = window.setTimeout(() => {
        if (this.audioLoadState === 'loading') {
          this.handleExternalAudioFailure();
        }
      }, 1600);
      return true;
    }

    if (this.audioLoadState === 'ready') {
      this.stopProceduralSynthOnly();
      this.notifySourceChange('audio');
      this.audioEl.volume = Math.min(this.audioEl.volume, 0.02);
      const playPromise = this.audioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (this.isPlaying && this.activeSource === 'audio') {
              this.rampHtmlAudioVolume(this.getTargetHtmlAudioVolume(), 0.95);
            }
          })
          .catch((err: unknown) => {
            const name = (err as { name?: string } | null)?.name;
            if (name !== 'NotAllowedError') {
              this.handleExternalAudioFailure();
            }
          });
      } else {
        this.rampHtmlAudioVolume(this.getTargetHtmlAudioVolume(), 0.95);
      }
      return true;
    }

    return this.audioLoadState === 'loading';
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master Gain inicia próximo de zero para permitir fade-in gradual sem estalos
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      // Barramento de melodia/baixo: passa-baixa aveludado (estilo piano elétrico / synth analógico)
      this.leadFilter = this.ctx.createBiquadFilter();
      this.leadFilter.type = 'lowpass';
      this.leadFilter.frequency.value = 2100;
      this.leadFilter.Q.value = 0.65;

      // Barramento dedicado do Pad encorpado (caloroso e sem invadir a faixa de brilho da melodia)
      this.padFilter = this.ctx.createBiquadFilter();
      this.padFilter.type = 'lowpass';
      this.padFilter.frequency.value = 780;
      this.padFilter.Q.value = 0.55;

      // Delay espacial suave (colcheia pontuada) para profundidade atmosférica
      this.delayNode = this.ctx.createDelay(0.6);
      this.delayNode.delayTime.value = 0.36;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1450;
      const delayFeedback = this.ctx.createGain();
      delayFeedback.gain.value = 0.28;
      const delayWet = this.ctx.createGain();
      delayWet.gain.value = 0.22;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(this.delayNode);
      delayFilter.connect(delayWet);

      this.leadFilter.connect(this.masterGain);
      this.leadFilter.connect(this.delayNode);
      this.padFilter.connect(this.masterGain);
      delayWet.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private rampMasterGain(targetGain: number, durationSec: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const clampedTarget = Math.max(0.0001, targetGain);
    this.masterGain.gain.cancelScheduledValues(now);
    const currentVal = Math.max(0.0001, this.masterGain.gain.value);
    this.masterGain.gain.setValueAtTime(currentVal, now);
    this.masterGain.gain.linearRampToValueAtTime(clampedTarget, now + Math.max(0.04, durationSec));
  }

  private playVoice(
    freq: number,
    type: OscillatorType,
    volume: number,
    durationSec: number,
    detuneCents = 0,
    attackSec = 0.03
  ) {
    if (!this.ctx || !this.leadFilter || this.isMuted || this.volume <= 0.001) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const voiceGain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detuneCents !== 0) {
      osc.detune.setValueAtTime(detuneCents, now);
    }

    const release = Math.max(0.24, durationSec * 0.92);
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(volume, now + attackSec);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + attackSec + release);

    osc.connect(voiceGain);
    voiceGain.connect(this.leadFilter);

    osc.start(now);
    osc.stop(now + attackSec + release + 0.05);
  }

  private playWarmPadChord(chordFreqs: number[], sustainSec: number) {
    if (!this.ctx || !this.padFilter || this.isMuted || this.volume <= 0.001) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const attackSec = 0.52;
    const releaseSec = Math.max(1.2, sustainSec * 0.95);
    const perNoteGain = 0.145 / Math.max(1, chordFreqs.length);

    for (let i = 0; i < chordFreqs.length; i++) {
      const freq = chordFreqs[i];
      // Dois osciladores levemente desafinados (chorus analógico quente)
      for (const detune of [-7, 7]) {
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();

        osc.type = detune < 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detune, now);

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.linearRampToValueAtTime(perNoteGain, now + attackSec);
        noteGain.gain.setValueAtTime(perNoteGain * 0.88, now + attackSec + sustainSec * 0.45);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + attackSec + sustainSec + releaseSec);

        osc.connect(noteGain);
        noteGain.connect(this.padFilter);

        osc.start(now);
        osc.stop(now + attackSec + sustainSec + releaseSec + 0.08);
      }
    }
  }

  private tickStep = () => {
    if (!this.isPlaying || this.activeSource !== 'synth') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume()
        .then(() => {
          if (this.isPlaying && this.activeSource === 'synth') {
            this.rampMasterGain(this.getTargetMasterGain(), 1.1);
          }
        })
        .catch(() => {
          // Aguarda gesto do usuário caso política de autoplay bloqueie
        });
    }

    const stepData = THEME_SEQUENCE[this.currentStep % THEME_SEQUENCE.length];
    const baseStepSec = STEP_INTERVAL_MS / 1000;
    const stepDurationSec = baseStepSec * (stepData.durationSteps || 1);

    if (stepData.padChord && stepData.padChord.length > 0) {
      // Pad harmônico encorpado sustentado durante o compasso
      this.playWarmPadChord(stepData.padChord, baseStepSec * 5.8);
    }

    if (stepData.leadFreq) {
      // Melodia cristalina estilo Rhodes/Bell com leve desafinação analógica
      this.playVoice(stepData.leadFreq, 'triangle', 0.19, stepDurationSec, -2, 0.025);
      this.playVoice(stepData.leadFreq, 'sine', 0.12, stepDurationSec * 1.18, 4, 0.035);
      // Harmônico sutil uma oitava acima para brilho delicado
      this.playVoice(stepData.leadFreq * 2, 'sine', 0.025, stepDurationSec * 0.65, 2, 0.02);
    }

    if (stepData.harmonyFreq) {
      this.playVoice(stepData.harmonyFreq, 'sine', 0.085, stepDurationSec * 1.35, -3, 0.04);
    }

    if (stepData.bassFreq) {
      // Baixo encorpado (seno sub + triângulo morno)
      this.playVoice(stepData.bassFreq, 'sine', 0.21, 0.85, 0, 0.035);
      this.playVoice(stepData.bassFreq, 'triangle', 0.08, 0.65, 2, 0.03);
    }

    this.currentStep = (this.currentStep + 1) % THEME_SEQUENCE.length;
  };

  private stopProceduralSynthOnly() {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.masterGain) {
      this.rampMasterGain(0.0001, 0.18);
    }
  }

  private startProceduralSynthLoop() {
    const ctx = this.ensureContext();
    this.notifySourceChange('synth');
    this.currentStep = 0;

    if (ctx) {
      if (this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
        this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      }
      if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            if (this.isPlaying && this.activeSource === 'synth') {
              this.rampMasterGain(this.getTargetMasterGain(), 1.15);
            }
          })
          .catch(() => {});
      } else {
        // Fade-in gradual (1.15s) ao iniciar a trilha synth
        this.rampMasterGain(this.getTargetMasterGain(), 1.15);
      }
    }

    if (this.stepTimer === null) {
      this.tickStep();
      this.stepTimer = window.setInterval(this.tickStep, STEP_INTERVAL_MS);
    }
  }

  private bindAutoUnlockListeners() {
    if (this.unlockListenersBound || typeof window === 'undefined') return;
    this.unlockListenersBound = true;

    const unlock = () => {
      if (!this.isPlaying) return;
      if (this.activeSource === 'audio' && this.audioEl && this.audioLoadState === 'ready') {
        if (this.audioEl.paused) {
          this.audioEl
            .play()
            .then(() => {
              if (this.isPlaying && this.activeSource === 'audio') {
                this.rampHtmlAudioVolume(this.getTargetHtmlAudioVolume(), 0.85);
              }
            })
            .catch(() => {});
        }
        return;
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx
          .resume()
          .then(() => {
            if (this.isPlaying && this.activeSource === 'synth') {
              this.rampMasterGain(this.getTargetMasterGain(), 1.0);
            }
          })
          .catch(() => {});
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('mousemove', unlock, { passive: true, once: true });
  }

  public start() {
    if (this.fadeOutStopTimer !== null) {
      window.clearTimeout(this.fadeOutStopTimer);
      this.fadeOutStopTimer = null;
    }

    if (this.isPlaying) {
      if (this.activeSource === 'audio' && this.audioEl) {
        this.rampHtmlAudioVolume(this.getTargetHtmlAudioVolume(), 0.75);
      } else {
        this.rampMasterGain(this.getTargetMasterGain(), 0.75);
      }
      return;
    }

    this.isPlaying = true;
    this.bindAutoUnlockListeners();

    // Tenta primeiro a trilha local/configurada (/abertura-suno.mp3); se falhar ou não existir, cai silenciosamente para o synth
    const attemptingExternal = this.tryStartExternalAudio();
    if (!attemptingExternal) {
      this.startProceduralSynthLoop();
    }
  }

  public fadeOutAndStop(durationSec = 0.65) {
    if (!this.isPlaying && this.stepTimer === null && (!this.audioEl || this.audioEl.paused)) {
      return;
    }
    this.isPlaying = false;
    this.clearAudioLoadTimeout();

    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }

    if (this.audioEl && !this.audioEl.paused) {
      const targetAudio = this.audioEl;
      this.rampHtmlAudioVolume(0, durationSec, () => {
        if (!this.isPlaying) {
          targetAudio.pause();
        }
      });
    }

    if (this.ctx && this.masterGain) {
      this.rampMasterGain(0.0001, durationSec);
    }

    if (this.fadeOutStopTimer !== null) {
      window.clearTimeout(this.fadeOutStopTimer);
    }
    this.fadeOutStopTimer = window.setTimeout(() => {
      this.fadeOutStopTimer = null;
      if (!this.isPlaying) {
        if (this.ctx && this.masterGain) {
          this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        }
        if (this.audioEl && !this.audioEl.paused) {
          this.audioEl.volume = 0;
          this.audioEl.pause();
        }
      }
    }, Math.round(durationSec * 1000) + 80);
  }

  public stop() {
    // Mantém compatibilidade com desmontagem aplicando fade-out suave sem corte seco
    this.fadeOutAndStop(0.55);
  }

  public setVolume(nextVolume: number): number {
    const clamped = Math.min(1, Math.max(0, Number.isFinite(nextVolume) ? nextVolume : 0.72));
    this.volume = clamped;
    const autoMuted = clamped <= 0.001;
    if (!autoMuted && this.isMuted) {
      this.isMuted = false;
    } else if (autoMuted && !this.isMuted) {
      this.isMuted = true;
    }

    try {
      window.localStorage.setItem(MENU_VOLUME_STORAGE_KEY, String(clamped));
      window.localStorage.setItem(MENU_MUTED_STORAGE_KEY, this.isMuted ? '1' : '0');
    } catch {
      // Ignora restrições de armazenamento
    }

    if (this.activeSource === 'audio' && this.audioEl && this.audioLoadState === 'ready') {
      if (this.isPlaying) {
        if (!this.isMuted && this.audioEl.paused) {
          this.audioEl.play().catch(() => {});
        }
        this.rampHtmlAudioVolume(this.getTargetHtmlAudioVolume(), 0.14);
      }
      return this.volume;
    }

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended' && !this.isMuted) {
      ctx.resume().catch(() => {});
    }
    if (this.isPlaying) {
      this.rampMasterGain(this.getTargetMasterGain(), 0.14);
    }
    return this.volume;
  }

  public getVolume(): number {
    return this.volume;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (!this.isMuted && this.volume <= 0.01) {
      this.volume = 0.65;
    }
    try {
      window.localStorage.setItem(MENU_MUTED_STORAGE_KEY, this.isMuted ? '1' : '0');
      window.localStorage.setItem(MENU_VOLUME_STORAGE_KEY, String(this.volume));
    } catch {
      // Ignora restrições de armazenamento
    }

    if (this.activeSource === 'audio' && this.audioEl && this.audioLoadState === 'ready') {
      if (this.isPlaying) {
        if (!this.isMuted && this.audioEl.paused) {
          this.audioEl.play().catch(() => {});
        }
        this.rampHtmlAudioVolume(this.getTargetHtmlAudioVolume(), this.isMuted ? 0.28 : 0.65);
      }
      return this.isMuted;
    }

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended' && !this.isMuted) {
      ctx.resume().catch(() => {});
    }
    if (this.isPlaying) {
      // Fade-in gradual ao religar (0.65s) e fade-out suave ao silenciar (0.28s)
      this.rampMasterGain(this.getTargetMasterGain(), this.isMuted ? 0.28 : 0.65);
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getActiveSource(): OpeningAudioSource {
    return this.activeSource;
  }

  public getReferenceUrl(): string {
    return OPENING_TRACK_SUNO_REFERENCE_URL;
  }

  public setCustomAudioUrl(url: string) {
    const trimmed = url.trim();
    if (!trimmed || trimmed === this.customAudioUrl) return;
    this.customAudioUrl = trimmed;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl = null;
    }
    this.audioLoadState = 'idle';
    if (this.isPlaying) {
      this.tryStartExternalAudio();
    }
  }

  public subscribeSourceChange(listener: (source: OpeningAudioSource) => void): () => void {
    this.sourceListeners.add(listener);
    return () => {
      this.sourceListeners.delete(listener);
    };
  }
}

export const menuMusicSynth = new ProceduralMenuSynthesizer();

// ============================================================================
// SISTEMA DE EFEITOS SONOROS (SFX) EM LOOP PARA CLIMA DINÂMICO
// 1. Links diretos de áudio gratuitos (Mixkit):
//    - Chuva contínua: https://assets.mixkit.co/active_storage/sfx/2393/2393-preview.mp3
//    - Neve/Vento sibilante (nevasca): https://assets.mixkit.co/active_storage/sfx/2398/2398-preview.mp3
// 2. Lógica de Volume e Filtro (Web Audio API):
//    - Toca apenas quando o respectivo clima ('rainy', 'snowy', 'windy') está ativo.
//    - Sob área coberta (isUnderRoof = true): reduz volume pela metade (50%) e aplica
//      BiquadFilterNode tipo 'lowpass' (450 Hz) para simular o som abafado batendo no teto.
//    - Na área externa (isUnderRoof = false): retorna ao volume (100%) e clareza normais (16000 Hz).
// ============================================================================

export const WEATHER_SFX_URLS = {
  rain: 'https://assets.mixkit.co/active_storage/sfx/2393/2393-preview.mp3',
  windSnow: 'https://assets.mixkit.co/active_storage/sfx/2398/2398-preview.mp3',
} as const;

export interface WeatherAudioDiagnostics {
  activeWeather: 'sunny' | 'rainy' | 'snowy' | 'windy';
  isPlaying: boolean;
  isUnderRoof: boolean;
  volumeMultiplier: number;
  effectiveVolume: number;
  filterType: BiquadFilterType;
  filterFrequencyHz: number;
  rainUrl: string;
  windSnowUrl: string;
}

class WeatherSfxManager {
  private ctx: AudioContext | null = null;
  private lowpassFilter: BiquadFilterNode | null = null;
  private masterWeatherGain: GainNode | null = null;

  private rainAudioEl: HTMLAudioElement | null = null;
  private windAudioEl: HTMLAudioElement | null = null;

  private rainBufferSource: AudioBufferSourceNode | null = null;
  private windBufferSource: AudioBufferSourceNode | null = null;
  private windLowpassFilter: BiquadFilterNode | null = null;
  private windModLfo: OscillatorNode | null = null;
  private rainSynthGain: GainNode | null = null;
  private windSynthGain: GainNode | null = null;

  private activeWeather: 'sunny' | 'rainy' | 'snowy' | 'windy' = 'sunny';
  private isUnderRoof = true;
  private isSceneActive = false;
  private isMuted = false;
  private readonly baseOutdoorVolume = 0.42;

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // BiquadFilterNode tipo Lowpass para abafar o som quando sob o teto coberto
      this.lowpassFilter = this.ctx.createBiquadFilter();
      this.lowpassFilter.type = 'lowpass';
      this.lowpassFilter.frequency.value = this.isUnderRoof ? 450 : 16000;
      this.lowpassFilter.Q.value = this.isUnderRoof ? 0.9 : 0.5;

      // GainNode principal do clima (reduz pela metade dentro do ambiente coberto)
      this.masterWeatherGain = this.ctx.createGain();
      this.masterWeatherGain.gain.value = 0.0001;

      this.lowpassFilter.connect(this.masterWeatherGain);
      this.masterWeatherGain.connect(this.ctx.destination);

      this.initHtmlAudioElements();
      this.initProceduralWeatherLayers();
    }
    return this.ctx;
  }

  private initHtmlAudioElements() {
    if (!this.ctx || !this.lowpassFilter || typeof Audio === 'undefined') return;

    try {
      // Elemento de áudio em loop para Chuva Contínua (Mixkit)
      this.rainAudioEl = new Audio(WEATHER_SFX_URLS.rain);
      this.rainAudioEl.crossOrigin = 'anonymous';
      this.rainAudioEl.loop = true;
      this.rainAudioEl.preload = 'auto';
      this.rainAudioEl.volume = 0.85;
      const rainMediaNode = this.ctx.createMediaElementSource(this.rainAudioEl);
      rainMediaNode.connect(this.lowpassFilter);
    } catch {
      // Fallback caso createMediaElementSource não seja suportado no contexto atual
    }

    try {
      // Elemento de áudio em loop para Neve / Vento Contínuo (Mixkit)
      this.windAudioEl = new Audio(WEATHER_SFX_URLS.windSnow);
      this.windAudioEl.crossOrigin = 'anonymous';
      this.windAudioEl.loop = true;
      this.windAudioEl.preload = 'auto';
      this.windAudioEl.volume = 0.85;
      const windMediaNode = this.ctx.createMediaElementSource(this.windAudioEl);
      windMediaNode.connect(this.lowpassFilter);
    } catch {
      // Fallback caso createMediaElementSource não seja suportado no contexto atual
    }
  }

  // Camada acústica contínua em Web Audio conectada ao BiquadFilterNode (lowpass)
  // Usa estritamente Ruído Rosa (Pink Noise) / Ruído Branco filtrado nas frequências graves
  // sem osciladores tonais agudos (sem efeito de sirene/ambulância)
  private initProceduralWeatherLayers() {
    if (!this.ctx || !this.lowpassFilter) return;

    const sampleRate = this.ctx.sampleRate;
    const bufferLength = sampleRate * 4;

    // 1. Buffer de Chuva Contínua (Pink/Brown noise + gotas suaves)
    const rainBuffer = this.ctx.createBuffer(1, bufferLength, sampleRate);
    const rainData = rainBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferLength; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const droplet = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 0.38 : 0;
      rainData[i] = ((b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.032) + droplet;
      b6 = white * 0.115926;
    }

    this.rainSynthGain = this.ctx.createGain();
    this.rainSynthGain.gain.value = 0.0001;
    this.rainBufferSource = this.ctx.createBufferSource();
    this.rainBufferSource.buffer = rainBuffer;
    this.rainBufferSource.loop = true;
    this.rainBufferSource.connect(this.rainSynthGain);
    this.rainSynthGain.connect(this.lowpassFilter);
    this.rainBufferSource.start(0);

    // 2. CORREÇÃO DO ÁUDIO DE VENTO/NEVE:
    // Loop contínuo e suave de "vento sibilante / brisa de inverno" usando Ruído Branco (White Noise)
    // de baixa frequência, com crossfade cosseno nas bordas do loop para zero estalos (clicks/pops)
    // e sem qualquer efeito de trovão ou gotas.
    const windBufferLength = sampleRate * 6;
    const windBuffer = this.ctx.createBuffer(1, windBufferLength, sampleRate);
    const windData = windBuffer.getChannelData(0);
    const rawWhite = new Float32Array(windBufferLength);
    let smoothPrev = 0;
    for (let i = 0; i < windBufferLength; i++) {
      const white = Math.random() * 2 - 1;
      // Suavização de 1 polo sobre o White Noise para textura de brisa invernal macia sem estalos
      smoothPrev = 0.82 * smoothPrev + 0.18 * white;
      rawWhite[i] = smoothPrev * 0.22;
    }
    // Crossfade contínuo nos últimos 4096 samples para costura de loop 100% livre de estalos
    const fadeSamples = 4096;
    for (let i = 0; i < windBufferLength; i++) {
      if (i < fadeSamples) {
        const t = i / fadeSamples;
        const w = 0.5 - 0.5 * Math.cos(t * Math.PI);
        windData[i] = rawWhite[i] * w + rawWhite[windBufferLength - fadeSamples + i] * (1 - w);
      } else {
        windData[i] = rawWhite[i];
      }
    }

    this.windSynthGain = this.ctx.createGain();
    this.windSynthGain.gain.value = 0.0001;

    // Filtro Highpass suave (110 Hz) para remover frequências sub-graves de "trovão"
    const windHighpassFilter = this.ctx.createBiquadFilter();
    windHighpassFilter.type = 'highpass';
    windHighpassFilter.frequency.value = 110;
    windHighpassFilter.Q.value = 0.5;

    // Filtro Lowpass de baixa frequência (310 Hz, Q = 1.25) para timbre de brisa de inverno sibilante suave
    this.windLowpassFilter = this.ctx.createBiquadFilter();
    this.windLowpassFilter.type = 'lowpass';
    this.windLowpassFilter.frequency.value = 310;
    this.windLowpassFilter.Q.value = 1.25;

    // Modulação lenta (0.15 Hz) na frequência de corte (235 Hz a 385 Hz) simulando brisa contínua
    this.windModLfo = this.ctx.createOscillator();
    this.windModLfo.type = 'sine';
    this.windModLfo.frequency.value = 0.15;
    const lfoCutoffDepth = this.ctx.createGain();
    lfoCutoffDepth.gain.value = 75;
    this.windModLfo.connect(lfoCutoffDepth);
    lfoCutoffDepth.connect(this.windLowpassFilter.frequency);

    this.windBufferSource = this.ctx.createBufferSource();
    this.windBufferSource.buffer = windBuffer;
    this.windBufferSource.loop = true;
    this.windBufferSource.connect(windHighpassFilter);
    windHighpassFilter.connect(this.windLowpassFilter);
    this.windLowpassFilter.connect(this.windSynthGain);
    this.windSynthGain.connect(this.lowpassFilter);

    this.windBufferSource.start(0);
    this.windModLfo.start(0);
  }

  private syncPlaybackAndFilter() {
    const shouldPlayRain = this.isSceneActive && !this.isMuted && this.activeWeather === 'rainy';
    const shouldPlayWind =
      this.isSceneActive &&
      !this.isMuted &&
      (this.activeWeather === 'snowy' || this.activeWeather === 'windy');
    const isAnyPlaying = shouldPlayRain || shouldPlayWind;

    if (!isAnyPlaying) {
      if (this.rainAudioEl && !this.rainAudioEl.paused) {
        this.rainAudioEl.pause();
      }
      if (this.windAudioEl && !this.windAudioEl.paused) {
        this.windAudioEl.pause();
      }
      if (this.ctx && this.masterWeatherGain) {
        this.masterWeatherGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      this.publishDiagnostics();
      return;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.lowpassFilter || !this.masterWeatherGain) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    // 1. Controle de Volume: reduz pela metade (0.5) quando Paulão está dentro do ambiente coberto
    const roofVolumeMultiplier = this.isUnderRoof ? 0.5 : 1.0;
    const targetVolume = this.baseOutdoorVolume * roofVolumeMultiplier;
    this.masterWeatherGain.gain.setTargetAtTime(targetVolume, now, 0.12);

    // 2. Filtro BiquadFilterNode tipo 'lowpass':
    // - Coberto (isUnderRoof = true): 450 Hz (som abafado batendo no teto)
    // - Externo (isUnderRoof = false): 16000 Hz (clareza e brilho normais)
    const targetCutoffHz = this.isUnderRoof ? 450 : 16000;
    const targetQ = this.isUnderRoof ? 0.9 : 0.5;
    this.lowpassFilter.type = 'lowpass';
    this.lowpassFilter.frequency.setTargetAtTime(targetCutoffHz, now, 0.14);
    this.lowpassFilter.Q.setTargetAtTime(targetQ, now, 0.14);

    // 3. Ativa apenas o loop correspondente ao clima atual
    if (shouldPlayRain) {
      this.rainSynthGain?.gain.setTargetAtTime(0.65, now, 0.1);
      this.windSynthGain?.gain.setTargetAtTime(0.0001, now, 0.1);
      if (this.windAudioEl && !this.windAudioEl.paused) {
        this.windAudioEl.pause();
      }
      if (this.rainAudioEl && this.rainAudioEl.paused) {
        this.rainAudioEl.volume = 0.85 * roofVolumeMultiplier;
        this.rainAudioEl.play().catch(() => {});
      } else if (this.rainAudioEl) {
        this.rainAudioEl.volume = 0.85 * roofVolumeMultiplier;
      }
    } else if (shouldPlayWind) {
      // Usa exclusivamente o sintetizador contínuo de White Noise de baixa frequência (brisa de inverno suave, sem trovão/gotas)
      const windIntensity = this.activeWeather === 'snowy' ? 0.78 : 0.68;
      this.windSynthGain?.gain.setTargetAtTime(windIntensity, now, 0.12);
      this.rainSynthGain?.gain.setTargetAtTime(0.0001, now, 0.1);
      if (this.rainAudioEl && !this.rainAudioEl.paused) {
        this.rainAudioEl.pause();
      }
      if (this.windAudioEl && !this.windAudioEl.paused) {
        this.windAudioEl.pause();
      }
    }

    this.publishDiagnostics();
  }

  private publishDiagnostics() {
    if (typeof window === 'undefined') return;
    const isPlaying =
      this.isSceneActive &&
      !this.isMuted &&
      (this.activeWeather === 'rainy' ||
        this.activeWeather === 'snowy' ||
        this.activeWeather === 'windy');
    const volumeMultiplier = this.isUnderRoof ? 0.5 : 1.0;
    const diag: WeatherAudioDiagnostics = {
      activeWeather: this.activeWeather,
      isPlaying,
      isUnderRoof: this.isUnderRoof,
      volumeMultiplier,
      effectiveVolume: isPlaying ? Number((this.baseOutdoorVolume * volumeMultiplier).toFixed(3)) : 0,
      filterType: 'lowpass',
      filterFrequencyHz: this.isUnderRoof ? 450 : 16000,
      rainUrl: WEATHER_SFX_URLS.rain,
      windSnowUrl: WEATHER_SFX_URLS.windSnow,
    };
    (window as unknown as { __weatherAudioState?: WeatherAudioDiagnostics }).__weatherAudioState = diag;
  }

  public setWeather(weather: 'sunny' | 'rainy' | 'snowy' | 'windy') {
    this.activeWeather = weather;
    this.isSceneActive = true;
    this.syncPlaybackAndFilter();
  }

  public setRoofOcclusion(isUnderRoof: boolean) {
    if (this.isUnderRoof === isUnderRoof && this.ctx) return;
    this.isUnderRoof = isUnderRoof;
    this.syncPlaybackAndFilter();
  }

  public setSceneActive(active: boolean) {
    if (this.isSceneActive === active) return;
    this.isSceneActive = active;
    this.syncPlaybackAndFilter();
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    this.syncPlaybackAndFilter();
  }

  public getDiagnostics(): WeatherAudioDiagnostics {
    const isPlaying =
      this.isSceneActive &&
      !this.isMuted &&
      (this.activeWeather === 'rainy' ||
        this.activeWeather === 'snowy' ||
        this.activeWeather === 'windy');
    const volumeMultiplier = this.isUnderRoof ? 0.5 : 1.0;
    return {
      activeWeather: this.activeWeather,
      isPlaying,
      isUnderRoof: this.isUnderRoof,
      volumeMultiplier,
      effectiveVolume: isPlaying ? Number((this.baseOutdoorVolume * volumeMultiplier).toFixed(3)) : 0,
      filterType: 'lowpass',
      filterFrequencyHz: this.isUnderRoof ? 450 : 16000,
      rainUrl: WEATHER_SFX_URLS.rain,
      windSnowUrl: WEATHER_SFX_URLS.windSnow,
    };
  }

  public stopAll() {
    this.isSceneActive = false;
    this.syncPlaybackAndFilter();
  }
}

export const weatherSfx = new WeatherSfxManager();
