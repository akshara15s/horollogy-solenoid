/**
 * @fileoverview Level definitions and localStorage progression manager
 * for G1458 – Horology Solenoid.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const STORAGE_KEY = 'horology_solenoid_progress_v1';

  const LEVELS = Object.freeze([
    {
      id: 1,
      name: 'The First Tick',
      difficulty: 'Easy',
      difficultyRank: 1,
      description: 'Introductory chamber with 2 magnetic plungers, steady gravity, and zero hazards.',
      plungerCount: 2,
      pinLockGoal: 2,
      pulseCountdown: 12.0,
      hasMainspringHazard: false,
      gravityRotationEnabled: false,
      pulsesPerRotation: 5,
      gravitySwing: 0,
      gravitySpeed: 0,
      coilSpeed: 0,
      tutorialEnabled: true,
      accent: '#bfe8d5',
      accentBorder: '#6ea88f',
      illustration: 'first-tick',
    },
    {
      id: 2,
      name: 'Gravity in Motion',
      difficulty: 'Medium',
      difficultyRank: 2,
      description: 'Swinging pocketwatch tilt shifts gravity faster while mainsprings sweep closer.',
      plungerCount: 3,
      pinLockCount: 3,
      pinLockGoal: 6,
      pulseCountdown: 6.0,
      hasMainspringHazard: true,
      gravityRotationEnabled: true,
      pulsesPerRotation: 5,
      gravitySwing: 0.95,
      gravitySpeed: 0.78,
      coilSpeed: 0.72,
      tutorialEnabled: false,
      accent: '#faeaab',
      accentBorder: '#cfa948',
      illustration: 'gravity-motion',
    },
    {
      id: 3,
      name: 'The Grand Escapement',
      difficulty: 'Challenging',
      difficultyRank: 3,
      description: 'Rapid caliber sequences, brisk mainspring arcs, and full pendulum gravity swings.',
      plungerCount: 3,
      pinLockGoal: 11,
      pulseCountdown: 4.8,
      hasMainspringHazard: true,
      gravityRotationEnabled: true,
      pulsesPerRotation: 5,
      gravitySwing: 1.35,
      gravitySpeed: 1.05,
      coilSpeed: 0.95,
      tutorialEnabled: false,
      accent: '#f6cad3',
      accentBorder: '#c98293',
      illustration: 'grand-escapement',
    },
  ]);

  /**
   * Returns level configuration object for a given level number.
   * @param {number} levelId
   * @returns {Object}
   */
  function getLevelConfig(levelId) {
    for (let i = 0; i < LEVELS.length; i += 1) {
      if (LEVELS[i].id === levelId) {
        return LEVELS[i];
      }
    }
    return LEVELS[0];
  }

  /**
   * Manages level unlock state, completion flags, and best scores via localStorage.
   */
  class ProgressionManager {
    constructor() {
      this.data = this._load();
    }

    /**
     * Loads saved progression safely from localStorage.
     * @returns {Object}
     * @private
     */
    _load() {
      const defaults = {
        unlockedLevel: 1,
        completedLevels: [],
        bestScores: {},
        bestStars: {},
        victoryUnlocked: false,
      };
      try {
        const raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
        if (!raw) {
          return defaults;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') {
          return defaults;
        }
        const unlocked = Math.max(1, Math.min(LEVELS.length, Number(parsed.unlockedLevel) || 1));
        const completed = Array.isArray(parsed.completedLevels)
          ? parsed.completedLevels.filter((id) => LEVELS.some((lvl) => lvl.id === id))
          : [];
        const bestScores =
          parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {};
        const bestStars =
          parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {};
        const victoryUnlocked = Boolean(parsed.victoryUnlocked) || completed.includes(LEVELS.length);
        return {
          unlockedLevel: unlocked,
          completedLevels: completed,
          bestScores,
          bestStars,
          victoryUnlocked,
        };
      } catch (err) {
        return defaults;
      }
    }

    /**
     * Persists current progression state to localStorage.
     * @private
     */
    _save() {
      try {
        if (global.localStorage) {
          global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        }
      } catch (err) {
        // Ignore storage quota or private-mode restrictions gracefully.
      }
    }

    /**
     * @param {number} levelId
     * @returns {boolean}
     */
    isUnlocked(levelId) {
      return levelId <= this.data.unlockedLevel;
    }

    /**
     * @param {number} levelId
     * @returns {boolean}
     */
    isCompleted(levelId) {
      return this.data.completedLevels.includes(levelId);
    }

    /**
     * @param {number} levelId
     * @returns {number}
     */
    getBestScore(levelId) {
      return Number(this.data.bestScores[levelId]) || 0;
    }

    /**
     * @param {number} levelId
     * @returns {number}
     */
    getBestStars(levelId) {
      return Number(this.data.bestStars && this.data.bestStars[levelId]) || 0;
    }

    /**
     * @returns {number}
     */
    getCompletedCount() {
      return this.data.completedLevels.length;
    }

    /**
     * @returns {boolean}
     */
    isVictoryUnlocked() {
      return Boolean(this.data.victoryUnlocked) || this.isCompleted(LEVELS.length);
    }

    /**
     * @returns {number}
     */
    getTotalScore() {
      let total = 0;
      for (let i = 0; i < LEVELS.length; i += 1) {
        total += this.getBestScore(LEVELS[i].id);
      }
      return total;
    }

    /**
     * @returns {number}
     */
    getTotalStars() {
      let total = 0;
      for (let i = 0; i < LEVELS.length; i += 1) {
        total += this.getBestStars(LEVELS[i].id);
      }
      return total;
    }

    /**
     * Marks a level as completed, records high score & stars, and unlocks the next level
     * (or Final Victory upon completing Level 3).
     * @param {number} levelId
     * @param {number} score
     * @param {number} [stars=1]
     */
    markCompleted(levelId, score, stars = 1) {
      if (!this.data.completedLevels.includes(levelId)) {
        this.data.completedLevels.push(levelId);
      }
      const prevBest = this.getBestScore(levelId);
      if (score > prevBest) {
        this.data.bestScores[levelId] = score;
      }
      const prevStars = this.getBestStars(levelId);
      if (stars > prevStars) {
        this.data.bestStars[levelId] = Math.min(3, Math.max(1, stars));
      }
      if (levelId >= this.data.unlockedLevel && levelId < LEVELS.length) {
        this.data.unlockedLevel = levelId + 1;
      }
      if (levelId >= LEVELS.length) {
        this.data.victoryUnlocked = true;
      }
      this._save();
    }
  }

  Horology.LEVELS = LEVELS;
  Horology.getLevelConfig = getLevelConfig;
  Horology.Progression = new ProgressionManager();
})(window);
