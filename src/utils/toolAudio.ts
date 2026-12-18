/**
 * Sistema de Efeitos Sonoros de Ferramentas (SFX) via Web Audio API
 * - Loops contínuos e realistas de motor para Aspirador e Soprador Térmico
 * - Som reativo de raspagem/espalhamento suave de resina com o rodo no MODO APLICAÇÃO
 *   (silenciamento imediato ao parar o mouse)
 */

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

const MENU_MUTED_STORAGE_KEY = 'porcelanato3d_menu_muted';
const MENU_MUSIC_MUTED_STORAGE_KEY = 'epoxipro_menu_music_muted';

export type ActiveToolSfx = 'none' | 'aspirador' | 'soprador' | 'lixadeira';

export type AsmrOneShotSampleKey =
  | 'mallet_solid'
  | 'mallet_hollow'
  | 'tile_crack'
  | 'degreaser_spray'
  | 'tape_rip';

export type AsmrLoopSampleKey =
  | 'wap'
  | 'vacuum'
  | 'sander'
  | 'pour_resin'
  | 'mixer'
  | 'squeegee'
  | 'roller'
  | 'blower';

export type AsmrSampleKey = AsmrOneShotSampleKey | AsmrLoopSampleKey;

interface AsmrLoopVoice {
  source: AudioBufferSourceNode | null;
  gain: GainNode | null;
  active: boolean;
  lastGain: number;
  lastRate: number;
  stopTimerId: number | null;
}

const ASMR_SAMPLE_CATALOG: Readonly<Record<AsmrSampleKey, string>> = {
  // One-shots
  mallet_solid: '/assets/sfx/sfx_mallet_solid.mp3',
  mallet_hollow: '/assets/sfx/sfx_mallet_hollow.mp3',
  tile_crack: '/assets/sfx/sfx_tile_crack.mp3',
  degreaser_spray: '/assets/sfx/sfx_degreaser_spray.mp3',
  tape_rip: '/assets/sfx/sfx_tape_rip.mp3',
  // Loops
  wap: '/assets/sfx/sfx_wap_loop.mp3',
  vacuum: '/assets/sfx/sfx_vacuum_loop.mp3',
  sander: '/assets/sfx/sfx_sander_loop.mp3',
  pour_resin: '/assets/sfx/sfx_pour_resin_loop.mp3',
  mixer: '/assets/sfx/sfx_mixer_loop.mp3',
  squeegee: '/assets/sfx/sfx_squeegee_loop.mp3',
  roller: '/assets/sfx/sfx_roller_loop.mp3',
  blower: '/assets/sfx/sfx_blower_loop.mp3',
};

const ASMR_SAMPLE_KEYS: readonly AsmrSampleKey[] = [
  'mallet_solid',
  'mallet_hollow',
  'tile_crack',
  'degreaser_spray',
  'tape_rip',
  'wap',
  'vacuum',
  'sander',
  'pour_resin',
  'mixer',
  'squeegee',
  'roller',
  'blower',
];

const ASMR_LOOP_KEYS: readonly AsmrLoopSampleKey[] = [
  'wap',
  'vacuum',
  'sander',
  'pour_resin',
  'mixer',
  'squeegee',
  'roller',
  'blower',
];

export interface ToolAudioDiagnostics {
  activeToolSfx: ActiveToolSfx;
  isMotorPlaying: boolean;
  isResinScraping: boolean;
  isOrbitalSanderPlaying?: boolean;
  motorVolume: number;
  scrapingVolume: number;
  isMuted: boolean;
}

class ToolSfxManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private effectsBus: GainNode | null = null;
  private isMuted = false;
  private unlockBound = false;

  // #region Sprint D3 - Passo 4A: Blindagem visibilitychange / AudioContext em segundo plano
  private visibilityBound = false;
  private pendingGestureResume = false;
  private resumeGestureBound = false;
  private readonly handleResumeGesture = () => {
    if (!this.pendingGestureResume) return;
    this.pendingGestureResume = false;
    this.unbindResumeGesture();
    if (
      this.ctx &&
      this.ctx.state === 'suspended' &&
      !this.isMuted &&
      !this.isEffectivelyMuted()
    ) {
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx && this.ctx.state === 'running') {
            this.preloadAsmrSamples();
          }
        })
        .catch(() => {});
    }
  };
  // #endregion

  // Motor SFX nodes (Aspirador / Soprador)
  private aspiradorGain: GainNode | null = null;
  private sopradorGain: GainNode | null = null;
  private aspiradorOsc: OscillatorNode | null = null;
  private aspiradorHarmonic: OscillatorNode | null = null;
  private sopradorOsc: OscillatorNode | null = null;
  private sopradorTurbine: OscillatorNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;

  // #region Sprint C2 - ASMR Tool Audio Nodes & Pre-allocated Buffers
  private pinkBrownNoiseSource: AudioBufferSourceNode | null = null;
  private brownNoiseSource: AudioBufferSourceNode | null = null;

  // Soprador Térmico + Microbolhas (fluxo quente aveludado + 2 vozes Zero-GC para estalos)
  private sopradorAirFilter: BiquadFilterNode | null = null;
  private sopradorAirLfo: OscillatorNode | null = null;
  private sopradorPopVoices: Array<{
    osc: OscillatorNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  }> = [];
  private sopradorPopVoiceIndex = 0;
  private sopradorBubbleTimerId: number | null = null;

  // Raspagem / Espalhamento Sedoso de Resina (Rodo Dentado / Nivelador)
  private resinScrapeGain: GainNode | null = null;
  private resinFilter: BiquadFilterNode | null = null;
  private resinSilkyLowFilter: BiquadFilterNode | null = null;
  private resinFluidLfo: OscillatorNode | null = null;
  private resinFrictionOsc: OscillatorNode | null = null;
  private resinSilenceTimeout: number | null = null;
  private isResinScrapingActive = false;

  // Despejo Viscoso (Resina A/B e Balde) — nós pré-alocados Zero-GC
  private resinPourGain: GainNode | null = null;
  private resinPourBandpass: BiquadFilterNode | null = null;
  private resinPourViscosityLfo: OscillatorNode | null = null;

  // Lixadeira Orbital Elétrica SFX nodes (ruído rosa/marrom + modulação de grão abrasivo)
  private sanderGain: GainNode | null = null;
  private sanderMotorOsc: OscillatorNode | null = null;
  private sanderMotorHarmonic: OscillatorNode | null = null;
  private sanderOrbitLfo: OscillatorNode | null = null;
  private sanderGrainLfo: OscillatorNode | null = null;
  private sanderGritFilter: BiquadFilterNode | null = null;
  private sanderPadBodyFilter: BiquadFilterNode | null = null;
  private isSanderAudioActive = false;
  // #endregion

  // Lavadora de Alta Pressão ("Vapo") SFX nodes (bomba + jato de água pressurizado contínuo)
  private pressureWasherGain: GainNode | null = null;
  private pressureWasherPumpOsc: OscillatorNode | null = null;
  private pressureWasherJetFilter: BiquadFilterNode | null = null;
  private isPressureWasherAudioActive = false;

  // Fita Crepe (Masking Tape) — cadeia pré-alocada Zero-GC (ruído branco/rosa + bandpass + highpass aderência)
  private maskingTapeNoiseBuffer: AudioBuffer | null = null;
  private maskingTapeNoiseSource: AudioBufferSourceNode | null = null;
  private maskingTapeFilter: BiquadFilterNode | null = null;
  private maskingTapeFrictionLfo: OscillatorNode | null = null;
  private maskingTapeGain: GainNode | null = null;
  private maskingTapeAdhesionFilter: BiquadFilterNode | null = null;
  private maskingTapeAdhesionGain: GainNode | null = null;
  private lastMaskingTapeAt = -1;
  private lastMaskingTapeSampleMs = -1000;

  // Caixa Bluetooth Portátil da Obra (música procedural Web Audio multi-faixas controlada pelo Celular)
  private radioGain: GainNode | null = null;
  private isJobsiteRadioActive = false;
  private radioTimerId: number | null = null;
  private radioStepIndex = 0;
  private bluetoothTrackIndex = 0;
  private bluetoothVolume01 = 0.78;

  // Áudio ambiente urbano suave ao abrir a janela (brisa + rua distante + pássaros sutis)
  private cityAmbientGain: GainNode | null = null;
  private cityAmbientActive = false;
  private cityAmbientOpen01 = 0;
  private cityAmbientNight = false;
  private cityAmbientSuppressed = false;
  private cityBirdTimerId: number | null = null;
  private lastCityAmbientTarget = -1;

  private currentToolState: ActiveToolSfx = 'none';

  // Camada de Samples ASMR reais (/assets/sfx/) — cache Zero-GC com fallback procedural silencioso
  private readonly asmrSampleCache = new Map<AsmrSampleKey, AudioBuffer | null>();
  private readonly asmrLoopVoices = new Map<AsmrLoopSampleKey, AsmrLoopVoice>();
  private asmrPreloadStarted = false;
  private currentAsmrAuxLoop: 'none' | 'roller' | 'pour_resin' = 'none';
  private lastPaulaoStateLower = '';
  private resinPourSampleTimeoutId: number | null = null;
  private mixerSampleTimeoutId: number | null = null;
  private vacuumProceduralAudible = false;
  private blowerProceduralAudible = false;
  private vacuumStartedByToolState = false;

  constructor() {
    for (let i = 0; i < ASMR_LOOP_KEYS.length; i++) {
      this.asmrLoopVoices.set(ASMR_LOOP_KEYS[i], {
        source: null,
        gain: null,
        active: false,
        lastGain: 0,
        lastRate: 1.0,
        stopTimerId: null,
      });
    }
    this.bindUnlockGesture();
    // #region Sprint D3 - Passo 4A: Listener único de ciclo de vida em segundo plano
    this.bindVisibilityLifecycle();
    // #endregion
  }

  private bindUnlockGesture() {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;
    const unlock = () => {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx
          .resume()
          .then(() => {
            if (this.ctx && this.ctx.state === 'running') {
              this.preloadAsmrSamples();
            }
          })
          .catch(() => {});
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.preloadAsmrSamples();
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
        window.removeEventListener('click', unlock);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
  }

  // #region Sprint D3 - Passo 4A: Suspensão em segundo plano e retomada segura por gesto
  private armResumeGesture() {
    if (typeof window === 'undefined' || this.resumeGestureBound) return;
    this.resumeGestureBound = true;
    window.addEventListener('pointerdown', this.handleResumeGesture, { passive: true });
    window.addEventListener('touchstart', this.handleResumeGesture, { passive: true });
    window.addEventListener('keydown', this.handleResumeGesture, { passive: true });
  }

  private unbindResumeGesture() {
    if (typeof window === 'undefined' || !this.resumeGestureBound) return;
    this.resumeGestureBound = false;
    window.removeEventListener('pointerdown', this.handleResumeGesture);
    window.removeEventListener('touchstart', this.handleResumeGesture);
    window.removeEventListener('keydown', this.handleResumeGesture);
  }

  private suspendAudioForBackground() {
    this.pendingGestureResume = false;
    this.stopAll();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private bindVisibilityLifecycle() {
    if (typeof document === 'undefined' || this.visibilityBound) return;
    this.visibilityBound = true;

    const onVisibilityChange = () => {
      if (document.hidden) {
        this.suspendAudioForBackground();
      } else {
        this.pendingGestureResume = true;
        this.armResumeGesture();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        this.suspendAudioForBackground();
      });
    }
  }
  // #endregion

  private getPitchFactor(): number {
    return 1.0 + (Math.random() * 0.16 - 0.08); // ±8% micro-variação de pitch
  }

  private createEmptyRoomImpulse(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const duration = 0.85;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(2, length, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const decay = Math.exp(-t * 4.6);
      left[i] = (Math.random() * 2 - 1) * decay;
      right[i] = (Math.random() * 2 - 1) * decay;
    }
    return buffer;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 1.0;
      this.masterGain.connect(this.ctx.destination);

      const convolver = this.ctx.createConvolver();
      convolver.buffer = this.createEmptyRoomImpulse(this.ctx);

      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 0.82;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.18;

      this.effectsBus = this.ctx.createGain();
      this.effectsBus.gain.value = 1.0;

      this.effectsBus.connect(dryGain);
      dryGain.connect(this.masterGain);

      this.effectsBus.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(this.masterGain);

      this.initSynthesizers();
    }
    if (this.ctx && !this.asmrPreloadStarted) {
      this.preloadAsmrSamples();
    }
    return this.ctx;
  }

  private initSynthesizers() {
    if (!this.ctx || !this.masterGain) return;
    const sampleRate = this.ctx.sampleRate;

    // Buffer compartilhado de ruído texturizado (5 segundos em loop, crossfaded)
    const noiseLength = sampleRate * 5;
    const noiseBuffer = this.ctx.createBuffer(1, noiseLength, sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < noiseLength; i++) {
      const white = Math.random() * 2 - 1;
      prev = 0.78 * prev + 0.22 * white;
      noiseData[i] = prev * 0.35;
    }
    // Loop sem estalos
    const fadeLen = 2048;
    for (let i = 0; i < fadeLen; i++) {
      const w = i / fadeLen;
      noiseData[i] = noiseData[i] * w + noiseData[noiseLength - fadeLen + i] * (1 - w);
    }

    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = noiseBuffer;
    this.noiseSource.loop = true;

    // #region Sprint C2 - Buffers Pré-alocados de Ruído Rosa/Marrom ASMR (Zero-GC)
    const asmrLength = sampleRate * 5;
    const asmrFadeLen = Math.min(4096, Math.floor(asmrLength * 0.1));

    // Buffer 1: Ruído Rosa/Marrom híbrido (Paul Kellet 3-pole pink + brown suave)
    const pinkBrownBuffer = this.ctx.createBuffer(1, asmrLength, sampleRate);
    const pbData = pinkBrownBuffer.getChannelData(0);
    let pb0 = 0;
    let pb1 = 0;
    let pb2 = 0;
    let pbBrown = 0;
    for (let i = 0; i < asmrLength; i++) {
      const w = Math.random() * 2 - 1;
      pb0 = 0.99765 * pb0 + w * 0.099046;
      pb1 = 0.963 * pb1 + w * 0.2965164;
      pb2 = 0.57 * pb2 + w * 1.0526913;
      const pink = (pb0 + pb1 + pb2 + w * 0.1848) * 0.14;
      pbBrown = 0.945 * pbBrown + 0.055 * w;
      pbData[i] = Math.max(-0.95, Math.min(0.95, pink * 0.62 + pbBrown * 0.95));
    }
    for (let i = 0; i < asmrFadeLen; i++) {
      const w = Math.random() * 2 - 1;
      pb0 = 0.99765 * pb0 + w * 0.099046;
      pb1 = 0.963 * pb1 + w * 0.2965164;
      pb2 = 0.57 * pb2 + w * 1.0526913;
      const pink = (pb0 + pb1 + pb2 + w * 0.1848) * 0.14;
      pbBrown = 0.945 * pbBrown + 0.055 * w;
      const tailVal = Math.max(-0.95, Math.min(0.95, pink * 0.62 + pbBrown * 0.95));
      const t = i / asmrFadeLen;
      pbData[i] = pbData[i] * Math.sin(t * Math.PI * 0.5) + tailVal * Math.cos(t * Math.PI * 0.5);
    }
    this.pinkBrownNoiseSource = this.ctx.createBufferSource();
    this.pinkBrownNoiseSource.buffer = pinkBrownBuffer;
    this.pinkBrownNoiseSource.loop = true;

    // Buffer 2: Ruído Marrom profundo e encorpado (fluxo viscoso + ar quente grave)
    const brownBuffer = this.ctx.createBuffer(1, asmrLength, sampleRate);
    const brownData = brownBuffer.getChannelData(0);
    let brownState = 0;
    for (let i = 0; i < asmrLength; i++) {
      const w = Math.random() * 2 - 1;
      brownState = 0.968 * brownState + 0.032 * w;
      brownData[i] = Math.max(-0.95, Math.min(0.95, brownState * 2.15));
    }
    for (let i = 0; i < asmrFadeLen; i++) {
      const w = Math.random() * 2 - 1;
      brownState = 0.968 * brownState + 0.032 * w;
      const tailVal = Math.max(-0.95, Math.min(0.95, brownState * 2.15));
      const t = i / asmrFadeLen;
      brownData[i] =
        brownData[i] * Math.sin(t * Math.PI * 0.5) + tailVal * Math.cos(t * Math.PI * 0.5);
    }
    this.brownNoiseSource = this.ctx.createBufferSource();
    this.brownNoiseSource.buffer = brownBuffer;
    this.brownNoiseSource.loop = true;
    // #endregion

    // =========================================================================
    // 1. MOTOR DO ASPIRADOR (Vacuum Cleaner Motor)
    // Ronco elétrico industrial ~118Hz + sucção de ar através de filtro passa-faixa
    // =========================================================================
    this.aspiradorGain = this.ctx.createGain();
    this.aspiradorGain.gain.value = 0.0001;

    const aspFilter = this.ctx.createBiquadFilter();
    aspFilter.type = 'lowpass';
    aspFilter.frequency.value = 420;

    this.aspiradorOsc = this.ctx.createOscillator();
    this.aspiradorOsc.type = 'sawtooth';
    this.aspiradorOsc.frequency.value = 118;

    this.aspiradorHarmonic = this.ctx.createOscillator();
    this.aspiradorHarmonic.type = 'triangle';
    this.aspiradorHarmonic.frequency.value = 236;

    const aspNoiseFilter = this.ctx.createBiquadFilter();
    aspNoiseFilter.type = 'bandpass';
    aspNoiseFilter.frequency.value = 760;
    aspNoiseFilter.Q.value = 1.6;

    const aspNoiseGain = this.ctx.createGain();
    aspNoiseGain.gain.value = 0.42;

    this.noiseSource.connect(aspNoiseFilter);
    aspNoiseFilter.connect(aspNoiseGain);
    aspNoiseGain.connect(this.aspiradorGain);

    this.aspiradorOsc.connect(aspFilter);
    this.aspiradorHarmonic.connect(aspFilter);
    aspFilter.connect(this.aspiradorGain);
    this.aspiradorGain.connect(this.masterGain);

    // #region Sprint C2 - Soprador Térmico Aveludado + Microbolhas (Zero-GC)
    // =========================================================================
    // 2. MOTOR DO SOPRADOR TÉRMICO + MICROBOLHAS (ASMR Heat Gun + Micro-pops)
    // Fluxo de ar quente grave/aveludado + 2 vozes pré-alocadas de estalinho de microbolha
    // =========================================================================
    this.sopradorGain = this.ctx.createGain();
    this.sopradorGain.gain.value = 0.0001;

    const sopFilter = this.ctx.createBiquadFilter();
    sopFilter.type = 'lowpass';
    sopFilter.frequency.value = 360;
    sopFilter.Q.value = 0.72;

    const sopMotorMix = this.ctx.createGain();
    sopMotorMix.gain.value = 0.24;

    this.sopradorOsc = this.ctx.createOscillator();
    this.sopradorOsc.type = 'sine';
    this.sopradorOsc.frequency.value = 136;

    this.sopradorTurbine = this.ctx.createOscillator();
    this.sopradorTurbine.type = 'triangle';
    this.sopradorTurbine.frequency.value = 272;

    const sopTurbineTrim = this.ctx.createGain();
    sopTurbineTrim.gain.value = 0.22;

    const sopWarmAirFilter = this.ctx.createBiquadFilter();
    sopWarmAirFilter.type = 'lowpass';
    sopWarmAirFilter.frequency.value = 460;
    sopWarmAirFilter.Q.value = 0.75;

    const sopWarmAirGain = this.ctx.createGain();
    sopWarmAirGain.gain.value = 0.92;

    this.sopradorAirFilter = this.ctx.createBiquadFilter();
    this.sopradorAirFilter.type = 'bandpass';
    this.sopradorAirFilter.frequency.value = 840;
    this.sopradorAirFilter.Q.value = 0.85;

    const sopAirGain = this.ctx.createGain();
    sopAirGain.gain.value = 0.36;

    this.sopradorAirLfo = this.ctx.createOscillator();
    this.sopradorAirLfo.type = 'sine';
    this.sopradorAirLfo.frequency.value = 0.42;

    const sopAirLfoGain = this.ctx.createGain();
    sopAirLfoGain.gain.value = 115;
    this.sopradorAirLfo.connect(sopAirLfoGain);
    sopAirLfoGain.connect(this.sopradorAirFilter.frequency);

    this.brownNoiseSource.connect(sopWarmAirFilter);
    sopWarmAirFilter.connect(sopWarmAirGain);
    sopWarmAirGain.connect(this.sopradorGain);

    this.pinkBrownNoiseSource.connect(this.sopradorAirFilter);
    this.sopradorAirFilter.connect(sopAirGain);
    sopAirGain.connect(this.sopradorGain);

    this.sopradorOsc.connect(sopFilter);
    this.sopradorTurbine.connect(sopTurbineTrim);
    sopTurbineTrim.connect(sopFilter);
    sopFilter.connect(sopMotorMix);
    sopMotorMix.connect(this.sopradorGain);

    // 2 vozes reutilizáveis para micro-estalos sutis de bolhas estourando sob o jato quente
    this.sopradorPopVoices = [];
    for (let v = 0; v < 2; v++) {
      const popOsc = this.ctx.createOscillator();
      popOsc.type = 'sine';
      popOsc.frequency.value = 980;
      const popFilter = this.ctx.createBiquadFilter();
      popFilter.type = 'bandpass';
      popFilter.frequency.value = 1350;
      popFilter.Q.value = 3.0;
      const popGain = this.ctx.createGain();
      popGain.gain.value = 0.0001;
      popOsc.connect(popFilter);
      popFilter.connect(popGain);
      popGain.connect(this.sopradorGain);
      this.sopradorPopVoices.push({ osc: popOsc, filter: popFilter, gain: popGain });
    }

    this.sopradorGain.connect(this.masterGain);
    // #endregion

    // #region Sprint C2 - Rodo Dentado / Espalhamento Sedoso ASMR
    // =========================================================================
    // 3. RASPAGEM / ESPALHAMENTO SEDOSO DE RESINA (Rodo Dentado / Nivelador)
    // Arrasto líquido sedoso com ruído rosa/marrom e ondulação orgânica responsiva à velocidade
    // =========================================================================
    this.resinScrapeGain = this.ctx.createGain();
    this.resinScrapeGain.gain.value = 0.0001;

    this.resinFilter = this.ctx.createBiquadFilter();
    this.resinFilter.type = 'bandpass';
    this.resinFilter.frequency.value = 640;
    this.resinFilter.Q.value = 1.25;

    const resinSilkMix = this.ctx.createGain();
    resinSilkMix.gain.value = 0.88;

    this.resinSilkyLowFilter = this.ctx.createBiquadFilter();
    this.resinSilkyLowFilter.type = 'lowpass';
    this.resinSilkyLowFilter.frequency.value = 350;
    this.resinSilkyLowFilter.Q.value = 0.85;

    const resinLowBodyMix = this.ctx.createGain();
    resinLowBodyMix.gain.value = 0.68;

    this.resinFluidLfo = this.ctx.createOscillator();
    this.resinFluidLfo.type = 'sine';
    this.resinFluidLfo.frequency.value = 3.2;

    const resinFluidLfoGain = this.ctx.createGain();
    resinFluidLfoGain.gain.value = 54;
    this.resinFluidLfo.connect(resinFluidLfoGain);
    resinFluidLfoGain.connect(this.resinFilter.frequency);

    this.resinFrictionOsc = this.ctx.createOscillator();
    this.resinFrictionOsc.type = 'sine';
    this.resinFrictionOsc.frequency.value = 138;

    const resinFrictionFilter = this.ctx.createBiquadFilter();
    resinFrictionFilter.type = 'lowpass';
    resinFrictionFilter.frequency.value = 210;

    const frictionGain = this.ctx.createGain();
    frictionGain.gain.value = 0.016;
    this.resinFrictionOsc.connect(resinFrictionFilter);
    resinFrictionFilter.connect(frictionGain);
    frictionGain.connect(this.resinScrapeGain);

    this.pinkBrownNoiseSource.connect(this.resinFilter);
    this.resinFilter.connect(resinSilkMix);
    resinSilkMix.connect(this.resinScrapeGain);

    this.brownNoiseSource.connect(this.resinSilkyLowFilter);
    this.resinSilkyLowFilter.connect(resinLowBodyMix);
    resinLowBodyMix.connect(this.resinScrapeGain);

    this.resinScrapeGain.connect(this.masterGain);
    // #endregion

    // #region Sprint C2 - Despejo Viscoso (Resina A/B e Balde) Pré-alocado
    // =========================================================================
    // 3B. DESPEJO VISCOSO DE RESINA (A/B e Balde) — Cadeia Persistente Zero-GC
    // =========================================================================
    this.resinPourGain = this.ctx.createGain();
    this.resinPourGain.gain.value = 0.0001;

    this.resinPourBandpass = this.ctx.createBiquadFilter();
    this.resinPourBandpass.type = 'bandpass';
    this.resinPourBandpass.frequency.value = 285;
    this.resinPourBandpass.Q.value = 2.35;

    const resinPourBandMix = this.ctx.createGain();
    resinPourBandMix.gain.value = 0.95;

    const resinPourBodyLp = this.ctx.createBiquadFilter();
    resinPourBodyLp.type = 'lowpass';
    resinPourBodyLp.frequency.value = 175;
    resinPourBodyLp.Q.value = 1.05;

    const resinPourBodyMix = this.ctx.createGain();
    resinPourBodyMix.gain.value = 0.68;

    const resinPourSheenBp = this.ctx.createBiquadFilter();
    resinPourSheenBp.type = 'bandpass';
    resinPourSheenBp.frequency.value = 540;
    resinPourSheenBp.Q.value = 1.45;

    const resinPourSheenMix = this.ctx.createGain();
    resinPourSheenMix.gain.value = 0.24;

    this.resinPourViscosityLfo = this.ctx.createOscillator();
    this.resinPourViscosityLfo.type = 'sine';
    this.resinPourViscosityLfo.frequency.value = 2.3;

    const resinPourLfoFreqGain = this.ctx.createGain();
    resinPourLfoFreqGain.gain.value = 58;
    this.resinPourViscosityLfo.connect(resinPourLfoFreqGain);
    resinPourLfoFreqGain.connect(this.resinPourBandpass.frequency);

    const resinPourLfoAmpGain = this.ctx.createGain();
    resinPourLfoAmpGain.gain.value = 0.055;
    this.resinPourViscosityLfo.connect(resinPourLfoAmpGain);
    resinPourLfoAmpGain.connect(resinPourBandMix.gain);

    this.brownNoiseSource.connect(this.resinPourBandpass);
    this.resinPourBandpass.connect(resinPourBandMix);
    resinPourBandMix.connect(this.resinPourGain);

    this.brownNoiseSource.connect(resinPourBodyLp);
    resinPourBodyLp.connect(resinPourBodyMix);
    resinPourBodyMix.connect(this.resinPourGain);

    this.pinkBrownNoiseSource.connect(resinPourSheenBp);
    resinPourSheenBp.connect(resinPourSheenMix);
    resinPourSheenMix.connect(this.resinPourGain);

    this.resinPourGain.connect(this.effectsBus ?? this.masterGain);
    // #endregion

    // #region Sprint C2 - Lixadeira Orbital ASMR (Sem Estridência)
    // =========================================================================
    // 4. LIXADEIRA ORBITAL ELÉTRICA (ASMR Electric Orbital Sander)
    // Ruído rosa/marrom filtrado com modulação sutil de grão abrasivo + motor suave
    // =========================================================================
    this.sanderGain = this.ctx.createGain();
    this.sanderGain.gain.value = 0.0001;

    const sanderMotorFilter = this.ctx.createBiquadFilter();
    sanderMotorFilter.type = 'lowpass';
    sanderMotorFilter.frequency.value = 460;
    sanderMotorFilter.Q.value = 0.85;

    const sanderMotorMix = this.ctx.createGain();
    sanderMotorMix.gain.value = 0.28;

    this.sanderMotorOsc = this.ctx.createOscillator();
    this.sanderMotorOsc.type = 'triangle';
    this.sanderMotorOsc.frequency.value = 152;

    this.sanderMotorHarmonic = this.ctx.createOscillator();
    this.sanderMotorHarmonic.type = 'sine';
    this.sanderMotorHarmonic.frequency.value = 304;

    // LFO ~32Hz para pulsação roto-orbital tátil sem aspereza
    this.sanderOrbitLfo = this.ctx.createOscillator();
    this.sanderOrbitLfo.type = 'sine';
    this.sanderOrbitLfo.frequency.value = 32;

    const sanderLfoPitchGain = this.ctx.createGain();
    sanderLfoPitchGain.gain.value = 4.2;
    this.sanderOrbitLfo.connect(sanderLfoPitchGain);
    sanderLfoPitchGain.connect(this.sanderMotorOsc.frequency);

    // LFO lento de grão abrasivo (~7.5 Hz) modulando suavemente a textura na cerâmica
    this.sanderGrainLfo = this.ctx.createOscillator();
    this.sanderGrainLfo.type = 'sine';
    this.sanderGrainLfo.frequency.value = 7.5;

    this.sanderGritFilter = this.ctx.createBiquadFilter();
    this.sanderGritFilter.type = 'bandpass';
    this.sanderGritFilter.frequency.value = 840;
    this.sanderGritFilter.Q.value = 1.05;

    const sanderLfoFilterGain = this.ctx.createGain();
    sanderLfoFilterGain.gain.value = 65;
    this.sanderOrbitLfo.connect(sanderLfoFilterGain);
    sanderLfoFilterGain.connect(this.sanderGritFilter.frequency);

    const sanderGrainModGain = this.ctx.createGain();
    sanderGrainModGain.gain.value = 95;
    this.sanderGrainLfo.connect(sanderGrainModGain);
    sanderGrainModGain.connect(this.sanderGritFilter.frequency);

    const sanderGritGain = this.ctx.createGain();
    sanderGritGain.gain.value = 1.18;

    this.sanderPadBodyFilter = this.ctx.createBiquadFilter();
    this.sanderPadBodyFilter.type = 'lowpass';
    this.sanderPadBodyFilter.frequency.value = 360;
    this.sanderPadBodyFilter.Q.value = 0.75;

    const sanderPadBodyGain = this.ctx.createGain();
    sanderPadBodyGain.gain.value = 0.72;

    const sanderVelvetTopFilter = this.ctx.createBiquadFilter();
    sanderVelvetTopFilter.type = 'bandpass';
    sanderVelvetTopFilter.frequency.value = 1580;
    sanderVelvetTopFilter.Q.value = 0.9;

    const sanderVelvetTopGain = this.ctx.createGain();
    sanderVelvetTopGain.gain.value = 0.22;

    this.pinkBrownNoiseSource.connect(this.sanderGritFilter);
    this.sanderGritFilter.connect(sanderGritGain);
    sanderGritGain.connect(this.sanderGain);

    this.pinkBrownNoiseSource.connect(this.sanderPadBodyFilter);
    this.sanderPadBodyFilter.connect(sanderPadBodyGain);
    sanderPadBodyGain.connect(this.sanderGain);

    this.pinkBrownNoiseSource.connect(sanderVelvetTopFilter);
    sanderVelvetTopFilter.connect(sanderVelvetTopGain);
    sanderVelvetTopGain.connect(this.sanderGain);

    this.sanderMotorOsc.connect(sanderMotorFilter);
    this.sanderMotorHarmonic.connect(sanderMotorFilter);
    sanderMotorFilter.connect(sanderMotorMix);
    sanderMotorMix.connect(this.sanderGain);
    this.sanderGain.connect(this.masterGain);
    // #endregion

    // =========================================================================
    // 5. LAVADORA DE ALTA PRESSÃO "VAPO" (High-Pressure Water Jet + Pump Hum)
    // =========================================================================
    this.pressureWasherGain = this.ctx.createGain();
    this.pressureWasherGain.gain.value = 0.0001;

    this.pressureWasherPumpOsc = this.ctx.createOscillator();
    this.pressureWasherPumpOsc.type = 'sawtooth';
    this.pressureWasherPumpOsc.frequency.value = 148;

    const pumpFilter = this.ctx.createBiquadFilter();
    pumpFilter.type = 'lowpass';
    pumpFilter.frequency.value = 390;

    const pumpMixGain = this.ctx.createGain();
    pumpMixGain.gain.value = 0.28;

    this.pressureWasherJetFilter = this.ctx.createBiquadFilter();
    this.pressureWasherJetFilter.type = 'bandpass';
    this.pressureWasherJetFilter.frequency.value = 2350;
    this.pressureWasherJetFilter.Q.value = 0.85;

    const jetBodyGain = this.ctx.createGain();
    jetBodyGain.gain.value = 1.65;

    const jetMistFilter = this.ctx.createBiquadFilter();
    jetMistFilter.type = 'highpass';
    jetMistFilter.frequency.value = 4200;

    const jetMistGain = this.ctx.createGain();
    jetMistGain.gain.value = 0.78;

    this.noiseSource.connect(this.pressureWasherJetFilter);
    this.pressureWasherJetFilter.connect(jetBodyGain);
    jetBodyGain.connect(this.pressureWasherGain);

    this.noiseSource.connect(jetMistFilter);
    jetMistFilter.connect(jetMistGain);
    jetMistGain.connect(this.pressureWasherGain);

    this.pressureWasherPumpOsc.connect(pumpFilter);
    pumpFilter.connect(pumpMixGain);
    pumpMixGain.connect(this.pressureWasherGain);
    this.pressureWasherGain.connect(this.masterGain);

    // =========================================================================
    // 6. CAIXA BLUETOOTH DA OBRA (EQ full-range encorpado com graves quentes)
    // =========================================================================
    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.value = 0.0001;
    const btBassShelf = this.ctx.createBiquadFilter();
    btBassShelf.type = 'lowshelf';
    btBassShelf.frequency.value = 145;
    btBassShelf.gain.value = 4.8;
    const btPresence = this.ctx.createBiquadFilter();
    btPresence.type = 'peaking';
    btPresence.frequency.value = 2400;
    btPresence.Q.value = 0.9;
    btPresence.gain.value = 2.4;
    this.radioGain.connect(btBassShelf);
    btBassShelf.connect(btPresence);
    btPresence.connect(this.masterGain);

    // =========================================================================
    // 7. FITA CREPE (Masking Tape) — Cadeia Pré-alocada Zero-GC
    // Ruído branco/rosa seco + bandpass 2600–3800Hz (Q~=2.2) + modulação de fricção de papel
    // =========================================================================
    const tapeNoiseLen = Math.floor(sampleRate * 2.5);
    const tapeNoiseBuf = this.ctx.createBuffer(1, tapeNoiseLen, sampleRate);
    const tapeNoiseData = tapeNoiseBuf.getChannelData(0);
    let tp0 = 0;
    let tp1 = 0;
    let tp2 = 0;
    for (let i = 0; i < tapeNoiseLen; i++) {
      const w = Math.random() * 2 - 1;
      tp0 = 0.99765 * tp0 + w * 0.099046;
      tp1 = 0.963 * tp1 + w * 0.2965164;
      tp2 = 0.57 * tp2 + w * 1.0526913;
      const pink = (tp0 + tp1 + tp2 + w * 0.1848) * 0.14;
      tapeNoiseData[i] = Math.max(-0.95, Math.min(0.95, w * 0.68 + pink * 0.45));
    }
    const tapeFadeLen = Math.min(1024, Math.floor(tapeNoiseLen * 0.05));
    for (let i = 0; i < tapeFadeLen; i++) {
      const t = i / tapeFadeLen;
      const idxEnd = tapeNoiseLen - tapeFadeLen + i;
      tapeNoiseData[idxEnd] = tapeNoiseData[idxEnd] * (1 - t) + tapeNoiseData[i] * t;
    }

    this.maskingTapeNoiseBuffer = tapeNoiseBuf;
    this.maskingTapeNoiseSource = this.ctx.createBufferSource();
    this.maskingTapeNoiseSource.buffer = tapeNoiseBuf;
    this.maskingTapeNoiseSource.loop = true;

    this.maskingTapeFilter = this.ctx.createBiquadFilter();
    this.maskingTapeFilter.type = 'bandpass';
    this.maskingTapeFilter.frequency.value = 2650;
    this.maskingTapeFilter.Q.value = 1.4;

    const maskingTapeTextureGain = this.ctx.createGain();
    maskingTapeTextureGain.gain.value = 0.88;

    this.maskingTapeFrictionLfo = this.ctx.createOscillator();
    this.maskingTapeFrictionLfo.type = 'triangle';
    this.maskingTapeFrictionLfo.frequency.value = 34;

    const maskingTapeFreqMod = this.ctx.createGain();
    maskingTapeFreqMod.gain.value = 180;
    this.maskingTapeFrictionLfo.connect(maskingTapeFreqMod);
    maskingTapeFreqMod.connect(this.maskingTapeFilter.frequency);

    const maskingTapeAmpMod = this.ctx.createGain();
    maskingTapeAmpMod.gain.value = 0.14;
    this.maskingTapeFrictionLfo.connect(maskingTapeAmpMod);
    maskingTapeAmpMod.connect(maskingTapeTextureGain.gain);

    this.maskingTapeGain = this.ctx.createGain();
    this.maskingTapeGain.gain.value = 0.0001;

    this.maskingTapeNoiseSource.connect(this.maskingTapeFilter);
    this.maskingTapeFilter.connect(maskingTapeTextureGain);
    maskingTapeTextureGain.connect(this.maskingTapeGain);
    this.maskingTapeGain.connect(this.masterGain);

    // Camada 2 (alise/aderência no rodapé): highpass suave pré-alocado (~1400Hz)
    this.maskingTapeAdhesionFilter = this.ctx.createBiquadFilter();
    this.maskingTapeAdhesionFilter.type = 'highpass';
    this.maskingTapeAdhesionFilter.frequency.value = 1400;
    this.maskingTapeAdhesionFilter.Q.value = 0.72;

    this.maskingTapeAdhesionGain = this.ctx.createGain();
    this.maskingTapeAdhesionGain.gain.value = 0.0001;

    this.maskingTapeNoiseSource.connect(this.maskingTapeAdhesionFilter);
    this.maskingTapeAdhesionFilter.connect(this.maskingTapeAdhesionGain);
    this.maskingTapeAdhesionGain.connect(this.masterGain);

    // Inicia geradores de áudio contínuos (níveis controlados via GainNode)
    const now = this.ctx.currentTime;
    this.aspiradorOsc.start(now);
    this.aspiradorHarmonic.start(now);
    this.sopradorOsc.start(now);
    this.sopradorTurbine.start(now);
    this.resinFrictionOsc.start(now);
    this.sanderMotorOsc.start(now);
    this.sanderMotorHarmonic.start(now);
    this.sanderOrbitLfo.start(now);
    this.pressureWasherPumpOsc.start(now);
    this.noiseSource.start(now);
    this.maskingTapeNoiseSource.start(now);
    this.maskingTapeFrictionLfo.start(now);

    // #region Sprint C2 - Start Geradores ASMR Pré-alocados
    this.sopradorAirLfo?.start(now);
    for (const popVoice of this.sopradorPopVoices) {
      popVoice.osc.start(now);
    }
    this.resinFluidLfo?.start(now);
    this.resinPourViscosityLfo?.start(now);
    this.sanderGrainLfo?.start(now);
    this.pinkBrownNoiseSource?.start(now);
    this.brownNoiseSource?.start(now);
    // #endregion
  }

  // #region Sprint C2 - Helpers Anti-Pop & Microbolhas do Soprador
  private safeCancelAndHold(param: AudioParam, now: number) {
    const withHold = param as AudioParam & { cancelAndHoldAtTime?: (t: number) => void };
    if (typeof withHold.cancelAndHoldAtTime === 'function') {
      withHold.cancelAndHoldAtTime(now);
    } else {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
    }
  }

  private triggerSopradorMicroBubblePop() {
    if (
      this.currentToolState !== 'soprador' ||
      this.isMuted ||
      this.isEffectivelyMuted() ||
      !this.ctx ||
      this.ctx.state !== 'running' ||
      this.sopradorPopVoices.length === 0
    ) {
      return;
    }
    const voice = this.sopradorPopVoices[this.sopradorPopVoiceIndex % this.sopradorPopVoices.length];
    this.sopradorPopVoiceIndex = (this.sopradorPopVoiceIndex + 1) % this.sopradorPopVoices.length;

    const now = this.ctx.currentTime + 0.004;
    const baseFreq = 860 + Math.random() * 680;
    const peakGain = 0.032 + Math.random() * 0.028;

    this.safeCancelAndHold(voice.gain.gain, now);
    voice.filter.frequency.setTargetAtTime(baseFreq * 1.32, now, 0.005);
    voice.osc.frequency.setValueAtTime(baseFreq, now);
    voice.osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, now + 0.018);

    voice.gain.gain.setTargetAtTime(peakGain, now, 0.003);
    voice.gain.gain.setTargetAtTime(0.0001, now + 0.015, 0.009);
  }

  private scheduleNextSopradorBubblePop() {
    if (typeof window === 'undefined') return;
    if (this.sopradorBubbleTimerId !== null) {
      window.clearTimeout(this.sopradorBubbleTimerId);
      this.sopradorBubbleTimerId = null;
    }
    if (this.currentToolState !== 'soprador' || this.isMuted || this.isEffectivelyMuted()) {
      return;
    }
    const delayMs = 300 + Math.random() * 580;
    this.sopradorBubbleTimerId = window.setTimeout(() => {
      this.sopradorBubbleTimerId = null;
      this.triggerSopradorMicroBubblePop();
      this.scheduleNextSopradorBubblePop();
    }, delayMs);
  }

  private stopSopradorBubbleTimer() {
    if (typeof window !== 'undefined' && this.sopradorBubbleTimerId !== null) {
      window.clearTimeout(this.sopradorBubbleTimerId);
      this.sopradorBubbleTimerId = null;
    }
  }
  // #endregion

  private isEffectivelyMuted(): boolean {
    if (this.isMuted) return true;
    if (typeof window === 'undefined') return false;
    try {
      return (
        window.localStorage.getItem(MENU_MUTED_STORAGE_KEY) === '1' ||
        window.localStorage.getItem(MENU_MUSIC_MUTED_STORAGE_KEY) === 'true'
      );
    } catch {
      return false;
    }
  }

  /**
   * Pré-carrega de forma assíncrona e silenciosa os 13 samples ASMR em `/assets/sfx/`
   * uma única vez após o primeiro desbloqueio do `AudioContext`.
   * Se algum arquivo retornar 404 ou falhar na decodificação, marca `null` no cache
   * para nunca refazer `fetch` e manter 100% o sintetizador procedural como fallback.
   */
  public preloadAsmrSamples(): void {
    if (this.asmrPreloadStarted) return;
    if (typeof fetch === 'undefined') return;
    if (!this.ctx) {
      this.ensureContext();
    }
    if (!this.ctx || this.asmrPreloadStarted) return;
    this.asmrPreloadStarted = true;
    const ctx = this.ctx;
    for (let i = 0; i < ASMR_SAMPLE_KEYS.length; i++) {
      const key = ASMR_SAMPLE_KEYS[i];
      if (this.asmrSampleCache.has(key)) continue;
      void this.loadAsmrSampleSilent(ctx, key, ASMR_SAMPLE_CATALOG[key]);
    }
  }

  private async loadAsmrSampleSilent(
    ctx: AudioContext,
    key: AsmrSampleKey,
    url: string
  ): Promise<void> {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        this.asmrSampleCache.set(key, null);
        return;
      }
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html') || contentType.includes('application/json')) {
        this.asmrSampleCache.set(key, null);
        return;
      }
      const arrayBuffer = await res.arrayBuffer();
      if (arrayBuffer.byteLength === 0) {
        this.asmrSampleCache.set(key, null);
        return;
      }
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      if (!audioBuffer || audioBuffer.length === 0 || audioBuffer.duration <= 0) {
        this.asmrSampleCache.set(key, null);
        return;
      }
      this.asmrSampleCache.set(key, audioBuffer);

      // Hot-swap suave do fallback procedural para o sample real caso a ferramenta já esteja ativa
      if (!this.isEffectivelyMuted()) {
        if (key === 'blower' && this.currentToolState === 'soprador') {
          if (this.syncSampleLoop('blower', true, 0.65, 1.0)) {
            this.blowerProceduralAudible = false;
            this.stopSopradorBubbleTimer();
            if (this.ctx && this.sopradorGain) {
              this.sopradorGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.045);
            }
          }
        } else if (key === 'vacuum' && this.currentToolState === 'aspirador') {
          if (this.syncSampleLoop('vacuum', true, 0.65, 1.0)) {
            this.vacuumProceduralAudible = false;
            if (this.ctx && this.aspiradorGain) {
              this.aspiradorGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.035);
            }
          }
        }
      }
    } catch {
      this.asmrSampleCache.set(key, null);
    }
  }

  private getAsmrSample(key: AsmrSampleKey): AudioBuffer | null {
    return this.asmrSampleCache.get(key) ?? null;
  }

  public hasAsmrSample(key: AsmrSampleKey): boolean {
    return this.getAsmrSample(key) !== null;
  }

  /**
   * Reproduz um sample ASMR one-shot do cache com micro-variação orgânica de pitch (`1 ± pitchJitter`).
   * Retorna `true` se o sample real foi tocado, ou `false` para acionar o fallback procedural.
   */
  public playSampleOneShot(
    key: AsmrOneShotSampleKey,
    volume = 0.7,
    pitchJitter = 0.06
  ): boolean {
    if (this.isEffectivelyMuted()) return false;
    const buffer = this.getAsmrSample(key);
    if (!buffer) return false;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const jitter = Math.max(0, pitchJitter);
      const rate = 1.0 + (Math.random() * 2 - 1) * jitter;
      source.playbackRate.setValueAtTime(Math.max(0.25, rate), now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.0001, volume), now);

      source.connect(gain);
      gain.connect(this.effectsBus ?? this.masterGain);
      source.onended = () => {
        try {
          source.disconnect();
        } catch {
          // ignore
        }
        try {
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      source.start(now);
      return true;
    } catch {
      return false;
    }
  }

  private stopSampleLoopVoice(key: AsmrLoopSampleKey): void {
    const voice = this.asmrLoopVoices.get(key);
    if (!voice) return;
    if (!voice.source || !voice.gain || !this.ctx) {
      voice.active = false;
      voice.lastGain = 0;
      return;
    }
    if (!voice.active && voice.lastGain <= 0) return;

    const now = this.ctx.currentTime;
    const gainParam = voice.gain.gain;
    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(gainParam.value, now);
    gainParam.linearRampToValueAtTime(0, now + 0.08);
    voice.active = false;
    voice.lastGain = 0;

    if (voice.stopTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(voice.stopTimerId);
      voice.stopTimerId = null;
    }

    const sourceToStop = voice.source;
    const gainToDisconnect = voice.gain;
    if (typeof window !== 'undefined') {
      voice.stopTimerId = window.setTimeout(() => {
        voice.stopTimerId = null;
        if (voice.source === sourceToStop && !voice.active) {
          try {
            sourceToStop.stop();
          } catch {
            // ignore
          }
          try {
            sourceToStop.disconnect();
          } catch {
            // ignore
          }
          try {
            gainToDisconnect.disconnect();
          } catch {
            // ignore
          }
          voice.source = null;
          voice.gain = null;
          voice.lastRate = 1.0;
        }
      }, 95);
    } else {
      try {
        sourceToStop.stop(now + 0.085);
      } catch {
        // ignore
      }
      voice.source = null;
      voice.gain = null;
      voice.lastRate = 1.0;
    }
  }

  /**
   * Sincroniza um loop ASMR real em tempo real (Zero-GC por frame) com crossfade suave (~0.08s)
   * e ajuste contínuo de `playbackRate`. Para e desconecta o `AudioBufferSourceNode` quando `targetGain` zerar.
   * Retorna `true` SOMENTE se o sample real já estiver decodificado e pronto no cache; caso contrário `false` (mantendo fallback procedural).
   */
  public syncSampleLoop(
    key: AsmrLoopSampleKey,
    active: boolean,
    targetGain: number,
    playbackRate = 1.0
  ): boolean {
    const voice = this.asmrLoopVoices.get(key);
    if (!voice) return false;

    const mutedNow = this.isEffectivelyMuted();
    const rawGain = active && !mutedNow && Number.isFinite(targetGain) ? Math.max(0, targetGain) : 0;
    const shouldRun = rawGain > 0.0005;

    if (!shouldRun) {
      if (key === 'mixer' && this.mixerSampleTimeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(this.mixerSampleTimeoutId);
        this.mixerSampleTimeoutId = null;
      }
      this.stopSampleLoopVoice(key);
      return this.getAsmrSample(key) !== null;
    }

    if (key === 'mixer') {
      if (this.resinPourSampleTimeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(this.resinPourSampleTimeoutId);
        this.resinPourSampleTimeoutId = null;
      }
      this.stopSampleLoopVoice('pour_resin');
      if (this.currentAsmrAuxLoop === 'pour_resin') {
        this.currentAsmrAuxLoop = 'none';
      }
    } else if (key === 'pour_resin' && this.asmrLoopVoices.get('mixer')?.active) {
      return false;
    }

    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (!this.asmrPreloadStarted) {
      this.preloadAsmrSamples();
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const buffer = this.getAsmrSample(key);
    if (!buffer || buffer.length === 0 || buffer.duration <= 0 || ctx.state !== 'running') {
      return false;
    }

    if (key === 'mixer' && this.mixerSampleTimeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.mixerSampleTimeoutId);
      this.mixerSampleTimeoutId = null;
    }

    const clampedGain =
      key === 'mixer'
        ? Math.min(1.0, Math.max(0.5, rawGain))
        : Math.min(1.0, rawGain);
    const now = ctx.currentTime;
    const clampedRate = Math.max(
      0.25,
      Math.min(4.0, Number.isFinite(playbackRate) ? playbackRate : 1.0)
    );

    if (this.masterGain && !mutedNow && this.masterGain.gain.value < 0.99) {
      this.masterGain.gain.cancelScheduledValues(now);
      if (this.masterGain.gain.value <= 0.01) {
        this.masterGain.gain.setValueAtTime(1.0, now);
      } else {
        this.masterGain.gain.setTargetAtTime(1.0, now, 0.02);
      }
    }

    if (voice.stopTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(voice.stopTimerId);
      voice.stopTimerId = null;
    }

    let createdFresh = false;
    if (!voice.source || !voice.gain) {
      try {
        const gainNode = ctx.createGain();
        gainNode.gain.value = clampedGain;
        gainNode.gain.setValueAtTime(clampedGain, now);
        gainNode.connect(this.masterGain ?? ctx.destination);

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.playbackRate.setValueAtTime(clampedRate, now);
        source.connect(gainNode);
        source.start(now);

        voice.source = source;
        voice.gain = gainNode;
        voice.active = true;
        voice.lastGain = clampedGain;
        voice.lastRate = clampedRate;
        createdFresh = true;
      } catch {
        voice.source = null;
        voice.gain = null;
        voice.active = false;
        return false;
      }
    }

    if (!createdFresh) {
      const gainParam = voice.gain.gain;
      const currentVal = Number.isFinite(gainParam.value) ? gainParam.value : 0;
      const stuckSilent =
        voice.active && ctx.state === 'running' && currentVal < clampedGain * 0.5;
      if (!voice.active || stuckSilent || Math.abs(clampedGain - voice.lastGain) > 0.003) {
        gainParam.cancelScheduledValues(now);
        if (!voice.active || currentVal <= 0.001 || stuckSilent) {
          gainParam.setValueAtTime(clampedGain, now);
        } else {
          gainParam.setValueAtTime(currentVal, now);
          gainParam.linearRampToValueAtTime(clampedGain, now + 0.06);
        }
        voice.lastGain = clampedGain;
      }

      if (Math.abs(clampedRate - voice.lastRate) > 0.005) {
        const rateParam = voice.source.playbackRate;
        rateParam.cancelScheduledValues(now);
        rateParam.setValueAtTime(rateParam.value, now);
        rateParam.linearRampToValueAtTime(clampedRate, now + 0.08);
        voice.lastRate = clampedRate;
      }
    }

    voice.active = true;
    return true;
  }

  private stopAllAsmrSampleLoops(): void {
    if (typeof window !== 'undefined') {
      if (this.resinPourSampleTimeoutId !== null) {
        window.clearTimeout(this.resinPourSampleTimeoutId);
        this.resinPourSampleTimeoutId = null;
      }
      if (this.mixerSampleTimeoutId !== null) {
        window.clearTimeout(this.mixerSampleTimeoutId);
        this.mixerSampleTimeoutId = null;
      }
    }
    this.currentAsmrAuxLoop = 'none';
    for (let i = 0; i < ASMR_LOOP_KEYS.length; i++) {
      this.stopSampleLoopVoice(ASMR_LOOP_KEYS[i]);
    }
  }

  /**
   * Avalia a condição para disparo do som do aspirador (1ª e 3ª pessoa em qualquer etapa ativa).
   */
  public shouldPlayVacuum(
    currentStep: string,
    _modo1aP: boolean,
    mouseBotaoPressionado: boolean
  ): boolean {
    return Boolean(mouseBotaoPressionado) && currentStep !== 'COMPLETED';
  }

  /**
   * Inicia o áudio do aspirador (`audio.play()`).
   * Chamado exclusivamente quando `currentStep === 'CLEANING' && modo1aP === true && mouseBotaoPressionado === true`.
   */
  public playVacuumAudio() {
    const canPlay = !this.isEffectivelyMuted();
    const wasAspirador = this.currentToolState === 'aspirador';
    const vacuumVoice = this.asmrLoopVoices.get('vacuum');
    const sampleReady = this.getAsmrSample('vacuum') !== null;
    const vacuumSampleAudible =
      Boolean(vacuumVoice?.active) &&
      Boolean(vacuumVoice?.gain) &&
      (vacuumVoice?.gain?.gain.value ?? 0) >= 0.05;

    this.vacuumStartedByToolState = false;

    if (
      wasAspirador &&
      this.ctx &&
      this.ctx.state === 'running' &&
      ((canPlay && sampleReady && vacuumSampleAudible) ||
        (canPlay && !sampleReady && this.vacuumProceduralAudible) ||
        (!canPlay && !vacuumVoice?.active && !this.vacuumProceduralAudible))
    ) {
      return;
    }

    this.currentToolState = 'aspirador';
    // #region Sprint C2 - Encerra microbolhas ao trocar para aspirador
    this.stopSopradorBubbleTimer();
    // #endregion
    this.blowerProceduralAudible = false;

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    this.syncSampleLoop('blower', false, 0, 1.0);
    const handledBySample = this.syncSampleLoop('vacuum', canPlay, 0.65, 1.0);

    if (ctx) {
      const now = ctx.currentTime;
      if (this.masterGain && canPlay && this.masterGain.gain.value < 0.99) {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(1.0, now, 0.02);
      }
      const useProcedural = canPlay && !handledBySample;
      const aspiradorTarget = useProcedural ? 0.26 : 0.0001;
      this.vacuumProceduralAudible = useProcedural;
      if (this.aspiradorGain) {
        this.safeCancelAndHold(this.aspiradorGain.gain, now);
        this.aspiradorGain.gain.setTargetAtTime(aspiradorTarget, now, 0.035);
      }
      if (this.sopradorGain) {
        this.safeCancelAndHold(this.sopradorGain.gain, now);
        this.sopradorGain.gain.setTargetAtTime(0.0001, now, 0.05);
      }
    }

    if (!wasAspirador) {
      this.publishDiagnostics();
    }
  }

  /**
   * Pausa/silencia imediatamente o áudio do aspirador (`audio.pause()`).
   * Chamado ao soltar o botão do mouse (`mouseup`), sair do modo 1ªP ou avançar de etapa.
   */
  public pauseVacuumAudio() {
    const wasAspirador = this.currentToolState === 'aspirador';
    const vacuumVoice = this.asmrLoopVoices.get('vacuum');
    this.vacuumStartedByToolState = false;
    if (!wasAspirador && !this.vacuumProceduralAudible && !vacuumVoice?.active) {
      return;
    }
    if (wasAspirador) {
      this.currentToolState = 'none';
    }
    this.vacuumProceduralAudible = false;
    this.syncSampleLoop('vacuum', false, 0, 1.0);
    if (this.ctx && this.aspiradorGain) {
      const now = this.ctx.currentTime;
      this.safeCancelAndHold(this.aspiradorGain.gain, now);
      this.aspiradorGain.gain.setTargetAtTime(0.0001, now, 0.015);
    }
    if (wasAspirador) {
      this.publishDiagnostics();
    }
  }

  /**
   * Sincroniza o estado do som do aspirador com a regra estrita:
   * Só dá `play()` quando `currentStep === 'CLEANING' && modo1aP === true && mouseBotaoPressionado === true`.
   * Caso contrário, dá `pause()` imediatamente.
   */
  public syncVacuumAudio(
    currentStep: string,
    modo1aP: boolean,
    mouseBotaoPressionado: boolean
  ) {
    if (this.shouldPlayVacuum(currentStep, modo1aP, mouseBotaoPressionado)) {
      this.playVacuumAudio();
    } else {
      this.pauseVacuumAudio();
    }
  }

  /**
   * Atualiza o gatilho de som contínuo de motor para ferramentas (soprador térmico e aspirador).
   */
  // #region Sprint C2 - Soprador Térmico + Microbolhas, Rodo Sedoso e Lixadeira ASMR
  public updatePaulaoToolState(stateName: string) {
    const s = stateName.toLowerCase();
    const mutedNow = this.isEffectivelyMuted();
    let targetTool: ActiveToolSfx = 'none';

    const isBlowerState =
      s === 'carrying_heat_gun' ||
      s.includes('soprador') ||
      s.includes('heat_gun') ||
      s.includes('heatgun') ||
      s.includes('blower') ||
      s.includes('torching') ||
      s.includes('torch') ||
      s.includes('macarico') ||
      s.includes('maçarico');

    const isVacuumState =
      s.includes('vacuum') ||
      s.includes('aspirador') ||
      s.includes('aspirando') ||
      s.includes('vacuuming');

    if (isBlowerState) {
      targetTool = 'soprador';
    } else if (isVacuumState) {
      targetTool = 'aspirador';
    }

    // Samples ASMR auxiliares por estado do Paulão (rolo / despejo / desengraxante)
    const isRollerState =
      s.includes('roller') || s.includes('rolo') || s.includes('fura_bolha');
    const isPourState = s.includes('pour') || s.includes('despej');
    const isDegreaserState =
      s.includes('degreaser') || s.includes('desengraxante') || s.includes('spray');

    if (isRollerState && !mutedNow) {
      if (this.syncSampleLoop('roller', true, 0.38, 1.0)) {
        this.currentAsmrAuxLoop = 'roller';
      }
    } else if (this.currentAsmrAuxLoop === 'roller') {
      this.syncSampleLoop('roller', false, 0, 1.0);
      this.currentAsmrAuxLoop = 'none';
    }

    const isMixerLoopActive = Boolean(this.asmrLoopVoices.get('mixer')?.active);
    if (isPourState && !mutedNow && !isMixerLoopActive) {
      if (this.syncSampleLoop('pour_resin', true, 0.44, 1.0)) {
        this.currentAsmrAuxLoop = 'pour_resin';
      }
    } else if (this.currentAsmrAuxLoop === 'pour_resin') {
      this.syncSampleLoop('pour_resin', false, 0, 1.0);
      this.currentAsmrAuxLoop = 'none';
    }

    if (isDegreaserState && !mutedNow && this.lastPaulaoStateLower !== s) {
      this.playSampleOneShot('degreaser_spray', 0.62, 0.05);
    }
    this.lastPaulaoStateLower = s;

    // Não interrompe o aspirador quando controlado ativamente por `syncVacuumAudio`,
    // a menos que o Paulão entre explicitamente no estado de soprador térmico
    // ou que o aspirador tenha sido iniciado pelo próprio `updatePaulaoToolState`.
    if (
      this.currentToolState === 'aspirador' &&
      targetTool === 'none' &&
      !this.vacuumStartedByToolState
    ) {
      const blowerVoice = this.asmrLoopVoices.get('blower');
      if (blowerVoice?.active || this.blowerProceduralAudible) {
        this.blowerProceduralAudible = false;
        this.stopSopradorBubbleTimer();
        this.syncSampleLoop('blower', false, 0, 1.0);
        if (this.ctx && this.sopradorGain) {
          this.sopradorGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
        }
      }
      return;
    }

    const prevToolState = this.currentToolState;
    const blowerActive = targetTool === 'soprador' && !mutedNow;
    const canPlay = targetTool === 'aspirador' && !mutedNow;
    const blowerVoice = this.asmrLoopVoices.get('blower');
    const vacuumVoice = this.asmrLoopVoices.get('vacuum');
    const blowerSampleReady = this.getAsmrSample('blower') !== null;
    const vacuumSampleReady = this.getAsmrSample('vacuum') !== null;
    const blowerSampleAudible =
      Boolean(blowerVoice?.active) &&
      Boolean(blowerVoice?.gain) &&
      (blowerVoice?.gain?.gain.value ?? 0) >= 0.05;
    const vacuumSampleAudible =
      Boolean(vacuumVoice?.active) &&
      Boolean(vacuumVoice?.gain) &&
      (vacuumVoice?.gain?.gain.value ?? 0) >= 0.05;

    if (prevToolState === targetTool) {
      if (targetTool === 'none') {
        if (
          !blowerVoice?.active &&
          !this.blowerProceduralAudible &&
          !vacuumVoice?.active &&
          !this.vacuumProceduralAudible
        ) {
          return;
        }
      } else if (
        targetTool === 'soprador' &&
        this.ctx &&
        this.ctx.state === 'running' &&
        ((blowerActive && blowerSampleReady && blowerSampleAudible) ||
          (blowerActive && !blowerSampleReady && this.blowerProceduralAudible) ||
          (!blowerActive && !blowerVoice?.active && !this.blowerProceduralAudible))
      ) {
        return;
      } else if (
        targetTool === 'aspirador' &&
        this.ctx &&
        this.ctx.state === 'running' &&
        ((canPlay && vacuumSampleReady && vacuumSampleAudible) ||
          (canPlay && !vacuumSampleReady && this.vacuumProceduralAudible) ||
          (!canPlay && !vacuumVoice?.active && !this.vacuumProceduralAudible))
      ) {
        return;
      }
    }

    this.currentToolState = targetTool;
    this.vacuumStartedByToolState = targetTool === 'aspirador';

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (targetTool === 'soprador') {
      this.vacuumProceduralAudible = false;
      this.syncSampleLoop('vacuum', false, 0, 1.0);
    } else if (targetTool === 'aspirador') {
      this.blowerProceduralAudible = false;
      this.stopSopradorBubbleTimer();
      this.syncSampleLoop('blower', false, 0, 1.0);
    } else {
      this.vacuumProceduralAudible = false;
      this.blowerProceduralAudible = false;
      this.stopSopradorBubbleTimer();
      this.syncSampleLoop('vacuum', false, 0, 1.0);
      this.syncSampleLoop('blower', false, 0, 1.0);
    }

    const blowerHandledBySample =
      targetTool === 'soprador'
        ? this.syncSampleLoop('blower', blowerActive, 0.65, 1.0)
        : false;
    const vacuumHandledBySample =
      targetTool === 'aspirador'
        ? this.syncSampleLoop('vacuum', canPlay, 0.65, 1.0)
        : false;

    if (ctx) {
      const now = ctx.currentTime;
      if (this.masterGain && (blowerActive || canPlay) && this.masterGain.gain.value < 0.99) {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(1.0, now, 0.02);
      }

      const useProceduralBlower = blowerActive && !blowerHandledBySample;
      const useProceduralVacuum = canPlay && !vacuumHandledBySample;
      const sopradorTarget = useProceduralBlower ? 0.25 : 0.0001;
      const aspiradorTarget = useProceduralVacuum ? 0.26 : 0.0001;
      this.blowerProceduralAudible = useProceduralBlower;
      this.vacuumProceduralAudible = useProceduralVacuum;

      if (this.aspiradorGain) {
        this.safeCancelAndHold(this.aspiradorGain.gain, now);
        this.aspiradorGain.gain.setTargetAtTime(aspiradorTarget, now, 0.035);
      }
      if (this.sopradorGain) {
        this.safeCancelAndHold(this.sopradorGain.gain, now);
        this.sopradorGain.gain.setTargetAtTime(sopradorTarget, now, 0.075);
      }
    }

    if (blowerActive && !blowerHandledBySample) {
      this.scheduleNextSopradorBubblePop();
    } else {
      this.stopSopradorBubbleTimer();
    }

    if (prevToolState !== targetTool) {
      this.publishDiagnostics();
    }
  }

  /**
   * Controle direto e Zero-GC do soprador térmico (sample real ou fallback procedural imediato).
   * Respeita `isEffectivelyMuted()` e nunca interrompe o aspirador quando desligado (`active === false`).
   */
  public setBlowerActive(active: boolean, intensity01 = 1.0): void {
    const mutedNow = this.isEffectivelyMuted();
    const shouldRun = Boolean(active) && !mutedNow;

    if (!shouldRun) {
      if (this.currentToolState !== 'aspirador') {
        this.updatePaulaoToolState('none');
      }
      const blowerVoice = this.asmrLoopVoices.get('blower');
      if (blowerVoice?.active || this.blowerProceduralAudible) {
        this.blowerProceduralAudible = false;
        this.stopSopradorBubbleTimer();
        this.syncSampleLoop('blower', false, 0, 1.0);
        if (this.ctx && this.sopradorGain) {
          const now = this.ctx.currentTime;
          this.safeCancelAndHold(this.sopradorGain.gain, now);
          this.sopradorGain.gain.setTargetAtTime(0.0001, now, 0.04);
        }
      } else if (this.ctx && this.sopradorGain && this.sopradorGain.gain.value > 0.001) {
        const now = this.ctx.currentTime;
        this.safeCancelAndHold(this.sopradorGain.gain, now);
        this.sopradorGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      return;
    }

    const clampedIntensity = Number.isFinite(intensity01)
      ? Math.max(0, Math.min(1, intensity01))
      : 1.0;

    this.updatePaulaoToolState('soprador_ativo');

    const sampleGain = 0.22 + clampedIntensity * 0.43;
    const sampleRate = 0.86 + clampedIntensity * 0.14;
    const handledBySample = this.syncSampleLoop('blower', true, sampleGain, sampleRate);

    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.masterGain && this.masterGain.gain.value < 0.99) {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(1.0, now, 0.02);
      }
      if (this.sopradorGain) {
        if (handledBySample) {
          this.blowerProceduralAudible = false;
          if (this.sopradorGain.gain.value > 0.001) {
            this.safeCancelAndHold(this.sopradorGain.gain, now);
            this.sopradorGain.gain.setTargetAtTime(0.0001, now, 0.05);
          }
        } else {
          const procGain = 0.08 + clampedIntensity * 0.17;
          this.blowerProceduralAudible = true;
          this.safeCancelAndHold(this.sopradorGain.gain, now);
          this.sopradorGain.gain.setTargetAtTime(procGain, now, 0.05);
        }
      }
    }
  }

  /**
   * Gatilho de raspagem/espalhamento suave de resina com o rodo no MODO APLICAÇÃO.
   * Enquanto o usuário estiver movendo o mouse, toca o som. Se parar, silencia imediatamente.
   */
  public reportSqueegeeMovement(speedPxPerSec: number, isOverBenchOrFloor: boolean) {
    const isMoving = speedPxPerSec > 12 && isOverBenchOrFloor;

    if (isMoving && !this.isEffectivelyMuted()) {
      this.isResinScrapingActive = true;
      // Resposta sedosa e progressiva à velocidade/intensidade de aplicação
      const normSpeed = Math.min(1.0, Math.max(0, (speedPxPerSec - 12) / 380));
      const silkyCurve = Math.pow(normSpeed, 0.78);

      const sampleGain = 0.16 + silkyCurve * 0.34;
      const sampleRate = 0.85 + silkyCurve * 0.38;
      const handledBySample = this.syncSampleLoop('squeegee', true, sampleGain, sampleRate);

      if (handledBySample) {
        if (this.ctx && this.resinScrapeGain) {
          this.resinScrapeGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.035);
        }
      } else {
        const ctx = this.ensureContext();
        if (ctx && this.resinScrapeGain && this.resinFilter) {
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          const now = ctx.currentTime;
          const targetVol = 0.075 + silkyCurve * 0.165;
          const targetFreq = 510 + silkyCurve * 520;
          const targetBodyFreq = 290 + silkyCurve * 240;
          const targetLfoHz = 2.4 + silkyCurve * 2.6;
          const targetOscHz = 126 + silkyCurve * 44;

          this.resinScrapeGain.gain.setTargetAtTime(targetVol, now, 0.045);
          this.resinFilter.frequency.setTargetAtTime(targetFreq, now, 0.055);
          this.resinSilkyLowFilter?.frequency.setTargetAtTime(targetBodyFreq, now, 0.06);
          this.resinFluidLfo?.frequency.setTargetAtTime(targetLfoHz, now, 0.08);
          this.resinFrictionOsc?.frequency.setTargetAtTime(targetOscHz, now, 0.06);
        }
      }

      // Timeout de segurança: se nenhum novo evento de movimento ocorrer em 80ms, silencia suavemente
      if (typeof window !== 'undefined') {
        if (this.resinSilenceTimeout !== null) {
          window.clearTimeout(this.resinSilenceTimeout);
        }
        this.resinSilenceTimeout = window.setTimeout(() => {
          this.silenceResinScraping();
        }, 80);
      }
    } else {
      this.silenceResinScraping();
    }

    this.publishDiagnostics();
  }

  /**
   * Silenciamento suave e sem cliques do som de espalhamento de resina
   */
  public silenceResinScraping() {
    if (typeof window !== 'undefined' && this.resinSilenceTimeout !== null) {
      window.clearTimeout(this.resinSilenceTimeout);
      this.resinSilenceTimeout = null;
    }
    this.isResinScrapingActive = false;
    this.syncSampleLoop('squeegee', false, 0, 1.0);
    if (this.ctx && this.resinScrapeGain) {
      const now = this.ctx.currentTime;
      this.resinScrapeGain.gain.setTargetAtTime(0.0001, now, 0.065);
    }
    this.publishDiagnostics();
  }

  /**
   * Controla em tempo real o som característico da lixadeira orbital elétrica
   * (ruído rosa/marrom filtrado com modulação de grão abrasivo + motor suave),
   * respeitando o estado de áudio/mute do jogo.
   */
  public syncOrbitalSanderAudio(isActive: boolean, movementIntensity01 = 0.5) {
    const mutedNow = this.isEffectivelyMuted();
    const shouldPlay = isActive && !mutedNow;

    if (shouldPlay) {
      this.isSanderAudioActive = true;
      const intensity = Math.max(0, Math.min(1, movementIntensity01));
      const sampleGain = 0.34 + intensity * 0.24;
      const sampleRate = 0.92 + intensity * 0.18;
      const handledBySample = this.syncSampleLoop('sander', true, sampleGain, sampleRate);

      if (handledBySample) {
        if (this.ctx) {
          if (this.masterGain && !mutedNow) {
            this.masterGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.04);
          }
          if (this.sanderGain) {
            this.sanderGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
          }
        }
      } else {
        const ctx = this.ensureContext();
        if (ctx && this.sanderGain && this.sanderMotorOsc && this.sanderMotorHarmonic && this.sanderGritFilter) {
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          if (this.masterGain && !mutedNow) {
            this.masterGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.04);
          }
          const now = ctx.currentTime;
          const targetGain = 0.24 + intensity * 0.16;
          const motorBaseFreq = 148 + intensity * 26;
          const gritFreq = 720 + intensity * 460;
          const padBodyFreq = 320 + intensity * 140;
          const grainLfoFreq = 6.2 + intensity * 5.8;

          this.sanderGain.gain.setTargetAtTime(targetGain, now, 0.065);
          this.sanderMotorOsc.frequency.setTargetAtTime(motorBaseFreq, now, 0.06);
          this.sanderMotorHarmonic.frequency.setTargetAtTime(motorBaseFreq * 2.0, now, 0.06);
          this.sanderGritFilter.frequency.setTargetAtTime(gritFreq, now, 0.055);
          this.sanderPadBodyFilter?.frequency.setTargetAtTime(padBodyFreq, now, 0.065);
          this.sanderGrainLfo?.frequency.setTargetAtTime(grainLfoFreq, now, 0.08);
        }
      }
      this.publishDiagnostics();
    } else if (this.isSanderAudioActive || (this.ctx && this.sanderGain)) {
      this.stopOrbitalSanderAudio();
    }
  }

  public stopOrbitalSanderAudio() {
    this.syncSampleLoop('sander', false, 0, 1.0);
    if (!this.isSanderAudioActive && !this.sanderGain) return;
    this.isSanderAudioActive = false;
    if (this.ctx && this.sanderGain) {
      const now = this.ctx.currentTime;
      this.sanderGain.gain.setTargetAtTime(0.0001, now, 0.075);
    }
    this.publishDiagnostics();
  }
  // #endregion

  /**
   * Som de percussão do Martelo de Borracha na Cerâmica:
   * - isHollow = false: batida seca, firme e curta (cerâmica bem assentada)
   * - isHollow = true: som oco / cavo ressonante (bolsão de ar sob a placa)
   */
  public playCeramicKnockSound(isHollow: boolean) {
    if (this.isEffectivelyMuted()) return;
    if (
      this.playSampleOneShot(
        isHollow ? 'mallet_hollow' : 'mallet_solid',
        isHollow ? 0.74 : 0.68,
        0.06
      )
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    if (isHollow) {
      // Ressonância cava/oca (2 modos de cavidade em ~275Hz e ~435Hz com decay pronunciado)
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      const cavityFilter = ctx.createBiquadFilter();
      cavityFilter.type = 'bandpass';
      cavityFilter.frequency.value = 340;
      cavityFilter.Q.value = 4.2;

      oscA.type = 'triangle';
      oscA.frequency.setValueAtTime(305, now);
      oscA.frequency.exponentialRampToValueAtTime(248, now + 0.19);

      oscB.type = 'sine';
      oscB.frequency.setValueAtTime(465, now);
      oscB.frequency.exponentialRampToValueAtTime(392, now + 0.17);

      bodyGain.gain.setValueAtTime(0.001, now);
      bodyGain.gain.linearRampToValueAtTime(0.42, now + 0.006);
      bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);

      oscA.connect(cavityFilter);
      oscB.connect(cavityFilter);
      cavityFilter.connect(bodyGain);
      bodyGain.connect(this.masterGain);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 0.26);
      oscB.stop(now + 0.26);
    } else {
      // Batida seca/firme e curta sobre cerâmica maciça
      const osc = ctx.createOscillator();
      const clickOsc = ctx.createOscillator();
      const tapGain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.045);

      clickOsc.type = 'sine';
      clickOsc.frequency.setValueAtTime(2150, now);
      clickOsc.frequency.exponentialRampToValueAtTime(980, now + 0.025);

      tapGain.gain.setValueAtTime(0.001, now);
      tapGain.gain.linearRampToValueAtTime(0.26, now + 0.003);
      tapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.062);

      osc.connect(tapGain);
      clickOsc.connect(tapGain);
      tapGain.connect(this.masterGain);

      osc.start(now);
      clickOsc.start(now);
      osc.stop(now + 0.07);
      clickOsc.stop(now + 0.07);
    }
  }

  /**
   * Som firme de assentamento/correção de peça cerâmica oca com o martelo de borracha.
   */
  public playCeramicTileFixSound() {
    if (this.isEffectivelyMuted()) return;
    if (this.playSampleOneShot('tile_crack', 0.72, 0.06)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    [0, 0.11].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 195 : 235, t);
      osc.frequency.exponentialRampToValueAtTime(98, t + 0.075);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  /**
   * Som curto de borrifo pressurizado do Desengraxante Alcalino Industrial.
   */
  public playDegreaserSpraySound() {
    if (this.isEffectivelyMuted()) return;
    if (this.playSampleOneShot('degreaser_spray', 0.66, 0.05)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dur = 0.22;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * 0.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(2100, now + dur);
    filter.Q.value = 1.25;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  /**
   * Som metálico realista de trilho telescópico deslizando ao abrir/fechar gaveta da caixa de ferramentas.
   */
  public playToolboxDrawerSlide(opening: boolean) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dur = 0.24;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      prev = 0.62 * prev + 0.38 * white;
      ch[i] = prev * 0.55;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const railFilter = ctx.createBiquadFilter();
    railFilter.type = 'bandpass';
    railFilter.frequency.setValueAtTime(opening ? 680 : 1040, now);
    railFilter.frequency.exponentialRampToValueAtTime(opening ? 1240 : 520, now + dur);
    railFilter.Q.value = 2.6;

    const railGain = ctx.createGain();
    railGain.gain.setValueAtTime(0.001, now);
    railGain.gain.linearRampToValueAtTime(0.24, now + 0.025);
    railGain.gain.setValueAtTime(0.18, now + dur * 0.65);
    railGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(railFilter);
    railFilter.connect(railGain);
    railGain.connect(this.masterGain);
    src.start(now);
    src.stop(now + dur + 0.01);

    // Clack sutil de trava metálica no início/fim do trilho
    const latchTime = opening ? now + 0.012 : now + dur * 0.78;
    const latchOsc = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latchOsc.type = 'triangle';
    latchOsc.frequency.setValueAtTime(opening ? 1420 : 960, latchTime);
    latchOsc.frequency.exponentialRampToValueAtTime(opening ? 760 : 420, latchTime + 0.032);
    latchGain.gain.setValueAtTime(0.001, latchTime);
    latchGain.gain.linearRampToValueAtTime(0.16, latchTime + 0.004);
    latchGain.gain.exponentialRampToValueAtTime(0.001, latchTime + 0.038);
    latchOsc.connect(latchGain);
    latchGain.connect(this.masterGain);
    latchOsc.start(latchTime);
    latchOsc.stop(latchTime + 0.045);
  }

  /**
   * Clique mecânico firme ao pegar ou guardar uma ferramenta na caixa.
   */
  public playToolboxToolGrab(storing = false) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(storing ? 360 : 540, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(storing ? 190 : 280, now + 0.055);
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.28, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.072);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.08);

    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snapOsc.type = 'sine';
    snapOsc.frequency.setValueAtTime(storing ? 1450 : 1980, now);
    snapOsc.frequency.exponentialRampToValueAtTime(storing ? 720 : 940, now + 0.024);
    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.18, now + 0.002);
    snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
    snapOsc.connect(snapGain);
    snapGain.connect(this.masterGain);
    snapOsc.start(now);
    snapOsc.stop(now + 0.04);
  }

  private lastPlasticBumpAtMs = 0;

  /**
   * Som procedural de balde/galão caindo ou batidinhas no fundo: oscilador triangular com queda rápida de frequência (180 Hz -> 75 Hz) + estalo curto de plástico oco (com 2 quiques decrescentes no tombamento).
   */
  public playPlasticBumpSound(intensity01 = 0.65, isHollowBucket = true, isTopplingDrop = false) {
    if (this.isEffectivelyMuted()) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!isTopplingDrop && nowMs - this.lastPlasticBumpAtMs < 130) return;
    this.lastPlasticBumpAtMs = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.effectsBus) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const pitch = this.getPitchFactor();
      const amp = Math.max(0.14, Math.min(1.0, intensity01));

      // 1. Corpo ressonante plástico (oscilador triangular com queda rápida de frequência 180 Hz -> 75 Hz)
      const bodyOsc = ctx.createOscillator();
      const bodyFilter = ctx.createBiquadFilter();
      const bodyGain = ctx.createGain();

      bodyOsc.type = 'triangle';
      const startFreq = (180 + amp * 35) * pitch;
      const endFreq = 75 * pitch;
      bodyOsc.frequency.setValueAtTime(startFreq, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.12);

      bodyFilter.type = 'bandpass';
      bodyFilter.frequency.setValueAtTime(340 * pitch, now);
      bodyFilter.Q.setValueAtTime(3.4, now);

      bodyGain.gain.setValueAtTime(0.001, now);
      bodyGain.gain.linearRampToValueAtTime(0.36 * amp, now + 0.005);
      bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);

      bodyOsc.connect(bodyFilter);
      bodyFilter.connect(bodyGain);
      bodyGain.connect(this.effectsBus);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.18);

      // Estalo curto de plástico oco (com 2 quiques decrescentes no tombamento)
      if (isTopplingDrop) {
        [0.085, 0.165].forEach((delay, idx) => {
          const tQ = now + delay;
          const qOsc = ctx.createOscillator();
          const qGain = ctx.createGain();
          qOsc.type = 'triangle';
          qOsc.frequency.setValueAtTime((125 - idx * 28) * pitch, tQ);
          qOsc.frequency.exponentialRampToValueAtTime(58 * pitch, tQ + 0.055);
          qGain.gain.setValueAtTime(0.001, tQ);
          qGain.gain.linearRampToValueAtTime((0.22 - idx * 0.09) * amp, tQ + 0.003);
          qGain.gain.exponentialRampToValueAtTime(0.0008, tQ + 0.075);
          qOsc.connect(qGain);
          qGain.connect(this.effectsBus!);
          qOsc.start(tQ);
          qOsc.stop(tQ + 0.085);
        });
      }

      // Transiente curto de batida seca + leve arrasto no piso cerâmico
      const noiseLen = Math.floor(ctx.sampleRate * 0.095);
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        const env = Math.exp((-i / noiseLen) * 5.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(1150 * pitch, now);
      noiseFilter.Q.setValueAtTime(1.8, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.22 * amp, now + 0.004);
      noiseGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.092);

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.effectsBus);
      noiseSrc.start(now);
      noiseSrc.stop(now + 0.1);
    } catch {
      // ignore audio errors
    }
  }

  // #region Sprint C2 - Despejo Viscoso ASMR Zero-GC (Resina A/B e Balde)
  /**
   * 1. Despejar resina / transferência: cadeia pré-alocada com ruído marrom/rosa,
   * filtro passa-banda orgânico (240–380 Hz) e modulação LFO lenta de viscosidade (~1.9–3.0 Hz).
   */
  public playResinPourSound(durationSec = 0.8, intensity01 = 0.7) {
    if (this.isEffectivelyMuted()) return;
    const dur = Math.max(0.3, durationSec);
    const amp = Math.max(0.15, Math.min(1.0, intensity01));
    const pitch = 0.94 + Math.random() * 0.12;

    if (this.syncSampleLoop('pour_resin', true, 0.52 * amp, pitch)) {
      if (this.ctx && this.resinPourGain) {
        const now = this.ctx.currentTime;
        this.safeCancelAndHold(this.resinPourGain.gain, now);
        this.resinPourGain.gain.setTargetAtTime(0.0001, now, 0.035);
      }
      if (typeof window !== 'undefined') {
        if (this.resinPourSampleTimeoutId !== null) {
          window.clearTimeout(this.resinPourSampleTimeoutId);
        }
        const holdMs = Math.max(120, Math.round((dur - 0.08) * 1000));
        this.resinPourSampleTimeoutId = window.setTimeout(() => {
          this.resinPourSampleTimeoutId = null;
          if (this.currentAsmrAuxLoop !== 'pour_resin') {
            this.syncSampleLoop('pour_resin', false, 0, 1.0);
          }
        }, holdMs);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.resinPourGain || !this.resinPourBandpass) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    try {
      const now = ctx.currentTime;

      this.safeCancelAndHold(this.resinPourGain.gain, now);
      this.resinPourBandpass.frequency.setTargetAtTime((265 + amp * 55) * pitch, now, 0.08);
      this.resinPourViscosityLfo?.frequency.setTargetAtTime(1.9 + amp * 1.1, now, 0.1);

      this.resinPourGain.gain.setTargetAtTime(0.32 * amp, now, 0.07);
      const fadeOutAt = now + Math.max(0.14, dur - 0.15);
      this.resinPourGain.gain.setTargetAtTime(0.0001, fadeOutAt, 0.085);
    } catch {
      // ignore
    }
  }
  // #endregion

  /**
   * 4. Misturador elétrico: onda dente-de-serra com filtro passa-baixa suave variando a frequência conforme a RPM.
   */
  public playElectricMixerAudio(isActive: boolean, rpm = 1200) {
    if (this.isEffectivelyMuted() || !isActive) {
      if (typeof window !== 'undefined' && this.mixerSampleTimeoutId !== null) {
        window.clearTimeout(this.mixerSampleTimeoutId);
        this.mixerSampleTimeoutId = null;
      }
      this.syncSampleLoop('mixer', false, 0, 1.0);
      return;
    }

    const clampedRpm = Math.max(400, Math.min(3000, rpm));
    const mixerRate = 0.75 + ((clampedRpm - 400) / 2600) * 0.65;
    if (this.syncSampleLoop('mixer', true, 0.58, mixerRate)) {
      if (typeof window !== 'undefined') {
        if (this.mixerSampleTimeoutId !== null) {
          window.clearTimeout(this.mixerSampleTimeoutId);
        }
        this.mixerSampleTimeoutId = window.setTimeout(() => {
          this.mixerSampleTimeoutId = null;
          this.syncSampleLoop('mixer', false, 0, 1.0);
        }, 160);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.effectsBus) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    try {
      const now = ctx.currentTime;
      const pitch = this.getPitchFactor();
      const targetFreq = (110 + (clampedRpm / 3000) * 170) * pitch;

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(targetFreq, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(580 * pitch, now);
      filter.Q.value = 1.25;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.effectsBus);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // ignore
    }
  }

  /**
   * 5. Passos: som mais seco e curto na cerâmica (~260 Hz) e leve estalo plástico agudo (~1800 Hz) quando pisar sobre a lona preta.
   */
  public playFootstepSound(surfaceType: 'ceramic' | 'tarp' = 'ceramic') {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.effectsBus) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    try {
      const now = ctx.currentTime;
      const pitch = this.getPitchFactor();

      if (surfaceType === 'tarp') {
        const len = Math.floor(ctx.sampleRate * 0.05);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 5.0);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = pitch;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800 * pitch; // ~1800 Hz
        bp.Q.value = 2.5;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.24, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

        src.connect(bp);
        bp.connect(g);
        g.connect(this.effectsBus);
        src.start(now);
        src.stop(now + 0.065);
      } else {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260 * pitch, now); // ~260 Hz
        osc.frequency.exponentialRampToValueAtTime(105 * pitch, now + 0.04);

        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.25, now + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);

        osc.connect(g);
        g.connect(this.effectsBus);
        osc.start(now);
        osc.stop(now + 0.055);
      }
    } catch {
      // ignore
    }
  }

  /**
   * 6. Balança / LCD: bip digital limpo e curto (~1200 Hz, 45ms) ao tarar ou confirmar.
   */
  public playScaleLcdBeep() {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.effectsBus) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    try {
      const now = ctx.currentTime;
      const pitch = this.getPitchFactor();

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200 * pitch, now); // ~1200 Hz

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.004);
      g.gain.setValueAtTime(0.18, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.045); // 45ms duration

      osc.connect(g);
      g.connect(this.effectsBus);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore
    }
  }

  /**
   * Controle contínuo do jato d'água pressurizado da Lavadora de Alta Pressão ("Vapo").
   * Modula volume, timbre do jato e rotação da bomba conforme pressão (Baixa/Média/Alta) e abertura do bico (0°/25°/45°).
   */
  public syncPressureWasherAudio(
    isActive: boolean,
    pressureMode: 'low' | 'medium' | 'high' = 'medium',
    nozzleAngleDeg: 0 | 25 | 45 = 25
  ) {
    const mutedNow = this.isEffectivelyMuted();
    const shouldPlay = isActive && !mutedNow;
    if (shouldPlay) {
      this.isPressureWasherAudioActive = true;
      const sampleGain =
        pressureMode === 'low' ? 0.32 : pressureMode === 'high' ? 0.62 : 0.46;
      const nozzleRateOffset =
        nozzleAngleDeg === 0 ? 0.05 : nozzleAngleDeg === 45 ? -0.05 : 0;
      const sampleRate =
        (pressureMode === 'low' ? 0.9 : pressureMode === 'high' ? 1.12 : 1.0) +
        nozzleRateOffset;
      const handledBySample = this.syncSampleLoop('wap', true, sampleGain, sampleRate);

      if (handledBySample) {
        if (this.ctx) {
          if (this.masterGain && !mutedNow) {
            this.masterGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.02);
          }
          if (this.pressureWasherGain) {
            this.pressureWasherGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.035);
          }
        }
        return;
      }

      const ctx = this.ensureContext();
      if (ctx && this.pressureWasherGain && this.pressureWasherJetFilter) {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        if (this.masterGain && !mutedNow) {
          this.masterGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.02);
        }
        const now = ctx.currentTime;
        const targetGain =
          pressureMode === 'low' ? 0.21 : pressureMode === 'high' ? 0.45 : 0.33;
        const nozzleToneOffset =
          nozzleAngleDeg === 0 ? 320 : nozzleAngleDeg === 45 ? -240 : 0;
        const targetJetFreq =
          (pressureMode === 'low' ? 1820 : pressureMode === 'high' ? 3120 : 2420) +
          nozzleToneOffset;
        const targetPumpFreq =
          pressureMode === 'low' ? 122 : pressureMode === 'high' ? 178 : 148;
        const targetQ = nozzleAngleDeg === 0 ? 1.15 : nozzleAngleDeg === 45 ? 0.68 : 0.88;

        this.pressureWasherGain.gain.setTargetAtTime(targetGain, now, 0.035);
        this.pressureWasherJetFilter.frequency.setTargetAtTime(targetJetFreq, now, 0.045);
        this.pressureWasherJetFilter.Q.setTargetAtTime(targetQ, now, 0.045);
        if (this.pressureWasherPumpOsc) {
          this.pressureWasherPumpOsc.frequency.setTargetAtTime(targetPumpFreq, now, 0.05);
        }
      }
    } else if (this.isPressureWasherAudioActive || (this.ctx && this.pressureWasherGain)) {
      this.stopPressureWasherAudio();
    }
  }

  public stopPressureWasherAudio() {
    this.syncSampleLoop('wap', false, 0, 1.0);
    if (!this.isPressureWasherAudioActive && !this.pressureWasherGain) return;
    this.isPressureWasherAudioActive = false;
    if (this.ctx && this.pressureWasherGain) {
      this.pressureWasherGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.035);
    }
  }

  public getBluetoothTracks(): Array<{
    id: string;
    title: string;
    artist: string;
    bpm: number;
    stepMs: number;
  }> {
    return [
      { id: 'samba_rock', title: 'Samba-Rock da Obra', artist: 'Banda Epóxi Groove', bpm: 116, stepMs: 210 },
      { id: 'pagode_acustico', title: 'Pagode Acústico 3D', artist: 'Roda do Canteiro', bpm: 104, stepMs: 230 },
      { id: 'lofi_foco', title: 'Lo-Fi Acabamento Fino', artist: 'Resina Chill', bpm: 86, stepMs: 275 },
      { id: 'sertanejo_viola', title: 'Modão de Viola na Obra', artist: 'Paulão & Viola', bpm: 98, stepMs: 245 },
    ];
  }

  public getBluetoothState(): {
    isPlaying: boolean;
    trackIndex: number;
    volume: number;
    track: { id: string; title: string; artist: string; bpm: number; stepMs: number };
  } {
    const tracks = this.getBluetoothTracks();
    const safeIdx = ((this.bluetoothTrackIndex % tracks.length) + tracks.length) % tracks.length;
    return {
      isPlaying: this.isJobsiteRadioActive,
      trackIndex: safeIdx,
      volume: this.bluetoothVolume01,
      track: tracks[safeIdx],
    };
  }

  private getEffectiveBluetoothGain(): number {
    return 0.42 * Math.max(0, Math.min(1, this.bluetoothVolume01));
  }

  private restartBluetoothTimer() {
    if (typeof window === 'undefined') return;
    if (this.radioTimerId !== null) {
      window.clearInterval(this.radioTimerId);
      this.radioTimerId = null;
    }
    if (!this.isJobsiteRadioActive) return;
    const { track } = this.getBluetoothState();
    this.radioTimerId = window.setInterval(() => {
      this.triggerJobsiteRadioStep();
    }, track.stepMs);
  }

  public isJobsiteRadioPlaying(): boolean {
    return this.isJobsiteRadioActive;
  }

  public toggleJobsiteRadio(): boolean {
    return this.setJobsiteRadioPlaying(!this.isJobsiteRadioActive);
  }

  public toggleBluetooth(): boolean {
    return this.setBluetoothPlaying(!this.isJobsiteRadioActive);
  }

  public setBluetoothPlaying(active: boolean): boolean {
    return this.setJobsiteRadioPlaying(active);
  }

  public setBluetoothTrack(trackIndex: number): number {
    const tracks = this.getBluetoothTracks();
    const nextIdx = ((Math.round(trackIndex) % tracks.length) + tracks.length) % tracks.length;
    this.bluetoothTrackIndex = nextIdx;
    this.radioStepIndex = 0;
    if (!this.isJobsiteRadioActive) {
      this.setJobsiteRadioPlaying(true);
    } else {
      this.playBluetoothChime(true);
      this.triggerJobsiteRadioStep();
      this.restartBluetoothTimer();
    }
    this.publishDiagnostics();
    return nextIdx;
  }

  public nextBluetoothTrack(): number {
    return this.setBluetoothTrack(this.bluetoothTrackIndex + 1);
  }

  public prevBluetoothTrack(): number {
    return this.setBluetoothTrack(this.bluetoothTrackIndex - 1);
  }

  public setBluetoothVolume(volume01: number): number {
    this.bluetoothVolume01 = Math.max(0, Math.min(1, volume01));
    if (this.ctx && this.radioGain) {
      const target =
        !this.isEffectivelyMuted() && this.isJobsiteRadioActive
          ? Math.max(0.0001, this.getEffectiveBluetoothGain())
          : 0.0001;
      this.radioGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }
    this.publishDiagnostics();
    return this.bluetoothVolume01;
  }

  public setJobsiteRadioPlaying(active: boolean): boolean {
    if (active === this.isJobsiteRadioActive) {
      return this.isJobsiteRadioActive;
    }
    this.isJobsiteRadioActive = active;
    if (!active) {
      if (typeof window !== 'undefined' && this.radioTimerId !== null) {
        window.clearInterval(this.radioTimerId);
        this.radioTimerId = null;
      }
      if (this.ctx && this.radioGain) {
        this.playBluetoothChime(false);
        this.radioGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime + 0.14, 0.045);
      }
      this.publishDiagnostics();
      return false;
    }

    const ctx = this.ensureContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const mutedNow = this.isEffectivelyMuted();
      if (this.masterGain && !mutedNow) {
        this.masterGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.02);
      }
      if (this.radioGain) {
        this.radioGain.gain.setTargetAtTime(
          mutedNow ? 0.0001 : Math.max(0.0001, this.getEffectiveBluetoothGain()),
          ctx.currentTime,
          0.05
        );
      }
      this.playBluetoothChime(true);
      this.radioStepIndex = 0;
      this.triggerJobsiteRadioStep();
      this.restartBluetoothTimer();
    }
    this.publishDiagnostics();
    return true;
  }

  private playBluetoothChime(connected: boolean) {
    if (!this.ctx || !this.radioGain || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const freqs = connected ? [587.33, 880.0] : [659.25, 440.0];
    for (let i = 0; i < freqs.length; i++) {
      const t = now + i * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
      osc.connect(g);
      g.connect(this.radioGain);
      osc.start(t);
      osc.stop(t + 0.12);
    }
  }

  private triggerJobsiteRadioStep() {
    if (!this.isJobsiteRadioActive || !this.ctx || !this.radioGain) return;
    if (this.isEffectivelyMuted()) return;
    if (this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime + 0.015;
    const step = this.radioStepIndex % 32;
    this.radioStepIndex = (this.radioStepIndex + 1) % 32;
    const trackIdx = this.bluetoothTrackIndex % 4;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;

    const trackDefs: Array<{
      chords: number[][];
      bass: number[];
      lead: Record<number, number>;
      wave: OscillatorType;
    }> = [
      // 0: Samba-Rock da Obra (Am7 -> D9 -> Fmaj7 -> E7)
      {
        chords: [
          [220.0, 261.63, 329.63, 392.0],
          [146.83, 220.0, 293.66, 369.99],
          [174.61, 220.0, 261.63, 329.63],
          [164.81, 207.65, 246.94, 293.66],
        ],
        bass: [110.0, 73.42, 87.31, 82.41],
        lead: { 0: 659.25, 2: 783.99, 4: 880.0, 7: 783.99, 8: 739.99, 11: 659.25, 14: 587.33, 16: 659.25, 19: 523.25, 22: 587.33, 24: 659.25, 27: 587.33, 29: 493.88 },
        wave: 'triangle',
      },
      // 1: Pagode Acústico 3D (Dmaj7 -> Bm7 -> Gmaj7 -> A7)
      {
        chords: [
          [293.66, 369.99, 440.0, 554.37],
          [246.94, 293.66, 369.99, 440.0],
          [196.0, 246.94, 293.66, 369.99],
          [220.0, 277.18, 329.63, 392.0],
        ],
        bass: [146.83, 123.47, 98.0, 110.0],
        lead: { 0: 739.99, 3: 880.0, 5: 739.99, 8: 587.33, 10: 659.25, 13: 739.99, 16: 783.99, 19: 739.99, 22: 587.33, 24: 659.25, 27: 554.37, 30: 587.33 },
        wave: 'triangle',
      },
      // 2: Lo-Fi Acabamento Fino (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
      {
        chords: [
          [174.61, 220.0, 261.63, 329.63],
          [164.81, 196.0, 246.94, 293.66],
          [146.83, 174.61, 220.0, 261.63],
          [130.81, 164.81, 196.0, 246.94],
        ],
        bass: [87.31, 82.41, 73.42, 65.41],
        lead: { 1: 523.25, 4: 659.25, 9: 587.33, 12: 493.88, 17: 523.25, 20: 440.0, 25: 493.88, 28: 392.0 },
        wave: 'sine',
      },
      // 3: Modão de Viola na Obra (G -> D -> Em -> C)
      {
        chords: [
          [196.0, 246.94, 293.66, 392.0],
          [146.83, 220.0, 293.66, 369.99],
          [164.81, 196.0, 246.94, 329.63],
          [130.81, 164.81, 196.0, 261.63],
        ],
        bass: [98.0, 73.42, 82.41, 65.41],
        lead: { 0: 587.33, 2: 659.25, 4: 783.99, 6: 659.25, 8: 739.99, 10: 587.33, 12: 587.33, 16: 659.25, 18: 587.33, 20: 493.88, 24: 523.25, 26: 659.25, 28: 587.33 },
        wave: 'triangle',
      },
    ];

    const spec = trackDefs[trackIdx];
    const chord = spec.chords[bar];
    const bassFreq = spec.bass[bar];

    // Baixo quente
    if (
      (trackIdx === 2 && (beatInBar === 0 || beatInBar === 4)) ||
      (trackIdx !== 2 && (beatInBar === 0 || beatInBar === 3 || beatInBar === 4 || beatInBar === 6))
    ) {
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = trackIdx === 2 ? 'sine' : 'triangle';
      const pitch = beatInBar === 6 ? bassFreq * 1.122 : bassFreq;
      bassOsc.frequency.setValueAtTime(pitch, now);
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(trackIdx === 2 ? 0.22 : 0.25, now + 0.014);
      bassGain.gain.exponentialRampToValueAtTime(0.0008, now + (trackIdx === 2 ? 0.34 : 0.24));
      bassOsc.connect(bassGain);
      bassGain.connect(this.radioGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.36);
    }

    // Acordes / arpejo
    const shouldStrum =
      trackIdx === 2
        ? beatInBar === 0 || beatInBar === 4
        : beatInBar === 0 || beatInBar === 2 || beatInBar === 3 || beatInBar === 5 || beatInBar === 7;
    if (shouldStrum) {
      const strumLen = trackIdx === 2 ? 0.44 : beatInBar === 0 || beatInBar === 3 ? 0.28 : 0.14;
      const amp = trackIdx === 2 ? 0.065 : beatInBar === 0 ? 0.08 : 0.055;
      for (let n = 0; n < chord.length; n++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = n % 2 === 0 ? spec.wave : 'sine';
        const tStart = now + n * (trackIdx === 3 ? 0.022 : 0.011);
        osc.frequency.setValueAtTime(chord[n], tStart);
        g.gain.setValueAtTime(0.001, tStart);
        g.gain.linearRampToValueAtTime(amp, tStart + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, tStart + strumLen);
        osc.connect(g);
        g.connect(this.radioGain);
        osc.start(tStart);
        osc.stop(tStart + strumLen + 0.02);
      }
    }

    const leadFreq = spec.lead[step];
    if (leadFreq) {
      const leadOsc = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      leadOsc.type = trackIdx === 3 ? 'triangle' : 'sine';
      leadOsc.frequency.setValueAtTime(leadFreq, now);
      leadGain.gain.setValueAtTime(0.001, now);
      leadGain.gain.linearRampToValueAtTime(0.09, now + 0.02);
      leadGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
      leadOsc.connect(leadGain);
      leadGain.connect(this.radioGain);
      leadOsc.start(now);
      leadOsc.stop(now + 0.28);
    }

    // Percussão leve coerente com o estilo
    if (beatInBar % 2 === 1 || beatInBar === 0) {
      const percOsc = this.ctx.createOscillator();
      const percGain = this.ctx.createGain();
      percOsc.type = 'sine';
      const isKick = beatInBar === 0 || beatInBar === 4;
      percOsc.frequency.setValueAtTime(isKick ? 132 : 980, now);
      percOsc.frequency.exponentialRampToValueAtTime(isKick ? 50 : 420, now + 0.055);
      percGain.gain.setValueAtTime(0.001, now);
      percGain.gain.linearRampToValueAtTime(
        trackIdx === 2 ? (isKick ? 0.11 : 0.025) : isKick ? 0.16 : 0.045,
        now + 0.004
      );
      percGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
      percOsc.connect(percGain);
      percGain.connect(this.radioGain);
      percOsc.start(now);
      percOsc.stop(now + 0.075);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1.0, this.ctx.currentTime, 0.05);
    }
    if (this.radioGain && this.ctx) {
      this.radioGain.gain.setTargetAtTime(
        !muted && this.isJobsiteRadioActive
          ? Math.max(0.0001, this.getEffectiveBluetoothGain())
          : 0.0001,
        this.ctx.currentTime,
        0.04
      );
    }
    if (muted) {
      // #region Sprint C2 - Fade-out suave ao mutar
      this.vacuumProceduralAudible = false;
      this.blowerProceduralAudible = false;
      this.stopSopradorBubbleTimer();
      this.stopAllAsmrSampleLoops();
      if (this.ctx && this.resinPourGain) {
        const now = this.ctx.currentTime;
        this.safeCancelAndHold(this.resinPourGain.gain, now);
        this.resinPourGain.gain.setTargetAtTime(0.0001, now, 0.045);
      }
      // #endregion
      this.silenceResinScraping();
      this.stopOrbitalSanderAudio();
      this.stopPressureWasherAudio();
      this.stopWindowCityAmbient();
    } else if (this.currentToolState === 'soprador' && !this.isEffectivelyMuted()) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const blowerHandledBySample = this.syncSampleLoop('blower', true, 0.65, 1.0);
      this.blowerProceduralAudible = !blowerHandledBySample;
      if (ctx && this.sopradorGain) {
        const now = ctx.currentTime;
        this.safeCancelAndHold(this.sopradorGain.gain, now);
        this.sopradorGain.gain.setTargetAtTime(
          blowerHandledBySample ? 0.0001 : 0.23,
          now,
          0.075
        );
      }
      if (!blowerHandledBySample) {
        this.scheduleNextSopradorBubblePop();
      }
    } else if (this.currentToolState === 'aspirador' && !this.isEffectivelyMuted()) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const vacuumHandledBySample = this.syncSampleLoop('vacuum', true, 0.65, 1.0);
      this.vacuumProceduralAudible = !vacuumHandledBySample;
      if (ctx && this.aspiradorGain) {
        const now = ctx.currentTime;
        this.safeCancelAndHold(this.aspiradorGain.gain, now);
        this.aspiradorGain.gain.setTargetAtTime(
          vacuumHandledBySample ? 0.0001 : 0.26,
          now,
          0.035
        );
      }
    }
    this.publishDiagnostics();
  }

  public getDiagnostics(): ToolAudioDiagnostics {
    return {
      activeToolSfx: this.isSanderAudioActive ? 'lixadeira' : this.currentToolState,
      isMotorPlaying: this.currentToolState !== 'none' || this.isSanderAudioActive,
      isResinScraping: this.isResinScrapingActive,
      isOrbitalSanderPlaying: this.isSanderAudioActive,
      motorVolume: this.isSanderAudioActive
        ? 0.44
        : this.currentToolState === 'aspirador'
          ? 0.26
          : this.currentToolState === 'soprador'
            ? 0.23
            : 0,
      scrapingVolume: this.isResinScrapingActive ? 0.22 : 0,
      isMuted: this.isEffectivelyMuted(),
    };
  }

  private publishDiagnostics() {
    if (typeof window === 'undefined') return;
    (window as unknown as { __toolAudioState?: ToolAudioDiagnostics }).__toolAudioState =
      this.getDiagnostics();
  }

  public playDoorToggleSound(opening: boolean) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dest = this.masterGain ?? ctx.destination;

    // 1. Clique metálico curto da maçaneta/trinco
    const latchOsc = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latchOsc.type = 'triangle';
    latchOsc.frequency.setValueAtTime(opening ? 1520 : 1180, now);
    latchOsc.frequency.exponentialRampToValueAtTime(opening ? 760 : 540, now + 0.036);
    latchGain.gain.setValueAtTime(0.001, now);
    latchGain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    latchGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);
    latchOsc.connect(latchGain);
    latchGain.connect(dest);
    latchOsc.start(now);
    latchOsc.stop(now + 0.048);

    // 2. Corpo amadeirado curto da folha/batente
    const woodDelay = opening ? 0.025 : 0.095;
    const tWood = now + woodDelay;
    const woodOsc = ctx.createOscillator();
    const woodGain = ctx.createGain();
    woodOsc.type = 'sine';
    woodOsc.frequency.setValueAtTime(opening ? 132 : 148, tWood);
    woodOsc.frequency.exponentialRampToValueAtTime(opening ? 58 : 52, tWood + 0.11);
    woodGain.gain.setValueAtTime(0.001, tWood);
    woodGain.gain.linearRampToValueAtTime(opening ? 0.14 : 0.22, tWood + 0.008);
    woodGain.gain.exponentialRampToValueAtTime(0.0008, tWood + 0.13);
    woodOsc.connect(woodGain);
    woodGain.connect(dest);
    woodOsc.start(tWood);
    woodOsc.stop(tWood + 0.14);

    // 3. Sopro suave de madeira/dobradiça na rotação
    const noiseLen = Math.floor(ctx.sampleRate * 0.14);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen);
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opening ? 480 : 390, now + 0.02);
    bp.Q.setValueAtTime(2.2, now + 0.02);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now + 0.02);
    nGain.gain.linearRampToValueAtTime(0.045, now + 0.05);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    noiseSrc.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noiseSrc.start(now + 0.02);
    noiseSrc.stop(now + 0.165);
  }

  public playWindowSlideSound(opening: boolean) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dest = this.masterGain ?? ctx.destination;

    // Deslize suave de roldana/folha no trilho de alumínio
    const dur = 0.22;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(opening ? 880 : 1340, now);
    filter.frequency.linearRampToValueAtTime(opening ? 1460 : 740, now + dur);
    filter.Q.setValueAtTime(3.6, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(now);
    src.stop(now + dur + 0.01);

    // Pequeno clique metálico de destravamento/travamento do fecho
    const clickTime = opening ? now : now + 0.18;
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'sine';
    clickOsc.frequency.setValueAtTime(opening ? 1850 : 1620, clickTime);
    clickOsc.frequency.exponentialRampToValueAtTime(980, clickTime + 0.025);
    clickGain.gain.setValueAtTime(0.001, clickTime);
    clickGain.gain.linearRampToValueAtTime(0.065, clickTime + 0.003);
    clickGain.gain.exponentialRampToValueAtTime(0.0008, clickTime + 0.028);
    clickOsc.connect(clickGain);
    clickGain.connect(dest);
    clickOsc.start(clickTime);
    clickOsc.stop(clickTime + 0.032);
  }

  public playDoorDeliveryAlertSound() {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dest = this.masterGain ?? ctx.destination;

    // 1. Campainha residencial de 2 tons (Ding-Dong)
    const notes = [
      { freq: 659.25, t: 0.0, dur: 0.24 },
      { freq: 523.25, t: 0.18, dur: 0.36 },
    ];
    for (const note of notes) {
      const t0 = now + note.t;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(note.freq, t0);
      osc2.frequency.setValueAtTime(note.freq * 2, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + note.dur);
      osc1.connect(g);
      osc2.connect(g);
      g.connect(dest);
      osc1.start(t0);
      osc2.start(t0);
      osc1.stop(t0 + note.dur + 0.02);
      osc2.stop(t0 + note.dur + 0.02);
    }

    // 2. Duas batidas suaves na porta de madeira após a campainha
    for (const knockOffset of [0.46, 0.62]) {
      const tk = now + knockOffset;
      const kOsc = ctx.createOscillator();
      const kGain = ctx.createGain();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(175, tk);
      kOsc.frequency.exponentialRampToValueAtTime(68, tk + 0.075);
      kGain.gain.setValueAtTime(0.001, tk);
      kGain.gain.linearRampToValueAtTime(0.18, tk + 0.005);
      kGain.gain.exponentialRampToValueAtTime(0.0008, tk + 0.085);
      kOsc.connect(kGain);
      kGain.connect(dest);
      kOsc.start(tk);
      kOsc.stop(tk + 0.095);
    }
  }

  /**
   * Som procedural curto de plástico grosso amassando/esfregando + queda abafada dentro do Saco de Lixo 200L.
   */
  public playTrashBagRustleSound(isTyingOrHeavy = false) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dest = this.masterGain ?? ctx.destination;

    try {
      // 1. Estalos curtos de polietileno reforçado (3 micro-transientes de papel/plástico amassado)
      const dur = isTyingOrHeavy ? 0.28 : 0.21;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const tNorm = i / len;
        const burst =
          Math.exp(-Math.pow((tNorm - 0.16) * 9.0, 2)) +
          0.85 * Math.exp(-Math.pow((tNorm - 0.45) * 10.0, 2)) +
          0.65 * Math.exp(-Math.pow((tNorm - 0.78) * 11.0, 2));
        ch[i] = (Math.random() * 2 - 1) * burst;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isTyingOrHeavy ? 1850 : 2350, now);
      bp.frequency.linearRampToValueAtTime(1450, now + dur);
      bp.Q.setValueAtTime(1.6, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(isTyingOrHeavy ? 0.22 : 0.18, now + 0.012);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      src.start(now);
      src.stop(now + dur + 0.015);

      // 2. Baque abafado do resíduo caindo no fundo do saco
      const thudTime = now + (isTyingOrHeavy ? 0.04 : 0.09);
      const osc = ctx.createOscillator();
      const tGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isTyingOrHeavy ? 105 : 128, thudTime);
      osc.frequency.exponentialRampToValueAtTime(48, thudTime + 0.085);
      tGain.gain.setValueAtTime(0.001, thudTime);
      tGain.gain.linearRampToValueAtTime(0.19, thudTime + 0.006);
      tGain.gain.exponentialRampToValueAtTime(0.0008, thudTime + 0.095);
      osc.connect(tGain);
      tGain.connect(dest);
      osc.start(thudTime);
      osc.stop(thudTime + 0.105);
    } catch {
      // ignore audio errors
    }
  }

  /**
   * Som procedural de fita adesiva rasgando + abas de papelão ondulado abrindo ao desembalar caixa (R2).
   */
  public playCardboardUnpackSound() {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dest = this.masterGain ?? ctx.destination;

    try {
      // 1. Camada 1: desenrolar/rasgo de fita adesiva (bandpass 2200–3400Hz, Q ~ 1.4, ~0.18s)
      const ripDur = 0.18;
      const noiseBuf = this.maskingTapeNoiseBuffer;
      if (noiseBuf) {
        const ripSrc = ctx.createBufferSource();
        ripSrc.buffer = noiseBuf;
        ripSrc.loop = true;
        ripSrc.playbackRate.setValueAtTime(0.94 + Math.random() * 0.14, now);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200 + Math.random() * 220, now);
        bp.frequency.exponentialRampToValueAtTime(3250 + Math.random() * 150, now + ripDur);
        bp.Q.setValueAtTime(1.4, now);
        const ripGain = ctx.createGain();
        ripGain.gain.setValueAtTime(0.001, now);
        ripGain.gain.linearRampToValueAtTime(0.25, now + 0.018);
        ripGain.gain.exponentialRampToValueAtTime(0.001, now + ripDur);
        ripSrc.connect(bp);
        bp.connect(ripGain);
        ripGain.connect(dest);
        ripSrc.onended = () => {
          try { ripSrc.disconnect(); } catch { /* ignore */ }
          try { bp.disconnect(); } catch { /* ignore */ }
          try { ripGain.disconnect(); } catch { /* ignore */ }
        };
        ripSrc.start(now, Math.random() * 1.2);
        ripSrc.stop(now + ripDur + 0.02);

        // Camada 2: alise/aderência leve (highpass ~1400Hz, ~0.08s, volume ~0.10)
        const adhSrc = ctx.createBufferSource();
        adhSrc.buffer = noiseBuf;
        adhSrc.loop = true;
        adhSrc.playbackRate.setValueAtTime(0.95 + Math.random() * 0.12, now + 0.04);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(1400, now + 0.04);
        hp.Q.setValueAtTime(0.72, now + 0.04);
        const adhGain = ctx.createGain();
        adhGain.gain.setValueAtTime(0.0005, now + 0.04);
        adhGain.gain.linearRampToValueAtTime(0.10, now + 0.055);
        adhGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.12);
        adhSrc.connect(hp);
        hp.connect(adhGain);
        adhGain.connect(dest);
        adhSrc.onended = () => {
          try { adhSrc.disconnect(); } catch { /* ignore */ }
          try { hp.disconnect(); } catch { /* ignore */ }
          try { adhGain.disconnect(); } catch { /* ignore */ }
        };
        adhSrc.start(now + 0.04, Math.random() * 1.2);
        adhSrc.stop(now + 0.135);
      }

      // 2. Baque oco das abas de papelão abrindo
      const foldTime = now + 0.14;
      const osc = ctx.createOscillator();
      const fGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, foldTime);
      osc.frequency.exponentialRampToValueAtTime(68, foldTime + 0.11);
      fGain.gain.setValueAtTime(0.001, foldTime);
      fGain.gain.linearRampToValueAtTime(0.2, foldTime + 0.01);
      fGain.gain.exponentialRampToValueAtTime(0.001, foldTime + 0.12);
      osc.connect(fGain);
      fGain.connect(dest);
      osc.start(foldTime);
      osc.stop(foldTime + 0.13);
    } catch {
      // ignore audio errors
    }
  }

  /**
   * Som procedural de descarte na Lixeira de Obra 200L (tampa + impacto oco no tambor PEAD).
   */
  public playTrashBinDropSound(isCardboard = true) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dest = this.masterGain ?? ctx.destination;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isCardboard ? 142 : 186, now);
      osc.frequency.exponentialRampToValueAtTime(54, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.18);

      // Estalo leve da tampa retornando
      const lidTime = now + 0.19;
      const lidOsc = ctx.createOscillator();
      const lidGain = ctx.createGain();
      lidOsc.type = 'triangle';
      lidOsc.frequency.setValueAtTime(240, lidTime);
      lidOsc.frequency.exponentialRampToValueAtTime(92, lidTime + 0.06);
      lidGain.gain.setValueAtTime(0.001, lidTime);
      lidGain.gain.linearRampToValueAtTime(0.11, lidTime + 0.005);
      lidGain.gain.exponentialRampToValueAtTime(0.001, lidTime + 0.07);
      lidOsc.connect(lidGain);
      lidGain.connect(dest);
      lidOsc.start(lidTime);
      lidOsc.stop(lidTime + 0.08);
    } catch {
      // ignore audio errors
    }
  }

  private lastCartTickAt = 0;

  /**
   * Pulso discreto de rolamento das rodinhas de borracha do carrinho plataforma.
   */
  public playCartRollTick(speed01 = 0.6) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastCartTickAt < 0.24) return;
    this.lastCartTickAt = now;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const dest = this.masterGain ?? ctx.destination;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(72 + speed01 * 28, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.045 + speed01 * 0.035, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // ignore audio errors
    }
  }

  private lastTapeTickAt = 0;

  /**
   * Som sutil metálico/elástico de fita métrica desenrolando conforme deslocamento no chão.
   */
  public playTapeMeasureTickSound(speed01 = 0.5) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastTapeTickAt < 0.085) return;
    this.lastTapeTickAt = now;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const dest = this.masterGain ?? ctx.destination;
    try {
      const dur = 0.028;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = 1650 + Math.min(1, Math.max(0, speed01)) * 650;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + dur);
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.032 + speed01 * 0.025, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.006);
    } catch {
      // ignore audio errors
    }
  }

  /**
   * Clique metálico ao travar o gancho inicial ou recolher a fita da Trena Manual.
   */
  public playTapeHookLockSound(locking: boolean) {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dest = this.masterGain ?? ctx.destination;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(locking ? 1480 : 2100, now);
      osc.frequency.exponentialRampToValueAtTime(locking ? 760 : 620, now + (locking ? 0.045 : 0.095));
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (locking ? 0.05 : 0.1));
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);

      if (!locking) {
        // Breve zumbido elástico de mola recolhendo
        const zip = ctx.createOscillator();
        const zg = ctx.createGain();
        zip.type = 'sawtooth';
        zip.frequency.setValueAtTime(540, now + 0.015);
        zip.frequency.exponentialRampToValueAtTime(1650, now + 0.115);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1500, now + 0.015);
        bp.Q.setValueAtTime(2.4, now + 0.015);
        zg.gain.setValueAtTime(0.0008, now + 0.015);
        zg.gain.linearRampToValueAtTime(0.045, now + 0.035);
        zg.gain.exponentialRampToValueAtTime(0.0005, now + 0.12);
        zip.connect(bp);
        bp.connect(zg);
        zg.connect(dest);
        zip.start(now + 0.015);
        zip.stop(now + 0.125);
      }
    } catch {
      // ignore audio errors
    }
  }

  /**
   * Bip eletrônico curto (~1850 Hz) ao registrar captura da Trena a Laser.
   */
  public playLaserCaptureBeepSound() {
    if (this.isEffectivelyMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dest = this.masterGain ?? ctx.destination;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1850, now);
      osc.frequency.setValueAtTime(2120, now + 0.045);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.085, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.105);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.115);
    } catch {
      // ignore audio errors
    }
  }

  /**
   * Pulso curto e seco de fita crepe desenrolando e colando (Zero-GC, Web Audio API nativa).
   * Possui cooldown interno (~180ms) para chamada segura durante arraste sem saturar canais.
   */
  public playMaskingTapeSound(intensity01 = 1) {
    if (this.isEffectivelyMuted()) return;

    if (this.getAsmrSample('tape_rip')) {
      const nowMs = performance.now();
      if (nowMs - this.lastMaskingTapeSampleMs < 280) return;
      if (this.playSampleOneShot('tape_rip', 0.62, 0.06)) {
        this.lastMaskingTapeSampleMs = nowMs;
        return;
      }
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.maskingTapeGain || !this.maskingTapeFilter) return;

    const now = ctx.currentTime;
    if (now - this.lastMaskingTapeAt < 0.18) return;
    this.lastMaskingTapeAt = now;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const level = Number.isFinite(intensity01)
      ? Math.max(0.25, Math.min(1, intensity01))
      : 1;
    const dur = 0.14 + Math.random() * 0.08; // 0.14s–0.22s
    const peakGain = (0.22 + Math.random() * 0.06) * level; // 0.22–0.28
    const startFreq = 2200 + Math.random() * 320;
    const midFreq = Math.min(3400, startFreq + 520 + Math.random() * 420);
    const endFreq = 2350 + Math.random() * 350;

    try {
      if (this.maskingTapeNoiseSource) {
        const rate = 0.92 + Math.random() * 0.16;
        this.maskingTapeNoiseSource.playbackRate.setValueAtTime(rate, now);
      }

      // Camada 1: desenrolar/rasgo de papel adesivo (bandpass 2200–3400Hz, Q ~ 1.4)
      const filterFreq = this.maskingTapeFilter.frequency;
      this.safeCancelAndHold(filterFreq, now);
      filterFreq.setValueAtTime(startFreq, now);
      filterFreq.exponentialRampToValueAtTime(midFreq, now + dur * 0.52);
      filterFreq.exponentialRampToValueAtTime(endFreq, now + dur);
      this.maskingTapeFilter.Q.setValueAtTime(1.35 + Math.random() * 0.18, now);

      if (this.maskingTapeFrictionLfo) {
        this.maskingTapeFrictionLfo.frequency.setValueAtTime(28 + Math.random() * 16, now);
      }

      const gainParam = this.maskingTapeGain.gain;
      this.safeCancelAndHold(gainParam, now);
      gainParam.setValueAtTime(Math.max(0.0001, gainParam.value), now);
      gainParam.linearRampToValueAtTime(peakGain, now + 0.016);
      gainParam.exponentialRampToValueAtTime(0.0001, now + dur);

      // Camada 2: alise/aderência no rodapé (highpass ~1400Hz, ~0.08s, volume ~0.10)
      if (this.maskingTapeAdhesionFilter && this.maskingTapeAdhesionGain) {
        const adhesionStart = now + 0.035;
        const adhesionDur = 0.08;
        this.maskingTapeAdhesionFilter.frequency.setValueAtTime(1320 + Math.random() * 180, adhesionStart);
        const adhGain = this.maskingTapeAdhesionGain.gain;
        this.safeCancelAndHold(adhGain, now);
        adhGain.setValueAtTime(Math.max(0.0001, adhGain.value), now);
        adhGain.setValueAtTime(0.0001, adhesionStart);
        adhGain.linearRampToValueAtTime(0.10 * level, adhesionStart + 0.014);
        adhGain.exponentialRampToValueAtTime(0.0001, adhesionStart + adhesionDur);
      }
    } catch {
      // ignore audio errors
    }
  }

  private ensureCityAmbientNodes(): GainNode | null {
    if (this.cityAmbientGain) return this.cityAmbientGain;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;

    try {
      // Buffer longo (~4s) de ruído rosa/marrom suave sem cortes perceptíveis para brisa + cidade distante
      const durationSec = 4.0;
      const sampleCount = Math.floor(ctx.sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.015) * 0.52;
      }
      // Crossfade suave nas pontas do buffer para loop totalmente sem clique
      const fadeSamples = Math.min(2048, Math.floor(sampleCount * 0.05));
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const idxEnd = sampleCount - fadeSamples + i;
        data[idxEnd] = data[idxEnd] * (1 - t) + data[i] * t;
      }

      const cityGain = ctx.createGain();
      cityGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      // Camada 1: movimento urbano distante (grave/médio-grave macio ~220Hz com respiração lenta)
      const trafficSrc = ctx.createBufferSource();
      trafficSrc.buffer = buffer;
      trafficSrc.loop = true;

      const trafficFilter = ctx.createBiquadFilter();
      trafficFilter.type = 'lowpass';
      trafficFilter.frequency.setValueAtTime(220, ctx.currentTime);
      trafficFilter.Q.setValueAtTime(0.7, ctx.currentTime);

      const trafficLfo = ctx.createOscillator();
      trafficLfo.type = 'sine';
      trafficLfo.frequency.setValueAtTime(0.09, ctx.currentTime);
      const trafficLfoGain = ctx.createGain();
      trafficLfoGain.gain.setValueAtTime(55, ctx.currentTime);
      trafficLfo.connect(trafficLfoGain);
      trafficLfoGain.connect(trafficFilter.frequency);

      const trafficMix = ctx.createGain();
      trafficMix.gain.setValueAtTime(0.72, ctx.currentTime);

      trafficSrc.connect(trafficFilter);
      trafficFilter.connect(trafficMix);
      trafficMix.connect(cityGain);

      // Camada 2: brisa leve na janela aberta (bandpass arejado ~560Hz com ondulação suave)
      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = buffer;
      breezeSrc.loop = true;

      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'bandpass';
      breezeFilter.frequency.setValueAtTime(560, ctx.currentTime);
      breezeFilter.Q.setValueAtTime(1.35, ctx.currentTime);

      const breezeLfo = ctx.createOscillator();
      breezeLfo.type = 'sine';
      breezeLfo.frequency.setValueAtTime(0.14, ctx.currentTime);
      const breezeLfoGain = ctx.createGain();
      breezeLfoGain.gain.setValueAtTime(0.14, ctx.currentTime);

      const breezeMix = ctx.createGain();
      breezeMix.gain.setValueAtTime(0.32, ctx.currentTime);
      breezeLfo.connect(breezeLfoGain);
      breezeLfoGain.connect(breezeMix.gain);

      breezeSrc.connect(breezeFilter);
      breezeFilter.connect(breezeMix);
      breezeMix.connect(cityGain);

      cityGain.connect(this.masterGain);

      const now = ctx.currentTime;
      trafficSrc.start(now);
      trafficLfo.start(now);
      breezeSrc.start(now + 0.35);
      breezeLfo.start(now);

      this.cityAmbientGain = cityGain;
      return cityGain;
    } catch {
      return null;
    }
  }

  private playDistantBirdChirp() {
    if (
      !this.cityAmbientActive ||
      this.cityAmbientSuppressed ||
      this.cityAmbientNight ||
      this.cityAmbientOpen01 < 0.15 ||
      this.isEffectivelyMuted()
    ) {
      return;
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.masterGain) return;

    try {
      const now = ctx.currentTime;
      const baseFreq = 2650 + Math.random() * 950;
      const notesCount = Math.random() < 0.6 ? 2 : 3;
      const peakGain = 0.011 * Math.min(1, this.cityAmbientOpen01);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4200, now);
      lp.connect(this.masterGain);

      for (let i = 0; i < notesCount; i++) {
        const start = now + i * (0.11 + Math.random() * 0.05);
        const dur = 0.075 + Math.random() * 0.035;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * (0.94 + i * 0.08), start);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.16 + i * 0.06), start + dur * 0.55);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.98, start + dur);

        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peakGain, start + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(g);
        g.connect(lp);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      }
    } catch {
      // ignore subtle chirp errors
    }
  }

  private scheduleNextBirdChirp() {
    if (typeof window === 'undefined') return;
    if (this.cityBirdTimerId !== null) {
      window.clearTimeout(this.cityBirdTimerId);
      this.cityBirdTimerId = null;
    }
    if (
      !this.cityAmbientActive ||
      this.cityAmbientSuppressed ||
      this.cityAmbientNight ||
      this.cityAmbientOpen01 < 0.15 ||
      this.isEffectivelyMuted()
    ) {
      return;
    }
    const delayMs = 4600 + Math.random() * 5200;
    this.cityBirdTimerId = window.setTimeout(() => {
      this.cityBirdTimerId = null;
      this.playDistantBirdChirp();
      this.scheduleNextBirdChirp();
    }, delayMs);
  }

  /**
   * Atualiza continuamente o som ambiente urbano leve vinculado à abertura da janela.
   * Atenua/pausa suavemente ao fechar a janela, abrir pausa/modais ou ativar mudo.
   */
  public updateWindowCityAmbient(
    windowOpen01: number,
    isNightMode: boolean,
    isPausedOrModal: boolean
  ) {
    const clampedOpen = Math.max(0, Math.min(1, windowOpen01));
    const muted = this.isEffectivelyMuted();
    const shouldBeAudible = !muted && !isPausedOrModal && clampedOpen > 0.015;

    this.cityAmbientOpen01 = clampedOpen;
    this.cityAmbientNight = isNightMode;
    this.cityAmbientSuppressed = isPausedOrModal;

    // Volume intencionalmente bem baixo (~0.048 máx) para ficar agradável sem competir com trilha ou ferramentas
    const targetGain = shouldBeAudible
      ? 0.048 * clampedOpen * (isNightMode ? 0.58 : 1.0)
      : 0.0001;

    if (
      !shouldBeAudible &&
      !this.cityAmbientGain &&
      Math.abs(targetGain - this.lastCityAmbientTarget) < 0.0005
    ) {
      return;
    }

    if (shouldBeAudible && !this.cityAmbientGain) {
      // Só inicializa nós se o contexto de áudio já existir ou puder ser aberto
      this.ensureCityAmbientNodes();
    }

    if (this.cityAmbientGain && this.ctx) {
      if (shouldBeAudible && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (Math.abs(targetGain - this.lastCityAmbientTarget) > 0.0012) {
        this.lastCityAmbientTarget = targetGain;
        const now = this.ctx.currentTime;
        const timeConst = shouldBeAudible ? 0.28 : 0.18;
        this.cityAmbientGain.gain.setTargetAtTime(targetGain, now, timeConst);
      }
    }

    const wasActive = this.cityAmbientActive;
    this.cityAmbientActive = shouldBeAudible;

    if (shouldBeAudible && !isNightMode && clampedOpen > 0.15) {
      if (!wasActive || this.cityBirdTimerId === null) {
        this.scheduleNextBirdChirp();
      }
    } else if (this.cityBirdTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.cityBirdTimerId);
      this.cityBirdTimerId = null;
    }
  }

  public stopWindowCityAmbient() {
    this.cityAmbientActive = false;
    this.cityAmbientOpen01 = 0;
    this.lastCityAmbientTarget = 0.0001;
    if (this.cityBirdTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.cityBirdTimerId);
      this.cityBirdTimerId = null;
    }
    if (this.cityAmbientGain && this.ctx) {
      this.cityAmbientGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
    }
  }

  public stopAll() {
    this.currentToolState = 'none';
    this.vacuumProceduralAudible = false;
    this.blowerProceduralAudible = false;
    this.isSanderAudioActive = false;
    this.isPressureWasherAudioActive = false;
    // #region Sprint C2 - Parada limpa com fade-out suave e limpeza de timer
    this.stopSopradorBubbleTimer();
    this.stopAllAsmrSampleLoops();
    // #endregion
    this.setJobsiteRadioPlaying(false);
    this.stopWindowCityAmbient();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.aspiradorGain?.gain.setTargetAtTime(0.0001, now, 0.04);
    this.sopradorGain?.gain.setTargetAtTime(0.0001, now, 0.065);
    this.sanderGain?.gain.setTargetAtTime(0.0001, now, 0.065);
    if (this.resinPourGain) {
      this.safeCancelAndHold(this.resinPourGain.gain, now);
      this.resinPourGain.gain.setTargetAtTime(0.0001, now, 0.065);
    }
    this.pressureWasherGain?.gain.setTargetAtTime(0.0001, now, 0.035);
    this.radioGain?.gain.setTargetAtTime(0.0001, now, 0.04);
    if (this.maskingTapeGain) {
      this.safeCancelAndHold(this.maskingTapeGain.gain, now);
      this.maskingTapeGain.gain.setTargetAtTime(0.0001, now, 0.025);
    }
    if (this.maskingTapeAdhesionGain) {
      this.safeCancelAndHold(this.maskingTapeAdhesionGain.gain, now);
      this.maskingTapeAdhesionGain.gain.setTargetAtTime(0.0001, now, 0.025);
    }
    this.silenceResinScraping();
  }
}

