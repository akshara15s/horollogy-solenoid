/**
 * @fileoverview Responsive high-DPI HTML5 Canvas engine and requestAnimationFrame loop.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Drives a fixed-logical-coordinate 2D Canvas with DPR crispness and smooth rAF timing.
   */
  class CanvasEngine {
    /**
     * @param {Object} options
     * @param {HTMLCanvasElement} options.canvas
     * @param {number} [options.logicalWidth=1280]
     * @param {number} [options.logicalHeight=720]
     * @param {number} [options.maxDt=0.05]
     */
    constructor(options) {
      this.canvas = options.canvas;
      this.ctx = this.canvas.getContext('2d');
      this.logicalWidth = options.logicalWidth || 1280;
      this.logicalHeight = options.logicalHeight || 720;
      this.maxDt = options.maxDt || 0.05;

      this.dpr = 1;
      this.running = false;
      this.rafId = null;
      this.lastTimestamp = 0;
      this.elapsedTime = 0;

      this.input = new Horology.InputManager(
        this.canvas,
        this.logicalWidth,
        this.logicalHeight
      );

      this.context = {
        engine: this,
        input: this.input,
        width: this.logicalWidth,
        height: this.logicalHeight,
        stateManager: null,
      };

      this.stateManager = new Horology.StateManager(this.context);
      this.context.stateManager = this.stateManager;

      this._onResize = this.resize.bind(this);
      this._tick = this._loop.bind(this);
      this._bindResize();
      this.resize();
    }

    /**
     * Attaches responsive window resize handling.
     * @private
     */
    _bindResize() {
      global.addEventListener('resize', this._onResize);
      if (typeof ResizeObserver === 'function' && this.canvas.parentElement) {
        this._resizeObserver = new ResizeObserver(this._onResize);
        this._resizeObserver.observe(this.canvas.parentElement);
      }
    }

    /**
     * Adjusts canvas backing store resolution for crisp rendering on high-DPI displays
     * while preserving the logical 1280x720 coordinate system.
     */
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.dpr = dpr;

      const cssWidth = rect.width > 0 ? rect.width : this.logicalWidth;
      const cssHeight = rect.height > 0 ? rect.height : this.logicalHeight;

      const targetWidth = Math.max(1, Math.round(cssWidth * dpr));
      const targetHeight = Math.max(1, Math.round(cssHeight * dpr));

      if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
        this.canvas.width = targetWidth;
        this.canvas.height = targetHeight;
      }

      this.input.setLogicalSize(this.logicalWidth, this.logicalHeight);
    }

    /**
     * Starts the requestAnimationFrame game loop.
     */
    start() {
      if (this.running) {
        return;
      }
      this.running = true;
      this.lastTimestamp = performance.now();
      this.rafId = global.requestAnimationFrame(this._tick);
    }

    /**
     * Stops the requestAnimationFrame game loop.
     */
    stop() {
      this.running = false;
      if (this.rafId !== null) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    /**
     * Main animation frame callback.
     * @param {number} timestamp
     * @private
     */
    _loop(timestamp) {
      if (!this.running) {
        return;
      }

      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), this.maxDt);
      this.elapsedTime += dt;

      this.stateManager.update(dt);
      this._renderFrame();
      this.input.endFrame();

      this.rafId = global.requestAnimationFrame(this._tick);
    }

    /**
     * Scales the context uniformly to logical coordinates and renders the active state
     * with centered letterboxing if viewport rounding differs from exact 16:9.
     * @private
     */
    _renderFrame() {
      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const scale = Math.min(cw / this.logicalWidth, ch / this.logicalHeight);
      const offsetX = (cw - this.logicalWidth * scale) * 0.5;
      const offsetY = (ch - this.logicalHeight * scale) * 0.5;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      this.stateManager.render(ctx);
      ctx.restore();
    }

    /**
     * Releases listeners and stops the loop.
     */
    destroy() {
      this.stop();
      global.removeEventListener('resize', this._onResize);
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
      }
      this.input.destroy();
    }
  }

  Horology.CanvasEngine = CanvasEngine;
})(window);
