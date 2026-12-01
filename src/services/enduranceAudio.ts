import { EnduranceSettings } from '../types/enduranceTypes';

class EnduranceAudioEngine {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private skidNoiseNode: AudioBufferSourceNode | null = null;
  private skidGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startEngine(settings: EnduranceSettings): void {
    if (!settings.engineSoundEnabled || settings.sfxVolume <= 0) {
      this.stopEngine();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || this.engineOsc) return;

    const gain = ctx.createGain();
    gain.gain.value = 0.02;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 62;

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.value = 31;

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    sub.start();

    this.engineOsc = osc;
    this.engineSubOsc = sub;
    this.engineGain = gain;

    // Skid noise channel (zero gain unless skidding)
    const bufferSize = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 3.2;

    const sGain = ctx.createGain();
    sGain.gain.value = 0;

    noise.connect(bp);
    bp.connect(sGain);
    sGain.connect(ctx.destination);
    noise.start();

    this.skidNoiseNode = noise;
    this.skidGain = sGain;
  }

  updateEngine(
    rpm: number,
    redlineRpm: number,
    skidIntensity: number,
    isAquatic: boolean,
    settings: EnduranceSettings
  ): void {
    if (!settings.engineSoundEnabled || settings.sfxVolume <= 0) {
      this.stopEngine();
      return;
    }
    if (!this.engineOsc || !this.engineGain || !this.ctx) {
      this.startEngine(settings);
    }
    if (!this.engineOsc || !this.engineSubOsc || !this.engineGain || !this.ctx) {
      return;
    }

    const now = this.ctx.currentTime;
    const ratio = Math.max(0, Math.min(1, rpm / Math.max(1000, redlineRpm)));
    const baseFreq = isAquatic ? 78 : 54;
    const freq = baseFreq + ratio * (isAquatic ? 165 : 190);
    const vol = (settings.sfxVolume / 100) * (0.045 + ratio * 0.055);

    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.04);
    this.engineSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.04);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.05);

    if (this.skidGain) {
      const skidVol =
        skidIntensity > 0.08
          ? (settings.sfxVolume / 100) * Math.min(0.11, skidIntensity * 0.11)
          : 0;
      this.skidGain.gain.setTargetAtTime(skidVol, now, 0.04);
    }
  }

  stopEngine(): void {
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.skidNoiseNode?.stop();
    } catch {
      // ignore already stopped
    }
    this.engineOsc?.disconnect();
    this.engineSubOsc?.disconnect();
    this.engineGain?.disconnect();
    this.skidNoiseNode?.disconnect();
    this.skidGain?.disconnect();
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
    this.skidNoiseNode = null;
    this.skidGain = null;
  }

  startMusic(settings: EnduranceSettings): void {
    if (settings.musicVolume <= 0) {
      this.stopMusic();
      return;
    }
    if (this.musicTimer !== null) return;
    const notes = [110, 110, 146.83, 130.81, 98, 98, 130.81, 146.83];
    this.musicTimer = window.setInterval(() => {
      if (settings.musicVolume <= 0) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const freq = notes[this.musicStep % notes.length];
      this.musicStep += 1;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;

      const vol = (settings.musicVolume / 100) * 0.05;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }, 280);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playEvent(
    event: 'checkpoint' | 'collision' | 'overtake' | 'gear' | 'gameover' | 'click' | 'horn',
    sfxVolume: number
  ): void {
    if (sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const vol = (sfxVolume / 100) * 0.14;
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      duration: number,
      offset = 0,
      type: OscillatorType = 'sine',
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + offset);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + offset + duration);
      }
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + duration + 0.02);
    };

    if (event === 'checkpoint') {
      tone(523.25, 0.11, 0, 'triangle');
      tone(659.25, 0.11, 0.09, 'triangle');
      tone(783.99, 0.18, 0.18, 'triangle');
      tone(1046.5, 0.24, 0.28, 'triangle');
    } else if (event === 'collision') {
      tone(150, 0.22, 0, 'sawtooth', 42);
      tone(95, 0.24, 0.02, 'square', 35);
    } else if (event === 'overtake') {
      tone(420, 0.11, 0, 'sine', 690);
    } else if (event === 'gear') {
      tone(290, 0.05, 0, 'triangle', 360);
    } else if (event === 'horn') {
      tone(440, 0.22, 0, 'sawtooth');
      tone(554.37, 0.22, 0, 'sawtooth');
    } else if (event === 'gameover') {
      tone(392, 0.18, 0, 'sawtooth');
      tone(349.23, 0.18, 0.18, 'sawtooth');
      tone(293.66, 0.28, 0.36, 'sawtooth');
    } else {
      tone(560, 0.05, 0, 'sine');
    }
  }
}

export const enduranceAudio = new EnduranceAudioEngine();
