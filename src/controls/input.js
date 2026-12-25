export class InputState {
  constructor() {
    this.sources = {
      kbLeft: false,
      kbRight: false,
      kbJump: false,
      touchLeft: false,
      touchRight: false,
      touchJump: false,
    };
    this.prevJump = false;
    this.jumpPressed = false;
    this.jumpReleased = false;
    this.actions = {
      pause: false,
      restart: false,
      mute: false,
    };
  }

  setSource(key, value) {
    this.sources[key] = Boolean(value);
  }

  queueAction(name) {
    if (name in this.actions) {
      this.actions[name] = true;
    }
  }

  consumeAction(name) {
    const active = Boolean(this.actions[name]);
    if (active) this.actions[name] = false;
    return active;
  }

  get left() {
    return this.sources.kbLeft || this.sources.touchLeft;
  }

  get right() {
    return this.sources.kbRight || this.sources.touchRight;
  }

  get moveAxis() {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  }

  get jumpHeld() {
    return this.sources.kbJump || this.sources.touchJump;
  }

  beginStep() {
    const held = this.jumpHeld;
    this.jumpPressed = held && !this.prevJump;
    this.jumpReleased = !held && this.prevJump;
    this.prevJump = held;
  }

  clearAll() {
    for (const k of Object.keys(this.sources)) {
      this.sources[k] = false;
    }
    this.prevJump = false;
    this.jumpPressed = false;
    this.jumpReleased = false;
  }
}
