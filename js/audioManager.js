/**
 * audioManager.js
 * Pure Web Audio API procedural sound-effects engine.
 * Synthesizes all underwater, mechanical, wave, and hazard SFX without external assets.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class AudioManager {
    constructor(saveManager) {
      this.saveManager = saveManager;
      const settings = saveManager.data.audioSettings;
      this.volume = settings.sfxVolume ?? 0.75;
      this.muted = Boolean(settings.muted);

      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;

      this.ambienceNodes = null;
      this.ambienceActive = false;

      // Cooldown timestamps (ms) to prevent duplicate/overlapping spam
      this.lastPlayed = {};
    }

    _ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this._syncMasterGain();
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer(2.0);
        return true;
      } catch (_err) {
        return false;
      }
    }

    _createNoiseBuffer(seconds) {
      const length = Math.floor(this.ctx.sampleRate * seconds);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Brown-ish underwater noise
        data[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = data[i];
        data[i] *= 2.8;
      }
      return buffer;
    }

    _syncMasterGain() {
      if (!this.masterGain || !this.ctx) return;
      const target = this.muted ? 0 : Math.max(0, Math.min(1, this.volume));
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }

    unlock() {
      this._ensureContext();
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, val));
      this._syncMasterGain();
      this.saveManager.updateAudioSettings({ sfxVolume: this.volume });
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      this._syncMasterGain();
      this.saveManager.updateAudioSettings({ muted: this.muted });
    }

    _canPlay(key, cooldownMs) {
      const now = performance.now();
      const prev = this.lastPlayed[key] || 0;
      if (now - prev < cooldownMs) return false;
      this.lastPlayed[key] = now;
      return true;
    }

    startAmbience() {
      if (this.ambienceActive) return;
      if (!this._ensureContext()) return;

      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.6);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);

      this.ambienceNodes = { src, filter, gain };
      this.ambienceActive = true;
    }

    stopAmbience() {
      if (!this.ambienceActive || !this.ambienceNodes || !this.ctx) return;
      const { src, gain } = this.ambienceNodes;
      const now = this.ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.08);
        src.stop(now + 0.25);
      } catch (_err) {
        // Already stopped
      }
      this.ambienceNodes = null;
      this.ambienceActive = false;
    }

    cleanup() {
      this.stopAmbience();
    }

    _playTone({
      freqStart,
      freqEnd,
      duration,
      type = 'sine',
      gainStart = 0.2,
      gainEnd = 0.001,
      delay = 0,
      filterFreq = null,
    }) {
      if (this.muted || !this._ensureContext()) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(Math.max(0.0001, gainStart), now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, gainEnd), now + duration);

      if (filterFreq) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, now);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _playNoiseBurst({ duration, filterFreq = 600, filterType = 'bandpass', gainPeak = 0.18, delay = 0 }) {
      if (this.muted || !this._ensureContext()) return;
      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(1.8, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, Math.random() * 0.8, duration + 0.05);
    }

    playBubble() {
      if (!this._canPlay('bubble', 180)) return;
      const base = 360 + Math.random() * 240;
      this._playTone({
        freqStart: base,
        freqEnd: base * 1.85,
        duration: 0.11,
        type: 'sine',
        gainStart: 0.09,
        gainEnd: 0.001,
      });
    }

    playWaterMove() {
      if (!this._canPlay('waterMove', 260)) return;
      this._playNoiseBurst({
        duration: 0.22,
        filterFreq: 420,
        filterType: 'bandpass',
        gainPeak: 0.11,
      });
      this.playBubble();
    }

    playFootstep(crouching = false) {
      const cd = crouching ? 380 : 270;
      if (!this._canPlay('step', cd)) return;
      this._playTone({
        freqStart: crouching ? 85 : 115,
        freqEnd: 48,
        duration: 0.09,
        type: 'triangle',
        gainStart: crouching ? 0.07 : 0.14,
        gainEnd: 0.001,
        filterFreq: 320,
      });
      this._playNoiseBurst({
        duration: 0.07,
        filterFreq: 380,
        gainPeak: crouching ? 0.04 : 0.09,
      });
    }

    playSwitchToggle() {
      if (!this._canPlay('switch', 110)) return;
      this._playTone({
        freqStart: 420,
        freqEnd: 160,
        duration: 0.08,
        type: 'square',
        gainStart: 0.14,
        gainEnd: 0.001,
        filterFreq: 950,
      });
      this._playTone({
        freqStart: 780,
        freqEnd: 520,
        duration: 0.06,
        type: 'triangle',
        gainStart: 0.12,
        gainEnd: 0.001,
        delay: 0.04,
      });
    }

    playMirrorRotate() {
      if (!this._canPlay('mirror', 120)) return;
      // Gear whirr + 45-degree brass detent click
      this._playTone({
        freqStart: 190,
        freqEnd: 290,
        duration: 0.18,
        type: 'sawtooth',
        gainStart: 0.08,
        gainEnd: 0.001,
        filterFreq: 750,
      });
      this._playTone({
        freqStart: 920,
        freqEnd: 620,
        duration: 0.06,
        type: 'sine',
        gainStart: 0.15,
        gainEnd: 0.001,
        delay: 0.14,
      });
    }

    playSplitterShift() {
      if (!this._canPlay('splitter', 130)) return;
      this._playNoiseBurst({ duration: 0.16, filterFreq: 520, gainPeak: 0.12 });
      this._playTone({
        freqStart: 320,
        freqEnd: 640,
        duration: 0.22,
        type: 'sine',
        gainStart: 0.14,
        gainEnd: 0.001,
      });
    }

    playWaveTravel() {
      if (!this._canPlay('waveTravel', 950)) return;
      this._playTone({
        freqStart: 540,
        freqEnd: 590,
        duration: 0.28,
        type: 'sine',
        gainStart: 0.04,
        gainEnd: 0.001,
      });
    }

    playWaveCancel() {
      if (!this._canPlay('cancel', 450)) return;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        this._playTone({
          freqStart: f,
          freqEnd: f * 1.01,
          duration: 0.45,
          type: 'sine',
          gainStart: 0.11,
          gainEnd: 0.001,
          delay: idx * 0.055,
        });
      });
    }

    playFailedAlignment() {
      if (!this._canPlay('failAlign', 500)) return;
      this._playTone({
        freqStart: 175,
        freqEnd: 118,
        duration: 0.3,
        type: 'sawtooth',
        gainStart: 0.12,
        gainEnd: 0.001,
        filterFreq: 550,
      });
      this._playTone({
        freqStart: 184,
        freqEnd: 122,
        duration: 0.3,
        type: 'sawtooth',
        gainStart: 0.09,
        gainEnd: 0.001,
        filterFreq: 550,
      });
    }

    playBallastMove() {
      if (!this._canPlay('ballastMove', 650)) return;
      this._playNoiseBurst({
        duration: 0.35,
        filterFreq: 180,
        filterType: 'lowpass',
        gainPeak: 0.14,
      });
      this._playTone({
        freqStart: 68,
        freqEnd: 52,
        duration: 0.32,
        type: 'triangle',
        gainStart: 0.12,
        gainEnd: 0.001,
      });
    }

    playWarningAlert() {
      if (!this._canPlay('warnAlert', 700)) return;
      this._playTone({
        freqStart: 680,
        freqEnd: 880,
        duration: 0.14,
        type: 'triangle',
        gainStart: 0.16,
        gainEnd: 0.001,
      });
      this._playTone({
        freqStart: 680,
        freqEnd: 880,
        duration: 0.14,
        type: 'triangle',
        gainStart: 0.14,
        gainEnd: 0.001,
        delay: 0.17,
      });
    }

    playCollision() {
      if (!this._canPlay('collision', 400)) return;
      this._playNoiseBurst({
        duration: 0.45,
        filterFreq: 280,
        filterType: 'lowpass',
        gainPeak: 0.35,
      });
      this._playTone({
        freqStart: 140,
        freqEnd: 38,
        duration: 0.45,
        type: 'sawtooth',
        gainStart: 0.25,
        gainEnd: 0.001,
        filterFreq: 420,
      });
    }

    playLevelComplete() {
      if (!this._canPlay('win', 600)) return;
      const chord = [392, 493.88, 587.33, 783.99];
      chord.forEach((f, idx) => {
        this._playTone({
          freqStart: f,
          freqEnd: f,
          duration: 0.65,
          type: 'triangle',
          gainStart: 0.14,
          gainEnd: 0.001,
          delay: idx * 0.09,
        });
      });
    }

    playGameOver() {
      if (!this._canPlay('gameover', 600)) return;
      const seq = [260, 210, 155, 98];
      seq.forEach((f, idx) => {
        this._playTone({
          freqStart: f,
          freqEnd: f * 0.88,
          duration: 0.32,
          type: 'sawtooth',
          gainStart: 0.14,
          gainEnd: 0.001,
          delay: idx * 0.14,
          filterFreq: 520,
        });
      });
    }
  }

  GG.AudioManager = AudioManager;
})(window);
