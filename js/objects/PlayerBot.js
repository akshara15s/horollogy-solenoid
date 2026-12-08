/**
 * @fileoverview Charming pastel clockwork automaton player character with smooth
 * acceleration, deceleration, winding-key animation, and chamber bounds.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Small mechanical clockwork character navigating the inside of the pocketwatch.
   */
  class PlayerBot extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} options.x Initial X coordinate.
     * @param {number} options.y Initial Y coordinate.
     * @param {number} [options.radius=16]
     * @param {number} [options.cx=640] Pocketwatch chamber center X.
     * @param {number} [options.cy=384] Pocketwatch chamber center Y.
     * @param {number} [options.chamberRadius=226] Inner walkable boundary radius.
     */
    constructor(options = {}) {
      const radius = options.radius || 16;
      super({
        x: options.x || 640,
        y: options.y || 384,
        width: radius * 2,
        height: radius * 2,
      });

      this.radius = radius;
      this.cx = options.cx || 640;
      this.cy = options.cy || 384;
      this.chamberRadius = options.chamberRadius || 226;

      this.vx = 0;
      this.vy = 0;
      this.accel = 1350;
      this.decel = 9.5;
      this.maxSpeed = 240;

      this.facing = 1; // 1 or -1
      this.grounded = false;
      this.supportedNormal = { x: 0, y: -1 };
      this.invulnerableTimer = 0;
      this.windKeyAngle = 0;
      this.wheelSpin = 0;
      this.blinkTimer = 2.4;
      this.time = 0;
    }

    /**
     * Grants a brief invulnerability period after hazard contact.
     * @param {number} [duration=1.6]
     */
    triggerInvulnerability(duration = 1.6) {
      this.invulnerableTimer = Math.max(this.invulnerableTimer, duration);
    }

    /**
     * @returns {boolean}
     */
    isInvulnerable() {
      return this.invulnerableTimer > 0;
    }

    /**
     * Updates tangential acceleration, smooth deceleration, and optional standalone integration.
     * @param {number} dt
     * @param {Object} context
     * @param {Object} [gravityDir] Active direction descriptor from GravityEngine.
     * @param {boolean} [externalPhysics=false] When true, GravityPhysics handles position integration.
     */
    update(dt, context, gravityDir, externalPhysics = false) {
      this.time += dt;
      if (this.invulnerableTimer > 0) {
        this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
      }
      this.blinkTimer -= dt;
      if (this.blinkTimer <= -0.14) {
        this.blinkTimer = 2.6 + (this.time % 1.4);
      }

      const input = context && context.input;
      const gName = gravityDir ? gravityDir.name : 'down';

      let moveInput = 0;
      if (input) {
        const left = input.isKeyDown('ArrowLeft') || input.isKeyDown('KeyA');
        const right = input.isKeyDown('ArrowRight') || input.isKeyDown('KeyD');
        const up = input.isKeyDown('ArrowUp') || input.isKeyDown('KeyW');
        const down = input.isKeyDown('ArrowDown') || input.isKeyDown('KeyS');

        if (gName === 'down' || gName === 'up') {
          if (left) moveInput -= 1;
          if (right) moveInput += 1;
        } else {
          // On left/right walls, support both W/S/Up/Down and A/D/Left/Right smoothly
          if (up || left) moveInput -= 1;
          if (down || right) moveInput += 1;
        }
      }

      if (moveInput !== 0) {
        this.facing = moveInput > 0 ? 1 : -1;
      }

      // Apply smooth tangential acceleration & exponential deceleration
      if (gName === 'down' || gName === 'up') {
        if (moveInput !== 0) {
          this.vx += moveInput * this.accel * dt;
        } else {
          this.vx -= this.vx * Math.min(1, this.decel * dt);
          if (Math.abs(this.vx) < 2) this.vx = 0;
        }
        this.vx = Horology.Draw.clamp(this.vx, -this.maxSpeed, this.maxSpeed);
      } else {
        if (moveInput !== 0) {
          this.vy += moveInput * this.accel * dt;
        } else {
          this.vy -= this.vy * Math.min(1, this.decel * dt);
          if (Math.abs(this.vy) < 2) this.vy = 0;
        }
        this.vy = Horology.Draw.clamp(this.vy, -this.maxSpeed, this.maxSpeed);
      }

      // Gentle hop opposite to gravity when grounded (W/Up in down, S/Down in up, D/Right in left, A/Left in right)
      if (input && this.grounded) {
        const jumpPressed =
          (gName === 'down' && (input.wasKeyPressed('KeyW') || input.wasKeyPressed('ArrowUp'))) ||
          (gName === 'up' && (input.wasKeyPressed('KeyS') || input.wasKeyPressed('ArrowDown')));
        if (jumpPressed) {
          const jumpDir = gravityDir ? -gravityDir.gy : -1;
          this.vy = jumpDir * 280;
          this.grounded = false;
        }
      }

      if (!externalPhysics) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this._clampToChamberBoundary();
      }

      // Spin winding key & little brass wheels proportional to speed
      const speed = Math.hypot(this.vx, this.vy);
      this.wheelSpin += (this.vx + this.vy) * dt * 0.14;
      this.windKeyAngle += dt * (1.2 + speed * 0.015);
    }

    /**
     * Ensures the player remains cleanly inside the circular dial boundary.
     * @private
     */
    _clampToChamberBoundary() {
      const dx = this.x - this.cx;
      const dy = this.y - this.cy;
      const dist = Math.hypot(dx, dy);
      const maxDist = Math.max(10, this.chamberRadius - this.radius);

      if (dist > maxDist && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        this.x = this.cx + nx * maxDist;
        this.y = this.cy + ny * maxDist;

        const outwardDot = this.vx * nx + this.vy * ny;
        if (outwardDot > 0) {
          this.vx -= outwardDot * nx;
          this.vy -= outwardDot * ny;
        }
      }
    }

    /**
     * Renders the charming pastel wind-up automaton oriented to the current gravity.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} [gravityAngle=Math.PI*0.5]
     */
    render(ctx, gravityAngle = Math.PI * 0.5) {
      const P = Horology.PALETTE;
      const { traceRoundedRect, drawSoftGlow } = Horology.Draw;

      // Character's local "down" aligns with gravityAngle, so local up is gravityAngle - PI/2
      const rot = gravityAngle - Math.PI * 0.5;
      const bob = Math.sin(this.time * 6) * 0.8;

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(rot);

      if (this.invulnerableTimer > 0) {
        const blink = 0.45 + 0.5 * Math.sin(this.time * 24);
        ctx.globalAlpha = blink;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 7, 0, Math.PI * 2);
        ctx.strokeStyle = P.skyDeep;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      drawSoftGlow(ctx, 0, 0, 28, 'rgba(195, 228, 247, 0.45)');

      // Rotating brass wind-up key at top of head
      const keyBow = Math.cos(this.windKeyAngle);
      ctx.save();
      ctx.translate(0, -this.radius - 4 + bob * 0.5);
      ctx.fillStyle = P.softGold;
      ctx.fillRect(-2, 0, 4, 7);
      ctx.beginPath();
      ctx.ellipse(-4 * keyBow, -3, Math.max(2, Math.abs(4 * keyBow)), 4, 0, 0, Math.PI * 2);
      ctx.ellipse(4 * keyBow, -3, Math.max(2, Math.abs(4 * keyBow)), 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = P.goldLight;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();
      ctx.restore();

      // Little rolling brass wheel-feet at bottom
      [-7, 7].forEach((wx) => {
        ctx.save();
        ctx.translate(wx, this.radius - 3);
        ctx.rotate(this.wheelSpin);
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = P.butterYellow;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = P.goldDark;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-3.5, 0);
        ctx.lineTo(3.5, 0);
        ctx.strokeStyle = P.warmInkSoft;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });

      // Main rounded enamel chassis
      ctx.beginPath();
      ctx.arc(0, bob * 0.4, this.radius - 1, 0, Math.PI * 2);
      ctx.fillStyle = P.skyBlue;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Pastel blush cheek & cream visor plate
      traceRoundedRect(ctx, -10.5, -7 + bob * 0.4, 21, 13, 6.5);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = P.skyDeep;
      ctx.stroke();

      // Expressive blinking eyes looking in facing direction
      const eyeOffsetX = this.facing * 2.2;
      const isBlinking = this.blinkTimer <= 0;
      [-4.2, 4.2].forEach((ex) => {
        ctx.beginPath();
        if (isBlinking) {
          ctx.moveTo(ex + eyeOffsetX - 2, -1 + bob * 0.4);
          ctx.lineTo(ex + eyeOffsetX + 2, -1 + bob * 0.4);
          ctx.strokeStyle = P.warmInk;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else {
          ctx.arc(ex + eyeOffsetX, -1 + bob * 0.4, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = P.warmInk;
          ctx.fill();
        }
      });

      // Rosy blush dots
      ctx.fillStyle = 'rgba(246, 202, 211, 0.9)';
      ctx.beginPath();
      ctx.arc(-7.5, 2.5 + bob * 0.4, 2, 0, Math.PI * 2);
      ctx.arc(7.5, 2.5 + bob * 0.4, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  Horology.PlayerBot = PlayerBot;
})(window);
