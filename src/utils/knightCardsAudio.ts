export type KnightSfxType =
  | 'draw'
  | 'reveal'
  | 'clash'
  | 'victory'
  | 'defeat'
  | 'matchEnd';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay lock gracefully
    });
  }
  return sharedAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  peakGain: number,
  endFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      now + duration
    );
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playKnightSfx(type: KnightSfxType, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (type === 'draw') {
      scheduleTone(ctx, 210, 0, 0.14, 'triangle', 0.08, 420);
      scheduleTone(ctx, 320, 0.06, 0.12, 'sine', 0.05, 520);
      return;
    }

    if (type === 'reveal') {
      scheduleTone(ctx, 392, 0, 0.22, 'triangle', 0.08, 523.25);
      scheduleTone(ctx, 523.25, 0.07, 0.24, 'sine', 0.07, 659.25);
      scheduleTone(ctx, 783.99, 0.13, 0.26, 'sine', 0.05);
      return;
    }

    if (type === 'clash') {
      scheduleTone(ctx, 180, 0, 0.16, 'sawtooth', 0.09, 75);
      scheduleTone(ctx, 980, 0.02, 0.12, 'triangle', 0.06, 440);
      return;
    }

    if (type === 'victory') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, freq, idx * 0.075, 0.28, 'triangle', 0.08);
      });
      return;
    }

    if (type === 'defeat') {
      scheduleTone(ctx, 311.13, 0, 0.22, 'triangle', 0.07, 261.63);
      scheduleTone(ctx, 233.08, 0.14, 0.3, 'sine', 0.06, 196);
      return;
    }

    if (type === 'matchEnd') {
      const fanfare = [392, 523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((freq, idx) => {
        scheduleTone(
          ctx,
          freq,
          idx * 0.09,
          idx === fanfare.length - 1 ? 0.55 : 0.24,
          'triangle',
          0.09
        );
      });
    }
  } catch {
    // Ignore audio context edge errors
  }
}
