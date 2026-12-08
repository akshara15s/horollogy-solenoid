/**
 * @fileoverview Initial Menu state foundation (expanded into the full animated
 * pocketwatch title screen in Task 2).
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Foundation menu state welcoming the player and launching gameplay.
   */
  class MenuState {
    constructor() {
      this.gears = [];
      this.playButton = null;
      this.time = 0;
    }

    /**
     * Initializes menu objects upon entering the state.
     * @param {Object} context
     */
    enter(context) {
      const P = Horology.PALETTE;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;

      this.time = 0;
      this.gears = [
        new Horology.Gear({
          x: cx - 220,
          y: cy - 30,
          radius: 78,
          teeth: 16,
          speed: 0.35,
          fillColor: P.blushPink,
          jewelColor: P.mintDeep,
        }),
        new Horology.Gear({
          x: cx + 220,
          y: cy - 30,
          radius: 78,
          teeth: 16,
          speed: -0.35,
          fillColor: P.skyBlue,
          jewelColor: P.blushDeep,
        }),
      ];

      this.playButton = new Horology.UIButton({
        x: cx - 120,
        y: cy + 90,
        width: 240,
        height: 62,
        label: 'Play',
        variant: 'primary',
        fontSize: 24,
        onClick: () => {
          context.stateManager.transitionTo('playing', { level: 1 });
        },
      });
    }

    /**
     * Updates menu animations and handles keyboard/pointer shortcuts.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      this.time += dt;
      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].update(dt, context);
      }

      this.playButton.update(dt, context);

      if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
        context.stateManager.transitionTo('playing', { level: 1 });
      }
    }

    /**
     * Renders the foundation menu state.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { drawPastelBackdrop, traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;

      drawPastelBackdrop(ctx, context.width, context.height);

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].render(ctx);
      }

      traceRoundedRect(ctx, cx - 280, cy - 170, 560, 210, 28);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 14px ${FONTS.mono}`;
      ctx.fillText('CALIBER G1458 • FOUNDATION', cx, cy - 126);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 44px ${FONTS.display}`;
      ctx.fillText('HOROLOGY SOLENOID', cx, cy - 72);

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `500 17px ${FONTS.ui}`;
      ctx.fillText('Press Play or Enter to test the pocketwatch chamber', cx, cy - 16);

      this.playButton.render(ctx);
    }
  }

  Horology.MenuState = MenuState;
})(window);
