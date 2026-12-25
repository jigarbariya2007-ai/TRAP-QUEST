import { TILE_SIZE } from '../config.js';
import { rectsOverlap } from '../physics/collision.js';

/**
 * Manages all interactive trap instances and dynamic solids for the active level.
 */
export class TrapSystem {
  constructor() {
    this.items = [];
    this.time = 0;
  }

  load(defs = []) {
    this.time = 0;
    this.items = defs.map((d) => this._createInstance(d));
  }

  resetAll() {
    this.time = 0;
    this.items = this.items.map((item) => this._createInstance(item._def));
  }

  _createInstance(def) {
    const x = (def.x || 0) * TILE_SIZE;
    const y = (def.y || 0) * TILE_SIZE;
    const w = (def.w || 1) * TILE_SIZE;
    const h = (def.h || 1) * TILE_SIZE;

    return {
      ...def,
      _def: def,
      x,
      y,
      baseX: x,
      baseY: y,
      w,
      h,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
      state: 'idle',
      timer: def.phase || 0,
      solid: ['crumble', 'falling', 'moving', 'crusher', 'fakeFloor', 'pushWall', 'toggleBlock'].includes(
        def.type
      ),
      surface: def.surface || 'normal',
      popped: def.type === 'spike',
      active: true,
      alpha: 1,
      shakeOffset: 0,
      triggered: false,
      anim: 0,
    };
  }

  getDynamicSolids() {
    const out = [];
    for (let i = 0; i < this.items.length; i++) {
      const t = this.items[i];
      if (!t.solid || !t.active) continue;
      if (t.type === 'crumble' && t.state === 'gone') continue;
      if (t.type === 'fakeFloor' && t.state === 'gone') continue;
      if (t.type === 'toggleBlock' && t.state === 'off') continue;
      out.push(t);
    }
    return out;
  }

