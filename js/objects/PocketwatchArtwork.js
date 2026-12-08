/**
 * @fileoverview Reusable animated pastel pocketwatch artwork with crown, bow,
 * open-heart escapement, interlocking rotating gears, and sweeping hands.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const ROMAN_NUMERALS = [
    'XII', 'I', 'II', 'III', 'IV', 'V',
    'VI', 'VII', 'VIII', 'IX', 'X', 'XI',
  ];

  /**
   * Procedural animated pocketwatch centerpiece used on the title screen.
   */
  class PocketwatchArtwork extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} [options.x=395] Center X of the pocketwatch dial.
     * @param {number} [options.y=385] Center Y of the pocketwatch dial.
     * @param {number} [options.radius=215] Dial radius.
     */
    constructor(options = {}) {
      const radius = options.radius || 215;
      super({
        x: options.x || 395,
        y: options.y || 385,
        width: radius * 2,
        height: radius * 2,
      });

      this.radius = radius;
      this.time = 0;
      this.gears = [];
      this._buildGearTrain();
    }

    /**
     * Creates an interlocking pastel gear train inside the open-heart movement.
     * @private
     */
    _buildGearTrain() {
      const P = Horology.PALETTE;
      const cx = this.x;
      const cy = this.y;
      const r = this.radius;

      this.gears = [
        // Main center drive wheel
        new Horology.Gear({
          x: cx - r * 0.12,
          y: cy + r * 0.08,
          radius: r * 0.44,
          teeth: 18,
          toothDepth: 11,
          speed: 0.34,
          spokes: 6,
          fillColor: P.butterYellow,
          rimColor: P.softGold,
          jewelColor: P.blushDeep,
        }),
        // Upper-right mint escapement wheel
        new Horology.Gear({
          x: cx + r * 0.34,
          y: cy - r * 0.24,
          radius: r * 0.31,
          teeth: 14,
          toothDepth: 9,
          speed: -0.44,
          spokes: 5,
          fillColor: P.mintGreen,
          rimColor: P.mintDeep,
          jewelColor: P.goldDark,
        }),
        // Lower-right blush intermediate wheel
        new Horology.Gear({
          x: cx + r * 0.31,
          y: cy + r * 0.34,
          radius: r * 0.25,
          teeth: 12,
          toothDepth: 8,
          speed: 0.52,
          spokes: 4,
          fillColor: P.blushPink,
          rimColor: P.blushDeep,
          jewelColor: P.lavenderDeep,
        }),
        // Upper-left sky-blue auxiliary wheel
        new Horology.Gear({
          x: cx - r * 0.38,
          y: cy - r * 0.3,
          radius: r * 0.24,
          teeth: 12,
          toothDepth: 8,
          speed: -0.58,
          spokes: 4,
          fillColor: P.skyBlue,
          rimColor: P.skyDeep,
          jewelColor: P.butterDeep,
        }),
        // Small lavender pinion wheel
        new Horology.Gear({
          x: cx - r * 0.45,
          y: cy + r * 0.28,
          radius: r * 0.19,
          teeth: 10,
          toothDepth: 7,
          speed: 0.72,
          spokes: 3,
          fillColor: P.lavender,
          rimColor: P.lavenderDeep,
          jewelColor: P.mintDeep,
        }),
      ];
    }

    /**
     * Advances gear rotation, balance wheel oscillation, and pulse rings.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      this.time += dt;
      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].update(dt, context);
      }
    }

    /**
     * Renders the complete pocketwatch assembly.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      const { createGoldGradient, drawDialTicks, drawSoftGlow } = Horology.Draw;
      const cx = this.x;
      const cy = this.y;
      const r = this.radius;
      const bobY = Math.sin(this.time * 1.4) * 4;

      ctx.save();
      ctx.translate(0, bobY);

      // Ambient glow behind pocketwatch
      drawSoftGlow(ctx, cx, cy, r + 90, 'rgba(250, 234, 171, 0.38)');

      // Bow ring & fluted winding crown at top
      this._renderCrownAndBow(ctx, cx, cy - r - 22);

      // Soft drop shadow
      ctx.beginPath();
      ctx.arc(cx + 4, cy + 12, r + 26, 0, Math.PI * 2);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      // Outer metallic gold case bezel
      ctx.beginPath();
      ctx.arc(cx, cy, r + 26, 0, Math.PI * 2);
      ctx.fillStyle = createGoldGradient(ctx, cx - r - 26, cy - r - 26, (r + 26) * 2, (r + 26) * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Inner stepped bezel highlight
      ctx.beginPath();
      ctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Porcelain cream dial base
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Open-heart cutaway interior with pastel bridge plates and rotating gears
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 30, 0, Math.PI * 2);
      ctx.clip();

      const innerGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, r - 25);
      innerGrad.addColorStop(0, '#fdf6ea');
      innerGrad.addColorStop(1, '#f3e7d5');
      ctx.fillStyle = innerGrad;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Subtle pastel movement bridge arcs
      ctx.strokeStyle = 'rgba(214, 204, 242, 0.5)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx - 35, cy + 25, r * 0.55, -0.6, 1.9);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(195, 228, 247, 0.5)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx + 45, cy - 35, r * 0.48, 2.2, 4.7);
      ctx.stroke();

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].render(ctx);
      }

      // Oscillating hairspring / balance ring at top-left
      this._renderBalanceWheel(ctx, cx - r * 0.36, cy - r * 0.3, 28);

      // Expanding solenoid pulse ripple from center
      this._renderSolenoidPulse(ctx, cx, cy);

      ctx.restore();

      // Dial chapter ring & ticks
      ctx.beginPath();
      ctx.arc(cx, cy, r - 30, 0, Math.PI * 2);
      ctx.strokeStyle = P.softGold;
      ctx.lineWidth = 2;
      ctx.stroke();

      drawDialTicks(ctx, cx, cy, r - 3, 60, 5, P.goldDark);
      this._renderNumerals(ctx, cx, cy, r - 17);

      // Watch hands sweeping over the movement
      this._renderHands(ctx, cx, cy, r);

      // Glass crystal sheen highlight
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.28, cy - r * 0.34, r * 0.52, r * 0.22, -0.45, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fill();

      ctx.restore();
    }

    /**
     * Draws the pocketwatch crown stem and pendant bow ring.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} topX
     * @param {number} topY
     * @private
     */
    _renderCrownAndBow(ctx, topX, topY) {
      const P = Horology.PALETTE;
      const { createGoldGradient, traceRoundedRect } = Horology.Draw;

      ctx.save();

      // Pendant bow loop
      ctx.beginPath();
      ctx.ellipse(topX, topY - 40, 36, 32, 0, 0, Math.PI * 2);
      ctx.lineWidth = 11;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(topX, topY - 40, 36, 32, 0, 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = P.goldLight;
      ctx.stroke();

      // Stem collar
      traceRoundedRect(ctx, topX - 15, topY - 12, 30, 22, 6);
      ctx.fillStyle = createGoldGradient(ctx, topX - 15, topY - 12, 30, 22);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Fluted winding crown
      traceRoundedRect(ctx, topX - 24, topY - 30, 48, 22, 9);
      ctx.fillStyle = createGoldGradient(ctx, topX - 24, topY - 30, 48, 22);
      ctx.fill();
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Crown flutes
      ctx.strokeStyle = 'rgba(179, 141, 70, 0.6)';
      ctx.lineWidth = 1.6;
      for (let dx = -16; dx <= 16; dx += 8) {
        ctx.beginPath();
        ctx.moveTo(topX + dx, topY - 27);
        ctx.lineTo(topX + dx, topY - 11);
        ctx.stroke();
      }

      ctx.restore();
    }

    /**
     * Draws an oscillating hairspring balance ring.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} bx
     * @param {number} by
     * @param {number} radius
     * @private
     */
    _renderBalanceWheel(ctx, bx, by, radius) {
      const P = Horology.PALETTE;
      const swing = Math.sin(this.time * 4.5) * 0.95;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(swing);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0.25, Math.PI * 1.85);
      ctx.strokeStyle = P.lavenderDeep;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    /**
     * Draws gentle magnetic solenoid pulse waves from the central arbor.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx
     * @param {number} cy
     * @private
     */
    _renderSolenoidPulse(ctx, cx, cy) {
      const P = Horology.PALETTE;
      for (let i = 0; i < 2; i += 1) {
        const phase = (this.time * 0.45 + i * 0.5) % 1;
        const radius = 20 + phase * (this.radius * 0.62);
        const alpha = (1 - phase) * 0.42;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = i === 0 ? `rgba(140, 199, 174, ${alpha})` : `rgba(226, 163, 178, ${alpha})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    /**
     * Draws delicate Roman hour markers on the outer chapter ring.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx
     * @param {number} cy
     * @param {number} radius
     * @private
     */
    _renderNumerals(ctx, cx, cy, radius) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      ctx.save();
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 13px ${FONTS.display}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const nx = cx + Math.cos(angle) * radius;
        const ny = cy + Math.sin(angle) * radius;
        ctx.fillText(ROMAN_NUMERALS[i], nx, ny);
      }
      ctx.restore();
    }

    /**
     * Draws ornate Breguet-style hour, minute, and sweeping second hands.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx
     * @param {number} cy
     * @param {number} r
     * @private
     */
    _renderHands(ctx, cx, cy, r) {
      const P = Horology.PALETTE;
      const minuteAngle = -Math.PI * 0.32 + this.time * 0.08;
      const hourAngle = Math.PI * 0.78 + this.time * 0.015;
      const secondAngle = -Math.PI * 0.5 + this.time * 0.85;

      // Hour hand
      this._drawHand(ctx, cx, cy, hourAngle, r * 0.46, 6.5, P.warmInk);
      // Minute hand
      this._drawHand(ctx, cx, cy, minuteAngle, r * 0.68, 4.5, P.warmInkSoft);

      // Sweeping rose-gold second hand
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(secondAngle);
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(r * 0.74, 0);
      ctx.strokeStyle = P.blushDeep;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      // Central brass cap & blush jewel
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fillStyle = P.goldLight;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = P.blushDeep;
      ctx.fill();
    }

    /**
     * Draws a tapered watch hand with a decorative pommel ring.
     * @private
     */
    _drawHand(ctx, cx, cy, angle, length, width, color) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-12, -width * 0.45);
      ctx.lineTo(length, 0);
      ctx.lineTo(-12, width * 0.45);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.arc(length * 0.72, 0, width * 0.75, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  Horology.PocketwatchArtwork = PocketwatchArtwork;
})(window);
