/**
 * @fileoverview Final Victory celebration screen unlocked upon completing Level 3.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Grand Victory celebration state displaying total score, earned stars across
   * all three calibers, and Replay / Level Select / Title navigation.
   */
  class VictoryState {
    constructor() {
      this.time = 0;
      this.gears = [];
      this.particles = null;
      this.buttons = [];
      this.runStats = {};
    }

    /**
     * Initializes victory celebration elements and buttons.
     * @param {Object} context
     * @param {Object} [payload]
     */
    enter(context, payload = {}) {
      const P = Horology.PALETTE;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      this.time = 0;
      this.runStats = payload || {};

      this.gears = [
        new Horology.Gear({
          x: 130,
          y: 150,
          radius: 76,
          teeth: 16,
          speed: 0.32,
          fillColor: P.butterYellow,
          rimColor: P.softGold,
          jewelColor: P.blushDeep,
          alpha: 0.55,
        }),
        new Horology.Gear({
          x: context.width - 130,
          y: 150,
          radius: 76,
          teeth: 16,
          speed: -0.32,
          fillColor: P.mintGreen,
          rimColor: P.mintDeep,
          jewelColor: P.lavenderDeep,
          alpha: 0.55,
        }),
        new Horology.Gear({
          x: 150,
          y: context.height - 130,
          radius: 62,
          teeth: 14,
          speed: -0.45,
          fillColor: P.blushPink,
          rimColor: P.blushDeep,
          jewelColor: P.goldDark,
          alpha: 0.5,
        }),
        new Horology.Gear({
          x: context.width - 150,
          y: context.height - 130,
          radius: 62,
          teeth: 14,
          speed: 0.45,
          fillColor: P.skyBlue,
          rimColor: P.skyDeep,
          jewelColor: P.mintDeep,
          alpha: 0.5,
        }),
      ];

      this.particles = new Horology.AmbientParticles({
        width: context.width,
        height: context.height,
        count: 32,
      });
      this.particles.emitBurst(cx - 180, cy - 110, P.butterYellow, 16);
      this.particles.emitBurst(cx + 180, cy - 110, P.mintGreen, 16);
      this.particles.emitBurst(cx, cy - 150, P.blushPink, 18);

      const btnY = 562;
      this.buttons = [
        new Horology.UIButton({
          x: cx - 252,
          y: btnY,
          width: 160,
          height: 52,
          label: 'Level Select',
          variant: 'primary',
          fontSize: 17,
          radius: 16,
          onClick: () => context.stateManager.transitionTo('level-select'),
        }),
        new Horology.UIButton({
          x: cx - 80,
          y: btnY,
          width: 160,
          height: 52,
          label: 'Replay Lv 3',
          variant: 'mint',
          fontSize: 17,
          radius: 16,
          onClick: () => context.stateManager.transitionTo('playing', { level: 3 }),
        }),
        new Horology.UIButton({
          x: cx + 92,
          y: btnY,
          width: 160,
          height: 52,
          label: 'Title Menu',
          variant: 'cream',
          fontSize: 17,
          radius: 16,
          onClick: () => context.stateManager.transitionTo('menu'),
        }),
      ];
    }

    /**
     * Updates gears, particles, buttons, and keyboard shortcuts.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      this.time += dt;
      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].update(dt, context);
      }
      if (this.particles) {
        this.particles.update(dt);
      }
      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].update(dt, context);
      }
      if (context.input.wasAnyKeyPressed(['Escape', 'Backspace'])) {
        context.stateManager.transitionTo('level-select');
      } else if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
        context.stateManager.transitionTo('level-select');
      }
    }

    /**
     * Renders the Final Victory card with all three calibers' stars and best scores.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { drawPastelBackdrop, traceRoundedRect, drawSoftGlow } = Horology.Draw;
      const prog = Horology.Progression;
      const cx = context.width * 0.5;

      drawPastelBackdrop(ctx, context.width, context.height, this.time);

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].render(ctx);
      }
      if (this.particles) {
        this.particles.render(ctx);
      }

      const cardW = 740;
      const cardH = 516;
      const cardX = cx - cardW * 0.5;
      const cardY = 104;

      ctx.save();
      drawSoftGlow(ctx, cx, 260, 260, 'rgba(250, 234, 171, 0.35)');

      traceRoundedRect(ctx, cardX + 4, cardY + 9, cardW, cardH, 30);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 30);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Grand Caliber Badge
      traceRoundedRect(ctx, cx - 155, cardY + 28, 310, 30, 15);
      ctx.fillStyle = P.butterYellow;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = P.butterDeep;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 12px ${FONTS.mono}`;
      ctx.fillText('ALL THREE CALIBERS SYNCHRONIZED', cx, cardY + 43);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 42px ${FONTS.display}`;
      ctx.fillText('Grand Horology Victory!', cx, cardY + 98);

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 16px ${FONTS.ui}`;
      ctx.fillText(
        'You mastered the magnetic plungers, shifting gravity, and slipping mainsprings.',
        cx,
        cardY + 138
      );

      // Total Score & Stars Summary
      const totalScore = prog.getTotalScore ? prog.getTotalScore() : 0;
      const totalStars = prog.getTotalStars ? prog.getTotalStars() : 0;

      traceRoundedRect(ctx, cx - 230, cardY + 168, 460, 56, 16);
      ctx.fillStyle = 'rgba(191, 232, 213, 0.38)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = P.mintDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 19px ${FONTS.mono}`;
      ctx.fillText(`TOTAL BEST SCORE: ${totalScore}   •   STARS: ${totalStars} / 9 ★`, cx, cardY + 196);

      // Per-level summary cards
      const levels = Horology.LEVELS;
      const boxW = 204;
      const boxH = 148;
      const gap = 22;
      const rowStartX = cx - (boxW * 3 + gap * 2) * 0.5;
      const rowY = cardY + 246;

      for (let i = 0; i < levels.length; i += 1) {
        const lvl = levels[i];
        const bx = rowStartX + i * (boxW + gap);
        const stars = prog.getBestStars ? prog.getBestStars(lvl.id) : 0;
        const best = prog.getBestScore ? prog.getBestScore(lvl.id) : 0;
        const completed = prog.isCompleted(lvl.id);

        traceRoundedRect(ctx, bx, rowY, boxW, boxH, 18);
        ctx.fillStyle = P.ivory;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = lvl.accentBorder;
        ctx.stroke();

        traceRoundedRect(ctx, bx + 10, rowY + 10, boxW - 20, 28, 10);
        ctx.fillStyle = lvl.accent;
        ctx.fill();

        ctx.fillStyle = P.warmInk;
        ctx.font = `700 11.5px ${FONTS.mono}`;
        ctx.fillText(`LEVEL 0${lvl.id}`, bx + boxW * 0.5, rowY + 24);

        ctx.font = `700 14.5px ${FONTS.display}`;
        ctx.fillText(lvl.name, bx + boxW * 0.5, rowY + 58);

        const starStr = '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
        ctx.fillStyle = '#c89b2b';
        ctx.font = `700 20px ${FONTS.ui}`;
        ctx.fillText(starStr, bx + boxW * 0.5, rowY + 90);

        ctx.fillStyle = P.warmInkSoft;
        ctx.font = `600 12.5px ${FONTS.mono}`;
        ctx.fillText(completed ? `BEST: ${best}` : 'UNPLAYED', bx + boxW * 0.5, rowY + 122);
      }

      ctx.restore();

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].render(ctx);
      }
    }
  }

  Horology.VictoryState = VictoryState;
})(window);
