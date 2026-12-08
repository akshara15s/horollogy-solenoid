/**
 * @fileoverview Zero-dependency Web Audio synthesizer for soft horological chimes,
 * ticks, and pulse feedback with mute toggle.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Generates gentle pastel-toned chimes using Web Audio API without external audio files.
   */
  class SoundManager {
    constructor() {
      this.muted = false;
      this.ctx = null;
    }

    /**
     * Returns whether sound is currently muted.
     * @returns {boolean}
     */
    isMuted() {
      return this.muted;
    }

    /**
     * Toggles mute state and returns the new muted boolean.
     * @returns {boolean}
     */
    toggleMute() {
      this.muted = !this.muted;
      if (!this.muted) {
        this.playClick();
      }
      return this.muted;
    }

    /**
     * Lazily initializes AudioContext on user interaction.
     * @returns {AudioContext|null}
     * @private
     */
    _ensureContext() {
      if (this.muted) {
        return null;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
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
     * Plays a single soft tonal note.
     * @param {number} freq
     * @param {number} duration
     * @param {string} [type='sine']
     * @param {number} [volume=0.08]
     * @param {number} [delay=0]
     * @private
     */
    _tone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
      const ctx = this._ensureContext();
      if (!ctx) {
        return;
      }
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    /**
     * Soft brass UI click.
     */
    playClick() {
      this._tone(660, 0.07, 'triangle', 0.06);
    }

    /**
     * Gentle magnetic plunger lock chime scaled by plunger index.
     * @param {number} index
     */
    playPinLock(index) {
      const notes = [523.25, 659.25, 783.99];
      const f = notes[index % notes.length];
      this._tone(f, 0.16, 'sine', 0.09);
      this._tone(f * 1.5, 0.18, 'triangle', 0.04, 0.05);
    }

    /**
     * Soft warning tone on hazard slip or mistimed pulse.
     */
    playHazard() {
      this._tone(240, 0.18, 'triangle', 0.08);
      this._tone(185, 0.22, 'sine', 0.07, 0.07);
    }

    /**
     * Warm celebratory arpeggio on caliber completion.
     */
    playComplete() {
      const chord = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < chord.length; i += 1) {
        this._tone(chord[i], 0.28, 'sine', 0.08, i * 0.07);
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
