/**
 * main.js
 * Application entry point, requestAnimationFrame loop, state transitions, and player-world orchestration.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class GalleonInterferometerApp {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.saveSystem = new GG.SaveSystem();
      this.levelManager = new GG.LevelManager();
      this.waveSolver = new GG.WavePhysicsSolver();
      this.interferometer = new GG.InterferometerController();
      this.gameState = new GG.GameStateManager();
      this.audio = new GG.AudioManager(this.saveSystem);
      this.artwork = new GG.ArtworkEngine();
      this.cinematic = new GG.CinematicDirector(this.artwork);
      this.renderer = new GG.GameRenderer(this.canvas, this.artwork);
      this.input = new GG.InputManager(this.canvas);
      this.particles = new GG.AmbientParticles(46);
      this.assetLoader = new GG.AssetLoader();

      this.currentLevel = null;
      this.player = null;
      this.waveSolution = null;
      this.lastTime = 0;
      this.globalTime = 0;
      this.rafId = null;

      this.hud = new GG.HudManager(this.saveSystem, this.levelManager, this.audio, {
        onSkipIntro: () => this._finishIntro(),
        onNewGame: () => this._startLevelBriefing(1),
        onContinue: () => this._startLevelBriefing(this.saveSystem.getHighestUnlockedLevel()),
        onSelectLevel: (id) => this._startLevelBriefing(id),
        onReplayIntro: () => this._playIntro(),
        onStartBriefedLevel: () => this._launchLevel(this.gameState.briefedLevelId),
        onRestartLevel: () => this._launchLevel(this.gameState.currentLevelId),
        onResumeCheckpoint: () => this._resumeCheckpoint(),
        onNextLevel: () => this._launchLevel(Math.min(5, this.gameState.currentLevelId + 1)),
        onPause: () => this._pauseGame(),
        onResume: () => this._resumeGame(),
        onQuitToMenu: () => this._enterMenu(),
      });

      this._onPageHide = () => this.cleanup();
      global.addEventListener('pagehide', this._onPageHide);
      global.GalleonApp = this;
    }

    boot() {
      this.assetLoader.preloadAll().catch(() => {});
      this.hud.refreshMenu();
      this.hud.syncSettingsUi();

      if (this.saveSystem.isIntroCompleted()) {
        this._enterMenu();
      } else {
        this._playIntro();
      }

      this.lastTime = performance.now();
      const tick = (now) => {
        const rawDt = (now - this.lastTime) / 1000;
        this.lastTime = now;
        const dt = Math.min(0.05, Math.max(0.001, rawDt));
        this.globalTime += dt;
        this._update(dt);
        this._render();
        this.input.endFrame();
        this.rafId = global.requestAnimationFrame(tick);
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    _playIntro() {
      this.input.clearAll();
      this.gameState.appState = 'cinematic';
      this.hud.showScreen('cinematic-overlay');
      this.cinematic.start(() => this._finishIntro());
    }

    _finishIntro() {
      this.saveSystem.markIntroCompleted();
      this.cinematic.active = false;
      this._enterMenu();
    }

    _enterMenu() {
      this.input.clearAll();
      this.gameState.appState = 'menu';
      this.hud.refreshMenu();
      this.hud.showScreen('main-menu');
    }

    _startLevelBriefing(levelId) {
      this.input.clearAll();
      this.gameState.appState = 'briefing';
      this.gameState.briefedLevelId = levelId;
      this.hud.showBriefing(levelId);
    }

    _launchLevel(levelId) {
      this.input.clearAll();
      this.currentLevel = this.levelManager.createLevel(levelId);
      this.player = new GG.PlayerController(this.currentLevel.spawn.x, this.currentLevel.spawn.y);
      this.gameState.currentLevelId = levelId;
      this.gameState.resetLevelMetrics();
      this.gameState.appState = 'playing';
      this.waveSolution = this.waveSolver.solve(this.currentLevel);
      this.hud.showScreen('gameplay-hud');
    }

    _pauseGame() {
      if (this.gameState.appState !== 'playing') return;
      this.input.clearAll();
      this.gameState.appState = 'paused';
      this.hud.showPause(this.currentLevel);
    }

    _resumeGame() {
      if (this.gameState.appState !== 'paused') return;
      this.input.clearAll();
      this.gameState.appState = 'playing';
      this.hud.showScreen('gameplay-hud');
    }

    _triggerVictory() {
      this.input.clearAll();
      this.player.setOutcome('victory');
      this.gameState.appState = 'victory';
      if (this.audio) this.audio.playLevelComplete();
      const record = this.saveSystem.recordLevelCompletion(
        this.currentLevel.id,
        this.gameState.elapsedLevelTime,
        this.gameState.stability
      );
      this.hud.showVictory(
        this.currentLevel,
        {
          ...record,
          timeSec: this.gameState.elapsedLevelTime,
          stabilityPct: Math.round(this.gameState.stability),
        },
        this.currentLevel.id === 5
      );
    }

    _triggerGameOver(reason) {
      this.input.clearAll();
      if (this.player) this.player.setOutcome('defeat');
      this.gameState.appState = 'gameover';
      if (this.audio) this.audio.playDefeat();
      const cp = this.gameState.lastCheckpoint;
      this.hud.showGameOver(reason, cp ? cp.label : null);
    }

    _resumeCheckpoint() {
      if (!this.currentLevel || !this.player || !this.gameState.lastCheckpoint) {
        this._launchLevel(this.gameState.currentLevelId);
        return;
      }
      this.input.clearAll();
      const label = this.gameState.lastCheckpoint.label;
      this.gameState.restoreCheckpoint(this.currentLevel, this.player);
      this.gameState.appState = 'playing';
      this.waveSolution = this.waveSolver.solve(this.currentLevel);
      this.hud.showScreen('gameplay-hud');
      this._setNotice(`Resumed Checkpoint: ${label}`, 3.0);
    }

    _executeInteraction(target) {
      if (!target || !this.currentLevel) return;
      const lv = this.currentLevel;

      if (target.kind === 'splitter') {
        const mode = this.interferometer.shiftSplitter(target.obj, this.player, this.audio, this.particles);
        this._setNotice(`${target.id} set to ${mode.name}`);
      } else if (target.kind === 'switch') {
        const deg = this.interferometer.toggleSwitch(target.obj, lv, this.player, this.audio, this.particles);
        if (deg !== null) this._setNotice(`${target.targetMirrorId} rotated to ${deg}°`);
      } else if (target.kind === 'mirror') {
        const deg = this.interferometer.rotateMirror(target.obj, lv, this.player, this.audio, this.particles, true);
        this._setNotice(`${target.id} rotated to ${deg}°`);
      } else if (target.kind === 'stabilizer') {
        if (lv.stabilizerActivated) {
          this._setNotice(`${target.obj.label} is already locked!`);
        } else if (this.waveSolution && this.waveSolution.allCancelled) {
          lv.stabilizerActivated = true;
          if (lv.enginePulse) lv.enginePulse.locked = true;
          this.gameState.exitUnlocked = true;
          this.player.triggerActionAnim('interact', 0.36);
          if (this.audio) this.audio.playStabilizerLock();
          this.particles.spawnBurst(target.obj.x, target.obj.y, '#68E4E0', 18);
          this._setNotice(`${target.obj.label} Locked! Exit Hatch Unlocked!`);
        } else {
          this.player.triggerActionAnim('interact', 0.25);
          this._setNotice('Cancel all channels first before locking the Stabilizer!');
        }
      } else if (target.kind === 'exit') {
        if (this.gameState.exitUnlocked) {
          this._triggerVictory();
        } else {
          this._setNotice(target.prompt);
        }
      }
    }

    _handlePointerClicks() {
      const clicks = this.input.consumeClicks();
      if (!clicks.length || !this.currentLevel || !this.player) return;
      const clickR = GG.CONFIG.PLAYER.clickInteractRadius;
      const pc = this.player.getCenter();

      for (const click of clicks) {
        if (this.audio) this.audio.ensureContext();
        const candidates = [];
        this.currentLevel.splitters.forEach((o) => candidates.push({ kind: 'splitter', id: o.id, obj: o }));
        this.currentLevel.switches.forEach((o) =>
          candidates.push({ kind: 'switch', id: o.id, obj: o, targetMirrorId: o.targetMirrorId })
        );
        this.currentLevel.mirrors.forEach((o) => candidates.push({ kind: 'mirror', id: o.id, obj: o }));
        if (this.currentLevel.stabilizer) {
          candidates.push({
            kind: 'stabilizer',
            id: this.currentLevel.stabilizer.id,
            obj: this.currentLevel.stabilizer,
          });
        }
        if (this.currentLevel.exit) {
          candidates.push({ kind: 'exit', id: 'exit', obj: this.currentLevel.exit });
        }

        let best = null;
        let bestDist = 44;
        for (const c of candidates) {
          const clickDist = Math.hypot(click.x - c.obj.x, click.y - c.obj.y);
          const playerDist = Math.hypot(pc.x - c.obj.x, pc.y - c.obj.y);
          if (clickDist <= bestDist && playerDist <= clickR) {
            bestDist = clickDist;
            best = c;
          }
        }
        if (best) {
          this._executeInteraction(best);
          break;
        }
      }
    }

    _setNotice(msg, sec = 2.6) {
      this.gameState.transientNotice = msg;
      this.gameState.transientNoticeTimer = sec;
    }

    _update(dt) {
      if (this.gameState.appState === 'cinematic') {
        if (this.input.wasPressed('Space') || this.input.wasPressed('Escape')) {
          this._finishIntro();
          return;
        }
        this.cinematic.update(dt);
        return;
      }

      if (this.gameState.appState === 'paused') {
        if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP')) {
          this._resumeGame();
        }
        return;
      }

      if (this.gameState.appState !== 'playing' || !this.currentLevel || !this.player) {
        this.particles.update(dt, this.globalTime);
        return;
      }

      if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP')) {
        this._pauseGame();
        return;
      }
      if (this.input.wasPressed('KeyR')) {
        this._launchLevel(this.currentLevel.id);
        return;
      }

      const lv = this.currentLevel;
      this.gameState.elapsedLevelTime += dt;
      if (this.gameState.transientNoticeTimer > 0) {
        this.gameState.transientNoticeTimer = Math.max(0, this.gameState.transientNoticeTimer - dt);
      }

      if (this.input.wasPressed('Space') || this.input.wasPressed('KeyC')) {
        this.player.toggleCrouch();
      }

      this.player.update(dt, this.input, lv, this.audio);
      this.interferometer.updateEnginePulse(lv, this.gameState.elapsedLevelTime, this.audio);
      this.interferometer.updateVisualInterpolation(lv, dt);

      lv.ballasts.forEach((b) => {
        b.update(dt, this.audio, this.player);
        if (b.checkPlayerHit(this.player)) {
          this._triggerGameOver('Struck by a surging Cannon Ballast! Use Cover [Space] or Upper Catwalks.');
        }
      });
      if (this.gameState.appState !== 'playing') return;

      this.waveSolution = this.waveSolver.solve(lv);
      const destabilized = this.gameState.updateStability(lv, this.waveSolution, dt);
      if (destabilized) {
        this._triggerGameOver('Chamber Structural Stability reached 0% from unchecked wave interference.');
        return;
      }

      if (!this.player.onLadder) {
        if (lv.chambers.length >= 2) {
          lv.chambers.forEach((ch) => {
            const res = this.waveSolution.chamberResults[ch.id];
            if (res && res.cancelled) {
              if (this.gameState.captureCheckpoint(`ch_${ch.id}`, `${ch.id} Cancelled`, lv, this.player)) {
                this._setNotice(`Checkpoint Saved: ${ch.label} Stabilized`, 2.2);
              }
            }
          });
        }
        if (this.waveSolution.allCancelled) {
          if (this.gameState.captureCheckpoint('all_cancelled', 'All Chambers Cancelled', lv, this.player)) {
            this._setNotice('Checkpoint Saved: All Channels Cancelled!', 2.4);
          }
        }
        if (lv.stabilizerActivated) {
          this.gameState.captureCheckpoint('stabilizer_locked', `${lv.stabilizer.label} Locked`, lv, this.player);
        }
      }

      this.gameState.nearTarget = this.interferometer.findNearestInteractable(
        lv,
        this.player,
        this.waveSolution,
        this.gameState.exitUnlocked
      );

      if (this.input.wasPressed('KeyQ')) {
        const sp = this.interferometer.findNearestSplitter(lv, this.player);
        if (sp) {
          this._executeInteraction({ kind: 'splitter', id: sp.id, obj: sp });
          this.waveSolution = this.waveSolver.solve(lv);
        }
      }

      if (this.input.wasPressed('KeyE') || this.input.wasPressed('Enter')) {
        if (this.gameState.nearTarget && this.gameState.nearTarget.kind !== 'ladder') {
          this._executeInteraction(this.gameState.nearTarget);
          this.waveSolution = this.waveSolver.solve(lv);
        }
      }

      this._handlePointerClicks();
      this.particles.update(dt, this.globalTime);

      const allowShake = this.saveSystem.data.gameplaySettings.screenShake !== false;
      const clashShake = allowShake && this.waveSolution.anyClash ? 1.8 : 0;
      const surgeShake =
        allowShake && lv.ballasts.some((b) => b.state === 'surge') ? 1.4 : 0;
      this.gameState.shakeAmount = Math.max(clashShake, surgeShake);

      const tutorialHint =
        lv.id === 1
          ? this.gameState.computeTutorialStep(lv, this.player, this.waveSolution)
          : null;
      this.hud.updateHud(lv, this.player, this.waveSolution, this.gameState, tutorialHint);
    }

    _render() {
      if (this.gameState.appState === 'cinematic') {
        this.cinematic.render(this.renderer.ctx);
        return;
      }
      if (
        (this.gameState.appState === 'playing' ||
          this.gameState.appState === 'paused' ||
          this.gameState.appState === 'victory' ||
          this.gameState.appState === 'gameover') &&
        this.currentLevel &&
        this.player &&
        this.waveSolution
      ) {
        const tutorialHint =
          this.currentLevel.id === 1 && this.saveSystem.data.gameplaySettings.showHints !== false
            ? this.gameState.computeTutorialStep(this.currentLevel, this.player, this.waveSolution)
            : null;
        this.renderer.renderGameplay(
          this.currentLevel,
          this.player,
          this.waveSolution,
          this.gameState,
          this.particles,
          tutorialHint,
          this.globalTime
        );
      } else {
        this.renderer.renderMenuBackdrop(this.globalTime);
      }
    }

    cleanup() {
      if (this.rafId !== null && global.cancelAnimationFrame) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.input) this.input.destroy();
      if (this.renderer) this.renderer.destroy();
      if (this.audio) this.audio.cleanup();
      global.removeEventListener('pagehide', this._onPageHide);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const app = new GalleonInterferometerApp();
    app.boot();
  });

  GG.GalleonInterferometerApp = GalleonInterferometerApp;
})(window);
