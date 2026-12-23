import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FastForward,
  MessageCircle,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGamepadMenuNavigation } from '../utils/useGamepadMenuNavigation';

export const PROLOGUE_SCENE_IMAGE_PATHS: readonly string[] = [
  '/assets/cena1.jpg',
  '/assets/cena2.jpg',
  '/assets/cena3.jpg',
  '/assets/cena4.jpg',
];

export interface CampaignPrologueModalProps {
  onComplete: () => void;
  onSkip: () => void;
  /** Permite sobrescrever ou injetar URLs das 4 imagens cinematográficas das cenas do prólogo */
  sceneImages?: ReadonlyArray<string | null | undefined>;
}

type PrologueSfxType = 'page' | 'tape' | 'shine' | 'whatsapp';

interface PrologueScene {
  id: string;
  badge: string;
  title: string;
  narration: string;
  goalBanner: string;
  accentHex: string;
  defaultImagePath: string;
  imageAlt: string;
  imageObjectPosition: string;
  sfx: PrologueSfxType;
  resolveImage: (sceneImages?: ReadonlyArray<string | null | undefined>) => string;
}

const PROLOGUE_SCENES: PrologueScene[] = [
  {
    id: 'scene_1',
    badge: 'CENA 01 • FIM DE MÊS NO APERTO',
    title: 'Chega de ralar pros outros e fechar no vermelho.',
    narration:
      'Depois de anos trabalhando como ajudante e vendo o dinheiro sumir nos boletos, o Paulão tomou uma decisão: abrir o próprio negócio aplicando porcelanato líquido no bairro.',
    goalBanner:
      '🎯 Objetivo da carreira: começar do zero e virar referência na cidade, obra por obra.',
    accentHex: '#f59e0b',
    defaultImagePath: '/assets/cena1.jpg',
    imageAlt:
      'Cena 1 do prólogo: Paulão pensativo na bancada planejando o próprio negócio de porcelanato líquido',
    imageObjectPosition: 'center 65%',
    sfx: 'page',
    resolveImage: (sceneImages) => sceneImages?.[0] ?? '/assets/cena1.jpg',
  },
  {
    id: 'scene_2',
    badge: 'CENA 02 • O BÁSICO BEM FEITO',
    title: 'Ferramenta simples na mão, capricho de mestre.',
    narration:
      'Ainda falta grana para equipamentos de ponta. Na maleta só tem uma trena manual amarela, uma balança 2:1 emprestada, lona preta e muita disposição para não errar um milímetro.',
    goalBanner:
      '💰 Evolução: use o lucro de cada serviço para comprar Trena a Laser e kits profissionais.',
    accentHex: '#eab308',
    defaultImagePath: '/assets/cena2.jpg',
    imageAlt:
      'Cena 2 do prólogo: Paulão organizando a trena manual amarela, balança 2:1 e lona preta na maleta',
    imageObjectPosition: 'center 65%',
    sfx: 'tape',
    resolveImage: (sceneImages) => sceneImages?.[1] ?? '/assets/cena2.jpg',
  },
  {
    id: 'scene_3',
    badge: 'CENA 03 • A VISÃO DO NEGÓCIO',
    title: 'Piso espelhado não aceita amadorismo.',
    narration:
      'Para cobrar bem e ganhar fama no boca a boca, cada detalhe conta: medir a área sem desperdício, acertar a mistura exata da resina e fechar tudo contra poeira antes de despejar.',
    goalBanner:
      '⭐ Reputação: entregas impecáveis rendem bônus em dinheiro e clientes maiores.',
    accentHex: '#38bdf8',
    defaultImagePath: '/assets/cena3.jpg',
    imageAlt:
      'Cena 3 do prólogo: sala residencial com piso de porcelanato líquido espelhado impecável',
    imageObjectPosition: 'center 25%',
    sfx: 'shine',
    resolveImage: (sceneImages) => sceneImages?.[2] ?? '/assets/cena3.jpg',
  },
  {
    id: 'scene_4',
    badge: 'CENA 04 • A PRIMEIRA CHANCE',
    title: 'Opa! O celular já tá vibrando na bancada!',
    narration:
      'A notícia correu rápido: a Dona Marta, duas ruas acima, precisa salvar o piso da sala ainda esta semana. É a sua chance de mostrar serviço e embolsar o primeiro pagamento!',
    goalBanner:
      'Primeiro serviço: Sala da Dona Marta • R$ 1.200 + bônus de qualidade.',
    accentHex: '#10b981',
    defaultImagePath: '/assets/cena4.jpg',
    imageAlt:
      'Cena 4 do prólogo: Paulão recebe a primeira mensagem de cliente pelo celular na bancada',
    imageObjectPosition: 'center 55%',
    sfx: 'whatsapp',
    resolveImage: (sceneImages) => sceneImages?.[3] ?? '/assets/cena4.jpg',
  },
];

/** Perfil harmônico, de filtragem e de textura rítmica da trilha por cena */
interface SceneBgmProfile {
  name: string;
  filterCutoff: number;
  filterQ: number;
  chords: readonly (readonly number[])[];
  melodyNotes: readonly number[];
  cycleDuration: number;
  pulseType: 'introspective' | 'tick' | 'shimmer' | 'warm';
  pulseInterval: number;
}

