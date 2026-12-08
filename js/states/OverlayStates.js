/**
 * @fileoverview Overlay game states rendered above the frozen chamber:
 * paused, game-over, and level-complete.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Shared pastel modal card renderer for overlay states.
   */
  class BaseOverlayState {
    /**
     * @param {Object} config
     * @param {string} config.eyebrow
     * @param {string} config.title
     * @param {string} config.accentColor
     */
    constructor(config) {
      this.backdropStateName = 'playing';
      this.eyebrow = config.eyebrow;
      this.title = config.title;
      this.accentColor = config.accentColor;
      this.subtitle = '';
      this.buttons = [];
      this.payload = {};
    }

    /**
     * Updates overlay buttons.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].update(dt, context);
      }
    }

    /**
     * Renders translucent cream scrim, centered watchmaker card, and action buttons.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;

      ctx.save();
      ctx.fillStyle = 'rgba(252, 247, 238, 0.72)';
      ctx.fillRect(0, 0, context.width, context.height);

      const cardW = 480;
      const cardH = 310;
      const cardX = cx - cardW * 0.5;
      const cardY = cy - cardH * 0.5;

      traceRoundedRect(ctx, cardX, cardY + 6, cardW, cardH, 28);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Accent header band
      traceRoundedRect(ctx, cardX + 18, cardY + 18, cardW - 36, 12, 6);
      ctx.fillStyle = this.accentColor;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 13px ${FONTS.mono}`;
      ctx.fillText(this.eyebrow, cx, cardY + 58);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 34px ${FONTS.display}`;
      ctx.fillText(this.title, cx, cardY + 102);

      if (this.subtitle) {
        ctx.fillStyle = P.warmInkSoft;
        ctx.font = `600 16px ${FONTS.ui}`;
        ctx.fillText(this.subtitle, cx, cardY + 148);
      }

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].render(ctx);
      }

      ctx.restore();
    }
  }

  /**
   * Paused state overlay.
   */
  class PausedState extends BaseOverlayState {
    constructor() {
      super({
        eyebrow: 'ESCAPEMENT HALTED',
        title: 'Game Paused',
        accentColor: Horology.PALETTE.lavender,
      });
    }

    /**
     * @param {Object} context
     */
    enter(context) {
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      this.subtitle = 'Press P, Esc, or Resume to wind the caliber back up.';
      this.buttons = [
        new Horology.UIButton({
          x: cx - 185,
          y: cy + 34,
          width: 175,
          height: 50,
          label: 'Resume',
          variant: 'primary',
          fontSize: 18,
          onClick: () => context.stateManager.change('playing', { resume: true }),
        }),
        new Horology.UIButton({
          x: cx + 10,
          y: cy + 34,
          width: 175,
          height: 50,
          label: 'How to Play',
          variant: 'lavender',
          fontSize: 18,
          onClick: () =>
            context.stateManager.transitionTo('instructions', {
              returnTo: 'paused',
              returnPayload: {},
            }),
        }),
        new Horology.UIButton({
          x: cx - 110,
          y: cy + 96,
          width: 220,
          height: 44,
          label: '← Back to Title',
          variant: 'cream',
          fontSize: 16,
          radius: 14,
          onClick: () => context.stateManager.transitionTo('menu'),
        }),
      ];
    }

    /**
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      super.update(dt, context);
      if (context.input.wasAnyKeyPressed(['Escape', 'KeyP'])) {
        context.stateManager.change('playing', { resume: true });
      }
    }
  }

  /**
   * Game-over state overlay.
   */
  class GameOverState extends BaseOverlayState {
    constructor() {
      super({
        eyebrow: 'MAINSPRING UNWOUND',
        title: 'Caliber Jammed',
        accentColor: Horology.PALETTE.blushPink,
      });
    }

    /**
     * @param {Object} context
     * @param {Object} payload
     */
    enter(context, payload = {}) {
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      const level = payload.level || 1;
      const score = payload.score || 0;
      this.subtitle = `Reached Caliber ${level}  •  Score ${score}`;
      this.buttons = [
        new Horology.UIButton({
          x: cx - 175,
          y: cy + 52,
          width: 165,
          height: 52,
          label: 'Retry',
          variant: 'blush',
          fontSize: 18,
          onClick: () => context.stateManager.transitionTo('playing', { level: 1 }),
        }),
        new Horology.UIButton({
          x: cx + 10,
          y: cy + 52,
          width: 165,
          height: 52,
          label: 'Title Menu',
          variant: 'cream',
          fontSize: 18,
          onClick: () => context.stateManager.transitionTo('menu'),
        }),
      ];
    }

    /**
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      super.update(dt, context);
      if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
        context.stateManager.transitionTo('playing', { level: 1 });
      }
    }
  }

  /**
   * Level-complete state overlay.
   */
  class LevelCompleteState extends BaseOverlayState {
    constructor() {
      super({
        eyebrow: 'PIN-LOCKS SYNCHRONIZED',
        title: 'Caliber Complete!',
        accentColor: Horology.PALETTE.mintGreen,
      });
    }

    /**
     * @param {Object} context
     * @param {Object} payload
     */
    enter(context, payload = {}) {
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      const level = payload.level || 1;
      const score = payload.score || 0;
      this.payload = { level, score };
      this.subtitle = `Caliber ${level} attuned  •  Total Score ${score}`;
      this.buttons = [
        new Horology.UIButton({
          x: cx - 175,
          y: cy + 52,
          width: 165,
          height: 52,
          label: 'Next Caliber',
          variant: 'mint',
          fontSize: 18,
          onClick: () =>
            context.stateManager.transitionTo('playing', {
              level: level + 1,
              score,
            }),
        }),
        new Horology.UIButton({
          x: cx + 10,
          y: cy + 52,
          width: 165,
          height: 52,
          label: 'Title Menu',
          variant: 'cream',
          fontSize: 18,
          onClick: () => context.stateManager.transitionTo('menu'),
        }),
      ];
    }

    /**
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      super.update(dt, context);
      if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
        context.stateManager.transitionTo('playing', {
          level: (this.payload.level || 1) + 1,
          score: this.payload.score || 0,
        });
      }
    }
  }

  Horology.PausedState = PausedState;
  Horology.GameOverState = GameOverState;
  Horology.LevelCompleteState = LevelCompleteState;
})(window);
