/**
 * @fileoverview Level selection screen with three illustrated caliber cards,
 * difficulty indicators, lock/unlock progression, and localStorage status.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Draws three pastel cards representing the three pocketwatch calibers.
   */
  class LevelSelectState {
    constructor() {
      this.time = 0;
      this.selectedIndex = 0;
      this.cornerGears = [];
      this.particles = null;
      this.cardRects = [];
      this.cardButtons = [];
      this.backButton = null;
      this.guideButton = null;
      this.victoryButton = null;
      this.resetButton = null;
      this.confirmResetBtn = null;
      this.cancelResetBtn = null;
      this.confirmingReset = false;
      this.hoveredCardIndex = -1;
    }

    /**
     * Initializes cards, buttons, and default selection on entry.
     * @param {Object} context
     */
    enter(context) {
      const P = Horology.PALETTE;
      const levels = Horology.LEVELS;
      const progression = Horology.Progression;
      this.time = 0;
      this.hoveredCardIndex = -1;
      this.confirmingReset = false;
      this.particles = new Horology.AmbientParticles({
        width: context.width,
        height: context.height,
        count: 18,
      });

      // Focus highest unlocked uncompleted level by default
      this.selectedIndex = 0;
      for (let i = 0; i < levels.length; i += 1) {
        if (progression.isUnlocked(levels[i].id) && !progression.isCompleted(levels[i].id)) {
          this.selectedIndex = i;
          break;
        }
      }

      this.cornerGears = [
        new Horology.Gear({
          x: 90,
          y: 92,
          radius: 58,
          teeth: 14,
          speed: 0.28,
          fillColor: P.mintGreen,
          rimColor: P.mintDeep,
          jewelColor: P.blushDeep,
          alpha: 0.44,
        }),
        new Horology.Gear({
          x: context.width - 90,
          y: 92,
          radius: 58,
          teeth: 14,
          speed: -0.28,
          fillColor: P.lavender,
          rimColor: P.lavenderDeep,
          jewelColor: P.butterDeep,
          alpha: 0.44,
        }),
      ];

      this.backButton = new Horology.UIButton({
        x: 68,
        y: 34,
        width: 142,
        height: 48,
        label: '← Back',
        variant: 'cream',
        fontSize: 17,
        radius: 16,
        onClick: () => {
          context.stateManager.transitionTo('menu');
        },
      });

      this.guideButton = new Horology.UIButton({
        x: context.width - 230,
        y: 34,
        width: 162,
        height: 48,
        label: 'How to Play',
        variant: 'lavender',
        fontSize: 16,
        radius: 16,
        onClick: () => {
          context.stateManager.transitionTo('instructions', { returnTo: 'level-select' });
        },
      });

      this.victoryButton =
        progression.isVictoryUnlocked && progression.isVictoryUnlocked()
          ? new Horology.UIButton({
              x: 226,
              y: 34,
              width: 176,
              height: 48,
              label: 'Final Victory ★',
              variant: 'primary',
              fontSize: 15.5,
              radius: 16,
              onClick: () => {
                context.stateManager.transitionTo('victory');
              },
            })
          : null;

      this.resetButton = new Horology.UIButton({
        x: context.width - 216,
        y: 656,
        width: 148,
        height: 40,
        label: 'Reset Progress',
        variant: 'blush',
        fontSize: 13.5,
        radius: 13,
        onClick: () => {
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          this.confirmingReset = true;
        },
      });

      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      this.confirmResetBtn = new Horology.UIButton({
        x: cx - 164,
        y: cy + 44,
        width: 152,
        height: 46,
        label: 'Confirm Reset',
        variant: 'blush',
        fontSize: 15,
        radius: 14,
        onClick: () => {
          Horology.Progression.resetProgress();
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          this.confirmingReset = false;
          this.enter(context);
        },
      });

      this.cancelResetBtn = new Horology.UIButton({
        x: cx + 12,
        y: cy + 44,
        width: 152,
        height: 46,
        label: 'Cancel',
        variant: 'cream',
        fontSize: 15,
        radius: 14,
        onClick: () => {
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          this.confirmingReset = false;
        },
      });

      this.cardRects = [];
      this.cardButtons = [];

      const cardW = 360;
      const cardH = 486;
      const gap = 32;
      const startX = (context.width - (cardW * 3 + gap * 2)) * 0.5;
      const cardY = 148;

      for (let i = 0; i < levels.length; i += 1) {
        const level = levels[i];
        const x = startX + i * (cardW + gap);
        const unlocked = progression.isUnlocked(level.id);
        const completed = progression.isCompleted(level.id);

        this.cardRects.push({ x, y: cardY, w: cardW, h: cardH, level, index: i });

        const btnVariant = !unlocked ? 'cream' : completed ? 'mint' : 'primary';
        const btnLabel = !unlocked
          ? 'Locked'
          : completed
            ? 'Replay Caliber'
            : 'Play Caliber';

        this.cardButtons.push(
          new Horology.UIButton({
            x: x + 36,
            y: cardY + cardH - 72,
            width: cardW - 72,
            height: 50,
            label: btnLabel,
            variant: btnVariant,
            fontSize: 17,
            radius: 16,
            enabled: unlocked,
            onClick: () => {
              if (progression.isUnlocked(level.id)) {
                context.stateManager.transitionTo('playing', { level: level.id });
              }
            },
          })
        );
      }
    }

    /**
     * Updates gears, buttons, card hover, and keyboard navigation.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      const input = context.input;
      const levels = Horology.LEVELS;
      const progression = Horology.Progression;
      this.time += dt;

      for (let i = 0; i < this.cornerGears.length; i += 1) {
        this.cornerGears[i].update(dt, context);
      }
      if (this.particles) {
        this.particles.update(dt);
      }

      if (this.confirmingReset) {
        this.confirmResetBtn.update(dt, context);
        this.cancelResetBtn.update(dt, context);
        if (input.wasAnyKeyPressed(['Escape', 'Backspace'])) {
          this.confirmingReset = false;
        }
        return;
      }

      this.backButton.update(dt, context);
      this.guideButton.update(dt, context);
      if (this.victoryButton) {
        this.victoryButton.update(dt, context);
      }
      if (this.resetButton) {
        this.resetButton.update(dt, context);
      }

      this.hoveredCardIndex = -1;
      for (let i = 0; i < this.cardRects.length; i += 1) {
        const rect = this.cardRects[i];
        const overCard =
          input.pointer.x >= rect.x &&
          input.pointer.x <= rect.x + rect.w &&
          input.pointer.y >= rect.y &&
          input.pointer.y <= rect.y + rect.h;

        if (overCard) {
          this.hoveredCardIndex = i;
          if (progression.isUnlocked(rect.level.id)) {
            this.selectedIndex = i;
          }
        }
        this.cardButtons[i].update(dt, context);
      }

      if (input.wasAnyKeyPressed(['Escape', 'Backspace'])) {
        context.stateManager.transitionTo('menu');
        return;
      }

      if (input.wasAnyKeyPressed(['ArrowLeft', 'KeyA'])) {
        this.selectedIndex = (this.selectedIndex + levels.length - 1) % levels.length;
      } else if (input.wasAnyKeyPressed(['ArrowRight', 'KeyD'])) {
        this.selectedIndex = (this.selectedIndex + 1) % levels.length;
      } else if (input.wasAnyKeyPressed(['Enter', 'Space'])) {
        const chosen = levels[this.selectedIndex];
        if (chosen && progression.isUnlocked(chosen.id)) {
          context.stateManager.transitionTo('playing', { level: chosen.id });
        }
      }
    }

    /**
     * Renders the level select header, three level cards, and progress tracker.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { drawPastelBackdrop, traceRoundedRect } = Horology.Draw;
      const progression = Horology.Progression;
      const cx = context.width * 0.5;

      drawPastelBackdrop(ctx, context.width, context.height, this.time);

      for (let i = 0; i < this.cornerGears.length; i += 1) {
        this.cornerGears[i].render(ctx);
      }
      if (this.particles) {
        this.particles.render(ctx);
      }

      // Header & overall progress badge
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      traceRoundedRect(ctx, cx - 165, 22, 330, 28, 14);
      ctx.fillStyle = P.butterYellow;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.butterDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 12px ${FONTS.mono}`;
      ctx.fillText(
        `PROGRESS: ${progression.getCompletedCount()} / ${Horology.LEVELS.length} CALIBERS ATTUNED`,
        cx,
        36
      );

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 38px ${FONTS.display}`;
      ctx.fillText('Select Caliber', cx, 86);

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 15px ${FONTS.ui}`;
      ctx.fillText(
        'Complete each pocketwatch chapter to unlock the next mechanism.',
        cx,
        122
      );
      ctx.restore();

      // Render cards
      for (let i = 0; i < this.cardRects.length; i += 1) {
        this._renderLevelCard(ctx, this.cardRects[i], this.cardButtons[i], i);
      }

      this.backButton.render(ctx);
      this.guideButton.render(ctx);
      if (this.victoryButton) {
        this.victoryButton.render(ctx);
      }
      if (this.resetButton) {
        this.resetButton.render(ctx);
      }

      // Footer hint shifted slightly left so Reset Progress has clean breathing room
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `600 12px ${FONTS.mono}`;
      ctx.fillText(
        'CLICK A CALIBER OR USE ← / → + ENTER   •   ESC: BACK TO TITLE',
        cx - 60,
        676
      );
      ctx.restore();

      if (this.confirmingReset) {
        this._renderResetConfirmation(ctx, context);
      }
    }

    /**
     * Renders the in-canvas confirmation modal for resetting saved progression.
     * @private
     */
    _renderResetConfirmation(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;

      ctx.save();
      ctx.fillStyle = 'rgba(252, 247, 238, 0.78)';
      ctx.fillRect(0, 0, context.width, context.height);

      const w = 430;
      const h = 230;
      const x = cx - w * 0.5;
      const y = cy - h * 0.5;

      traceRoundedRect(ctx, x + 3, y + 7, w, h, 24);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      traceRoundedRect(ctx, x, y, w, h, 24);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      traceRoundedRect(ctx, x + 16, y + 16, w - 32, 10, 5);
      ctx.fillStyle = P.blushPink;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 24px ${FONTS.display}`;
      ctx.fillText('Reset Saved Progress?', cx, y + 60);

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 14px ${FONTS.ui}`;
      ctx.fillText('This clears unlocked calibers, stars, and best scores.', cx, y + 98);
      ctx.fillText('Your audio settings will be preserved.', cx, y + 120);

      ctx.restore();

      this.confirmResetBtn.render(ctx);
      this.cancelResetBtn.render(ctx);
    }

    /**
     * Renders an individual level card with illustration, difficulty pips, and status.
     * @private
     */
    _renderLevelCard(ctx, rect, button, index) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const progression = Horology.Progression;

      const level = rect.level;
      const unlocked = progression.isUnlocked(level.id);
      const completed = progression.isCompleted(level.id);
      const bestScore = progression.getBestScore(level.id);
      const isSelected = this.selectedIndex === index && unlocked;
      const isHovered = this.hoveredCardIndex === index && unlocked;

      const lift = isHovered ? -4 : isSelected ? -2 : 0;
      const x = rect.x;
      const y = rect.y + lift;
      const w = rect.w;
      const h = rect.h;
      const cx = x + w * 0.5;

      ctx.save();
      if (!unlocked) {
        ctx.globalAlpha = 0.78;
      }

      // Shadow
      traceRoundedRect(ctx, x + 4, rect.y + 9, w, h, 26);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      // Card base
      traceRoundedRect(ctx, x, y, w, h, 26);
      ctx.fillStyle = unlocked ? P.whiteGlass : P.creamWarm;
      ctx.fill();
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.strokeStyle = isSelected ? P.goldDark : P.softGold;
      ctx.stroke();

      // Header band
      traceRoundedRect(ctx, x + 16, y + 16, w - 32, 42, 14);
      ctx.fillStyle = unlocked ? level.accent : P.creamDeep;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = unlocked ? level.accentBorder : P.softGold;
      ctx.stroke();

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 13px ${FONTS.mono}`;
      ctx.fillText(`LEVEL 0${level.id}`, x + 30, y + 37);

      // Difficulty pill & pips on right of header
      this._renderDifficultyIndicator(ctx, x + w - 30, y + 37, level);

      // Arched illustration frame
      const artX = x + 24;
      const artY = y + 72;
      const artW = w - 48;
      const artH = 148;

      traceRoundedRect(ctx, artX, artY, artW, artH, 18);
      ctx.fillStyle = P.cream;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(217, 184, 114, 0.55)';
      ctx.stroke();

      this._renderIllustration(ctx, level, artX + artW * 0.5, artY + artH * 0.5, unlocked);

      if (!unlocked) {
        this._renderLockBadge(ctx, artX + artW * 0.5, artY + artH * 0.5);
      }

      // Level Name
      ctx.textAlign = 'center';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 23px ${FONTS.display}`;
      ctx.fillText(level.name, cx, y + 248);

      // Wrapped description
      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 13.5px ${FONTS.ui}`;
      this._drawWrappedText(ctx, level.description, cx, y + 278, w - 56, 19);

      // Progress status & metadata pill
      const statusY = y + 348;
      traceRoundedRect(ctx, x + 32, statusY, w - 64, 48, 14);
      ctx.fillStyle = completed
        ? 'rgba(191, 232, 213, 0.45)'
        : unlocked
          ? 'rgba(250, 234, 171, 0.4)'
          : 'rgba(234, 219, 195, 0.65)';
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = completed ? P.mintDeep : P.softGold;
      ctx.stroke();

      ctx.font = `700 13px ${FONTS.ui}`;
      ctx.fillStyle = P.warmInk;
      if (completed) {
        const stars = progression.getBestStars ? progression.getBestStars(level.id) : 3;
        const starGlyphs = '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
        ctx.fillText(`${starGlyphs}   •   Best Score: ${bestScore}`, cx, statusY + 17);
        ctx.font = `600 11.5px ${FONTS.mono}`;
        ctx.fillStyle = P.warmInkSoft;
        ctx.fillText(`${level.pinLockGoal} PIN-LOCKS  •  ${level.pulseCountdown.toFixed(1)}S WINDOW`, cx, statusY + 35);
      } else if (unlocked) {
        ctx.fillText('Unlocked — Ready to Attune', cx, statusY + 17);
        ctx.font = `600 11.5px ${FONTS.mono}`;
        ctx.fillStyle = P.warmInkSoft;
        ctx.fillText(`${level.pinLockGoal} PIN-LOCKS  •  ${level.pulseCountdown.toFixed(1)}S WINDOW`, cx, statusY + 35);
      } else {
        ctx.fillText(`Locked — Complete Level ${level.id - 1}`, cx, statusY + 17);
        ctx.font = `600 11.5px ${FONTS.mono}`;
        ctx.fillStyle = P.warmInkMuted;
        ctx.fillText('AWAITING PRIOR CALIBRATION', cx, statusY + 35);
      }

      ctx.restore();

      // Render Play / Replay / Locked button (with card hover lift mirrored)
      const origY = button.y;
      button.y = origY + lift;
      button.render(ctx);
      button.y = origY;
    }

    /**
     * Draws difficulty text and 3 pastel difficulty pips.
     * @private
     */
    _renderDifficultyIndicator(ctx, rightX, centerY, level) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;

      ctx.save();
      for (let i = 0; i < 3; i += 1) {
        const px = rightX - (2 - i) * 14;
        const filled = i < level.difficultyRank;
        ctx.beginPath();
        ctx.arc(px, centerY, 5, 0, Math.PI * 2);
        ctx.fillStyle = filled ? level.accentBorder : P.ivory;
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = level.accentBorder;
        ctx.stroke();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 12px ${FONTS.ui}`;
      ctx.fillText(level.difficulty, rightX - 42, centerY);
      ctx.restore();
    }

    /**
     * Draws custom procedural horology artwork inside each card's preview window.
     * @private
     */
    _renderIllustration(ctx, level, cx, cy, unlocked) {
      const P = Horology.PALETTE;
      const speedMul = unlocked ? 1 : 0.15;
      const t = this.time * speedMul;

      ctx.save();

      if (level.illustration === 'first-tick') {
        // Gentle meshing mint & butter gears with ticking hand
        const g1 = new Horology.Gear({
          x: cx - 34,
          y: cy + 6,
          radius: 40,
          teeth: 12,
          speed: 0,
          angle: t * 0.55,
          spokes: 4,
          fillColor: P.mintGreen,
          rimColor: P.mintDeep,
          jewelColor: P.blushDeep,
        });
        const g2 = new Horology.Gear({
          x: cx + 38,
          y: cy - 10,
          radius: 28,
          teeth: 10,
          speed: 0,
          angle: -t * 0.66,
          spokes: 4,
          fillColor: P.butterYellow,
          rimColor: P.softGold,
          jewelColor: P.mintDeep,
        });
        g1.render(ctx);
        g2.render(ctx);

        // Delicate second-tick arc
        ctx.beginPath();
        ctx.arc(cx - 34, cy + 6, 52, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.strokeStyle = P.mintDeep;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (level.illustration === 'gravity-motion') {
        // Tilting compass dial + swinging pendulum needle
        const tilt = Math.sin(t * 1.8) * 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, 48, 0, Math.PI * 2);
        ctx.fillStyle = P.ivory;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = P.butterDeep;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(214, 204, 242, 0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();

        const angle = Math.PI * 0.5 + tilt;
        const gx = Math.cos(angle);
        const gy = Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(cx - gx * 14, cy - gy * 14);
        ctx.lineTo(cx + gx * 36, cy + gy * 36);
        ctx.strokeStyle = P.lavenderDeep;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx + gx * 36, cy + gy * 36, 7, 0, Math.PI * 2);
        ctx.fillStyle = P.butterDeep;
        ctx.fill();
      } else {
        // Grand Escapement: concentric ring, dual gears & undulating mainspring arc
        const gLeft = new Horology.Gear({
          x: cx - 38,
          y: cy,
          radius: 34,
          teeth: 12,
          speed: 0,
          angle: t * 0.9,
          spokes: 5,
          fillColor: P.blushPink,
          rimColor: P.blushDeep,
          jewelColor: P.goldDark,
        });
        const gRight = new Horology.Gear({
          x: cx + 38,
          y: cy,
          radius: 34,
          teeth: 12,
          speed: 0,
          angle: -t * 0.9,
          spokes: 5,
          fillColor: P.skyBlue,
          rimColor: P.skyDeep,
          jewelColor: P.blushDeep,
        });
        gLeft.render(ctx);
        gRight.render(ctx);

        // Sweeping mainspring coil arc
        const baseA = (t * 1.4) % (Math.PI * 2);
        ctx.beginPath();
        for (let i = 0; i <= 20; i += 1) {
          const frac = i / 20;
          const a = baseA - 0.7 + frac * 1.4;
          const r = 56 + Math.sin(frac * Math.PI * 6 + t * 6) * 4;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.strokeStyle = P.blushDeep;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      ctx.restore();
    }

    /**
     * Draws a soft brass lock emblem over locked level previews.
     * @private
     */
    _renderLockBadge(ctx, cx, cy) {
      const P = Horology.PALETTE;
      const { traceRoundedRect } = Horology.Draw;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(252, 247, 238, 0.92)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Shackle
      ctx.beginPath();
      ctx.arc(cx, cy - 5, 9, Math.PI, 0);
      ctx.strokeStyle = P.goldDark;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Lock body
      traceRoundedRect(ctx, cx - 12, cy - 5, 24, 18, 5);
      ctx.fillStyle = P.goldLight;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();
      ctx.restore();
    }

    /**
     * Wraps text cleanly across two or more centered lines.
     * @private
     */
    _drawWrappedText(ctx, text, cx, startY, maxWidth, lineHeight) {
      const words = text.split(' ');
      let line = '';
      let y = startY;
      for (let i = 0; i < words.length; i += 1) {
        const testLine = line ? `${line} ${words[i]}` : words[i];
        if (ctx.measureText(testLine).width > maxWidth && line) {
          ctx.fillText(line, cx, y);
          line = words[i];
          y += lineHeight;
        } else {
          line = testLine;
        }
      }
      if (line) {
        ctx.fillText(line, cx, y);
      }
    }
  }

  Horology.LevelSelectState = LevelSelectState;
})(window);
