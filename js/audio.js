/**
 * audio.js
 * Procedural Web Audio API synthesizer for underwater galleon mechanics, stealth alerts, and UI feedback.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class AudioManager {
    constructor(saveSystem) {
      this.ctx = null;
      this.masterGain = null;
      this.volume = 0.7;
      this.muted = false;
      this.lastStepAt = 0;
      this.lastWaveAt = 0;

      if (saveSystem && saveSystem.data && saveSystem.data.audioSettings) {
        const s = saveSystem.data.audioSettings;
        this.volume = typeof s.sfxVolume === 'number' ? s.sfxVolume : 0.7;
        this.muted = Boolean(s.muted);
      }
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      return this.ctx;
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, Number(val) || 0));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.02
        );
      }
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.02
        );
      }
    }

    _playTone({ freq = 320, endFreq = null, duration = 0.16, type = 'sine', gain = 0.18, delay = 0 }) {
      if (this.muted || this.volume <= 0.001) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain) return;

      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    playUiClick() {
      this._playTone({ freq: 520, endFreq: 760, duration: 0.08, type: 'triangle', gain: 0.12 });
    }

    playFootstep(crouching) {
      const now = performance.now ? performance.now() : Date.now();
      const minGap = crouching ? 420 : 280;
      if (now - this.lastStepAt < minGap) return;
      this.lastStepAt = now;
      this._playTone({
        freq: crouching ? 115 : 155,
        endFreq: 72,
        duration: 0.09,
        type: 'sine',
        gain: crouching ? 0.07 : 0.11,
      });
    }

    playSplitterShift() {
      this._playTone({ freq: 340, endFreq: 680, duration: 0.16, type: 'triangle', gain: 0.17 });
      this._playTone({ freq: 510, endFreq: 860, duration: 0.18, type: 'sine', gain: 0.12, delay: 0.05 });
    }

    playSwitchToggle() {
      this._playTone({ freq: 240, endFreq: 140, duration: 0.1, type: 'square', gain: 0.1 });
    }

    playMirrorRotate() {
      this._playTone({ freq: 410, endFreq: 540, duration: 0.14, type: 'triangle', gain: 0.14, delay: 0.03 });
    }

    playWaveTravel() {
      const now = performance.now ? performance.now() : Date.now();
      if (now - this.lastWaveAt < 180) return;
      this.lastWaveAt = now;
      this._playTone({ freq: 290, endFreq: 620, duration: 0.24, type: 'sine', gain: 0.1 });
    }

    playWarningAlert() {
      this._playTone({ freq: 540, endFreq: 420, duration: 0.16, type: 'sawtooth', gain: 0.11 });
      this._playTone({ freq: 540, endFreq: 420, duration: 0.16, type: 'sawtooth', gain: 0.11, delay: 0.2 });
    }

    playBallastMove() {
      this._playTone({ freq: 95, endFreq: 55, duration: 0.35, type: 'sawtooth', gain: 0.16 });
    }

    playStabilizerLock() {
      [440, 554, 659, 880].forEach((f, idx) => {
        this._playTone({ freq: f, duration: 0.28, type: 'sine', gain: 0.15, delay: idx * 0.07 });
      });
    }

    playLevelComplete() {
      [392, 493.88, 587.33, 783.99].forEach((f, idx) => {
        this._playTone({ freq: f, duration: 0.35, type: 'triangle', gain: 0.16, delay: idx * 0.09 });
      });
    }

    playDefeat() {
      [260, 200, 145, 98].forEach((f, idx) => {
        this._playTone({ freq: f, duration: 0.28, type: 'sawtooth', gain: 0.13, delay: idx * 0.1 });
      });
    }

    testSfx() {
      this.ensureContext();
      this.playStabilizerLock();
    }

    cleanup() {
      if (this.ctx && typeof this.ctx.close === 'function') {
        this.ctx.close().catch(() => {});
        this.ctx = null;
        this.masterGain = null;
      }
    }
  }

  GG.AudioManager = AudioManager;
})(window);
