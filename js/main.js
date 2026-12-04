/**
 * main.js
 * Main game loop, state machine, interaction logic, Level 1 tutorial progression, and coordination.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class GameController {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.save = new GG.SaveManager();
      this.assets = new GG.AssetLoader();
      this.assets.preloadAll();
      this.audio = new GG.AudioManager(this.save);
      this.artwork = new GG.ArtworkFactory();
      this.solver = new GG.WavePhysicsSolver();
      this.interferometer = new GG.InterferometerController();
      this.renderer = new GG.GameRenderer(this.canvas, this.artwork);
      this.input = new GG.InputManager(this.canvas);
      this.cinematic = new GG.CinematicController(this.artwork, this.audio);

      this.menuParticles = new GG.AmbientParticles(42);
      this.state = new GG.GameStateManager();
      this.appState = 'boot'; // 'cinematic' | 'menu' | 'briefing' | 'playing' | 'paused' | 'victory' | 'gameover'

      this.currentLevelId = 1;
      this.briefedLevelId = 1;
      this.level = null;
      this.player = null;
      this.particles = null;
      this.waveSolution = null;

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

      this.ui = new GG.UIManager(this.save, this.audio, {
        onSkipIntro: () => this.finishCinematic(),
        onReplayIntro: () => this.startCinematic(),
        onPlay: () => {
          const nextId = this.save.getHighestUnlockedLevel();
          this.openBriefing(nextId);
        },
        onSelectLevel: (id) => this.openBriefing(id),
        onStartBriefedLevel: () => this.startLevel(this.briefedLevelId),
        onPause: () => this.pauseGame(),
        onResume: () => this.resumeGame(),
        onRestartLevel: () => this.startLevel(this.currentLevelId),
        onVictoryContinue: () => this.handleVictoryContinue(),
        onReturnToMenu: () => this.returnToMenu(),
        onExitAttempt: () => this.handleExitAttempt(),
      });

      this.lastFrameTime = performance.now();
      this.totalTime = 0;
      this.rafId = null;

      this._boot();
    }

    _boot() {
      if (!this.save.isIntroCompleted()) {
        this.startCinematic();
      } else {
        this.returnToMenu();
      }
      this.rafId = global.requestAnimationFrame((ts) => this._loop(ts));
    }

    startCinematic() {
      this.audio.stopAmbience();
      this.appState = 'cinematic';
      this.ui.showScreen('cinematic');
      this.cinematic.start(() => this.finishCinematic());
    }

    finishCinematic() {
      this.cinematic.stop();
      this.save.markIntroCompleted();
      this.returnToMenu();
    }

    returnToMenu() {
      this.cinematic.stop();
      this.audio.stopAmbience();
      this.input.clearAll();
      this.appState = 'menu';
      this.ui.showMainMenu();
    }

    openBriefing(levelId) {
      const def = GG.LEVEL_DEFS[levelId];
      if (!def || !this.save.isLevelUnlocked(levelId)) return;
      this.briefedLevelId = levelId;
      this.appState = 'briefing';
      this.ui.showBriefing(def);
    }

    startLevel(levelId) {
      const def = GG.LEVEL_DEFS[levelId];
      if (!def) return;

      this.currentLevelId = levelId;
      this.state.currentLevelId = levelId;
      this.state.resetLevelMetrics();
      this.level = GG.createLevelInstance(levelId);
      this.player = new GG.PlayerController(def.spawn.x, def.spawn.y);
      this.particles = new GG.AmbientParticles(46);

      this.stability = 100;
      this.cancelHoldTimer = 0;
      this.exitUnlocked = false;
      this.coreRestored = false;
      this.coreRestoreTimer = 0;
      this.elapsedLevelTime = 0;
      this.selectedSplitterId = this.level.splitters[0] ? this.level.splitters[0].id : null;
      this.nearTarget = null;
      this.transientNotice = '';
      this.transientNoticeTimer = 0;
      this.shakeAmount = 0;
      this.maxTutorialStep = 1;

      this.waveSolution = this.solver.solve(this.level);
      this.prevAllCancelled = this.waveSolution.allCancelled;
      this.prevAnyClash = this.waveSolution.anyClash;

      this.input.clearAll();
      this.appState = 'playing';
      this.ui.showGameplayHUD(def);
      this.audio.startAmbience();
    }

    pauseGame() {
      if (this.appState !== 'playing') return;
      this.appState = 'paused';
      this.audio.stopAmbience();
      this.input.clearAll();
      this.ui.showScreen('pause');
    }

    resumeGame() {
      if (this.appState !== 'paused') return;
      this.appState = 'playing';
      this.ui.showGameplayHUD(GG.LEVEL_DEFS[this.currentLevelId]);
      this.audio.startAmbience();
    }

    handleVictoryContinue() {
      const nextId = this.currentLevelId + 1;
      if (GG.CONFIG.PLAYABLE_LEVEL_IDS.includes(nextId) && this.save.isLevelUnlocked(nextId)) {
        this.openBriefing(nextId);
      } else {
        this.returnToMenu();
      }
    }

    handleExitAttempt() {
      this.save.save();
      this.ui.showScreen('exit');
      try {
        global.close();
      } catch (_err) {
        // Browsers ignore window.close() for non-script-opened tabs; exit modal informs user cleanly.
      }
    }

    _loop(timestamp) {
      const dt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastFrameTime) / 1000));
      this.lastFrameTime = timestamp;
      this.totalTime += dt;

      this._handleGlobalKeys();

      this.renderer.beginFrame();

      if (this.appState === 'cinematic') {
        const info = this.cinematic.update(dt);
        if (info) {
          this.ui.updateCinematic(info);
          this.cinematic.render(this.renderer.ctx);
        }
      } else if (this.appState === 'playing') {
        this._updateGameplay(dt);
        this.renderer.renderGameplay(
          {
            level: this.level,
            player: this.player,
            waveSolution: this.waveSolution,
            particles: this.particles,
            nearTarget: this.nearTarget,
            selectedSplitterId: this.selectedSplitterId,
            exitUnlocked: this.exitUnlocked,
            coreRestored: this.coreRestored,
            stability: this.stability,
            tutorialTarget:
              this.level.hasTutorial && this.save.data.gameplaySettings.showHints
                ? this.state.computeTutorialStep(this.level, this.player, this.waveSolution).target
                : null,
            shakeAmount: this.save.data.gameplaySettings.screenShake ? this.shakeAmount : 0,
          },
          this.totalTime
        );
      } else if (
        this.appState === 'paused' ||
        this.appState === 'victory' ||
        this.appState === 'gameover'
      ) {
        // Render frozen chamber backdrop beneath modal
        if (this.level && this.player && this.waveSolution) {
          this.renderer.renderGameplay(
            {
              level: this.level,
              player: this.player,
              waveSolution: this.waveSolution,
              particles: this.particles,
              nearTarget: null,
              selectedSplitterId: this.selectedSplitterId,
              exitUnlocked: this.exitUnlocked,
              coreRestored: this.coreRestored,
              shakeAmount: 0,
            },
            this.totalTime
          );
        }
      } else {
        this.menuParticles.update(dt, this.totalTime);
        this.renderer.renderMenuBackdrop(this.totalTime, this.menuParticles);
      }

      this.input.endFrame();
      this.rafId = global.requestAnimationFrame((ts) => this._loop(ts));
    }

    _handleGlobalKeys() {
      if (this.input.wasPressed('Escape')) {
        if (this.appState === 'playing') {
          this.pauseGame();
        } else if (this.appState === 'paused') {
          if (!this.ui.screens.settings.classList.contains('hidden')) {
            this.ui.showScreen('pause');
          } else {
            this.resumeGame();
          }
        } else if (this.appState === 'cinematic') {
          this.finishCinematic();
        } else if (this.appState === 'briefing' || this.appState === 'menu') {
          this.ui.showMainMenu();
          this.appState = 'menu';
        }
      }

      if (this.input.wasPressed('Enter')) {
        if (this.appState === 'briefing') {
          this.startLevel(this.briefedLevelId);
        }
      }

      if (this.input.wasPressed('KeyR')) {
        if (this.appState === 'playing' || this.appState === 'paused' || this.appState === 'gameover') {
          this.startLevel(this.currentLevelId);
        }
      }
    }

    _updateGameplay(dt) {
      if (this.coreRestored) {
        this.coreRestoreTimer += dt;
        this.particles.update(dt, this.totalTime);
        if (Math.random() < dt * 8 && this.level.centralCore) {
          this.particles.spawnBurst(this.level.centralCore.x, this.level.centralCore.y - 10, '#68E4E0', 6);
        }
        if (this.coreRestoreTimer >= 2.1) {
          this._triggerVictory();
        }
        return;
      }

      this.elapsedLevelTime += dt;
      if (this.shakeAmount > 0) this.shakeAmount = Math.max(0, this.shakeAmount - dt * 22);
      if (this.transientNoticeTimer > 0) {
        this.transientNoticeTimer = Math.max(0, this.transientNoticeTimer - dt);
      }

      // 0. Update Engine Pulse / Core Sync cycle if active
      this.interferometer.updateEnginePulse(this.level, this.elapsedLevelTime, this.audio);

      // 1. Stealth crouch toggle
      if (this.input.wasPressed('Space')) {
        if (this.player.toggleCrouch()) {
          this.audio.playBubble();
        }
      }

      // 2. Player movement & ladder climbing
      this.player.update(dt, this.input, this.level, this.audio);
      if (Math.abs(this.player.vx) > 20 && !this.player.crouching && Math.random() < dt * 7) {
        this.particles.spawnRipple(this.player.x, this.player.y - 2, 24, 'rgba(104, 228, 224, 0.75)');
      }

      // 3. Smooth visual interpolation on mirrors & splitters
      this.interferometer.updateVisualInterpolation(this.level, dt);

      // 4. Proximity detection for interactive machinery
      this.nearTarget = this.interferometer.findNearestInteractable(
        this.level,
        this.player,
        this.waveSolution,
        this.exitUnlocked
      );

      // 5. Keyboard E / Q & Mouse click interactions
      if (this.input.wasPressed('KeyE')) {
        if (this.nearTarget) {
          this._activateTarget(this.nearTarget);
        }
      }

      if (this.input.wasPressed('KeyQ')) {
        const nearSplitter = this.interferometer.findNearestSplitter(this.level, this.player);
        if (nearSplitter) {
          this.selectedSplitterId = nearSplitter.id;
          this._shiftSplitter(nearSplitter);
        } else {
          this._setNotice('Walk closer to a Wave-Splitter to shift it with [Q]');
        }
      }

      const clicks = this.input.consumeClicks();
      for (const click of clicks) {
        this._handleCanvasClick(click.x, click.y);
      }

      // 6. Solve real-time wave propagation & interference
      this.waveSolution = this.solver.solve(this.level);

      if (this.waveSolution.allCancelled && !this.prevAllCancelled) {
        this.audio.playWaveCancel();
        this.level.chambers.forEach((ch) => {
          this.particles.spawnBurst(ch.x, ch.y, '#68E4E0', 20);
        });
      } else if (this.waveSolution.anyClash && !this.prevAnyClash) {
        this.audio.playFailedAlignment();
        this.shakeAmount = Math.max(this.shakeAmount, 5);
      }
      this.prevAllCancelled = this.waveSolution.allCancelled;
      this.prevAnyClash = this.waveSolution.anyClash;

      // 7. Stability meter & Exit unlock
      const collapsed = this.state.updateStability(this.level, this.waveSolution, dt);
      this.stability = this.state.stability;
      this.cancelHoldTimer = this.state.cancelHoldTimer;
      this.exitUnlocked = this.state.exitUnlocked;
      if (collapsed) {
        this._triggerGameOver('Interferometer resonance collapsed! Destructive ripples overwhelmed the hull.');
        return;
      }

      // 8. Cannon Ballast update & collision check
      for (const b of this.level.ballasts) {
        b.update(dt, this.audio, this.player);
        if (b.state === 'surge') {
          this.shakeAmount = Math.max(this.shakeAmount, 2.2);
        }
        if (b.checkPlayerHit(this.player)) {
          this.audio.playCollision();
          this.shakeAmount = 14;
          this.particles.spawnBurst(this.player.x, this.player.y - 30, '#E7A33B', 18);
          this._triggerGameOver('Struck by surging cannon ballast! Crouch [Space] inside cargo cover when the warning flashes.');
          return;
        }
      }

      // 9. Particles & HUD
      this.particles.update(dt, this.totalTime);
      const hudTarget = this.transientNoticeTimer > 0
        ? { prompt: this.transientNotice }
        : this.nearTarget;

      const tutStep = this.level.hasTutorial
        ? this.state.computeTutorialStep(this.level, this.player, this.waveSolution)
        : null;
      this.ui.updateHUD({
        stability: this.stability,
        waveSolution: this.waveSolution,
        level: this.level,
        player: this.player,
        nearTarget: hudTarget,
        tutorialStep: tutStep,
        exitUnlocked: this.exitUnlocked,
        elapsedTime: this.elapsedLevelTime,
      });
    }

    _handleCanvasClick(x, y) {
      const pc = this.player.getCenter();
      const reach = GG.CONFIG.PLAYER.clickInteractRadius;

      for (const sw of this.level.switches) {
        if (Math.hypot(x - sw.x, y - sw.y) <= 34) {
          if (Math.hypot(pc.x - sw.x, pc.y - sw.y) <= reach) {
            this._toggleSwitch(sw);
          } else {
            this._setNotice(`Move closer to Switch ${sw.id} to toggle it!`);
          }
          return;
        }
      }

      for (const sp of this.level.splitters) {
        if (Math.hypot(x - sp.x, y - sp.y) <= 38) {
          if (Math.hypot(pc.x - sp.x, pc.y - sp.y) <= reach) {
            this.selectedSplitterId = sp.id;
            this._shiftSplitter(sp);
          } else {
            this._setNotice(`Move closer to Splitter ${sp.id} to shift it!`);
          }
          return;
        }
      }

      if (this.level.stabilizer) {
        const st = this.level.stabilizer;
        if (Math.hypot(x - st.x, y - st.y) <= 44) {
          if (Math.hypot(pc.x - st.x, pc.y - st.y) <= reach) {
            this._activateStabilizer();
          } else {
            this._setNotice(`Move closer to ${st.label} to activate it!`);
          }
          return;
        }
      }

      if (this.level.exit && Math.hypot(x - this.level.exit.x, y - this.level.exit.y) <= 48) {
        if (this.exitUnlocked && Math.hypot(pc.x - this.level.exit.x, pc.y - this.level.exit.y) <= reach) {
          this._triggerVictory();
        } else if (!this.exitUnlocked) {
          this._setNotice('Stabilize the interferometer first to unlock the Exit Hatch!');
        }
      }
    }

    _activateTarget(target) {
      if (target.kind === 'switch') {
        this._toggleSwitch(target.obj);
      } else if (target.kind === 'splitter') {
        this.selectedSplitterId = target.obj.id;
        this._shiftSplitter(target.obj);
      } else if (target.kind === 'stabilizer') {
        this._activateStabilizer();
      } else if (target.kind === 'exit') {
        if (this.exitUnlocked) {
          this._triggerVictory();
        } else {
          this._setNotice('Channel waves are still unstable! Cancel ripples first.');
          this.audio.playFailedAlignment();
        }
      }
    }

    _activateStabilizer() {
      const st = this.level.stabilizer;
      if (!st || this.level.stabilizerActivated) return;
      if (!this.waveSolution.allCancelled) {
        this._setNotice('All required channels must be cancelled before locking the stabilizer!');
        this.audio.playFailedAlignment();
        return;
      }

      this.level.stabilizerActivated = true;
      if (this.level.enginePulse) {
        this.level.enginePulse.locked = true;
      }
      this.player.triggerActionAnim('interact', 0.4);
      this.audio.playWaveCancel();
      this.particles.spawnBurst(st.x, st.y - 16, '#68E4E0', 22);

      if (st.isFinalCore) {
        // Level 5 Final Restoration Sequence: halt ballasts, dissolve ripples, glow steadily
        this.level.ballasts.forEach((b) => b.halt());
        this.coreRestored = true;
        this.coreRestoreTimer = 0;
        this.player.setOutcome('victory');
        this.audio.playLevelComplete();
        if (this.level.centralCore) {
          this.particles.spawnBurst(this.level.centralCore.x, this.level.centralCore.y, '#68E4E0', 36);
        }
        this._setNotice('THE INTERFEROMETER IS RESTORED!');
      } else {
        this.exitUnlocked = true;
        this._setNotice(`${st.label} locked! Exit Hatch unlocked.`);
      }
    }

    _shiftSplitter(splitter) {
      this.interferometer.shiftSplitter(splitter, this.player, this.audio, this.particles);
    }

    _toggleSwitch(sw) {
      this.interferometer.toggleSwitch(sw, this.level, this.player, this.audio, this.particles);
    }

    _setNotice(text) {
      this.transientNotice = text;
      this.transientNoticeTimer = 2.0;
    }

    _triggerVictory() {
      this.appState = 'victory';
      this.player.setOutcome('victory');
      this.audio.stopAmbience();
      this.audio.playLevelComplete();

      const def = GG.LEVEL_DEFS[this.currentLevelId];
      const record = this.save.recordLevelCompletion(
        this.currentLevelId,
        this.elapsedLevelTime,
        this.stability
      );
      const nextId = this.currentLevelId + 1;
      const hasNext = GG.CONFIG.PLAYABLE_LEVEL_IDS.includes(nextId);

      this.ui.showVictory(def, this.elapsedLevelTime, this.stability, record, hasNext);
    }

    _triggerGameOver(reason) {
      this.appState = 'gameover';
      this.player.setOutcome('defeat');
      this.audio.stopAmbience();
      this.audio.playGameOver();
      this.ui.showGameOver(reason);
    }

    destroy() {
      if (this.rafId !== null) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.cinematic.stop();
      this.audio.cleanup();
      this.input.destroy();
      this.renderer.destroy();
    }
  }

  global.addEventListener('DOMContentLoaded', () => {
    GG.game = new GameController();
  });
  global.addEventListener('pagehide', () => {
    if (GG.game) GG.game.destroy();
  });
})(window);
