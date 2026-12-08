/**
 * @fileoverview Centralized pastel horological palette, typography tokens,
 * and shared Canvas 2D drawing utilities for G1458 – Horology Solenoid.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const PALETTE = Object.freeze({
    cream: '#fcf7ee',
    creamWarm: '#f5ebd9',
    creamDeep: '#eadbc3',
    ivory: '#fffdf8',
    blushPink: '#f6cad3',
    blushDeep: '#e2a3b2',
    mintGreen: '#bfe8d5',
    mintDeep: '#8cc7ae',
    lavender: '#d6ccf2',
    lavenderDeep: '#b2a3da',
    butterYellow: '#faeaab',
    butterDeep: '#e5cb72',
    skyBlue: '#c3e4f7',
    skyDeep: '#8ec2e2',
    softGold: '#d9b872',
    goldLight: '#f3e1ab',
    goldDark: '#b38d46',
    roseCopper: '#e6b8ad',
    warmInk: '#4a3f46',
    warmInkSoft: '#73656e',
    warmInkMuted: '#998993',
    whiteGlass: 'rgba(255, 253, 248, 0.86)',
    shadowSoft: 'rgba(130, 102, 92, 0.14)',
  });

  const FONTS = Object.freeze({
    display: 'Georgia, "Palatino Linotype", "Book Antiqua", serif',
    ui: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
    mono: '"Consolas", "Courier New", monospace',
  });

  /**
   * Builds a rounded rectangle path on the given 2D context.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} width
   * @param {number} height
   * @param {number} radius
   */
  function traceRoundedRect(ctx, x, y, width, height, radius) {
    const r = Math.max(0, Math.min(radius, width * 0.5, height * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /**
   * Creates a soft metallic gold linear gradient across the given rectangle.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} width
   * @param {number} height
   * @returns {CanvasGradient}
   */
  function createGoldGradient(ctx, x, y, width, height) {
    const grad = ctx.createLinearGradient(x, y, x + width, y + height);
    grad.addColorStop(0, PALETTE.goldLight);
    grad.addColorStop(0.45, PALETTE.softGold);
    grad.addColorStop(0.75, '#e6cb86');
    grad.addColorStop(1, PALETTE.goldDark);
    return grad;
  }

  /**
   * Draws a pastel watchmaker backdrop with subtle breathing corner glows and
   * slowly rotating horological calibration arcs.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   * @param {number} [time=0]
   */
  function drawPastelBackdrop(ctx, width, height, time = 0) {
    const bg = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      40,
      width * 0.5,
      height * 0.5,
      width * 0.72
    );
    bg.addColorStop(0, PALETTE.ivory);
    bg.addColorStop(0.55, PALETTE.cream);
    bg.addColorStop(1, PALETTE.creamWarm);

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle breathing & gently drifting pastel corner glows
    const driftX = Math.sin(time * 0.45) * 18;
    const driftY = Math.cos(time * 0.38) * 14;
    const pulse = 1 + Math.sin(time * 0.8) * 0.06;

    drawSoftGlow(ctx, width * 0.14 + driftX, height * 0.2 + driftY, 235 * pulse, 'rgba(246, 202, 211, 0.26)');
    drawSoftGlow(ctx, width * 0.86 - driftX, height * 0.24 + driftY, 245 * pulse, 'rgba(195, 228, 247, 0.26)');
    drawSoftGlow(ctx, width * 0.82 + driftX, height * 0.82 - driftY, 235 * pulse, 'rgba(191, 232, 213, 0.26)');
    drawSoftGlow(ctx, width * 0.18 - driftX, height * 0.84 - driftY, 225 * pulse, 'rgba(214, 204, 242, 0.24)');

    // Faint rotating horological calibration rings
    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    ctx.rotate(time * 0.03);
    ctx.strokeStyle = 'rgba(217, 184, 114, 0.2)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 290, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-time * 0.055);
    ctx.beginPath();
    ctx.arc(0, 0, 420, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a soft radial color wash.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} radius
   * @param {string} color
   */
  function drawSoftGlow(ctx, x, y, radius, color) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(252, 247, 238, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draws watch dial tick marks around a circle.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cx
   * @param {number} cy
   * @param {number} radius
   * @param {number} count
   * @param {number} majorEvery
   * @param {string} color
   */
  function drawDialTicks(ctx, cx, cy, radius, count, majorEvery, color) {
    ctx.save();
    ctx.strokeStyle = color || PALETTE.goldDark;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      const isMajor = i % majorEvery === 0;
      const inner = radius - (isMajor ? 12 : 6);
      ctx.lineWidth = isMajor ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Clamps a number to [min, max].
   * @param {number} value
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Smooth cubic ease-in-out interpolation.
   * @param {number} t Normalized progress in [0, 1].
   * @returns {number}
   */
  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  Horology.PALETTE = PALETTE;
  Horology.FONTS = FONTS;
  Horology.Draw = {
    traceRoundedRect,
    createGoldGradient,
    drawPastelBackdrop,
    drawSoftGlow,
    drawDialTicks,
    clamp,
    easeInOutCubic,
  };
})(window);
