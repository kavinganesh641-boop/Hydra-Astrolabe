/**
 * Hydra Astrolabe - Particle Effects & Starfield Background (Phase 12)
 */

export class ParticleSystem {
  constructor() {
    this.stars = [];
    this.bursts = [];
    this.initializedSize = { width: 0, height: 0 };
  }

  initStars(width, height) {
    this.initializedSize = { width, height };
    this.stars = [];
    const count = 85;
    for (let i = 0; i < count; i++) {
      const layer = (i % 3) + 1;
      this.stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: layer * 0.55 + Math.random() * 0.6,
        speed: layer * 4.5,
        alpha: 0.25 + Math.random() * 0.65,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  /**
   * Emits a localized starlight burst at a ring's aligned notch.
   */
  emitRingAlignBurst(cx, cy, radius, angleDeg, color = '#34d399') {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const x = cx + Math.cos(rad) * radius;
    const y = cy + Math.sin(rad) * radius;

    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 85;
      this.bursts.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        size: 1.8 + Math.random() * 2.4,
        color: i % 3 === 0 ? '#f5c451' : color,
      });
    }
  }

  /**
   * Emits a celebratory starburst across the astrolabe on constellation victory.
   */
  emitVictoryBurst(cx, cy, maxRadius) {
    const palette = ['#34d399', '#f5c451', '#5ce1e6', '#eef4ff'];
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const startR = Math.random() * maxRadius * 0.35;
      const spd = 60 + Math.random() * 150;
      this.bursts.push({
        x: cx + Math.cos(a) * startR,
        y: cy + Math.sin(a) * startR,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.9 + Math.random() * 0.7,
        maxLife: 1.6,
        size: 2 + Math.random() * 3,
        color: palette[i % palette.length],
      });
    }
  }

  update(dt, width, height) {
    if (
      this.stars.length === 0 ||
      Math.abs(this.initializedSize.width - width) > 80 ||
      Math.abs(this.initializedSize.height - height) > 80
    ) {
      this.initStars(width, height);
    }

    for (const s of this.stars) {
      s.y += s.speed * dt;
      s.twinklePhase += dt * 2.2;
      if (s.y > height) {
        s.y = 0;
        s.x = Math.random() * width;
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.life -= dt;
      if (p.life <= 0) {
        this.bursts.splice(i, 1);
      }
    }
  }

  renderBackground(ctx, width, height, cx, cy, maxRadius) {
    // Subtle nebula glow
    const nebula = ctx.createRadialGradient(cx, cy, maxRadius * 0.15, cx, cy, maxRadius * 1.4);
    nebula.addColorStop(0, 'rgba(92, 225, 230, 0.08)');
    nebula.addColorStop(0.5, 'rgba(167, 139, 250, 0.05)');
    nebula.addColorStop(1, 'rgba(7, 11, 20, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, width, height);

    // Parallax stars
    for (const s of this.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(s.twinklePhase);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(238, 244, 255, ${(s.alpha * twinkle).toFixed(3)})`;
      ctx.fill();
    }
  }

  renderBursts(ctx) {
    for (const p of this.bursts) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.restore();
    }
  }
}
