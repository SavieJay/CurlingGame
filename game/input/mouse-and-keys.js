// Mouse and keyboard, turned into what a curler does: point, set weight, flip the handle, hold, let go, scrub.

export class MouseAndKeys {
  constructor(surface) {
    this.pointer = { x: 0, y: 0, moved: false };
    this.holding = false;
    this.keys = new Set();
    this.scrub = 0;
    this.scrubY = 0;
    this.on = {};
    surface.addEventListener('pointermove', (e) => this.movePointer(e));
    surface.addEventListener('pointerdown', (e) => {
      this.movePointer(e);
      if (e.button === 2) return this.send('flip');
      if (e.button !== 0) return;
      surface.setPointerCapture?.(e.pointerId);
      this.scrubY = e.offsetY;
      this.press();
    });
    addEventListener('pointerup', (e) => e.button === 0 && this.letGo());
    addEventListener('pointercancel', () => this.letGo());
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    surface.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.send('weight', -Math.sign(e.deltaY) * (e.shiftKey ? 0.5 : 1.5));
    }, { passive: false });
    addEventListener('keydown', (e) => this.keyDown(e));
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.letGo();
    });
    addEventListener('blur', () => {
      this.keys.clear();
      this.letGo();
    });
  }

  send(name, ...details) {
    this.on[name]?.(...details);
  }

  movePointer(e) {
    const dx = e.offsetX - this.pointer.x;
    const dy = e.offsetY - this.pointer.y;
    if (this.holding) this.scrub += Math.hypot(dx, dy);
    this.pointer = { x: e.offsetX, y: e.offsetY, moved: true };
  }

  press() {
    if (this.holding) return;
    this.holding = true;
    this.scrub = 0;
    this.send('press');
  }

  letGo() {
    if (!this.holding) return;
    this.holding = false;
    this.send('letGo');
  }

  keyDown(e) {
    if (e.target.closest?.('button, input, select') && (e.code === 'Space' || e.code === 'Enter')) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'Space') this.press();
    if (e.code === 'KeyQ' || e.code === 'KeyE' || e.code === 'KeyX') this.send('flip', e.code === 'KeyQ' ? -1 : e.code === 'KeyE' ? 1 : 0);
    if (e.code === 'Escape' || e.code === 'KeyP') this.send('pause');
    if (e.code === 'KeyM') this.send('mute');
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (digit) this.send('number', Number(digit[1]) - 1);
  }

  axis(minus, plus) {
    const down = (codes) => codes.some((c) => this.keys.has(c));
    return (down(plus) ? 1 : 0) - (down(minus) ? 1 : 0);
  }

  get upDown() {
    return this.axis(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']);
  }

  get leftRight() {
    return this.axis(['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']);
  }

  get hurrying() {
    return this.keys.has('KeyF');
  }

  /** How hard the mouse has been scrubbed since last asked, 0..1; a held space bar is a steady brush. */
  takeScrub(dt) {
    const rate = this.scrub / Math.max(dt, 0.001);
    this.scrub = 0;
    this.scrubRate = (this.scrubRate ?? 0) * Math.exp(-7 * dt) + rate * (1 - Math.exp(-7 * dt));
    this.scrubY += (this.pointer.y - this.scrubY) * (1 - Math.exp(-5 * dt));
    if (!this.holding) return 0;
    if (this.keys.has('Space')) return 0.92;
    return Math.min(1, 0.25 + this.scrubRate / 620);
  }
}
