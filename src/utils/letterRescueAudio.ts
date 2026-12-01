export type LetterRescueSfxType =
  | 'launch-garra'
  | 'launch-lanca'
  | 'launch-cesta'
  | 'capture-correct'
  | 'capture-wrong'
  | 'letter-lost'
  | 'countdown-tick'
  | 'word-complete'
  | 'time-up';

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

export function playLetterRescueSfx(
  type: LetterRescueSfxType,
  enabled: boolean,
  volume = 0.7
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = Math.max(0.05, Math.min(1, volume)) * 0.26;
  master.connect(ctx.destination);

  const playTone = (
    freqStart: number,
    freqEnd: number,
    duration: number,
    wave: OscillatorType,
    offset = 0,
    gainPeak = 0.7
  ) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freqStart, now + offset);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + offset + duration
      );
    }
    g.gain.setValueAtTime(0.001, now + offset);
    g.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);
    osc.connect(g);
    g.connect(master);
    osc.start(now + offset);
    osc.stop(now + offset + duration + 0.02);
  };

  switch (type) {
    case 'launch-garra':
      // Crisp mechanical spring & winch whir
      playTone(220, 480, 0.11, 'sawtooth', 0, 0.42);
      playTone(620, 340, 0.09, 'square', 0.05, 0.25);
      break;

    case 'launch-lanca':
      // Swift straight rescue spear zip
      playTone(760, 290, 0.12, 'triangle', 0, 0.55);
      playTone(1100, 520, 0.08, 'sine', 0.02, 0.3);
      break;

    case 'launch-cesta':
      // Bouncy airy basket toss
      playTone(300, 560, 0.13, 'sine', 0, 0.52);
      playTone(460, 680, 0.09, 'triangle', 0.04, 0.3);
      break;

    case 'capture-correct':
      // Joyful sparkling 2-note chime
      playTone(587.33, 587.33, 0.11, 'triangle', 0, 0.7);
      playTone(880, 1046.5, 0.18, 'sine', 0.07, 0.75);
      break;

    case 'capture-wrong':
      // Playful cartoon wrong-letter buzz
      playTone(240, 145, 0.16, 'sawtooth', 0, 0.5);
      playTone(185, 115, 0.18, 'square', 0.07, 0.35);
      break;

    case 'letter-lost':
      // Ground impact thud
      playTone(180, 62, 0.18, 'triangle', 0, 0.65);
      break;

    case 'countdown-tick':
      // Urgent last-10-seconds tick
      playTone(920, 880, 0.06, 'square', 0, 0.28);
      break;

    case 'word-complete':
      // Bright celebratory fanfare
      playTone(523.25, 523.25, 0.14, 'triangle', 0, 0.7);
      playTone(659.25, 659.25, 0.14, 'triangle', 0.11, 0.7);
      playTone(783.99, 783.99, 0.16, 'triangle', 0.22, 0.75);
      playTone(1046.5, 1046.5, 0.36, 'sine', 0.34, 0.85);
      break;

    case 'time-up':
      // Gentle descending timeout cadence
      playTone(440, 392, 0.18, 'triangle', 0, 0.6);
      playTone(349.23, 293.66, 0.22, 'triangle', 0.17, 0.6);
      playTone(261.63, 196, 0.34, 'sine', 0.36, 0.65);
      break;
  }
}
