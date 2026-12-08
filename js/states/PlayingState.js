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
    { name: 'Lavender', fill: '#d6ccf2', border: '#9384bd', key: 'Digit4', keyLabel: '4' },
  ];

  /**
   * Active gameplay state running inside the pocketwatch caliber chamber.
   */
  class PlayingState {
    constructor() {
      this.level = 1;
      this.time = 0;
      this.score = 0;
      this.successfulActivations = 0;
      this.mistakeCount = 0;
      this.flawlessBonus = 0;
      this.timingBonusTotal = 0;
      this.perfectHits = 0;
      this.goodHits = 0;
      this.lastRhythmGrade = '';
      this.lastRhythmTimer = 0;
      this.maxLives = 3;
      this.integrity = 3;
      this.damageFlash = 0;
      this.gravityEngine = new Horology.GravityEngine({
        rotationEnabled: false,
        pulsesPerRotation: 5,
      });
      this.gravityAngle = this.gravityEngine.visualAngle;
      this.pulseActionSerial = 0;
      this.clockwork = null;
      this.particles = null;
      this.pulseEffects = null;
      this.tutorial = null;
      this.player = null;
      this.chamberPlatforms = null;
      this.gravityPhysics = new Horology.GravityPhysics({
        gravityStrength: 540,
        substeps: 3,
      });
      this.chamberKick = 0;
      this.gravitySway = 0;
      this.bgGears = [];
      this.plungers = [];
      this.pinLocks = [];
      this.stepPinLocks = [];
      this.selectedPlungerIndex = 0;
      this.sequenceEngine = new Horology.SequenceEngine({
        nodeCount: PLUNGER_COLORS.length,
        mistakesPerLife: 3,
      });
      this.sequence = [];
      this.sequenceIndex = 0;
      this.mainsprings = [];
      this.obstacles = [];
      this.statusToast = '';
      this.toastTimer = 0;
      this.pulseActionMax = 6.0;
      this.pulseActionTimer = 6.0;
      this.introTimer = 0;
      this.repositionBannerTimer = 0;
      this.repositionDirectionLabel = '';
      this.hud = null;
    }

    /**
     * Cleans up virtual touch holds and cursor feedback when exiting active play.
     * @param {Object} context
     */
    exit(context) {
      if (context && context.input) {
        if (context.input.virtualKeysDown) {
          context.input.virtualKeysDown.clear();
        }
        context.input.setCursor('default');
      }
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
      this.successfulActivations = 0;
      this.mistakeCount = 0;
      this.flawlessBonus = 0;
      this.timingBonusTotal = 0;
      this.perfectHits = 0;
      this.goodHits = 0;
      this.lastRhythmGrade = '';
      this.lastRhythmTimer = 0;
      this.maxLives = 3;
      this.integrity = 3;
      this.damageFlash = 0;
      this.gravityEngine = new Horology.GravityEngine({
        rotationEnabled: Boolean(this.levelConfig.gravityRotationEnabled),
        pulsesPerRotation: this.levelConfig.pulsesPerRotation || 5,
      });
      this.gravityAngle = this.gravityEngine.visualAngle;
      this.pulseActionSerial = 0;
      this.mainsprings = [];
      this.obstacles = [];
      this.pulseActionMax = this.levelConfig.pulseCountdown || 6.0;
      this.pulseActionTimer = this.pulseActionMax;
      this.introTimer = this.level >= 3 ? 6.5 : this.level === 2 ? 5.5 : 0;
      this.repositionBannerTimer = 0;
      this.repositionDirectionLabel = '';
      this.statusToast =
        this.levelConfig.plungerCount === 2
          ? `${this.levelConfig.name}: Activate the 2 magnetic plungers in order!`
          : this.level >= 3
            ? `${this.levelConfig.name}: Synchronize all 4 plungers across the 8-pulse grand escapement!`
            : `${this.levelConfig.name}: Match the ${this.levelConfig.pinLockGoal}-pulse sequence & dodge hazards!`;
      this.toastTimer = 4.0;

      this.clockwork = new Horology.ClockworkEnvironment({
        cx,
        cy,
        radius: 262,
        level: this.level,
      });

      this.particles = new Horology.AmbientParticles({
        width: context.width,
        height: context.height,
        count: 26,
      });

      this.pulseEffects = new Horology.PulseEffects();
      this.chamberKick = 0;
      this.gravitySway = 0;
      this.chamberPlatforms = new Horology.ChamberPlatforms(cx, cy, 228);
      this.player = new Horology.PlayerBot({
        x: cx,
        y: cy + 122,
        cx,
        cy,
        chamberRadius: 228,
        radius: 16,
      });

      this.bgGears = [
        new Horology.Gear({
          x: 112,
          y: 632,
          radius: 76,
          teeth: 16,
          speed: 0.16,
          fillColor: P.blushPink,
          rimColor: P.blushDeep,
          jewelColor: P.goldDark,
          alpha: 0.28,
        }),
        new Horology.Gear({
          x: context.width - 112,
          y: 632,
          radius: 76,
          teeth: 16,
          speed: -0.16,
          fillColor: P.mintGreen,
          rimColor: P.mintDeep,
          jewelColor: P.lavenderDeep,
          alpha: 0.28,
        }),
      ];

      // Build MagneticPlunger nodes based on level config:
      // 2 opposite nodes (Level 1), 3 radial nodes (Level 2), 4 diagonal nodes (Level 3)
      const plungerCount = this.levelConfig.plungerCount || 3;
      this.sequenceEngine = new Horology.SequenceEngine({
        nodeCount: plungerCount,
        mistakesPerLife: 3,
      });

      this.selectedPlungerIndex = 0;
      this.plungers = [];
      for (let index = 0; index < plungerCount; index += 1) {
        const cfg = PLUNGER_COLORS[index];
        let angle;
        if (plungerCount === 2) {
          angle = index === 0 ? Math.PI : 0;
        } else if (plungerCount === 4) {
          angle = -Math.PI * 0.75 + index * (Math.PI * 0.5);
        } else {
          angle = -Math.PI * 0.5 + ((index - 1) * Math.PI * 2) / 3;
        }
        this.plungers.push(
          new Horology.MagneticPlunger({
            index,
            label: cfg.name,
            fill: cfg.fill,
            border: cfg.border,
            key: cfg.key,
            keyLabel: cfg.keyLabel,
            cx,
            cy,
            angle,
            orbitRadius: 172,
            hitRadius: 44,
          })
        );
      }

      this._generateSequence();
      this._buildPinLocks(cx, cy);
      this._buildMainsprings(cx, cy);
      this._buildObstacles(cx, cy);

      if (this.levelConfig.tutorialEnabled) {
        this.tutorial = new Horology.TutorialGuide({
          width: context.width,
          height: context.height,
          onSkip: () => {
            this.statusToast = 'Tutorial skipped—pulse [1] then [2] to unlock both pin-locks!';
            this.toastTimer = 2.5;
          },
        });
      } else {
        this.tutorial = null;
      }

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
          context.stateManager.change('paused', { level: this.level });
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
      const nodeCount = this.levelConfig ? this.levelConfig.plungerCount || 3 : 3;
      this.sequence = this.sequenceEngine.generate(this.level, length, nodeCount);
      this.sequenceIndex = 0;
    }

    /**
     * Instantiates mechanical PinLock objects fanned neatly along each
     * corresponding plunger's radial sector.
     * @param {number} cx
     * @param {number} cy
     * @private
     */
    _buildPinLocks(cx, cy) {
      const cfg = this.levelConfig || Horology.getLevelConfig(this.level);
      const groups = [];
      for (let i = 0; i < this.plungers.length; i += 1) {
        groups.push([]);
      }
      for (let i = 0; i < this.sequence.length; i += 1) {
        groups[this.sequence[i]].push(i);
      }

      // When pinLockCount matches plungerCount (e.g. 3 nodes -> 3 corresponding pin-locks),
      // connect one multi-stage PinLock directly to each plunger.
      if (cfg.pinLockCount && cfg.pinLockCount === this.plungers.length) {
        this.pinLocks = [];
        this.stepPinLocks = new Array(this.sequence.length);
        for (let pIndex = 0; pIndex < this.plungers.length; pIndex += 1) {
          const plunger = this.plungers[pIndex];
          const stepIndices = groups[pIndex].length > 0 ? groups[pIndex] : [pIndex];
          const lock = new Horology.PinLock({
            stepIndex: stepIndices[0],
            stepIndices,
            plunger,
            cx,
            cy,
            angle: plunger.angle,
            radius: 96,
          });
          this.pinLocks.push(lock);
          for (let k = 0; k < groups[pIndex].length; k += 1) {
            this.stepPinLocks[groups[pIndex][k]] = lock;
          }
        }
        return;
      }

      this.pinLocks = new Array(this.sequence.length);
      this.stepPinLocks = this.pinLocks;
      for (let pIndex = 0; pIndex < groups.length; pIndex += 1) {
        const stepIndices = groups[pIndex];
        const plunger = this.plungers[pIndex];
        const count = stepIndices.length;
        for (let slot = 0; slot < count; slot += 1) {
          const stepIndex = stepIndices[slot];
          const fanOffset = (slot - (count - 1) * 0.5) * 0.34;
          this.pinLocks[stepIndex] = new Horology.PinLock({
            stepIndex,
            plunger,
            cx,
            cy,
            angle: plunger.angle + fanOffset,
            radius: 96,
          });
        }
      }
    }

    /**
     * Returns the number of unlocked PinLock mechanisms.
     * @returns {number}
     * @private
     */
    _getUnlockedPinLockCount() {
      let count = 0;
      for (let i = 0; i < this.pinLocks.length; i += 1) {
        if (this.pinLocks[i] && this.pinLocks[i].unlocked) {
          count += 1;
        }
      }
      return count;
    }

    /**
     * Computes 1-3 star rating based on mistake count and remaining lives.
     * Completing a level always earns at least 1 star (bonuses are optional).
     * @returns {number}
     * @private
     */
    _computeStars() {
      if (this.mistakeCount === 0 && this.integrity === 3) {
        return 3;
      }
      if (this.mistakeCount <= 2 && this.integrity >= 2) {
        return 2;
      }
      return 1;
    }

    /**
     * Instantiates slipping mainspring coil hazards for Levels 2 and 3.
     * Level 1 keeps zero active hazards.
     * @param {number} cx
     * @param {number} cy
     * @private
     */
    _buildMainsprings(cx, cy) {
      const cfg = this.levelConfig || Horology.getLevelConfig(this.level);
      this.mainsprings = [];
      if (cfg.hasMainspringHazard === false) {
        return;
      }

      // 1. Curved perimeter coil sweeping along lower arc
      this.mainsprings.push(
        new Horology.MainspringHazard({
          pathType: 'curved',
          cx,
          cy,
          baseAngle: Math.PI * 0.5,
          span: this.level >= 3 ? 0.62 : 0.72,
          coilLength: 0.4,
          orbitRadius: 204,
          cycleDuration: this.level === 2 ? 5.2 : 4.8,
          phaseOffset: 0,
        })
      );

      // 2. Horizontal sliding coil across upper chamber
      this.mainsprings.push(
        new Horology.MainspringHazard({
          pathType: 'horizontal',
          cx,
          cy,
          offsetX: 0,
          offsetY: this.level >= 3 ? -140 : -124,
          span: this.level >= 3 ? 68 : 78,
          coilLength: 56,
          cycleDuration: this.level === 2 ? 4.8 : 4.6,
          phaseOffset: 0.48,
        })
      );

      // Level 3 adds a vertical sliding coil along the left-outer corridor with generous room
      if (this.level >= 3) {
        this.mainsprings.push(
          new Horology.MainspringHazard({
            pathType: 'vertical',
            cx,
            cy,
            offsetX: -132,
            offsetY: 0,
            span: 52,
            coilLength: 48,
            cycleDuration: 5.0,
            phaseOffset: 0.25,
          })
        );
      }
    }

    /**
     * Builds dynamic hazardous obstacles (moving gear barriers, rotating arms,
     * and gravity-responsive blocks) for Levels 2 and 3.
     * @param {number} cx
     * @param {number} cy
     * @private
     */
    _buildObstacles(cx, cy) {
      this.obstacles = [];
      if (this.level < 2) {
        return;
      }

      if (this.level === 2) {
        this.obstacles.push(
          new Horology.MovingGearBarrier({
            x1: cx - 108,
            y1: cy + 52,
            x2: cx + 108,
            y2: cy + 52,
            radius: 17,
            speed: 1.25,
            phase: 0,
          })
        );

        this.obstacles.push(
          new Horology.RotatingMechanicalArm({
            pivotX: cx + 92,
            pivotY: cy - 36,
            length: 52,
            angularSpeed: 1.25,
            angle: -Math.PI * 0.5,
          })
        );

        this.obstacles.push(
          new Horology.GravityObstacleBlock({
            x: cx - 96,
            y: cy - 58,
            minX: cx - 122,
            maxX: cx - 70,
            minY: cy - 78,
            maxY: cy + 16,
            radius: 13,
          })
        );
        return;
      }

      // Level 3: Twin moving gear barriers + twin counter-rotating arms + gravity block
      this.obstacles.push(
        new Horology.MovingGearBarrier({
          x1: cx - 88,
          y1: cy + 78,
          x2: cx + 88,
          y2: cy + 78,
          radius: 16,
          speed: 1.25,
          phase: 0,
        }),
        new Horology.MovingGearBarrier({
          x1: cx - 88,
          y1: cy - 78,
          x2: cx + 88,
          y2: cy - 78,
          radius: 16,
          speed: 1.25,
          phase: Math.PI,
        }),
        new Horology.RotatingMechanicalArm({
          pivotX: cx + 98,
          pivotY: cy,
          length: 44,
          angularSpeed: 1.18,
          angle: -Math.PI * 0.5,
        }),
        new Horology.RotatingMechanicalArm({
          pivotX: cx - 98,
          pivotY: cy,
          length: 44,
          angularSpeed: -1.18,
          angle: Math.PI * 0.5,
        }),
        new Horology.GravityObstacleBlock({
          x: cx,
          y: cy - 110,
          minX: cx - 28,
          maxX: cx + 28,
          minY: cy - 130,
          maxY: cy - 90,
          radius: 12,
        })
      );
    }

    /**
     * Applies single-heart life loss, visual/audio damage feedback, and transitions
     * to Game Over if all three hearts are depleted (without erasing saved progression).
     * @param {Object} context
     * @param {string} reason
     * @param {Object} [sourcePos]
     * @private
     */
    _triggerLifeLoss(context, reason, sourcePos) {
      this.integrity = Math.max(0, this.integrity - 1);
      this.damageFlash = 1.0;
      this.chamberKick = 1.0;
      if (this.pulseEffects && sourcePos) {
        this.pulseEffects.spawnRing(sourcePos.x, sourcePos.y, 72, Horology.PALETTE.blushDeep, 0.55);
        this.pulseEffects.spawnCallout(sourcePos.x, sourcePos.y - 34, '-1 ♥', '#a94b63');
      }
      if (this.particles && sourcePos) {
        this.particles.emitBurst(sourcePos.x, sourcePos.y, Horology.PALETTE.blushDeep, 12);
      }
      if (Horology.Sound) {
        Horology.Sound.playHazard();
      }
      this.statusToast = reason;
      this.toastTimer = 2.4;
      if (this.integrity <= 0) {
        context.stateManager.change('game-over', {
          level: this.level,
          score: this.score,
          activatedLocks: this._getUnlockedPinLockCount(),
          totalLocks: this.pinLocks.length,
          successfulActivations: this.successfulActivations,
          sequenceLength: this.sequence.length,
          mistakes: this.mistakeCount,
        });
      }
    }

    /**
     * Applies fair single-life hazard damage with an invulnerability window.
     * @param {Object} context
     * @param {string} reason
     * @param {Object} [sourcePos]
     * @private
     */
    _handleHazardContact(context, reason, sourcePos) {
      if (this.player && this.player.isInvulnerable()) {
        return;
      }
      if (this.player) {
        this.player.triggerInvulnerability(1.6);
      }
      this.mistakeCount += 1;
      this.pulseActionTimer = this.pulseActionMax;
      this._triggerLifeLoss(context, reason, sourcePos);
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

      this.selectedPlungerIndex = index;
      plunger.activate();
      if (Horology.Sound && Horology.Sound.playMagneticPulse) {
        Horology.Sound.playMagneticPulse(index);
      }

      const cfg = this.levelConfig || Horology.getLevelConfig(this.level);

      // Check hazard overlap only when slipping mainspring hazards are active on this level
      if (cfg.hasMainspringHazard !== false && this.mainsprings.length > 0) {
        for (let i = 0; i < this.mainsprings.length; i += 1) {
          if (this.mainsprings[i].intersectsCircle(plunger.x, plunger.y, 24)) {
            this._handleHazardContact(context, 'Mainspring coil slipped against the plunger!', plunger);
            return;
          }
        }
      }

      const result = this.sequenceEngine.evaluate(index);
      if (result.correct) {
        const lock = this.stepPinLocks[result.stepIndex] || this.pinLocks[result.stepIndex];
        const newlyUnlocked = lock ? lock.unlockStep(result.stepIndex) : false;

        this.sequenceIndex = this.sequenceEngine.currentIndex;
        let gravEvent = null;
        let timingResult = null;
        if (newlyUnlocked) {
          this.successfulActivations += 1;
          timingResult = this.pulseEffects ? this.pulseEffects.evaluateRhythm(this.level) : null;
          if (timingResult && timingResult.bonus > 0) {
            this.timingBonusTotal += timingResult.bonus;
            if (timingResult.grade === 'perfect') this.perfectHits += 1;
            else if (timingResult.grade === 'good') this.goodHits += 1;
            this.lastRhythmGrade = timingResult.grade === 'perfect' ? `PERFECT! +${timingResult.bonus}` : `GOOD! +${timingResult.bonus}`;
            this.lastRhythmTimer = 1.4;
          }
          this.score += result.scoreDelta + (timingResult ? timingResult.bonus : 0);
          this.pulseActionSerial += 1;
          gravEvent = this.gravityEngine.registerValidPulse(this.pulseActionSerial);
        }
        this.pulseActionTimer = this.pulseActionMax;
        this.chamberKick = 0.7;

        if (this.pulseEffects) {
          this.pulseEffects.emitActivation(plunger, lock, true, timingResult);
        }
        if (this.tutorial && this.tutorial.active) {
          this.tutorial.notifyPulseSuccess();
        }
        if (this.particles) {
          this.particles.emitBurst(plunger.x, plunger.y, plunger.fill, 14);
          if (lock) {
            this.particles.emitBurst(lock.x, lock.y, Horology.PALETTE.mintGreen, 10);
          }
        }
        const unlockedCount = this._getUnlockedPinLockCount();
        if (gravEvent && gravEvent.rotated) {
          this.gravitySway = 1;
          this.repositionBannerTimer = 3.0;
          this.repositionDirectionLabel = gravEvent.direction.label;
          if (this.pulseEffects) {
            this.pulseEffects.emitGravityShift(
              plunger.cx,
              plunger.cy,
              this.gravityEngine.targetAngle,
              gravEvent.direction.label
            );
          }
          if (this.particles && this.player) {
            this.particles.emitBurst(this.player.x, this.player.y, Horology.PALETTE.lavender, 14);
          }
          if (Horology.Sound) {
            Horology.Sound.playGravityShift();
          }
          this.statusToast = `Gravity rotated 90° clockwise → ${gravEvent.direction.label}!`;
          this.toastTimer = 2.6;
        } else {
          this.statusToast =
            result.streak >= 2
              ? `Pulse ${this.successfulActivations}/${this.sequence.length} synced! (${result.streak}x streak)`
              : `Pin-lock ${unlockedCount}/${this.pinLocks.length} unlocked!`;
          this.toastTimer = 1.8;
        }

        if (result.complete) {
          const flawlessBonus = this.mistakeCount === 0 ? 150 * this.level : 0;
          this.flawlessBonus = flawlessBonus;
          const baseScore = this.score;
          this.score += flawlessBonus;
          const stars = this._computeStars();

          if (Horology.Sound) {
            Horology.Sound.playComplete();
          }
          Horology.Progression.markCompleted(this.level, this.score, stars);
          context.stateManager.change('level-complete', {
            level: this.level,
            score: this.score,
            baseScore,
            flawlessBonus,
            activatedLocks: unlockedCount,
            totalLocks: this.pinLocks.length,
            successfulActivations: this.successfulActivations,
            timingBonusTotal: this.timingBonusTotal,
            perfectHits: this.perfectHits,
            goodHits: this.goodHits,
            mistakes: this.mistakeCount,
            stars,
          });
        } else if (Horology.Sound) {
          Horology.Sound.playPinLock(index);
        }
      } else {
        this.mistakeCount += 1;
        this.score = Math.max(0, this.score + result.scoreDelta);
        this.pulseActionTimer = Math.max(1.2, this.pulseActionTimer - result.timerPenalty);
        this.chamberKick = 0.8;
        if (this.pulseEffects) {
          this.pulseEffects.emitActivation(plunger, null, false);
        }
        if (Horology.Sound) {
          Horology.Sound.playHazard();
        }

        const expectedCfg = PLUNGER_COLORS[result.expectedNode] || PLUNGER_COLORS[0];
        if (result.lifeLost) {
          this._triggerLifeLoss(
            context,
            `3 mistakes reached (-1 heart). Next: [${expectedCfg.keyLabel}] ${expectedCfg.name}!`,
            plunger
          );
        } else {
          this.statusToast = `Almost! Try [${expectedCfg.keyLabel}] ${expectedCfg.name} next (Mistake ${result.mistakesInBuffer}/${result.mistakesPerLife})`;
          this.toastTimer = 2.4;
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
      if (input.wasAnyKeyPressed(['Escape', 'KeyP'])) {
        if (Horology.Sound) {
          Horology.Sound.playClick();
        }
        context.stateManager.change('paused', { level: this.level });
        return;
      }
      if (input.wasKeyPressed('KeyR')) {
        context.stateManager.transitionTo('playing', { level: this.level });
        return;
      }
      if (input.wasKeyPressed('KeyM') && Horology.Sound) {
        Horology.Sound.toggleMute();
      }

      this.time += dt;

      if (this.toastTimer > 0) {
        this.toastTimer = Math.max(0, this.toastTimer - dt);
      }
      if (this.introTimer > 0) {
        this.introTimer = Math.max(0, this.introTimer - dt);
      }
      if (this.repositionBannerTimer > 0) {
        this.repositionBannerTimer = Math.max(0, this.repositionBannerTimer - dt);
      }
      if (this.lastRhythmTimer > 0) {
        this.lastRhythmTimer = Math.max(0, this.lastRhythmTimer - dt);
      }
      if (this.damageFlash > 0) {
        this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
      }

      if (this.hud) {
        this.hud.update(dt, context);
      }

      // Pause pulse-action countdown while tutorial is active so new players are never rushed
      const tutorialActive = Boolean(this.tutorial && this.tutorial.active);
      if (!tutorialActive) {
        this.pulseActionTimer -= dt;
      } else {
        this.pulseActionTimer = this.pulseActionMax;
      }
      if (this.pulseActionTimer <= 0) {
        this.pulseActionTimer = this.pulseActionMax;
        this.mistakeCount += 1;
        this._triggerLifeLoss(
          context,
          'Pulse window expired! (-1 heart)',
          this.player || { x: context.width * 0.5, y: context.height * 0.5 }
        );
        if (this.integrity <= 0) {
          return;
        }
      }

      if (this.clockwork) {
        this.clockwork.update(dt, context);
        if (Horology.Sound && Horology.Sound.playGearTick) {
          Horology.Sound.playGearTick(dt);
        }
      }
      if (this.particles) {
        this.particles.update(dt);
      }
      if (this.pulseEffects) {
        this.pulseEffects.update(dt);
      }
      this.chamberKick = Math.max(0, this.chamberKick - dt * 6);
      this.gravitySway = Math.max(0, this.gravitySway - dt * 1.4);
      for (let i = 0; i < this.bgGears.length; i += 1) {
        this.bgGears[i].update(dt, context);
      }

      const cfg = this.levelConfig || Horology.getLevelConfig(this.level);

      // Update discrete 4-direction gravity engine (steady down in Level 1; rotates 90 deg CW every 5th valid pulse in Levels 2-3)
      if (this.gravityEngine) {
        this.gravityEngine.update(dt);
        this.gravityAngle = this.gravityEngine.visualAngle;
      }

      // Update slipping mainspring coil hazards & check fair player collision
      if (cfg.hasMainspringHazard !== false) {
        for (let i = 0; i < this.mainsprings.length; i += 1) {
          const coil = this.mainsprings[i];
          coil.update(dt, context);
          if (this.player && coil.intersectsCircle(this.player.x, this.player.y, this.player.radius - 2)) {
            this._handleHazardContact(
              context,
              'Contact with slipping mainspring! Shield active briefly.',
              { x: this.player.x, y: this.player.y }
            );
            if (this.integrity <= 0) {
              return;
            }
          }
        }
      }

      // Update PlayerBot movement & run 4-direction GravityPhysics for player + movable counterweights
      const gDir = this.gravityEngine.getDirection();
      const gVec = this.gravityEngine.getVector();

      // Update dynamic mechanical obstacles (gear barriers, rotating arms, gravity blocks)
      for (let i = 0; i < this.obstacles.length; i += 1) {
        const obs = this.obstacles[i];
        obs.update(dt, gVec);
        if (this.player && obs.intersectsCircle(this.player.x, this.player.y, this.player.radius - 2)) {
          this._handleHazardContact(
            context,
            'Struck by mechanical obstacle! Brief shield active.',
            { x: this.player.x, y: this.player.y }
          );
          if (this.integrity <= 0) {
            return;
          }
        }
      }
      if (this.chamberPlatforms) {
        this.chamberPlatforms.clearSupportFlags();
      }
      if (this.player) {
        this.player.update(dt, context, gDir, true);
        if (this.chamberPlatforms && this.gravityPhysics) {
          this.gravityPhysics.stepBody(this.player, dt, gVec, this.chamberPlatforms, {
            restitution: 0.05,
            highlightPlatform: true,
          });
        }
      }
      if (this.chamberPlatforms && this.gravityPhysics) {
        const weights = this.chamberPlatforms.counterweights;
        for (let i = 0; i < weights.length; i += 1) {
          const w = weights[i];
          this.gravityPhysics.stepBody(w, dt, gVec, this.chamberPlatforms, {
            restitution: w.restitution,
            highlightPlatform: false,
          });
          w.spin += (w.vx + w.vy) * dt * 0.08;
          if (this.player) {
            this.gravityPhysics.resolveDynamicPair(this.player, w);
          }
        }
        if (weights.length >= 2) {
          this.gravityPhysics.resolveDynamicPair(weights[0], weights[1]);
        }
      }

      // Optional keyboard plunger cycling (Q/E) alongside mouse-based selection
      if (input.wasKeyPressed('KeyQ')) {
        this.selectedPlungerIndex =
          (this.selectedPlungerIndex + this.plungers.length - 1) % this.plungers.length;
        if (Horology.Sound) {
          Horology.Sound.playClick();
        }
      } else if (input.wasKeyPressed('KeyE')) {
        this.selectedPlungerIndex =
          (this.selectedPlungerIndex + 1) % this.plungers.length;
        if (Horology.Sound) {
          Horology.Sound.playClick();
        }
      }

      // Update tutorial guide (if active) before handling plunger firing
      const tutorialBlocking =
        this.tutorial && this.tutorial.active && this.tutorial.isBlockingGameplayInput();

      // Update plunger animations, mouse-based selection, and triggers
      const expectedIndex = this.sequence[this.sequenceIndex];
      let anyHovered = false;
      for (let i = 0; i < this.plungers.length; i += 1) {
        const plunger = this.plungers[i];
        const interaction = plunger.update(dt, context);

        if (interaction.hovered) {
          anyHovered = true;
          this.selectedPlungerIndex = i;
        }

        if (!tutorialBlocking && (input.wasKeyPressed(plunger.key) || interaction.clicked)) {
          this._triggerPlunger(i, context);
        }
      }

      // If no plunger is hovered by the mouse, let walking near a plunger select it too
      if (!anyHovered && this.player) {
        for (let i = 0; i < this.plungers.length; i += 1) {
          const plunger = this.plungers[i];
          const dx = this.player.x - plunger.x;
          const dy = this.player.y - plunger.y;
          if (dx * dx + dy * dy <= 54 * 54) {
            this.selectedPlungerIndex = i;
            break;
          }
        }
      }

      for (let i = 0; i < this.plungers.length; i += 1) {
        this.plungers[i].selected = i === this.selectedPlungerIndex;
        this.plungers[i].isNextTarget = i === expectedIndex;
      }

      // Update pin-locks
      const activeLock = this.stepPinLocks[this.sequenceIndex] || null;
      for (let i = 0; i < this.pinLocks.length; i += 1) {
        const lock = this.pinLocks[i];
        lock.isCurrentTarget = lock === activeLock;
        lock.update(dt, context);
      }

      let tutorialConsumedInput = false;
      if (this.tutorial && this.tutorial.active) {
        tutorialConsumedInput = this.tutorial.update(dt, context, {
          plungers: this.plungers,
          pinLocks: this.pinLocks,
          selectedPlungerIndex: this.selectedPlungerIndex,
          targetPlunger: this.plungers[expectedIndex] || null,
        });
      }

      if (!tutorialBlocking && !tutorialConsumedInput && input.wasKeyPressed('Space')) {
        this._triggerPlunger(this.selectedPlungerIndex, context);
      }
    }

    /**
     * Renders the pocketwatch chamber, HUD, plungers, pin-locks, and mainspring hazard.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const { drawPastelBackdrop } = Horology.Draw;

      const w = context.width;
      const h = context.height;
      const cx = w * 0.5;
      const cy = h * 0.5 + 24;
      const watchRadius = 262;

      drawPastelBackdrop(ctx, w, h, this.time);

      for (let i = 0; i < this.bgGears.length; i += 1) {
        this.bgGears[i].render(ctx);
      }
      if (this.particles) {
        this.particles.render(ctx);
      }

      ctx.save();
      if (this.chamberKick > 0.01) {
        const kickOffset = Math.sin(this.chamberKick * Math.PI * 3) * this.chamberKick * 3.2;
        ctx.translate(kickOffset, kickOffset * 0.5);
      }
      if (this.gravitySway > 0.01) {
        const tilt = Math.sin(this.gravitySway * Math.PI * 2.5) * this.gravitySway * 0.018;
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.translate(-cx, -cy);
      }
      if (this.clockwork) {
        this.clockwork.renderCaseAndPlates(ctx);
      }

      const cfg = this.levelConfig || Horology.getLevelConfig(this.level);

      // Slipping mainspring coil hazards clipped to interior dial (hidden on Level 1)
      if (cfg.hasMainspringHazard !== false && this.mainsprings.length > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, watchRadius - 30, 0, Math.PI * 2);
        ctx.clip();
        for (let i = 0; i < this.mainsprings.length; i += 1) {
          this.mainsprings[i].render(ctx);
        }
        ctx.restore();
      }

      // Rhythm ring & target sequence cues behind plungers/locks
      if (this.pulseEffects) {
        this.pulseEffects.renderBackdropCues(ctx, {
          cx,
          cy,
          targetPlunger: this.plungers[this.sequence[this.sequenceIndex]] || null,
          nextPlunger: this.plungers[this.sequence[this.sequenceIndex + 1]] || null,
          targetLock: this.stepPinLocks[this.sequenceIndex] || this.pinLocks[this.sequenceIndex] || null,
          pulseTimer: this.pulseActionTimer,
          pulseMax: this.pulseActionMax,
          level: this.level,
        });
      }

      // Solid platforms and movable balance counterweights
      if (this.chamberPlatforms) {
        this.chamberPlatforms.render(ctx);
      }

      // Dynamic hazardous obstacles (gear barriers, rotating arms, gravity blocks)
      for (let i = 0; i < this.obstacles.length; i += 1) {
        this.obstacles[i].render(ctx);
      }

      // Central gravity compass & solenoid core
      this._renderGravityCore(ctx, cx, cy);

      // Mechanical pin-locks connected to plungers
      for (let i = 0; i < this.pinLocks.length; i += 1) {
        this.pinLocks[i].render(ctx);
      }

      // Magnetic plungers
      for (let i = 0; i < this.plungers.length; i += 1) {
        this.plungers[i].render(ctx);
      }

      // Mechanical player character
      if (this.player) {
        this.player.render(ctx, this.gravityAngle);
      }

      // Foreground pulse rings, travelling energy bolts & callouts
      if (this.pulseEffects) {
        this.pulseEffects.renderForegroundEffects(ctx);
      }

      ctx.restore();

      // Subtle pastel-rose edge flash on heart loss
      if (this.damageFlash > 0.01) {
        const P = Horology.PALETTE;
        ctx.save();
        const dmgGrad = ctx.createRadialGradient(
          w * 0.5,
          h * 0.5,
          watchRadius * 0.65,
          w * 0.5,
          h * 0.5,
          w * 0.62
        );
        dmgGrad.addColorStop(0, 'rgba(225, 134, 155, 0)');
        dmgGrad.addColorStop(1, `rgba(225, 134, 155, ${(this.damageFlash * 0.34).toFixed(3)})`);
        ctx.fillStyle = dmgGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.beginPath();
        ctx.arc(cx, cy, watchRadius - 4, 0, Math.PI * 2);
        ctx.strokeStyle = P.blushDeep;
        ctx.globalAlpha = this.damageFlash * 0.65;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      // Complete Game HUD
      if (this.hud) {
        this.hud.render(ctx, context, {
          level: this.level,
          levelName: cfg.name,
          score: this.score,
          activatedCount: this.successfulActivations,
          remainingCount: Math.max(0, this.sequence.length - this.successfulActivations),
          totalCount: this.sequence.length,
          sequence: this.sequence,
          sequenceIndex: this.sequenceIndex,
          expectedPlungerIndex: this.sequence[this.sequenceIndex] || 0,
          plungerColors: PLUNGER_COLORS,
          lives: this.integrity,
          maxLives: this.maxLives,
          damageFlash: this.damageFlash,
          time: this.time,
          gravityAngle: this.gravityAngle,
          gravityDirection: this.gravityEngine ? this.gravityEngine.getDirection() : null,
          gravityPulsesCounted: this.gravityEngine ? this.gravityEngine.validPulseCounter : 0,
          gravityPulsesRemaining: this.gravityEngine ? this.gravityEngine.getPulsesRemaining() : 0,
          gravityPulsesPerRotation: this.gravityEngine ? this.gravityEngine.pulsesPerRotation : 5,
          gravityRotationEnabled: this.gravityEngine ? this.gravityEngine.rotationEnabled : false,
          pulseTimer: this.pulseActionTimer,
          pulseMaxTime: this.pulseActionMax,
          mistakesInBuffer: this.sequenceEngine.mistakes,
          mistakesPerLife: this.sequenceEngine.mistakesPerLife,
          totalMistakes: this.mistakeCount,
          successfulActivations: this.successfulActivations,
          shieldTimer: this.player ? this.player.invulnerableTimer : 0,
          rhythmState: this.pulseEffects ? this.pulseEffects.getRhythmState(this.level) : null,
          rhythmFeedback: this.lastRhythmTimer > 0 ? this.lastRhythmGrade : '',
          timingBonusTotal: this.timingBonusTotal,
          flawlessEligible: this.mistakeCount === 0,
          streak: this.sequenceEngine.streak,
          statusToast: this.tutorial && this.tutorial.active ? '' : this.statusToast,
          toastTimer: this.toastTimer,
        });
      }

      if (this.tutorial && this.tutorial.active) {
        this.tutorial.render(ctx, {
          plungers: this.plungers,
          pinLocks: this.pinLocks,
          selectedPlungerIndex: this.selectedPlungerIndex,
          targetPlunger: this.plungers[this.sequence[this.sequenceIndex]] || null,
        });
      }

      // Level 2+ introductory explanation & gravity-shift repositioning banner
      this._renderLevelBanner(ctx, context);
    }

    /**
     * Renders non-blocking Level 2/3 introductory explanation or repositioning prompt.
     * @private
     */
    _renderLevelBanner(ctx, context) {
      if (this.tutorial && this.tutorial.active) {
        return;
      }
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;

      if (this.repositionBannerTimer > 0) {
        const alpha = Math.min(1, this.repositionBannerTimer);
        ctx.save();
        ctx.globalAlpha = alpha;
        traceRoundedRect(ctx, cx - 255, 80, 510, 34, 14);
        ctx.fillStyle = P.lavender;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = P.lavenderDeep;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = P.warmInk;
        ctx.font = `700 13px ${FONTS.ui}`;
        ctx.fillText(
          `Gravity shifted → ${this.repositionDirectionLabel}! Reposition on the new floor & dodge hazards.`,
          cx,
          97
        );
        ctx.restore();
        return;
      }

      if (this.introTimer > 0 && this.level >= 2) {
        const alpha = Math.min(1, this.introTimer * 1.2);
        const bannerW = this.level >= 3 ? 640 : 570;
        const bannerH = this.level >= 3 ? 48 : 42;
        ctx.save();
        ctx.globalAlpha = alpha;
        traceRoundedRect(ctx, cx - bannerW * 0.5, 80, bannerW, bannerH, 15);
        ctx.fillStyle = P.ivory;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = this.level >= 3 ? P.lavenderDeep : P.softGold;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = P.warmInk;
        if (this.level >= 3) {
          ctx.font = `700 12.5px ${FONTS.ui}`;
          ctx.fillText(
            'Level 3: Activate 4 Plungers ([1]–[4]) in 8-step order • Watch ! hazard warnings!',
            cx,
            96
          );
          ctx.fillStyle = P.warmInkSoft;
          ctx.font = `600 11.5px ${FONTS.ui}`;
          ctx.fillText(
            'Gravity shifts 90° clockwise every 5 valid pulses — use corridors to reposition safely.',
            cx,
            114
          );
        } else {
          ctx.font = `700 12.5px ${FONTS.ui}`;
          ctx.fillText(
            'Level 2: Gravity rotates 90° clockwise every 5 pulses. Watch for ! hazard warnings!',
            cx,
            101
          );
        }
        ctx.restore();
      }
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

      // Clockwise rotation countdown ring & orbiting arrow on center Gravity Core
      if (this.gravityEngine && this.gravityEngine.rotationEnabled) {
        const rem = this.gravityEngine.getPulsesRemaining();
        const spin = (this.time * (rem === 1 ? 2.4 : 1.0)) % (Math.PI * 2);
        const arcEnd = spin + Math.PI * 0.55;
        ctx.beginPath();
        ctx.arc(cx, cy, 48, spin, arcEnd);
        ctx.strokeStyle = rem === 1 ? P.butterDeep : 'rgba(178, 163, 218, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.stroke();

        const ax = cx + Math.cos(arcEnd) * 48;
        const ay = cy + Math.sin(arcEnd) * 48;
        const tan = arcEnd + Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(ax + Math.cos(tan) * 5.5, ay + Math.sin(tan) * 5.5);
        ctx.lineTo(ax - Math.cos(tan - 0.6) * 6, ay - Math.sin(tan - 0.6) * 6);
        ctx.lineTo(ax - Math.cos(tan + 0.6) * 6, ay - Math.sin(tan + 0.6) * 6);
        ctx.closePath();
        ctx.fillStyle = rem === 1 ? P.butterDeep : P.lavenderDeep;
        ctx.fill();
      }

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GRAVITY', cx, cy - 3);
      ctx.restore();
    }
  }

  Horology.PlayingState = PlayingState;
})(window);
