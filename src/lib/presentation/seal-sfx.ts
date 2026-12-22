import type { CaseEra } from '@/lib/presentation/era-presets';

export const SFX_MUTE_STORAGE_KEY = 'agencia_sfx_muted';

type BrowserAudioContextCtor = new () => AudioContext;

function resolveAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: BrowserAudioContextCtor;
    webkitAudioContext?: BrowserAudioContextCtor;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function readSfxMutedPreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SFX_MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeSfxMutedPreference(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SFX_MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignorar restrições de armazenamento local
  }
}

function scheduleNoiseCrack(
  ctx: AudioContext,
  startAt: number,
  durationSec: number,
  centerFreq: number,
  peakGain: number,
) {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    const progress = i / sampleCount;
    // Envelope estalado: pico imediato com decaimento rápido de cera/argila partindo
    const env = Math.pow(1 - progress, 2.4);
    channel[i] = (Math.random() * 2 - 1) * env;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(centerFreq, startAt);
  filter.Q.setValueAtTime(1.6, startAt);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(peakGain, startAt);
  gain.gain.exponentialRampToValueAtTime(0.0008, startAt + durationSec);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(startAt);
}

function scheduleTone(
  ctx: AudioContext,
  options: {
    startAt: number;
    durationSec: number;
    frequency: number;
    endFrequency?: number;
    type: OscillatorType;
    peakGain: number;
    attackSec?: number;
  },
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const attack = options.attackSec ?? 0.012;

  osc.type = options.type;
  osc.frequency.setValueAtTime(options.frequency, options.startAt);
  if (options.endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.endFrequency),
      options.startAt + options.durationSec,
    );
  }

  gain.gain.setValueAtTime(0.0001, options.startAt);
  gain.gain.linearRampToValueAtTime(options.peakGain, options.startAt + attack);
  gain.gain.exponentialRampToValueAtTime(
    0.0006,
    options.startAt + options.durationSec,
  );

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(options.startAt);
  osc.stop(options.startAt + options.durationSec + 0.03);
}

/**
 * Efeito sonoro procedural quando o jogador rompe um lacre / desbloqueia uma pasta.
 * 100% Web Audio API nativa, sem arquivos externos.
 */
export function playSealBreakSfx(era: CaseEra, muted: boolean): boolean {
  if (muted) return false;
  const ctx = resolveAudioContext();
  if (!ctx) return false;

  try {
    const now = ctx.currentTime + 0.01;

    if (era === 'medieval') {
      // 1. Estalo seco de lacre de cera carmesim trincando em dois tempos
      scheduleNoiseCrack(ctx, now, 0.095, 1650, 0.34);
      scheduleNoiseCrack(ctx, now + 0.065, 0.08, 1100, 0.24);
      // 2. Badalada solene de sino de bronze monástico (fundamental + harmônicos)
      scheduleTone(ctx, {
        startAt: now + 0.08,
        durationSec: 1.55,
        frequency: 220,
        type: 'sine',
        peakGain: 0.22,
        attackSec: 0.018,
      });
      scheduleTone(ctx, {
        startAt: now + 0.08,
        durationSec: 1.35,
        frequency: 330,
        type: 'triangle',
        peakGain: 0.11,
        attackSec: 0.015,
      });
      scheduleTone(ctx, {
        startAt: now + 0.085,
        durationSec: 1.15,
        frequency: 440,
        type: 'sine',
        peakGain: 0.09,
        attackSec: 0.012,
      });
      scheduleTone(ctx, {
        startAt: now + 0.09,
        durationSec: 0.85,
        frequency: 659.25,
        type: 'sine',
        peakGain: 0.055,
        attackSec: 0.01,
      });
    } else if (era === 'antiquity') {
      // Estalo de lacre de argila + acorde curto de lira/bronze
      scheduleNoiseCrack(ctx, now, 0.09, 1400, 0.28);
      const notes = [261.63, 329.63, 392.0, 523.25];
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, {
          startAt: now + 0.07 + idx * 0.075,
          durationSec: 0.95,
          frequency: freq,
          type: 'triangle',
          peakGain: 0.14 - idx * 0.018,
          attackSec: 0.012,
        });
      });
    } else {
      // Contemporânea (anos 90): clique mecânico + confirmação digital dupla
      scheduleNoiseCrack(ctx, now, 0.04, 2400, 0.16);
      scheduleTone(ctx, {
        startAt: now + 0.04,
        durationSec: 0.14,
        frequency: 587.33,
        type: 'triangle',
        peakGain: 0.14,
        attackSec: 0.008,
      });
      scheduleTone(ctx, {
        startAt: now + 0.16,
        durationSec: 0.28,
        frequency: 880,
        type: 'triangle',
        peakGain: 0.16,
        attackSec: 0.008,
      });
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 2000);
    return true;
  } catch {
    void ctx.close().catch(() => {});
    return false;
  }
}

/**
 * Efeito sonoro procedural quando a resposta da charada / senha é recusada.
 */
export function playSealRejectSfx(era: CaseEra, muted: boolean): boolean {
  if (muted) return false;
  const ctx = resolveAudioContext();
  if (!ctx) return false;

  try {
    const now = ctx.currentTime + 0.01;

    if (era === 'contemporary') {
      scheduleTone(ctx, {
        startAt: now,
        durationSec: 0.14,
        frequency: 240,
        endFrequency: 215,
        type: 'sawtooth',
        peakGain: 0.09,
        attackSec: 0.006,
      });
      scheduleTone(ctx, {
        startAt: now + 0.15,
        durationSec: 0.22,
        frequency: 175,
        endFrequency: 145,
        type: 'sawtooth',
        peakGain: 0.1,
        attackSec: 0.006,
      });
    } else {
      // Medieval / Antiguidade: dois baques graves e secos de ferrolho de ferro travado
      scheduleNoiseCrack(ctx, now, 0.055, 520, 0.2);
      scheduleTone(ctx, {
        startAt: now,
        durationSec: 0.18,
        frequency: 122,
        endFrequency: 78,
        type: 'triangle',
        peakGain: 0.24,
        attackSec: 0.008,
      });
      scheduleTone(ctx, {
        startAt: now + 0.17,
        durationSec: 0.24,
        frequency: 92,
        endFrequency: 62,
        type: 'triangle',
        peakGain: 0.22,
        attackSec: 0.008,
      });
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 800);
    return true;
  } catch {
    void ctx.close().catch(() => {});
    return false;
  }
}
