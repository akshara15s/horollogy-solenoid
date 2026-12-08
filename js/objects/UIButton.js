/**
 * @fileoverview Tactile pastel watchmaker UI button with hover & press animation.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const VARIANT_STYLES = {
    primary: {
      fillTop: '#fff1bd',
      fillBottom: '#edd07c',
      border: '#b89146',
      text: '#4a3f46',
      accent: '#d9b872',
    },
    mint: {
      fillTop: '#dcf5ea',
      fillBottom: '#b0e2cc',
      border: '#6ea88f',
      text: '#3b4a43',
      accent: '#8cc7ae',
    },
    blush: {
      fillTop: '#fce1e7',
      fillBottom: '#f2bac7',
      border: '#c28393',
      text: '#4a3f46',
      accent: '#e2a3b2',
    },
    lavender: {
      fillTop: '#ebe6fa',
      fillBottom: '#cdc0ee',
      border: '#9384bd',
      text: '#433e54',
      accent: '#b2a3da',
    },
    cream: {
      fillTop: '#fffdf8',
      fillBottom: '#f3e7d3',
      border: '#c9ab6f',
      text: '#4a3f46',
      accent: '#d9b872',
    },
  };

  /**
   * Reusable interactive Canvas button supporting mouse hover, press, and click callback.
   */
  class UIButton extends Horology.GameObject {
    /**
     * @param {Object} options
     * @param {number} options.x
     * @param {number} options.y
     * @param {number} options.width
     * @param {number} options.height
     * @param {string} options.label
     * @param {string} [options.sublabel='']
     * @param {string} [options.variant='primary']
     * @param {number} [options.radius=18]
     * @param {number} [options.fontSize=22]
     * @param {Function} [options.onClick]
     */
    constructor(options = {}) {
      super(options);
      this.label = options.label || '';
      this.sublabel = options.sublabel || '';
      this.variant = options.variant || 'primary';
      this.radius = options.radius !== undefined ? options.radius : 18;
      this.fontSize = options.fontSize || 22;
      this.onClick = options.onClick || null;
      this.icon = options.icon || null;

      this.hovered = false;
      this.pressed = false;
      this.hoverProgress = 0;
      this.pressProgress = 0;
      this.clickFlash = 0;
      this.enabled = options.enabled !== undefined ? options.enabled : true;
    }

    /**
     * Updates hover/press animation and handles pointer click interaction.
     * @param {number} dt
     * @param {Object} context
     * @returns {boolean} True if clicked on this frame.
     */
    update(dt, context) {
      if (!this.active || !this.visible) {
        return false;
      }

      const input = context && context.input;
      let clicked = false;

      if (input && this.enabled) {
        const over = this.containsPoint(input.pointer.x, input.pointer.y);
        this.hovered = over;
        if (over) {
          input.setCursor('pointer');
        }

        if (over && input.pointer.justPressed) {
          this.pressed = true;
        }

        if (input.pointer.justReleased) {
          if (this.pressed && over && typeof this.onClick === 'function') {
            clicked = true;
            this.clickFlash = 1;
            this.onClick(this);
          }
          this.pressed = false;
        } else if (!input.pointer.down) {
          this.pressed = false;
        }
      } else {
        this.hovered = false;
        this.pressed = false;
      }

      const hoverTarget = this.hovered ? 1 : 0;
      const pressTarget = this.pressed ? 1 : 0;
      const speed = Math.min(1, dt * 14);
      this.hoverProgress += (hoverTarget - this.hoverProgress) * speed;
      this.pressProgress += (pressTarget - this.pressProgress) * speed;
      if (this.clickFlash > 0) {
        this.clickFlash = Math.max(0, this.clickFlash - dt * 3.8);
      }

      return clicked;
    }

    /**
     * Renders the watchmaker button with soft metallic rim and subtle lift.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      if (!this.visible) {
        return;
      }

      const style = VARIANT_STYLES[this.variant] || VARIANT_STYLES.primary;
      const { traceRoundedRect } = Horology.Draw;
      const FONTS = Horology.FONTS;

      const liftY = -2.5 * this.hoverProgress + 3.5 * this.pressProgress;
      const x = this.x;
      const y = this.y + liftY;
      const w = this.width;
      const h = this.height;

      ctx.save();
      if (!this.enabled) {
        ctx.globalAlpha = 0.55;
      }

      // Outer pastel hover aura
      if (this.hoverProgress > 0.02 && this.enabled) {
        traceRoundedRect(
          ctx,
          x - 4 * this.hoverProgress,
          y - 4 * this.hoverProgress,
          w + 8 * this.hoverProgress,
          h + 8 * this.hoverProgress,
          this.radius + 3
        );
        ctx.strokeStyle = style.accent;
        ctx.globalAlpha = 0.42 * this.hoverProgress;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Click ripple pulse animation
      if (this.clickFlash > 0.02) {
        const expand = (1 - this.clickFlash) * 10;
        traceRoundedRect(ctx, x - expand, y - expand, w + expand * 2, h + expand * 2, this.radius + 4);
        ctx.strokeStyle = style.border;
        ctx.globalAlpha = this.clickFlash * 0.55;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.globalAlpha = this.enabled ? 1 : 0.55;
      }

      // Base bevel / shadow plate
      traceRoundedRect(ctx, x, this.y + 5, w, h, this.radius);
      ctx.fillStyle = 'rgba(130, 102, 92, 0.16)';
      ctx.fill();

      // Main button body gradient
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, style.fillTop);
      grad.addColorStop(1, style.fillBottom);

      traceRoundedRect(ctx, x, y, w, h, this.radius);
      ctx.fillStyle = grad;
      ctx.fill();

      // Specular sheen highlight on hover
      if (this.hoverProgress > 0.02 && this.enabled) {
        ctx.save();
        traceRoundedRect(ctx, x, y, w, h, this.radius);
        ctx.clip();
        const sheenX = x + (this.hoverProgress * 1.15 - 0.15) * w;
        const sheenGrad = ctx.createLinearGradient(sheenX - 28, y, sheenX + 28, y + h);
        sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sheenGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.28 * this.hoverProgress})`);
        sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sheenGrad;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      }

      // Subtle inner highlight rim
      traceRoundedRect(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(4, this.radius - 2));
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Outer border
      traceRoundedRect(ctx, x, y, w, h, this.radius);
      ctx.strokeStyle = style.border;
      ctx.lineWidth = 2 + this.hoverProgress * 0.8;
      ctx.stroke();

      // Decorative brass rivets on left and right ends for wide buttons
      if (w >= 140) {
        const rivetY = y + h * 0.5;
        [x + 16, x + w - 16].forEach((rx) => {
          ctx.beginPath();
          ctx.arc(rx, rivetY, 3, 0, Math.PI * 2);
          ctx.fillStyle = style.border;
          ctx.fill();
        });
      }

      // Label text
      ctx.fillStyle = style.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${this.fontSize}px ${FONTS.ui}`;

      const labelY = this.sublabel ? y + h * 0.41 : y + h * 0.51;
      const prefix = this.icon ? `${this.icon} ` : '';
      ctx.fillText(prefix + this.label, x + w * 0.5, labelY);

      if (this.sublabel) {
        ctx.font = `600 ${Math.max(11, Math.round(this.fontSize * 0.55))}px ${FONTS.ui}`;
        ctx.fillStyle = Horology.PALETTE.warmInkSoft;
        ctx.fillText(this.sublabel, x + w * 0.5, y + h * 0.72);
      }

      ctx.restore();
    }
  }

  Horology.UIButton = UIButton;
})(window);
