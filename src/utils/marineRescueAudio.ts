export type MarineSfxType =
  | 'shoot-water'
  | 'shoot-arrow'
  | 'pop'
  | 'rescue'
  | 'item-positive'
  | 'item-negative'
  | 'miss'
  | 'level-up'
  | 'boss-appear'
  | 'boss-throw'
  | 'boss-ball-hit'
  | 'boss-hit'
  | 'boss-defeat'
  | 'victory'
  | 'defeat';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  startOffset: number,
  duration: number,
  volume: number
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playMarineSfx(
  kind: MarineSfxType,
  enabled: boolean,
  masterVolume = 0.7
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const v = Math.max(0.05, Math.min(1, masterVolume)) * 0.16;

  try {
    switch (kind) {
      case 'shoot-water':
        scheduleTone(ctx, 'sine', 340, 820, 0, 0.08, v * 0.9);
        scheduleTone(ctx, 'triangle', 560, 290, 0.04, 0.08, v * 0.55);
        break;
      case 'shoot-arrow':
        scheduleTone(ctx, 'triangle', 1050, 420, 0, 0.09, v * 0.85);
        scheduleTone(ctx, 'sine', 640, 260, 0.03, 0.06, v * 0.45);
        break;
      case 'pop':
        scheduleTone(ctx, 'sine', 420, 980, 0, 0.075, v);
        break;
      case 'rescue':
        scheduleTone(ctx, 'sine', 523.25, 523.25, 0.02, 0.09, v * 0.75);
        scheduleTone(ctx, 'sine', 659.25, 659.25, 0.08, 0.1, v * 0.75);
        scheduleTone(ctx, 'sine', 783.99, 1046.5, 0.14, 0.15, v * 0.85);
        break;
      case 'item-positive':
        scheduleTone(ctx, 'triangle', 523.25, 659.25, 0, 0.1, v);
        scheduleTone(ctx, 'triangle', 659.25, 783.99, 0.08, 0.11, v);
        scheduleTone(ctx, 'sine', 783.99, 1174.66, 0.16, 0.2, v);
        break;
      case 'item-negative':
        scheduleTone(ctx, 'sawtooth', 390, 260, 0, 0.12, v * 0.65);
        scheduleTone(ctx, 'sawtooth', 260, 175, 0.1, 0.18, v * 0.65);
        break;
      case 'miss':
        scheduleTone(ctx, 'sine', 190, 110, 0, 0.08, v * 0.5);
        break;
      case 'level-up':
        scheduleTone(ctx, 'triangle', 440, 440, 0, 0.09, v);
        scheduleTone(ctx, 'triangle', 554.37, 554.37, 0.08, 0.09, v);
        scheduleTone(ctx, 'triangle', 659.25, 659.25, 0.16, 0.1, v);
        scheduleTone(ctx, 'sine', 880, 920, 0.24, 0.24, v * 1.1);
        break;
      case 'boss-appear':
        scheduleTone(ctx, 'sawtooth', 145, 92, 0, 0.28, v * 0.85);
        scheduleTone(ctx, 'triangle', 220, 130, 0.14, 0.3, v * 0.9);
        scheduleTone(ctx, 'sawtooth', 110, 74, 0.3, 0.36, v * 0.95);
        break;
      case 'boss-throw':
        scheduleTone(ctx, 'sawtooth', 210, 480, 0, 0.11, v * 0.65);
        scheduleTone(ctx, 'sine', 340, 155, 0.05, 0.12, v * 0.55);
        break;
      case 'boss-ball-hit':
        scheduleTone(ctx, 'triangle', 320, 960, 0, 0.09, v * 1.05);
        scheduleTone(ctx, 'sine', 180, 95, 0.02, 0.11, v * 0.95);
        break;
      case 'boss-hit':
        scheduleTone(ctx, 'sawtooth', 260, 120, 0, 0.1, v * 1.05);
        scheduleTone(ctx, 'triangle', 620, 880, 0.03, 0.11, v * 0.9);
        break;
      case 'boss-defeat':
        scheduleTone(ctx, 'triangle', 392, 523.25, 0, 0.11, v * 0.95);
        scheduleTone(ctx, 'triangle', 523.25, 659.25, 0.09, 0.12, v * 0.95);
        scheduleTone(ctx, 'sine', 659.25, 1046.5, 0.18, 0.24, v * 1.1);
        break;
      case 'victory':
        scheduleTone(ctx, 'triangle', 523.25, 523.25, 0, 0.11, v);
        scheduleTone(ctx, 'triangle', 659.25, 659.25, 0.1, 0.11, v);
        scheduleTone(ctx, 'triangle', 783.99, 783.99, 0.2, 0.12, v);
        scheduleTone(ctx, 'sine', 1046.5, 1046.5, 0.31, 0.38, v * 1.15);
        break;
      case 'defeat':
        scheduleTone(ctx, 'sawtooth', 330, 240, 0, 0.18, v * 0.7);
        scheduleTone(ctx, 'sawtooth', 240, 175, 0.18, 0.2, v * 0.7);
        scheduleTone(ctx, 'triangle', 175, 110, 0.36, 0.34, v * 0.85);
        break;
    }
  } catch {
    // Audio playback can be blocked before first user gesture; ignore safely
  }
}
