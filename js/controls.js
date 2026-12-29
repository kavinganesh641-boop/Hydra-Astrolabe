/**
 * Hydra Astrolabe - Interactive Ring Rotation Controls (Phase 4)
 * Supports pointer click/drag on canvas rings, Arrow/WASD keyboard controls,
 * and on-screen ring selector + rotate buttons.
 */

export class RingControls {
  /**
   * @param {Object} opts
   * @param {HTMLCanvasElement} opts.canvas
   * @param {import('./astrolabeRenderer.js').AstrolabeRenderer} opts.renderer
   * @param {() => Array} opts.getRings
   * @param {(index: number) => void} opts.onSelectRing
   * @param {(index: number, deltaDeg: number) => void} opts.onRotateStep
   */
  constructor({ canvas, renderer, getRings, onSelectRing, onRotateStep }) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.getRings = getRings;
    this.onSelectRing = onSelectRing;
    this.onRotateStep = onRotateStep;

    this.draggingRing = -1;
    this.lastPointerAngle = 0;
    this.accumulatedDrag = 0;

    this.bindPointer();
    this.bindKeyboard();
  }

  getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  getPointerAngleDeg(x, y) {
    const dx = x - this.renderer.cx;
    const dy = y - this.renderer.cy;
    return (Math.atan2(dy, dx) * 180) / Math.PI;
  }

  bindPointer() {
    this.canvas.addEventListener('pointerdown', (e) => {
      const { x, y } = this.getCanvasCoords(e);
      const extraTolerance = e.pointerType === 'touch' ? 14 : 0;
      const hitIdx = this.renderer.hitTestRing(x, y, extraTolerance);
      if (hitIdx === -1) return;

      this.onSelectRing(hitIdx);
      this.draggingRing = hitIdx;
      this.lastPointerAngle = this.getPointerAngleDeg(x, y);
      this.accumulatedDrag = 0;
      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.style.cursor = 'grabbing';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const { x, y } = this.getCanvasCoords(e);

      if (this.draggingRing === -1) {
        const hoverIdx = this.renderer.hitTestRing(x, y);
        this.canvas.style.cursor = hoverIdx !== -1 ? 'grab' : 'default';
        return;
      }

      const rings = this.getRings();
      const ring = rings[this.draggingRing];
      if (!ring) return;

      const currentAngle = this.getPointerAngleDeg(x, y);
      let delta = currentAngle - this.lastPointerAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;

      this.lastPointerAngle = currentAngle;
      this.accumulatedDrag += delta;

      const step = ring.step || 30;
      while (Math.abs(this.accumulatedDrag) >= step) {
        const dir = Math.sign(this.accumulatedDrag);
        this.onRotateStep(this.draggingRing, dir * step);
        this.accumulatedDrag -= dir * step;
      }
    });

    const endDrag = (e) => {
      if (this.draggingRing !== -1) {
        this.draggingRing = -1;
        this.accumulatedDrag = 0;
        this.canvas.style.cursor = 'grab';
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
        return;
      }

      const rings = this.getRings();
      if (!rings.length) return;

      const currentIdx = this.renderer.selectedRingIndex;
      const ring = rings[currentIdx];
      const step = ring ? ring.step : 30;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          this.onSelectRing((currentIdx - 1 + rings.length) % rings.length);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          this.onSelectRing((currentIdx + 1) % rings.length);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          this.onRotateStep(currentIdx, -step);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          this.onRotateStep(currentIdx, step);
          break;
        default: {
          const num = Number.parseInt(e.key, 10);
          if (num >= 1 && num <= rings.length) {
            this.onSelectRing(num - 1);
          }
          break;
        }
      }
    });
  }
}
