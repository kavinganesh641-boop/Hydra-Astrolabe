/**
 * Hydra Astrolabe - Canvas Rendering Engine (Phase 2)
 * Renders concentric rotating rings, degree ticks, constellation markers,
 * and the central Hydra core with high-DPI support.
 */

import { isRingAligned } from './puzzleGenerator.js';
import { computeBeamStates } from './beamEngine.js';
import { ParticleSystem } from './particles.js';

const CONSTELLATIONS = [
  { glyph: '♈', name: 'Aries' },
  { glyph: '♉', name: 'Taurus' },
  { glyph: '♊', name: 'Gemini' },
  { glyph: '♋', name: 'Cancer' },
  { glyph: '♌', name: 'Leo' },
  { glyph: '♍', name: 'Virgo' },
  { glyph: '♎', name: 'Libra' },
  { glyph: '♏', name: 'Scorpius' },
  { glyph: '♐', name: 'Sagittarius' },
  { glyph: '♑', name: 'Capricornus' },
  { glyph: '♒', name: 'Aquarius' },
  { glyph: '♓', name: 'Pisces' },
];

export class AstrolabeRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rings = [];
    this.hydraHeadsList = [];
    this.shieldState = null;
    this.particles = new ParticleSystem();
    this.selectedRingIndex = 0;
    this.reducedMotion = false;
    this.showRingLabels = false;
    this.hydraHeads = 3;
    this.onFrame = null;
    this.rafId = null;
    this.time = 0;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  /**
   * Resize canvas to match container with devicePixelRatio scaling.
   */
  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;

    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(280, Math.floor(rect.width));
    const height = Math.max(300, Math.floor(rect.height));

    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.width = width;
    this.height = height;
    this.cx = width / 2;
    this.cy = height / 2;
    this.maxRadius = Math.min(width, height) * 0.4;
  }

  /**
   * @param {Array<{angle: number, targetAngle: number, color: string, speed?: number}>} rings
   */
  setRings(rings) {
    this.rings = rings;
  }

  /**
   * @param {number} index
   */
  setSelectedRing(index) {
    this.selectedRingIndex = index;
  }

  /**
   * @param {number} count
   */
  setHydraHeads(count) {
    this.hydraHeads = Math.max(1, count);
  }

  /**
   * @param {Array} heads
   */
  setHydraHeadsList(heads) {
    this.hydraHeadsList = heads || [];
  }

  /**
   * @param {Object} shieldState
   */
  setShieldState(shieldState) {
    this.shieldState = shieldState;
  }

  /**
   * @param {{reducedMotion?: boolean, showRingLabels?: boolean}} opts
   */
  setAccessibility(opts) {
    this.reducedMotion = Boolean(opts.reducedMotion);
    this.showRingLabels = Boolean(opts.showRingLabels);
  }

  /**
   * @param {(dt: number) => void} callback
   */
  setOnFrame(callback) {
    this.onFrame = callback;
  }

  start() {
    if (this.rafId !== null) return;
    let last = performance.now();

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.time += dt;

      // Smoothly interpolate ring angle toward desiredAngle (or instant-snap in reducedMotion)
      for (const ring of this.rings) {
        if (typeof ring.desiredAngle === 'number') {
          if (this.reducedMotion) {
            ring.angle = ((ring.desiredAngle % 360) + 360) % 360;
          } else {
            let diff = ((ring.desiredAngle - ring.angle + 540) % 360) - 180;
            const maxDelta = (ring.rotationSpeed || 240) * dt;
            if (Math.abs(diff) <= maxDelta) {
              ring.angle = ((ring.desiredAngle % 360) + 360) % 360;
            } else {
              ring.angle = ((ring.angle + Math.sign(diff) * maxDelta) % 360 + 360) % 360;
            }
          }
        }
      }

      if (this.onFrame) {
        this.onFrame(dt);
      }

      if (!this.reducedMotion) {
        this.particles.update(dt, this.width, this.height);
      }
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
  }

  /**
   * Returns the pixel radius for a given ring index.
   * @param {number} index
   */
  getRingRadius(index) {
    const count = this.rings.length;
    if (!count || !this.maxRadius) return 0;
    const minR = this.maxRadius * 0.31;
    const maxR = this.maxRadius * 0.77;
    const step = count > 1 ? (maxR - minR) / (count - 1) : 0;
    return maxR - index * step;
  }

  /**
   * Finds the closest ring index to a canvas-local (x, y) point, or -1 if outside.
   * @param {number} x
   * @param {number} y
   */
  hitTestRing(x, y, extraTolerance = 0) {
    const dist = Math.hypot(x - this.cx, y - this.cy);
    let bestIdx = -1;
    let bestDiff = Infinity;

    for (let i = 0; i < this.rings.length; i++) {
      const r = this.getRingRadius(i);
      const diff = Math.abs(dist - r);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }

    const threshold = Math.max(18, this.maxRadius * 0.09) + extraTolerance;
    return bestDiff <= threshold ? bestIdx : -1;
  }

  triggerRingAlignBurst(ringIndex) {
    if (this.reducedMotion) return;
    const ring = this.rings[ringIndex];
    if (!ring || !this.maxRadius) return;
    const r = this.getRingRadius(ringIndex);
    this.particles.emitRingAlignBurst(this.cx, this.cy, r, ring.targetAngle, '#34d399');
  }

  triggerVictoryBurst() {
    if (this.reducedMotion || !this.maxRadius) return;
    this.particles.emitVictoryBurst(this.cx, this.cy, this.maxRadius);
  }

  render() {
    const { ctx, width, height, cx, cy, maxRadius } = this;
    if (!ctx || !maxRadius) return;

    ctx.clearRect(0, 0, width, height);

    this.particles.renderBackground(ctx, width, height, cx, cy, maxRadius);
    this.drawOuterDial(cx, cy, maxRadius);
    this.drawConstellationMarkers(cx, cy, maxRadius * 0.91);
    this.drawStarlightBeams(cx, cy, maxRadius);
    this.drawTargetBeacons(cx, cy, maxRadius);
    this.drawConcentricRings(cx, cy, maxRadius);
    this.drawOrbitingHydraHeads(cx, cy, maxRadius * 1.07);
    this.drawAstralShieldAndFlash(cx, cy, maxRadius);
    this.drawHydraCore(cx, cy, maxRadius * 0.22);
    this.particles.renderBursts(ctx);
  }

  drawOuterDial(cx, cy, radius) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(cx, cy);

    // Outer celestial rim
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(110, 193, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Degree ticks every 5 degrees
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      const isMedium = deg % 15 === 0 && !isMajor;

      const inner = radius - (isMajor ? 14 : isMedium ? 9 : 5);
      const x1 = Math.cos(rad) * inner;
      const y1 = Math.sin(rad) * inner;
      const x2 = Math.cos(rad) * radius;
      const y2 = Math.sin(rad) * radius;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = isMajor
        ? 'rgba(245, 196, 81, 0.85)'
        : isMedium
          ? 'rgba(92, 225, 230, 0.5)'
          : 'rgba(147, 164, 196, 0.28)';
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.stroke();

      if (isMajor) {
        const labelR = radius + 14;
        ctx.fillStyle = 'rgba(238, 244, 255, 0.7)';
        ctx.font = '600 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${deg}°`, Math.cos(rad) * labelR, Math.sin(rad) * labelR);
      }
    }

    ctx.restore();
  }

  drawConstellationMarkers(cx, cy, radius) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(cx, cy);

    // Subtle zodiac guide ring
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.14)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    CONSTELLATIONS.forEach((item, i) => {
      const deg = i * 30;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x = Math.cos(rad) * radius;
      const y = Math.sin(rad) * radius;

      // Star node
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 196, 81, 0.85)';
      ctx.fill();

      // Constellation glyph slightly inward
      const gx = Math.cos(rad) * (radius - 16);
      const gy = Math.sin(rad) * (radius - 16);
      ctx.fillStyle = 'rgba(147, 164, 196, 0.75)';
      ctx.font = '12px "Segoe UI Symbol", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.glyph, gx, gy);
    });

    ctx.restore();
  }

  drawStarlightBeams(cx, cy, maxRadius) {
    const { ctx, rings, time } = this;
    if (!rings.length) return;

    const { beams, allAligned } = computeBeamStates(
      rings,
      (idx) => this.getRingRadius(idx),
      maxRadius
    );

    const coreStart = maxRadius * 0.2;

    beams.forEach((beam) => {
      const rad = ((beam.angle - 90) * Math.PI) / 180;
      const sx = cx + Math.cos(rad) * coreStart;
      const sy = cy + Math.sin(rad) * coreStart;
      const ex = cx + Math.cos(rad) * beam.endRadius;
      const ey = cy + Math.sin(rad) * beam.endRadius;

      ctx.save();

      // Outer beam glow
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = beam.isAligned
        ? 'rgba(52, 211, 153, 0.45)'
        : 'rgba(245, 196, 81, 0.2)';
      ctx.lineWidth = beam.isAligned ? 7 : 3.5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Bright inner starlight ray
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = beam.isAligned ? '#a7f3d0' : beam.color;
      ctx.lineWidth = beam.isAligned ? 2.4 : 1.4;
      ctx.stroke();

      // Endpoint flare (starburst on outer rim if aligned, spark if blocked)
      ctx.beginPath();
      ctx.arc(ex, ey, beam.isAligned ? 5 + Math.sin(time * 6) * 1.2 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = beam.isAligned ? '#34d399' : '#f5c451';
      ctx.fill();

      ctx.restore();
    });

    // Full-alignment harmonic resonance ring
    if (allAligned) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(52, 211, 153, ${0.45 + Math.sin(time * 5) * 0.25})`;
      ctx.lineWidth = 3;
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 18;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawTargetBeacons(cx, cy, maxRadius) {
    const { ctx, rings, time } = this;
    if (!rings.length) return;

    const pulse = 1 + Math.sin(time * 4) * 0.18;

    rings.forEach((ring, idx) => {
      const rad = ((ring.targetAngle - 90) * Math.PI) / 180;
      const ringR = this.getRingRadius(idx);
      const outerR = maxRadius * 0.85;
      const aligned = isRingAligned(ring);

      const x1 = cx + Math.cos(rad) * ringR;
      const y1 = cy + Math.sin(rad) * ringR;
      const x2 = cx + Math.cos(rad) * outerR;
      const y2 = cy + Math.sin(rad) * outerR;

      ctx.save();
      // Subtle guide ray from ring radius to outer beacon
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = aligned ? 'rgba(52, 211, 153, 0.55)' : 'rgba(245, 196, 81, 0.22)';
      ctx.setLineDash(aligned ? [] : [4, 5]);
      ctx.lineWidth = aligned ? 2 : 1.2;
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing target star beacon on outer rim
      const bx = cx + Math.cos(rad) * maxRadius;
      const by = cy + Math.sin(rad) * maxRadius;

      ctx.beginPath();
      ctx.arc(bx, by, (aligned ? 7.5 : 6) * pulse, 0, Math.PI * 2);
      ctx.fillStyle = aligned ? 'rgba(52, 211, 153, 0.28)' : 'rgba(245, 196, 81, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = aligned ? '#34d399' : ring.color;
      ctx.shadowColor = aligned ? '#34d399' : ring.color;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.restore();
    });
  }

  drawConcentricRings(cx, cy, maxRadius) {
    const { ctx, rings, selectedRingIndex } = this;
    const count = rings.length;
    if (count === 0) return;

    const minR = maxRadius * 0.31;
    const maxR = maxRadius * 0.77;
    const step = count > 1 ? (maxR - minR) / (count - 1) : 0;

    rings.forEach((ring, idx) => {
      const r = maxR - idx * step;
      const isSelected = idx === selectedRingIndex;
      const aligned = isRingAligned(ring);
      const rad = ((ring.angle - 90) * Math.PI) / 180;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rad);

      // Ring body (highlighted if selected or aligned)
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = aligned ? '#34d399' : ring.color;
      ctx.lineWidth = aligned ? 4.5 : isSelected ? 4 : 2.5;
      if (aligned || isSelected) {
        ctx.shadowColor = aligned ? '#34d399' : ring.color;
        ctx.shadowBlur = aligned ? 16 : 12;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Internal ring ticks every 30 deg
      for (let a = 0; a < 360; a += 30) {
        const aRad = (a * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(Math.cos(aRad) * (r - 5), Math.sin(aRad) * (r - 5));
        ctx.lineTo(Math.cos(aRad) * (r + 5), Math.sin(aRad) * (r + 5));
        ctx.strokeStyle = 'rgba(238, 244, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Alignment notch / starlight gate at local 0 deg (top before rotation)
      ctx.beginPath();
      ctx.arc(0, -r, isSelected ? 7 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#070b14';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#f5c451';
      ctx.stroke();

      // Inner glowing pip inside notch
      ctx.beginPath();
      ctx.arc(0, -r, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#f5c451';
      ctx.fill();

      if (this.showRingLabels) {
        ctx.fillStyle = '#eef4ff';
        ctx.font = '700 9px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`R${idx + 1}`, 0, -r - 9);
      }

      ctx.restore();
    });
  }

  drawOrbitingHydraHeads(cx, cy, orbitRadius) {
    const { ctx, hydraHeadsList, time } = this;
    if (!hydraHeadsList.length) return;

    hydraHeadsList.forEach((head) => {
      const rad = ((head.orbitAngle - 90) * Math.PI) / 180;
      const hx = cx + Math.cos(rad) * orbitRadius;
      const hy = cy + Math.sin(rad) * orbitRadius;
      const silenced = head.status === 'silenced';
      const charged = head.status === 'charged';
      const pulse = charged ? 1 + Math.sin(time * 8) * 0.16 : 1;

      ctx.save();
      ctx.translate(hx, hy);

      // Charge progress arc around the head
      if (!silenced && head.charge > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 12, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * head.charge) / 100);
        ctx.strokeStyle = charged ? '#ff5c7a' : '#f5c451';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Serpent head diamond/emblem
      ctx.beginPath();
      const size = 7.5 * pulse;
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.85, 0);
      ctx.lineTo(0, size * 0.85);
      ctx.lineTo(-size * 0.85, 0);
      ctx.closePath();

      ctx.fillStyle = silenced
        ? 'rgba(52, 211, 153, 0.22)'
        : charged
          ? 'rgba(255, 92, 122, 0.85)'
          : 'rgba(255, 92, 122, 0.45)';
      ctx.strokeStyle = silenced ? '#34d399' : '#ff5c7a';
      ctx.lineWidth = 1.6;
      if (!silenced) {
        ctx.shadowColor = '#ff5c7a';
        ctx.shadowBlur = charged ? 14 : 7;
      }
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });
  }

  drawAstralShieldAndFlash(cx, cy, maxRadius) {
    const { ctx, shieldState, width, height } = this;
    if (!shieldState) return;

    if (shieldState.shieldActive) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius * 0.27, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(92, 225, 230, 0.14)';
      ctx.strokeStyle = '#5ce1e6';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#5ce1e6';
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (shieldState.strikeFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 92, 122, ${shieldState.strikeFlash * 0.45})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    } else if (shieldState.blockFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(92, 225, 230, ${shieldState.blockFlash * 0.3})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  drawHydraCore(cx, cy, coreRadius) {
    const { ctx, time } = this;
    const pulse = 1 + Math.sin(time * 2.5) * 0.06;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer arcane glow
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, coreRadius * 1.45);
    grad.addColorStop(0, 'rgba(255, 92, 122, 0.55)');
    grad.addColorStop(0.55, 'rgba(245, 196, 81, 0.22)');
    grad.addColorStop(1, 'rgba(7, 11, 20, 0)');

    ctx.beginPath();
    ctx.arc(0, 0, coreRadius * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // N-pointed Hydra tendril sigil based on difficulty head count
    const heads = this.hydraHeads;
    ctx.beginPath();
    for (let i = 0; i < heads * 2; i++) {
      const r = (i % 2 === 0 ? coreRadius * 0.95 : coreRadius * 0.42) * pulse;
      const a = (i * Math.PI) / heads - Math.PI / 2 + time * 0.2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 92, 122, 0.28)';
    ctx.strokeStyle = '#ff5c7a';
    ctx.lineWidth = 1.8;
    ctx.fill();
    ctx.stroke();

    // Central core eye
    ctx.beginPath();
    ctx.arc(0, 0, coreRadius * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#070b14';
    ctx.fill();
    ctx.strokeStyle = '#f5c451';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f5c451';
    ctx.font = '700 9px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HYDRA', 0, 0);

    ctx.restore();
  }
}
