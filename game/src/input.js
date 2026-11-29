// Pointer + keyboard state shared by the tools layer.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.x = 0; this.y = 0; this.down = false; this.rightDown = false;
    this.wheel = 0; this.keys = new Set();
    this.onDown = null; this.onUp = null; this.onMove = null; this.onWheel = null; this.onRight = null;
    canvas.addEventListener('pointerdown', (e) => {
      const p = this.toWorld(e);
      this.x = p.x; this.y = p.y;
      if (e.button === 2) { this.rightDown = true; if (this.onRight) this.onRight(p.x, p.y); return; }
      this.down = true;
      canvas.setPointerCapture(e.pointerId);
      if (this.onDown) this.onDown(p.x, p.y, e);
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = this.toWorld(e);
      this.x = p.x; this.y = p.y;
      if (this.onMove) this.onMove(p.x, p.y, e);
    });
    canvas.addEventListener('pointerup', (e) => {
      const p = this.toWorld(e);
      this.down = false; this.rightDown = false;
      if (this.onUp) this.onUp(p.x, p.y, e);
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.wheel += e.deltaY;
      if (this.onWheel) this.onWheel(e.deltaY);
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      this.keys.add(e.key.toLowerCase());
      if (this.onKey) this.onKey(e.key.toLowerCase(), e);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
  }
  toWorld(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (this.canvas.width / r.width),
      y: (e.clientY - r.top) * (this.canvas.height / r.height),
    };
  }
}
