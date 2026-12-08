export class Input {
  keys = new Set<string>();
  touchX = 0;
  touchY = 0;
  touchJump = false;
  yaw = 0;
  zoom = 10.5;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private controller = new AbortController();
  tilt = 0;
  onPause = () => {};
  onRestart = () => {};
  onSound = () => {};
  onGesture = () => {};

  constructor(canvas: HTMLCanvasElement) {
    const options = { signal: this.controller.signal };
    window.addEventListener('keydown', e => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'Escape' || e.code === 'KeyP') this.onPause();
        if (e.code === 'KeyR') this.onRestart();
        if (e.code === 'KeyM') this.onSound();
      }
      this.keys.add(e.code);
      this.onGesture();
    }, options);
    window.addEventListener('keyup', e => this.keys.delete(e.code), options);
    window.addEventListener('blur', () => { this.keys.clear(); this.touchJump = false; this.touchX = this.touchY = 0; }, options);
    canvas.addEventListener('pointerdown', e => {
      this.dragging = true; this.lastX = e.clientX; this.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId); this.onGesture();
    }, options);
    canvas.addEventListener('pointerup', () => { this.dragging = false; }, options);
    canvas.addEventListener('pointercancel', () => { this.dragging = false; }, options);
    canvas.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      this.yaw -= (e.clientX - this.lastX) * .004;
      this.tilt = Math.max(-1.5, Math.min(3, this.tilt + (e.clientY - this.lastY) * .015));
      this.lastX = e.clientX; this.lastY = e.clientY;
    }, options);
    canvas.addEventListener('wheel', e => {
      e.preventDefault(); this.zoom = Math.max(6, Math.min(17, this.zoom + e.deltaY * .008));
    }, { ...options, passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault(), options);
  }
  dispose() { this.controller.abort(); this.keys.clear(); }
  read(dt: number) {
    const k = this.keys;
    let x = Number(k.has('KeyD') || k.has('ArrowRight')) - Number(k.has('KeyA') || k.has('ArrowLeft')) + this.touchX;
    let y = Number(k.has('KeyS') || k.has('ArrowDown')) - Number(k.has('KeyW') || k.has('ArrowUp')) + this.touchY;
    let jump = k.has('Space') || this.touchJump;
    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const dead = (v: number) => Math.abs(v) > .18 ? v : 0;
      x += dead(pad.axes[0] ?? 0); y += dead(pad.axes[1] ?? 0);
      this.yaw -= dead(pad.axes[2] ?? 0) * dt * 2;
      jump ||= pad.buttons[0]?.pressed ?? false;
    }
    if (k.has('KeyQ')) this.yaw += dt * 1.5;
    if (k.has('KeyE')) this.yaw -= dt * 1.5;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    return { x, y, jump, sprint: k.has('ShiftLeft') || k.has('ShiftRight') };
  }
}
