/**
 * @fileoverview Beginner-friendly How to Play screen with animated pastel
 * diagrams explaining magnetic plungers, pin-locks, pulse sequences,
 * shifting gravity, and slipping mainspring coil hazards.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Illustrated watchmaker manual state explaining all five core mechanics.
   */
  class InstructionsState {
    constructor() {
      this.time = 0;
      this.returnTo = 'menu';
      this.returnPayload = {};
      this.cornerGears = [];
      this.particles = null;
      this.buttons = [];
      this.cards = [];
    }

    /**
     * Initializes animated corner gears, mechanic cards, and navigation buttons.
     * @param {Object} context
     * @param {Object} [payload]
     */
    enter(context, payload = {}) {
      const P = Horology.PALETTE;
      this.time = 0;
      this.returnTo = payload.returnTo || 'menu';
      this.returnPayload = payload.returnPayload || {};
      this.particles = new Horology.AmbientParticles({
        width: context.width,
        height: context.height,
        count: 18,
      });

      this.cornerGears = [
        new Horology.Gear({
          x: 78,
          y: 78,
          radius: 52,
          teeth: 12,
          speed: 0.35,
          fillColor: P.butterYellow,
          rimColor: P.softGold,
          jewelColor: P.blushDeep,
          alpha: 0.48,
        }),
        new Horology.Gear({
          x: context.width - 78,
          y: 78,
          radius: 52,
          teeth: 12,
          speed: -0.35,
          fillColor: P.skyBlue,
          rimColor: P.skyDeep,
          jewelColor: P.lavenderDeep,
          alpha: 0.48,
        }),
      ];

      this.cards = [
        {
          id: 'plungers',
          title: '1. Magnetic Plungers',
          badge: 'ACTUATE',
          accent: P.blushPink,
          accentBorder: P.blushDeep,
          lines: [
            'Click any plunger or press keys 1, 2, or 3',
            'to fire a soft magnetic pulse inward.',
          ],
          x: 76,
          y: 134,
          w: 360,
          h: 236,
        },
        {
          id: 'pinlocks',
          title: '2. Pin-Locks',
          badge: 'ENGAGE',
          accent: P.mintGreen,
          accentBorder: P.mintDeep,
          lines: [
            'Each accurate pulse slides a brass pin',
            'into its jeweled lock to secure the dial.',
          ],
          x: 460,
          y: 134,
          w: 360,
          h: 236,
        },
        {
          id: 'sequences',
          title: '3. Pulse Sequences',
          badge: 'RHYTHM',
          accent: P.butterYellow,
          accentBorder: P.butterDeep,
          lines: [
            'Follow the glowing top sequence pips in',
            'order—a wrong pulse resets the lock.',
          ],
          x: 844,
          y: 134,
          w: 360,
          h: 236,
        },
        {
          id: 'gravity',
          title: '4. Shifting Gravity',
          badge: 'ADAPT',
          accent: P.lavender,
          accentBorder: P.lavenderDeep,
          lines: [
            'As the pocketwatch tilts, gravity swings.',
            'Watch the center compass needle while timing pulses.',
          ],
          x: 196,
          y: 392,
          w: 428,
          h: 236,
        },
        {
          id: 'hazards',
          title: '5. Slipping Mainsprings',
          badge: 'HAZARD',
          accent: P.skyBlue,
          accentBorder: P.skyDeep,
          lines: [
            'Coiled mainspring arcs slip along the rim.',
            'Never pulse a plunger while a coil passes over it!',
          ],
          x: 656,
          y: 392,
          w: 428,
          h: 236,
        },
      ];

      const isFromGame = this.returnTo === 'paused' || this.returnTo === 'playing';
      const backLabel =
        this.returnTo === 'paused'
          ? '← Back to Pause'
          : this.returnTo === 'playing'
            ? '← Back to Game'
            : '← Back';
      const backWidth = isFromGame ? 174 : 138;

      this.buttons = [
        new Horology.UIButton({
          x: 76,
          y: 36,
          width: backWidth,
          height: 48,
          label: backLabel,
          variant: 'cream',
          fontSize: 17,
          radius: 16,
          onClick: () => {
            context.stateManager.transitionTo(this.returnTo, this.returnPayload);
          },
        }),
        new Horology.UIButton({
          x: context.width - 236,
          y: 36,
          width: 160,
          height: 48,
          label: isFromGame ? 'Resume Game' : 'Select Caliber →',
          variant: 'primary',
          fontSize: 17,
          radius: 16,
          onClick: () => {
            if (isFromGame) {
              context.stateManager.transitionTo('playing', { resume: true });
            } else {
              context.stateManager.transitionTo('level-select');
            }
          },
        }),
      ];
    }

    /**
     * Updates animations and handles Back / Play navigation controls.
     * @param {number} dt
     * @param {Object} context
     */
    update(dt, context) {
      this.time += dt;

      for (let i = 0; i < this.cornerGears.length; i += 1) {
        this.cornerGears[i].update(dt, context);
      }
      if (this.particles) {
        this.particles.update(dt);
      }

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].update(dt, context);
      }

      if (context.input.wasAnyKeyPressed(['Escape', 'Backspace'])) {
        context.stateManager.transitionTo(this.returnTo, this.returnPayload);
      } else if (context.input.wasAnyKeyPressed(['Enter', 'Space'])) {
        if (this.returnTo === 'paused' || this.returnTo === 'playing') {
          context.stateManager.transitionTo('playing', { resume: true });
        } else {
          context.stateManager.transitionTo('level-select');
        }
      }
    }

    /**
     * Renders the backdrop, header, five illustrated cards, and control footer.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     */
    render(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { drawPastelBackdrop, traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;

      drawPastelBackdrop(ctx, context.width, context.height, this.time);

      for (let i = 0; i < this.cornerGears.length; i += 1) {
        this.cornerGears[i].render(ctx);
      }
      if (this.particles) {
        this.particles.render(ctx);
      }

      // Header Banner
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      traceRoundedRect(ctx, cx - 150, 22, 300, 28, 14);
      ctx.fillStyle = P.lavender;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = P.lavenderDeep;
      ctx.stroke();

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 12px ${FONTS.mono}`;
      ctx.fillText('WATCHMAKER FIELD GUIDE', cx, 36);

      ctx.fillStyle = P.warmInk;
      ctx.font = `700 38px ${FONTS.display}`;
      ctx.fillText('How to Play', cx, 84);
      ctx.restore();

      // Mechanic Cards
      for (let i = 0; i < this.cards.length; i += 1) {
        this._renderCard(ctx, this.cards[i]);
      }

      // Controls Strip
      this._renderControlsLegend(ctx, context);

      for (let i = 0; i < this.buttons.length; i += 1) {
        this.buttons[i].render(ctx);
      }
    }

    /**
     * Renders an individual pastel guide card with its live animated diagram.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} card
     * @private
     */
    _renderCard(ctx, card) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;

      ctx.save();

      // Card soft shadow
      traceRoundedRect(ctx, card.x + 3, card.y + 6, card.w, card.h, 22);
      ctx.fillStyle = P.shadowSoft;
      ctx.fill();

      // Card body
      traceRoundedRect(ctx, card.x, card.y, card.w, card.h, 22);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      // Top pastel header strip
      traceRoundedRect(ctx, card.x + 12, card.y + 12, card.w - 24, 38, 12);
      ctx.fillStyle = card.accent;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = card.accentBorder;
      ctx.stroke();

      // Card title
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInk;
      ctx.font = `700 17px ${FONTS.ui}`;
      ctx.fillText(card.title, card.x + 26, card.y + 31);

      // Mini badge pill
      traceRoundedRect(ctx, card.x + card.w - 92, card.y + 19, 68, 24, 12);
      ctx.fillStyle = P.ivory;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `700 10px ${FONTS.mono}`;
      ctx.fillStyle = P.warmInkSoft;
      ctx.fillText(card.badge, card.x + card.w - 58, card.y + 31);

      // Diagram stage box
      const diagX = card.x + 18;
      const diagY = card.y + 62;
      const diagW = card.w - 36;
      const diagH = 104;

      traceRoundedRect(ctx, diagX, diagY, diagW, diagH, 14);
      ctx.fillStyle = P.cream;
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgba(217, 184, 114, 0.45)';
      ctx.stroke();

      this._renderDiagram(ctx, card.id, diagX + diagW * 0.5, diagY + diagH * 0.5, diagW, diagH);

      // Explanatory copy
      ctx.textAlign = 'center';
      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 13.5px ${FONTS.ui}`;
      const textX = card.x + card.w * 0.5;
      ctx.fillText(card.lines[0], textX, card.y + 188);
      ctx.fillText(card.lines[1], textX, card.y + 209);

      ctx.restore();
    }

    /**
     * Dispatches procedural mini-animations for each of the five mechanics.
     * @param {CanvasRenderingContext2D} ctx
     * @param {string} id
     * @param {number} cx
     * @param {number} cy
     * @private
     */
    _renderDiagram(ctx, id, cx, cy) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cycle = (this.time * 0.85) % 1;

      ctx.save();
      if (id === 'plungers') {
        const stroke = Math.sin(cycle * Math.PI);
        const px = cx - 64 + stroke * 54;

        // Guide rail
        ctx.strokeStyle = P.softGold;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 82, cy);
        ctx.lineTo(cx + 76, cy);
        ctx.stroke();

        // Magnetic wave ring
        if (stroke > 0.45) {
          ctx.beginPath();
          ctx.arc(cx + 58, cy, 14 + (stroke - 0.45) * 32, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(226, 163, 178, 0.65)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        // Plunger head
        ctx.beginPath();
        ctx.arc(px, cy, 22, 0, Math.PI * 2);
        ctx.fillStyle = P.blushPink;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = P.blushDeep;
        ctx.stroke();

        ctx.fillStyle = P.warmInk;
        ctx.font = `700 13px ${FONTS.mono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('1', px, cy);

        // Target solenoid core
        ctx.beginPath();
        ctx.arc(cx + 62, cy, 16, 0, Math.PI * 2);
        ctx.fillStyle = P.butterYellow;
        ctx.fill();
        ctx.strokeStyle = P.goldDark;
        ctx.stroke();
      } else if (id === 'pinlocks') {
        const lockProgress = Math.min(1, cycle * 1.4);
        const pinX = cx - 55 + lockProgress * 64;

        // Socket housing
        traceRoundedRect(ctx, cx + 18, cy - 22, 54, 44, 12);
        ctx.fillStyle = lockProgress > 0.88 ? P.mintGreen : P.creamWarm;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.mintDeep;
        ctx.stroke();

        // Brass pin
        traceRoundedRect(ctx, pinX - 24, cy - 10, 48, 20, 8);
        ctx.fillStyle = P.goldLight;
        ctx.fill();
        ctx.strokeStyle = P.goldDark;
        ctx.stroke();

        // Checkmark / jewel glow when locked
        if (lockProgress > 0.88) {
          ctx.beginPath();
          ctx.arc(cx + 45, cy, 9, 0, Math.PI * 2);
          ctx.fillStyle = P.mintDeep;
          ctx.fill();
        }
      } else if (id === 'sequences') {
        const colors = [
          { fill: P.blushPink, border: P.blushDeep, label: '1' },
          { fill: P.mintGreen, border: P.mintDeep, label: '2' },
          { fill: P.skyBlue, border: P.skyDeep, label: '3' },
        ];
        const activeStep = Math.floor(cycle * 3);

        for (let i = 0; i < colors.length; i += 1) {
          const sx = cx - 64 + i * 64;
          const isCurrent = i === activeStep;
          const r = isCurrent ? 22 : 17;

          if (i < colors.length - 1) {
            ctx.beginPath();
            ctx.moveTo(sx + 20, cy);
            ctx.lineTo(sx + 44, cy);
            ctx.strokeStyle = P.softGold;
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }

          ctx.beginPath();
          ctx.arc(sx, cy, r, 0, Math.PI * 2);
          ctx.fillStyle = colors[i].fill;
          ctx.fill();
          ctx.lineWidth = isCurrent ? 3 : 1.8;
          ctx.strokeStyle = isCurrent ? P.warmInk : colors[i].border;
          ctx.stroke();

          ctx.fillStyle = P.warmInk;
          ctx.font = `700 13px ${FONTS.ui}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(colors[i].label, sx, cy);
        }
      } else if (id === 'gravity') {
        const tilt = Math.sin(this.time * 1.9) * 0.9;
        const angle = Math.PI * 0.5 + tilt;

        // Outer mini dial
        ctx.beginPath();
        ctx.arc(cx, cy, 36, 0, Math.PI * 2);
        ctx.fillStyle = P.ivory;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = P.lavenderDeep;
        ctx.stroke();

        // Gravity vector arrow
        const gx = Math.cos(angle);
        const gy = Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(cx - gx * 12, cy - gy * 12);
        ctx.lineTo(cx + gx * 25, cy + gy * 25);
        ctx.strokeStyle = P.lavenderDeep;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx + gx * 25, cy + gy * 25, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = P.butterDeep;
        ctx.fill();

        // Side labels
        ctx.fillStyle = P.warmInkSoft;
        ctx.font = `600 12px ${FONTS.mono}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('TILT', cx + 52, cy - 10);
        ctx.fillText('DRIFT', cx + 52, cy + 10);
      } else if (id === 'hazards') {
        const arcAngle = (this.time * 1.6) % (Math.PI * 2);

        // Mini dial perimeter
        ctx.beginPath();
        ctx.arc(cx, cy, 38, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(217, 184, 114, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Vulnerable plunger node on right
        ctx.beginPath();
        ctx.arc(cx + 38, cy, 10, 0, Math.PI * 2);
        ctx.fillStyle = P.skyBlue;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.skyDeep;
        ctx.stroke();

        // Slipping mainspring wavy arc
        ctx.beginPath();
        const span = 1.05;
        const steps = 18;
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const a = arcAngle - span * 0.5 + span * t;
          const ripple = Math.sin(t * Math.PI * 6 + this.time * 6) * 4.5;
          const r = 38 + ripple;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.strokeStyle = P.blushDeep;
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = P.blushDeep;
        ctx.font = `700 12px ${FONTS.mono}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('AVOID COIL', cx + 58, cy);
      }
      ctx.restore();
    }

    /**
     * Renders the bottom quick-controls summary bar.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} context
     * @private
     */
    _renderControlsLegend(ctx, context) {
      const P = Horology.PALETTE;
      const FONTS = Horology.FONTS;
      const { traceRoundedRect } = Horology.Draw;
      const cx = context.width * 0.5;

      ctx.save();
      traceRoundedRect(ctx, cx - 340, 648, 680, 44, 16);
      ctx.fillStyle = P.whiteGlass;
      ctx.fill();
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = P.softGold;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = P.warmInkSoft;
      ctx.font = `600 14px ${FONTS.ui}`;
      ctx.fillText(
        'Controls: Click Plungers or Keys 1 / 2 / 3   •   Space: Auto-Pulse   •   P / Esc: Pause',
        cx,
        670
      );
      ctx.restore();
    }
  }

  Horology.InstructionsState = InstructionsState;
})(window);
