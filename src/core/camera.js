export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.viewW = 384;
    this.viewH = 216;
    this.worldW = 384;
    this.worldH = 216;
    this.shakeMag = 0;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.lookAhead = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  setViewport(viewW, viewH) {
    this.viewW = viewW;
    this.viewH = viewH;
  }

  setWorldBounds(worldW, worldH) {
    this.worldW = worldW;
    this.worldH = worldH;
  }

  snapTo(targetX, targetY) {
    this.x = targetX - this.viewW / 2;
    this.y = targetY - this.viewH / 2;
    this._clamp();
  }

  shake(intensity = 5, duration = 0.22, reducedMotion = false) {
    if (reducedMotion) {
      intensity *= 0.2;
      duration *= 0.5;
    }
    this.shakeMag = Math.max(this.shakeMag, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
  }

  update(dt, targetX, targetY, facing = 1, reducedMotion = false) {
    const desiredLook = reducedMotion ? 0 : facing * 24;
    this.lookAhead += (desiredLook - this.lookAhead) * Math.min(1, dt * 5);

    const desiredX = targetX + this.lookAhead - this.viewW / 2;
    const desiredY = targetY - this.viewH * 0.55;

    const smoothX = Math.min(1, dt * 9);
    const smoothY = Math.min(1, dt * 7);
    this.x += (desiredX - this.x) * smoothX;
    this.y += (desiredY - this.y) * smoothY;
    this._clamp();

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeDuration > 0 ? this.shakeTime / this.shakeDuration : 0;
      const mag = this.shakeMag * decay;
      this.offsetX = (Math.random() * 2 - 1) * mag;
      this.offsetY = (Math.random() * 2 - 1) * mag;
      if (this.shakeTime <= 0) {
        this.shakeMag = 0;
        this.shakeDuration = 0;
        this.offsetX = 0;
        this.offsetY = 0;
      }
    } else {
      this.offsetX = 0;
      this.offsetY = 0;
    }
  }

  _clamp() {
    if (this.worldW <= this.viewW) {
      this.x = (this.worldW - this.viewW) / 2;
    } else {
      this.x = Math.max(0, Math.min(this.x, this.worldW - this.viewW));
    }

    if (this.worldH <= this.viewH) {
      this.y = (this.worldH - this.viewH) / 2;
    } else {
      this.y = Math.max(0, Math.min(this.y, this.worldH - this.viewH));
    }
  }

  get renderX() {
    return Math.round(this.x + this.offsetX);
  }

  get renderY() {
    return Math.round(this.y + this.offsetY);
  }
}
