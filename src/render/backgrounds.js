export class BackgroundRenderer {
  constructor() {
    this.time = 0;
    this.stars = [];
    for (let i = 0; i < 64; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.62,
        s: Math.random() > 0.8 ? 1.5 : 0.9,
        p: Math.random() * Math.PI * 2,
        bright: 0.4 + Math.random() * 0.6,
      });
    }
    this.motes = [];
    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        spd: 0.018 + Math.random() * 0.036,
        drift: Math.random() * Math.PI * 2,
        s: Math.random() > 0.6 ? 1.6 : 1.0,
      });
    }
  }

  update(dt) {
    this.time += dt;
  }

  render(ctx, viewW, viewH, camX, world, reducedMotion = false) {
    // 1. Rich multi-stop sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, world.bgTop);
    grad.addColorStop(0.45, world.bgMid);
    grad.addColorStop(0.82, world.bgBottom);
    grad.addColorStop(1, world.bgTop);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // 2. Soft aurora / atmospheric glow band across upper sky
    if (!reducedMotion) {
      const bandGrad = ctx.createRadialGradient(
        viewW * 0.5,
        viewH * 0.34,
        10,
        viewW * 0.5,
        viewH * 0.34,
        viewW * 0.58
      );
      bandGrad.addColorStop(0, world.accent + '22');
      bandGrad.addColorStop(0.55, world.accent + '0b');
      bandGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 3. Detailed luminous moon / sun disc
    const orbX = viewW * 0.78 - camX * 0.025;
    const orbY = viewH * 0.22;
    const halo = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, 54);
    halo.addColorStop(0, world.accent + '4d');
    halo.addColorStop(0.45, world.accent + '1a');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      world.key === 'lava'
        ? '#ffbe55'
        : world.key === 'cyber'
          ? '#ff4ecd'
          : world.key === 'frozen'
            ? '#dffaff'
            : world.key === 'haunted'
              ? '#e7d0ff'
              : '#f4ffd9';
    ctx.beginPath();
    ctx.arc(orbX, orbY, 15, 0, Math.PI * 2);
    ctx.fill();

    // Stylized crescent cut or synthwave stripes
    if (world.key === 'forest' || world.key === 'haunted') {
      ctx.fillStyle = world.bgTop;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(orbX + 6, orbY - 4, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (world.key === 'cyber') {
      ctx.fillStyle = world.bgTop;
      for (let sy = 2; sy < 15; sy += 4) {
        ctx.fillRect(orbX - 16, orbY + sy, 32, 1.4);
      }
    }

    // 4. Crisp twinkling stars
    for (let i = 0; i < this.stars.length; i++) {
      const st = this.stars[i];
      const twinkle = reducedMotion
        ? st.bright
        : st.bright * (0.45 + 0.55 * Math.abs(Math.sin(this.time * 1.5 + st.p)));
      ctx.globalAlpha = twinkle * 0.85;
      ctx.fillStyle =
        world.key === 'cyber' ? (i % 2 ? '#00f5d4' : '#ff8be0') : i % 5 === 0 ? world.accent : '#eef9ff';
      const sx = ((st.x * viewW - camX * 0.035) % viewW + viewW) % viewW;
      const sy = st.y * viewH;
      ctx.fillRect(sx, sy, st.s, st.s);
    }
    ctx.globalAlpha = 1;

    // 5. Three-layer parallax silhouettes with atmospheric mist between layers!
    if (world.key === 'forest') {
      this._drawPeaks(ctx, viewW, viewH, camX * 0.05, '#0b1e28', 68, 74);
      this._drawMist(ctx, viewW, viewH, '#164538', 0.24, 96);
      this._drawTrees(ctx, viewW, viewH, camX * 0.12, '#0d2b25', 30, 82, true);
      this._drawMist(ctx, viewW, viewH, '#1d5c45', 0.18, 66);
      this._drawTrees(ctx, viewW, viewH, camX * 0.24, '#133e30', 24, 58, false);
    } else if (world.key === 'lava') {
      this._drawPeaks(ctx, viewW, viewH, camX * 0.06, '#260b16', 78, 96);
      this._drawMist(ctx, viewW, viewH, '#ff5624', 0.16, 78);
      this._drawPeaks(ctx, viewW, viewH, camX * 0.16, '#3b121c', 52, 70);
      this._drawPeaks(ctx, viewW, viewH, camX * 0.28, '#541a21', 40, 44);
      this._drawMist(ctx, viewW, viewH, '#ff7b3b', 0.25, 42);
    } else if (world.key === 'frozen') {
      this._drawPeaks(ctx, viewW, viewH, camX * 0.06, '#0d2846', 72, 98);
      this._drawMist(ctx, viewW, viewH, '#4de4ff', 0.14, 90);
      this._drawPeaks(ctx, viewW, viewH, camX * 0.16, '#153f68', 50, 68);
      this._drawIcicles(ctx, viewW, camX * 0.2, '#1f5a87');
      this._drawMist(ctx, viewW, viewH, '#a6f4ff', 0.16, 48);
    } else if (world.key === 'haunted') {
      this._drawPeaks(ctx, viewW, viewH, camX * 0.06, '#160d2d', 68, 86);
      this._drawMist(ctx, viewW, viewH, '#8b5cf6', 0.15, 86);
      this._drawCastles(ctx, viewW, viewH, camX * 0.14, '#1b1136');
      this._drawMist(ctx, viewW, viewH, '#c084fc', 0.14, 52);
      this._drawPeaks(ctx, viewW, viewH, camX * 0.26, '#28194c', 44, 46);
    } else if (world.key === 'cyber') {
      this._drawSkyline(ctx, viewW, viewH, camX * 0.08, '#09112e', '#00f5d4', 0.45);
      this._drawMist(ctx, viewW, viewH, '#ff4ecd', 0.14, 72);
      this._drawSkyline(ctx, viewW, viewH, camX * 0.22, '#111d4d', '#ff4ecd', 0.65);
      // Perspective neon floor grid
      ctx.fillStyle = 'rgba(0, 245, 212, 0.13)';
      for (let y = viewH - 44; y < viewH; y += 7) {
        ctx.fillRect(0, y, viewW, 0.7);
      }
    }

    // 6. Luminous floating motes (fireflies, embers, snow, wisps, neon data)
    if (!reducedMotion) {
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const dir = world.key === 'frozen' ? 1 : -1;
        const my = (((m.y + dir * this.time * m.spd) % 1) + 1) % 1;
        const mx =
          (((m.x + Math.sin(this.time * 0.85 + m.drift) * 0.032 - camX * 0.0004) % 1) + 1) % 1;
        const pulse = 0.3 + 0.55 * Math.abs(Math.sin(this.time * 2.4 + m.drift));
        const px = mx * viewW;
        const py = my * viewH;

        ctx.globalAlpha = pulse * 0.32;
        ctx.fillStyle = world.particle;
        ctx.beginPath();
        ctx.arc(px, py, m.s * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - m.s * 0.4, py - m.s * 0.4, m.s * 0.8, m.s * 0.8);
      }
      ctx.globalAlpha = 1;
    }
  }

  _drawMist(ctx, viewW, viewH, color, alpha, height) {
    const g = ctx.createLinearGradient(0, viewH - height, 0, viewH);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, color);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(0, viewH - height, viewW, height);
    ctx.globalAlpha = 1;
  }

  _drawTrees(ctx, viewW, viewH, scroll, color, spacing, baseH, softRim) {
    const count = Math.ceil(viewW / spacing) + 3;
    const offset = scroll % spacing;
    for (let i = -1; i < count; i++) {
      const idx = Math.floor(scroll / spacing) + i;
      const hash = Math.abs(Math.sin(idx * 12.9898) * 43758.5453) % 1;
      const x = i * spacing - offset;
      const h = baseH + hash * 34;
      const w = 9 + hash * 6;
      ctx.fillStyle = color;
      ctx.fillRect(x, viewH - h, w, h);
      // Tapered stylized pine canopy
      ctx.beginPath();
      ctx.moveTo(x + w / 2, viewH - h - 18);
      ctx.lineTo(x + w + 11, viewH - h + 22);
      ctx.lineTo(x - 11, viewH - h + 22);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + w / 2, viewH - h + 2);
      ctx.lineTo(x + w + 15, viewH - h + 46);
      ctx.lineTo(x - 15, viewH - h + 46);
      ctx.closePath();
      ctx.fill();

      if (softRim) {
        ctx.fillStyle = 'rgba(141, 255, 87, 0.08)';
        ctx.fillRect(x + w / 2 - 1, viewH - h - 16, 2, 18);
      }
    }
  }

  _drawPeaks(ctx, viewW, viewH, scroll, color, spacing, maxH) {
    ctx.fillStyle = color;
    const count = Math.ceil(viewW / spacing) + 3;
    const offset = scroll % spacing;
    ctx.beginPath();
    ctx.moveTo(-spacing, viewH);
    for (let i = -1; i < count; i++) {
      const idx = Math.floor(scroll / spacing) + i;
      const hash = Math.abs(Math.sin(idx * 78.233) * 19453.1) % 1;
      const x = i * spacing - offset;
      ctx.lineTo(x + spacing * 0.5, viewH - (35 + hash * maxH));
      ctx.lineTo(x + spacing, viewH - 16);
    }
    ctx.lineTo(viewW + spacing, viewH);
    ctx.closePath();
    ctx.fill();
  }

  _drawIcicles(ctx, viewW, scroll, color) {
    const spacing = 22;
    const offset = scroll % spacing;
    const count = Math.ceil(viewW / spacing) + 2;
    for (let i = -1; i < count; i++) {
      const idx = Math.floor(scroll / spacing) + i;
      const h = 10 + (Math.abs(idx * 17) % 24);
      const x = i * spacing - offset;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 10, 0);
      ctx.lineTo(x + 5, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(200, 248, 255, 0.2)';
      ctx.beginPath();
      ctx.moveTo(x + 2, 0);
      ctx.lineTo(x + 5, 0);
      ctx.lineTo(x + 5, h - 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawCastles(ctx, viewW, viewH, scroll, color) {
    const spacing = 86;
    const offset = scroll % spacing;
    const count = Math.ceil(viewW / spacing) + 2;
    for (let i = -1; i < count; i++) {
      const idx = Math.floor(scroll / spacing) + i;
      const x = i * spacing - offset;
      const towerH = 68 + (Math.abs(idx * 29) % 44);
      ctx.fillStyle = color;
      ctx.fillRect(x, viewH - towerH, 24, towerH);
      // Pointed spire
      ctx.beginPath();
      ctx.moveTo(x - 2, viewH - towerH);
      ctx.lineTo(x + 12, viewH - towerH - 22);
      ctx.lineTo(x + 26, viewH - towerH);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x + 24, viewH - 48, 40, 48);
      // Glowing arched window
      ctx.fillStyle = '#c084fc';
      ctx.globalAlpha = 0.65;
      ctx.fillRect(x + 9, viewH - towerH + 14, 6, 10);
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(x + 12, viewH - towerH + 19, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  _drawSkyline(ctx, viewW, viewH, scroll, color, neon, alpha) {
    const spacing = 36;
    const offset = scroll % spacing;
    const count = Math.ceil(viewW / spacing) + 2;
    for (let i = -1; i < count; i++) {
      const idx = Math.floor(scroll / spacing) + i;
      const hash = Math.abs(Math.sin(idx * 41.7) * 9137.3) % 1;
      const x = i * spacing - offset;
      const h = 44 + hash * 76;
      const w = 24 + (Math.abs(idx * 7) % 10);
      ctx.fillStyle = color;
      ctx.fillRect(x, viewH - h, w, h);
      // Crisp neon roof strip
      ctx.fillStyle = neon;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x, viewH - h, w, 1.4);
      // Warm/cyan skyscraper windows
      for (let wy = viewH - h + 8; wy < viewH - 12; wy += 9) {
        for (let wx = x + 4; wx < x + w - 5; wx += 6) {
          if ((wx + wy + idx) % 3 === 0) {
            ctx.fillRect(wx, wy, 2.2, 3.2);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
  }
}
