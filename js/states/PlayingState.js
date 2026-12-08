/**
 * @fileoverview Core gameplay state foundation inside the pastel pocketwatch interior.
 * Demonstrates magnetic plungers, pin-locks, pulse sequences, shifting gravity,
 * and slipping mainspring coils.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const PLUNGER_COLORS = [
    { name: 'Blush', fill: '#f6cad3', border: '#c98293', key: 'Digit1', keyLabel: '1' },
    { name: 'Mint', fill: '#bfe8d5', border: '#6ea88f', key: 'Digit2', keyLabel: '2' },
    { name: 'Sky', fill: '#c3e4f7', border: '#6fa4c7', key: 'Digit3', keyLabel: '3' },
  ];

  /**
   * Active gameplay state running inside the pocketwatch caliber chamber.
   */
  class PlayingState {
    constructor() {
      this.level = 1;
      this.time = 0;
      this.score = 0;
      this.integrity = 3;
      this.gravityAngle = Math.PI * 0.5;
      this.chamberGears = [];
      this.plungers = [];
      this.sequence = [];
      this.sequenceIndex = 0;
      this.coilAngle = 0;
      this.coilWave = 0;
      this.statusToast = '';
      this.toastTimer = 0;
      this.pauseButton = null;
      this.menuButton = null;
      this.guideButton = null;
    }

    /**
     * Resets or resumes gameplay state.
     * @param {Object} context
     * @param {Object} [payload]
     */
    enter(context, payload = {}) {
      if (payload.resume) {
        return;
      }

      const P = Horology.PALETTE;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5 + 18;

      this.level = payload.level || 1;
      this.levelConfig = Horology.getLevelConfig(this.level);
      this.time = 0;
      this.score = payload.score || 0;
      this.integrity = 3;
      this.gravityAngle = Math.PI * 0.5;
      this.coilAngle = -Math.PI * 0.35;
      this.coilWave = 0;
      this.statusToast = `${this.levelConfig.name}: Match the pulse sequence with 1, 2, 3 or click`;
      this.toastTimer = 4.0;

      this.chamberGears = [
        new Horology.Gear({
          x: cx - 155,
          y: cy - 88,
          radius: 72,
          teeth: 14,
          speed: 0.35,
          fillColor: P.butterYellow,
          jewelColor: P.blushDeep,
          alpha: 0.65,
        }),
        new Horology.Gear({
          x: cx + 150,
          y: cy - 75,
          radius: 62,
          teeth: 12,
          speed: -0.45,
          fillColor: P.lavender,
          jewelColor: P.skyDeep,
          alpha: 0.65,
        }),
        new Horology.Gear({
          x: cx,
          y: cy + 95,
          radius: 54,
          teeth: 12,
          speed: 0.5,
          fillColor: P.mintGreen,
          jewelColor: P.goldDark,
          alpha: 0.55,
        }),
      ];

      // Build 3 magnetic plungers & corresponding pin-locks around the watch dial
      this.plungers = PLUNGER_COLORS.map((cfg, index) => {
        const angle = -Math.PI * 0.5 + ((index - 1) * Math.PI * 2) / 3;
        return {
          index,
          label: cfg.name,
          fill: cfg.fill,
          border: cfg.border,
          key: cfg.key,
          keyLabel: cfg.keyLabel,
          angle,
          extension: 0,
          pulseTimer: 0,
          locked: false,
          x: cx + Math.cos(angle) * 170,
          y: cy + Math.sin(angle) * 170,
          hitRadius: 46,
        };
      });

      this._generateSequence();

      this.pauseButton = new Horology.UIButton({
        x: context.width - 148,
        y: 22,
        width: 122,
        height: 44,
        label: 'Pause',
        variant: 'cream',
        fontSize: 16,
        radius: 14,
        onClick: () => {
          context.stateManager.change('paused');
        },
      });

      this.menuButton = new Horology.UIButton({
        x: 26,
        y: 22,
        width: 124,
        height: 44,
        label: '← Levels',
        variant: 'lavender',
        fontSize: 16,
        radius: 14,
        onClick: () => {
          context.stateManager.transitionTo('level-select');
        },
      });

      this.guideButton = new Horology.UIButton({
        x: 160,
        y: 22,
        width: 112,
        height: 44,
        label: '? Guide',
        variant: 'cream',
        fontSize: 15,
        radius: 14,
        onClick: () => {
          context.stateManager.transitionTo('instructions', {
            returnTo: 'playing',
            returnPayload: { resume: true },
          });
        },
      });
    }

    /**
     * Generates a target pulse sequence for the current level.
     * @private
     */
    _generateSequence() {
      const length = this.levelConfig ? this.levelConfig.pinLockGoal : Math.min(6, 3 + this.level);
      this.sequence = [];
      for (let i = 0; i < length; i += 1) {
        this.sequence.push((i + this.level - 1) % PLUNGER_COLORS.length);
      }
      this.sequenceIndex = 0;
    }

    /**
     * Fires a magnetic plunger and evaluates it against the active pulse sequence
     * and slipping mainspring coil hazard.
     * @param {number} index
     * @param {Object} context
     * @private
     */
    _triggerPlunger(index, context) {
      const plunger = this.plungers[index];
      if (!plunger) {
        return;
      }

      plunger.extension = 1;
      plunger.pulseTimer = 0.45;

      // Check hazard overlap with slipping mainspring coil arc
      const angleDiff = Math.abs(Math.atan2(
        Math.sin(plunger.angle - this.coilAngle),
        Math.cos(plunger.angle - this.coilAngle)
      ));

      if (angleDiff < 0.34) {
        this.integrity -= 1;
        this.statusToast = 'Mainspring coil slipped against the plunger!';
        this.toastTimer = 2.4;
        if (this.integrity <= 0) {
          context.stateManager.change('game-over', {
            level: this.level,
            score: this.score,
          });
        }
        return;
      }

      const expected = this.sequence[this.sequenceIndex];
      if (index === expected) {
        this.sequenceIndex += 1;
        this.score += 100 * this.level;
        plunger.locked = true;
        this.statusToast = `Pin-lock ${this.sequenceIndex}/${this.sequence.length} engaged!`;
        this.toastTimer = 1.6;

        if (this.sequenceIndex >= this.sequence.length) {
          Horology.Progression.markCompleted(this.level, this.score);
          context.stateManager.change('level-complete', {
            level: this.level,
            score: this.score,
          });
        }
      } else {
        this.sequenceIndex = 0;
        this.integrity -= 1;
        this.statusToast = 'Wrong pulse order! Sequence reset.';
        this.toastTimer = 2.0;
        for (let i = 0; i < this.plungers.length; i += 1) {
          this.plungers[i].locked = false;
        }
        if (this.integrity <= 0) {
          context.stateManager.change('game-over', {
            level: this.level,
            score: this.score,
          });
        }
      }
    }

    /**
     * Updates pocketwatch gears, gravity drift, mainspring coil, and player input.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      const input = context.input;
      this.time += dt;

      if (this.toastTimer > 0) {
        this.toastTimer = Math.max(0, this.toastTimer - dt);
      }

      if (input.wasAnyKeyPressed(['Escape', 'KeyP'])) {
        context.stateManager.change('paused');
        return;
      }

      this.pauseButton.update(dt, context);
      this.menuButton.update(dt, context);
      this.guideButton.update(dt, context);

      for (let i = 0; i < this.chamberGears.length; i += 1) {
        this.chamberGears[i].update(dt, context);
      }

      const cfg = this.levelConfig || Horology.getLevelConfig(this.level);

      // Smoothly shift gravity direction inside the tilting pocketwatch
      this.gravityAngle = Math.PI * 0.5 + Math.sin(this.time * cfg.gravitySpeed) * cfg.gravitySwing;

      // Advance slipping mainspring coil arc around the perimeter
      this.coilAngle = (this.coilAngle + dt * cfg.coilSpeed) % (Math.PI * 2);
      this.coilWave += dt * 4.2;

      // Update plunger animations and check keyboard / pointer triggers
      for (let i = 0; i < this.plungers.length; i += 1) {
        const plunger = this.plungers[i];
        plunger.extension = Math.max(0, plunger.extension - dt * 3.2);
        plunger.pulseTimer = Math.max(0, plunger.pulseTimer - dt);

        if (input.wasKeyPressed(plunger.key)) {
          this._triggerPlunger(i, context);
        }

        const dx = input.pointer.x - plunger.x;
        const dy = input.pointer.y - plunger.y;
        const hovered = dx * dx + dy * dy <= plunger.hitRadius * plunger.hitRadius;
        if (hovered) {
          input.setCursor('pointer');
          if (input.pointer.justPressed) {
            this._triggerPlunger(i, context);
          }
        }
      }

      if (input.wasKeyPressed('Space')) {
        const nextIndex = this.sequence[this.sequenceIndex] || 0;
        this._triggerPlunger(nextIndex, context);
      }
    }

    /**
     * Renders the pocketwatch chamber, HUD, plungers, pin-locks, and mainspring hazard.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { drawPastelBackdrop, createGoldGradient, drawDialTicks, traceRoundedRect } =
        Horology.Draw;

      const w = context.width;
      const h = context.height;
      const cx = w * 0.5;
      const cy = h * 0.5 + 18;
      const watchRadius = 262;

      drawPastelBackdrop(ctx, w, h);

      // Outer watch bezel
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, watchRadius + 22, 0, Math.PI * 2);
      ctx.fillStyle = createGoldGradient(
        ctx,
        cx - watchRadius,
        cy - watchRadius,
        watchRadius * 2,
        watchRadius * 2
      );
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.goldDark;
      ctx.stroke();

      // Inner porcelain dial face
      ctx.beginPath();
      ctx.arc(cx, cy, watchRadius, 0, Math.PI * 2);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Clip interior mechanical gears to dial face
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, watchRadius - 4, 0, Math.PI * 2);
      ctx.clip();

      for (let i = 0; i < this.chamberGears.length; i += 1) {
        this.chamberGears[i].render(ctx);
      }

      // Slipping mainspring coil hazard arc
      this._renderMainspringCoil(ctx, cx, cy, watchRadius - 24);
      ctx.restore();

      drawDialTicks(ctx, cx, cy, watchRadius - 6, 60, 5, P.goldDark);

      // Central gravity compass & solenoid core
      this._renderGravityCore(ctx, cx, cy);

      // Magnetic plungers and pin-locks
      for (let i = 0; i < this.plungers.length; i += 1) {
        this._renderPlunger(ctx, cx, cy, this.plungers[i]);
      }

      ctx.restore();

      // Top HUD Bar
      this._renderHud(ctx, context, traceRoundedRect, P, FONTS);
      this.menuButton.render(ctx);
      this.guideButton.render(ctx);
      this.pauseButton.render(ctx);
    }

    /**
     * Draws the slipping mainspring coil arc around the inner perimeter.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx
     * @param {number} cy
     * @param {number} radius
     * @private
     */
    _renderMainspringCoil(ctx, cx, cy, radius) {
      const P = Horology.PALETTE;
      const span = 0.56;
      const start = this.coilAngle - span * 0.5;
      const end = this.coilAngle + span * 0.5;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, start, end);
      ctx.strokeStyle = 'rgba(226, 163, 178, 0.45)';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const angle = start + (end - start) * t;
        const ripple = Math.sin(t * Math.PI * 8 + this.coilWave) * 7;
        const r = radius + ripple;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.strokeStyle = P.blushDeep;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    }

    /**
     * Draws the central solenoid ring and live gravity vector needle.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx
     * @param {number} cy
     * @private
     */
    _renderGravityCore(ctx, cx, cy) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.fillStyle = P.cream;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Gravity compass arrow
      const gx = Math.cos(this.gravityAngle);
      const gy = Math.sin(this.gravityAngle);

      ctx.beginPath();
      ctx.moveTo(cx - gx * 18, cy - gy * 18);
      ctx.lineTo(cx + gx * 36, cy + gy * 36);
      ctx.strokeStyle = P.lavenderDeep;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx + gx * 36, cy + gy * 36, 6, 0, Math.PI * 2);
      ctx.fillStyle = P.butterDeep;
      ctx.fill();

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GRAVITY', cx, cy - 3);
      ctx.restore();
    }

    /**
     * Draws a magnetic plunger node and its radial pin-lock track.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx
     * @param {number} cy
     * @param {Object} plunger
     * @private
     */
    _renderPlunger(ctx, cx, cy, plunger) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const expectedIndex = this.sequence[this.sequenceIndex];
      const isNextTarget = plunger.index === expectedIndex;

      const dirX = Math.cos(plunger.angle);
      const dirY = Math.sin(plunger.angle);
      const pistonOffset = plunger.extension * 22;
      const px = plunger.x - dirX * pistonOffset;
      const py = plunger.y - dirY * pistonOffset;

      ctx.save();

      // Magnetic guide rail toward center pin-lock
      ctx.beginPath();
      ctx.moveTo(plunger.x, plunger.y);
      ctx.lineTo(cx + dirX * 72, cy + dirY * 72);
      ctx.strokeStyle = isNextTarget ? plunger.border : 'rgba(184, 145, 70, 0.35)';
      ctx.lineWidth = isNextTarget ? 4 : 2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target pulse halo
      if (isNextTarget) {
        const pulse = 1 + Math.sin(this.time * 6) * 0.08;
        ctx.beginPath();
        ctx.arc(px, py, 44 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = plunger.border;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Plunger cap
      ctx.beginPath();
      ctx.arc(px, py, 34, 0, Math.PI * 2);
      ctx.fillStyle = plunger.fill;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = plunger.border;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 18px ${FONTS.ui}`;
      ctx.fillText(plunger.keyLabel, px, py - 5);

      ctx.font = `600 11px ${FONTS.ui}`;
      ctx.fillStyle = P.warmInkSoft;
      ctx.fillText(plunger.label, px, py + 13);

      ctx.restore();
    }

    /**
     * Draws the top caliber HUD: level, score, pulse sequence pips, integrity jewels.
     * @private
     */
    _renderHud(ctx, context, traceRoundedRect, P, FONTS) {
      const cx = context.width * 0.5;

      // Center HUD pill
      traceRoundedRect(ctx, cx - 290, 16, 580, 56, 18);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 16px ${FONTS.ui}`;
      ctx.fillText(`Caliber ${this.level}`, cx - 268, 44);

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 15px ${FONTS.mono}`;
      ctx.fillText(`Score ${this.score}`, cx - 165, 44);

      // Sequence pips
      const startX = cx - 25;
      for (let i = 0; i < this.sequence.length; i += 1) {
        const cfg = PLUNGER_COLORS[this.sequence[i]];
        const pipX = startX + i * 28;
        const done = i < this.sequenceIndex;
        const active = i === this.sequenceIndex;

        ctx.beginPath();
        ctx.arc(pipX, 44, active ? 10 : 8, 0, Math.PI * 2);
        ctx.fillStyle = done ? P.goldLight : cfg.fill;
        ctx.fill();
        ctx.lineWidth = active ? 2.5 : 1.5;
        ctx.strokeStyle = active ? P.warmInk : cfg.border;
        ctx.stroke();
      }

      // Integrity jewel indicators
      for (let i = 0; i < 3; i += 1) {
        const jx = cx + 210 + i * 24;
        ctx.beginPath();
        ctx.arc(jx, 44, 8, 0, Math.PI * 2);
        ctx.fillStyle = i < this.integrity ? P.blushDeep : P.creamDeep;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = P.goldDark;
        ctx.stroke();
      }

      // Bottom subtle status bar
      if (this.statusToast && this.toastTimer > 0) {
        traceRoundedRect(ctx, cx - 270, context.height - 52, 540, 36, 14);
        ctx.fillStyle = P.whiteGlass;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = P.softGold;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = P.warmInk;
        ctx.font = `600 14px ${FONTS.ui}`;
        ctx.fillText(this.statusToast, cx, context.height - 34);
      }
    }
  }

  Horology.PlayingState = PlayingState;
})(window);
