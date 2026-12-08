/**
 * @fileoverview Base class for reusable game entities and UI widgets.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Reusable base GameObject with position, bounds, lifecycle flags, and hit-testing.
   */
  class GameObject {
    /**
     * @param {Object} [options]
     * @param {number} [options.x=0]
     * @param {number} [options.y=0]
     * @param {number} [options.width=0]
     * @param {number} [options.height=0]
     * @param {boolean} [options.active=true]
     * @param {boolean} [options.visible=true]
     */
    constructor(options = {}) {
      this.x = options.x || 0;
      this.y = options.y || 0;
      this.width = options.width || 0;
      this.height = options.height || 0;
      this.active = options.active !== undefined ? options.active : true;
      this.visible = options.visible !== undefined ? options.visible : true;
    }

    /**
     * Updates the object's state.
     * @param {number} dt Delta time in seconds.
     * @param {Object} [context] Shared engine context.
     */
    update(dt, context) {
      void dt;
      void context;
    }

    /**
     * Renders the object to the 2D canvas.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      void ctx;
    }

    /**
     * Checks whether a logical point lies inside the object's rectangular bounds.
     * @param {number} px
     * @param {number} py
     * @returns {boolean}
     */
    containsPoint(px, py) {
      return (
        px >= this.x &&
        px <= this.x + this.width &&
        py >= this.y &&
        py <= this.y + this.height
      );
    }
  }

  Horology.GameObject = GameObject;
})(window);
