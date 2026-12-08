/**
 * @fileoverview Reliable sequence generation and evaluation engine for magnetic
 * plunger combinations across all three pocketwatch levels.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Generates valid plunger sequences, tracks active step progress, and applies
   * friendly feedback with a bounded mistake penalty instead of instant failure.
   */
  class SequenceEngine {
    /**
     * @param {Object} [options]
     * @param {number} [options.nodeCount=3] Number of plunger nodes.
     * @param {number} [options.mistakesPerLife=3] Mistakes allowed before losing 1 life.
     */
    constructor(options = {}) {
      this.nodeCount = options.nodeCount || 3;
      this.mistakesPerLife = options.mistakesPerLife || 3;
      this.sequence = [];
      this.currentIndex = 0;
      this.mistakes = 0;
      this.totalMistakes = 0;
      this.streak = 0;
      this.level = 1;
    }

    /**
     * Generates a valid, well-balanced sequence for the specified level.
     * Guarantees every plunger node appears at least once and avoids three identical
     * consecutive steps.
     * @param {number} level
     * @param {number} length
     * @returns {number[]}
     */
    generate(level, length, nodeCount) {
      this.level = level || 1;
      if (nodeCount) {
        this.nodeCount = nodeCount;
      }
      const targetLen = Math.max(2, length || 4);
      const seq = [];

      // Level 1 uses a clear, welcoming linear order across the 2 introductory plungers
      if (this.level === 1 && this.nodeCount === 2 && targetLen === 2) {
        this.sequence = [0, 1];
        this.currentIndex = 0;
        this.mistakes = 0;
        this.totalMistakes = 0;
        this.streak = 0;
        return this.sequence.slice();
      }

      // Seed first N slots with a permutation of all plunger nodes so every plunger participates
      const basePool = [];
      for (let i = 0; i < this.nodeCount; i += 1) {
        basePool.push((i + this.level - 1) % this.nodeCount);
      }
      if (this.level >= 2) {
        this._shuffle(basePool);
      }

      for (let i = 0; i < Math.min(targetLen, basePool.length); i += 1) {
        seq.push(basePool[i]);
      }

      // Fill remaining slots while preventing consecutive duplicates on Level 1-2
      // and preventing triple-repeats on Level 3
      while (seq.length < targetLen) {
        const prev = seq[seq.length - 1];
        const prev2 = seq.length >= 2 ? seq[seq.length - 2] : -1;
        const candidates = [];
        for (let n = 0; n < this.nodeCount; n += 1) {
          if (this.level <= 2 && n === prev) {
            continue;
          }
          if (n === prev && n === prev2) {
            continue;
          }
          candidates.push(n);
        }
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        seq.push(pick);
      }

      this.sequence = seq;
      this.currentIndex = 0;
      this.mistakes = 0;
      this.totalMistakes = 0;
      this.streak = 0;
      return this.sequence.slice();
    }

    /**
     * Shuffles an array in place using Fisher-Yates.
     * @param {Array} arr
     * @private
     */
    _shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
    }

    /**
     * Returns the expected plunger index for the active step, or -1 if complete.
     * @returns {number}
     */
    getExpectedNode() {
      if (this.currentIndex >= this.sequence.length) {
        return -1;
      }
      return this.sequence[this.currentIndex];
    }

    /**
     * Returns true when every step in the sequence has been completed.
     * @returns {boolean}
     */
    isComplete() {
      return this.sequence.length > 0 && this.currentIndex >= this.sequence.length;
    }

    /**
     * Evaluates a player's plunger activation against the active sequence step.
     * Correct hits advance the sequence; mistakes apply a bounded penalty without
     * wiping completed pin-locks or immediately ending the game.
     * @param {number} nodeIndex
     * @returns {Object} Evaluation result descriptor.
     */
    evaluate(nodeIndex) {
      if (this.isComplete()) {
        return {
          correct: false,
          complete: true,
          stepIndex: this.currentIndex,
          expectedNode: -1,
          lifeLost: false,
          scoreDelta: 0,
          timerPenalty: 0,
          mistakesInBuffer: this.mistakes,
          mistakesPerLife: this.mistakesPerLife,
          streak: this.streak,
        };
      }

      const expected = this.getExpectedNode();
      if (nodeIndex === expected) {
        const stepIndex = this.currentIndex;
        this.currentIndex += 1;
        this.streak += 1;
        const scoreDelta = 100 * this.level + Math.min(3, this.streak - 1) * 25;
        return {
          correct: true,
          complete: this.isComplete(),
          stepIndex,
          expectedNode: expected,
          nextExpectedNode: this.getExpectedNode(),
          lifeLost: false,
          scoreDelta,
          timerPenalty: 0,
          mistakesInBuffer: this.mistakes,
          mistakesPerLife: this.mistakesPerLife,
          streak: this.streak,
        };
      }

      // Friendly bounded mistake penalty (preserves completed pin-locks)
      this.streak = 0;
      this.mistakes += 1;
      this.totalMistakes += 1;
      const lifeLost = this.mistakes >= this.mistakesPerLife;
      if (lifeLost) {
        this.mistakes = 0;
      }

      return {
        correct: false,
        complete: false,
        stepIndex: this.currentIndex,
        expectedNode: expected,
        lifeLost,
        scoreDelta: -25,
        timerPenalty: 0.9,
        mistakesInBuffer: this.mistakes,
        mistakesPerLife: this.mistakesPerLife,
        streak: this.streak,
      };
    }
  }

  Horology.SequenceEngine = SequenceEngine;
})(window);
