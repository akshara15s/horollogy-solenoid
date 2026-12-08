/**
 * @fileoverview Animated slipping mainspring coil hazards supporting predictable
 * horizontal, vertical, and curved paths with pre-movement warning indicators
 * and fair capsule-segment collision detection.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Animated pastel-rose slipping mainspring coil with telegraph warning phase.
   */
  class MainspringHazard extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {'horizontal'|'vertical'|'curved'} options.pathType
     * @param {number} options.cx Chamber center X.
     * @param {number} options.cy Chamber center Y.
     * @param {number} [options.offsetX=0] Offset from cx (for vertical/horizontal tracks).
     * @param {number} [options.offsetY=0] Offset from cy.
     * @param {number} [options.span=110] Half-travel span (px) or angle span (rad for curved).
     * @param {number} [options.coilLength=74] Length of the coiled spring in px (or rad for curved).
     * @param {number} [options.orbitRadius=208] Radius for curved path.
     * @param {number} [options.baseAngle=0] Center angle for curved path.
     * @param {number} [options.cycleDuration=4.8] Seconds per warning+sweep cycle.
     * @param {number} [options.phaseOffset=0] Initial normalized phase in [0, 1).
     */
    constructor(options = {}) {
      super({
        x: options.cx || 640,
        y: options.cy || 384,
      });

      this.pathType = options.pathType || 'horizontal';
      this.cx = options.cx || 640;
      this.cy = options.cy || 384;
      this.offsetX = options.offsetX || 0;
      this.offsetY = options.offsetY || 0;
      this.span = options.span !== undefined ? options.span : 110;
      this.coilLength = options.coilLength !== undefined ? options.coilLength : 76;
      this.orbitRadius = options.orbitRadius || 206;
      this.baseAngle = options.baseAngle || 0;
      this.cycleDuration = Math.max(2.0, options.cycleDuration || 4.8);
      this.phase = options.phaseOffset || 0;

      this.time = 0;
      this.isWarning = false;
      this.isDangerous = false;
      this.sweepProgress = 0; // -1 to +1 along path
      this.points = [];
      this.hitHalfWidth = 8;

      this._recomputePoints();
    }

    /**
     * Advances warning/active cycle and updates polyline geometry.
     * @param {number} dt
     */
    update(dt) {
      this.time += dt;
      this.phase = (this.phase + dt / this.cycleDuration) % 1;

      const { easeInOutCubic } = Horology.Draw;

      // Cycle layout:
      // [0.00, 0.30): Warning telegraph before active sweep (safe, shows path & !)
      // [0.30, 0.65): Active forward slip (-1 -> +1)
      // [0.65, 0.95): Active return slip (+1 -> -1)
      // [0.95, 1.00): Brief settle pause at start
      if (this.phase < 0.3) {
        this.isWarning = true;
        this.isDangerous = false;
        this.sweepProgress = -1;
      } else if (this.phase < 0.65) {
        this.isWarning = false;
        this.isDangerous = true;
        const localT = (this.phase - 0.3) / 0.35;
        this.sweepProgress = -1 + easeInOutCubic(localT) * 2;
      } else if (this.phase < 0.95) {
        this.isWarning = false;
        this.isDangerous = true;
        const localT = (this.phase - 0.65) / 0.3;
        this.sweepProgress = 1 - easeInOutCubic(localT) * 2;
      } else {
        this.isWarning = true;
        this.isDangerous = false;
        this.sweepProgress = -1;
      }

      this._recomputePoints();
    }

    /**
     * Computes current world-space centerline points of the slipping coil.
     * @private
     */
    _recomputePoints() {
      const steps = 14;
      const pts = [];

      if (this.pathType === 'horizontal') {
        const centerX = this.cx + this.offsetX + this.sweepProgress * this.span;
        const y = this.cy + this.offsetY;
        const half = this.coilLength * 0.5;
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const x = centerX - half + t * this.coilLength;
          const wave = Math.sin(t * Math.PI * 5 + this.time * 7.5) * 6.5;
          pts.push({ x, y: y + wave });
        }
        this.x = centerX;
        this.y = y;
      } else if (this.pathType === 'vertical') {
        const x = this.cx + this.offsetX;
        const centerY = this.cy + this.offsetY + this.sweepProgress * this.span;
        const half = this.coilLength * 0.5;
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const y = centerY - half + t * this.coilLength;
          const wave = Math.sin(t * Math.PI * 5 + this.time * 7.5) * 6.5;
          pts.push({ x: x + wave, y });
        }
        this.x = x;
        this.y = centerY;
      } else {
        // Curved arc path around the dial
        const centerAngle = this.baseAngle + this.sweepProgress * this.span;
        const halfAng = this.coilLength * 0.5;
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const a = centerAngle - halfAng + t * this.coilLength;
          const ripple = Math.sin(t * Math.PI * 6 + this.time * 7.5) * 6;
          const r = this.orbitRadius + ripple;
          pts.push({
            x: this.cx + Math.cos(a) * r,
            y: this.cy + Math.sin(a) * r,
          });
        }
        this.x = this.cx + Math.cos(centerAngle) * this.orbitRadius;
        this.y = this.cy + Math.sin(centerAngle) * this.orbitRadius;
      }

      this.points = pts;
    }

    /**
     * Fair segment-to-circle collision test against an active dangerous coil.
     * Returns false during the warning/telegraph phase.
     * @param {number} px
     * @param {number} py
     * @param {number} radius
     * @returns {boolean}
     */
    intersectsCircle(px, py, radius) {
      if (!this.isDangerous || this.points.length < 2) {
        return false;
      }
      const threshold = radius + this.hitHalfWidth;
      const thresholdSq = threshold * threshold;

      for (let i = 0; i < this.points.length - 1; i += 1) {
        const a = this.points[i];
        const b = this.points[i + 1];
        const distSq = this._pointToSegmentDistSq(px, py, a.x, a.y, b.x, b.y);
        if (distSq <= thresholdSq) {
          return true;
        }
      }
      return false;
    }

    /**
     * Computes squared distance from point (px, py) to segment (ax, ay)-(bx, by).
     * @private
     */
    _pointToSegmentDistSq(px, py, ax, ay, bx, by) {
      const abx = bx - ax;
      const aby = by - ay;
      const lenSq = abx * abx + aby * aby;
      let t = 0;
      if (lenSq > 0.00001) {
        t = ((px - ax) * abx + (py - ay) * aby) / lenSq;
        t = Math.max(0, Math.min(1, t));
      }
      const cx = ax + abx * t;
      const cy = ay + aby * t;
      const dx = px - cx;
      const dy = py - cy;
      return dx * dx + dy * dy;
    }

    /**
     * Renders the trajectory guide, warning telegraph indicator, and coiled mainspring.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      ctx.save();

      // 1. Predictable trajectory rail / warning indicator
      this._renderPathGuide(ctx, P, FONTS);

      // 2. Animated coiled mainspring body
      if (this.points.length >= 2) {
        // Soft pastel danger aura when active
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        for (let i = 1; i < this.points.length; i += 1) {
          ctx.lineTo(this.points[i].x, this.points[i].y);
        }
        ctx.strokeStyle = this.isDangerous
          ? 'rgba(226, 163, 178, 0.42)'
          : 'rgba(250, 234, 171, 0.35)';
        ctx.lineWidth = this.isDangerous ? 18 : 12;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Crisp metallic rose-blush spring ribbon
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        for (let i = 1; i < this.points.length; i += 1) {
          ctx.lineTo(this.points[i].x, this.points[i].y);
        }
        ctx.strokeStyle = this.isDangerous ? '#c96f86' : P.blushDeep;
        ctx.lineWidth = 4.2;
        ctx.stroke();

        // Brass anchor caps at ends of the slipping spring
        [this.points[0], this.points[this.points.length - 1]].forEach((endPt) => {
          ctx.beginPath();
          ctx.arc(endPt.x, endPt.y, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = P.goldLight;
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = P.goldDark;
          ctx.stroke();
        });
      }

      ctx.restore();
    }

    /**
     * Draws the dashed trajectory path and pulsing "!" warning beacon before sweeps.
     * @private
     */
    _renderPathGuide(ctx, P, FONTS) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 10);
      const trackColor = this.isWarning
        ? `rgba(201, 111, 134, ${0.42 + pulse * 0.42})`
        : 'rgba(226, 163, 178, 0.25)';

      ctx.save();
      ctx.strokeStyle = trackColor;
      ctx.lineWidth = this.isWarning ? 3 : 1.75;
      ctx.setLineDash([6, 6]);

      let warnX = this.x;
      let warnY = this.y;

      if (this.pathType === 'horizontal') {
        const y = this.cy + this.offsetY;
        const x1 = this.cx + this.offsetX - this.span - this.coilLength * 0.4;
        const x2 = this.cx + this.offsetX + this.span + this.coilLength * 0.4;
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();
        warnX = this.cx + this.offsetX;
        warnY = y;
      } else if (this.pathType === 'vertical') {
        const x = this.cx + this.offsetX;
        const y1 = this.cy + this.offsetY - this.span - this.coilLength * 0.4;
        const y2 = this.cy + this.offsetY + this.span + this.coilLength * 0.4;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();
        warnX = x;
        warnY = this.cy + this.offsetY;
      } else {
        const a1 = this.baseAngle - this.span - this.coilLength * 0.35;
        const a2 = this.baseAngle + this.span + this.coilLength * 0.35;
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, this.orbitRadius, a1, a2);
        ctx.stroke();
        warnX = this.cx + Math.cos(this.baseAngle) * this.orbitRadius;
        warnY = this.cy + Math.sin(this.baseAngle) * this.orbitRadius;
      }

      ctx.setLineDash([]);

      // Warning exclamation badge during telegraph phase
      if (this.isWarning) {
        const r = 11 + pulse * 2;
        ctx.beginPath();
        ctx.arc(warnX, warnY, r, 0, Math.PI * 2);
        ctx.fillStyle = P.butterYellow;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#c96f86';
        ctx.stroke();

        ctx.fillStyle = '#a94b63';
        ctx.font = `700 13px ${FONTS.mono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', warnX, warnY + 0.5);
      }

      ctx.restore();
    }
  }

  Horology.MainspringHazard = MainspringHazard;
})(window);
