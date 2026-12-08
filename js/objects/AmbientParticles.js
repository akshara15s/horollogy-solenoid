/**
 * @fileoverview Reusable floating pastel dust motes and celebratory pulse sparkle
 * particle system for G1458 – Horology Solenoid.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Manages ambient drifting motes and transient radial burst sparkles.
   */
  class AmbientParticles {
    /**
     * @param {Object} [options]
     * @param {number} [options.width=1280]
     * @param {number} [options.height=720]
     * @param {number} [options.count=24]
     */
    constructor(options = {}) {
      this.width = options.width || 1280;
      this.height = options.height || 720;
      this.time = 0;
      this.maxBursts = options.maxBursts || 96;
      this.motes = this._createMotes(options.count || 24);
      this.bursts = [];
    }

    /**
     * Creates deterministic pastel motes across the viewport.
     * @param {number} count
     * @returns {Array<Object>}
     * @private
     */
    _createMotes(count) {
      const P = Horology.PALETTE;
      const palette = [P.goldLight, P.blushPink, P.mintGreen, P.skyBlue, P.lavender];
      const motes = [];
      for (let i = 0; i < count; i += 1) {
        motes.push({
          x: ((i * 211 + 47) % (this.width - 60)) + 30,
          y: ((i * 139 + 29) % (this.height - 60)) + 30,
          radius: 2.5 + (i % 4) * 1.25,
          speedY: 9 + (i % 5) * 3.2,
          swayAmp: 10 + (i % 3) * 6,
          phase: i * 0.78,
          color: palette[i % palette.length],
        });
      }
      return motes;
    }

    /**
     * Spawns a gentle radial burst of pastel sparkles at (x, y).
     * @param {number} x
     * @param {number} y
     * @param {string} [color]
     * @param {number} [count=12]
     */
    emitBurst(x, y, color, count = 12) {
      const P = Horology.PALETTE;
      const tint = color || P.goldLight;
      for (let i = 0; i < count; i += 1) {
        if (this.bursts.length >= this.maxBursts) {
          this.bursts.shift();
        }
        const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.15;
        const speed = 48 + (i % 4) * 24;
        const life = 0.55 + (i % 3) * 0.12;
        this.bursts.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 3 + (i % 3) * 1.3,
          life,
          maxLife: life,
          color: i % 2 === 0 ? tint : P.goldLight,
          star: i % 3 === 0,
        });
      }
    }

    /**
     * Advances ambient motes and burst particles.
     * @param {number} dt
     */
    update(dt) {
      this.time += dt;

      for (let i = 0; i < this.motes.length; i += 1) {
        const m = this.motes[i];
        m.y -= m.speedY * dt;
        if (m.y < -14) {
          m.y = this.height + 14;
        }
      }

      for (let i = this.bursts.length - 1; i >= 0; i -= 1) {
        const b = this.bursts[i];
        b.life -= dt;
        if (b.life <= 0) {
          this.bursts.splice(i, 1);
          continue;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.94;
        b.vy *= 0.94;
      }
    }

    /**
     * Renders floating dust motes with gentle halos and active burst sparkles.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      ctx.save();
      for (let i = 0; i < this.motes.length; i += 1) {
        const m = this.motes[i];
        const x = m.x + Math.sin(this.time * 1.15 + m.phase) * m.swayAmp;
        const twinkle = 0.35 + 0.3 * Math.sin(this.time * 2.4 + m.phase);

        ctx.globalAlpha = twinkle * 0.45;
        ctx.beginPath();
        ctx.arc(x, m.y, m.radius * 2.3, 0, Math.PI * 2);
        ctx.fillStyle = m.color;
        ctx.fill();

        ctx.globalAlpha = twinkle + 0.2;
        ctx.beginPath();
        ctx.arc(x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fillStyle = m.color;
        ctx.fill();
      }

      for (let i = 0; i < this.bursts.length; i += 1) {
        const b = this.bursts[i];
        const t = Math.max(0, b.life / b.maxLife);
        const r = b.radius * (0.5 + 0.5 * t);
        ctx.globalAlpha = t * 0.9;
        ctx.fillStyle = b.color;
        if (b.star) {
          const s = r * 1.75;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y - s);
          ctx.lineTo(b.x + s * 0.34, b.y - s * 0.34);
          ctx.lineTo(b.x + s, b.y);
          ctx.lineTo(b.x + s * 0.34, b.y + s * 0.34);
          ctx.lineTo(b.x, b.y + s);
          ctx.lineTo(b.x - s * 0.34, b.y + s * 0.34);
          ctx.lineTo(b.x - s, b.y);
          ctx.lineTo(b.x - s * 0.34, b.y - s * 0.34);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  Horology.AmbientParticles = AmbientParticles;
})(window);