const BGM_PROFILES: readonly SceneBgmProfile[] = [
  // Cena 0: Fim de mês no aperto (Dm9 / Bbmaj7 introspectivo e contido, passa-baixa suave)
  {
    name: 'Cena 0 - Apertos e Boletos',
    filterCutoff: 640,
    filterQ: 0.95,
    chords: [
      [73.42, 110.0, 174.61, 329.63], // D2, A2, F3, E4 (Dm9)
      [58.27, 87.31, 146.83, 220.0], // Bb1, F2, D3, A3 (Bbmaj7)
    ],
    melodyNotes: [293.66, 349.23, 440.0, 523.25, 349.23, 293.66], // D4, F4, A4, C5
    cycleDuration: 4.6,
    pulseType: 'introspective',
    pulseInterval: 1.45,
  },
  // Cena 1: O básico bem feito (quintas/oitavas limpas, foco e pulso discreto de ofício)
  {
    name: 'Cena 1 - Foco no Ofício',
    filterCutoff: 860,
    filterQ: 0.85,
    chords: [
      [73.42, 110.0, 146.83, 220.0], // D2, A2, D3, A3 (oitavas e quintas puras)
      [73.42, 110.0, 164.81, 220.0], // D2, A2, E3, A3 (quinta concentrada)
    ],
    melodyNotes: [293.66, 440.0, 587.33, 440.0, 329.63, 440.0], // D4, A4, D5, E4
    cycleDuration: 4.8,
    pulseType: 'tick',
    pulseInterval: 0.72,
  },
  // Cena 2: A visão do negócio (piso espelhado, abertura brilhante e ascendente Fmaj7 / G6)
  {
    name: 'Cena 2 - Brilho do Epóxi',
    filterCutoff: 1650,
    filterQ: 1.25,
    chords: [
      [87.31, 130.81, 220.0, 329.63], // F2, C3, A3, E4 (Fmaj7 aberto)
      [98.0, 146.83, 246.94, 392.0], // G2, D3, B3, G4 (G6 ascendente)
    ],
    melodyNotes: [523.25, 659.25, 783.99, 880.0, 1046.5, 1318.5], // C5, E5, G5, A5, C6, E6
    cycleDuration: 4.2,
    pulseType: 'shimmer',
    pulseInterval: 1.15,
  },
  // Cena 3: A primeira chance (proposta Dona Marta, acolhedor e otimista Cmaj9 / Fadd9)
  {
    name: 'Cena 3 - Otimismo Dona Marta',
    filterCutoff: 1380,
    filterQ: 1.0,
    chords: [
      [65.41, 98.0, 164.81, 246.94], // C2, G2, E3, B3 (Cmaj9 acolhedor)
      [87.31, 130.81, 174.61, 261.63], // F2, C3, F3, C4 (Fadd9 resolução)
    ],
    melodyNotes: [261.63, 329.63, 392.0, 523.25, 587.33, 659.25], // C4, E4, G4, C5, D5, E5
    cycleDuration: 4.4,
    pulseType: 'warm',
    pulseInterval: 1.25,
  },
];

const BGM_BASE_VOLUME = 0;

interface BgmVoicePair {
  primaryOsc: OscillatorNode;
  unisonOsc: OscillatorNode;
  gain: GainNode;
}

