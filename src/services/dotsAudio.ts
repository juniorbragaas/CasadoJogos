export type DotsSoundKind =
  | 'edge'
  | 'capture'
  | 'special'
  | 'bonus'
  | 'extraMoves'
  | 'undo'
  | 'removeEdge'
  | 'penalty'
  | 'victory'
  | 'draw'
  | 'click';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0
): void {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playDotsSound(
  kind: DotsSoundKind,
  enabled: boolean,
  volume: number
): void {
  if (!enabled || volume <= 0.01) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const v = Math.max(0.05, Math.min(1, volume)) * 0.22;

    switch (kind) {
      case 'click':
        playTone(ctx, 520, 0.06, 'sine', v * 0.6);
        break;
      case 'edge': {
        const pitchJitter = 0.96 + Math.random() * 0.08;
        playTone(ctx, 410 * pitchJitter, 0.08, 'triangle', v * 0.75);
        playTone(ctx, 620 * pitchJitter, 0.06, 'sine', v * 0.45, 0.02);
        break;
      }
      case 'capture':
        playTone(ctx, 523.25, 0.12, 'triangle', v, 0);
        playTone(ctx, 659.25, 0.14, 'triangle', v * 0.9, 0.055);
        playTone(ctx, 783.99, 0.18, 'sine', v * 0.85, 0.11);
        break;
      case 'special':
        playTone(ctx, 587.33, 0.11, 'sine', v, 0);
        playTone(ctx, 783.99, 0.12, 'sine', v, 0.06);
        playTone(ctx, 987.77, 0.14, 'triangle', v, 0.12);
        playTone(ctx, 1174.66, 0.24, 'sine', v * 1.1, 0.18);
        break;
      case 'bonus':
        [659.25, 783.99, 987.77, 1318.51].forEach((f, idx) =>
          playTone(ctx, f, 0.18, 'triangle', v, idx * 0.055)
        );
        break;
      case 'extraMoves':
        [440, 554.37, 659.25, 880].forEach((f, idx) =>
          playTone(ctx, f, 0.14, 'sine', v * 0.95, idx * 0.05)
        );
        break;
      case 'undo':
      case 'removeEdge':
        playTone(ctx, 520, 0.1, 'sawtooth', v * 0.45, 0);
        playTone(ctx, 370, 0.16, 'triangle', v * 0.65, 0.07);
        break;
      case 'penalty':
        playTone(ctx, 310, 0.16, 'sawtooth', v * 0.5, 0);
        playTone(ctx, 220, 0.26, 'sawtooth', v * 0.55, 0.12);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, idx) =>
          playTone(ctx, f, idx === 5 ? 0.45 : 0.16, 'triangle', v * 1.15, idx * 0.09)
        );
        break;
      case 'draw':
        [440, 523.25, 493.88, 523.25].forEach((f, idx) =>
          playTone(ctx, f, 0.2, 'sine', v, idx * 0.1)
        );
        break;
    }
  } catch {
    // Ignore audio context errors
  }
}
