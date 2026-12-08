/**
 * @fileoverview Solid pastel-brass chamber platforms and movable balance
 * counterweights affected by the active four-direction gravity engine.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Solid rectangular watchmaker shelf inside the pocketwatch chamber.
   */
  class SolidPlatform extends Horology.GameObject {
    /**
     * @param {Object} options
     */
    constructor(options) {
      super(options);
      this.id = options.id || '';
      this.accent = options.accent || Horology.PALETTE.goldLight;
      this.border = options.border || Horology.PALETTE.goldDark;
      this.supported = false;
    }

    /**
     * Renders the chamfered brass-and-pastel platform with corner screws.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      const { traceRoundedRect } = Horology.Draw;

      ctx.save();

      // Subtle contact shadow
      traceRoundedRect(ctx, this.x + 2, this.y + 3, this.width, this.height, 7);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      // Platform body
      traceRoundedRect(ctx, this.x, this.y, this.width, this.height, 7);
      ctx.fillStyle = this.supported ? P.mintGreen : this.accent;
      ctx.fill();
      ctx.lineWidth = this.supported ? 2.2 : 1.7;
      ctx.strokeStyle = this.supported ? P.mintDeep : this.border;
      ctx.stroke();

      // Tiny decorative rivets at ends
      const horizontal = this.width >= this.height;
      const r1x = horizontal ? this.x + 9 : this.x + this.width * 0.5;
      const r1y = horizontal ? this.y + this.height * 0.5 : this.y + 9;
      const r2x = horizontal ? this.x + this.width - 9 : this.x + this.width * 0.5;
      const r2y = horizontal ? this.y + this.height * 0.5 : this.y + this.height - 9;

      [
        [r1x, r1y],
        [r2x, r2y],
      ].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = P.goldDark;
        ctx.fill();
      });

      ctx.restore();
    }
  }

  /**
   * Movable pastel brass balance counterweight obeying chamber gravity and collisions.
   */
  class MovableCounterweight extends Horology.GameObject {
    /**
     * @param {Object} options
     */
    constructor(options = {}) {
      const radius = options.radius || 12;
      super({
        x: options.x || 640,
        y: options.y || 384,
        width: radius * 2,
        height: radius * 2,
      });
      this.radius = radius;
      this.vx = 0;
      this.vy = 0;
      this.restitution = 0.25;
      this.grounded = false;
      this.supportedSurface = 'airborne';
      this.fill = options.fill || Horology.PALETTE.butterYellow;
      this.border = options.border || Horology.PALETTE.goldDark;
      this.spin = 0;
    }

    /**
     * Renders the rolling balance counterweight sphere.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.spin);

      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.border;
      ctx.stroke();

      // Engraved balance cross
      ctx.beginPath();
      ctx.moveTo(-this.radius * 0.55, 0);
      ctx.lineTo(this.radius * 0.55, 0);
      ctx.moveTo(0, -this.radius * 0.55);
      ctx.lineTo(0, this.radius * 0.55);
      ctx.strokeStyle = P.warmInkSoft;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Builds the pocketwatch chamber's non-trapping symmetrical platforms and
   * movable balance weights.
   */
  class ChamberPlatforms {
    /**
     * @param {number} cx
     * @param {number} cy
     * @param {number} [chamberRadius=228]
     */
    constructor(cx, cy, chamberRadius = 228) {
      const P = Horology.PALETTE;
      this.cx = cx;
      this.cy = cy;
      this.chamberRadius = chamberRadius;
      this.coreRadius = 56;

      // Symmetrical platforms positioned clear of plungers with generous >= 44px gaps
      this.platforms = [
        new SolidPlatform({
          id: 'bottom-shelf',
          x: cx - 58,
          y: cy + 140,
          width: 116,
          height: 16,
          accent: P.goldLight,
          border: P.goldDark,
        }),
        new SolidPlatform({
          id: 'top-left-shelf',
          x: cx - 150,
          y: cy - 102,
          width: 72,
          height: 16,
          accent: P.creamWarm,
          border: P.softGold,
        }),
        new SolidPlatform({
          id: 'top-right-shelf',
          x: cx + 78,
          y: cy - 102,
          width: 72,
          height: 16,
          accent: P.creamWarm,
          border: P.softGold,
        }),
        new SolidPlatform({
          id: 'left-wall-ledge',
          x: cx - 152,
          y: cy - 32,
          width: 16,
          height: 64,
          accent: P.lavender,
          border: P.lavenderDeep,
        }),
        new SolidPlatform({
          id: 'right-wall-ledge',
          x: cx + 136,
          y: cy - 32,
          width: 16,
          height: 64,
          accent: P.skyBlue,
          border: P.skyDeep,
        }),
      ];

      this.counterweights = [
        new MovableCounterweight({
          x: cx - 114,
          y: cy - 120,
          radius: 11,
          fill: P.butterYellow,
          border: P.goldDark,
        }),
        new MovableCounterweight({
          x: cx + 114,
          y: cy - 120,
          radius: 11,
          fill: P.lavender,
          border: P.lavenderDeep,
        }),
      ];
    }

    /**
     * Clears per-frame supported highlights before physics resolution.
     */
    clearSupportFlags() {
      for (let i = 0; i < this.platforms.length; i += 1) {
        this.platforms[i].supported = false;
      }
    }

    /**
     * Renders solid platforms and movable counterweights.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      for (let i = 0; i < this.platforms.length; i += 1) {
        this.platforms[i].render(ctx);
      }
      for (let i = 0; i < this.counterweights.length; i += 1) {
        this.counterweights[i].render(ctx);
      }
    }
  }

  Horology.SolidPlatform = SolidPlatform;
  Horology.MovableCounterweight = MovableCounterweight;
  Horology.ChamberPlatforms = ChamberPlatforms;
})(window);
