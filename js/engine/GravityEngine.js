/**
 * @fileoverview Four-direction gravity engine supporting down, left, up, and right.
 * In Levels 2 and 3, rotates gravity 90 degrees clockwise after every fifth valid
 * player pulse action. Disabled on Level 1.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const DIRECTIONS = Object.freeze([
    {
      name: 'down',
      label: 'Down',
      gx: 0,
      gy: 1,
      angle: Math.PI * 0.5,
      degrees: 90,
      tangentX: 1,
      tangentY: 0,
    },
    {
      name: 'left',
      label: 'Left',
      gx: -1,
      gy: 0,
      angle: Math.PI,
      degrees: 180,
      tangentX: 0,
      tangentY: 1,
    },
    {
      name: 'up',
      label: 'Up',
      gx: 0,
      gy: -1,
      angle: Math.PI * 1.5,
      degrees: 270,
      tangentX: 1,
      tangentY: 0,
    },
    {
      name: 'right',
      label: 'Right',
      gx: 1,
      gy: 0,
      angle: Math.PI * 2,
      degrees: 0,
      tangentX: 0,
      tangentY: 1,
    },
  ]);

  /**
   * Manages discrete 4-direction gravity states and deterministic 5-pulse clockwise rotation.
   */
  class GravityEngine {
    /**
     * @param {Object} [options]
     * @param {boolean} [options.rotationEnabled=true] Whether 90-deg clockwise rotations occur.
     * @param {number} [options.pulsesPerRotation=5] Valid player pulses required per rotation.
     * @param {number} [options.strength=540] Gravity acceleration in logical px/s^2.
     */
    constructor(options = {}) {
      this.rotationEnabled =
        options.rotationEnabled !== undefined ? options.rotationEnabled : true;
      this.pulsesPerRotation = options.pulsesPerRotation || 5;
      this.strength = options.strength || 540;

      this.directionIndex = 0; // Starts at 'down'
      this.validPulseCounter = 0;
      this.totalRotations = 0;

      // Continuous visual angle for smooth clockwise compass animation
      this.visualAngle = DIRECTIONS[0].angle;
      this.targetAngle = DIRECTIONS[0].angle;
      this.shiftFlash = 0;
      this.lastProcessedActionId = null;
    }

    /**
     * Resets gravity back to 'down' and clears the pulse counter.
     * @param {boolean} [rotationEnabled]
     */
    reset(rotationEnabled) {
      if (rotationEnabled !== undefined) {
        this.rotationEnabled = Boolean(rotationEnabled);
      }
      this.directionIndex = 0;
      this.validPulseCounter = 0;
      this.totalRotations = 0;
      this.visualAngle = DIRECTIONS[0].angle;
      this.targetAngle = DIRECTIONS[0].angle;
      this.shiftFlash = 0;
      this.lastProcessedActionId = null;
    }

    /**
     * Returns the active discrete gravity direction descriptor.
     * @returns {Object}
     */
    getDirection() {
      return DIRECTIONS[this.directionIndex];
    }

    /**
     * Returns the normalized gravity vector { x, y }.
     * @returns {{ x: number, y: number }}
     */
    getVector() {
      const dir = this.getDirection();
      return { x: dir.gx, y: dir.gy };
    }

    /**
     * Returns how many valid pulses remain until the next clockwise rotation.
     * @returns {number}
     */
    getPulsesRemaining() {
      if (!this.rotationEnabled) {
        return 0;
      }
      return this.pulsesPerRotation - this.validPulseCounter;
    }

    /**
     * Sets a specific discrete gravity direction directly (useful for testing/inspection).
     * @param {string} name 'down' | 'left' | 'up' | 'right'
     */
    setDirection(name) {
      const idx = DIRECTIONS.findIndex((d) => d.name === name);
      if (idx === -1) {
        return;
      }
      this.directionIndex = idx;
      this.targetAngle = DIRECTIONS[idx].angle;
      this.visualAngle = this.targetAngle;
    }

    /**
     * Registers one valid player pulse action. On Levels 2 and 3, every 5th valid
     * pulse rotates gravity exactly 90 degrees clockwise and resets the counter.
     * Guards against duplicate calls for the same actionId.
     * @param {string|number} [actionId] Optional unique action token to prevent duplicates.
     * @returns {{ rotated: boolean, direction: Object, pulsesCounted: number, pulsesRemaining: number }}
     */
    registerValidPulse(actionId) {
      if (actionId !== undefined && actionId !== null && actionId === this.lastProcessedActionId) {
        return {
          rotated: false,
          direction: this.getDirection(),
          pulsesCounted: this.validPulseCounter,
          pulsesRemaining: this.getPulsesRemaining(),
        };
      }
      if (actionId !== undefined && actionId !== null) {
        this.lastProcessedActionId = actionId;
      }

      if (!this.rotationEnabled) {
        return {
          rotated: false,
          direction: this.getDirection(),
          pulsesCounted: 0,
          pulsesRemaining: 0,
        };
      }

      this.validPulseCounter += 1;
      let rotated = false;

      if (this.validPulseCounter >= this.pulsesPerRotation) {
        this.validPulseCounter = 0;
        this.directionIndex = (this.directionIndex + 1) % DIRECTIONS.length;
        // Increment targetAngle monotonically by +90 deg (+PI/2) for clockwise animation
        this.targetAngle += Math.PI * 0.5;
        this.totalRotations += 1;
        this.shiftFlash = 1;
        rotated = true;
      }

      return {
        rotated,
        direction: this.getDirection(),
        pulsesCounted: this.validPulseCounter,
        pulsesRemaining: this.getPulsesRemaining(),
      };
    }

    /**
     * Smoothly eases the visual compass angle clockwise toward targetAngle.
     * @param {number} dt
     */
    update(dt) {
      const diff = this.targetAngle - this.visualAngle;
      if (Math.abs(diff) > 0.001) {
        this.visualAngle += diff * Math.min(1, dt * 10);
      } else {
        this.visualAngle = this.targetAngle;
      }
      this.shiftFlash = Math.max(0, this.shiftFlash - dt * 1.6);
    }
  }

  GravityEngine.DIRECTIONS = DIRECTIONS;
  Horology.GravityEngine = GravityEngine;
})(window);
