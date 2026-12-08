/**
 * @fileoverview Dynamic hazardous mechanical obstacles for Levels 2 and 3:
 * moving gear barriers, rotating mechanical arms, and gravity-responsive sliding blocks.
 * Visually distinct from decorative background gears via caution stripes, crimson-rose
 * tips, and dashed danger sweep rings.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Computes squared distance from point (px, py) to line segment (ax, ay)-(bx, by).
   * @param {number} px
   * @param {number} py
   * @param {number} ax
   * @param {number} ay
   * @param {number} bx
   * @param {number} by
   * @returns {number}
   */
  function pointToSegmentDistSq(px, py, ax, ay, bx, by) {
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
   * Moving toothed hazard gear sliding along a track rail with gravity bias.
   */
  class MovingGearBarrier extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} options.x1 Track start X.
     * @param {number} options.y1 Track start Y.
     * @param {number} options.x2 Track end X.
     * @param {number} options.y2 Track end Y.
     * @param {number} [options.radius=18]
     * @param {number} [options.speed=1.35]
     * @param {number} [options.phase=0]
     */
    constructor(options) {
      const x1 = options.x1;
      const y1 = options.y1;
      const x2 = options.x2;
      const y2 = options.y2;
      super({
        x: (x1 + x2) * 0.5,
        y: (y1 + y2) * 0.5,
      });

      this.x1 = x1;
      this.y1 = y1;
      this.x2 = x2;
      this.y2 = y2;
      this.radius = options.radius || 18;
      this.speed = options.speed || 1.35;
      this.phase = options.phase || 0;
      this.spinAngle = 0;
      this.gravityBias = 0;
      this.isWarning = false;

      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      this.dirX = (x2 - x1) / len;
      this.dirY = (y2 - y1) / len;
    }

    /**
     * Advances gear barrier position along its rail, shifting bias with gravity.
     * Enters a brief warning cue just before reversing direction at rail ends.
     * @param {number} dt
     * @param {{ x: number, y: number }} gVec
     */
    update(dt, gVec) {
      this.phase += dt * this.speed;
      this.spinAngle += dt * 4.8;

      const gravDot = gVec ? gVec.x * this.dirX + gVec.y * this.dirY : 0;
      this.gravityBias += (gravDot * 0.22 - this.gravityBias) * Math.min(1, dt * 4);

      const wave = Math.sin(this.phase);
      this.isWarning = Math.abs(wave) > 0.88;
      const t = Math.max(0.05, Math.min(0.95, 0.5 + wave * 0.36 + this.gravityBias));
      this.x = this.x1 + (this.x2 - this.x1) * t;
      this.y = this.y1 + (this.y2 - this.y1) * t;
    }

    /**
     * Forgiving circle collision check against the dangerous gear core.
     * @param {number} px
     * @param {number} py
     * @param {number} radius
     * @returns {boolean}
     */
    intersectsCircle(px, py, radius) {
      const hitR = this.radius - 2 + radius;
      const dx = px - this.x;
      const dy = py - this.y;
      return dx * dx + dy * dy <= hitR * hitR;
    }

    /**
     * Renders the slotted track, caution ring, and serrated hazard gear.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      ctx.save();

      // Track rail
      ctx.beginPath();
      ctx.moveTo(this.x1, this.y1);
      ctx.lineTo(this.x2, this.y2);
      ctx.strokeStyle = 'rgba(179, 141, 70, 0.45)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(this.x1, this.y1);
      ctx.lineTo(this.x2, this.y2);
      ctx.strokeStyle = 'rgba(201, 111, 134, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Danger aura ring (pulses brightly during end-of-rail warning before reversal)
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + (this.isWarning ? 7 : 5), 0, Math.PI * 2);
      ctx.strokeStyle = this.isWarning
        ? 'rgba(201, 111, 134, 0.95)'
        : 'rgba(201, 111, 134, 0.65)';
      ctx.lineWidth = this.isWarning ? 2.6 : 1.8;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Serrated hazard gear teeth
      ctx.translate(this.x, this.y);
      ctx.rotate(this.spinAngle);

      const teeth = 10;
      const rOuter = this.radius;
      const rInner = this.radius - 5;
      ctx.beginPath();
      for (let i = 0; i < teeth; i += 1) {
        const a0 = (i / teeth) * Math.PI * 2;
        const a1 = a0 + Math.PI / teeth;
        const p0x = Math.cos(a0) * rInner;
        const p0y = Math.sin(a0) * rInner;
        if (i === 0) ctx.moveTo(p0x, p0y);
        else ctx.lineTo(p0x, p0y);
        ctx.lineTo(Math.cos((a0 + a1) * 0.5) * rOuter, Math.sin((a0 + a1) * 0.5) * rOuter);
        ctx.lineTo(Math.cos(a1) * rInner, Math.sin(a1) * rInner);
      }
      ctx.closePath();
      ctx.fillStyle = '#f2b8c6';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#b9556e';
      ctx.stroke();

      // Caution hub
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = P.butterYellow;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#b9556e';
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * Rotating mechanical escapement arm with caution-striped shaft and danger tip.
   */
  class RotatingMechanicalArm extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} options.pivotX
     * @param {number} options.pivotY
     * @param {number} [options.length=62]
     * @param {number} [options.angularSpeed=1.35]
     * @param {number} [options.angle=0]
     */
    constructor(options) {
      super({ x: options.pivotX, y: options.pivotY });
      this.pivotX = options.pivotX;
      this.pivotY = options.pivotY;
      this.length = options.length || 62;
      this.angularSpeed = options.angularSpeed || 1.35;
      this.angle = options.angle || 0;
      this.tipRadius = 9;
      this.tipX = this.pivotX + Math.cos(this.angle) * this.length;
      this.tipY = this.pivotY + Math.sin(this.angle) * this.length;
    }

    /**
     * Rotates the mechanical arm around its pivot.
     * @param {number} dt
     */
    update(dt) {
      this.angle = (this.angle + dt * this.angularSpeed) % (Math.PI * 2);
      this.tipX = this.pivotX + Math.cos(this.angle) * this.length;
      this.tipY = this.pivotY + Math.sin(this.angle) * this.length;
    }

    /**
     * Checks segment-to-circle collision along the dangerous sweeping arm.
     * @param {number} px
     * @param {number} py
     * @param {number} radius
     * @returns {boolean}
     */
    intersectsCircle(px, py, radius) {
      const threshold = radius + 6;
      return (
        pointToSegmentDistSq(px, py, this.pivotX, this.pivotY, this.tipX, this.tipY) <=
        threshold * threshold
      );
    }

    /**
     * Renders dashed sweep warning ring, brass pivot, caution arm, and danger tip.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      ctx.save();

      // Dashed sweep warning arc + leading ahead-of-arm telegraph wedge
      ctx.beginPath();
      ctx.arc(this.pivotX, this.pivotY, this.length, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(201, 111, 134, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      const leadDir = this.angularSpeed >= 0 ? 1 : -1;
      ctx.beginPath();
      ctx.arc(
        this.pivotX,
        this.pivotY,
        this.length,
        this.angle,
        this.angle + leadDir * 0.65,
        leadDir < 0
      );
      ctx.strokeStyle = 'rgba(229, 179, 78, 0.65)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Mechanical arm shaft
      ctx.beginPath();
      ctx.moveTo(this.pivotX, this.pivotY);
      ctx.lineTo(this.tipX, this.tipY);
      ctx.strokeStyle = '#c96f86';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(this.pivotX, this.pivotY);
      ctx.lineTo(this.tipX, this.tipY);
      ctx.strokeStyle = P.butterYellow;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pivot cap
      ctx.beginPath();
      ctx.arc(this.pivotX, this.pivotY, 8, 0, Math.PI * 2);
      ctx.fillStyle = P.goldLight;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Crimson-rose danger tip
      ctx.beginPath();
      ctx.arc(this.tipX, this.tipY, this.tipRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#e890a7';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#a94b63';
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * Gravity-responsive mechanical caution block sliding along a cross-chamber rail.
   */
  class GravityObstacleBlock extends Horology.GameObject {
    /**
     * @param {Object} options
     */
    constructor(options) {
      super({ x: options.x, y: options.y });
      this.minX = options.minX;
      this.maxX = options.maxX;
      this.minY = options.minY;
      this.maxY = options.maxY;
      this.radius = options.radius || 14;
      this.vx = 0;
      this.vy = 0;
    }

    /**
     * Slides under the active gravity vector within its rail box.
     * @param {number} dt
     * @param {{ x: number, y: number }} gVec
     */
    update(dt, gVec) {
      if (!gVec) return;
      this.vx += gVec.x * 360 * dt;
      this.vy += gVec.y * 360 * dt;
      this.vx *= 0.96;
      this.vy *= 0.96;

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.x < this.minX) {
        this.x = this.minX;
        this.vx = Math.abs(this.vx) * 0.35;
      } else if (this.x > this.maxX) {
        this.x = this.maxX;
        this.vx = -Math.abs(this.vx) * 0.35;
      }
      if (this.y < this.minY) {
        this.y = this.minY;
        this.vy = Math.abs(this.vy) * 0.35;
      } else if (this.y > this.maxY) {
        this.y = this.maxY;
        this.vy = -Math.abs(this.vy) * 0.35;
      }
    }

    /**
     * @param {number} px
     * @param {number} py
     * @param {number} radius
     * @returns {boolean}
     */
    intersectsCircle(px, py, radius) {
      const hitR = this.radius - 2 + radius;
      const dx = px - this.x;
      const dy = py - this.y;
      return dx * dx + dy * dy <= hitR * hitR;
    }

    /**
     * Renders the rail bounds and rose-amber gravity obstacle block.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      ctx.save();

      // Gravity rail box outline
      traceRoundedRect(
        ctx,
        this.minX - 6,
        this.minY - 6,
        this.maxX - this.minX + 12,
        this.maxY - this.minY + 12,
        10
      );
      ctx.strokeStyle = 'rgba(201, 111, 134, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Obstacle block
      const r = this.radius;
      traceRoundedRect(ctx, this.x - r, this.y - r, r * 2, r * 2, 7);
      ctx.fillStyle = P.blushPink;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#b9556e';
      ctx.stroke();

      ctx.fillStyle = '#a94b63';
      ctx.font = `700 12px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', this.x, this.y + 0.5);

      ctx.restore();
    }
  }

  Horology.MovingGearBarrier = MovingGearBarrier;
  Horology.RotatingMechanicalArm = RotatingMechanicalArm;
  Horology.GravityObstacleBlock = GravityObstacleBlock;
})(window);
