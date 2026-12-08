/**
 * @fileoverview Reusable mechanical PinLock object linked to a MagneticPlunger.
 * Slides smoothly into an unlocked/engaged state and guards against duplicate scoring.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Mechanical pin-lock connected to a magnetic plunger via a radial brass linkage.
   */
  class PinLock extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} options.stepIndex Zero-based sequence step index.
     * @param {Horology.MagneticPlunger} options.plunger Connected magnetic plunger.
     * @param {number} options.cx Pocketwatch dial center X.
     * @param {number} options.cy Pocketwatch dial center Y.
     * @param {number} [options.angle] Display angle around center.
     * @param {number} [options.radius=92] Radial distance from center.
     */
    constructor(options) {
      const angle = options.angle !== undefined ? options.angle : options.plunger.angle;
      const radius = options.radius || 92;
      const x = options.cx + Math.cos(angle) * radius;
      const y = options.cy + Math.sin(angle) * radius;

      super({
        x,
        y,
        width: 34,
        height: 34,
      });

      this.stepIndex = options.stepIndex;
      this.stepIndices = options.stepIndices || [options.stepIndex];
      this.maxStages = Math.max(1, this.stepIndices.length);
      this.unlockedSteps = new Set();
      this.plunger = options.plunger;
      this.cx = options.cx;
      this.cy = options.cy;
      this.angle = angle;
      this.radius = radius;

      this.unlocked = false;
      this.scored = false;
      this.isCurrentTarget = false;

      // Animation state
      this.slideProgress = 0; // 0 = locked/retracted, 1 = fully unlocked
      this.unlockFlash = 0;
      this.bouncePhase = 0;
      this.time = 0;
    }

    /**
     * Unlocks a specific sequence step on this pin-lock, preventing duplicate scoring
     * for already-unlocked steps.
     * @param {number} stepIndex
     * @returns {boolean} True if newly unlocked for this step.
     */
    unlockStep(stepIndex) {
      if (this.unlockedSteps.has(stepIndex)) {
        return false;
      }
      this.unlockedSteps.add(stepIndex);
      this.unlocked = this.unlockedSteps.size >= this.maxStages;
      this.scored = this.unlocked;
      this.unlockFlash = 1;
      this.bouncePhase = 1;
      return true;
    }

    /**
     * Attempts to unlock this pin-lock (single-stage compatibility). Returns true only
     * on the first unlock, strictly preventing duplicate scoring or repeated unlocks.
     * @returns {boolean} True if newly unlocked (eligible for scoring).
     */
    unlock() {
      if (this.unlocked || this.scored) {
        return false;
      }
      this.unlockedSteps.add(this.stepIndex);
      this.unlocked = true;
      this.scored = true;
      this.unlockFlash = 1;
      this.bouncePhase = 1;
      return true;
    }

    /**
     * Resets the pin-lock back to its initial locked state.
     */
    reset() {
      this.unlockedSteps.clear();
      this.unlocked = false;
      this.scored = false;
      this.unlockFlash = 0;
      this.bouncePhase = 0;
    }

    /**
     * Updates slide kinematics and unlock ring animation.
     * @param {number} dt
     */
    update(dt) {
      this.time += dt;
      const target = this.unlocked ? 1 : this.unlockedSteps.size / this.maxStages;
      this.slideProgress += (target - this.slideProgress) * Math.min(1, dt * 10);
      this.unlockFlash = Math.max(0, this.unlockFlash - dt * 2.2);
      this.bouncePhase = Math.max(0, this.bouncePhase - dt * 3.0);
    }

    /**
     * Renders the brass linkage to the connected plunger, mechanical lock housing,
     * sliding pin, step badge, and unlock glow animation.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect, drawSoftGlow } = Horology.Draw;

      ctx.save();

      // Mechanical linkage conduit connecting this pin-lock to its plunger
      ctx.beginPath();
      ctx.moveTo(this.plunger.x, this.plunger.y);
      ctx.lineTo(this.x, this.y);
      ctx.strokeStyle = this.unlocked
        ? P.mintDeep
        : this.isCurrentTarget
          ? this.plunger.border
          : 'rgba(184, 145, 70, 0.3)';
      ctx.lineWidth = this.unlocked || this.isCurrentTarget ? 2.6 : 1.5;
      ctx.stroke();

      // Unlock flash ripple
      if (this.unlockFlash > 0.02) {
        const ringR = 16 + (1 - this.unlockFlash) * 28;
        ctx.beginPath();
        ctx.arc(this.x, this.y, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(140, 199, 174, ${this.unlockFlash * 0.9})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      if (this.unlocked) {
        const breathe = 0.5 + 0.5 * Math.sin(this.time * 3.2 + this.stepIndex);
        drawSoftGlow(ctx, this.x, this.y, 28 + breathe * 4, 'rgba(191, 232, 213, 0.52)');
        ctx.beginPath();
        ctx.arc(this.x, this.y, 22 + breathe * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(140, 199, 174, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (this.unlockedSteps.size > 0) {
        drawSoftGlow(ctx, this.x, this.y, 22, 'rgba(250, 234, 171, 0.36)');
      } else if (this.isCurrentTarget) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 5.5);
        drawSoftGlow(ctx, this.x, this.y, 24 + pulse * 6, 'rgba(250, 234, 171, 0.55)');
      }

      // Draw oriented mechanical pin-lock housing
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle + Math.PI);

      // Base lock plate
      traceRoundedRect(ctx, -16, -11, 32, 22, 7);
      ctx.fillStyle = this.unlocked ? P.mintGreen : P.ivory;
      ctx.fill();
      ctx.lineWidth = this.isCurrentTarget ? 2.3 : 1.6;
      ctx.strokeStyle = this.unlocked
        ? P.mintDeep
        : this.isCurrentTarget
          ? this.plunger.border
          : P.softGold;
      ctx.stroke();

      // Sliding brass latch pin moving into unlocked notch
      const springBounce = Math.sin(this.bouncePhase * Math.PI * 2) * 2.5;
      const pinShift = this.slideProgress * 10 + springBounce;
      traceRoundedRect(ctx, -11 + pinShift, -4.5, 16, 9, 4.5);
      ctx.fillStyle = this.unlocked ? P.goldLight : this.plunger.fill;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Jewel indicator socket + specular glint
      ctx.beginPath();
      ctx.arc(9, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = this.unlocked ? P.mintDeep : this.unlockedSteps.size > 0 ? P.butterDeep : P.creamDeep;
      ctx.fill();
      ctx.strokeStyle = P.goldDark;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      if (this.unlocked || this.unlockedSteps.size > 0) {
        ctx.beginPath();
        ctx.arc(7.8, -1.2, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fill();
      }

      ctx.restore();

      // Step order / stage progress badge (unrotated for crisp legibility)
      const badgeText =
        this.maxStages > 1
          ? `${this.unlockedSteps.size}/${this.maxStages}`
          : String(this.stepIndex + 1);
      const badgeW = this.maxStages > 1 ? 26 : 18;
      traceRoundedRect(ctx, this.x - badgeW * 0.5, this.y - 26, badgeW, 18, 9);
      ctx.fillStyle = this.unlocked
        ? P.mintGreen
        : this.isCurrentTarget
          ? P.butterYellow
          : P.cream;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = this.unlocked
        ? P.mintDeep
        : this.isCurrentTarget
          ? P.goldDark
          : P.softGold;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 10px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, this.x, this.y - 17);

      ctx.restore();
    }
  }

  Horology.PinLock = PinLock;
})(window);