  update(dt, player, events) {
    this.time += dt;
    const pcx = player.cx;
    const pcy = player.cy;

    for (let i = 0; i < this.items.length; i++) {
      const t = this.items[i];
      t.dx = 0;
      t.dy = 0;
      t.shakeOffset = 0;

      switch (t.type) {
        case 'hiddenSpike': {
          const triggerDist = (t.triggerDist || 2.1) * TILE_SIZE;
          const dx = Math.abs(pcx - (t.x + t.w / 2));
          const dy = Math.abs(pcy - (t.y + t.h / 2));
          if (t.state === 'idle' && player.alive && dx < triggerDist && dy < triggerDist * 0.9) {
            t.state = 'rising';
            t.timer = 0;
            if (events.onSpikePop) events.onSpikePop(t.x + t.w / 2, t.y + t.h / 2);
          } else if (t.state === 'rising') {
            t.timer += dt;
            if (t.timer >= 0.08) {
              t.state = 'up';
              t.popped = true;
            }
          }
          break;
        }

        case 'timedSpike': {
          const period = t.period || 2.4;
          const upTime = t.upTime || 1.05;
          t.timer = (t.timer + dt) % period;
          const shouldWarn = t.timer >= period - 0.35 && t.timer < period;
          const shouldUp = t.timer < upTime;
          if (shouldUp && !t.popped && events.onSpikePop) {
            // Silent if far away
            if (Math.abs(pcx - t.x) < 160) events.onSpikePop(t.x + t.w / 2, t.y + t.h / 2);
          }
          t.popped = shouldUp;
          t.state = shouldUp ? 'up' : shouldWarn ? 'warn' : 'down';
          break;
        }

        case 'crumble': {
          const delay = t.delay || 0.48;
          const respawn = t.respawn || 2.6;
          if (t.state === 'idle') {
            // Player standing on top triggers shake
            const onTop =
              player.alive &&
              player.standingPlatform === t &&
              Math.abs(player.y + player.h - t.y) < 3;
            if (onTop) {
              t.state = 'shaking';
              t.timer = 0;
              if (events.onTrapTrigger) events.onTrapTrigger(t.x + t.w / 2, t.y);
            }
          } else if (t.state === 'shaking') {
            t.timer += dt;
            t.shakeOffset = Math.sin(t.timer * 55) * 1.6;
            if (t.timer >= delay) {
              t.state = 'gone';
              t.timer = 0;
              t.solid = false;
              if (events.onCrumble) events.onCrumble(t.x + t.w / 2, t.y + t.h / 2, t.w);
            }
          } else if (t.state === 'gone') {
            t.timer += dt;
            if (t.timer >= respawn) {
              t.state = 'idle';
              t.solid = true;
              t.timer = 0;
            }
          }
          break;
        }

        case 'falling': {
          if (t.state === 'idle') {
            const onTop =
              player.alive &&
              player.standingPlatform === t &&
              Math.abs(player.y + player.h - t.y) < 3;
            if (onTop) {
              t.state = 'warn';
              t.timer = 0;
              if (events.onTrapTrigger) events.onTrapTrigger(t.x + t.w / 2, t.y);
            }
          } else if (t.state === 'warn') {
            t.timer += dt;
            t.shakeOffset = Math.sin(t.timer * 60) * 1.5;
            if (t.timer >= (t.delay || 0.28)) {
              t.state = 'falling';
              t.vy = 20;
            }
          } else if (t.state === 'falling') {
            const prevY = t.y;
            t.vy = Math.min(320, t.vy + 520 * dt);
            t.y += t.vy * dt;
            t.dy = t.y - prevY;
            if (t.y > t.baseY + 260) {
              t.state = 'wait';
              t.timer = 0;
              t.solid = false;
            }
          } else if (t.state === 'wait') {
            t.timer += dt;
            if (t.timer >= (t.respawn || 2.5)) {
              t.x = t.baseX;
              t.y = t.baseY;
              t.vy = 0;
              t.state = 'idle';
              t.solid = true;
            }
          }
          break;
        }

        case 'moving': {
          const rangeX = (t.dxTiles || 0) * TILE_SIZE;
          const rangeY = (t.dyTiles || 0) * TILE_SIZE;
          const speed = t.speed || 1.25;
          const prevX = t.x;
          const prevY = t.y;
          t.timer += dt * speed;
          const wave = (Math.sin(t.timer) + 1) * 0.5;
          t.x = t.baseX + rangeX * wave;
          t.y = t.baseY + rangeY * wave;
          t.dx = t.x - prevX;
          t.dy = t.y - prevY;
          break;
        }

        case 'crusher': {
          const dropY = t.baseY + (t.dropTiles || 4) * TILE_SIZE;
          if (t.state === 'idle') {
            const underX = pcx > t.x - 10 && pcx < t.x + t.w + 10;
            const underY = pcy > t.y && pcy < dropY + 24;
            if (player.alive && underX && underY) {
              t.state = 'warn';
              t.timer = 0;
              if (events.onTrapTrigger) events.onTrapTrigger(t.x + t.w / 2, t.y + t.h);
            }
          } else if (t.state === 'warn') {
            t.timer += dt;
            t.shakeOffset = Math.sin(t.timer * 70) * 1.4;
            if (t.timer >= (t.delay || 0.24)) {
              t.state = 'drop';
              t.vy = 40;
            }
          } else if (t.state === 'drop') {
            const prevY = t.y;
            t.vy = Math.min(340, t.vy + 780 * dt);
            t.y += t.vy * dt;
            t.dy = t.y - prevY;
            if (t.y >= dropY) {
              t.y = dropY;
              t.dy = t.y - prevY;
              t.state = 'pause';
              t.timer = 0;
              if (events.onSlam) events.onSlam(t.x + t.w / 2, t.y + t.h);
            }
          } else if (t.state === 'pause') {
            t.timer += dt;
            if (t.timer >= (t.hold || 0.75)) {
              t.state = 'rise';
            }
          } else if (t.state === 'rise') {
            const prevY = t.y;
            t.y -= 36 * dt;
            t.dy = t.y - prevY;
            if (t.y <= t.baseY) {
              t.y = t.baseY;
              t.state = 'idle';
              t.timer = 0;
            }
          }
          break;
        }

        case 'saw': {
          const rangeX = (t.dxTiles || 0) * TILE_SIZE;
          const rangeY = (t.dyTiles || 0) * TILE_SIZE;
          const speed = t.speed || 1.7;
          t.timer += dt * speed;
          const wave = (Math.sin(t.timer) + 1) * 0.5;
          t.x = t.baseX + rangeX * wave;
          t.y = t.baseY + rangeY * wave;
          t.anim += dt * 14;
          break;
        }

        case 'laser': {
          const period = t.period || 2.8;
          const onTime = t.onTime || 1.0;
          t.timer = (t.timer + dt) % period;
          if (t.timer < onTime) {
            t.state = 'on';
          } else if (t.timer >= period - 0.5) {
            t.state = 'warn';
          } else {
            t.state = 'off';
          }
          break;
        }

        case 'fakeFloor': {
          if (t.state === 'idle') {
            const onTop =
              player.alive &&
              player.standingPlatform === t &&
              Math.abs(player.y + player.h - t.y) < 3;
            if (onTop) {
              t.state = 'gone';
              t.solid = false;
              t.timer = 0;
              if (events.onCrumble) events.onCrumble(t.x + t.w / 2, t.y + t.h / 2, t.w);
            }
          } else if (t.state === 'gone') {
            t.timer += dt;
            if (t.timer >= 2.2) {
              t.state = 'idle';
              t.solid = true;
            }
          }
          break;
        }

        case 'pushWall': {
          const shiftX = (t.shiftTiles || 2) * TILE_SIZE;
          if (t.state === 'idle') {
            const dist = Math.abs(pcx - (t.x + t.w / 2));
            if (player.alive && dist < (t.triggerDist || 3) * TILE_SIZE && Math.abs(pcy - (t.y + t.h / 2)) < 48) {
              t.state = 'slide';
              if (events.onTrapTrigger) events.onTrapTrigger(t.x + t.w / 2, t.y + t.h / 2);
            }
          } else if (t.state === 'slide') {
            const target = t.baseX + shiftX;
            const prevX = t.x;
            const dir = Math.sign(target - t.x);
            t.x += dir * (t.speed || 130) * dt;
            if ((dir > 0 && t.x >= target) || (dir < 0 && t.x <= target)) {
              t.x = target;
              t.state = 'done';
              if (events.onSlam) events.onSlam(t.x + t.w / 2, t.y + t.h / 2);
            }
            t.dx = t.x - prevX;
          }
          break;
        }

        case 'toggleBlock': {
          const period = t.period || 3.2;
          t.timer = (t.timer + dt) % period;
          const isOn = t.timer < period * 0.5;
          t.state = isOn ? 'on' : 'off';
          t.solid = isOn;
          break;
        }

        case 'bounce': {
          if (t.anim > 0) t.anim = Math.max(0, t.anim - dt * 5);
          break;
        }

        default:
          break;
      }

      // Check interactions with player
      if (!player.alive || player.reachedGoal) continue;

      if (t.type === 'bounce') {
        const hitBox = { x: t.x + 1, y: t.y + 3, w: t.w - 2, h: t.h - 2 };
        if (player.vy >= -20 && rectsOverlap(player, hitBox)) {
          player.bounce(t.power || -348);
          t.anim = 1;
          if (events.onBounce) events.onBounce(t.x + t.w / 2, t.y + 4);
        }
      } else if (t.type === 'spike' || t.type === 'hiddenSpike' || t.type === 'timedSpike') {
        if (t.popped) {
          const pad = 3;
          const dir = t.dir || 'up';
          const hitBox =
            dir === 'down'
              ? { x: t.x + pad, y: t.y, w: t.w - pad * 2, h: t.h - 5 }
              : { x: t.x + pad, y: t.y + 5, w: t.w - pad * 2, h: t.h - 5 };
          if (rectsOverlap(player, hitBox)) {
            events.onPlayerHit && events.onPlayerHit('spike');
          }
        }
      } else if (t.type === 'saw') {
        const r = (t.radius || 7) - 1;
        const scx = t.x + TILE_SIZE / 2;
        const scy = t.y + TILE_SIZE / 2;
        const dx = Math.max(player.x, Math.min(scx, player.x + player.w)) - scx;
        const dy = Math.max(player.y, Math.min(scy, player.y + player.h)) - scy;
        if (dx * dx + dy * dy < r * r) {
          events.onPlayerHit && events.onPlayerHit('saw');
        }
      } else if (t.type === 'laser' && t.state === 'on') {
        const hb =
          t.orient === 'h'
            ? { x: t.x, y: t.y + 5, w: t.w, h: t.h - 10 }
            : { x: t.x + 5, y: t.y, w: t.w - 10, h: t.h };
        if (rectsOverlap(player, hb)) {
          events.onPlayerHit && events.onPlayerHit('laser');
        }
      } else if (t.type === 'lava') {
        const hb = { x: t.x + 1, y: t.y + 4, w: t.w - 2, h: t.h - 4 };
        if (rectsOverlap(player, hb)) {
          events.onPlayerHit && events.onPlayerHit('lava');
        }
      } else if (t.type === 'crusher' && (t.state === 'drop' || t.state === 'pause')) {
        // Crush hitbox just below the block when slamming
        const crushBox = { x: t.x + 2, y: t.y + t.h - 3, w: t.w - 4, h: 6 };
        if (t.state === 'drop' && rectsOverlap(player, crushBox)) {
          events.onPlayerHit && events.onPlayerHit('crusher');
        }
      }
    }
  }

