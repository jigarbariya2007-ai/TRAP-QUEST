import { TILE_SIZE } from '../config.js';
import { rectsOverlap } from '../physics/collision.js';

export function renderTiles(ctx, tiles, atlas, world, camX, camY, viewW, viewH, time) {
  const wt = atlas.tiles[world.key];
  const props = atlas.props[world.key] || [];

  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    const sx = t.x - camX;
    const sy = t.y - camY;
    if (sx > viewW + 18 || sx < -18 || sy > viewH + 18 || sy < -18) continue;

    if (t.kind === 'top') {
      ctx.drawImage(wt.top, sx, sy, TILE_SIZE, TILE_SIZE);

      // Subtle decorative grass/mushroom/crystal prop on some exposed tops
      if (props.length > 0 && ((t.x * 13 + t.y * 7) % 97 === 0)) {
        const sprite = props[Math.abs(t.x + t.y) % props.length];
        ctx.drawImage(sprite, sx + 2, sy - 8, 12, 9);
      }
    } else if (t.kind === 'fill') {
      ctx.drawImage(wt.fill, sx, sy, TILE_SIZE, TILE_SIZE);
    } else if (t.kind === 'ice') {
      ctx.drawImage(atlas.ice, sx, sy, TILE_SIZE, TILE_SIZE);
    } else if (t.kind === 'oneway') {
      ctx.drawImage(wt.oneway, sx, sy, TILE_SIZE, 7);
    } else if (t.kind === 'conveyor_r' || t.kind === 'conveyor_l') {
      const dir = t.kind === 'conveyor_r' ? 1 : -1;
      ctx.fillStyle = '#090f1e';
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#2a3d61';
      ctx.fillRect(sx + 0.5, sy + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      ctx.fillStyle = '#152038';
      ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, 5);
      // Glowing directional chevrons
      const shift = (time * 32 * dir) % 8;
      ctx.fillStyle = world.accent;
      for (let ox = -8; ox < 24; ox += 8) {
        const px = sx + ((ox + shift + 16) % 16);
        if (px >= sx + 1 && px <= sx + 13) {
          ctx.fillRect(px, sy + 2, 2.2, 1.5);
          ctx.fillRect(px + dir * 1.2, sy + 3.5, 2.2, 1.5);
        }
      }
      // Glossy steel rollers
      ctx.fillStyle = '#6c87b0';
      ctx.beginPath();
      ctx.arc(sx + 4, sy + 11, 2.4, 0, Math.PI * 2);
      ctx.arc(sx + 12, sy + 11, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d2e4ff';
      ctx.fillRect(sx + 3, sy + 9.5, 1.5, 1.2);
      ctx.fillRect(sx + 11, sy + 9.5, 1.5, 1.2);
    }
  }
}

export function renderSigns(ctx, signs, camX, camY) {
  for (const s of signs) {
    const sx = s.x - camX;
    const sy = s.y - camY;
    // Wooden signpost with highlight
    ctx.fillStyle = '#2b1b11';
    ctx.fillRect(sx + 6.5, sy + 6, 3, 10);
    ctx.fillStyle = '#5c3b24';
    ctx.fillRect(sx + 7, sy + 6.5, 1.5, 9.5);
    ctx.fillStyle = '#2b1b11';
    ctx.fillRect(sx + 1, sy + 1, 14, 9);
    ctx.fillStyle = '#d9a46c';
    ctx.fillRect(sx + 2, sy + 2, 12, 7);
    ctx.fillStyle = '#8c5a32';
    ctx.fillRect(sx + 2, sy + 7.5, 12, 1.5);
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(sx + 4, sy + 4, 8, 1);
    ctx.fillRect(sx + 4, sy + 6, 5, 1);

    if (s.showText) {
      ctx.font = 'bold 5.5px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      const w = ctx.measureText(s.text).width + 10;
      const bx = sx + 8 - w / 2;
      const by = sy - 18;
      ctx.fillStyle = 'rgba(7, 11, 24, 0.94)';
      ctx.fillRect(bx, by, w, 13);
      ctx.strokeStyle = '#ffd447';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 12);
      ctx.fillStyle = '#fff5d1';
      ctx.fillText(s.text, sx + 8, by + 9);
      ctx.textAlign = 'left';
    }
  }
}

export function updateAndCheckProps(level, player, dt, time, events) {
  for (const s of level.signs) {
    const dx = Math.abs(player.cx - (s.x + 8));
    const dy = Math.abs(player.cy - (s.y + 8));
    s.showText = dx < 52 && dy < 42;
  }

  if (!player.alive || player.reachedGoal) return;

  for (const cp of level.checkpoints) {
    if (cp.active) continue;
    const box = { x: cp.x, y: cp.y, w: 16, h: 24 };
    if (rectsOverlap(player, box)) {
      cp.active = true;
      if (events.onCheckpoint) events.onCheckpoint(cp);
    }
  }

  for (const rel of level.relics) {
    if (rel.collected) continue;
    const box = { x: rel.x - 7, y: rel.y - 7, w: 14, h: 14 };
    if (rectsOverlap(player, box)) {
      rel.collected = true;
      if (events.onRelic) events.onRelic(rel);
    }
  }

  for (const fg of level.fakeGoals) {
    if (fg.triggered) continue;
    if (rectsOverlap(player, fg)) {
      fg.triggered = true;
      if (events.onFakeGoal) events.onFakeGoal(fg);
    }
  }

  const g = level.goal;
  if (g.shifts && g.shiftIndex < g.shifts.length) {
    const dist = Math.hypot(player.cx - (g.x + 8), player.cy - (g.y + 12));
    if (dist < 28) {
      const next = g.shifts[g.shiftIndex];
      g.x = g.baseX + next.dx * TILE_SIZE;
      g.y = g.baseY + next.dy * TILE_SIZE;
      g.shiftIndex += 1;
      g.sneakTriggered = true;
      if (events.onPortalSneak) events.onPortalSneak(g);
    }
  }

  if (rectsOverlap(player, { x: g.x + 2, y: g.y + 2, w: g.w - 4, h: g.h - 2 })) {
    if (events.onGoal) events.onGoal(g);
  }
}

