/**
 * @fileoverview Unified keyboard and pointer/mouse input manager mapped to
 * logical canvas coordinates.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Captures keyboard and mouse/pointer state per frame, distinguishing
   * held states from single-frame press/release edges.
   */
  class InputManager {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {number} logicalWidth
     * @param {number} logicalHeight
     */
    constructor(canvas, logicalWidth, logicalHeight) {
      this.canvas = canvas;
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;

      this.keysDown = new Set();
      this.virtualKeysDown = new Set();
      this.keysJustPressed = new Set();
      this.keysJustReleased = new Set();
      this.hasTouchInput = false;

      this.pointer = {
        x: logicalWidth * 0.5,
        y: logicalHeight * 0.5,
        inside: false,
        down: false,
        justPressed: false,
        justReleased: false,
      };

      this._cursorStyle = 'default';
      this._boundHandlers = [];
      this._bindEvents();
    }

    /**
     * Updates logical dimensions if the engine coordinate space changes.
     * @param {number} logicalWidth
     * @param {number} logicalHeight
     */
    setLogicalSize(logicalWidth, logicalHeight) {
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;
    }

    /**
     * Registers DOM listeners on window and canvas.
     * @private
     */
    _bindEvents() {
      const listen = (target, type, handler, options) => {
        target.addEventListener(type, handler, options);
        this._boundHandlers.push({ target, type, handler, options });
      };

      listen(global, 'keydown', (event) => {
        const code = event.code;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
          event.preventDefault();
        }
        if (!this.keysDown.has(code)) {
          this.keysJustPressed.add(code);
        }
        this.keysDown.add(code);
      });

      listen(global, 'keyup', (event) => {
        const code = event.code;
        this.keysDown.delete(code);
        this.keysJustReleased.add(code);
      });

      listen(global, 'blur', () => {
        this.keysDown.clear();
        this.virtualKeysDown.clear();
        this.pointer.down = false;
      });

      if (typeof document !== 'undefined' && document.addEventListener) {
        listen(document, 'visibilitychange', () => {
          if (document.hidden) {
            this.keysDown.clear();
            this.virtualKeysDown.clear();
            this.pointer.down = false;
          }
        });
      }

      const preventTouchScroll = (event) => {
        this.hasTouchInput = true;
        if (event.cancelable) {
          event.preventDefault();
        }
      };
      listen(this.canvas, 'touchstart', preventTouchScroll, { passive: false });
      listen(this.canvas, 'touchmove', preventTouchScroll, { passive: false });

      listen(this.canvas, 'pointermove', (event) => {
        if (event.pointerType === 'touch') {
          this.hasTouchInput = true;
        }
        this._updatePointerPosition(event);
        this.pointer.inside = true;
      });

      listen(this.canvas, 'pointerdown', (event) => {
        if (event.pointerType === 'touch') {
          this.hasTouchInput = true;
        }
        if (event.button !== 0 && event.pointerType === 'mouse') {
          return;
        }
        this._updatePointerPosition(event);
        this.pointer.inside = true;
        if (!this.pointer.down) {
          this.pointer.justPressed = true;
        }
        this.pointer.down = true;
      });

      listen(global, 'pointerup', (event) => {
        if (event.button !== 0 && event.pointerType === 'mouse') {
          return;
        }
        this._updatePointerPosition(event);
        if (this.pointer.down) {
          this.pointer.justReleased = true;
        }
        this.pointer.down = false;
      });

      listen(global, 'pointercancel', () => {
        if (this.pointer.down) {
          this.pointer.justReleased = true;
        }
        this.pointer.down = false;
        this.virtualKeysDown.clear();
      });

      listen(this.canvas, 'pointerleave', () => {
        this.pointer.inside = false;
      });
    }

    /**
     * Converts client pointer coordinates into logical canvas coordinates.
     * @param {PointerEvent} event
     * @private
     */
    _updatePointerPosition(event) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      const scaleX = this.logicalWidth / rect.width;
      const scaleY = this.logicalHeight / rect.height;
      this.pointer.x = (event.clientX - rect.left) * scaleX;
      this.pointer.y = (event.clientY - rect.top) * scaleY;
    }

    /**
     * Sets or clears a virtual touch key and triggers single-frame edge events.
     * @param {string} code
     * @param {boolean} pressed
     */
    setVirtualKey(code, pressed) {
      if (pressed) {
        if (!this.virtualKeysDown.has(code) && !this.keysDown.has(code)) {
          this.keysJustPressed.add(code);
        }
        this.virtualKeysDown.add(code);
      } else {
        if (this.virtualKeysDown.has(code)) {
          this.virtualKeysDown.delete(code);
          if (!this.keysDown.has(code)) {
            this.keysJustReleased.add(code);
          }
        }
      }
    }

    /**
     * Returns true while the specified key code is held down.
     * @param {string} code KeyboardEvent.code (e.g. 'KeyW', 'Space', 'ArrowUp').
     * @returns {boolean}
     */
    isKeyDown(code) {
      return this.keysDown.has(code) || this.virtualKeysDown.has(code);
    }

    /**
     * Returns true only on the frame the key was pressed.
     * @param {string} code
     * @returns {boolean}
     */
    wasKeyPressed(code) {
      return this.keysJustPressed.has(code);
    }

    /**
     * Returns true if any key in the provided list was pressed this frame.
     * @param {string[]} codes
     * @returns {boolean}
     */
    wasAnyKeyPressed(codes) {
      for (let i = 0; i < codes.length; i += 1) {
        if (this.keysJustPressed.has(codes[i])) {
          return true;
        }
      }
      return false;
    }

    /**
     * Sets desired cursor style for the current frame.
     * @param {string} cursor
     */
    setCursor(cursor) {
      this._cursorStyle = cursor || 'default';
    }

    /**
     * Applies cursor changes and clears single-frame edge flags at the end of a frame.
     */
    endFrame() {
      if (this.canvas.style.cursor !== this._cursorStyle) {
        this.canvas.style.cursor = this._cursorStyle;
      }
      this._cursorStyle = 'default';
      this.keysJustPressed.clear();
      this.keysJustReleased.clear();
      this.pointer.justPressed = false;
      this.pointer.justReleased = false;
    }

    /**
     * Removes all attached event listeners.
     */
    destroy() {
      for (let i = 0; i < this._boundHandlers.length; i += 1) {
        const entry = this._boundHandlers[i];
        entry.target.removeEventListener(entry.type, entry.handler, entry.options);
      }
      this._boundHandlers.length = 0;
    }
  }

  Horology.InputManager = InputManager;
})(window);
