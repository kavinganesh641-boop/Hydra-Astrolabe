/**
 * Hydra Astrolabe - Web Audio Synthesizer (Phase 13)
 * Procedural sound effects using Web Audio API with zero external assets.
 */

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.sfxVolume = 0.4;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.15, gain = 0.25, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.001, gain * this.sfxVolume);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(env);
    env.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playRotateClick(ringIndex = 0) {
    const base = 320 + ringIndex * 45;
    this.playTone({ freq: base, endFreq: base * 0.75, type: 'triangle', duration: 0.055, gain: 0.22 });
  }

  playAlignChime(ringIndex = 0) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
    const root = notes[ringIndex % notes.length];
    this.playTone({ freq: root, type: 'sine', duration: 0.35, gain: 0.28 });
    this.playTone({ freq: root * 1.5, type: 'triangle', duration: 0.32, gain: 0.16, delay: 0.04 });
  }

  playVictoryChord() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    chord.forEach((freq, idx) => {
      this.playTone({ freq, type: 'sine', duration: 0.65, gain: 0.24, delay: idx * 0.07 });
    });
  }

  playHydraStrike() {
    this.playTone({ freq: 150, endFreq: 42, type: 'sawtooth', duration: 0.38, gain: 0.32 });
    this.playTone({ freq: 95, endFreq: 35, type: 'triangle', duration: 0.42, gain: 0.28, delay: 0.03 });
  }

  playShieldActivate() {
    this.playTone({ freq: 240, endFreq: 680, type: 'sine', duration: 0.24, gain: 0.26 });
    this.playTone({ freq: 480, endFreq: 960, type: 'triangle', duration: 0.2, gain: 0.14, delay: 0.04 });
  }

  playRelicActivate(type = 'freeze') {
    if (type === 'freeze') {
      this.playTone({ freq: 880, endFreq: 440, type: 'sine', duration: 0.35, gain: 0.25 });
    } else if (type === 'sever') {
      this.playTone({ freq: 300, endFreq: 90, type: 'sawtooth', duration: 0.22, gain: 0.24 });
      this.playTone({ freq: 660, type: 'sine', duration: 0.3, gain: 0.2, delay: 0.08 });
    } else {
      this.playTone({ freq: 523.25, endFreq: 1046.5, type: 'triangle', duration: 0.28, gain: 0.25 });
    }
  }

  playGameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, type: 'triangle', duration: 0.32, gain: 0.24, delay: idx * 0.11 });
    });
  }
}
