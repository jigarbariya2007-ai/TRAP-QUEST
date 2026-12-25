// Original procedural chiptune themes per world (no copyrighted melodies)
const THEMES = {
  menu: {
    bpm: 112,
    wave: 'triangle',
    bassWave: 'square',
    melody: [293.7, 0, 349.2, 440, 523.3, 0, 440, 349.2, 329.6, 0, 392, 440, 587.3, 0, 440, 0],
    bass: [146.8, 0, 146.8, 0, 130.8, 0, 130.8, 0, 110, 0, 110, 0, 130.8, 0, 146.8, 0],
  },
  forest: {
    bpm: 124,
    wave: 'triangle',
    bassWave: 'square',
    melody: [329.6, 392, 493.9, 0, 440, 392, 329.6, 0, 293.7, 329.6, 392, 0, 493.9, 587.3, 493.9, 0],
    bass: [164.8, 0, 164.8, 196, 146.8, 0, 146.8, 164.8, 130.8, 0, 130.8, 146.8, 123.5, 0, 146.8, 0],
  },
  lava: {
    bpm: 138,
    wave: 'sawtooth',
    bassWave: 'square',
    melody: [220, 0, 261.6, 220, 311.1, 0, 261.6, 220, 196, 0, 220, 246.9, 261.6, 246.9, 220, 0],
    bass: [110, 110, 0, 110, 98, 98, 0, 98, 87.3, 87.3, 0, 87.3, 82.4, 0, 98, 0],
  },
  frozen: {
    bpm: 118,
    wave: 'sine',
    bassWave: 'triangle',
    melody: [523.3, 0, 659.3, 587.3, 784, 0, 659.3, 0, 493.9, 0, 587.3, 523.3, 659.3, 0, 493.9, 0],
    bass: [196, 0, 196, 0, 174.6, 0, 174.6, 0, 164.8, 0, 164.8, 0, 146.8, 0, 196, 0],
  },
  haunted: {
    bpm: 108,
    wave: 'triangle',
    bassWave: 'sawtooth',
    melody: [246.9, 0, 293.7, 277.2, 0, 246.9, 369.9, 0, 329.6, 0, 293.7, 246.9, 220, 0, 246.9, 0],
    bass: [123.5, 0, 123.5, 0, 116.5, 0, 110, 0, 98, 0, 98, 0, 110, 0, 123.5, 0],
  },
  cyber: {
    bpm: 146,
    wave: 'square',
    bassWave: 'sawtooth',
    melody: [329.6, 0, 493.9, 659.3, 587.3, 0, 493.9, 392, 440, 0, 523.3, 659.3, 784, 0, 659.3, 493.9],
    bass: [82.4, 82.4, 164.8, 82.4, 98, 98, 196, 98, 110, 110, 220, 110, 98, 98, 196, 82.4],
  },
};

export class MusicPlayer {
  constructor(audio) {
    this.audio = audio;
    this.currentTheme = 'menu';
    this.step = 0;
    this.timerId = null;
    this.running = false;
  }

  start(themeKey = 'menu') {
    const next = THEMES[themeKey] ? themeKey : 'menu';
    if (this.running && this.currentTheme === next) return;
    this.currentTheme = next;
    this.step = 0;
    this.stop();
    this.running = true;
    this._schedule();
  }

  setTheme(themeKey) {
    const next = THEMES[themeKey] ? themeKey : 'menu';
    if (next === this.currentTheme) return;
    this.currentTheme = next;
    this.step = 0;
    if (this.running) {
      this.stop();
      this.running = true;
      this._schedule();
    }
  }

  stop() {
    this.running = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  _schedule() {
    const theme = THEMES[this.currentTheme];
    const stepMs = (60 / theme.bpm / 2) * 1000;
    this.timerId = setInterval(() => {
      if (!this.running || !this.audio.unlocked || this.audio.muted) return;
      const t = THEMES[this.currentTheme];
      const idx = this.step % t.melody.length;
      const mFreq = t.melody[idx];
      const bFreq = t.bass[idx];

      if (mFreq > 0) {
        this.audio.tone({
          freq: mFreq,
          duration: (stepMs / 1000) * 0.85,
          type: t.wave,
          gain: 0.09,
          target: 'music',
        });
      }
      if (bFreq > 0) {
        this.audio.tone({
          freq: bFreq,
          duration: (stepMs / 1000) * 0.9,
          type: t.bassWave,
          gain: 0.055,
          target: 'music',
        });
      }
      this.step += 1;
    }, stepMs);
  }
}
