import { PHYSICS } from '../config.js';
import { applyHorizontalPhysics, applyVerticalPhysics } from '../physics/physics.js';
import { moveAndCollide } from '../physics/collision.js';

export class Player {
  constructor() {
    this.w = PHYSICS.PLAYER_W;
    this.h = PHYSICS.PLAYER_H;
    this.reset(32, 32);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.conveyorVx = 0;
    this.facing = 1;
    this.onGround = false;
    this.wasOnGround = false;
    this.onWall = 0;
    this.hitCeiling = false;
    this.ceilingHitObj = null;
    this.groundSurface = 'normal';
    this.standingPlatform = null;

    this.coyoteTimer = 0;
    this.jumpBuffer = 0;

    this.alive = true;
    this.deathType = 'spike';
    this.deathTimer = 0;
    this.deathSpin = 0;
    this.deathVx = 0;
    this.deathVy = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.animTime = 0;
    this.invuln = 0;
    this.reachedGoal = false;
  }

  get cx() {
    return this.x + this.w / 2;
  }

  get cy() {
    return this.y + this.h / 2;
  }

  bounce(velocity = PHYSICS.BOUNCE_VEL) {
    this.vy = velocity;
    this.onGround = false;
    this.coyoteTimer = 0;
    this.squashX = 0.72;
    this.squashY = 1.35;
  }

  kill(type = 'spike') {
    if (!this.alive || this.reachedGoal) return false;
    this.alive = false;
    this.deathType = type;
    this.deathTimer = 0;
    this.deathSpin = 0;
    this.deathVx = (type === 'crusher' ? 0 : -this.facing * 55);
    this.deathVy = type === 'crusher' ? -20 : type === 'pit' ? -120 : -185;
    this.squashX = type === 'crusher' ? 1.75 : 1.15;
    this.squashY = type === 'crusher' ? 0.35 : 0.9;
    return true;
  }

  update(dt, input, solids, oneWays, events) {
    this.animTime += dt;
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    if (!this.alive) {
      this.deathTimer += dt;
      if (this.deathType !== 'crusher') {
        this.deathVy += 540 * dt;
        this.x += this.deathVx * dt;
        this.y += this.deathVy * dt;
        this.deathSpin += dt * 11 * (this.facing || 1);
      }
      return;
    }

    if (this.reachedGoal) {
      this.vx *= 0.85;
      this.vy = Math.min(this.vy + 180 * dt, 60);
      this.y -= 28 * dt;
      return;
    }

    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);

    // Coyote time & jump buffering for crisp platforming feel
    if (this.onGround) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      this.jumpBuffer = PHYSICS.JUMP_BUFFER;
    } else {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    }

    // Carry player with moving platform they're standing on
    if (this.standingPlatform && (this.standingPlatform.dx || this.standingPlatform.dy)) {
      this.x += this.standingPlatform.dx || 0;
      this.y += this.standingPlatform.dy || 0;
    }

    applyHorizontalPhysics(this, input.moveAxis, dt);

    if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
      this.vy = PHYSICS.JUMP_VEL;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.squashX = 0.78;
      this.squashY = 1.28;
      if (events && events.onJump) events.onJump(this.cx, this.y + this.h);
    }

    applyVerticalPhysics(this, dt, input.jumpHeld, input.jumpReleased);

    this.wasOnGround = this.onGround;
    const preVy = this.vy;
    const push = this.conveyorVx || 0;
    this.vx += push;
    moveAndCollide(this, dt, solids, oneWays);
    if (this.onWall !== 0) {
      this.vx = 0;
    } else {
      this.vx -= push;
    }

    // Landing feedback
    if (!this.wasOnGround && this.onGround && preVy > 90) {
      this.squashX = 1.28;
      this.squashY = 0.74;
      if (events && events.onLand) events.onLand(this.cx, this.y + this.h, preVy);
    }
  }

  getAnimationFrame() {
    if (!this.alive) return 'dead';
    if (!this.onGround) {
      return this.vy < -10 ? 'jump' : 'fall';
    }
    if (Math.abs(this.vx) > 12) {
      const idx = Math.floor(this.animTime * 11) % 4;
      return `run${idx}`;
    }
    const blinkCycle = this.animTime % 3.6;
    if (blinkCycle > 3.46) return 'idleBlink';
    return Math.floor(this.animTime * 2.5) % 2 === 0 ? 'idle0' : 'idle1';
  }

  render(ctx, atlas, camX, camY) {
    if (this.invuln > 0 && Math.floor(this.invuln * 18) % 2 === 0) return;

    const frameName = this.getAnimationFrame();
    const sprite = atlas.hero[frameName] || atlas.hero.idle0;

    // Grounded soft oval shadow when alive
    if (this.alive && this.onGround) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(this.cx - camX, this.y + this.h - 0.5 - camY, 6, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    const px = this.cx - camX;
    const py = this.y + this.h - camY;
    ctx.translate(px, py);

    if (!this.alive && this.deathType !== 'crusher') {
      ctx.translate(0, -8);
      ctx.rotate(this.deathSpin);
      ctx.translate(0, 8);
    }

    ctx.scale(this.facing * this.squashX, this.squashY);

    // Warm radiant lantern aura behind hero for crystal-clear figure-ground separation
    if (this.alive) {
      const aura = ctx.createRadialGradient(0, -8, 1, 0, -8, 18);
      aura.addColorStop(0, 'rgba(141, 255, 87, 0.34)');
      aura.addColorStop(0.55, 'rgba(141, 255, 87, 0.1)');
      aura.addColorStop(1, 'rgba(141, 255, 87, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -8, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(sprite, -8, -15, 16, 16);
    ctx.restore();
  }
}