export const CampaignPrologueModal: React.FC<CampaignPrologueModalProps> = ({
  onComplete,
  onSkip,
  sceneImages,
}) => {
  const [currentScene, setCurrentScene] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [failedImageKeys, setFailedImageKeys] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  // Web Audio Context & Node Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isDisposedRef = useRef(false);
  const isMutedRef = useRef(isMuted);
  const currentSceneRef = useRef(currentScene);
  const bgmCompressorRef = useRef<DynamicsCompressorNode | null>(null);
  const bgmMasterGainRef = useRef<GainNode | null>(null);
  const bgmFilterRef = useRef<BiquadFilterNode | null>(null);
  const bgmVoicesRef = useRef<BgmVoicePair[]>([]);
  const activeTransientOscsRef = useRef<Set<OscillatorNode>>(new Set());
  const bgmIntervalRef = useRef<number | null>(null);
  const cleanupTimeoutsRef = useRef<Set<number>>(new Set());
  const chordCycleIndexRef = useRef<number>(0);
  const nextChordTimeRef = useRef<number>(0);
  const nextPulseTimeRef = useRef<number>(0);
  const pulseStepRef = useRef<number>(0);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    currentSceneRef.current = currentScene;
  }, [currentScene]);

  const isFirstScene = currentScene <= 0;
  const isLastScene = currentScene >= PROLOGUE_SCENES.length - 1;
  const activeScene = PROLOGUE_SCENES[currentScene];
  const resolvedImageSrc = activeScene.resolveImage(sceneImages);
  const showCinematicImage = Boolean(resolvedImageSrc) && !failedImageKeys[resolvedImageSrc];

  /** Sintetiza nota de piano/harpa suave com envelope ADSR e par em uníssono levemente desafinado */
  const triggerMelodicAdsrNote = useCallback(
    (
      ctx: AudioContext,
      dest: AudioNode,
      freq: number,
      now: number,
      options: {
        peakGain: number;
        attackSec: number;
        decaySec: number;
        sustainRatio: number;
        releaseSec: number;
        detuneCents?: number;
        primaryType?: OscillatorType;
      }
    ) => {
      try {
        const {
          peakGain,
          attackSec,
          decaySec,
          sustainRatio,
          releaseSec,
          detuneCents = 4.5,
          primaryType = 'triangle',
        } = options;
        const totalDuration = attackSec + decaySec + releaseSec;
        const sustainGain = Math.max(0.0002, peakGain * sustainRatio);

        const noteGain = ctx.createGain();
        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
        noteGain.gain.exponentialRampToValueAtTime(sustainGain, now + attackSec + decaySec);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDuration);

        const noteFilter = ctx.createBiquadFilter();
        noteFilter.type = 'lowpass';
        noteFilter.frequency.setValueAtTime(Math.min(3600, freq * 3.4), now);
        noteFilter.frequency.exponentialRampToValueAtTime(
          Math.max(260, freq * 1.35),
          now + totalDuration
        );

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = primaryType;
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq, now);
        osc1.detune.setValueAtTime(-detuneCents, now);
        osc2.detune.setValueAtTime(detuneCents, now);

        osc1.connect(noteFilter);
        osc2.connect(noteFilter);
        noteFilter.connect(noteGain);
        noteGain.connect(dest);

        activeTransientOscsRef.current.add(osc1);
        activeTransientOscsRef.current.add(osc2);

        const cleanupNode = () => {
          activeTransientOscsRef.current.delete(osc1);
          activeTransientOscsRef.current.delete(osc2);
          try {
            osc1.disconnect();
            osc2.disconnect();
            noteFilter.disconnect();
            noteGain.disconnect();
          } catch {}
        };
        osc1.onended = cleanupNode;

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + totalDuration + 0.02);
        osc2.stop(now + totalDuration + 0.02);
      } catch {
        // Ignora falha pontual de nota
      }
    },
    []
  );

  /** Dispara notas de piano/harpa com ADSR suave e texturas procedurais por cena */
  const triggerScenePulse = useCallback(
    (profile: SceneBgmProfile, now: number) => {
      if (
        isDisposedRef.current ||
        isMutedRef.current ||
        !audioCtxRef.current ||
        !bgmMasterGainRef.current
      ) {
        return;
      }
      const ctx = audioCtxRef.current;
      const dest = bgmMasterGainRef.current;
      const step = pulseStepRef.current;
      const noteFreq = profile.melodyNotes[step % profile.melodyNotes.length] ?? 329.63;

      try {
        if (profile.pulseType === 'introspective') {
          // Cena 0: Piano/harpa introspectivo e contido (Dm9 / Bbmaj7)
          triggerMelodicAdsrNote(ctx, dest, noteFreq, now, {
            peakGain: 0.14,
            attackSec: 0.045,
            decaySec: 0.35,
            sustainRatio: 0.38,
            releaseSec: 0.85,
            detuneCents: 3.5,
            primaryType: 'triangle',
          });
        } else if (profile.pulseType === 'tick') {
          // Cena 1: Pulso discreto de ofício + nota harmônica em quintas/oitavas a cada 2 pulsos
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(82, now + 0.055);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
          osc.connect(gain);
          gain.connect(dest);
          activeTransientOscsRef.current.add(osc);
          osc.onended = () => {
            activeTransientOscsRef.current.delete(osc);
            try {
              osc.disconnect();
              gain.disconnect();
            } catch {}
          };
          osc.start(now);
          osc.stop(now + 0.06);

          if (step % 2 === 0) {
            triggerMelodicAdsrNote(ctx, dest, noteFreq, now + 0.02, {
              peakGain: 0.14,
              attackSec: 0.03,
              decaySec: 0.28,
              sustainRatio: 0.35,
              releaseSec: 0.62,
              detuneCents: 4.0,
              primaryType: 'triangle',
            });
          }
        } else if (profile.pulseType === 'shimmer') {
          // Cena 2: Harpa cristalina ascendente (Fmaj7 / G6) no piso espelhado
          triggerMelodicAdsrNote(ctx, dest, noteFreq, now, {
            peakGain: 0.15,
            attackSec: 0.022,
            decaySec: 0.32,
            sustainRatio: 0.42,
            releaseSec: 0.78,
            detuneCents: 5.5,
            primaryType: 'sine',
          });
          triggerMelodicAdsrNote(ctx, dest, noteFreq * 0.5, now + 0.06, {
            peakGain: 0.09,
            attackSec: 0.035,
            decaySec: 0.26,
            sustainRatio: 0.35,
            releaseSec: 0.65,
            detuneCents: 4.0,
            primaryType: 'triangle',
          });
        } else if (profile.pulseType === 'warm') {
          // Cena 3: Piano/harpa acolhedor e otimista (Cmaj9 / Fadd9)
          triggerMelodicAdsrNote(ctx, dest, noteFreq, now, {
            peakGain: 0.16,
            attackSec: 0.028,
            decaySec: 0.34,
            sustainRatio: 0.44,
            releaseSec: 0.82,
            detuneCents: 5.0,
            primaryType: 'triangle',
          });
        }
      } catch {
        // Ignora falhas em audio nodes pontuais
      }
    },
    [triggerMelodicAdsrNote]
  );

  const getOrCreateAudioContext = useCallback((): AudioContext | null => {
    if (isDisposedRef.current) return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  /** Inicializa o sintetizador procedural de música ambiente com compressor e vozes em uníssono */
  const startBgm = useCallback(() => {
    if (isDisposedRef.current) return;
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    // Se a árvore de BGM já existe, apenas garante que o ganho e os timers estejam sincronizados
    if (bgmMasterGainRef.current && bgmFilterRef.current) {
      if (ctx.state === 'running' && !isMutedRef.current) {
        try {
          const now = ctx.currentTime;
          bgmMasterGainRef.current.gain.cancelScheduledValues(now);
          bgmMasterGainRef.current.gain.setValueAtTime(
            Math.max(0.0001, bgmMasterGainRef.current.gain.value),
            now
          );
          bgmMasterGainRef.current.gain.linearRampToValueAtTime(BGM_BASE_VOLUME, now + 0.2);
          if (nextPulseTimeRef.current < now) {
            nextPulseTimeRef.current = now + 0.05;
          }
          if (nextChordTimeRef.current < now) {
            const activeProf = BGM_PROFILES[currentSceneRef.current] ?? BGM_PROFILES[0];
            nextChordTimeRef.current = now + activeProf.cycleDuration;
          }
        } catch {}
      }
      return;
    }

    try {
      const sceneIdx = currentSceneRef.current;
      const profile = BGM_PROFILES[sceneIdx] ?? BGM_PROFILES[0];
      const now = ctx.currentTime;

      // Compressor leve / limitador suave para evitar clipagem mantendo volume claro e presente
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, now);
      compressor.knee.setValueAtTime(22, now);
      compressor.ratio.setValueAtTime(4, now);
      compressor.attack.setValueAtTime(0.008, now);
      compressor.release.setValueAtTime(0.22, now);
      compressor.connect(ctx.destination);
      bgmCompressorRef.current = compressor;

      // Master BGM Gain (0.20) com rampa curta (0.25s) livre de estalos
      const masterGain = ctx.createGain();
      const targetVol = isMutedRef.current ? 0.0001 : BGM_BASE_VOLUME;
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(targetVol, now + 0.25);
      masterGain.connect(compressor);
      bgmMasterGainRef.current = masterGain;

      // Master Biquad Filter (passa-baixa modulado por cena)
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(profile.filterCutoff, now);
      filter.Q.setValueAtTime(profile.filterQ, now);
      filter.connect(masterGain);
      bgmFilterRef.current = filter;

      // 4 vozes de pad em uníssono levemente desafinado (triangle + sine) para timbre encorpado e audível
      const initialChord = profile.chords[0];
      const voiceGains = [0.23, 0.19, 0.16, 0.14];
      const detuneSpreadCents = [3.5, 4.5, 5.5, 6.0];

      const newVoices: BgmVoicePair[] = [];
      for (let i = 0; i < 4; i++) {
        const primaryOsc = ctx.createOscillator();
        const unisonOsc = ctx.createOscillator();
        const gain = ctx.createGain();

        primaryOsc.type = i < 2 ? 'triangle' : 'sine';
        unisonOsc.type = i < 2 ? 'sine' : 'triangle';

        const freq = initialChord[i] ?? 220;
        primaryOsc.frequency.setValueAtTime(freq, now);
        unisonOsc.frequency.setValueAtTime(freq, now);
        primaryOsc.detune.setValueAtTime(-detuneSpreadCents[i], now);
        unisonOsc.detune.setValueAtTime(detuneSpreadCents[i], now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(voiceGains[i], now + 0.25);

        primaryOsc.connect(gain);
        unisonOsc.connect(gain);
        gain.connect(filter);

        primaryOsc.start(now);
        unisonOsc.start(now);

        newVoices.push({ primaryOsc, unisonOsc, gain });
      }
      bgmVoicesRef.current = newVoices;

      // Schedulers iniciais (dispara a primeira nota melódica logo no início)
      chordCycleIndexRef.current = 0;
      nextChordTimeRef.current = now + profile.cycleDuration;
      nextPulseTimeRef.current = now + 0.08;

      if (ctx.state === 'running' && !isMutedRef.current) {
        triggerScenePulse(profile, now + 0.04);
        nextPulseTimeRef.current = now + profile.pulseInterval;
      }

      // Loop de agendamento Web Audio leve e pontual (100ms)
      if (bgmIntervalRef.current !== null) {
        window.clearInterval(bgmIntervalRef.current);
      }
      bgmIntervalRef.current = window.setInterval(() => {
        if (
          isDisposedRef.current ||
          !audioCtxRef.current ||
          audioCtxRef.current.state !== 'running' ||
          isMutedRef.current
        ) {
          return;
        }
        const t = audioCtxRef.current.currentTime;
        const activeProf = BGM_PROFILES[currentSceneRef.current] ?? BGM_PROFILES[0];

        // Alternância harmônica suave dentro da cena
        if (t >= nextChordTimeRef.current) {
          chordCycleIndexRef.current =
            (chordCycleIndexRef.current + 1) % activeProf.chords.length;
          const chord = activeProf.chords[chordCycleIndexRef.current];
          bgmVoicesRef.current.forEach((voice, idx) => {
            const targetFreq = Math.max(20, chord[idx] ?? 220);
            voice.primaryOsc.frequency.cancelScheduledValues(t);
            voice.primaryOsc.frequency.setValueAtTime(voice.primaryOsc.frequency.value, t);
            voice.primaryOsc.frequency.exponentialRampToValueAtTime(targetFreq, t + 0.32);

            voice.unisonOsc.frequency.cancelScheduledValues(t);
            voice.unisonOsc.frequency.setValueAtTime(voice.unisonOsc.frequency.value, t);
            voice.unisonOsc.frequency.exponentialRampToValueAtTime(targetFreq, t + 0.32);
          });
          nextChordTimeRef.current = t + activeProf.cycleDuration;
        }

        // Notas de piano/harpa ADSR e pulso procedural da cena
        if (t >= nextPulseTimeRef.current) {
          pulseStepRef.current += 1;
          triggerScenePulse(activeProf, t);
          nextPulseTimeRef.current = t + activeProf.pulseInterval;
        }
      }, 100);
    } catch {
      // Ignora falhas de inicialização em browsers restritivos
    }
  }, [getOrCreateAudioContext, triggerScenePulse]);

  /** Desbloqueia o AudioContext no primeiro gesto do usuário e inicia a trilha imediatamente sem exigir 2 cliques */
  const unlockAndResumeBgm = useCallback(async () => {
    if (isDisposedRef.current) return;
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    startBgm();

    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }

    if (!isDisposedRef.current && ctx.state === 'running') {
      startBgm();
      const activeProf = BGM_PROFILES[currentSceneRef.current] ?? BGM_PROFILES[0];
      const now = ctx.currentTime;
      if (!isMutedRef.current && nextPulseTimeRef.current <= now + 0.1) {
        pulseStepRef.current += 1;
        triggerScenePulse(activeProf, now + 0.02);
        nextPulseTimeRef.current = now + activeProf.pulseInterval;
      }
    }
  }, [getOrCreateAudioContext, startBgm, triggerScenePulse]);

  /** Transiciona suavemente a trilha para o perfil emocional da nova cena */
  const transitionBgmToScene = useCallback(
    (sceneIdx: number) => {
      currentSceneRef.current = sceneIdx;
      if (!bgmMasterGainRef.current || !bgmFilterRef.current || !audioCtxRef.current) {
        void unlockAndResumeBgm();
        return;
      }

      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      try {
        const profile = BGM_PROFILES[sceneIdx] ?? BGM_PROFILES[0];
        const now = ctx.currentTime;

        // Filtro passa-baixa: rampa curta e suave de 0.3s sem estalos
        const filter = bgmFilterRef.current;
        filter.frequency.cancelScheduledValues(now);
        filter.frequency.setValueAtTime(Math.max(80, filter.frequency.value), now);
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(80, profile.filterCutoff),
          now + 0.3
        );

        filter.Q.cancelScheduledValues(now);
        filter.Q.setValueAtTime(filter.Q.value, now);
        filter.Q.linearRampToValueAtTime(profile.filterQ, now + 0.3);

        // Acordes: portamento suave de 0.28s nas vozes em uníssono
        chordCycleIndexRef.current = 0;
        const chord = profile.chords[0];
        bgmVoicesRef.current.forEach((voice, idx) => {
          const targetFreq = Math.max(20, chord[idx] ?? 220);
          voice.primaryOsc.frequency.cancelScheduledValues(now);
          voice.primaryOsc.frequency.setValueAtTime(voice.primaryOsc.frequency.value, now);
          voice.primaryOsc.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.28);

          voice.unisonOsc.frequency.cancelScheduledValues(now);
          voice.unisonOsc.frequency.setValueAtTime(voice.unisonOsc.frequency.value, now);
          voice.unisonOsc.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.28);
        });

        nextChordTimeRef.current = now + profile.cycleDuration;
        nextPulseTimeRef.current = now + 0.18;
        if (ctx.state === 'running' && !isMutedRef.current) {
          pulseStepRef.current += 1;
          triggerScenePulse(profile, now + 0.12);
          nextPulseTimeRef.current = now + profile.pulseInterval;
        }
      } catch {
        // Ignora falhas de rampa
      }
    },
    [triggerScenePulse, unlockAndResumeBgm]
  );

  /** Finaliza, desconecta todos os osciladores/nós, limpa timers e fecha o AudioContext com segurança */
  const stopAndCleanBgm = useCallback((closeContext = false) => {
    if (bgmIntervalRef.current !== null) {
      window.clearInterval(bgmIntervalRef.current);
      bgmIntervalRef.current = null;
    }

    cleanupTimeoutsRef.current.forEach((tid) => window.clearTimeout(tid));
    cleanupTimeoutsRef.current.clear();

    const ctx = audioCtxRef.current;
    const fadeDuration = 0.15;
    if (ctx && ctx.state !== 'closed' && bgmMasterGainRef.current) {
      try {
        const now = ctx.currentTime;
        bgmMasterGainRef.current.gain.cancelScheduledValues(now);
        bgmMasterGainRef.current.gain.setValueAtTime(
          Math.max(0.0001, bgmMasterGainRef.current.gain.value),
          now
        );
        bgmMasterGainRef.current.gain.linearRampToValueAtTime(0.0001, now + fadeDuration);
      } catch {}
    }

    const voices = bgmVoicesRef.current;
    bgmVoicesRef.current = [];
    const transients = Array.from(activeTransientOscsRef.current);
    activeTransientOscsRef.current.clear();
    const filterNode = bgmFilterRef.current;
    const masterGainNode = bgmMasterGainRef.current;
    const compressorNode = bgmCompressorRef.current;
    bgmFilterRef.current = null;
    bgmMasterGainRef.current = null;
    bgmCompressorRef.current = null;

    const finalizeNodes = () => {
      voices.forEach((v) => {
        try {
          v.primaryOsc.stop();
        } catch {}
        try {
          v.unisonOsc.stop();
        } catch {}
        try {
          v.primaryOsc.disconnect();
          v.unisonOsc.disconnect();
          v.gain.disconnect();
        } catch {}
      });
      transients.forEach((osc) => {
        try {
          osc.stop();
        } catch {}
        try {
          osc.disconnect();
        } catch {}
      });
      try {
        filterNode?.disconnect();
        masterGainNode?.disconnect();
        compressorNode?.disconnect();
      } catch {}

      if (closeContext && ctx && ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
        if (audioCtxRef.current === ctx) {
          audioCtxRef.current = null;
        }
      }
    };

    if (closeContext) {
      finalizeNodes();
    } else {
      const tid = window.setTimeout(() => {
        cleanupTimeoutsRef.current.delete(tid);
        finalizeNodes();
      }, 170);
      cleanupTimeoutsRef.current.add(tid);
    }
  }, []);

  const playSceneSfx = useCallback(
    (sfx: PrologueSfxType) => {
      if (isDisposedRef.current || isMutedRef.current) return;
      const ctx = getOrCreateAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      try {
        const now = ctx.currentTime;
        const dest = bgmCompressorRef.current ?? ctx.destination;

        const playTone = (
          freqStart: number,
          freqEnd: number,
          startTime: number,
          duration: number,
          type: OscillatorType,
          peakGain: number
        ) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freqStart, startTime);
          if (freqEnd !== freqStart) {
            osc.frequency.exponentialRampToValueAtTime(
              Math.max(20, freqEnd),
              startTime + duration
            );
          }
          gain.gain.setValueAtTime(0.0001, startTime);
          gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.012, duration * 0.25));
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
          osc.connect(gain);
          gain.connect(dest);
          activeTransientOscsRef.current.add(osc);
          osc.onended = () => {
            activeTransientOscsRef.current.delete(osc);
            try {
              osc.disconnect();
              gain.disconnect();
            } catch {}
          };
          osc.start(startTime);
          osc.stop(startTime + duration + 0.01);
        };

        if (sfx === 'page') {
          // Clique suave (220Hz)
          playTone(220, 155, now, 0.08, 'sine', 0.11);
        } else if (sfx === 'tape') {
          // Estalo metálico curto (320Hz)
          playTone(320, 560, now, 0.025, 'triangle', 0.12);
          playTone(320, 210, now + 0.02, 0.055, 'square', 0.06);
        } else if (sfx === 'shine') {
          // Acorde cristalino ascendente (523Hz, 659Hz, 784Hz, 1046Hz)
          const notes = [523, 659, 784, 1046];
          notes.forEach((freq, idx) => {
            playTone(freq, freq, now + idx * 0.075, 0.42, 'sine', 0.09);
          });
        } else if (sfx === 'whatsapp') {
          // Vibração grave dupla (110Hz) seguida de plim duplo (587Hz -> 880Hz)
          playTone(110, 98, now + 0.02, 0.09, 'triangle', 0.13);
          playTone(110, 98, now + 0.15, 0.09, 'triangle', 0.13);
          playTone(587, 587, now + 0.31, 0.12, 'sine', 0.11);
          playTone(880, 880, now + 0.43, 0.26, 'sine', 0.12);
        }
      } catch {
        // Navegadores que bloqueiam autoplay antes de interação não devem quebrar o modal
      }
    },
    [getOrCreateAudioContext]
  );

  // Inicializa e desbloqueia BGM na montagem e em qualquer primeiro gesto (pointerdown, click, keydown)
  useEffect(() => {
    isDisposedRef.current = false;
    void unlockAndResumeBgm();

    const ctx = getOrCreateAudioContext();
    const handleStateChange = () => {
      if (!isDisposedRef.current && ctx && ctx.state === 'running') {
        startBgm();
        if (bgmMasterGainRef.current && !isMutedRef.current) {
          try {
            const now = ctx.currentTime;
            bgmMasterGainRef.current.gain.cancelScheduledValues(now);
            bgmMasterGainRef.current.gain.setValueAtTime(
              Math.max(0.0001, bgmMasterGainRef.current.gain.value),
              now
            );
            bgmMasterGainRef.current.gain.linearRampToValueAtTime(BGM_BASE_VOLUME, now + 0.2);
          } catch {}
        }
      }
    };
    if (ctx) {
      ctx.addEventListener('statechange', handleStateChange);
    }

    const handleUserGesture = () => {
      void unlockAndResumeBgm();
    };

    window.addEventListener('pointerdown', handleUserGesture, { passive: true, capture: true });
    window.addEventListener('click', handleUserGesture, { passive: true, capture: true });
    window.addEventListener('keydown', handleUserGesture, { passive: true, capture: true });

    return () => {
      if (ctx) {
        ctx.removeEventListener('statechange', handleStateChange);
      }
      window.removeEventListener('pointerdown', handleUserGesture, true);
      window.removeEventListener('click', handleUserGesture, true);
      window.removeEventListener('keydown', handleUserGesture, true);
    };
  }, [getOrCreateAudioContext, startBgm, unlockAndResumeBgm]);

  // Transiciona a trilha musical e toca o efeito sonoro ao entrar em cada cena
  useEffect(() => {
    currentSceneRef.current = currentScene;
    transitionBgmToScene(currentScene);
    playSceneSfx(activeScene.sfx);
  }, [activeScene.sfx, currentScene, playSceneSfx, transitionBgmToScene]);

  // Fecha AudioContext e para todas as rotinas com segurança ao desmontar o componente
  useEffect(() => {
    return () => {
      isDisposedRef.current = true;
      stopAndCleanBgm(true);
    };
  }, [stopAndCleanBgm]);

  // Alterna o mudo com transição suave de ganho sem quebrar o agendamento
  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;

      const ctx = getOrCreateAudioContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      if (!bgmMasterGainRef.current && !next) {
        startBgm();
      }

      if (bgmMasterGainRef.current && ctx) {
        try {
          const now = ctx.currentTime;
          bgmMasterGainRef.current.gain.cancelScheduledValues(now);
          bgmMasterGainRef.current.gain.setValueAtTime(
            Math.max(0.0001, bgmMasterGainRef.current.gain.value),
            now
          );
          if (next) {
            bgmMasterGainRef.current.gain.linearRampToValueAtTime(0.0001, now + 0.18);
          } else {
            bgmMasterGainRef.current.gain.linearRampToValueAtTime(BGM_BASE_VOLUME, now + 0.25);
            const activeProf = BGM_PROFILES[currentSceneRef.current] ?? BGM_PROFILES[0];
            nextPulseTimeRef.current = now + 0.1;
            triggerScenePulse(activeProf, now + 0.04);
          }
        } catch {
          // Ignora falha de rampa
        }
      }
      return next;
    });
  }, [getOrCreateAudioContext, startBgm, triggerScenePulse]);

  // Pré-carrega as 4 imagens das cenas para transições instantâneas sem piscar
  useEffect(() => {
    const urls = PROLOGUE_SCENES.map((scene) => scene.resolveImage(sceneImages)).filter(
      (url): url is string => Boolean(url)
    );
    const uniqueUrls = Array.from(new Set(urls));
    uniqueUrls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [sceneImages]);

  const handleAdvance = useCallback(() => {
    if (isLastScene) {
      isDisposedRef.current = true;
      stopAndCleanBgm(true);
      onComplete();
    } else {
      void unlockAndResumeBgm();
      setCurrentScene((prev) => Math.min(PROLOGUE_SCENES.length - 1, prev + 1));
    }
  }, [isLastScene, onComplete, stopAndCleanBgm, unlockAndResumeBgm]);

  const handlePrevious = useCallback(() => {
    void unlockAndResumeBgm();
    setCurrentScene((prev) => Math.max(0, prev - 1));
  }, [unlockAndResumeBgm]);

  const handleSkip = useCallback(() => {
    isDisposedRef.current = true;
    stopAndCleanBgm(true);
    onSkip();
  }, [onSkip, stopAndCleanBgm]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleSkip();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        handleAdvance();
      } else if (e.key === 'ArrowLeft' && currentScene > 0) {
        e.preventDefault();
        e.stopPropagation();
        handlePrevious();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [currentScene, handleAdvance, handlePrevious, handleSkip]);

  useGamepadMenuNavigation({
    enabled: true,
    containerRef,
    onBack: handleSkip,
    allowStartAsBack: true,
    focusResetKey: `prologue-scene-${currentScene}`,
  });

  const isScene3 = currentScene === 2;
  const isScene4 = currentScene === 3;

  return (
    <div
      ref={containerRef}
      data-testid="campaign-prologue-modal"
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 bg-slate-950/92 backdrop-blur-sm"
    >
      <style>{`
        @keyframes prologueKenBurns {
          0% {
            transform: scale(1.0);
          }
          100% {
            transform: scale(1.05);
          }
        }
        @keyframes prologueFadeCross {
          0% {
            opacity: 0.15;
          }
          100% {
            opacity: 1;
          }
        }
        @keyframes prologueTextEnter {
          0% {
            opacity: 0;
            transform: translate3d(0, 8px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes shineSweep {
          0% {
            transform: translateX(-140%) skewX(-24deg);
            opacity: 0;
          }
          15% {
            opacity: 0.95;
          }
          85% {
            opacity: 0.95;
          }
          100% {
            transform: translateX(260%) skewX(-24deg);
            opacity: 0;
          }
        }
        @keyframes phoneBuzz {
          0%, 100% { transform: translate3d(0, 0, 0); }
          10% { transform: translate3d(-2px, 1px, 0); }
          20% { transform: translate3d(2px, -1px, 0); }
          30% { transform: translate3d(-2px, 0, 0); }
          40% { transform: translate3d(2px, 1px, 0); }
          50% { transform: translate3d(0, 0, 0); }
          62% { transform: translate3d(-2px, -1px, 0); }
          72% { transform: translate3d(2px, 1px, 0); }
          82% { transform: translate3d(-1px, 0, 0); }
          92% { transform: translate3d(1px, -1px, 0); }
        }
        @keyframes popBubble {
          0% {
            opacity: 0;
            transform: translate3d(0, 14px, 0) scale(0.86);
          }
          70% {
            opacity: 1;
            transform: translate3d(0, -2px, 0) scale(1.02);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        .prologue-ken-burns {
          animation: prologueFadeCross 0.35s ease-out both, prologueKenBurns 9s ease-out forwards;
          will-change: transform, opacity;
        }
        .prologue-text-enter {
          animation: prologueTextEnter 0.35s ease-out both;
          will-change: transform, opacity;
        }
        .prologue-shine-sweep {
          animation: shineSweep 1.35s cubic-bezier(0.22, 1, 0.36, 1) 0.18s both;
          will-change: transform, opacity;
        }
        .prologue-phone-buzz {
          animation: phoneBuzz 0.65s ease-in-out 0.08s 1;
          will-change: transform;
        }
        .prologue-pop-bubble {
          animation: popBubble 0.45s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both;
          will-change: transform, opacity;
        }
      `}</style>

      <div className="w-full max-w-5xl max-h-[95vh] flex flex-col rounded-2xl bg-slate-950 border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Cabeçalho limpo */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-8 py-2.5 sm:py-3 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] text-amber-400 truncate">
              🛠️ CARREIRA DO PAULÃO
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="prologue-mute-btn"
              onClick={handleToggleMute}
              title={isMuted ? 'Ativar som' : 'Silenciar som'}
              aria-label={isMuted ? 'Ativar som' : 'Silenciar som'}
              className="p-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              data-testid="prologue-skip-btn"
              onClick={handleSkip}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Pular [ESC]</span>
            </button>
          </div>
        </div>

        {/* Corpo rolável responsivo */}
        <div className="flex-1 min-h-0 overflow-y-auto epoxi-scroll p-4 sm:p-5 space-y-3.5 sm:space-y-4">
          {/* Faixa de fundo escuro com palco cinematográfico widescreen (16:9) fiel */}
          <div className="w-full rounded-2xl bg-[#070b14] border border-slate-800/80 p-2 sm:p-3 flex items-center justify-center shadow-inner">
            <div
              key={`stage-${currentScene}`}
              className={`relative w-full max-w-[740px] aspect-video max-h-[416px] mx-auto rounded-xl overflow-hidden border border-slate-800/80 bg-[#070b14] shadow-2xl ${
                isScene4 ? 'prologue-phone-buzz' : ''
              }`}
            >
              {showCinematicImage ? (
                <>
                  <audio
                  src="/assets/prologue_bgm.mp3"
                  autoPlay
                  loop
                  muted={isMuted}
                  ref={(el) => {
                    if (el) el.volume = 0.18;
                  }}
                />
                <video
                  key={currentScene}
                  src={`/assets/cena${currentScene + 1}.mp4`}
                  poster={resolvedImageSrc}
                  autoPlay
                  playsInline
                  muted={isMuted}
                  preload="auto"
                  style={{
                    objectPosition: activeScene.imageObjectPosition,
                  }}
                  className="w-full h-full object-cover select-none"
                  onEnded={() => {
                    if (!isLastScene) {
                      setCurrentScene((prev) => Math.min(prev + 1, PROLOGUE_SCENES.length - 1));
                    }
                  }}
                  onError={() =>
                    setFailedImageKeys((prev) =>
                      prev[resolvedImageSrc] ? prev : { ...prev, [resolvedImageSrc]: true }
                    )
                  }
                />

                  {/* Degradê sutil para leitura do badge */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-slate-950/15" />

                  {/* Feixe diagonal de brilho (floor-shine sweep) exclusivo da Cena 03 */}
                  {isScene3 && (
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <div className="prologue-shine-sweep absolute -top-[40%] left-0 w-1/3 h-[180%] bg-gradient-to-r from-transparent via-white/35 to-transparent blur-[1px]" />
                    </div>
                  )}

                  {/* Balão estilo WhatsApp animado exclusivo da Cena 04 */}
                  {isScene4 && (
                    <div className="pointer-events-none absolute top-[38%] left-[12%] sm:left-[16%] max-w-[250px] z-10 prologue-pop-bubble">
                      <div className="relative rounded-2xl bg-emerald-950/95 border border-emerald-400/50 backdrop-blur-md shadow-2xl px-3.5 py-2.5 text-left">
                        <div className="flex items-center gap-1.5 mb-1">
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="text-[11px] font-bold text-emerald-300 tracking-wide">
                            Dona Marta • Agora
                          </span>
                        </div>
                        <p className="text-xs sm:text-[13px] text-slate-100 leading-snug">
                          Oi Paulão! Vi que você tá mexendo com porcelanato líquido. Consegue salvar o
                          piso da minha sala essa semana? 🙏
                        </p>

                        {/* Pontinha / triângulo direcionada à direita/baixo em direção ao aparelho */}
                        <div
                          className="absolute -bottom-1.5 right-6 w-3 h-3 bg-emerald-950 border-r border-b border-emerald-400/50 rotate-45 transform"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  )}

                  {/* Badge único da cena na imagem */}
                  <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 flex items-center justify-start">
                    <span
                      className="text-[11px] font-bold uppercase tracking-[0.14em] px-3 py-1 rounded-md bg-slate-950/85 border border-white/15 shadow-sm"
                      style={{ color: activeScene.accentHex }}
                    >
                      {activeScene.badge}
                    </span>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#070b14] text-slate-400 px-6 text-center">
                  <span
                    className="text-xs font-bold uppercase tracking-[0.14em]"
                    style={{ color: activeScene.accentHex }}
                  >
                    {activeScene.badge}
                  </span>
                  <span className="text-xs text-slate-500">{activeScene.imageAlt}</span>
                </div>
              )}
            </div>
          </div>

          {/* Bloco narrativo sem corte de texto */}
          <div key={activeScene.id} className="space-y-3 prologue-text-enter max-w-4xl mx-auto">
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
              {activeScene.title}
            </h2>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
              {activeScene.narration}
            </p>

            <div className="text-xs sm:text-sm text-slate-200 bg-slate-900/90 border border-slate-800 border-l-4 border-l-amber-400 rounded-xl px-4 py-3 leading-relaxed flex items-center gap-2">
              {isScene4 && (
                <Smartphone
                  aria-hidden="true"
                  className="w-4 h-4 text-emerald-400 shrink-0"
                />
              )}
              <span>{activeScene.goalBanner}</span>
            </div>
          </div>
        </div>

        {/* Rodapé com pílulas de progresso e botões de navegação com atalhos integrados */}
        <div className="shrink-0 px-5 sm:px-8 py-3 sm:py-3.5 border-t border-slate-800 bg-slate-900/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-label="Progresso do prólogo">
            {PROLOGUE_SCENES.map((scene, idx) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => setCurrentScene(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === currentScene
                    ? 'w-7 bg-amber-400'
                    : idx < currentScene
                      ? 'w-3 bg-emerald-500/80'
                      : 'w-3 bg-slate-700 hover:bg-slate-600'
                }`}
                aria-label={`Ir para cena ${idx + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center justify-end gap-2">
            {!isFirstScene && (
              <button
                type="button"
                data-testid="prologue-prev-btn"
                onClick={handlePrevious}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>
            )}

            {isLastScene && (<button
              type="button"
              data-testid="prologue-next-btn"
              data-gp-autofocus="true"
              onClick={handleAdvance}
              className={`px-5 py-2.5 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer ${
                isLastScene
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
              }`}
            >
              {isLastScene ? (
                <>
                  <Smartphone aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span>RESPONDER DONA MARTA → [Espaço]</span>
                </>
              ) : (
                <>
                  <span>PRÓXIMA CENA</span>
                  <ArrowRight className="w-4 h-4" />
                  <span>[Espaço]</span>
                </>
              )}
            </button>)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CampaignPrologueModal;
