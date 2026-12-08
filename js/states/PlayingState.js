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
      this.pulseActionMax = 6.0;
      this.pulseActionTimer = 6.0;
      this.hud = null;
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
      const cy = context.height * 0.5 + 24;

      this.level = payload.level || 1;
      this.levelConfig = Horology.getLevelConfig(this.level);
      this.time = 0;
      this.score = payload.score || 0;
      this.integrity = 3;
      this.gravityAngle = Math.PI * 0.5;
      this.coilAngle = -Math.PI * 0.35;
      this.coilWave = 0;
      this.pulseActionMax = this.levelConfig.pulseCountdown || 6.0;
      this.pulseActionTimer = this.pulseActionMax;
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

      this.hud = new Horology.GameHud({
        onLevels: () => {
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          context.stateManager.transitionTo('level-select');
        },
        onGuide: () => {
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          context.stateManager.transitionTo('instructions', {
            returnTo: 'playing',
            returnPayload: { resume: true },
          });
        },
        onPause: () => {
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          context.stateManager.change('paused');
        },
        onRestart: () => {
          if (Horology.Sound) {
            Horology.Sound.playClick();
          }
          context.stateManager.transitionTo('playing', { level: this.level });
        },
        onToggleSound: () => {
          if (Horology.Sound) {
            Horology.Sound.toggleMute();
          }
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
        this.pulseActionTimer = this.pulseActionMax;
        if (Horology.Sound) {
          Horology.Sound.playHazard();
        }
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
        this.pulseActionTimer = this.pulseActionMax;
        plunger.locked = true;
        this.statusToast = `Pin-lock ${this.sequenceIndex}/${this.sequence.length} engaged!`;
        this.toastTimer = 1.6;

        if (this.sequenceIndex >= this.sequence.length) {
          if (Horology.Sound) {
            Horology.Sound.playComplete();
          }
          Horology.Progression.markCompleted(this.level, this.score);
          context.stateManager.change('level-complete', {
            level: this.level,
            score: this.score,
          });
        } else if (Horology.Sound) {
          Horology.Sound.playPinLock(index);
        }
      } else {
        this.sequenceIndex = 0;
        this.integrity -= 1;
        this.pulseActionTimer = this.pulseActionMax;
        if (Horology.Sound) {
          Horology.Sound.playHazard();
        }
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
      if (input.wasKeyPressed('KeyR')) {
        context.stateManager.transitionTo('playing', { level: this.level });
        return;
      }
      if (input.wasKeyPressed('KeyM') && Horology.Sound) {
        Horology.Sound.toggleMute();
      }

      if (this.hud) {
        this.hud.update(dt, context);
      }

      // Tick live pulse-action countdown
      this.pulseActionTimer -= dt;
      if (this.pulseActionTimer <= 0) {
        this.pulseActionTimer = this.pulseActionMax;
        this.integrity -= 1;
        if (Horology.Sound) {
          Horology.Sound.playHazard();
        }
        this.statusToast = 'Pulse window expired! Tension slipped.';
        this.toastTimer = 2.2;
        if (this.integrity <= 0) {
          context.stateManager.change('game-over', {
            level: this.level,
            score: this.score,
          });
          return;
        }
      }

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
      const { drawPastelBackdrop, createGoldGradient, drawDialTicks } = Horology.Draw;

      const w = context.width;
      const h = context.height;
      const cx = w * 0.5;
      const cy = h * 0.5 + 24;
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

      // Complete Game HUD
      if (this.hud) {
        const cfg = this.levelConfig || Horology.getLevelConfig(this.level);
        this.hud.render(ctx, context, {
          level: this.level,
          levelName: cfg.name,
          score: this.score,
          activatedCount: this.sequenceIndex,
          remainingCount: Math.max(0, this.sequence.length - this.sequenceIndex),
          totalCount: this.sequence.length,
          sequence: this.sequence,
          sequenceIndex: this.sequenceIndex,
          expectedPlungerIndex: this.sequence[this.sequenceIndex] || 0,
          plungerColors: PLUNGER_COLORS,
          lives: this.integrity,
          gravityAngle: this.gravityAngle,
          pulseTimer: this.pulseActionTimer,
          pulseMaxTime: this.pulseActionMax,
          statusToast: this.statusToast,
          toastTimer: this.toastTimer,
        });
      }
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
  }

  Horology.PlayingState = PlayingState;
})(window);
