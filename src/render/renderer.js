import { renderTiles, renderSigns, renderPortal, renderCheckpointsAndRelics } from '../traps/worldProps.js';

export class GameRenderer {
  constructor(canvas, atlas, backgrounds) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.atlas = atlas;
    this.backgrounds = backgrounds;
    this.viewW = 384;
    this.viewH = 216;
    this.renderScale = 2; // 2x crisp internal buffer for razor-sharp sprites, glows & text!
    this.resize();
  }

  resize() {
    const ww = window.innerWidth || 960;
    const wh = window.innerHeight || 540;
    const aspect = ww / Math.max(1, wh);

    if (aspect >= 1) {
      this.viewH = 224;
      this.viewW = Math.max(300, Math.min(460, Math.round(this.viewH * aspect)));
    } else {
      this.viewW = 264;
      this.viewH = Math.max(320, Math.min(480, Math.round(this.viewW / Math.max(0.45, aspect))));
    }

    // Double internal resolution so 32x32 HD pixel-art tiles/sprites & UI glyphs look ultra crisp
    this.renderScale = Math.max(2, Math.min(3, Math.ceil((window.devicePixelRatio || 1) * 1.5)));
    this.canvas.width = this.viewW * this.renderScale;
    this.canvas.height = this.viewH * this.renderScale;
    this.ctx.imageSmoothingEnabled = false;
  }

  renderVignette(ctx) {
    const g = ctx.createRadialGradient(
      this.viewW * 0.5,
      this.viewH * 0.48,
      this.viewH * 0.36,
      this.viewW * 0.5,
      this.viewH * 0.5,
      Math.max(this.viewW, this.viewH) * 0.72
    );
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(3, 6, 16, 0.48)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.viewW, this.viewH);
  }

  renderGame({ level, world, player, traps, particles, camera, transition, time, reducedMotion }) {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const camX = camera.renderX;
    const camY = camera.renderY;

    // 1. Rich multi-layer parallax world backdrop
    this.backgrounds.render(ctx, this.viewW, this.viewH, camX, world, reducedMotion);

    // 2. Crisp HD pixel-art tiles & props
    renderTiles(ctx, level.tiles, this.atlas, world, camX, camY, this.viewW, this.viewH, time);

    // 3. Signs
    renderSigns(ctx, level.signs, camX, camY);

    // 4. Glowing checkpoints & emerald relics
    renderCheckpointsAndRelics(ctx, level, this.atlas, camX, camY, time);

    // 5. Decoy & real portals
    for (const fg of level.fakeGoals) {
      if (!fg.triggered) {
        renderPortal(ctx, fg.x, fg.y, camX, camY, time, '#ff4f6d', true);
      }
    }
    renderPortal(ctx, level.goal.x, level.goal.y, camX, camY, time, world.accent, false);

    // 6. Sharp high-contrast traps
    traps.render(ctx, this.atlas, world, camX, camY);

    // 7. Hero Pip with warm rim aura
    player.render(ctx, this.atlas, camX, camY);

    // 8. Particles & floating crisp labels
    particles.render(ctx, camX, camY);

    // 9. Soft atmospheric vignette for dramatic focus
    this.renderVignette(ctx);

    // 10. Transition wipe
    transition.render(ctx, this.viewW, this.viewH);
    ctx.restore();
  }
}
