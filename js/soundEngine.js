/**
 * Hydra Astrolabe - Web Audio Synthesizer & Ambient Music (Phases 13-14)
 * Procedural SFX + generative cosmic drone/arpeggio with zero external assets.
 */

const ARPEGGIO_NOTES = [220.0, 277.18, 329.63, 415.3, 493.88, 659.25];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.droneOscs = [];
    this.arpTimer = null;
    this.arpStep = 0;

    this.muted = false;
    this.volume = 0.6;
    this.sfxVolume = 0.45;
    this.musicStarted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  startMusic() {
    if (this.musicStarted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.musicStarted = true;
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.14;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    this.musicGain.connect(filter);
    filter.connect(this.masterGain);

    // Warm cosmic drone pads (A1 + E2)
    [55.0, 82.41].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const padGain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      padGain.gain.value = idx === 0 ? 0.55 : 0.25;
      osc.connect(padGain);
      padGain.connect(this.musicGain);
      osc.start();
      this.droneOscs.push(osc);
    });

    // Gentle generative celestial arpeggio loop
    this.arpTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const note = ARPEGGIO_NOTES[this.arpStep % ARPEGGIO_NOTES.length];
      this.arpStep += 1 + (this.arpStep % 2);
      this.playTone({
        freq: note,
        type: 'sine',
        duration: 1.35,
        gain: 0.09,
        bypassMuteCheck: true,
      });
    }, 1800);
  }

  stopMusic() {
    this.droneOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch (_) {}
    });
    this.droneOscs = [];
    if (this.arpTimer !== null) {
      clearInterval(this.arpTimer);
      this.arpTimer = null;
    }
    this.musicStarted = false;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.15, gain = 0.25, delay = 0 }) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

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
    env.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playRotateClick(ringIndex = 0) {
    const base = 320 + ringIndex * 45;
    this.playTone({ freq: base, endFreq: base * 0.75, type: 'triangle', duration: 0.055, gain: 0.24 });
  }

  playAlignChime(ringIndex = 0) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
    const root = notes[ringIndex % notes.length];
    this.playTone({ freq: root, type: 'sine', duration: 0.35, gain: 0.3 });
    this.playTone({ freq: root * 1.5, type: 'triangle', duration: 0.32, gain: 0.18, delay: 0.04 });
  }

  playVictoryChord() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    chord.forEach((freq, idx) => {
      this.playTone({ freq, type: 'sine', duration: 0.65, gain: 0.26, delay: idx * 0.07 });
    });
  }

  playHydraStrike() {
    this.playTone({ freq: 150, endFreq: 42, type: 'sawtooth', duration: 0.38, gain: 0.34 });
    this.playTone({ freq: 95, endFreq: 35, type: 'triangle', duration: 0.42, gain: 0.28, delay: 0.03 });
  }

  playShieldActivate() {
    this.playTone({ freq: 240, endFreq: 680, type: 'sine', duration: 0.24, gain: 0.28 });
    this.playTone({ freq: 480, endFreq: 960, type: 'triangle', duration: 0.2, gain: 0.16, delay: 0.04 });
  }

  playRelicActivate(type = 'freeze') {
    if (type === 'freeze') {
      this.playTone({ freq: 880, endFreq: 440, type: 'sine', duration: 0.35, gain: 0.26 });
    } else if (type === 'sever') {
      this.playTone({ freq: 300, endFreq: 90, type: 'sawtooth', duration: 0.22, gain: 0.26 });
      this.playTone({ freq: 660, type: 'sine', duration: 0.3, gain: 0.22, delay: 0.08 });
    } else {
      this.playTone({ freq: 523.25, endFreq: 1046.5, type: 'triangle', duration: 0.28, gain: 0.26 });
    }
  }

  playGameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, type: 'triangle', duration: 0.32, gain: 0.26, delay: idx * 0.11 });
    });
  }
}