  render(ctx, atlas, world, camX, camY) {
    const worldSpikes = atlas.spikes[world.key];
    const worldTiles = atlas.tiles[world.key];

    for (let i = 0; i < this.items.length; i++) {
      const t = this.items[i];
      if (!t.active) continue;
      const sx = Math.round(t.x + t.shakeOffset - camX);
      const sy = Math.round(t.y - camY);

      switch (t.type) {
        case 'spike':
        case 'hiddenSpike':
        case 'timedSpike': {
          const dir = t.dir || 'up';
          const count = Math.max(1, Math.round(t.w / TILE_SIZE));
          for (let k = 0; k < count; k++) {
            const ox = sx + k * TILE_SIZE;
            if (t.popped) {
              ctx.drawImage(dir === 'down' ? worldSpikes.down : worldSpikes.up, ox, sy, TILE_SIZE, TILE_SIZE);
            } else if (t.type === 'hiddenSpike') {
              // Subtle fair tell: crisp crimson-white glint on surface
              const pulse = 0.35 + 0.35 * Math.sin(this.time * 5 + ox);
              ctx.fillStyle = `rgba(255, 79, 109, ${pulse.toFixed(2)})`;
              const py = dir === 'down' ? sy : sy + 13.5;
              ctx.fillRect(ox + 2.5, py, 3, 2);
              ctx.fillRect(ox + 10.5, py, 3, 2);
              ctx.fillStyle = 'rgba(255,255,255,0.6)';
              ctx.fillRect(ox + 3.5, py, 1, 1);
              ctx.fillRect(ox + 11.5, py, 1, 1);
            } else if (t.type === 'timedSpike') {
              const py = dir === 'down' ? sy : sy + 12.5;
              ctx.fillStyle = '#090f1f';
              ctx.fillRect(ox, py + (dir === 'down' ? 0 : 1.5), TILE_SIZE, 2.5);
              ctx.fillStyle = t.state === 'warn' ? '#ffd447' : '#64748b';
              ctx.fillRect(ox + 2.5, py, 3, 3.5);
              ctx.fillRect(ox + 10.5, py, 3, 3.5);
            }
          }
          break;
        }

        case 'crumble': {
          if (t.state === 'gone') {
            ctx.strokeStyle = 'rgba(255, 212, 71, 0.32)';
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1;
            ctx.strokeRect(sx + 1, sy + 1, t.w - 2, t.h - 2);
            ctx.setLineDash([]);
            break;
          }
          ctx.fillStyle = '#1f130c';
          ctx.fillRect(sx, sy, t.w, t.h);
          const cg = ctx.createLinearGradient(0, sy, 0, sy + t.h);
          cg.addColorStop(0, t.state === 'shaking' ? '#ffb366' : '#e0a967');
          cg.addColorStop(0.35, t.state === 'shaking' ? '#e35d2b' : '#a86c3d');
          cg.addColorStop(1, '#5e391f');
          ctx.fillStyle = cg;
          ctx.fillRect(sx + 1, sy + 1, t.w - 2, t.h - 2);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(sx + 2, sy + 1, t.w - 4, 1.5);
          // Cracks & iron nails
          ctx.fillStyle = '#1b0f09';
          for (let cx = 6; cx < t.w - 4; cx += 12) {
            ctx.fillRect(sx + cx, sy + 4, 1.2, 5);
            ctx.fillRect(sx + cx + 1, sy + 8, 2.2, 3);
          }
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(sx + 3, sy + 4, 1.5, 1.5);
          ctx.fillRect(sx + t.w - 4.5, sy + 4, 1.5, 1.5);
          break;
        }

        case 'falling': {
          if (t.state === 'wait') break;
          ctx.fillStyle = '#0d1424';
          ctx.fillRect(sx, sy, t.w, t.h);
          const fg = ctx.createLinearGradient(0, sy, 0, sy + t.h);
          fg.addColorStop(0, t.state === 'warn' ? '#ffd166' : '#b8c7de');
          fg.addColorStop(0.3, t.state === 'warn' ? '#ff7b3b' : '#647694');
          fg.addColorStop(1, '#334155');
          ctx.fillStyle = fg;
          ctx.fillRect(sx + 1, sy + 1, t.w - 2, t.h - 2);
          // Down arrow hint
          const mx = sx + t.w / 2;
          ctx.fillStyle = '#0d1424';
          ctx.fillRect(mx - 1.2, sy + 4, 2.4, 5.5);
          ctx.beginPath();
          ctx.moveTo(mx - 4, sy + 8);
          ctx.lineTo(mx + 4, sy + 8);
          ctx.lineTo(mx, sy + 12.5);
          ctx.closePath();
          ctx.fill();
          break;
        }

        case 'moving': {
          // Subtle glowing underside thruster bar
          ctx.fillStyle = world.accent + '44';
          ctx.fillRect(sx + 3, sy + t.h, t.w - 6, 3);
          ctx.fillStyle = '#080e1c';
          ctx.fillRect(sx, sy, t.w, t.h);
          ctx.fillStyle = world.tileBrick;
          ctx.fillRect(sx + 1, sy + 1, t.w - 2, t.h - 2);
          ctx.fillStyle = world.accent;
          ctx.fillRect(sx + 1, sy + 1, t.w - 2, 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx + 2, sy + 1, t.w - 4, 1);
          // Rivets
          ctx.fillStyle = '#0b1021';
          ctx.fillRect(sx + 3, sy + 7, 2, 2);
          ctx.fillRect(sx + t.w - 5, sy + 7, 2, 2);
          break;
        }

        case 'crusher': {
          // Track rail behind
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(
            t.baseX + t.w / 2 - 2 - camX,
            t.baseY - camY,
            4,
            (t.dropTiles || 4) * TILE_SIZE + t.h
          );
          ctx.fillStyle = '#0c0814';
          ctx.fillRect(sx, sy, t.w, t.h);
          const bg = ctx.createLinearGradient(0, sy, 0, sy + t.h);
          bg.addColorStop(0, t.state === 'warn' ? '#ff7d95' : '#6c5296');
          bg.addColorStop(1, t.state === 'warn' ? '#b82546' : '#31204a');
          ctx.fillStyle = bg;
          ctx.fillRect(sx + 2, sy + 2, t.w - 4, t.h - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(sx + 2, sy + 2, t.w - 4, 2);
          // Expressive glowing angry eyes
          const eyeY = sy + t.h / 2 - 2;
          ctx.fillStyle = '#ffd447';
          ctx.fillRect(sx + 5, eyeY, 6, 4);
          ctx.fillRect(sx + t.w - 11, eyeY, 6, 4);
          ctx.fillStyle = '#0b1021';
          ctx.fillRect(sx + 7, eyeY + 1, 2.5, 2.5);
          ctx.fillRect(sx + t.w - 9.5, eyeY + 1, 2.5, 2.5);
          // Bottom metal teeth
          ctx.fillStyle = '#f1f5f9';
          for (let px = 3; px < t.w - 4; px += 6) {
            ctx.beginPath();
            ctx.moveTo(sx + px, sy + t.h - 2);
            ctx.lineTo(sx + px + 5, sy + t.h - 2);
            ctx.lineTo(sx + px + 2.5, sy + t.h + 2);
            ctx.closePath();
            ctx.fill();
          }
          break;
        }

        case 'saw': {
          const cx = sx + TILE_SIZE / 2;
          const cy = sy + TILE_SIZE / 2;
          const r = t.radius || 7;
          // Draw faint rail path behind saw
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(t.baseX + TILE_SIZE / 2 - camX, t.baseY + TILE_SIZE / 2 - camY);
          ctx.lineTo(
            t.baseX + TILE_SIZE / 2 + (t.dxTiles || 0) * TILE_SIZE - camX,
            t.baseY + TILE_SIZE / 2 + (t.dyTiles || 0) * TILE_SIZE - camY
          );
          ctx.stroke();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t.anim);
          // Sharp metallic teeth
          ctx.fillStyle = '#ff7b3b';
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2;
            ctx.save();
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.moveTo(r - 3, -2.5);
            ctx.lineTo(r + 2, 0);
            ctx.lineTo(r - 3, 2.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(0, 0, r - 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff2f5e';
          ctx.beginPath();
          ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-1, -1, 1.4, 1.4);
          ctx.restore();
          break;
        }

        case 'laser': {
          const color = world.key === 'lava' ? '#ff6f3d' : '#ff2f92';
          ctx.fillStyle = '#1e293b';
          if (t.orient === 'h') {
            ctx.fillRect(sx, sy + 2, 4.5, t.h - 4);
            ctx.fillRect(sx + t.w - 4.5, sy + 2, 4.5, t.h - 4);
          } else {
            ctx.fillRect(sx + 2, sy, t.w - 4, 4.5);
            ctx.fillRect(sx + 2, sy + t.h - 4.5, t.w - 4, 4.5);
          }

          if (t.state === 'warn') {
            ctx.fillStyle = 'rgba(255, 212, 71, 0.72)';
            if (Math.floor(this.time * 18) % 2 === 0) {
              if (t.orient === 'h') ctx.fillRect(sx + 4, sy + t.h / 2 - 0.8, t.w - 8, 1.6);
              else ctx.fillRect(sx + t.w / 2 - 0.8, sy + 4, 1.6, t.h - 8);
            }
          } else if (t.state === 'on') {
            // Soft outer neon bloom
            ctx.globalAlpha = 0.35;
            ctx.fillStyle = color;
            if (t.orient === 'h') ctx.fillRect(sx + 4, sy + 1, t.w - 8, t.h - 2);
            else ctx.fillRect(sx + 1, sy + 4, t.w - 2, t.h - 8);
            ctx.globalAlpha = 1;
            // Solid laser beam
            ctx.fillStyle = color;
            if (t.orient === 'h') {
              ctx.fillRect(sx + 4, sy + 4.5, t.w - 8, t.h - 9);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(sx + 4, sy + t.h / 2 - 1.2, t.w - 8, 2.4);
            } else {
              ctx.fillRect(sx + 4.5, sy + 4, t.w - 9, t.h - 8);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(sx + t.w / 2 - 1.2, sy + 4, 2.4, t.h - 8);
            }
          }
          break;
        }

        case 'fakeFloor': {
          if (t.state === 'gone') break;
          const count = Math.max(1, Math.round(t.w / TILE_SIZE));
          for (let k = 0; k < count; k++) {
            ctx.drawImage(worldTiles.top, sx + k * TILE_SIZE, sy, TILE_SIZE, TILE_SIZE);
          }
          if (Math.sin(this.time * 3.5 + t.baseX) > 0.78) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
            ctx.fillRect(sx + 3, sy + 1, Math.max(4, t.w - 6), 1.5);
          }
          break;
        }

        case 'pushWall': {
          const cols = Math.max(1, Math.round(t.w / TILE_SIZE));
          const rows = Math.max(1, Math.round(t.h / TILE_SIZE));
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              ctx.drawImage(
                r === 0 ? worldTiles.top : worldTiles.fill,
                sx + c * TILE_SIZE,
                sy + r * TILE_SIZE,
                TILE_SIZE,
                TILE_SIZE
              );
            }
          }
          ctx.strokeStyle = 'rgba(255, 212, 71, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + 0.5, sy + 0.5, t.w - 1, t.h - 1);
          break;
        }

        case 'toggleBlock': {
          if (t.state === 'on') {
            ctx.fillStyle = '#080e1c';
            ctx.fillRect(sx, sy, t.w, t.h);
            ctx.fillStyle = world.accent;
            ctx.fillRect(sx + 1, sy + 1, t.w - 2, t.h - 2);
            ctx.fillStyle = '#13203d';
            ctx.fillRect(sx + 3, sy + 3, t.w - 6, t.h - 6);
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(sx + 2, sy + 1, t.w - 4, 1.5);
          } else {
            ctx.strokeStyle = world.accent;
            ctx.globalAlpha = 0.42;
            ctx.setLineDash([2.5, 2.5]);
            ctx.strokeRect(sx + 1, sy + 1, t.w - 2, t.h - 2);
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
          }
          break;
        }

        case 'lava': {
          const topCol = world.key === 'forest' ? '#a8ff8c' : world.key === 'frozen' ? '#bdf5ff' : '#ffe066';
          const midCol = world.key === 'forest' ? '#29cf66' : world.key === 'frozen' ? '#2d8be6' : '#ff5a1f';
          const deepCol = world.key === 'forest' ? '#105c38' : world.key === 'frozen' ? '#143b70' : '#8a1414';
          const lg = ctx.createLinearGradient(0, sy + 2, 0, sy + t.h);
          lg.addColorStop(0, midCol);
          lg.addColorStop(1, deepCol);
          ctx.fillStyle = lg;
          ctx.fillRect(sx, sy + 3.5, t.w, t.h - 3.5);
          // Bright animated undulating surface crest
          for (let px = 0; px < t.w; px += 4) {
            const wave = Math.sin(this.time * 5 + (sx + px) * 0.25) * 1.3;
            ctx.fillStyle = topCol;
            ctx.fillRect(sx + px, sy + 2.5 + wave, 4, 2);
          }
          break;
        }

        case 'bounce': {
          ctx.save();
          const stretch = 1 + t.anim * 0.35;
          ctx.translate(sx + 8, sy + 16);
          ctx.scale(1 / Math.sqrt(stretch), stretch);
          ctx.drawImage(atlas.bounce, -8, -16, TILE_SIZE, TILE_SIZE);
          ctx.restore();
          break;
        }

        default:
          break;
      }
    }
  }
}
