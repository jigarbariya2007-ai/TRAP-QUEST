export class ParticleSystem {
  constructor(maxParticles = 260) {
    this.pool = [];
    this.max = maxParticles;
    this.texts = [];
  }

  clear() {
    this.pool.length = 0;
    this.texts.length = 0;
  }

  spawn({ x, y, vx = 0, vy = 0, life = 0.4, size = 2, color = '#8dff57', gravity = 280, shape = 'square' }) {
    if (this.pool.length >= this.max) {
      this.pool.shift();
    }
    this.pool.push({ x, y, vx, vy, life, maxLife: life, size, color, gravity, shape });
  }

  burst(x, y, count, color, { speed = 80, life = 0.45, size = 2, gravity = 260, spread = Math.PI * 2, baseAngle = 0 } = {}) {
    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * spread;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.spawn({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: life * (0.6 + Math.random() * 0.6),
        size: Math.max(1, size + (Math.random() > 0.7 ? 1 : 0)),
        color,
        gravity,
      });
    }
  }

  dustJump(x, y, color = '#c4e8cd') {
    for (let i = 0; i < 6; i++) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 2,
        vx: (Math.random() - 0.5) * 52,
        vy: -12 - Math.random() * 24,
        life: 0.25 + Math.random() * 0.16,
        size: Math.random() > 0.5 ? 2 : 1,
        color,
        gravity: 35,
      });
    }
  }

  dustLand(x, y, color = '#c4e8cd') {
    for (let i = -1; i <= 1; i += 2) {
      for (let j = 0; j < 3; j++) {
        this.spawn({
          x: x + i * (2 + Math.random() * 3),
          y,
          vx: i * (25 + Math.random() * 38),
          vy: -10 - Math.random() * 20,
          life: 0.24 + Math.random() * 0.12,
          size: 2,
          color,
          gravity: 50,
        });
      }
    }
  }

  floatingText(x, y, text, color = '#ffd447', life = 0.85) {
    this.texts.push({ x, y, text, color, life, maxLife: life, vy: -28 });
  }

  update(dt) {
    for (let i = this.pool.length - 1; i >= 0; i--) {
      const p = this.pool[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pool.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }
  }

  render(ctx, camX, camY) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const sx = Math.round(p.x - camX - p.size / 2);
      const sy = Math.round(p.y - camY - p.size / 2);
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1;
        const r = Math.max(2, (1 - alpha) * 18);
        ctx.beginPath();
        ctx.arc(Math.round(p.x - camX), Math.round(p.y - camY), r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillRect(sx, sy, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;

    if (this.texts.length > 0) {
      ctx.font = 'bold 6.5px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.texts.length; i++) {
        const t = this.texts[i];
        const alpha = Math.max(0, Math.min(1, (t.life / t.maxLife) * 1.4));
        ctx.globalAlpha = alpha;
        const tx = t.x - camX;
        const ty = t.y - camY;
        ctx.fillStyle = '#070b18';
        ctx.fillText(t.text, tx + 0.8, ty + 0.8);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, tx, ty);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }
}
