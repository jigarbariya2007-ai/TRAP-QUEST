export class KeyboardController {
  constructor(input, callbacks = {}) {
    this.input = input;
    this.callbacks = callbacks;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }

  _onKeyDown(e) {
    const code = e.code;
    const isPlaying = this.callbacks.isPlaying ? this.callbacks.isPlaying() : false;

    if (
      isPlaying &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)
    ) {
      e.preventDefault();
    }

    if (code === 'ArrowLeft' || code === 'KeyA') this.input.setSource('kbLeft', true);
    if (code === 'ArrowRight' || code === 'KeyD') this.input.setSource('kbRight', true);
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      this.input.setSource('kbJump', true);
    }

    if (e.repeat) return;

    if (code === 'Escape' || code === 'KeyP') {
      if (this.callbacks.onPauseKey) this.callbacks.onPauseKey();
    } else if (code === 'KeyR' && isPlaying) {
      this.input.queueAction('restart');
    } else if (code === 'KeyM') {
      if (this.callbacks.onMuteKey) this.callbacks.onMuteKey();
    }
  }

  _onKeyUp(e) {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') this.input.setSource('kbLeft', false);
    if (code === 'ArrowRight' || code === 'KeyD') this.input.setSource('kbRight', false);
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      this.input.setSource('kbJump', false);
    }
  }

  _onBlur() {
    this.input.setSource('kbLeft', false);
    this.input.setSource('kbRight', false);
    this.input.setSource('kbJump', false);
  }
}
