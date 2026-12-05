/**
 * gameState.js
 * Centralized game-state manager, stability calculations, and Level 1 interactive tutorial flow.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class GameStateManager {
    constructor() {
      this.appState = 'boot'; // 'cinematic' | 'menu' | 'briefing' | 'playing' | 'paused' | 'victory' | 'gameover'
      this.currentLevelId = 1;
      this.briefedLevelId = 1;
      this.resetLevelMetrics();
    }

    resetLevelMetrics() {
      this.stability = 100;
      this.cancelHoldTimer = 0;
      this.exitUnlocked = false;
      this.coreRestored = false;
      this.coreRestoreTimer = 0;
      this.elapsedLevelTime = 0;
      this.selectedSplitterId = null;
      this.nearTarget = null;
      this.transientNotice = '';
      this.transientNoticeTimer = 0;
      this.shakeAmount = 0;
      this.prevAllCancelled = false;
      this.prevAnyClash = false;
      this.maxTutorialStep = 1;
      this.lastCheckpoint = null;
      this.capturedMilestones = new Set();
    }

    captureCheckpoint(milestoneKey, label, level, player) {
      if (this.capturedMilestones.has(milestoneKey)) return false;
      this.capturedMilestones.add(milestoneKey);
      this.lastCheckpoint = {
        label,
        x: player.x,
        y: player.y,
        splitterModes: level.splitters.map((s) => s.modeIndex),
        mirrorAngles: level.mirrors.map((m) => m.angleDeg),
        switchCounts: level.switches.map((sw) => sw.toggleCount),
        stabilizerActivated: Boolean(level.stabilizerActivated),
        pulseLocked: Boolean(level.enginePulse && level.enginePulse.locked),
      };
      return true;
    }

    restoreCheckpoint(level, player) {
      const cp = this.lastCheckpoint;
      if (!cp) return false;
      player.x = cp.x;
      player.y = cp.y;
      player.onLadder = false;
      player.crouching = false;
      player.hidden = false;
      player.actionLockTimer = 0;
      player.animState = 'idle';
      level.splitters.forEach((s, idx) => {
        if (typeof cp.splitterModes[idx] === 'number') {
          s.modeIndex = cp.splitterModes[idx];
          s.visualLerp = s.modeIndex;
        }
      });
      level.mirrors.forEach((m, idx) => {
        if (typeof cp.mirrorAngles[idx] === 'number') {
          m.angleDeg = cp.mirrorAngles[idx];
          m.visualAngleDeg = m.angleDeg;
        }
      });
      level.switches.forEach((sw, idx) => {
        if (typeof cp.switchCounts[idx] === 'number') {
          sw.toggleCount = cp.switchCounts[idx];
        }
      });
      level.stabilizerActivated = Boolean(cp.stabilizerActivated);
      if (level.enginePulse) {
        level.enginePulse.locked = Boolean(cp.pulseLocked);
      }
      this.stability = Math.max(70, this.stability);
      this.exitUnlocked = level.stabilizer ? Boolean(level.stabilizerActivated) : false;
      return true;
    }

    updateStability(level, waveSolution, dt) {
      if (waveSolution.allCancelled || level.stabilizerActivated) {
        this.cancelHoldTimer += dt;
        this.stability = Math.min(100, this.stability + level.recoveryRate * dt);
        if (level.stabilizer) {
          this.exitUnlocked = Boolean(level.stabilizerActivated);
        } else if (this.cancelHoldTimer >= GG.CONFIG.WAVE.stabilizeHoldSeconds) {
          this.exitUnlocked = true;
        }
        return false;
      }

      this.cancelHoldTimer = 0;
      this.exitUnlocked = false;
      const clashMult = waveSolution.anyClash ? level.clashDrainMultiplier : 1.0;
      const drain =
        level.stabilityDrainRate *
        Math.max(0.35, waveSolution.maxInstability) *
        clashMult;
      this.stability = Math.max(0, this.stability - drain * dt);
      return this.stability <= 0;
    }

    computeTutorialStep(level, player, waveSolution) {
      const s1 = level.splitters[0];
      const m1 = level.mirrors[0];
      const m2 = level.mirrors[1];
      const m1Aligned = m1.angleDeg % 180 === 135;
      const m2Aligned = m2.angleDeg % 180 === 135;
      const splitActive = s1.modeIndex > 0;
      const antiActive = s1.modes[s1.modeIndex].type === 'anti';

      let step = 1;
      if (waveSolution.allCancelled && this.exitUnlocked) {
        step = 11;
        if (player.x > 1030) step = 12;
      } else if (antiActive && m1Aligned && !m2Aligned) {
        step = player.x > 610 ? 10 : 9;
      } else if (splitActive && m1Aligned && !antiActive) {
        step = 8;
      } else if (splitActive && m1.toggleAppliedOnce && !m1Aligned) {
        step = 7;
      } else if (splitActive && player.x >= 460 && !m1Aligned) {
        step = 6;
      } else if (splitActive && !m1Aligned) {
        step = 5;
      } else if (player.x >= 340 && !splitActive) {
        step = 4;
      } else if (player.x >= 250) {
        step = 3;
      } else if (player.x >= 145) {
        step = 2;
      }

      if (m1.angleDeg !== 45) m1.toggleAppliedOnce = true;
      this.maxTutorialStep = Math.max(this.maxTutorialStep, step);

      const messages = {
        1: 'Welcome, Salvager. Press [A] / [D] to walk right into the cargo hold.',
        2: 'Ahead is the Wave Emitter firing an unstable cyan ripple down the channel.',
        3: 'Approach Wave-Splitter S1 at the brass prism stand.',
        4: 'Press [Q] (or click S1) to shift Splitter S1 and split the wave into two paths.',
        5: 'Walk right to Switch SW1 to control overhead Mirror M1.',
        6: 'Press [E] at SW1: each toggle rotates M1 by exactly 45°. Align M1 to 135°.',
        7: 'Observe the upper wave travel into Channel A! Rotate M1 to 135°.',
        8: 'Shift S1 ([Q]) to ANTI-PHASE (0° / 180°) so both wave arms oppose each other.',
        9: 'Watch the Cannon Ballast rail ahead! Press [Space] inside COVER to hide during red surges.',
        10: 'Approach Switch SW2 (or Mirror M2) and press [E] until M2 reaches 135°.',
        11: 'Opposing phases (0° + 180°) cancelled the ripple to 0%! The Exit Hatch is unlocked.',
        12: 'Walk right to the glowing Exit Hatch and press [E] to complete The Silent Hold!',
      };

      const targets = {
        1: { x: 220, y: 470 },
        2: { x: 220, y: 470 },
        3: { x: 410, y: 465 },
        4: { x: 410, y: 465 },
        5: { x: 515, y: 525 },
        6: { x: 515, y: 525 },
        7: { x: 515, y: 525 },
        8: { x: 410, y: 465 },
        9: { x: 688, y: 485 },
        10: { x: 775, y: 525 },
        11: { x: 1165, y: 475 },
        12: { x: 1165, y: 475 },
      };

      const activeDisplay = Math.min(12, step);
      return {
        pill: `TUTORIAL ${activeDisplay}/12`,
        text: messages[activeDisplay],
        target: targets[activeDisplay],
      };
    }
  }

  GG.GameStateManager = GameStateManager;
})(window);