export function renderPortal(ctx, x, y, camX, camY, time, accent, isFake = false) {
  const sx = x - camX;
  const sy = y - camY;
  const cx = sx + 8;
  const cy = sy + 13;
  const coreColor = isFake ? '#ff4f6d' : accent;

  // Radiant background glow halo
  const halo = ctx.createRadialGradient(cx, cy, 3, cx, cy, 24);
  halo.addColorStop(0, coreColor + '66');
  halo.addColorStop(0.55, coreColor + '1f');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();

  // Outer carved stone portal frame
  ctx.fillStyle = '#070a15';
  ctx.fillRect(sx - 2.5, sy - 0.5, 21, 25);
  ctx.fillStyle = isFake ? '#6e3546' : '#3b5175';
  ctx.fillRect(sx - 1.5, sy + 0.5, 19, 23);
  ctx.fillStyle = isFake ? '#9c4e65' : '#6584b3';
  ctx.fillRect(sx - 1.5, sy + 0.5, 19, 2);

  // Dark inner void
  ctx.fillStyle = isFake ? '#240c14' : '#060c1a';
  ctx.fillRect(sx + 2, sy + 3.5, 12, 19.5);

  // Swirling layered vortex rings
  ctx.save();
  ctx.beginPath();
  ctx.rect(sx + 2, sy + 3.5, 12, 19.5);
  ctx.clip();
  for (let i = 0; i < 4; i++) {
    const r = 1.5 + ((time * 13 + i * 3.5) % 12);
    ctx.strokeStyle = i % 2 === 0 ? coreColor : '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.globalAlpha = Math.max(0, 0.9 - r / 13.5);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // Orbiting glowing sparkles
  for (let i = 0; i < 2; i++) {
    const a = time * 2.8 + i * Math.PI;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx + Math.cos(a) * 9 - 0.8, cy + Math.sin(a) * 11 - 0.8, 1.6, 1.6);
  }

  // Crown jewel
  ctx.fillStyle = isFake ? '#ff4f6d' : '#ffd447';
  ctx.beginPath();
  ctx.moveTo(cx, sy - 4);
  ctx.lineTo(cx + 3.5, sy - 0.5);
  ctx.lineTo(cx, sy + 2.5);
  ctx.lineTo(cx - 3.5, sy - 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 0.8, sy - 2.2, 1.5, 1.5);
}

export function renderCheckpointsAndRelics(ctx, level, atlas, camX, camY, time) {
  for (const cp of level.checkpoints) {
    const sx = cp.x - camX;
    const sy = cp.y - camY;
    if (cp.active) {
      const halo = ctx.createRadialGradient(sx + 8, sy + 8, 2, sx + 8, sy + 8, 22);
      halo.addColorStop(0, 'rgba(141, 255, 87, 0.45)');
      halo.addColorStop(0.55, 'rgba(141, 255, 87, 0.14)');
      halo.addColorStop(1, 'rgba(141, 255, 87, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx + 8, sy + 8, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.drawImage(cp.active ? atlas.checkpointOn : atlas.checkpointOff, sx, sy, 16, 24);
  }

  for (const rel of level.relics) {
    if (rel.collected) continue;
    const bob = Math.sin(time * 4 + rel.index * 1.7) * 2.4;
    const cx = rel.x - camX;
    const cy = rel.y + bob - camY;

    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
    glow.addColorStop(0, 'rgba(141, 255, 87, 0.55)');
    glow.addColorStop(0.6, 'rgba(141, 255, 87, 0.14)');
    glow.addColorStop(1, 'rgba(141, 255, 87, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(atlas.relic, cx - 6, cy - 6, 12, 12);

    // Orbiting glint speck
    const a = time * 3.4 + rel.index;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx + Math.cos(a) * 7 - 0.6, cy + Math.sin(a) * 5 - 0.6, 1.3, 1.3);
  }

  if (level.goal && level.goal.sneakTriggered) {
    const gx = level.goal.x - camX;
    const gy = level.goal.y + 24 - camY;
    ctx.fillStyle = 'rgba(255, 212, 71, 0.85)';
    ctx.fillRect(gx - 2, gy, 20, 2);
    ctx.fillStyle = 'rgba(255, 212, 71, 0.35)';
    ctx.fillRect(gx + 1, gy + 2, 14, 2);
  }
}
