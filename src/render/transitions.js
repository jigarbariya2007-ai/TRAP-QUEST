export class TransitionEffect {
  constructor() {
    this.active = false;
    this.mode = 'in'; // 'in' (reveal) | 'out' (cover)
    this.progress = 0;
    this.duration = 0.36;
    this.color = '#070b18';
    this.onDone = null;
  }

  startOut(color = '#070b18', duration = 0.28, onDone = null) {
    this.active = true;
    this.mode = 'out';
    this.progress = 0;
    this.duration = duration;
    this.color = color;
    this.onDone = onDone;
  }

  startIn(color = '#070b18', duration = 0.34, onDone = null) {
    this.active = true;
    this.mode = 'in';
    this.progress = 0;
    this.duration = duration;
    this.color = color;
    this.onDone = onDone;
  }

  update(dt) {
    if (!this.active) return;
    this.progress += dt / this.duration;
    if (this.progress >= 1) {
      this.progress = 1;
      const cb = this.onDone;
      this.onDone = null;
      this.active = false;
      if (cb) cb();
    }
  }

  render(ctx, viewW, viewH) {
    if (!this.active) return;
    const t = this.mode === 'out' ? this.progress : 1 - this.progress;
    const cols = 12;
    const rows = 8;
    const cw = Math.ceil(viewW / cols);
    const ch = Math.ceil(viewH / rows);

    ctx.fillStyle = this.color;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const delay = ((c + r) / (cols + rows)) * 0.45;
        const local = Math.max(0, Math.min(1, (t - delay) / 0.55));
        if (local <= 0) continue;
        const sizeW = Math.ceil(cw * local);
        const sizeH = Math.ceil(ch * local);
        const x = c * cw + Math.floor((cw - sizeW) / 2);
        const y = r * ch + Math.floor((ch - sizeH) / 2);
        ctx.fillRect(x, y, sizeW, sizeH);
      }
    }
  }
}