export const toolSfx = new ToolSfxManager();

export function playPlasticBumpSound(intensity01 = 0.65, isHollowBucket = true): void {
  toolSfx.playPlasticBumpSound(intensity01, isHollowBucket);
}

export function playDoorToggleSound(opening: boolean): void {
  toolSfx.playDoorToggleSound(opening);
}

export function playWindowSlideSound(opening: boolean): void {
  toolSfx.playWindowSlideSound(opening);
}

export function playDoorDeliveryAlertSound(): void {
  toolSfx.playDoorDeliveryAlertSound();
}

export function playTrashBagRustleSound(isTyingOrHeavy = false): void {
  toolSfx.playTrashBagRustleSound(isTyingOrHeavy);
}

export function playCardboardUnpackSound(): void {
  toolSfx.playCardboardUnpackSound();
}

export function playTrashBinDropSound(isCardboard = true): void {
  toolSfx.playTrashBinDropSound(isCardboard);
}

export function playTapeMeasureTickSound(speed01 = 0.5): void {
  toolSfx.playTapeMeasureTickSound(speed01);
}

export function playTapeHookLockSound(locking: boolean): void {
  toolSfx.playTapeHookLockSound(locking);
}

export function playLaserCaptureBeepSound(): void {
  toolSfx.playLaserCaptureBeepSound();
}

export function playMaskingTapeSound(intensity01 = 1): void {
  toolSfx.playMaskingTapeSound(intensity01);
}
