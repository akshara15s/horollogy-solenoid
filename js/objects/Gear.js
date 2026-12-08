/**
 * @fileoverview Reusable animated horological gear object.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Animated mechanical gear with customizable teeth, spokes, pastel enamel fill,
   * and soft metallic gold accents.
   */
  class Gear extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} options.x Center X coordinate.
     * @param {number} options.y Center Y coordinate.
     * @param {number} [options.radius=60] Pitch radius.
     * @param {number} [options.teeth=14]
     * @param {number} [options.toothDepth=9]
     * @param {number} [options.speed=0.4] Angular speed in radians/sec.
     * @param {number} [options.angle=0] Initial rotation in radians.
     * @param {number} [options.spokes=5] Number of spokes (0 for solid plate).
     * @param {string} [options.fillColor]
     * @param {string} [options.rimColor]
     * @param {string} [options.hubColor]
     * @param {string} [options.jewelColor]
     * @param {number} [options.alpha=1]
     */
    constructor(options = {}) {
      const radius = options.radius || 60;
      super({
        x: options.x || 0,
        y: options.y || 0,
        width: radius * 2,
        height: radius * 2,
        active: options.active,
        visible: options.visible,
      });

      const P = Horology.PALETTE;
      this.radius = radius;
      this.teeth = Math.max(6, options.teeth || 14);
      this.toothDepth = options.toothDepth !== undefined ? options.toothDepth : Math.max(5, radius * 0.14);
      this.speed = options.speed !== undefined ? options.speed : 0.4;
      this.angle = options.angle || 0;
      this.spokes = options.spokes !== undefined ? options.spokes : 5;
      this.fillColor = options.fillColor || P.butterYellow;
      this.rimColor = options.rimColor || P.softGold;
      this.hubColor = options.hubColor || P.goldLight;
      this.jewelColor = options.jewelColor || P.blushDeep;
      this.alpha = options.alpha !== undefined ? options.alpha : 1;
    }

    /**
     * Advances gear rotation.
     * @param {number} dt
     */
    update(dt) {
      if (!this.active) {
        return;
      }
      this.angle = (this.angle + this.speed * dt) % (Math.PI * 2);
    }

    /**
     * Renders the gear centered at (this.x, this.y).
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      if (!this.visible) {
        return;
      }

      const P = Horology.PALETTE;
      const rOuter = this.radius;
      const rRoot = Math.max(10, rOuter - this.toothDepth);
      const rInner = rRoot * 0.78;
      const rHub = Math.max(6, rRoot * 0.28);

      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      // Subtle soft drop shadow
      ctx.fillStyle = P.shadowSoft;
      this._traceGearOutline(ctx, rOuter, rRoot, 2, 3);
      ctx.fill();

      // Gear body
      this._traceGearOutline(ctx, rOuter, rRoot, 0, 0);
      ctx.fillStyle = this.fillColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.rimColor;
      ctx.stroke();

      // Inner recessed track & warm brass specular highlight arc
      ctx.beginPath();
      ctx.arc(0, 0, rInner, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(179, 141, 70, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, (rRoot + rInner) * 0.5, -Math.PI * 0.85, -Math.PI * 0.25);
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Subtle brass pin rivets along track on medium/large wheels
      if (rRoot >= 26 && this.spokes > 0) {
        const rivetR = (rRoot + rInner) * 0.5;
        ctx.fillStyle = P.goldDark;
        for (let s = 0; s < this.spokes; s += 1) {
          const a = (s / this.spokes) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * rivetR, Math.sin(a) * rivetR, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cutout spokes
      if (this.spokes > 0 && rInner > rHub + 8) {
        this._drawSpokeCutouts(ctx, rInner * 0.9, rHub * 1.35);
      }

      // Center hub & ruby/pastel jewel bearing
      ctx.beginPath();
      ctx.arc(0, 0, rHub, 0, Math.PI * 2);
      ctx.fillStyle = this.hubColor;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3.5, rHub * 0.46), 0, Math.PI * 2);
      ctx.fillStyle = this.jewelColor;
      ctx.fill();

      // Specular pin highlight
      ctx.beginPath();
      ctx.arc(-rHub * 0.14, -rHub * 0.14, Math.max(1.5, rHub * 0.16), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fill();

      ctx.restore();
    }

    /**
     * Traces the toothed outer silhouette of the gear.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} rOuter
     * @param {number} rRoot
     * @param {number} offsetX
     * @param {number} offsetY
     * @private
     */
    _traceGearOutline(ctx, rOuter, rRoot, offsetX, offsetY) {
      const step = (Math.PI * 2) / this.teeth;
      ctx.beginPath();
      for (let i = 0; i < this.teeth; i += 1) {
        const base = i * step;
        const a0 = base;
        const a1 = base + step * 0.18;
        const a2 = base + step * 0.32;
        const a3 = base + step * 0.62;
        const a4 = base + step * 0.76;

        const p0x = offsetX + Math.cos(a0) * rRoot;
        const p0y = offsetY + Math.sin(a0) * rRoot;
        if (i === 0) {
          ctx.moveTo(p0x, p0y);
        } else {
          ctx.lineTo(p0x, p0y);
        }
        ctx.lineTo(offsetX + Math.cos(a1) * rRoot, offsetY + Math.sin(a1) * rRoot);
        ctx.lineTo(offsetX + Math.cos(a2) * rOuter, offsetY + Math.sin(a2) * rOuter);
        ctx.lineTo(offsetX + Math.cos(a3) * rOuter, offsetY + Math.sin(a3) * rOuter);
        ctx.lineTo(offsetX + Math.cos(a4) * rRoot, offsetY + Math.sin(a4) * rRoot);
      }
      ctx.closePath();
    }

    /**
     * Draws translucent cream cutouts between spokes to give an open skeletonized look.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} outerR
     * @param {number} innerR
     * @private
     */
    _drawSpokeCutouts(ctx, outerR, innerR) {
      const P = Horology.PALETTE;
      const step = (Math.PI * 2) / this.spokes;
      const arcHalf = step * 0.31;

      ctx.save();
      ctx.fillStyle = P.cream;
      ctx.strokeStyle = 'rgba(179, 141, 70, 0.38)';
      ctx.lineWidth = 1.25;

      for (let i = 0; i < this.spokes; i += 1) {
        const centerAngle = i * step;
        const start = centerAngle - arcHalf;
        const end = centerAngle + arcHalf;

        ctx.beginPath();
        ctx.arc(0, 0, outerR, start, end);
        ctx.arc(0, 0, innerR, end, start, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  Horology.Gear = Gear;
})(window);
