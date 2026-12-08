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
      this.pocketwatch = null;
      this.particles = null;
      this.buttons = [];
      this.runStats = {};
      this._burstTimer = 0;
    }

    /**
     * Initializes restored pocketwatch celebration elements, saves final completion
     * status, and builds Play Again / Level Select / Main Menu actions.
     * @param {Object} context
     * @param {Object} [payload]
     */
    enter(context, payload = {}) {
      const P = Horology.PALETTE;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      this.time = 0;
      this._burstTimer = 0;
      this.runStats = payload || {};

      if (Horology.Progression && Horology.Progression.saveFinalCompletion) {
        Horology.Progression.saveFinalCompletion();
      }

      this.pocketwatch = new Horology.PocketwatchArtwork({
        x: 248,
        y: 378,
        radius: 148,
      });

      this.gears = [
        new Horology.Gear({
          x: 112,
          y: 138,
          radius: 72,
          teeth: 16,
          speed: 0.34,
          fillColor: P.butterYellow,
          rimColor: P.softGold,
          jewelColor: P.blushDeep,
          alpha: 0.52,
        }),
        new Horology.Gear({
          x: context.width - 110,
          y: 132,
          radius: 78,
          teeth: 16,
          speed: -0.32,
          fillColor: P.mintGreen,
          rimColor: P.mintDeep,
          jewelColor: P.lavenderDeep,
          alpha: 0.52,
        }),
        new Horology.Gear({
          x: 118,
          y: context.height - 118,
          radius: 58,
          teeth: 14,
          speed: -0.46,
          fillColor: P.blushPink,
          rimColor: P.blushDeep,
          jewelColor: P.goldDark,
          alpha: 0.48,
        }),
        new Horology.Gear({
          x: context.width - 118,
          y: context.height - 118,
          radius: 62,
          teeth: 14,
          speed: 0.44,
          fillColor: P.skyBlue,
          rimColor: P.skyDeep,
          jewelColor: P.mintDeep,
          alpha: 0.48,
        }),
      ];

      this.particles = new Horology.AmbientParticles({
        width: context.width,
        height: context.height,
        count: 36,
      });
      this.particles.emitBurst(248, 250, P.butterYellow, 18);
      this.particles.emitBurst(cx + 120, cy - 110, P.mintGreen, 16);
      this.particles.emitBurst(cx + 260, cy - 130, P.blushPink, 16);

      const panelCenterX = 835;
      const btnY = 554;
      this.buttons = [
        new Horology.UIButton({
          x: panelCenterX - 274,
          y: btnY,
          width: 172,
          height: 52,
          label: 'Play Again',
          variant: 'primary',
          fontSize: 17,
          radius: 16,
          onClick: () => context.stateManager.transitionTo('playing', { level: 1, score: 0 }),
        }),
        new Horology.UIButton({
          x: panelCenterX - 86,
          y: btnY,
          width: 172,
          height: 52,
          label: 'Level Select',
          variant: 'mint',
          fontSize: 17,
          radius: 16,
          onClick: () => context.stateManager.transitionTo('level-select'),
        }),
        new Horology.UIButton({
          x: panelCenterX + 102,
          y: btnY,
          width: 172,
          height: 52,
          label: 'Main Menu',
          variant: 'cream',
          fontSize: 17,
          radius: 16,
          onClick: () => context.stateManager.transitionTo('menu'),
        }),
      ];
    }

    /**
     * Updates restored pocketwatch movement, gears, celebratory sparkles, and buttons.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      const P = Horology.PALETTE;
      this.time += dt;
      this._burstTimer += dt;
      if (this._burstTimer >= 1.6) {
        this._burstTimer = 0;
        const burstX = 248 + Math.cos(this.time * 1.7) * 90;
        const burstY = 340 + Math.sin(this.time * 1.3) * 110;
        const palette = [P.butterYellow, P.mintGreen, P.blushPink, P.lavender];
        const color = palette[Math.floor(this.time) % palette.length];
        if (this.particles) {
          this.particles.emitBurst(burstX, burstY, color, 10);
        }
      }

      if (this.pocketwatch) {
        this.pocketwatch.update(dt, context);
      }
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
        context.stateManager.transitionTo('playing', { level: 1, score: 0 });
      }
    }

    /**
     * Renders the restored pocketwatch centerpiece, celebratory glow, total score,
     * completed levels, stars, and Play Again / Level Select / Main Menu actions.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { drawPastelBackdrop, traceRoundedRect, drawSoftGlow } = Horology.Draw;
      const prog = Horology.Progression;

      drawPastelBackdrop(ctx, context.width, context.height, this.time);

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].render(ctx);
      }

      // Celebratory golden halo & restored G1458 pocketwatch centerpiece
      ctx.save();
      drawSoftGlow(ctx, 248, 378, 235, P.butterYellow, 0.34 + 0.08 * Math.sin(this.time * 2.5));
      ctx.translate(248, 378);
      ctx.rotate(this.time * 0.16);
      for (let i = 0; i < 16; i += 1) {
        const ang = (i * Math.PI * 2) / 16;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 184, Math.sin(ang) * 184);
        ctx.lineTo(Math.cos(ang) * 212, Math.sin(ang) * 212);
        ctx.strokeStyle = i % 2 === 0 ? P.softGold : P.mintDeep;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.45;
        ctx.stroke();
      }
      ctx.restore();

      if (this.pocketwatch) {
        this.pocketwatch.render(ctx);
      }

      // Floating "RESTORED" watch ribbon pill below pocketwatch
      ctx.save();
      traceRoundedRect(ctx, 118, 578, 260, 36, 18);
      ctx.fillStyle = P.mintGreen;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.mintDeep;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 12.5px ${FONTS.mono}`;
      ctx.fillText('CALIBER G1458 RESTORED ✓', 248, 596);
      ctx.restore();

      if (this.particles) {
        this.particles.render(ctx);
      }

      // Right-hand Final Victory summary panel
      const panelCenterX = 835;
      const cardW = 736;
      const cardH = 528;
      const cardX = panelCenterX - cardW * 0.5;
      const cardY = 98;

      ctx.save();
      drawSoftGlow(ctx, panelCenterX, 260, 240, 'rgba(250, 234, 171, 0.32)');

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
      traceRoundedRect(ctx, panelCenterX - 165, cardY + 26, 330, 30, 15);
      ctx.fillStyle = P.butterYellow;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = P.butterDeep;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 12px ${FONTS.mono}`;
      ctx.fillText('ALL THREE CALIBERS RESTORED', panelCenterX, cardY + 41);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 40px ${FONTS.display}`;
      ctx.fillText('Grand Horology Victory!', panelCenterX, cardY + 94);

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 15.5px ${FONTS.ui}`;
      ctx.fillText(
        'The pocketwatch movement beats smoothly in golden pastel harmony once more.',
        panelCenterX,
        cardY + 132
      );

      // Total Score, Stars & Completed Levels Banner
      const totalScore = prog.getTotalScore ? prog.getTotalScore() : 0;
      const totalStars = prog.getTotalStars ? prog.getTotalStars() : 0;
      const completedCount = prog.getCompletedCount ? prog.getCompletedCount() : 0;

      traceRoundedRect(ctx, cardX + 44, cardY + 162, cardW - 88, 54, 16);
      ctx.fillStyle = 'rgba(191, 232, 213, 0.38)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = P.mintDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 16.5px ${FONTS.mono}`;
      ctx.fillText(
        `TOTAL SCORE: ${totalScore}   •   COMPLETED: ${completedCount}/3   •   STARS: ${totalStars}/9 ★`,
        panelCenterX,
        cardY + 189
      );

      // Per-level completion cards
      const levels = Horology.LEVELS;
      const boxW = 204;
      const boxH = 156;
      const gap = 22;
      const rowStartX = panelCenterX - (boxW * 3 + gap * 2) * 0.5;
      const rowY = cardY + 236;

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
        ctx.fillText(`LEVEL 0${lvl.id}${completed ? ' ✓' : ''}`, bx + boxW * 0.5, rowY + 24);

        ctx.font = `700 14.5px ${FONTS.display}`;
        ctx.fillText(lvl.name, bx + boxW * 0.5, rowY + 58);

        const starStr = '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
        ctx.fillStyle = '#c89b2b';
        ctx.font = `700 20px ${FONTS.ui}`;
        ctx.fillText(starStr, bx + boxW * 0.5, rowY + 90);

        ctx.fillStyle = completed ? '#467a63' : P.warmInkSoft;
        ctx.font = `700 12px ${FONTS.mono}`;
        ctx.fillText(completed ? `BEST: ${best}` : 'UNPLAYED', bx + boxW * 0.5, rowY + 124);
      }

      ctx.restore();

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].render(ctx);
      }
    }
  }

  Horology.VictoryState = VictoryState;
})(window);
