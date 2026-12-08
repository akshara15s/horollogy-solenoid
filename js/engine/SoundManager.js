/**
 * @fileoverview Zero-dependency Web Audio synthesizer for original mechanical
 * horology SFX (magnetic pulses, pin-locks, rotating gears, gravity shifts,
 * hazards, level completion), optional music-box BGM, mute & volume controls,
 * and strict browser autoplay-policy compliance.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  const BGM_MELODY = [
    523.25, 659.25, 783.99, 987.77,
    880.0, 783.99, 659.25, 587.33,
    523.25, 659.25, 783.99, 659.25,
    587.33, 659.25, 523.25, 392.0,
  ];

  /**
   * Manages Web Audio synthesis, autoplay gesture unlocking, volume, mute, and BGM.
   */
  class SoundManager {
    constructor() {
      this.muted = false;
      this.musicEnabled = true;
      this.volume = 0.7; // [0, 1]
      this.sfxVolume = 0.85; // [0, 1]
      this.musicVolume = 0.65; // [0, 1]

      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.unlocked = false;

      this._bgmTimer = null;
      this._bgmStep = 0;
      this._gearTickCooldown = 0;

      this._bindAutoplayUnlock();
    }

    /**
     * Waits for a real user gesture before creating or resuming AudioContext.
     * @private
     */
    _bindAutoplayUnlock() {
      if (typeof global.addEventListener !== 'function') {
        return;
      }
      const unlock = () => {
        this.unlocked = true;
        this._ensureContext();
        if (this.musicEnabled && !this.muted && !this._bgmTimer) {
          this._startMusicLoop();
        }
      };
      global.addEventListener('pointerdown', unlock, { passive: true });
      global.addEventListener('keydown', unlock, { passive: true });

      if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            this._stopMusicLoop();
          } else if (this.unlocked && this.musicEnabled && !this.muted) {
            this._startMusicLoop();
          }
        });
      }
    }

    /**
     * @returns {boolean}
     */
    isMuted() {
      return this.muted;
    }

    /**
     * @returns {boolean}
     */
    isMusicEnabled() {
      return this.musicEnabled;
    }

    /**
     * @returns {number}
     */
    getVolume() {
      return this.volume;
    }

    /**
     * @returns {number}
     */
    getSfxVolume() {
      return this.sfxVolume;
    }

    /**
     * @returns {number}
     */
    getMusicVolume() {
      return this.musicVolume;
    }

    /**
     * Exports current audio settings for persistence.
     * @returns {{ muted: boolean, musicEnabled: boolean, volume: number, sfxVolume: number, musicVolume: number }}
     */
    getSettings() {
      return {
        muted: this.muted,
        musicEnabled: this.musicEnabled,
        volume: this.volume,
        sfxVolume: this.sfxVolume,
        musicVolume: this.musicVolume,
      };
    }

    /**
     * Applies saved audio settings safely.
     * @param {Object} settings
     */
    applySettings(settings) {
      if (!settings || typeof settings !== 'object') {
        return;
      }
      if (typeof settings.muted === 'boolean') {
        this.muted = settings.muted;
      }
      if (typeof settings.musicEnabled === 'boolean') {
        this.musicEnabled = settings.musicEnabled;
      }
      if (typeof settings.volume === 'number' && !Number.isNaN(settings.volume)) {
        this.volume = Math.max(0, Math.min(1, settings.volume));
      }
      if (typeof settings.sfxVolume === 'number' && !Number.isNaN(settings.sfxVolume)) {
        this.sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume));
      }
      if (typeof settings.musicVolume === 'number' && !Number.isNaN(settings.musicVolume)) {
        this.musicVolume = Math.max(0, Math.min(1, settings.musicVolume));
      }
      this._syncMasterGain();
      if (this.muted || !this.musicEnabled) {
        this._stopMusicLoop();
      } else if (this.unlocked) {
        this._startMusicLoop();
      }
    }

    /**
     * Sets SFX channel volume in [0, 1].
     * @param {number} value
     * @returns {number}
     */
    setSfxVolume(value) {
      this.sfxVolume = Math.max(0, Math.min(1, Number(value) || 0));
      this._syncMasterGain();
      if (Horology.Progression && Horology.Progression.saveSettings) {
        Horology.Progression.saveSettings(this.getSettings());
      }
      return this.sfxVolume;
    }

    /**
     * Sets Music channel volume in [0, 1].
     * @param {number} value
     * @returns {number}
     */
    setMusicVolume(value) {
      this.musicVolume = Math.max(0, Math.min(1, Number(value) || 0));
      this._syncMasterGain();
      if (Horology.Progression && Horology.Progression.saveSettings) {
        Horology.Progression.saveSettings(this.getSettings());
      }
      return this.musicVolume;
    }

    /**
     * Sets master volume in [0, 1].
     * @param {number} value
     * @returns {number}
     */
    setVolume(value) {
      this.volume = Math.max(0, Math.min(1, Number(value) || 0));
      this._syncMasterGain();
      if (Horology.Progression && Horology.Progression.saveSettings) {
        Horology.Progression.saveSettings(this.getSettings());
      }
      return this.volume;
    }

    /**
     * Adjusts master volume by a relative delta (e.g. +0.15 or -0.15).
     * @param {number} delta
     * @returns {number}
     */
    stepVolume(delta) {
      const next = Math.round((this.volume + delta) * 100) / 100;
      return this.setVolume(next);
    }

    /**
     * Toggles mute state and returns the new muted boolean.
     * @returns {boolean}
     */
    toggleMute() {
      this.muted = !this.muted;
      this._syncMasterGain();
      if (this.muted) {
        this._stopMusicLoop();
      } else {
        this.unlocked = true;
        this._ensureContext();
        this.playClick();
        if (this.musicEnabled) {
          this._startMusicLoop();
        }
      }
      if (Horology.Progression && Horology.Progression.saveSettings) {
        Horology.Progression.saveSettings(this.getSettings());
      }
      return this.muted;
    }

    /**
     * Toggles optional background music and returns the new musicEnabled boolean.
     * @returns {boolean}
     */
    toggleMusic() {
      this.musicEnabled = !this.musicEnabled;
      if (!this.musicEnabled || this.muted) {
        this._stopMusicLoop();
      } else if (this.unlocked) {
        this._ensureContext();
        this._startMusicLoop();
      }
      if (Horology.Progression && Horology.Progression.saveSettings) {
        Horology.Progression.saveSettings(this.getSettings());
      }
      return this.musicEnabled;
    }

    /**
     * Updates Web Audio master, SFX, and Music gain nodes.
     * @private
     */
    _syncMasterGain() {
      if (!this.ctx) {
        return;
      }
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        const target = this.muted ? 0 : this.volume;
        this.masterGain.gain.setValueAtTime(target, now);
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, now);
      }
      if (this.musicGain) {
        this.musicGain.gain.setValueAtTime(this.musicEnabled ? this.musicVolume : 0, now);
      }
    }

    /**
     * Lazily initializes AudioContext strictly after a user gesture (autoplay-safe).
     * @returns {AudioContext|null}
     * @private
     */
    _ensureContext() {
      if (this.muted || !this.unlocked) {
        return null;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();
          this.sfxGain.connect(this.masterGain);
          this.musicGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);
          this._syncMasterGain();
        } catch (err) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    /**
     * Schedules a gentle synthesized tone routed through SFX or Music channel gain.
     * @private
     */
    _tone(freq, duration, type = 'sine', volume = 0.08, delay = 0, slideToFreq = null, bus = 'sfx') {
      const ctx = this._ensureContext();
      if (!ctx || !this.masterGain) {
        return;
      }
      const targetBus = bus === 'music' ? (this.musicGain || this.masterGain) : (this.sfxGain || this.masterGain);
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(targetBus);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    /**
     * Starts gentle music-box pocketwatch waltz background loop.
     * @private
     */
    _startMusicLoop() {
      if (this._bgmTimer || this.muted || !this.musicEnabled) {
        return;
      }
      this._bgmTimer = global.setInterval(() => {
        if (this.muted || !this.musicEnabled || !this.unlocked) {
          return;
        }
        const freq = BGM_MELODY[this._bgmStep % BGM_MELODY.length];
        this._tone(freq, 0.36, 'sine', 0.026, 0, null, 'music');
        if (this._bgmStep % 4 === 0) {
          this._tone(freq * 0.5, 0.52, 'triangle', 0.018, 0, null, 'music');
        }
        this._bgmStep += 1;
      }, 480);
    }

    /**
     * Stops the background music loop cleanly.
     * @private
     */
    _stopMusicLoop() {
      if (this._bgmTimer) {
        global.clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
    }

    /**
     * Soft brass UI click.
     */
    playClick() {
      this._tone(660, 0.07, 'triangle', 0.06);
    }

    /**
     * Magnetic solenoid pulse sound (coil hum + brisk electromagnetic snap).
     * @param {number} [index=0]
     */
    playMagneticPulse(index = 0) {
      const base = 220 + (index % 4) * 40;
      this._tone(base, 0.11, 'triangle', 0.065, 0, base * 1.45);
      this._tone(base * 2, 0.08, 'sine', 0.04, 0.02);
    }

    /**
     * Gentle magnetic plunger lock chime scaled by plunger index.
     * @param {number} index
     */
    playPinLock(index) {
      const notes = [523.25, 659.25, 783.99, 987.77];
      const f = notes[index % notes.length];
      this._tone(f, 0.16, 'sine', 0.09);
      this._tone(f * 1.5, 0.18, 'triangle', 0.045, 0.05);
    }

    /**
     * Subtle escapement gear tick sound (rate-limited so it never crowds the mix).
     * @param {number} [dt=0]
     */
    playGearTick(dt = 0) {
      this._gearTickCooldown = Math.max(0, this._gearTickCooldown - dt);
      if (this._gearTickCooldown > 0) {
        return;
      }
      this._gearTickCooldown = 0.9;
      this._tone(1120, 0.028, 'triangle', 0.018, 0, 780);
    }

    /**
     * Soft warning tone on hazard slip or mistimed pulse.
     */
    playHazard() {
      this._tone(240, 0.18, 'triangle', 0.085, 0, 170);
      this._tone(185, 0.22, 'sine', 0.07, 0.07);
    }

    /**
     * Warm celebratory arpeggio on caliber completion.
     */
    playComplete() {
      const chord = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < chord.length; i += 1) {
        this._tone(chord[i], 0.28, 'sine', 0.085, i * 0.07);
      }
    }

    /**
     * Gentle harmonic sweep on 90-degree clockwise gravity rotation.
     */
    playGravityShift() {
      this._tone(392.0, 0.16, 'sine', 0.07, 0);
      this._tone(523.25, 0.22, 'triangle', 0.07, 0.06);
      this._tone(659.25, 0.24, 'sine', 0.06, 0.12);
    }
  }

  Horology.Sound = new SoundManager();
})(window);
