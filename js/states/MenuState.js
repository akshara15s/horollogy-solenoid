/**
 * @fileoverview Animated pastel title screen showcasing the G1458 pocketwatch
 * artwork, interlocking rotating gears, game title, and Play button.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Animated Title Screen state.
   */
  class MenuState {
    constructor() {
      this.time = 0;
      this.pocketwatch = null;
      this.ambientGears = [];
      this.motes = [];
      this.playButton = null;
      this.buttons = [];
    }

    /**
     * Initializes the animated title screen composition.
     * @param {Object} context
     */
    enter(context) {
      const P = Horology.PALETTE;
      this.time = 0;

      this.pocketwatch = new Horology.PocketwatchArtwork({
        x: 360,
        y: 392,
        radius: 204,
      });

      this.ambientGears = [
        new Horology.Gear({
          x: 108,
          y: 120,
          radius: 86,
          teeth: 16,
          speed: 0.22,
          fillColor: P.lavender,
          rimColor: P.lavenderDeep,
          jewelColor: P.butterDeep,
          alpha: 0.42,
        }),
        new Horology.Gear({
          x: 1180,
          y: 132,
          radius: 96,
          teeth: 18,
          speed: -0.2,
          fillColor: P.mintGreen,
          rimColor: P.mintDeep,
          jewelColor: P.blushDeep,
          alpha: 0.42,
        }),
        new Horology.Gear({
          x: 1120,
          y: 615,
          radius: 108,
          teeth: 20,
          speed: 0.18,
          fillColor: P.blushPink,
          rimColor: P.blushDeep,
          jewelColor: P.skyDeep,
          alpha: 0.36,
        }),
        new Horology.Gear({
          x: 635,
          y: 640,
          radius: 64,
          teeth: 14,
          speed: -0.32,
          fillColor: P.skyBlue,
          rimColor: P.skyDeep,
          jewelColor: P.goldDark,
          alpha: 0.36,
        }),
      ];

      this.motes = this._createMotes(context.width, context.height, 22);

      const panelCenterX = 910;
      this.playButton = new Horology.UIButton({
        x: panelCenterX - 155,
        y: 434,
        width: 310,
        height: 64,
        label: 'Play',
        sublabel: 'Enter Caliber Chamber',
        variant: 'primary',
        fontSize: 24,
        radius: 20,
        onClick: () => {
          context.stateManager.transitionTo('playing', { level: 1 });
        },
      });

      this.howToPlayButton = new Horology.UIButton({
        x: panelCenterX - 155,
        y: 512,
        width: 310,
        height: 50,
        label: 'How to Play',
        variant: 'lavender',
        fontSize: 18,
        radius: 17,
        onClick: () => {
          context.stateManager.transitionTo('instructions', { returnTo: 'menu' });
        },
      });

      this.buttons = [this.playButton, this.howToPlayButton];
    }

    /**
     * Generates deterministic floating pastel motes.
     * @param {number} width
     * @param {number} height
     * @param {number} count
     * @returns {Array<Object>}
     * @private
     */
    _createMotes(width, height, count) {
      const P = Horology.PALETTE;
      const colors = [P.goldLight, P.blushPink, P.mintGreen, P.skyBlue, P.lavender];
      const motes = [];
      for (let i = 0; i < count; i += 1) {
        motes.push({
          x: ((i * 197) % (width - 80)) + 40,
          y: ((i * 113) % (height - 80)) + 40,
          r: 3 + (i % 4) * 1.4,
          speedY: 8 + (i % 5) * 3,
          driftPhase: i * 0.85,
          color: colors[i % colors.length],
        });
      }
      return motes;
    }

    /**
     * Updates gears, pocketwatch hands/escapement, floating motes, and inputs.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      this.time += dt;

      for (let i = 0; i < this.ambientGears.length; i += 1) {
        this.ambientGears[i].update(dt, context);
      }

      this.pocketwatch.update(dt, context);

      for (let i = 0; i < this.motes.length; i += 1) {
        const m = this.motes[i];
        m.y -= m.speedY * dt;
        if (m.y < -15) {
          m.y = context.height + 15;
        }
      }

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].update(dt, context);
      }

      if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
        context.stateManager.transitionTo('playing', { level: 1 });
      } else if (context.input.wasAnyKeyPressed(['KeyH', 'KeyI'])) {
        context.stateManager.transitionTo('instructions', { returnTo: 'menu' });
      }
    }

    /**
     * Renders the animated title screen.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const { drawPastelBackdrop } = Horology.Draw;

      drawPastelBackdrop(ctx, context.width, context.height);

      // Ambient background gears
      for (let i = 0; i < this.ambientGears.length; i += 1) {
        this.ambientGears[i].render(ctx);
      }

      // Soft floating motes
      this._renderMotes(ctx);

      // Left centerpiece pocketwatch
      this.pocketwatch.render(ctx);

      // Right title plaque & Play CTA
      this._renderTitlePlaque(ctx);

      // Interactive Play button
      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].render(ctx);
      }
    }

    /**
     * Renders drifting pastel dust motes.
     * @param {CanvasRenderingContext2D} ctx
     * @private
     */
    _renderMotes(ctx) {
      ctx.save();
      for (let i = 0; i < this.motes.length; i += 1) {
        const m = this.motes[i];
        const x = m.x + Math.sin(this.time * 1.1 + m.driftPhase) * 14;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.color;
        ctx.fill();
      }
      ctx.restore();
    }

    /**
     * Renders the cream & gold title plaque on the right half of the canvas.
     * @param {CanvasRenderingContext2D} ctx
     * @private
     */
    _renderTitlePlaque(ctx) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect, createGoldGradient } = Horology.Draw;

      const cardX = 640;
      const cardY = 114;
      const cardW = 540;
      const cardH = 496;
      const cx = cardX + cardW * 0.5;

      ctx.save();

      // Card soft shadow
      traceRoundedRect(ctx, cardX + 4, cardY + 10, cardW, cardH, 32);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      // Card ivory plate
      traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Inner engraved hairline border
      traceRoundedRect(ctx, cardX + 12, cardY + 12, cardW - 24, cardH - 24, 24);
      ctx.strokeStyle = 'rgba(217, 184, 114, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Corner brass rivets
      const corners = [
        [cardX + 28, cardY + 28],
        [cardX + cardW - 28, cardY + 28],
        [cardX + 28, cardY + cardH - 28],
        [cardX + cardW - 28, cardY + cardH - 28],
      ];
      for (let i = 0; i < corners.length; i += 1) {
        ctx.beginPath();
        ctx.arc(corners[i][0], corners[i][1], 4.5, 0, Math.PI * 2);
        ctx.fillStyle = P.softGold;
        ctx.fill();
      }

      // Caliber pill badge
      traceRoundedRect(ctx, cx - 102, cardY + 38, 204, 32, 16);
      ctx.fillStyle = P.mintGreen;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.mintDeep;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 13px ${FONTS.mono}`;
      ctx.fillText('CALIBER G1458', cx, cardY + 54);

      // Game Name
      ctx.fillStyle = 'rgba(217, 184, 114, 0.35)';
      ctx.font = `700 54px ${FONTS.display}`;
      ctx.fillText('HOROLOGY', cx + 2, cardY + 125);

      ctx.fillStyle = P.warmInk;
      ctx.fillText('HOROLOGY', cx, cardY + 122);

      // Ribbon pill for SOLENOID
      traceRoundedRect(ctx, cx - 178, cardY + 158, 356, 54, 18);
      ctx.fillStyle = P.blushPink;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.blushDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 36px ${FONTS.display}`;
      ctx.fillText('SOLENOID', cx, cardY + 186);

      // Ornamental divider with jewel
      ctx.strokeStyle = createGoldGradient(ctx, cx - 170, cardY + 240, 340, 4);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 170, cardY + 240);
      ctx.lineTo(cx - 16, cardY + 240);
      ctx.moveTo(cx + 16, cardY + 240);
      ctx.lineTo(cx + 170, cardY + 240);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cardY + 240, 6, 0, Math.PI * 2);
      ctx.fillStyle = P.butterYellow;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Concept summary
      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 16px ${FONTS.ui}`;
      ctx.fillText('Operate magnetic plungers inside a living pocketwatch.', cx, cardY + 272);
      ctx.fillText('Sync pin-locks, adapt to shifting gravity & dodge coils.', cx, cardY + 296);

      // Subtle pulse halo behind Play button
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.2);
      traceRoundedRect(
        ctx,
        this.playButton.x - 6 - pulse * 3,
        this.playButton.y - 6 - pulse * 2,
        this.playButton.width + 12 + pulse * 6,
        this.playButton.height + 12 + pulse * 4,
        24
      );
      ctx.strokeStyle = `rgba(217, 184, 114, ${0.22 + pulse * 0.28})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Keyboard prompt below buttons
      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `600 12.5px ${FONTS.mono}`;
      ctx.fillText('ENTER / SPACE: PLAY   •   H: HOW TO PLAY', cx, cardY + 468);

      ctx.restore();
    }
  }

  Horology.MenuState = MenuState;
})(window);
