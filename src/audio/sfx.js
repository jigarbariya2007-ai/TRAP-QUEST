export class SoundFX {
  constructor(audio) {
    this.audio = audio;
  }

  jump() {
    this.audio.tone({ freq: 240, endFreq: 560, duration: 0.11, type: 'square', gain: 0.1 });
    this.audio.tone({ freq: 360, endFreq: 690, duration: 0.08, type: 'triangle', gain: 0.08, delay: 0.02 });
  }

  land() {
    this.audio.noise({ duration: 0.045, gain: 0.06, cutoff: 420 });
  }

  bounce() {
    this.audio.tone({ freq: 180, endFreq: 760, duration: 0.18, type: 'triangle', gain: 0.16 });
    this.audio.tone({ freq: 320, endFreq: 980, duration: 0.14, type: 'sine', gain: 0.11, delay: 0.03 });
  }

  relic() {
    this.audio.tone({ freq: 587, duration: 0.08, type: 'square', gain: 0.1 });
    this.audio.tone({ freq: 880, duration: 0.08, type: 'square', gain: 0.1, delay: 0.06 });
    this.audio.tone({ freq: 1175, duration: 0.18, type: 'triangle', gain: 0.13, delay: 0.12 });
  }

  checkpoint() {
    this.audio.tone({ freq: 440, duration: 0.08, type: 'triangle', gain: 0.13 });
    this.audio.tone({ freq: 660, duration: 0.08, type: 'triangle', gain: 0.13, delay: 0.07 });
    this.audio.tone({ freq: 880, duration: 0.22, type: 'sine', gain: 0.15, delay: 0.14 });
  }

  trapTrigger() {
    this.audio.tone({ freq: 290, endFreq: 140, duration: 0.1, type: 'sawtooth', gain: 0.09 });
  }

  crumble() {
    this.audio.noise({ duration: 0.16, gain: 0.1, cutoff: 760 });
    this.audio.tone({ freq: 140, endFreq: 68, duration: 0.14, type: 'sawtooth', gain: 0.06 });
  }

  spikePop() {
    this.audio.tone({ freq: 620, endFreq: 190, duration: 0.07, type: 'sawtooth', gain: 0.09 });
  }

  slam() {
    this.audio.noise({ duration: 0.18, gain: 0.14, cutoff: 320 });
    this.audio.tone({ freq: 110, endFreq: 48, duration: 0.18, type: 'square', gain: 0.1 });
  }

  portalSneak() {
    // Playful "nope!" slide
    this.audio.tone({ freq: 520, endFreq: 260, duration: 0.12, type: 'triangle', gain: 0.12 });
    this.audio.tone({ freq: 260, endFreq: 620, duration: 0.12, type: 'triangle', gain: 0.12, delay: 0.1 });
  }

  death(type = 'spike') {
    if (type === 'laser') {
      this.audio.tone({ freq: 920, endFreq: 110, duration: 0.24, type: 'sawtooth', gain: 0.14 });
      this.audio.noise({ duration: 0.16, gain: 0.08, cutoff: 2600 });
    } else if (type === 'crusher') {
      this.audio.noise({ duration: 0.2, gain: 0.15, cutoff: 380 });
      this.audio.tone({ freq: 170, endFreq: 55, duration: 0.22, type: 'square', gain: 0.14 });
    } else {
      // Funny retro bonk-slide
      this.audio.tone({ freq: 380, endFreq: 620, duration: 0.06, type: 'square', gain: 0.11 });
      this.audio.tone({ freq: 440, endFreq: 95, duration: 0.26, type: 'sawtooth', gain: 0.12, delay: 0.06 });
    }
  }

  victory() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => {
      this.audio.tone({ freq: n, duration: i === 3 ? 0.34 : 0.12, type: 'square', gain: 0.1, delay: i * 0.09 });
      this.audio.tone({ freq: n / 2, duration: i === 3 ? 0.34 : 0.12, type: 'triangle', gain: 0.11, delay: i * 0.09 });
    });
  }

  uiClick() {
    this.audio.tone({ freq: 620, endFreq: 760, duration: 0.05, type: 'square', gain: 0.06 });
  }

  uiBack() {
    this.audio.tone({ freq: 420, endFreq: 280, duration: 0.06, type: 'triangle', gain: 0.07 });
  }

  pause() {
    this.audio.tone({ freq: 330, duration: 0.06, type: 'square', gain: 0.07 });
    this.audio.tone({ freq: 247, duration: 0.08, type: 'square', gain: 0.07, delay: 0.05 });
  }
}
