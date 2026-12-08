/**
 * @fileoverview Reusable magnetic plunger object with visible solenoid coil windings,
 * central movable brass pin, magnetic aura glow, selection indicator, and stroke animation.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Reusable magnetic solenoid plunger positioned radially inside the pocketwatch.
   */
  class MagneticPlunger extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} options.index Plunger index (0..2).
     * @param {string} options.label Display color name.
     * @param {string} options.fill Pastel cap fill color.
     * @param {string} options.border Accent border color.
     * @param {string} options.key Keyboard shortcut code (e.g. 'Digit1').
     * @param {string} options.keyLabel Short key label ('1').
     * @param {number} options.cx Pocketwatch center X.
     * @param {number} options.cy Pocketwatch center Y.
     * @param {number} options.angle Radial placement angle in radians.
     * @param {number} [options.orbitRadius=172] Distance from dial center.
     * @param {number} [options.hitRadius=46]
     */
    constructor(options) {
      const orbitRadius = options.orbitRadius || 172;
      const x = options.cx + Math.cos(options.angle) * orbitRadius;
      const y = options.cy + Math.sin(options.angle) * orbitRadius;
      const hitRadius = options.hitRadius || 46;

      super({
        x,
        y,
        width: hitRadius * 2,
        height: hitRadius * 2,
      });

      this.index = options.index;
      this.label = options.label;
      this.fill = options.fill;
      this.border = options.border;
      this.key = options.key;
      this.keyLabel = options.keyLabel;

      this.cx = options.cx;
      this.cy = options.cy;
      this.angle = options.angle;
      this.orbitRadius = orbitRadius;
      this.hitRadius = hitRadius;

      this.hovered = false;
      this.selected = false;
      this.isNextTarget = false;

      // Activation kinematics
      this.extension = 0; // 0 = resting, 1 = fully thrust inward
      this.activationGlow = 0;
      this.chargeWave = 0;
      this.time = 0;
    }

    /**
     * Checks circular hit bounds against logical pointer coordinates.
     * @param {number} px
     * @param {number} py
     * @returns {boolean}
     */
    containsPoint(px, py) {
      const dx = px - this.x;
      const dy = py - this.y;
      return dx * dx + dy * dy <= this.hitRadius * this.hitRadius;
    }

    /**
     * Triggers the plunger's magnetic stroke and activation glow.
     */
    activate() {
      this.extension = 1;
      this.activationGlow = 1;
      this.chargeWave = 1;
    }

    /**
     * Updates hover hit-testing and spring return animation.
     * @param {number} dt
     * @param {Object} context
     * @returns {{ hovered: boolean, clicked: boolean }}
     */
    update(dt, context) {
      this.time += dt;
      this.extension = Math.max(0, this.extension - dt * 3.1);
      this.activationGlow = Math.max(0, this.activationGlow - dt * 2.0);
      this.chargeWave = Math.max(0, this.chargeWave - dt * 1.6);

      const input = context && context.input;
      let clicked = false;
      if (input) {
        this.hovered = this.containsPoint(input.pointer.x, input.pointer.y);
        if (this.hovered) {
          input.setCursor('pointer');
          if (input.pointer.justPressed) {
            clicked = true;
          }
        }
      } else {
        this.hovered = false;
      }

      return { hovered: this.hovered, clicked };
    }

    /**
     * Renders the magnetic aura, visible copper/gold coil sleeve, movable pin,
     * selection bracket, and plunger cap.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { drawSoftGlow, traceRoundedRect } = Horology.Draw;

      const dirX = Math.cos(this.angle);
      const dirY = Math.sin(this.angle);
      const pinTravel = this.extension * 30;
      const capX = this.x - dirX * (this.extension * 16);
      const capY = this.y - dirY * (this.extension * 16);

      ctx.save();

      // Guide track toward center dial
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.cx + dirX * 68, this.cy + dirY * 68);
      ctx.strokeStyle = this.isNextTarget
        ? this.border
        : 'rgba(184, 145, 70, 0.34)';
      ctx.lineWidth = this.isNextTarget ? 3.5 : 2;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Magnetic glow aura (intensifies on hover, selection, target, or activation)
      const glowStrength =
        0.24 +
        (this.hovered ? 0.16 : 0) +
        (this.selected ? 0.18 : 0) +
        this.activationGlow * 0.42;
      const glowRadius = 56 + this.activationGlow * 20 + (this.selected ? 6 : 0);
      drawSoftGlow(ctx, this.x, this.y, glowRadius, this._rgbaFromHex(this.border, glowStrength));

      // Visible solenoid coil barrel & central movable pin oriented radially inward
      ctx.save();
      ctx.translate(this.x, this.y);
      // Local +X points radially inward toward pocketwatch center
      ctx.rotate(this.angle + Math.PI);

      // Central movable brass pin
      const pinX = 10 + pinTravel;
      traceRoundedRect(ctx, pinX, -5.5, 48, 11, 5.5);
      ctx.fillStyle = P.goldLight;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Tapered pin tip
      ctx.beginPath();
      ctx.arc(pinX + 47, 0, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = this.activationGlow > 0.2 ? this.fill : P.butterYellow;
      ctx.fill();
      ctx.strokeStyle = P.goldDark;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Coil sleeve housing
      traceRoundedRect(ctx, -10, -15, 42, 30, 8);
      ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = this.selected ? P.warmInk : P.softGold;
      ctx.stroke();

      // Visible solenoid coil windings (copper/gold helices)
      const coilLoops = 5;
      for (let i = 0; i < coilLoops; i += 1) {
        const wx = -2 + i * 7.2;
        ctx.beginPath();
        ctx.moveTo(wx, -13);
        ctx.lineTo(wx + 2.5, 13);
        ctx.strokeStyle = this.activationGlow > 0.15 ? this.border : P.roseCopper;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(wx, -13);
        ctx.lineTo(wx + 2.5, 13);
        ctx.strokeStyle = 'rgba(255, 244, 224, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();

      // Keyboard selection reticle ring
      if (this.selected) {
        const dashSpin = this.time * 1.4;
        ctx.save();
        ctx.translate(capX, capY);
        ctx.rotate(dashSpin);
        ctx.beginPath();
        ctx.arc(0, 0, 41, 0, Math.PI * 2);
        ctx.strokeStyle = P.warmInk;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Plunger cap
      const capScale = this.hovered ? 1.05 : 1;
      ctx.save();
      ctx.translate(capX, capY);
      ctx.scale(capScale, capScale);

      ctx.beginPath();
      ctx.arc(0, 0, 31, 0, Math.PI * 2);
      ctx.fillStyle = this.fill;
      ctx.fill();
      ctx.lineWidth = this.selected ? 3 : 2.3;
      ctx.strokeStyle = this.selected ? P.warmInk : this.border;
      ctx.stroke();

      // Inner jewel rim
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 17px ${FONTS.ui}`;
      ctx.fillText(this.keyLabel, 0, -5);

      ctx.font = `600 10.5px ${FONTS.ui}`;
      ctx.fillStyle = P.warmInkSoft;
      ctx.fillText(this.label, 0, 12);
      ctx.restore();

      ctx.restore();
    }

    /**
     * Converts a hex color (#rrggbb) into an rgba string with custom alpha.
     * @private
     */
    _rgbaFromHex(hex, alpha) {
      const clean = (hex || '#d9b872').replace('#', '');
      if (clean.length !== 6) {
        return `rgba(217, 184, 114, ${alpha})`;
      }
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }

  Horology.MagneticPlunger = MagneticPlunger;
})(window);
