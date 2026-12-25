export class TouchController {
  constructor(input) {
    this.input = input;
    this.container = document.getElementById('touch-controls');
    this.btnLeft = document.getElementById('touch-left');
    this.btnRight = document.getElementById('touch-right');
    this.btnJump = document.getElementById('touch-jump');
    this.activePointers = {
      left: new Set(),
      right: new Set(),
      jump: new Set(),
    };
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
    this.mode = 'auto';
  }

  attach() {
    this._bindButton(this.btnLeft, 'left', 'touchLeft');
    this._bindButton(this.btnRight, 'right', 'touchRight');
    this._bindButton(this.btnJump, 'jump', 'touchJump');

    // Prevent unwanted scrolling/zooming during gameplay on touchscreens
    document.addEventListener(
      'touchmove',
      (e) => {
        if (this.container && !this.container.classList.contains('hidden')) {
          if (e.target.closest('#touch-controls') || e.target.id === 'game-canvas') {
            e.preventDefault();
          }
        }
      },
      { passive: false }
    );
  }

  _bindButton(btn, key, sourceKey) {
    if (!btn) return;
    const update = () => {
      const pressed = this.activePointers[key].size > 0;
      this.input.setSource(sourceKey, pressed);
      btn.classList.toggle('pressed', pressed);
    };

    const down = (e) => {
      e.preventDefault();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if unsupported
      }
      this.activePointers[key].add(e.pointerId);
      update();
    };

    const up = (e) => {
      e.preventDefault();
      this.activePointers[key].delete(e.pointerId);
      update();
    };

    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setMode(mode) {
    this.mode = mode;
  }

  setVisible(playing) {
    if (!this.container) return;
    const shouldShow =
      playing &&
      (this.mode === 'on' || (this.mode === 'auto' && (this.isTouchDevice || window.innerWidth <= 860)));
    this.container.classList.toggle('hidden', !shouldShow);
    if (!shouldShow) {
      this.releaseAll();
    }
  }

  releaseAll() {
    for (const key of ['left', 'right', 'jump']) {
      this.activePointers[key].clear();
    }
    this.input.setSource('touchLeft', false);
    this.input.setSource('touchRight', false);
    this.input.setSource('touchJump', false);
    this.btnLeft?.classList.remove('pressed');
    this.btnRight?.classList.remove('pressed');
    this.btnJump?.classList.remove('pressed');
  }
}
