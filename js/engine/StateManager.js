/**
 * @fileoverview Finite state manager for game screens and overlay states
 * (menu, instructions, playing, paused, game-over, level-complete).
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Manages registered state instances and transitions between them.
   */
  class StateManager {
    /**
     * @param {Object} engineContext Shared references (engine, input, stateManager).
     */
    constructor(engineContext) {
      this.context = engineContext || {};
      this.states = new Map();
      this.currentName = null;
      this.currentState = null;
      this.previousName = null;
      this.transition = null;
    }

    /**
     * Registers a named state object.
     * @param {string} name
     * @param {Object} stateInstance
     */
    register(name, stateInstance) {
      this.states.set(name, stateInstance);
    }

    /**
     * Retrieves a registered state by name.
     * @param {string} name
     * @returns {Object|undefined}
     */
    get(name) {
      return this.states.get(name);
    }

    /**
     * Immediately switches to a registered state.
     * @param {string} name
     * @param {Object} [payload]
     */
    change(name, payload = {}) {
      const next = this.states.get(name);
      if (!next) {
        throw new Error(`Unknown game state: "${name}"`);
      }

      if (this.currentState && typeof this.currentState.exit === 'function') {
        this.currentState.exit(this.context, name);
      }

      this.previousName = this.currentName;
      this.currentName = name;
      this.currentState = next;

      if (typeof this.currentState.enter === 'function') {
        this.currentState.enter(this.context, payload, this.previousName);
      }
    }

    /**
     * Requests a transition to another state. Supports smooth transition
     * controllers when configured; falls back to immediate switching.
     * @param {string} name
     * @param {Object} [payload]
     * @param {Object} [options]
     */
    transitionTo(name, payload = {}, options = {}) {
      if (this.transition && typeof this.transition.start === 'function' && options.instant !== true) {
        this.transition.start(name, payload, options);
        return;
      }
      this.change(name, payload);
    }

    /**
     * Attaches an optional transition controller (e.g. fade / dial shutter).
     * @param {Object} transitionController
     */
    setTransitionController(transitionController) {
      this.transition = transitionController;
    }

    /**
     * Updates the active state and any active transition effect.
     * @param {number} dt
     */
    update(dt) {
      const isTransitionLocked =
        this.transition &&
        typeof this.transition.isBlocking === 'function' &&
        this.transition.isBlocking();

      if (this.currentState && typeof this.currentState.update === 'function' && !isTransitionLocked) {
        this.currentState.update(dt, this.context);
      }

      if (this.transition && typeof this.transition.update === 'function') {
        this.transition.update(dt, this);
      }
    }

    /**
     * Renders the active state (plus optional underlying state for overlays)
     * and any active transition overlay.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      if (this.currentState) {
        if (this.currentState.backdropStateName) {
          const backdrop = this.states.get(this.currentState.backdropStateName);
          if (backdrop && typeof backdrop.render === 'function') {
            backdrop.render(ctx, this.context);
          }
        }
        if (typeof this.currentState.render === 'function') {
          this.currentState.render(ctx, this.context);
        }
      }

      if (this.transition && typeof this.transition.render === 'function') {
        this.transition.render(ctx, this.context);
      }
    }
  }

  Horology.StateManager = StateManager;
})(window);
