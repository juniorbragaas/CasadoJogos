import { SnakeSettings } from '../types/snakeEduTypes';

class SnakeEduAudioService {
  private ctx: AudioContext | null = null;
  private musicInterval: number | null = null;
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

  playEffect(
    kind: 'correct' | 'wrong' | 'obstacle' | 'phrase_complete' | 'game_over' | 'click',
    volumePct: number
  ): void {
    if (volumePct <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const vol = Math.max(0.02, Math.min(1, volumePct / 100)) * 0.22;
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'triangle',
      gainScale = 1
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(vol * gainScale, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (kind === 'correct') {
      // Bright cheerful xylophone sparkle
      const pitchJitter = 0.96 + Math.random() * 0.08;
      tone(587.33 * pitchJitter, 0, 0.14, 'triangle', 1.0);
      tone(880 * pitchJitter, 0.07, 0.2, 'sine', 0.9);
    } else if (kind === 'wrong') {
      // Gentle cartoon boing alert
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.22);
      gain.gain.setValueAtTime(vol * 0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (kind === 'obstacle') {
      // Playful wooden bonk
      tone(195, 0, 0.12, 'square', 0.55);
      tone(140, 0.06, 0.15, 'triangle', 0.8);
    } else if (kind === 'phrase_complete') {
      // Joyful ascending celebration fanfare
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, idx) => tone(n, idx * 0.09, 0.28, 'triangle', 0.95));
    } else if (kind === 'game_over') {
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((n, idx) => tone(n, idx * 0.13, 0.26, 'sine', 0.85));
    } else {
      tone(660, 0, 0.06, 'sine', 0.5);
    }
  }

  startMusic(settings: SnakeSettings): void {
    this.stopMusic();
    if (!settings.musicEnabled || settings.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Gentle cheerful children's marimba loop (C major pentatonic)
    const melody = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392.0];
    this.musicStep = 0;
    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const freq = melody[this.musicStep % melody.length];
      this.musicStep += 1;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const v = Math.max(0.01, (settings.sfxVolume / 100) * 0.04);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(v, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    }, 460);
  }

  stopMusic(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  /**
   * Narrates the completed educational phrase in friendly Brazilian Portuguese
   * via Web Speech API, favoring young/child/female pt-BR voices with gentle speed
   * and cheerful intonation.
   */
  speakEducationalPhrase(
    phraseText: string,
    settings: Pick<SnakeSettings, 'narrationEnabled' | 'narrationVolume'>,
    onStart?: () => void,
    onEnd?: () => void
  ): boolean {
    if (!settings.narrationEnabled || settings.narrationVolume <= 0) return false;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      // Convert UPPERCASE phrase into natural sentence case so TTS reads naturally instead of spelling
      const lower = phraseText.trim().toLowerCase();
      const naturalSentence =
        lower.length > 0 ? lower[0].toUpperCase() + lower.slice(1) + '!' : '';
      if (!naturalSentence) return false;

      const utterance = new SpeechSynthesisUtterance(naturalSentence);
      utterance.lang = 'pt-BR';
      utterance.volume = Math.max(0.1, Math.min(1, settings.narrationVolume / 100));
      utterance.rate = 0.9; // Clear, child-friendly reading pace
      utterance.pitch = 1.24; // Friendly, youthful, cheerful intonation

      const voices = synth.getVoices();
      const ptBrVoices = voices.filter((v) =>
        v.lang.toLowerCase().startsWith('pt-br')
      );
      const ptVoices =
        ptBrVoices.length > 0
          ? ptBrVoices
          : voices.filter((v) => v.lang.toLowerCase().startsWith('pt'));

      // Prefer child / young / friendly female Portuguese voices if available
      const preferred =
        ptVoices.find((v) =>
          /child|crian|kid|luciana|francisca|maria|fernanda|google português/i.test(
            v.name
          )
        ) ?? ptVoices[0];

      if (preferred) {
        utterance.voice = preferred;
      }

      utterance.onstart = () => onStart?.();
      utterance.onend = () => onEnd?.();
      utterance.onerror = () => onEnd?.();

      synth.speak(utterance);
      return true;
    } catch {
      onEnd?.();
      return false;
    }
  }

  stopNarration(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancellation edge cases
      }
    }
  }
}

export const snakeEduAudio = new SnakeEduAudioService();
