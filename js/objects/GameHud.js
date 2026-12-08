/**
 * @fileoverview Complete gameplay HUD displaying level info, score, pin-lock counts,
 * sequence progress, lives, gravity direction, pulse countdown, and controls.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Formats a gravity angle in radians into a friendly compass label & degree readout.
   * @param {number} angleRad
   * @returns {{ label: string, degrees: number }}
   */
  function describeGravity(angleRad) {
    let deg = Math.round((angleRad * 180) / Math.PI) % 360;
    if (deg < 0) {
      deg += 360;
    }

    let label = 'Down';
    if (deg >= 337 || deg < 23) {
      label = 'East';
    } else if (deg < 68) {
      label = 'South-East';
    } else if (deg < 113) {
      label = 'Down';
    } else if (deg < 158) {
      label = 'South-West';
    } else if (deg < 203) {
      label = 'West';
    } else if (deg < 248) {
      label = 'North-West';
    } else if (deg < 293) {
      label = 'Up';
    } else {
      label = 'North-East';
    }

    return { label, degrees: deg };
  }

  /**
   * Reusable gameplay HUD panel and controls suite.
   */
  class GameHud {
    /**
     * @param {Object} callbacks
     * @param {Function} callbacks.onLevels
     * @param {Function} callbacks.onGuide
     * @param {Function} callbacks.onPause
     * @param {Function} callbacks.onRestart
     * @param {Function} callbacks.onToggleSound
     */
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.buttons = [];
      this.soundButton = null;
      this._buildButtons();
    }

    /**
     * Creates top navigation and control buttons (Pause, Restart, Sound, Levels, Guide).
     * @private
     */
    _buildButtons() {
      this.levelsButton = new Horology.UIButton({
        x: 22,
        y: 20,
        width: 112,
        height: 44,
        label: '← Levels',
        variant: 'lavender',
        fontSize: 15,
        radius: 14,
        onClick: () => this.callbacks.onLevels && this.callbacks.onLevels(),
      });

      this.guideButton = new Horology.UIButton({
        x: 142,
        y: 20,
        width: 102,
        height: 44,
        label: '? Guide',
        variant: 'cream',
        fontSize: 15,
        radius: 14,
        onClick: () => this.callbacks.onGuide && this.callbacks.onGuide(),
      });

      this.soundButton = new Horology.UIButton({
        x: 988,
        y: 20,
        width: 96,
        height: 44,
        label: Horology.Sound && Horology.Sound.isMuted() ? 'Sound Off' : 'Sound On',
        variant: Horology.Sound && Horology.Sound.isMuted() ? 'cream' : 'mint',
        fontSize: 13.5,
        radius: 14,
        onClick: () => {
          if (this.callbacks.onToggleSound) {
            this.callbacks.onToggleSound();
          }
          this.syncSoundButton();
        },
      });

      this.restartButton = new Horology.UIButton({
        x: 1092,
        y: 20,
        width: 82,
        height: 44,
        label: 'Restart',
        variant: 'blush',
        fontSize: 14,
        radius: 14,
        onClick: () => this.callbacks.onRestart && this.callbacks.onRestart(),
      });

      this.pauseButton = new Horology.UIButton({
        x: 1182,
        y: 20,
        width: 76,
        height: 44,
        label: 'Pause',
        variant: 'cream',
        fontSize: 14,
        radius: 14,
        onClick: () => this.callbacks.onPause && this.callbacks.onPause(),
      });

      this.musicButton = new Horology.UIButton({
        x: 984,
        y: 626,
        width: 112,
        height: 36,
        label: Horology.Sound && Horology.Sound.isMusicEnabled() ? 'Music On' : 'Music Off',
        variant: Horology.Sound && Horology.Sound.isMusicEnabled() ? 'lavender' : 'cream',
        fontSize: 12.5,
        radius: 11,
        onClick: () => {
          if (Horology.Sound && Horology.Sound.toggleMusic) {
            Horology.Sound.toggleMusic();
            if (this.callbacks.onAudioChanged) {
              this.callbacks.onAudioChanged();
            }
          }
          this.syncSoundButton();
        },
      });

      this.volDownButton = new Horology.UIButton({
        x: 1106,
        y: 626,
        width: 42,
        height: 36,
        label: 'Vol -',
        variant: 'cream',
        fontSize: 11.5,
        radius: 11,
        onClick: () => {
          if (Horology.Sound && Horology.Sound.stepVolume) {
            Horology.Sound.stepVolume(-0.15);
            Horology.Sound.playClick();
            if (this.callbacks.onAudioChanged) {
              this.callbacks.onAudioChanged();
            }
          }
          this.syncSoundButton();
        },
      });

      this.volUpButton = new Horology.UIButton({
        x: 1200,
        y: 626,
        width: 42,
        height: 36,
        label: 'Vol +',
        variant: 'cream',
        fontSize: 11.5,
        radius: 11,
        onClick: () => {
          if (Horology.Sound && Horology.Sound.stepVolume) {
            Horology.Sound.stepVolume(0.15);
            Horology.Sound.playClick();
            if (this.callbacks.onAudioChanged) {
              this.callbacks.onAudioChanged();
            }
          }
          this.syncSoundButton();
        },
      });

      this.buttons = [
        this.levelsButton,
        this.guideButton,
        this.soundButton,
        this.restartButton,
        this.pauseButton,
        this.musicButton,
        this.volDownButton,
        this.volUpButton,
      ];
    }

    /**
     * Syncs the sound & music button labels and variants with SoundManager.
     */
    syncSoundButton() {
      if (!Horology.Sound) {
        return;
      }
      if (this.soundButton) {
        const muted = Horology.Sound.isMuted();
        this.soundButton.label = muted ? 'Sound Off' : 'Sound On';
        this.soundButton.variant = muted ? 'cream' : 'mint';
      }
      if (this.musicButton) {
        const musicOn = Horology.Sound.isMusicEnabled ? Horology.Sound.isMusicEnabled() : true;
        this.musicButton.label = musicOn ? 'Music On' : 'Music Off';
        this.musicButton.variant = musicOn ? 'lavender' : 'cream';
      }
    }

    /**
     * Updates HUD button hover and click states.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      this.syncSoundButton();
      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].update(dt, context);
      }
    }

    /**
     * Renders the top HUD bar, left telemetry wing, right telemetry wing, and status toast.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     * @param {Object} state Live gameplay telemetry snapshot from PlayingState.
     */
    render(ctx, context, state) {
      this._renderTopBar(ctx, context, state);
      this._renderLeftWing(ctx, state);
      this._renderRightWing(ctx, state);
      this._renderToast(ctx, context, state);

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].render(ctx);
      }
    }

    /**
     * Renders top caliber bar: Level + Name, Score, Sequence Progress, and Lives.
     * @private
     */
    _renderTopBar(ctx, context, state) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;

      const barX = 258;
      const barW = 716;
      const barY = 14;
      const barH = 58;

      ctx.save();
      traceRoundedRect(ctx, barX + 2, barY + 4, barW, barH, 18);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      traceRoundedRect(ctx, barX, barY, barW, barH, 18);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Level & Level Name
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText(`LEVEL ${state.level}`, barX + 18, barY + 18);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 15px ${FONTS.display}`;
      ctx.fillText(state.levelName, barX + 18, barY + 39);

      // Divider 1
      this._drawDivider(ctx, barX + 216, barY + 12, barH - 24);

      // Score
      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText('SCORE', barX + 232, barY + 18);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 18px ${FONTS.mono}`;
      ctx.fillText(String(state.score), barX + 232, barY + 39);

      // Divider 2
      this._drawDivider(ctx, barX + 324, barY + 12, barH - 24);

      // Sequence Progress Pips
      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText(
        `SEQUENCE (${state.activatedCount}/${state.totalCount})`,
        barX + 340,
        barY + 18
      );

      const pipStartX = barX + 346;
      const pipSpacing = Math.min(25, Math.floor(186 / Math.max(1, state.sequence.length)));
      const pipRadiusActive = state.sequence.length > 8 ? 7.5 : 9.5;
      const pipRadiusIdle = state.sequence.length > 8 ? 5.8 : 7.5;
      for (let i = 0; i < state.sequence.length; i += 1) {
        const cfg = state.plungerColors[state.sequence[i]];
        const pipX = pipStartX + i * pipSpacing;
        const done = i < state.sequenceIndex;
        const active = i === state.sequenceIndex;

        ctx.beginPath();
        ctx.arc(pipX, barY + 40, active ? pipRadiusActive : pipRadiusIdle, 0, Math.PI * 2);
        ctx.fillStyle = done ? P.goldLight : cfg.fill;
        ctx.fill();
        ctx.lineWidth = active ? 2.2 : 1.3;
        ctx.strokeStyle = active ? P.warmInk : cfg.border;
        ctx.stroke();
      }

      // Divider 3
      this._drawDivider(ctx, barX + 544, barY + 12, barH - 24);

      // Remaining Lives (Three Jewel Hearts)
      const maxLives = state.maxLives || 3;
      const dmgFlash = state.damageFlash || 0;
      ctx.fillStyle = dmgFlash > 0.15 ? '#a94b63' : P.warmInkMuted;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText(`LIVES (${state.lives}/${maxLives})`, barX + 560, barY + 18);

      for (let i = 0; i < maxLives; i += 1) {
        const lx = barX + 572 + i * 26;
        const alive = i < state.lives;
        const justLost = !alive && i === state.lives && dmgFlash > 0.05;
        if (alive && dmgFlash > 0.1) {
          ctx.beginPath();
          ctx.arc(lx, barY + 40, 12, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(225, 134, 155, ${dmgFlash * 0.35})`;
          ctx.fill();
        }
        ctx.save();
        if (justLost) {
          const s = 1 + Math.sin(dmgFlash * Math.PI) * 0.28;
          ctx.translate(lx, barY + 40);
          ctx.scale(s, s);
          ctx.translate(-lx, -(barY + 40));
        }
        this._drawJewelHeart(ctx, lx, barY + 40, alive ? P.blushDeep : P.creamDeep, alive);
        ctx.restore();
      }

      // Subtle center mark anchor (unused var guard)
      void cx;
      ctx.restore();
    }

    /**
     * Renders left wing cards: Pin-Lock Counters & Pulse-Action Countdown.
     * @private
     */
    _renderLeftWing(ctx, state) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;

      const x = 24;
      const w = 286;

      // Card 1: Pin-Lock Status
      this._renderWingCard(ctx, x, 134, w, 206, 'PIN-LOCK STATUS', P.mintGreen, P.mintDeep);

      // Two metric boxes: Activated vs Remaining
      const boxW = 118;
      const boxH = 84;
      const boxY = 194;

      // Activated Box
      traceRoundedRect(ctx, x + 18, boxY, boxW, boxH, 14);
      ctx.fillStyle = 'rgba(191, 232, 213, 0.42)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.mintDeep;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 30px ${FONTS.mono}`;
      ctx.fillText(String(state.activatedCount), x + 18 + boxW * 0.5, boxY + 34);
      ctx.font = `700 11px ${FONTS.ui}`;
      ctx.fillStyle = P.warmInkSoft;
      ctx.fillText('ACTIVATED', x + 18 + boxW * 0.5, boxY + 64);

      // Remaining Box
      traceRoundedRect(ctx, x + 150, boxY, boxW, boxH, 14);
      ctx.fillStyle = 'rgba(250, 234, 171, 0.42)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.butterDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 30px ${FONTS.mono}`;
      ctx.fillText(String(state.remainingCount), x + 150 + boxW * 0.5, boxY + 34);
      ctx.font = `700 11px ${FONTS.ui}`;
      ctx.fillStyle = P.warmInkSoft;
      ctx.fillText('REMAINING', x + 150 + boxW * 0.5, boxY + 64);

      // Pin-lock completion bar
      const ratio = state.totalCount > 0 ? state.activatedCount / state.totalCount : 0;
      this._renderProgressBar(
        ctx,
        x + 18,
        296,
        w - 36,
        14,
        ratio,
        P.mintDeep,
        `${Math.round(ratio * 100)}% Attuned`
      );

      // Card 2: Pulse-Action Countdown & Optional Rhythm Timing Meter
      this._renderWingCard(ctx, x, 366, w, 214, 'PULSE & RHYTHM TIMING', P.butterYellow, P.butterDeep);

      const maxT = Math.max(0.1, state.pulseMaxTime);
      const timeRatio = Math.max(0, Math.min(1, state.pulseTimer / maxT));
      const urgent = state.pulseTimer <= 1.8;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = urgent ? '#b4536b' : P.warmInk;
      ctx.font = `700 30px ${FONTS.mono}`;
      ctx.fillText(`${state.pulseTimer.toFixed(1)}s`, x + w * 0.5, 434);

      const barColor = urgent ? P.blushDeep : timeRatio < 0.55 ? P.butterDeep : P.mintDeep;
      this._renderProgressBar(
        ctx,
        x + 20,
        464,
        w - 40,
        14,
        timeRatio,
        barColor,
        urgent ? 'Pulse now!' : 'Play at any comfortable pace'
      );

      // Optional Rhythm Timing Sweet-Spot Meter
      const rhythm = state.rhythmState || { phase: 0, zone: 'steady' };
      const rX = x + 20;
      const rY = 508;
      const rW = w - 40;
      const rH = 16;

      traceRoundedRect(ctx, rX, rY, rW, rH, 8);
      ctx.fillStyle = P.creamWarm;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Good zone (center 56%) & Perfect zone (center 28%)
      const goodW = rW * 0.56;
      const perfW = rW * 0.28;
      traceRoundedRect(ctx, rX + (rW - goodW) * 0.5, rY + 2, goodW, rH - 4, 6);
      ctx.fillStyle = 'rgba(191, 232, 213, 0.78)';
      ctx.fill();
      traceRoundedRect(ctx, rX + (rW - perfW) * 0.5, rY + 2, perfW, rH - 4, 6);
      ctx.fillStyle = P.butterYellow;
      ctx.fill();

      // Sliding beat cursor (maps phase [0, 1) -> triangle wave 0..1..0 across bar)
      const norm = rhythm.phase < 0.5 ? 0.5 + rhythm.phase : rhythm.phase - 0.5;
      const cursorX = rX + 8 + norm * (rW - 16);
      ctx.beginPath();
      ctx.arc(cursorX, rY + rH * 0.5, 7, 0, Math.PI * 2);
      ctx.fillStyle = rhythm.zone === 'perfect' ? P.butterDeep : rhythm.zone === 'good' ? P.mintDeep : P.lavenderDeep;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = P.warmInk;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 11.5px ${FONTS.mono}`;
      if (state.rhythmFeedback) {
        ctx.fillStyle = '#996d15';
        ctx.fillText(state.rhythmFeedback, x + w * 0.5, 548);
      } else {
        ctx.fillStyle = rhythm.zone === 'perfect' ? '#996d15' : rhythm.zone === 'good' ? '#467a63' : P.warmInkSoft;
        const zoneText =
          rhythm.zone === 'perfect'
            ? '★ PERFECT ZONE (BONUS!)'
            : rhythm.zone === 'good'
              ? 'GOOD ZONE (+BONUS)'
              : 'OPTIONAL RHYTHM BONUS';
        ctx.fillText(zoneText, x + w * 0.5, 548);
      }
    }

    /**
     * Renders right wing cards: Gravity Direction & Next Sequence Target.
     * @private
     */
    _renderRightWing(ctx, state) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;

      const x = 970;
      const w = 286;

      // Card 1: Gravity Direction Compass & Clockwise Rotation Countdown
      this._renderWingCard(ctx, x, 134, w, 232, 'GRAVITY DIRECTION', P.lavender, P.lavenderDeep);

      const cx = x + w * 0.5;
      const cy = 228;
      const animTime = state.time || 0;
      const rotEnabled = Boolean(state.gravityRotationEnabled);
      const counted = state.gravityPulsesCounted || 0;
      const totalPerShift = state.gravityPulsesPerRotation || 5;
      const remaining = state.gravityPulsesRemaining !== undefined ? state.gravityPulsesRemaining : 0;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = P.lavenderDeep;
      ctx.stroke();

      // Animated clockwise rotation indicator arc around HUD compass when rotation is enabled
      if (rotEnabled) {
        const spinSpeed = remaining === 1 ? 2.6 : 1.1;
        const arcStart = (animTime * spinSpeed) % (Math.PI * 2);
        const arcEnd = arcStart + Math.PI * 0.65;
        ctx.beginPath();
        ctx.arc(cx, cy, 50, arcStart, arcEnd);
        ctx.strokeStyle = remaining === 1 ? P.butterDeep : P.lavenderDeep;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Clockwise arrowhead at leading edge
        const ax = cx + Math.cos(arcEnd) * 50;
        const ay = cy + Math.sin(arcEnd) * 50;
        const tangent = arcEnd + Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(ax + Math.cos(tangent) * 6, ay + Math.sin(tangent) * 6);
        ctx.lineTo(ax - Math.cos(tangent - 0.6) * 6.5, ay - Math.sin(tangent - 0.6) * 6.5);
        ctx.lineTo(ax - Math.cos(tangent + 0.6) * 6.5, ay - Math.sin(tangent + 0.6) * 6.5);
        ctx.closePath();
        ctx.fillStyle = remaining === 1 ? P.butterDeep : P.lavenderDeep;
        ctx.fill();
      }

      // Compass ticks
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
        ctx.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
        ctx.strokeStyle = P.softGold;
        ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.1;
        ctx.stroke();
      }

      const gx = Math.cos(state.gravityAngle);
      const gy = Math.sin(state.gravityAngle);
      ctx.beginPath();
      ctx.moveTo(cx - gx * 12, cy - gy * 12);
      ctx.lineTo(cx + gx * 28, cy + gy * 28);
      ctx.strokeStyle = P.lavenderDeep;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx + gx * 28, cy + gy * 28, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = P.butterDeep;
      ctx.fill();

      const gravInfo = describeGravity(state.gravityAngle);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 15.5px ${FONTS.ui}`;
      ctx.fillText(`${gravInfo.label} (${gravInfo.degrees}°)`, cx, 294);

      if (rotEnabled) {
        // 5-pip countdown until next 90-deg clockwise shift
        for (let i = 0; i < totalPerShift; i += 1) {
          const px = cx - ((totalPerShift - 1) * 18) * 0.5 + i * 18;
          const filled = i < counted;
          ctx.beginPath();
          ctx.arc(px, 319, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = filled ? P.butterDeep : P.creamWarm;
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = P.lavenderDeep;
          ctx.stroke();
        }
        const cwNames = ['Down', 'Left', 'Up', 'Right'];
        const curName = state.gravityDirection ? state.gravityDirection.label : gravInfo.label;
        const curIdx = Math.max(0, cwNames.indexOf(curName));
        const nextName = cwNames[(curIdx + 1) % 4];
        ctx.fillStyle = remaining === 1 ? '#a94b63' : P.warmInkSoft;
        ctx.font = `700 11.5px ${FONTS.mono}`;
        ctx.fillText(`SHIFT IN ${remaining} PULSE${remaining === 1 ? '' : 'S'} ↻ ${nextName.toUpperCase()}`, cx, 344);
      } else {
        ctx.fillStyle = '#50826d';
        ctx.font = `700 11.5px ${FONTS.mono}`;
        ctx.fillText('STEADY GRAVITY (LEVEL 1)', cx, 330);
      }
      ctx.restore();

      // Card 2: Next Target, Sequence Preview, Shield / Mistake Cushion & Shortcuts
      this._renderWingCard(ctx, x, 382, w, 198, 'SEQUENCE PREVIEW', P.skyBlue, P.skyDeep);

      const nextCfg = state.plungerColors[state.expectedPlungerIndex];
      if (nextCfg) {
        traceRoundedRect(ctx, x + 20, 430, w - 40, 42, 13);
        ctx.fillStyle = nextCfg.fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = nextCfg.border;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = P.warmInk;
        ctx.font = `700 14.5px ${FONTS.ui}`;
        ctx.fillText(`NEXT: [${nextCfg.keyLabel}] ${nextCfg.name} Plunger`, cx, 451);
      }

      // Upcoming up to 4-step sequence preview pills
      const previewStart = state.sequenceIndex || 0;
      const maxPreview = state.sequence.length >= 7 ? 4 : 3;
      const previewCount = Math.min(maxPreview, Math.max(0, state.sequence.length - previewStart));
      if (previewCount > 0) {
        const pillW = previewCount >= 4 ? 56 : 68;
        const gap = previewCount >= 4 ? 7 : 10;
        const totalW = previewCount * pillW + (previewCount - 1) * gap;
        const startX = cx - totalW * 0.5;
        for (let k = 0; k < previewCount; k += 1) {
          const nodeIdx = state.sequence[previewStart + k];
          const cfg = state.plungerColors[nodeIdx];
          const px = startX + k * (pillW + gap);
          const py = 482;

          traceRoundedRect(ctx, px, py, pillW, 24, 10);
          ctx.fillStyle = cfg.fill;
          ctx.fill();
          ctx.lineWidth = k === 0 ? 2 : 1.2;
          ctx.strokeStyle = k === 0 ? P.warmInk : cfg.border;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = P.warmInk;
          ctx.font = `700 10.5px ${FONTS.mono}`;
          ctx.fillText(k === 0 ? `▶[${cfg.keyLabel}]` : `${k + 1}.[${cfg.keyLabel}]`, px + pillW * 0.5, py + 12);
        }
      }

      // Shield feedback or Mistake Cushion status
      const shield = state.shieldTimer || 0;
      const mistakes = state.mistakesInBuffer || 0;
      const maxMistakes = state.mistakesPerLife || 3;
      const totalMistakes = state.totalMistakes || 0;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (shield > 0) {
        ctx.fillStyle = '#3f7699';
        ctx.font = `700 11.5px ${FONTS.mono}`;
        ctx.fillText(`SHIELD ACTIVE: ${shield.toFixed(1)}S`, cx, 526);
      } else {
        ctx.fillStyle = totalMistakes === 0 ? '#50826d' : '#9c5a6c';
        ctx.font = `700 11.5px ${FONTS.mono}`;
        ctx.fillText(
          state.flawlessEligible
            ? `FLAWLESS BONUS READY  •  BUFFER ${mistakes}/${maxMistakes}`
            : `MISTAKES: ${totalMistakes}  •  BUFFER ${mistakes}/${maxMistakes}`,
          cx,
          526
        );
      }

      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `600 10.5px ${FONTS.mono}`;
      ctx.fillText('A/D OR ←/→: MOVE  •  MOUSE + SPACE: PULSE', cx, 554);

      // Compact Audio Mixer Strip below Right Wing
      traceRoundedRect(ctx, x, 594, w, 82, 16);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      const volPct = Horology.Sound ? Math.round(Horology.Sound.getVolume() * 100) : 70;
      ctx.textAlign = 'left';
      ctx.fillStyle = P.warmInkMuted;
      ctx.font = `700 10.5px ${FONTS.mono}`;
      ctx.fillText('AUDIO & MUSIC', x + 16, 610);

      ctx.textAlign = 'center';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 12.5px ${FONTS.mono}`;
      ctx.fillText(`${volPct}%`, 1174, 644);
    }

    /**
     * Renders bottom status toast message.
     * @private
     */
    _renderToast(ctx, context, state) {
      if (!state.statusToast || state.toastTimer <= 0) {
        return;
      }
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;

      ctx.save();
      traceRoundedRect(ctx, cx - 280, context.height - 50, 560, 34, 14);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `600 13.5px ${FONTS.ui}`;
      ctx.fillText(state.statusToast, cx, context.height - 33);
      ctx.restore();
    }

    /**
     * Draws a pastel telemetry card container with colored header band.
     * @private
     */
    _renderWingCard(ctx, x, y, w, h, title, accent, accentBorder) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;

      ctx.save();
      traceRoundedRect(ctx, x + 2, y + 5, w, h, 20);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      traceRoundedRect(ctx, x, y, w, h, 20);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      traceRoundedRect(ctx, x + 12, y + 12, w - 24, 30, 11);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = accentBorder;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 11.5px ${FONTS.mono}`;
      ctx.fillText(title, x + w * 0.5, y + 27);
      ctx.restore();
    }

    /**
     * Draws a rounded progress bar with an optional centered caption below.
     * @private
     */
    _renderProgressBar(ctx, x, y, w, h, ratio, fillColor, caption) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const clamped = Math.max(0, Math.min(1, ratio));

      ctx.save();
      traceRoundedRect(ctx, x, y, w, h, h * 0.5);
      ctx.fillStyle = P.creamWarm;
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      if (clamped > 0.02) {
        traceRoundedRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * clamped), h - 4, (h - 4) * 0.5);
        ctx.fillStyle = fillColor;
        ctx.fill();
      }

      if (caption) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = P.warmInkSoft;
        ctx.font = `600 11.5px ${FONTS.ui}`;
        ctx.fillText(caption, x + w * 0.5, y + h + 13);
      }
      ctx.restore();
    }

    /**
     * Draws a subtle vertical hairline divider inside the top HUD bar.
     * @private
     */
    _drawDivider(ctx, x, y, height) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + height);
      ctx.strokeStyle = 'rgba(217, 184, 114, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    /**
     * Draws a small faceted heart-shaped jewel for remaining lives.
     * @private
     */
    _drawJewelHeart(ctx, x, y, fill, active) {
      const P = Horology.PALETTE;
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.bezierCurveTo(-10, 0, -10, -8, -4, -8);
      ctx.bezierCurveTo(-1, -8, 0, -5, 0, -4);
      ctx.bezierCurveTo(0, -5, 1, -8, 4, -8);
      ctx.bezierCurveTo(10, -8, 10, 0, 0, 7);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = active ? P.goldDark : P.softGold;
      ctx.stroke();
      ctx.restore();
    }
  }

  Horology.GameHud = GameHud;
})(window);
