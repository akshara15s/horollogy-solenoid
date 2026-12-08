/**
 * @fileoverview Overlay game states rendered above the frozen chamber:
 * paused, game-over, and level-complete.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Shared pastel modal card renderer for overlay states.
   */
  class BaseOverlayState {
    /**
     * @param {Object} config
     * @param {string} config.eyebrow
     * @param {string} config.title
     * @param {string} config.accentColor
     */
    constructor(config) {
      this.backdropStateName = 'playing';
      this.eyebrow = config.eyebrow;
      this.title = config.title;
      this.accentColor = config.accentColor;
      this.subtitle = '';
      this.buttons = [];
      this.payload = {};
    }

    /**
     * Updates overlay buttons.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].update(dt, context);
      }
    }

    /**
     * Renders translucent cream scrim, centered watchmaker card, and action buttons.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;

      ctx.save();
      ctx.fillStyle = 'rgba(252, 247, 238, 0.72)';
      ctx.fillRect(0, 0, context.width, context.height);

      const cardW = this.cardWidth || 480;
      const cardH = this.cardHeight || 310;
      const cardX = cx - cardW * 0.5;
      const cardY = cy - cardH * 0.5;

      traceRoundedRect(ctx, cardX, cardY + 6, cardW, cardH, 28);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Accent header band
      traceRoundedRect(ctx, cardX + 18, cardY + 18, cardW - 36, 12, 6);
      ctx.fillStyle = this.accentColor;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 13px ${FONTS.mono}`;
      ctx.fillText(this.eyebrow, cx, cardY + 58);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 34px ${FONTS.display}`;
      ctx.fillText(this.title, cx, cardY + 102);

      if (this.subtitle) {
        ctx.fillStyle = P.warmInkSoft;
        ctx.font = `600 16px ${FONTS.ui}`;
        ctx.fillText(this.subtitle, cx, cardY + 148);
      }

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].render(ctx);
      }

      ctx.restore();
    }
  }

  /**
   * Paused state overlay.
   */
  class PausedState extends BaseOverlayState {
    constructor() {
      super({
        eyebrow: 'ESCAPEMENT HALTED • HAZARDS FROZEN',
        title: 'Game Paused',
        accentColor: Horology.PALETTE.lavender,
      });
      this.cardWidth = 600;
      this.cardHeight = 472;
      this.currentLevel = 1;
    }

    /**
     * @param {Object} context
     * @param {Object} [payload]
     */
    enter(context, payload = {}) {
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      if (payload && payload.level) {
        this.currentLevel = payload.level;
      } else {
        const playingState = context.stateManager && context.stateManager.get('playing');
        this.currentLevel = (playingState && playingState.level) || 1;
      }

      const cfg = Horology.getLevelConfig(this.currentLevel);
      this.subtitle = `Level ${this.currentLevel}: ${cfg.name}  •  Press P or Esc to Resume`;

      const sound = Horology.Sound;
      const muted = sound ? sound.isMuted() : false;
      const musicOn = sound && sound.isMusicEnabled ? sound.isMusicEnabled() : true;
      const sfxPct = sound && sound.getSfxVolume ? Math.round(sound.getSfxVolume() * 100) : 85;
      const musicPct = sound && sound.getMusicVolume ? Math.round(sound.getMusicVolume() * 100) : 65;

      const rowAudioY = cy - 42;
      const muteBtn = new Horology.UIButton({
        x: cx - 252,
        y: rowAudioY,
        width: 118,
        height: 36,
        label: muted ? 'Mute: On' : 'Mute: Off',
        variant: muted ? 'blush' : 'mint',
        fontSize: 12.5,
        radius: 11,
        onClick: () => {
          if (sound) {
            const m = sound.toggleMute();
            muteBtn.label = m ? 'Mute: On' : 'Mute: Off';
            muteBtn.variant = m ? 'blush' : 'mint';
          }
        },
      });

      const musicBtn = new Horology.UIButton({
        x: cx - 126,
        y: rowAudioY,
        width: 120,
        height: 36,
        label: musicOn ? 'Music: On' : 'Music: Off',
        variant: musicOn ? 'lavender' : 'cream',
        fontSize: 12.5,
        radius: 11,
        onClick: () => {
          if (sound && sound.toggleMusic) {
            const on = sound.toggleMusic();
            musicBtn.label = on ? 'Music: On' : 'Music: Off';
            musicBtn.variant = on ? 'lavender' : 'cream';
          }
        },
      });

      const sfxVolBtn = new Horology.UIButton({
        x: cx + 2,
        y: rowAudioY,
        width: 120,
        height: 36,
        label: `SFX: ${sfxPct}%`,
        variant: 'cream',
        fontSize: 12.5,
        radius: 11,
        onClick: () => {
          if (sound && sound.setSfxVolume) {
            const cur = sound.getSfxVolume();
            const next = cur >= 0.95 ? 0.25 : Math.round(Math.min(1, cur + 0.25) * 100) / 100;
            sound.setSfxVolume(next);
            sound.playClick();
            sfxVolBtn.label = `SFX: ${Math.round(next * 100)}%`;
          }
        },
      });

      const musicVolBtn = new Horology.UIButton({
        x: cx + 130,
        y: rowAudioY,
        width: 122,
        height: 36,
        label: `BGM: ${musicPct}%`,
        variant: 'cream',
        fontSize: 12.5,
        radius: 11,
        onClick: () => {
          if (sound && sound.setMusicVolume) {
            const cur = sound.getMusicVolume();
            const next = cur >= 0.95 ? 0.25 : Math.round(Math.min(1, cur + 0.25) * 100) / 100;
            sound.setMusicVolume(next);
            sound.playClick();
            musicVolBtn.label = `BGM: ${Math.round(next * 100)}%`;
          }
        },
      });

      const btnRow1Y = cy + 108;
      const btnRow2Y = cy + 166;
      this.buttons = [
        muteBtn,
        musicBtn,
        sfxVolBtn,
        musicVolBtn,
        new Horology.UIButton({
          x: cx - 236,
          y: btnRow1Y,
          width: 226,
          height: 48,
          label: 'Resume',
          variant: 'primary',
          fontSize: 17.5,
          radius: 15,
          onClick: () => context.stateManager.change('playing', { resume: true }),
        }),
        new Horology.UIButton({
          x: cx + 10,
          y: btnRow1Y,
          width: 226,
          height: 48,
          label: 'Restart Level',
          variant: 'blush',
          fontSize: 17.5,
          radius: 15,
          onClick: () =>
            context.stateManager.transitionTo('playing', { level: this.currentLevel }),
        }),
        new Horology.UIButton({
          x: cx - 236,
          y: btnRow2Y,
          width: 226,
          height: 44,
          label: 'Level Select',
          variant: 'lavender',
          fontSize: 16,
          radius: 14,
          onClick: () => context.stateManager.transitionTo('level-select'),
        }),
        new Horology.UIButton({
          x: cx + 10,
          y: btnRow2Y,
          width: 226,
          height: 44,
          label: 'Main Menu',
          variant: 'cream',
          fontSize: 16,
          radius: 14,
          onClick: () => context.stateManager.transitionTo('menu'),
        }),
      ];
    }

    /**
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      super.update(dt, context);
      if (context.input.wasAnyKeyPressed(['Escape', 'KeyP'])) {
        if (Horology.Sound) {
          Horology.Sound.playClick();
        }
        context.stateManager.change('playing', { resume: true });
      }
    }

    /**
     * Renders Audio Settings section label and Controls Reference inside the Pause modal.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      super.render(ctx, context);
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText('AUDIO & VOLUME SETTINGS', cx, cy - 58);

      // Inline Controls Reference Card
      const boxX = cx - 252;
      const boxY = cy + 6;
      const boxW = 504;
      const boxH = 88;
      traceRoundedRect(ctx, boxX, boxY, boxW, boxH, 14);
      ctx.fillStyle = 'rgba(214, 204, 242, 0.24)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.lavenderDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText('CONTROLS REFERENCE', cx, boxY + 17);

      ctx.fillStyle = P.warmInk;
      ctx.font = `600 12.5px ${FONTS.ui}`;
      ctx.fillText(
        'Move: A / D or ← / →   •   Select Plunger: Mouse or Q / E   •   Activate: Space / Click / 1–4',
        cx,
        boxY + 43
      );
      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 12px ${FONTS.ui}`;
      ctx.fillText(
        'Pause / Resume: P or Esc   •   Restart Caliber: R   •   Mute Audio: M',
        cx,
        boxY + 67
      );
      ctx.restore();
    }
  }

  /**
   * Game-over state overlay.
   */
  class GameOverState extends BaseOverlayState {
    constructor() {
      super({
        eyebrow: 'MAINSPRING UNWOUND',
        title: 'Caliber Jammed',
        accentColor: Horology.PALETTE.blushPink,
      });
      this.cardWidth = 540;
      this.cardHeight = 376;
    }

    /**
     * @param {Object} context
     * @param {Object} payload
     */
    enter(context, payload = {}) {
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      const level = payload.level || 1;
      const score = payload.score || 0;
      const activatedLocks = payload.activatedLocks !== undefined ? payload.activatedLocks : 0;
      const totalLocks = payload.totalLocks !== undefined ? payload.totalLocks : 0;
      const mistakes = payload.mistakes !== undefined ? payload.mistakes : 0;
      const cfg = Horology.getLevelConfig(level);
      const prog = Horology.Progression;
      const savedBest = prog && prog.getBestScore ? prog.getBestScore(level) : 0;

      this.payload = {
        level,
        score,
        activatedLocks,
        totalLocks,
        mistakes,
        savedBest,
      };
      this.subtitle = `Level ${level}: ${cfg.name}  •  0 / 3 Hearts Remaining`;
      const btnY = cy + 112;
      this.buttons = [
        new Horology.UIButton({
          x: cx - 238,
          y: btnY,
          width: 152,
          height: 48,
          label: 'Retry Level',
          variant: 'blush',
          fontSize: 16.5,
          radius: 15,
          onClick: () => context.stateManager.transitionTo('playing', { level }),
        }),
        new Horology.UIButton({
          x: cx - 76,
          y: btnY,
          width: 152,
          height: 48,
          label: 'Level Select',
          variant: 'lavender',
          fontSize: 16.5,
          radius: 15,
          onClick: () => context.stateManager.transitionTo('level-select'),
        }),
        new Horology.UIButton({
          x: cx + 86,
          y: btnY,
          width: 152,
          height: 48,
          label: 'Main Menu',
          variant: 'cream',
          fontSize: 16.5,
          radius: 15,
          onClick: () => context.stateManager.transitionTo('menu'),
        }),
      ];
    }

    /**
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      super.update(dt, context);
      if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
        context.stateManager.transitionTo('playing', { level: this.payload.level || 1 });
      } else if (context.input.wasKeyPressed('Escape')) {
        context.stateManager.transitionTo('level-select');
      }
    }

    /**
     * Renders depleted hearts, run telemetry, saved-progress guarantee, and recovery actions.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      super.render(ctx, context);
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      const d = this.payload || {};

      ctx.save();
      // Depleted 3-heart row
      const heartY = cy - 4;
      for (let i = 0; i < 3; i += 1) {
        const hx = cx + (i - 1) * 34;
        ctx.save();
        ctx.translate(hx, heartY);
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.bezierCurveTo(-11, 0, -11, -9, -4.5, -9);
        ctx.bezierCurveTo(-1, -9, 0, -5.5, 0, -4.5);
        ctx.bezierCurveTo(0, -5.5, 1, -9, 4.5, -9);
        ctx.bezierCurveTo(11, -9, 11, 0, 0, 8);
        ctx.closePath();
        ctx.fillStyle = P.creamDeep;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = P.blushDeep;
        ctx.stroke();
        ctx.restore();
      }

      // Run telemetry summary pill
      traceRoundedRect(ctx, cx - 224, cy + 20, 448, 46, 13);
      ctx.fillStyle = 'rgba(246, 202, 211, 0.25)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.blushDeep;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 13px ${FONTS.mono}`;
      ctx.fillText(
        `RUN SCORE: ${d.score || 0}   •   LOCKS: ${d.activatedLocks || 0}/${d.totalLocks || 0}   •   MISTAKES: ${d.mistakes || 0}`,
        cx,
        cy + 43
      );

      // Saved progression guarantee note
      ctx.fillStyle = '#50826d';
      ctx.font = `600 12.5px ${FONTS.ui}`;
      ctx.fillText(
        `Saved best on this caliber: ${d.savedBest || 0}  •  Completed levels & scores preserved.`,
        cx,
        cy + 84
      );
      ctx.restore();
    }
  }

  /**
   * Level-complete state overlay with animated stars, stats breakdown,
   * celebration sparkles, Continue, Replay, and Level Select controls.
   */
  class LevelCompleteState extends BaseOverlayState {
    constructor() {
      super({
        eyebrow: 'PIN-LOCKS SYNCHRONIZED',
        title: 'Caliber Complete!',
        accentColor: Horology.PALETTE.mintGreen,
      });
      this.time = 0;
      this.celebrationParticles = null;
    }

    /**
     * @param {Object} context
     * @param {Object} payload
     */
    enter(context, payload = {}) {
      const P = Horology.PALETTE;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      const level = payload.level || 1;
      const score = payload.score || 0;
      const flawlessBonus = payload.flawlessBonus || 0;
      const activatedLocks = payload.activatedLocks !== undefined ? payload.activatedLocks : 2;
      const totalLocks = payload.totalLocks !== undefined ? payload.totalLocks : 2;
      const mistakes = payload.mistakes || 0;
      const stars = payload.stars || 1;

      const cfg = Horology.getLevelConfig(level);
      const hasNext = level < Horology.LEVELS.length;

      this.time = 0;
      this.eyebrow = hasNext ? 'PIN-LOCKS SYNCHRONIZED' : 'FINAL ESCAPEMENT SYNCHRONIZED';
      this.title = hasNext ? `Level ${level} Complete!` : 'Grand Caliber Mastered!';
      this.payload = {
        level,
        score,
        flawlessBonus,
        activatedLocks,
        totalLocks,
        mistakes,
        stars,
        hasNext,
      };
      this.subtitle = hasNext
        ? `${cfg.name}  •  Level ${level + 1} Unlocked!`
        : `${cfg.name}  •  Final Victory Unlocked!`;

      this.celebrationParticles = new Horology.AmbientParticles({
        width: context.width,
        height: context.height,
        count: 20,
      });
      this.celebrationParticles.emitBurst(cx - 140, cy - 60, P.mintGreen, 14);
      this.celebrationParticles.emitBurst(cx + 140, cy - 60, P.butterYellow, 14);
      this.celebrationParticles.emitBurst(cx, cy - 110, P.blushPink, 16);
      if (!hasNext) {
        this.celebrationParticles.emitBurst(cx - 180, cy + 40, P.lavender, 16);
        this.celebrationParticles.emitBurst(cx + 180, cy + 40, P.skyBlue, 16);
        this.celebrationParticles.emitBurst(cx, cy + 95, P.butterYellow, 18);
      }

      const btnY = cy + 128;
      this.buttons = [
        new Horology.UIButton({
          x: cx - 234,
          y: btnY,
          width: 158,
          height: 50,
          label: hasNext ? 'Continue →' : 'Final Victory ★',
          variant: 'primary',
          fontSize: 16.5,
          radius: 15,
          onClick: () =>
            hasNext
              ? context.stateManager.transitionTo('playing', {
                  level: level + 1,
                  score,
                })
              : context.stateManager.transitionTo('victory', { level, score }),
        }),
        new Horology.UIButton({
          x: cx - 64,
          y: btnY,
          width: 128,
          height: 50,
          label: 'Replay',
          variant: 'lavender',
          fontSize: 16.5,
          radius: 15,
          onClick: () => context.stateManager.transitionTo('playing', { level }),
        }),
        new Horology.UIButton({
          x: cx + 76,
          y: btnY,
          width: 158,
          height: 50,
          label: 'Level Select',
          variant: 'cream',
          fontSize: 16.5,
          radius: 15,
          onClick: () => context.stateManager.transitionTo('level-select'),
        }),
      ];
    }

    /**
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      this.time += dt;
      if (this.celebrationParticles) {
        this.celebrationParticles.update(dt);
      }
      super.update(dt, context);
      if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
        if (this.payload.hasNext) {
          context.stateManager.transitionTo('playing', {
            level: (this.payload.level || 1) + 1,
            score: this.payload.score || 0,
          });
        } else {
          context.stateManager.transitionTo('victory', {
            level: this.payload.level || 3,
            score: this.payload.score || 0,
          });
        }
      }
    }

    /**
     * Renders celebratory backdrop sparkles, animated stars, score & lock metrics, and buttons.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect, drawSoftGlow } = Horology.Draw;
      const cx = context.width * 0.5;
      const cy = context.height * 0.5;
      const data = this.payload || {};

      ctx.save();
      ctx.fillStyle = 'rgba(252, 247, 238, 0.78)';
      ctx.fillRect(0, 0, context.width, context.height);

      if (this.celebrationParticles) {
        this.celebrationParticles.render(ctx);
      }

      if (!data.hasNext) {
        // Grand celebratory halo behind Level 3 final completion card
        drawSoftGlow(ctx, cx, cy, 340, P.butterYellow, 0.28 + 0.08 * Math.sin(this.time * 3));
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.time * 0.22);
        for (let i = 0; i < 12; i += 1) {
          const ang = (i * Math.PI * 2) / 12;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 238, Math.sin(ang) * 238);
          ctx.lineTo(Math.cos(ang) * 288, Math.sin(ang) * 288);
          ctx.strokeStyle = i % 2 === 0 ? P.softGold : P.lavenderDeep;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.34;
          ctx.stroke();
        }
        ctx.restore();
      }

      const cardW = 540;
      const cardH = 414;
      const cardX = cx - cardW * 0.5;
      const cardY = cy - cardH * 0.5;

      // Gentle entrance pop scale
      const popT = Math.min(1, this.time / 0.28);
      const scale = 0.92 + 0.08 * Math.sin(popT * Math.PI * 0.5);
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);

      // Card shadow & body
      traceRoundedRect(ctx, cardX + 3, cardY + 8, cardW, cardH, 28);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Header band
      traceRoundedRect(ctx, cardX + 18, cardY + 18, cardW - 36, 14, 7);
      ctx.fillStyle = P.mintGreen;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 12.5px ${FONTS.mono}`;
      ctx.fillText(this.eyebrow, cx, cardY + 54);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 34px ${FONTS.display}`;
      ctx.fillText(this.title, cx, cardY + 94);

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 15.5px ${FONTS.ui}`;
      ctx.fillText(this.subtitle, cx, cardY + 130);

      // Animated Earned Stars (1..3)
      const starY = cardY + 184;
      for (let i = 0; i < 3; i += 1) {
        const sx = cx + (i - 1) * 66;
        const earned = i < (data.stars || 1);
        const appearDelay = 0.14 + i * 0.14;
        const localT = Math.max(0, Math.min(1, (this.time - appearDelay) / 0.25));
        const starScale = earned ? (0.4 + 0.6 * localT + Math.sin(localT * Math.PI) * 0.18) : 0.9;

        if (earned && localT > 0.3) {
          drawSoftGlow(ctx, sx, starY, 34, 'rgba(250, 234, 171, 0.55)');
        }
        this._drawStar(ctx, sx, starY, 22 * starScale, earned);
      }

      // Metric boxes: Score & Activated Locks
      const boxY = cardY + 230;
      const boxW = 224;
      const boxH = 84;

      // Score Box
      traceRoundedRect(ctx, cx - boxW - 12, boxY, boxW, boxH, 16);
      ctx.fillStyle = 'rgba(250, 234, 171, 0.38)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = P.butterDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText('FINAL SCORE', cx - boxW * 0.5 - 12, boxY + 20);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 26px ${FONTS.mono}`;
      ctx.fillText(String(data.score || 0), cx - boxW * 0.5 - 12, boxY + 47);

      ctx.fillStyle = data.flawlessBonus > 0 ? '#50826d' : P.warmInkSoft;
      ctx.font = `600 11.5px ${FONTS.ui}`;
      ctx.fillText(
        data.flawlessBonus > 0
          ? `Includes +${data.flawlessBonus} Flawless Bonus!`
          : `Mistakes: ${data.mistakes || 0}`,
        cx - boxW * 0.5 - 12,
        boxY + 70
      );

      // Activated Locks Box
      traceRoundedRect(ctx, cx + 12, boxY, boxW, boxH, 16);
      ctx.fillStyle = 'rgba(191, 232, 213, 0.38)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = P.mintDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText('ACTIVATED LOCKS', cx + boxW * 0.5 + 12, boxY + 20);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 26px ${FONTS.mono}`;
      ctx.fillText(
        `${data.activatedLocks || 0} / ${data.totalLocks || 0}`,
        cx + boxW * 0.5 + 12,
        boxY + 47
      );

      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 11.5px ${FONTS.ui}`;
      ctx.fillText('All Pin-Locks Engaged', cx + boxW * 0.5 + 12, boxY + 70);

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].render(ctx);
      }

      ctx.restore();
    }

    /**
     * Draws a 5-point pastel star emblem.
     * @private
     */
    _drawStar(ctx, cx, cy, outerR, filled) {
      const P = Horology.PALETTE;
      const innerR = outerR * 0.48;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = -Math.PI * 0.5 + (i * Math.PI) / 5;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      ctx.fillStyle = filled ? P.butterYellow : P.creamWarm;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = filled ? P.goldDark : P.softGold;
      ctx.stroke();
      ctx.restore();
    }
  }

  Horology.PausedState = PausedState;
  Horology.GameOverState = GameOverState;
  Horology.LevelCompleteState = LevelCompleteState;
})(window);
