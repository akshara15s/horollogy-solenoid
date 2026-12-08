/**
 * @fileoverview Guided beginner tutorial overlay for Level 1 introducing one
 * mechanic at a time with pastel arrows, highlights, and a Skip Tutorial control.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const STEPS = [
    {
      id: 'identify',
      title: '1. Magnetic Plungers',
      message: 'Meet your 2 Magnetic Plungers—each has a glowing coil and brass pin.',
      needsAction: false,
      cta: 'Next →',
    },
    {
      id: 'select',
      title: '2. Move & Select Plunger',
      message: 'Move with A/D or ←/→, and hover mouse (or Q/E) to select a plunger.',
      needsAction: false,
      cta: 'Next →',
    },
    {
      id: 'activate',
      title: '3. Activate Plunger',
      message: 'Press Space or click the glowing [1] Blush plunger to fire a pulse!',
      needsAction: true,
      cta: '',
    },
    {
      id: 'sequence',
      title: '4. Follow the Sequence',
      message: 'Watch the top sequence pips and NEXT badge to see which node is next.',
      needsAction: false,
      cta: 'Next →',
    },
    {
      id: 'pinlocks',
      title: '5. Unlock Pin-Locks',
      message: 'Each matching pulse unlocks a central Pin-Lock. Unlock [2] Mint to finish!',
      needsAction: true,
      cta: '',
    },
  ];

  /**
   * Step-by-step interactive tutorial overlay rendered cleanly during Level 1.
   */
  class TutorialGuide {
    /**
     * @param {Object} options
     * @param {number} options.width
     * @param {number} options.height
     * @param {Function} [options.onSkip]
     */
    constructor(options = {}) {
      this.width = options.width || 1280;
      this.height = options.height || 720;
      this.onSkip = options.onSkip || null;

      this.active = true;
      this.skipped = false;
      this.stepIndex = 0;
      this.time = 0;
      this.hoverSelectTimer = 0;
      this.initialSelected = null;

      const cx = this.width * 0.5;
      const cardW = 580;
      const cardX = cx - cardW * 0.5;
      const cardY = this.height - 96;

      this.nextButton = new Horology.UIButton({
        x: cardX + cardW - 116,
        y: cardY + 28,
        width: 98,
        height: 38,
        label: 'Next →',
        variant: 'primary',
        fontSize: 14,
        radius: 12,
        onClick: () => {
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          this.advance();
        },
      });

      this.skipButton = new Horology.UIButton({
        x: cardX + cardW - 224,
        y: cardY + 28,
        width: 98,
        height: 38,
        label: 'Skip',
        variant: 'cream',
        fontSize: 13.5,
        radius: 12,
        onClick: () => {
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          this.skip();
        },
      });
    }

    /**
     * Returns the current tutorial step descriptor, or null when finished.
     * @returns {Object|null}
     */
    getCurrentStep() {
      if (!this.active || this.stepIndex >= STEPS.length) {
        return null;
      }
      return STEPS[this.stepIndex];
    }

    /**
     * Returns true when the current step pauses plunger firing so the player can read.
     * @returns {boolean}
     */
    isBlockingGameplayInput() {
      const step = this.getCurrentStep();
      return Boolean(step && (step.id === 'identify' || step.id === 'select'));
    }

    /**
     * Advances to the next tutorial step, or completes the tutorial after the last step.
     */
    advance() {
      if (!this.active) {
        return;
      }
      this.stepIndex += 1;
      this.hoverSelectTimer = 0;
      if (this.stepIndex >= STEPS.length) {
        this.active = false;
      }
    }

    /**
     * Dismisses the tutorial immediately.
     */
    skip() {
      this.active = false;
      this.skipped = true;
      if (typeof this.onSkip === 'function') {
        this.onSkip();
      }
    }

    /**
     * Notifies the tutorial that a plunger was successfully activated.
     */
    notifyPulseSuccess() {
      if (!this.active) {
        return;
      }
      const step = this.getCurrentStep();
      if (step && (step.id === 'activate' || step.id === 'sequence' || step.id === 'pinlocks')) {
        this.advance();
      }
    }

    /**
     * Updates tutorial timers, skip/next controls, and auto-advance selection checks.
     * @param {number} dt
     * @param {Object} context
     * @param {Object} gameInfo
     */
    update(dt, context, gameInfo) {
      if (!this.active) {
        return false;
      }
      this.time += dt;
      const step = this.getCurrentStep();
      if (!step) {
        this.active = false;
        return false;
      }

      if (this.initialSelected === null) {
        this.initialSelected = gameInfo.selectedPlungerIndex;
      }

      const cx = this.width * 0.5;
      const cardW = 580;
      const cardX = cx - cardW * 0.5;
      this.skipButton.x = step.needsAction ? cardX + cardW - 116 : cardX + cardW - 224;

      this.skipButton.update(dt, context);
      if (context.input.wasKeyPressed('KeyS')) {
        this.skip();
        return true;
      }
      if (!step.needsAction) {
        this.nextButton.label = step.cta || 'Next →';
        this.nextButton.update(dt, context);

        if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
          this.advance();
          return true;
        }
      }

      // Auto-advance Step 2 ('select') once player moves selection or hovers a plunger
      if (step.id === 'select') {
        if (
          gameInfo.selectedPlungerIndex !== this.initialSelected ||
          context.input.wasAnyKeyPressed(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'])
        ) {
          this.advance();
          return false;
        }
        const anyHovered = gameInfo.plungers.some((p) => p.hovered);
        if (anyHovered) {
          this.hoverSelectTimer += dt;
          if (this.hoverSelectTimer >= 0.45) {
            this.advance();
          }
        }
      }
      return false;
    }

    /**
     * Renders directional arrows, element highlights, and the tutorial message card.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} gameInfo
     */
    render(ctx, gameInfo) {
      if (!this.active) {
        return;
      }
      const step = this.getCurrentStep();
      if (!step) {
        return;
      }

      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;

      this._renderPointers(ctx, step, gameInfo);

      const cx = this.width * 0.5;
      const cardW = 580;
      const cardH = 82;
      const cardX = cx - cardW * 0.5;
      const cardY = this.height - 96;

      ctx.save();

      // Card soft shadow
      traceRoundedRect(ctx, cardX + 3, cardY + 6, cardW, cardH, 20);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      // Card cream body
      traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Step badge pill
      traceRoundedRect(ctx, cardX + 16, cardY + 12, 82, 22, 11);
      ctx.fillStyle = P.mintGreen;
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = P.mintDeep;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText(`STEP ${this.stepIndex + 1}/5`, cardX + 57, cardY + 23);

      // Step title
      ctx.textAlign = 'left';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 15px ${FONTS.display}`;
      ctx.fillText(step.title, cardX + 108, cardY + 23);

      // Simple beginner message
      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 13.5px ${FONTS.ui}`;
      const textMaxRight = step.needsAction ? cardW - 130 : cardW - 242;
      this._drawFittedText(ctx, step.message, cardX + 18, cardY + 54, textMaxRight);

      ctx.restore();

      // Position Skip neatly whether Next is shown or hidden
      this.skipButton.x = step.needsAction ? cardX + cardW - 116 : cardX + cardW - 224;
      this.skipButton.render(ctx);
      if (!step.needsAction) {
        this.nextButton.render(ctx);
      }
    }

    /**
     * Draws animated arrows & highlights pointing at the relevant UI/dial elements.
     * @private
     */
    _renderPointers(ctx, step, gameInfo) {
      const P = Horology.PALETTE;
      const bob = Math.sin(this.time * 5) * 6;
      const plungers = gameInfo.plungers || [];
      const pinLocks = gameInfo.pinLocks || [];

      ctx.save();
      if (step.id === 'identify') {
        for (let i = 0; i < plungers.length; i += 1) {
          const p = plungers[i];
          this._drawHighlightRing(ctx, p.x, p.y, 48, p.border);
          this._drawArrow(ctx, p.x, p.y - 84 + bob, p.x, p.y - 46, P.goldDark);
        }
      } else if (step.id === 'select') {
        const p = plungers[gameInfo.selectedPlungerIndex] || plungers[0];
        if (p) {
          this._drawHighlightRing(ctx, p.x, p.y, 50, P.warmInk);
          this._drawArrow(ctx, p.x, p.y - 88 + bob, p.x, p.y - 48, P.warmInk);
        }
      } else if (step.id === 'activate') {
        const target = gameInfo.targetPlunger || plungers[0];
        if (target) {
          this._drawHighlightRing(ctx, target.x, target.y, 52, target.border);
          this._drawArrow(ctx, target.x, target.y - 90 + bob, target.x, target.y - 50, target.border);
        }
      } else if (step.id === 'sequence') {
        // Arrow pointing up toward the HUD sequence pips
        this._drawArrow(ctx, 648, 128 + bob, 648, 80, P.goldDark);
        const target = gameInfo.targetPlunger || plungers[1];
        if (target) {
          this._drawHighlightRing(ctx, target.x, target.y, 50, target.border);
        }
      } else if (step.id === 'pinlocks') {
        for (let i = 0; i < pinLocks.length; i += 1) {
          const lock = pinLocks[i];
          this._drawHighlightRing(ctx, lock.x, lock.y, 28, P.mintDeep);
          this._drawArrow(ctx, lock.x, lock.y - 56 + bob, lock.x, lock.y - 24, P.mintDeep);
        }
      }
      ctx.restore();
    }

    /**
     * Draws a soft pulsing spotlight ring.
     * @private
     */
    _drawHighlightRing(ctx, x, y, radius, color) {
      const pulse = 1 + Math.sin(this.time * 5.5) * 0.08;
      ctx.beginPath();
      ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    /**
     * Draws a pastel watchmaker arrow from (x1, y1) to (x2, y2).
     * @private
     */
    _drawArrow(ctx, x1, y1, x2, y2, color) {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - Math.cos(angle - 0.5) * 11, y2 - Math.sin(angle - 0.5) * 11);
      ctx.lineTo(x2 - Math.cos(angle + 0.5) * 11, y2 - Math.sin(angle + 0.5) * 11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /**
     * Renders text scaled slightly if needed to fit within maxWidth on one line.
     * @private
     */
    _drawFittedText(ctx, text, x, y, maxWidth) {
      ctx.fillText(text, x, y, maxWidth);
    }
  }

  Horology.TutorialGuide = TutorialGuide;
})(window);
