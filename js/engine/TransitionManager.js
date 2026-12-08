/**
 * @fileoverview Smooth pastel horological fade-and-iris transition controller
 * attached to StateManager.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Coordinates smooth two-phase transitions between screens without jarring cuts.
   */
  class TransitionManager {
    /**
     * @param {Object} [options]
     * @param {number} [options.duration=0.42] Total out+in transition duration in seconds.
     */
    constructor(options = {}) {
      this.duration = options.duration || 0.42;
      this.active = false;
      this.phase = 'idle'; // 'out' | 'in' | 'idle'
      this.elapsed = 0;
      this.targetState = null;
      this.payload = {};
      this.switched = false;
    }

    /**
     * Starts a smooth transition toward the target state.
     * @param {string} targetState
     * @param {Object} [payload]
     * @param {Object} [options]
     */
    start(targetState, payload = {}, options = {}) {
      if (this.active && this.phase === 'out') {
        return;
      }
      this.duration = options.duration || 0.42;
      this.active = true;
      this.phase = 'out';
      this.elapsed = 0;
      this.targetState = targetState;
      this.payload = payload;
      this.switched = false;
    }

    /**
     * Returns true while input/updates on underlying states should pause during fade-out.
     * @returns {boolean}
     */
    isBlocking() {
      return this.active;
    }

    /**
     * Advances the transition timeline and swaps states at the midpoint.
     * @param {number} dt
     * @param {Horology.StateManager} stateManager
     */
    update(dt, stateManager) {
      if (!this.active) {
        return;
      }

      const half = this.duration * 0.5;
      this.elapsed += dt;

      if (this.phase === 'out' && this.elapsed >= half) {
        if (!this.switched && this.targetState) {
          this.switched = true;
          stateManager.change(this.targetState, this.payload);
        }
        this.phase = 'in';
        this.elapsed = this.elapsed - half;
      }

      if (this.phase === 'in' && this.elapsed >= half) {
        this.active = false;
        this.phase = 'idle';
        this.elapsed = 0;
        this.targetState = null;
        this.payload = {};
      }
    }

    /**
     * Renders the cream-and-gold horological veil & rotating compass emblem.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      if (!this.active) {
        return;
      }

      const P = Horology.PALETTE;
      const { easeInOutCubic } = Horology.Draw;
      const half = this.duration * 0.5;
      const rawT = Math.min(1, Math.max(0, this.elapsed / half));
      const progress = this.phase === 'out' ? easeInOutCubic(rawT) : easeInOutCubic(1 - rawT);

      const w = context.width;
      const h = context.height;
      const cx = w * 0.5;
      const cy = h * 0.5;

      ctx.save();

      // Soft cream veil
      ctx.globalAlpha = progress * 0.96;
      ctx.fillStyle = P.cream;
      ctx.fillRect(0, 0, w, h);

      // Subtle radial pastel blush wash
      const wash = ctx.createRadialGradient(cx, cy, 20, cx, cy, w * 0.55);
      wash.addColorStop(0, 'rgba(250, 234, 171, 0.45)');
      wash.addColorStop(0.6, 'rgba(246, 202, 211, 0.28)');
      wash.addColorStop(1, 'rgba(252, 247, 238, 0.95)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);

      // Rotating horological iris ring at center
      const ringRadius = 48 + (1 - progress) * 44;
      const spin = (this.phase === 'out' ? rawT : 1 + rawT) * Math.PI * 0.75;
      ctx.translate(cx, cy);
      ctx.rotate(spin);

      ctx.globalAlpha = progress;
      ctx.beginPath();
      ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = P.softGold;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Delicate horological gear teeth around the iris ring
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (ringRadius + 2), Math.sin(a) * (ringRadius + 2));
        ctx.lineTo(Math.cos(a) * (ringRadius + 8), Math.sin(a) * (ringRadius + 8));
        ctx.strokeStyle = P.goldDark;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, ringRadius * 0.68, 0, Math.PI * 1.45);
      ctx.strokeStyle = P.blushDeep;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Orbiting pastel jewel beads around transition ring
      const beadColors = [P.mintGreen, P.blushPink, P.skyBlue, P.lavender];
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * ringRadius, Math.sin(a) * ringRadius, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = beadColors[i];
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = P.goldDark;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = P.butterYellow;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      ctx.restore();
    }
  }

  Horology.TransitionManager = TransitionManager;
})(window);
