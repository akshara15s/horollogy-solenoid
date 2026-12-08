/**
 * @fileoverview Detailed procedural pastel pocketwatch interior environment with
 * interlocking multi-speed gears, circular movement plates, watchmaker screws,
 * jewel bearings, clock markings, and mechanical frames.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const DIAL_MARKERS = [
    'XII', 'I', 'II', 'III', 'IV', 'V',
    'VI', 'VII', 'VIII', 'IX', 'X', 'XI',
  ];

  /**
   * Procedural clockwork pocketwatch chamber rendered entirely with Canvas 2D.
   */
  class ClockworkEnvironment extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} [options.cx=640]
     * @param {number} [options.cy=384]
     * @param {number} [options.radius=262]
     */
    constructor(options = {}) {
      const cx = options.cx || 640;
      const cy = options.cy || 384;
      const radius = options.radius || 262;
      super({
        x: cx,
        y: cy,
        width: radius * 2,
        height: radius * 2,
      });

      this.cx = cx;
      this.cy = cy;
      this.radius = radius;
      this.level = options.level || 1;
      this.time = 0;
      this.gears = [];
      this.screws = [];
      this.jewels = [];
      this._buildMechanism();
    }

    /**
     * Constructs interlocking multi-speed gears, screw anchors, and jewel chatons.
     * @private
     */
    _buildMechanism() {
      const P = Horology.PALETTE;
      const cx = this.cx;
      const cy = this.cy;

      // Six interlocking gears running at distinct speeds and alternating directions
      this.gears = [
        // Slow foundation barrel wheel (upper-left)
        new Horology.Gear({
          x: cx - 122,
          y: cy - 84,
          radius: 82,
          teeth: 20,
          toothDepth: 10,
          speed: 0.2,
          spokes: 6,
          fillColor: P.butterYellow,
          rimColor: P.softGold,
          jewelColor: P.blushDeep,
          alpha: 0.72,
        }),
        // Medium counter-rotating lavender center-right wheel
        new Horology.Gear({
          x: cx + 116,
          y: cy - 72,
          radius: 70,
          teeth: 16,
          toothDepth: 9,
          speed: -0.34,
          spokes: 5,
          fillColor: P.lavender,
          rimColor: P.lavenderDeep,
          jewelColor: P.skyDeep,
          alpha: 0.74,
        }),
        // Brisk mint escapement wheel (lower-center)
        new Horology.Gear({
          x: cx + 12,
          y: cy + 108,
          radius: 64,
          teeth: 14,
          toothDepth: 8,
          speed: 0.48,
          spokes: 5,
          fillColor: P.mintGreen,
          rimColor: P.mintDeep,
          jewelColor: P.goldDark,
          alpha: 0.72,
        }),
        // Small sky-blue pinion meshing left/lower
        new Horology.Gear({
          x: cx - 108,
          y: cy + 78,
          radius: 44,
          teeth: 12,
          toothDepth: 7,
          speed: -0.68,
          spokes: 4,
          fillColor: P.skyBlue,
          rimColor: P.skyDeep,
          jewelColor: P.blushDeep,
          alpha: 0.78,
        }),
        // Quick blush fourth wheel (upper-center)
        new Horology.Gear({
          x: cx + 4,
          y: cy - 134,
          radius: 40,
          teeth: 10,
          toothDepth: 6.5,
          speed: 0.88,
          spokes: 4,
          fillColor: P.blushPink,
          rimColor: P.blushDeep,
          jewelColor: P.mintDeep,
          alpha: 0.78,
        }),
        // Fast gold-cream regulator pinion (lower-right)
        new Horology.Gear({
          x: cx + 124,
          y: cy + 68,
          radius: 34,
          teeth: 10,
          toothDepth: 6,
          speed: -1.12,
          spokes: 3,
          fillColor: P.creamWarm,
          rimColor: P.softGold,
          jewelColor: P.lavenderDeep,
          alpha: 0.85,
        }),
      ];

      // Slotted watchmaker screws around bridge plates & bezel frame
      this.screws = [
        { x: cx - 188, y: cy - 28, r: 7, angle: 0.4, tint: P.goldLight },
        { x: cx + 188, y: cy - 28, r: 7, angle: 1.2, tint: P.goldLight },
        { x: cx - 140, y: cy + 150, r: 6.5, angle: 0.8, tint: P.blushPink },
        { x: cx + 140, y: cy + 150, r: 6.5, angle: 2.1, tint: P.skyBlue },
        { x: cx - 64, y: cy - 178, r: 6, angle: 0.2, tint: P.mintGreen },
        { x: cx + 64, y: cy - 178, r: 6, angle: 1.5, tint: P.lavender },
        { x: cx, y: cy + 190, r: 7, angle: 0.65, tint: P.goldLight },
      ];

      // Jewel bearings in gold chatons
      this.jewels = [
        { x: cx - 165, y: cy + 44, r: 8, color: P.blushDeep },
        { x: cx + 166, y: cy + 42, r: 8, color: P.mintDeep },
        { x: cx - 58, y: cy + 152, r: 7, color: P.lavenderDeep },
        { x: cx + 58, y: cy + 152, r: 7, color: P.skyDeep },
      ];
    }

    /**
     * Advances gear rotation and hairspring oscillation.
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
     * Renders the outer mechanical case frame, movement plates, gears, screws, and markings.
     * @param {CanvasRenderingContext2D} ctx
     */
    renderCaseAndPlates(ctx) {
      const P = Horology.PALETTE;
      const { createGoldGradient, drawDialTicks } = Horology.Draw;
      const cx = this.cx;
      const cy = this.cy;
      const r = this.radius;

      ctx.save();

      // Mechanical corner mounting lugs / frame brackets behind case
      this._renderMechanicalFrame(ctx, cx, cy, r);

      // Soft ambient drop shadow beneath pocketwatch case
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 10, r + 24, 0, Math.PI * 2);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      // Outer stepped metallic gold bezel
      ctx.beginPath();
      ctx.arc(cx, cy, r + 24, 0, Math.PI * 2);
      ctx.fillStyle = createGoldGradient(ctx, cx - r - 24, cy - r - 24, (r + 24) * 2, (r + 24) * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Bezel inner highlight groove
      ctx.beginPath();
      ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Porcelain-cream dial face
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Clipped interior movement cavity
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 30, 0, Math.PI * 2);
      ctx.clip();

      this._renderCircularPlatesAndPerlage(ctx, cx, cy, r - 30);

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].render(ctx);
      }

      this._renderBridgesAndBalance(ctx, cx, cy);
      ctx.restore();

      // Chapter ring boundary & delicate clock markings
      ctx.beginPath();
      ctx.arc(cx, cy, r - 30, 0, Math.PI * 2);
      ctx.strokeStyle = P.softGold;
      ctx.lineWidth = 2;
      ctx.stroke();

      drawDialTicks(ctx, cx, cy, r - 4, 60, 5, P.goldDark);
      this._renderDialNumerals(ctx, cx, cy, r - 17);

      // Decorative watchmaker screws & glowing jewel chatons
      for (let i = 0; i < this.screws.length; i += 1) {
        const s = this.screws[i];
        this._drawScrew(ctx, s.x, s.y, s.r, s.angle, s.tint);
      }
      for (let i = 0; i < this.jewels.length; i += 1) {
        const j = this.jewels[i];
        this._drawJewelChaton(ctx, j.x, j.y, j.r, j.color, i);
      }

      // Gentle glowing central halo and animated watch hands behind solenoid core
      this._renderAnimatedClockHands(ctx, cx, cy, r);

      ctx.restore();
    }

    /**
     * Renders four decorative pastel brass corner brackets framing the circular watch.
     * @private
     */
    _renderMechanicalFrame(ctx, cx, cy, r) {
      const P = Horology.PALETTE;
      const { traceRoundedRect } = Horology.Draw;
      const span = r + 14;

      ctx.save();
      // Subtle filigree frame halo behind bezel
      ctx.beginPath();
      ctx.arc(cx, cy, r + 34, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217, 184, 114, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Four diagonal brass mounting lugs with screws
      for (let i = 0; i < 4; i += 1) {
        const angle = Math.PI * 0.25 + i * Math.PI * 0.5;
        ctx.save();
        ctx.translate(cx + Math.cos(angle) * span, cy + Math.sin(angle) * span);
        ctx.rotate(angle);
        traceRoundedRect(ctx, -18, -14, 34, 28, 8);
        ctx.fillStyle = P.goldLight;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.goldDark;
        ctx.stroke();
        this._drawScrew(ctx, 5, 0, 4.5, angle, P.creamWarm);
        ctx.restore();
      }
      ctx.restore();
    }

    /**
     * Draws concentric engine-turned circular movement plates inside the watch cavity.
     * @private
     */
    _renderCircularPlatesAndPerlage(ctx, cx, cy, cavityRadius) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;

      // Warm radial base plate tinted subtly per level for distinct pocketwatch interiors
      const plateGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, cavityRadius);
      if (this.level === 2) {
        plateGrad.addColorStop(0, '#f9f6ff');
        plateGrad.addColorStop(0.62, '#eeeaf9');
        plateGrad.addColorStop(1, '#e4e9f5');
      } else if (this.level >= 3) {
        plateGrad.addColorStop(0, '#fff7f8');
        plateGrad.addColorStop(0.62, '#fae9ee');
        plateGrad.addColorStop(1, '#f2e1e6');
      } else {
        plateGrad.addColorStop(0, '#fdf7ec');
        plateGrad.addColorStop(0.62, '#f6ecda');
        plateGrad.addColorStop(1, '#efe1cb');
      }
      ctx.fillStyle = plateGrad;
      ctx.fillRect(cx - cavityRadius, cy - cavityRadius, cavityRadius * 2, cavityRadius * 2);

      // Subtle perlage rings
      ctx.strokeStyle = 'rgba(217, 184, 114, 0.24)';
      ctx.lineWidth = 1.25;
      [84, 132, 180, 214].forEach((ringR) => {
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Elaborate filigree escapement ring & jewel studs for Level 3 Grand Escapement
      if (this.level >= 3) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 148, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(201, 130, 147, 0.35)';
        ctx.lineWidth = 7;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 196, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(179, 141, 70, 0.32)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 8]);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let k = 0; k < 8; k += 1) {
          const a = (k / 8) * Math.PI * 2;
          const jx = cx + Math.cos(a) * 148;
          const jy = cy + Math.sin(a) * 148;
          ctx.beginPath();
          ctx.arc(jx, jy, 4, 0, Math.PI * 2);
          ctx.fillStyle = k % 2 === 0 ? P.butterYellow : P.lavender;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = P.goldDark;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sub-dial circular recessed plates
      const subDials = [
        { x: cx - 108, y: cy + 78, r: 54, fill: 'rgba(195, 228, 247, 0.24)' },
        { x: cx + 116, y: cy - 72, r: 78, fill: 'rgba(214, 204, 242, 0.24)' },
        { x: cx + 12, y: cy + 108, r: 72, fill: 'rgba(191, 232, 213, 0.24)' },
      ];
      for (let i = 0; i < subDials.length; i += 1) {
        const sd = subDials[i];
        ctx.beginPath();
        ctx.arc(sd.x, sd.y, sd.r, 0, Math.PI * 2);
        ctx.fillStyle = sd.fill;
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = 'rgba(184, 145, 70, 0.32)';
        ctx.stroke();
      }

      // Engraved caliber signature arc near bottom
      ctx.fillStyle = 'rgba(115, 101, 110, 0.55)';
      ctx.font = `700 10px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const caliberTag =
        this.level === 2
          ? 'CALIBER G1458-II • GRAVITY IN MOTION'
          : this.level >= 3
            ? 'CALIBER G1458-III • GRAND ESCAPEMENT'
            : 'CALIBER G1458-I • THE FIRST TICK';
      ctx.fillText(caliberTag, cx, cy + cavityRadius - 20);
    }

    /**
     * Draws sculpted pastel bridge arcs and an oscillating hairspring balance assembly.
     * @private
     */
    _renderBridgesAndBalance(ctx, cx, cy) {
      const P = Horology.PALETTE;

      // Pastel curved movement bridges
      ctx.save();
      ctx.lineCap = 'round';

      // Left blush bridge
      ctx.beginPath();
      ctx.arc(cx - 50, cy + 10, 146, 2.35, 3.85);
      ctx.strokeStyle = 'rgba(246, 202, 211, 0.55)';
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(184, 145, 70, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Right mint bridge
      ctx.beginPath();
      ctx.arc(cx + 50, cy - 10, 142, -0.75, 0.72);
      ctx.strokeStyle = 'rgba(191, 232, 213, 0.55)';
      ctx.lineWidth = 16;
      ctx.stroke();

      // Oscillating balance cock at top-right
      const bx = cx + 68;
      const by = cy - 118;
      const swing = Math.sin(this.time * 4.2) * 0.85;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(swing);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0.25, Math.PI * 1.85);
      ctx.strokeStyle = P.lavenderDeep;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.strokeStyle = P.softGold;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    /**
     * Draws Roman numeral hour markings around the chapter ring.
     * @private
     */
    _renderDialNumerals(ctx, cx, cy, radius) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      ctx.save();
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 12.5px ${FONTS.display}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const nx = cx + Math.cos(angle) * radius;
        const ny = cy + Math.sin(angle) * radius;
        ctx.fillText(DIAL_MARKERS[i], nx, ny);
      }
      ctx.restore();
    }

    /**
     * Draws a slotted watchmaker screw head.
     * @private
     */
    _drawScrew(ctx, x, y, r, angle, fillTint) {
      const P = Horology.PALETTE;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = fillTint || P.goldLight;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r * 0.65, 0);
      ctx.lineTo(r * 0.65, 0);
      ctx.strokeStyle = P.warmInkSoft;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }

    /**
     * Draws a jewel bearing encased in a gold chaton ring with a gentle breathing glow.
     * @private
     */
    _drawJewelChaton(ctx, x, y, r, jewelColor, phaseIndex = 0) {
      const P = Horology.PALETTE;
      const { drawSoftGlow } = Horology.Draw;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.2 + phaseIndex * 1.1);

      ctx.save();
      drawSoftGlow(ctx, x, y, r * (2.2 + pulse * 0.6), 'rgba(250, 234, 171, 0.35)');

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = P.goldLight;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
      ctx.fillStyle = jewelColor;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x - r * 0.16, y - r * 0.16, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fill();
      ctx.restore();
    }

    /**
     * Draws animated watch hands and a subtle solenoid center glow inside the dial.
     * @private
     */
    _renderAnimatedClockHands(ctx, cx, cy, r) {
      const P = Horology.PALETTE;
      const { drawSoftGlow } = Horology.Draw;

      const glowPulse = 88 + Math.sin(this.time * 2.1) * 10;
      drawSoftGlow(ctx, cx, cy, glowPulse, 'rgba(250, 234, 171, 0.34)');

      const hourAngle = -Math.PI * 0.72 + this.time * 0.025;
      const minuteAngle = -Math.PI * 0.25 + this.time * 0.11;
      const secondAngle = -Math.PI * 0.5 + this.time * 0.9;

      // Hour hand
      this._drawClockHand(ctx, cx, cy, hourAngle, r * 0.44, 5.5, 'rgba(74, 63, 70, 0.38)');
      // Minute hand
      this._drawClockHand(ctx, cx, cy, minuteAngle, r * 0.68, 3.8, 'rgba(115, 101, 110, 0.42)');

      // Delicate rose-gold sweeping second hand
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(secondAngle);
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(r * 0.76, 0);
      ctx.strokeStyle = 'rgba(226, 163, 178, 0.68)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    /**
     * Draws an individual tapered watch hand.
     * @private
     */
    _drawClockHand(ctx, cx, cy, angle, length, width, color) {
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
      ctx.restore();
    }
  }

  Horology.ClockworkEnvironment = ClockworkEnvironment;
})(window);
