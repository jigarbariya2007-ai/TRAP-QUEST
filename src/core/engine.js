import { PHYSICS } from '../config.js';

export class Engine {
  constructor({ update, render, onFps }) {
    this.update = update;
    this.render = render;
    this.onFps = onFps;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.running = false;
    this.fpsTimer = 0;
    this.fpsFrames = 0;
    this.currentFps = 60;
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(now) {
    if (!this.running) return;
    const rawDt = Math.min((now - this.lastTime) / 1000, PHYSICS.MAX_ACCUM);
    this.lastTime = now;
    this.accumulator += rawDt;

    this.fpsTimer += rawDt;
    this.fpsFrames += 1;
    if (this.fpsTimer >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsTimer = 0;
      this.fpsFrames = 0;
      if (this.onFps) this.onFps(this.currentFps);
    }

    let steps = 0;
    while (this.accumulator >= PHYSICS.FIXED_DT && steps < 6) {
      this.update(PHYSICS.FIXED_DT);
      this.accumulator -= PHYSICS.FIXED_DT;
      steps += 1;
    }

    this.render(rawDt);
    this.rafId = requestAnimationFrame(this._tick);
  }
}
