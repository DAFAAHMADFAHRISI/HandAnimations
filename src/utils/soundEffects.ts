import monkeyAudioUrl from '../assets/suara monyet.mp3';

/**
 * Procedural Web Audio API synthesizer for anime magic & energy sound effects.
 * 100% self-contained, zero external audio assets required.
 */
class MagicSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private monkeyAudio: HTMLAudioElement | null = null;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopSpeech();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Subtle crystalline chime when magic gesture is detected & activated.
   */
  public playActivation(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.05);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + idx * 0.05 + 0.35);

      gain.gain.setValueAtTime(0.001, now + idx * 0.05);
      gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.05 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.5);
    });
  }

  /**
   * Rising arcane energy charging hum + shimmer.
   */
  public playEnergyCharging(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 1.3;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + duration);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(220, now);
    osc2.frequency.exponentialRampToValueAtTime(880, now + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(3200, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.25);
    gain.gain.linearRampToValueAtTime(0.16, now + duration - 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration);
    osc2.stop(now + duration);
  }

  /**
   * Cinematic energy explosion + sub-bass impact.
   */
  public playExplosion(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sub-bass boom
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(140, now);
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.75);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.9);

    // Filtered white-noise blast
    const bufferSize = Math.floor(ctx.sampleRate * 0.9);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.85);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.24, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
  }

  /**
   * High-voltage electric lightning crackle.
   */
  public playLightning(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1200 + Math.random() * 900, start);
      osc.frequency.exponentialRampToValueAtTime(260, start + 0.09);

      gain.gain.setValueAtTime(0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.11);
    }
  }

  /**
   * Ethereal harmonic chord for the MAGANGHUB BATCH 3 text reveal.
   */
  public playMagicChord(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chord = [261.63, 392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.65);
    });
  }

  /**
   * Speaks the revealed text aloud using the browser's Web Speech API (id-ID).
   * Calls onEnd when speaking finishes. Returns true if speech started.
   */
  public speakText(text: string, onEnd?: () => void): boolean {
    if (!this.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    try {
      const synth = window.speechSynthesis;

      if (this.activeUtterance) {
        this.activeUtterance.onend = null;
        this.activeUtterance.onerror = null;
        this.activeUtterance = null;
      }

      const wasBusy = synth.speaking || synth.pending;
      if (wasBusy) {
        synth.cancel();
      }
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.rate = 0.96;
      utterance.pitch = 1.04;
      utterance.volume = 1;

      let finished = false;
      const handleFinish = () => {
        if (finished) return;
        finished = true;
        if (this.activeUtterance === utterance) {
          this.activeUtterance = null;
        }
        onEnd?.();
      };

      utterance.onend = handleFinish;
      utterance.onerror = handleFinish;

      const voices = synth.getVoices();
      const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
      if (idVoice) {
        utterance.voice = idVoice;
      }

      this.activeUtterance = utterance;

      const startSpeaking = () => {
        // Skip if superseded or stopped before deferred start
        if (this.activeUtterance !== utterance) return;
        if (synth.paused) {
          synth.resume();
        }
        synth.speak(utterance);
      };

      // Defer slightly when cancel() just ran so Chromium doesn't drop the new utterance
      if (wasBusy) {
        window.setTimeout(startSpeaking, 50);
      } else {
        startSpeaking();
      }
      return true;
    } catch {
      this.activeUtterance = null;
      return false;
    }
  }

  public stopSpeech(): void {
    if (this.activeUtterance) {
      this.activeUtterance.onend = null;
      this.activeUtterance.onerror = null;
      this.activeUtterance = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.monkeyAudio) {
      this.monkeyAudio.pause();
      this.monkeyAudio.currentTime = 0;
    }
  }

  /**
   * Plays the custom monkey MP3 sound effect.
   */
  public playMonkeySound(): void {
    if (!this.enabled || typeof window === 'undefined') return;
    try {
      if (!this.monkeyAudio) {
        this.monkeyAudio = new Audio(monkeyAudioUrl);
      }
      this.monkeyAudio.pause();
      this.monkeyAudio.currentTime = 0;
      this.monkeyAudio.volume = 0.9;
      void this.monkeyAudio.play();
    } catch {
      // Ignore audio playback errors if blocked by browser policy
    }
  }
}

export const soundEngine = new MagicSoundEngine();
