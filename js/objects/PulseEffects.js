/**
 * @fileoverview Magnetic energy pulses, animated activation rings, target sequence
 * highlights, and central visual rhythm indicators for G1458 – Horology Solenoid.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const RGB_CACHE = {};

  /**
   * Manages transient magnetic pulse effects and continuous visual rhythm cues.
   */
  class PulseEffects {
    constructor() {
      this.time = 0;
      this.rings = [];
      this.energyPulses = [];
      this.floatingLabels = [];
      this.gravityShifts = [];
      this.lastTimingFeedback = '';
      this.lastTimingTimer = 0;
    }

    /**
     * Evaluates optional rhythm-based pulse timing at the current moment.
     * Perfect / Good hits grant bonus points; off-beat hits still succeed normally
     * with zero penalty so players can play comfortably at any pace.
     * @param {number} level
     * @returns {{ grade: 'perfect'|'good'|'steady', bonus: number, phase: number }}
     */
    evaluateRhythm(level = 1) {
      const tempoHz = 0.85 + (level - 1) * 0.12;
      const phase = (this.time * tempoHz) % 1;
      const dist = Math.min(phase, 1 - phase);

      if (dist <= 0.14) {
        const bonus = 50 * level;
        this.lastTimingFeedback = `PERFECT! +${bonus}`;
        this.lastTimingTimer = 1.1;
        return { grade: 'perfect', bonus, phase };
      }
      if (dist <= 0.28) {
        const bonus = 20 * level;
        this.lastTimingFeedback = `GOOD! +${bonus}`;
        this.lastTimingTimer = 1.0;
        return { grade: 'good', bonus, phase };
      }
      this.lastTimingFeedback = '';
      this.lastTimingTimer = 0;
      return { grade: 'steady', bonus: 0, phase };
    }

    /**
     * Returns current rhythm beat phase [0, 1) and whether the sweet-spot zone is active.
     * @param {number} level
     * @returns {{ phase: number, dist: number, zone: 'perfect'|'good'|'steady' }}
     */
    getRhythmState(level = 1) {
      const tempoHz = 0.85 + (level - 1) * 0.12;
      const phase = (this.time * tempoHz) % 1;
      const dist = Math.min(phase, 1 - phase);
      const zone = dist <= 0.14 ? 'perfect' : dist <= 0.28 ? 'good' : 'steady';
      return { phase, dist, zone };
    }

    /**
     * Spawns an expanding concentric activation ring.
     * @param {number} x
     * @param {number} y
     * @param {number} maxRadius
     * @param {string} color
     * @param {number} [duration=0.55]
     */
    spawnRing(x, y, maxRadius, color, duration = 0.55) {
      if (this.rings.length >= 32) {
        this.rings.shift();
      }
      this.rings.push({
        x,
        y,
        startRadius: 16,
        maxRadius,
        color,
        life: duration,
        maxLife: duration,
      });
    }

    /**
     * Spawns a magnetic energy bolt travelling from a plunger to a pin-lock or core.
     * @param {number} fromX
     * @param {number} fromY
     * @param {number} toX
     * @param {number} toY
     * @param {string} fillColor
     * @param {string} strokeColor
     */
    spawnEnergyPulse(fromX, fromY, toX, toY, fillColor, strokeColor) {
      if (this.energyPulses.length >= 24) {
        this.energyPulses.shift();
      }
      this.energyPulses.push({
        fromX,
        fromY,
        toX,
        toY,
        fillColor,
        strokeColor,
        progress: 0,
        speed: 3.6,
      });
    }

    /**
     * Spawns a gentle floating score/feedback callout.
     * @param {number} x
     * @param {number} y
     * @param {string} text
     * @param {string} color
     */
    spawnCallout(x, y, text, color) {
      if (this.floatingLabels.length >= 18) {
        this.floatingLabels.shift();
      }
      this.floatingLabels.push({
        x,
        y,
        text,
        color,
        life: 0.9,
        maxLife: 0.9,
      });
    }

    /**
     * Emits a full magnetic activation burst (double ring + travelling energy beam).
     * @param {Horology.MagneticPlunger} plunger
     * @param {Horology.PinLock|null} lock
     * @param {boolean} isSuccess
     */
    emitActivation(plunger, lock, isSuccess, timingResult = null) {
      const P = Horology.PALETTE;
      if (isSuccess) {
        this.spawnRing(plunger.x, plunger.y, 78, plunger.border, 0.52);
        this.spawnRing(plunger.x, plunger.y, 58, P.goldLight, 0.38);
        if (lock) {
          this.spawnEnergyPulse(
            plunger.x,
            plunger.y,
            lock.x,
            lock.y,
            plunger.fill,
            plunger.border
          );
          this.spawnRing(lock.x, lock.y, 46, P.mintDeep, 0.58);
          if (timingResult && timingResult.grade === 'perfect') {
            this.spawnRing(lock.x, lock.y, 64, P.butterDeep, 0.65);
            this.spawnCallout(lock.x, lock.y - 28, `PERFECT! +${timingResult.bonus}`, '#a67b1e');
          } else if (timingResult && timingResult.grade === 'good') {
            this.spawnCallout(lock.x, lock.y - 28, `GOOD! +${timingResult.bonus}`, '#467a63');
          } else {
            this.spawnCallout(lock.x, lock.y - 26, 'LOCKED!', P.warmInk);
          }
        }
      } else {
        this.spawnRing(plunger.x, plunger.y, 64, P.blushDeep, 0.45);
        this.spawnCallout(plunger.x, plunger.y - 46, 'Try Next!', '#a94b63');
      }
    }

    /**
     * Emits a satisfying clockwise gravity-shift shockwave and sweep arc from center.
     * @param {number} cx
     * @param {number} cy
     * @param {number} targetAngle New gravity angle in radians.
     * @param {string} directionLabel
     */
    emitGravityShift(cx, cy, targetAngle, directionLabel) {
      const P = Horology.PALETTE;
      this.spawnRing(cx, cy, 248, P.lavenderDeep, 0.72);
      this.spawnRing(cx, cy, 180, P.butterDeep, 0.56);
      this.gravityShifts.push({
        cx,
        cy,
        endAngle: targetAngle,
        startAngle: targetAngle - Math.PI * 0.5,
        life: 0.75,
        maxLife: 0.75,
      });
      this.spawnCallout(cx, cy - 72, `GRAVITY → ${directionLabel.toUpperCase()}!`, P.warmInk);
    }

    /**
     * Updates active rings, travelling energy bolts, and callouts.
     * @param {number} dt
     */
    update(dt) {
      this.time += dt;
      if (this.lastTimingTimer > 0) {
        this.lastTimingTimer = Math.max(0, this.lastTimingTimer - dt);
      }

      for (let i = this.gravityShifts.length - 1; i >= 0; i -= 1) {
        this.gravityShifts[i].life -= dt;
        if (this.gravityShifts[i].life <= 0) {
          this.gravityShifts.splice(i, 1);
        }
      }

      for (let i = this.rings.length - 1; i >= 0; i -= 1) {
        const ring = this.rings[i];
        ring.life -= dt;
        if (ring.life <= 0) {
          this.rings.splice(i, 1);
        }
      }

      for (let i = this.energyPulses.length - 1; i >= 0; i -= 1) {
        const bolt = this.energyPulses[i];
        bolt.progress += dt * bolt.speed;
        if (bolt.progress >= 1) {
          this.spawnRing(bolt.toX, bolt.toY, 34, bolt.strokeColor, 0.35);
          this.energyPulses.splice(i, 1);
        }
      }

      for (let i = this.floatingLabels.length - 1; i >= 0; i -= 1) {
        const lbl = this.floatingLabels[i];
        lbl.life -= dt;
        lbl.y -= 26 * dt;
        if (lbl.life <= 0) {
          this.floatingLabels.splice(i, 1);
        }
      }
    }

    /**
     * Renders the continuous rhythm ring around the central core and the clear
     * sequence highlight linking the next required plunger and pin-lock.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} params
     */
    renderBackdropCues(ctx, params) {
      const { cx, cy, targetPlunger, nextPlunger, targetLock, pulseTimer, pulseMax, level } = params;
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;

      ctx.save();

      // 1. Visual rhythm cadence ring & sweet-spot target around central solenoid core
      const rhythm = this.getRhythmState(level);
      const beatRadius = 66 + (1 - rhythm.phase) * 20;
      const inSweetSpot = rhythm.zone !== 'steady';

      // Target sweet-spot ring at r = 66
      ctx.beginPath();
      ctx.arc(cx, cy, 66, 0, Math.PI * 2);
      ctx.strokeStyle =
        rhythm.zone === 'perfect'
          ? 'rgba(229, 203, 114, 0.85)'
          : rhythm.zone === 'good'
            ? 'rgba(140, 199, 174, 0.72)'
            : 'rgba(217, 184, 114, 0.25)';
      ctx.lineWidth = inSweetSpot ? 3.2 : 1.6;
      ctx.stroke();

      // Contracting rhythm beat ring converging onto r = 66
      const beatAlpha = (1 - rhythm.phase * 0.65) * 0.58;
      ctx.beginPath();
      ctx.arc(cx, cy, beatRadius, 0, Math.PI * 2);
      ctx.strokeStyle = targetPlunger
        ? this._rgba(targetPlunger.border, beatAlpha)
        : `rgba(217, 184, 114, ${beatAlpha})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Live pulse-window countdown arc hugging central core
      const ratio = Math.max(0, Math.min(1, pulseTimer / Math.max(0.1, pulseMax)));
      const startAngle = -Math.PI * 0.5;
      const endAngle = startAngle + Math.PI * 2 * ratio;

      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217, 184, 114, 0.22)';
      ctx.lineWidth = 5;
      ctx.stroke();

      if (ratio > 0.01) {
        ctx.beginPath();
        ctx.arc(cx, cy, 62, startAngle, endAngle);
        ctx.strokeStyle =
          pulseTimer <= 1.8
            ? P.blushDeep
            : targetPlunger
              ? targetPlunger.border
              : P.mintDeep;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // 2. Clear sequence highlight & animated energy flow toward next required node
      if (targetPlunger) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 6.0);

        // Luminous tether between target plunger and target pin-lock
        if (targetLock) {
          ctx.beginPath();
          ctx.moveTo(targetPlunger.x, targetPlunger.y);
          ctx.lineTo(targetLock.x, targetLock.y);
          ctx.strokeStyle = this._rgba(targetPlunger.border, 0.38 + pulse * 0.32);
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Travelling rhythm bead showing direction from plunger -> pin-lock
          const travel = (this.time * 1.4) % 1;
          const bx = targetPlunger.x + (targetLock.x - targetPlunger.x) * travel;
          const by = targetPlunger.y + (targetLock.y - targetPlunger.y) * travel;
          ctx.beginPath();
          ctx.arc(bx, by, 5, 0, Math.PI * 2);
          ctx.fillStyle = P.butterYellow;
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = targetPlunger.border;
          ctx.stroke();
        }

        // Expanding target halo ring around next required plunger
        const haloR = 44 + pulse * 8;
        ctx.beginPath();
        ctx.arc(targetPlunger.x, targetPlunger.y, haloR, 0, Math.PI * 2);
        ctx.strokeStyle = this._rgba(targetPlunger.border, 0.45 + pulse * 0.4);
        ctx.lineWidth = 3;
        ctx.stroke();

        // Crisp "NEXT" (or "NEXT ×2" when repeated) indicator pill positioned outward from the target plunger
        const isRepeat = Boolean(nextPlunger && targetPlunger && nextPlunger.index === targetPlunger.index);
        const outX = targetPlunger.x + Math.cos(targetPlunger.angle) * 50;
        const outY = targetPlunger.y + Math.sin(targetPlunger.angle) * 50;
        const bob = Math.sin(this.time * 5.2) * 2.5;
        const badgeW = isRepeat ? 66 : 56;

        traceRoundedRect(ctx, outX - badgeW * 0.5, outY - 11 + bob, badgeW, 22, 11);
        ctx.fillStyle = P.butterYellow;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = P.goldDark;
        ctx.stroke();

        ctx.fillStyle = P.warmInk;
        ctx.font = `700 10.5px ${FONTS.mono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isRepeat ? 'NEXT ×2' : 'NEXT', outX, outY + bob);

        // Subtle preview dashed ring on the upcoming node when distinct from target
        if (nextPlunger && !isRepeat) {
          ctx.beginPath();
          ctx.arc(nextPlunger.x, nextPlunger.y, 40, 0, Math.PI * 2);
          ctx.strokeStyle = this._rgba(nextPlunger.border, 0.35);
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      ctx.restore();
    }

    /**
     * Renders transient activation rings, travelling energy bolts, and floating callouts.
     * @param {CanvasRenderingContext2D} ctx
     */
    renderForegroundEffects(ctx) {
      const FONTS = Horology.FONTS;
      ctx.save();

      // Activation rings
      for (let i = 0; i < this.rings.length; i += 1) {
        const ring = this.rings[i];
        const t = 1 - ring.life / ring.maxLife;
        const radius = ring.startRadius + (ring.maxRadius - ring.startRadius) * t;
        const alpha = (1 - t) * 0.85;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = this._rgba(ring.color, alpha);
        ctx.lineWidth = 3.5 * (1 - t * 0.5);
        ctx.stroke();
      }

      // Travelling energy bolts with luminous trailing wake
      for (let i = 0; i < this.energyPulses.length; i += 1) {
        const b = this.energyPulses[i];
        const x = b.fromX + (b.toX - b.fromX) * b.progress;
        const y = b.fromY + (b.toY - b.fromY) * b.progress;
        const tailP = Math.max(0, b.progress - 0.28);
        const tx = b.fromX + (b.toX - b.fromX) * tailP;
        const ty = b.fromY + (b.toY - b.fromY) * tailP;

        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(x, y);
        ctx.strokeStyle = this._rgba(b.strokeColor, 0.55);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = this._rgba(b.strokeColor, 0.35);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = b.fillColor;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = b.strokeColor;
        ctx.stroke();
      }

      // Gravity-shift clockwise sweep arcs
      for (let i = 0; i < this.gravityShifts.length; i += 1) {
        const gs = this.gravityShifts[i];
        const t = 1 - gs.life / gs.maxLife;
        const alpha = (1 - t) * 0.85;
        const sweepEnd = gs.startAngle + (gs.endAngle - gs.startAngle) * Math.min(1, t * 1.4);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(gs.cx, gs.cy, 88 + t * 24, gs.startAngle, sweepEnd);
        ctx.strokeStyle = Horology.PALETTE.lavenderDeep;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Clockwise arrowhead at leading edge
        const r = 88 + t * 24;
        const ax = gs.cx + Math.cos(sweepEnd) * r;
        const ay = gs.cy + Math.sin(sweepEnd) * r;
        const tangent = sweepEnd + Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(ax + Math.cos(tangent) * 8, ay + Math.sin(tangent) * 8);
        ctx.lineTo(ax - Math.cos(tangent - 0.65) * 9, ay - Math.sin(tangent - 0.65) * 9);
        ctx.lineTo(ax - Math.cos(tangent + 0.65) * 9, ay - Math.sin(tangent + 0.65) * 9);
        ctx.closePath();
        ctx.fillStyle = Horology.PALETTE.butterDeep;
        ctx.fill();
        ctx.restore();
      }

      // Floating callout text
      for (let i = 0; i < this.floatingLabels.length; i += 1) {
        const lbl = this.floatingLabels[i];
        const alpha = Math.min(1, lbl.life / lbl.maxLife);
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 13px ${FONTS.ui}`;
        ctx.fillStyle = lbl.color;
        ctx.fillText(lbl.text, lbl.x, lbl.y);
      }

      ctx.restore();
    }

    /**
     * Converts hex color into rgba string using a cached RGB lookup table.
     * @private
     */
    _rgba(hex, alpha) {
      const key = hex || '#d9b872';
      let rgb = RGB_CACHE[key];
      if (!rgb) {
        const clean = key.replace('#', '');
        if (clean.length !== 6) {
          rgb = '217, 184, 114';
        } else {
          const r = parseInt(clean.slice(0, 2), 16);
          const g = parseInt(clean.slice(2, 4), 16);
          const b = parseInt(clean.slice(4, 6), 16);
          rgb = `${r}, ${g}, ${b}`;
        }
        RGB_CACHE[key] = rgb;
      }
      return `rgba(${rgb}, ${alpha})`;
    }
  }

  Horology.PulseEffects = PulseEffects;
})(window);
