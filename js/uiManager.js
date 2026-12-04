/**
 * uiManager.js
 * Manages all menus, modals, level cards, settings controls, cinematic subtitles, and HUD updates.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class UIManager {
    constructor(saveManager, audioManager, handlers) {
      this.save = saveManager;
      this.audio = audioManager;
      this.handlers = handlers;

      this.screens = {
        cinematic: document.getElementById('cinematic-overlay'),
        menu: document.getElementById('main-menu'),
        levelSelect: document.getElementById('level-select-screen'),
        manual: document.getElementById('how-to-play-screen'),
        settings: document.getElementById('settings-screen'),
        credits: document.getElementById('credits-screen'),
        briefing: document.getElementById('level-intro-screen'),
        hud: document.getElementById('gameplay-hud'),
        pause: document.getElementById('pause-screen'),
        victory: document.getElementById('victory-screen'),
        gameover: document.getElementById('gameover-screen'),
        exit: document.getElementById('exit-modal'),
      };

      this.settingsReturnTo = 'menu';
      this._bindButtons();
      this._syncSettingsUI();
    }

    _bindButtons() {
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            this.audio.unlock();
            fn();
          });
        }
      };

      bind('btn-skip-intro', () => this.handlers.onSkipIntro());
      bind('btn-play', () => this.handlers.onPlay());
      bind('btn-level-select', () => this.showLevelSelect());
      bind('btn-how-to-play', () => this.showScreen('manual'));
      bind('btn-settings', () => this.openSettings('menu'));
      bind('btn-credits', () => this.showScreen('credits'));
      bind('btn-replay-intro', () => this.handlers.onReplayIntro());
      bind('btn-exit', () => this.handlers.onExitAttempt());

      bind('btn-level-back', () => this.showMainMenu());
      bind('btn-manual-back', () => this.showMainMenu());
      bind('btn-credits-back', () => this.showMainMenu());
      bind('btn-settings-back', () => {
        if (this.settingsReturnTo === 'pause') {
          this.showScreen('pause');
        } else {
          this.showMainMenu();
        }
      });

      bind('btn-reset-progress', () => {
        this.save.resetProgressKeepSettings();
        this.refreshMenuProgress();
        this.renderLevelCards();
      });

      bind('btn-test-sfx', () => {
        this.audio.playWaterMove();
        this.audio.playSwitchToggle();
      });

      bind('btn-briefing-menu', () => this.showMainMenu());
      bind('btn-briefing-start', () => this.handlers.onStartBriefedLevel());

      bind('btn-hud-restart', () => this.handlers.onRestartLevel());
      bind('btn-hud-pause', () => this.handlers.onPause());

      bind('btn-pause-resume', () => this.handlers.onResume());
      bind('btn-pause-restart', () => this.handlers.onRestartLevel());
      bind('btn-pause-settings', () => this.openSettings('pause'));
      bind('btn-pause-menu', () => this.handlers.onReturnToMenu());

      bind('btn-victory-continue', () => this.handlers.onVictoryContinue());
      bind('btn-victory-replay', () => this.handlers.onRestartLevel());
      bind('btn-victory-menu', () => this.handlers.onReturnToMenu());

      bind('btn-gameover-restart', () => this.handlers.onRestartLevel());
      bind('btn-gameover-menu', () => this.handlers.onReturnToMenu());

      bind('btn-exit-stay', () => this.showMainMenu());

      // Settings inputs
      const volSlider = document.getElementById('setting-sfx-volume');
      const volLabel = document.getElementById('setting-sfx-volume-label');
      const muteBox = document.getElementById('setting-mute');
      const hintsBox = document.getElementById('setting-hints');
      const shakeBox = document.getElementById('setting-shake');

      volSlider.addEventListener('input', () => {
        this.audio.unlock();
        const pct = Number(volSlider.value);
        volLabel.textContent = `${pct}%`;
        this.audio.setVolume(pct / 100);
      });

      muteBox.addEventListener('change', () => {
        this.audio.unlock();
        this.audio.setMuted(muteBox.checked);
      });

      hintsBox.addEventListener('change', () => {
        this.save.updateGameplaySettings({ showHints: hintsBox.checked });
      });

      shakeBox.addEventListener('change', () => {
        this.save.updateGameplaySettings({ screenShake: shakeBox.checked });
      });
    }

    _syncSettingsUI() {
      const { audioSettings, gameplaySettings } = this.save.data;
      const pct = Math.round((audioSettings.sfxVolume ?? 0.75) * 100);
      document.getElementById('setting-sfx-volume').value = String(pct);
      document.getElementById('setting-sfx-volume-label').textContent = `${pct}%`;
      document.getElementById('setting-mute').checked = Boolean(audioSettings.muted);
      document.getElementById('setting-hints').checked = Boolean(gameplaySettings.showHints);
      document.getElementById('setting-shake').checked = Boolean(gameplaySettings.screenShake);
    }

    hideAllScreens() {
      Object.values(this.screens).forEach((el) => el.classList.add('hidden'));
    }

    showScreen(key) {
      this.hideAllScreens();
      if (this.screens[key]) {
        this.screens[key].classList.remove('hidden');
      }
    }

    showMainMenu() {
      this.refreshMenuProgress();
      this.showScreen('menu');
    }

    refreshMenuProgress() {
      const doneCount = GG.CONFIG.PLAYABLE_LEVEL_IDS.filter((id) =>
        this.save.isLevelCompleted(id)
      ).length;
      const playBtn = document.getElementById('btn-play');
      playBtn.textContent = doneCount > 0 ? 'Continue Expedition' : 'Play';
      document.getElementById('menu-progress-summary').textContent =
        `Chamber Progress: ${doneCount} / ${GG.CONFIG.PLAYABLE_LEVEL_IDS.length} Stabilized`;
    }

    openSettings(returnTo = 'menu') {
      this.settingsReturnTo = returnTo;
      this._syncSettingsUI();
      this.showScreen('settings');
    }

    showLevelSelect() {
      this.renderLevelCards();
      this.showScreen('levelSelect');
    }

    renderLevelCards() {
      const grid = document.getElementById('level-cards-grid');
      grid.innerHTML = '';

      GG.CONFIG.PLAYABLE_LEVEL_IDS.forEach((id) => {
        const def = GG.LEVEL_DEFS[id];
        const unlocked = this.save.isLevelUnlocked(id);
        const completed = this.save.isLevelCompleted(id);
        const bestTime = this.save.getBestTime(id);
        const bestScore = this.save.getBestScore(id);
        const bestRank = this.save.getBestRank(id);

        const card = document.createElement('div');
        card.className = `level-card ${unlocked ? 'unlocked' : 'locked'}`;

        const badgeClass = completed ? 'completed' : unlocked ? 'available' : 'locked';
        const badgeText = completed ? (bestRank ? `${bestRank} · Stabilized` : 'Stabilized') : unlocked ? 'Unlocked' : 'Locked';

        card.innerHTML = `
          <div>
            <div class="level-card-top">
              <span class="level-tag">${def.badge} · ${def.difficulty.toUpperCase()}</span>
              <span class="status-badge ${badgeClass}">${badgeText}</span>
            </div>
            <h3>${def.title}</h3>
            <p>${def.briefingStory}</p>
          </div>
          <div class="level-meta">
            <span>Best Time: ${bestTime !== null ? `${bestTime}s` : '—'}</span>
            <span>Best Score: ${bestScore !== null ? bestScore : '—'}</span>
          </div>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `brass-btn ${unlocked ? 'primary-btn' : ''}`;
        btn.disabled = !unlocked;
        btn.textContent = completed ? 'Replay Chamber' : unlocked ? 'Enter Chamber' : 'Locked';
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.handlers.onSelectLevel(id);
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
    }

    showBriefing(levelDef) {
      document.getElementById('briefing-badge').textContent = `${levelDef.badge} · ${levelDef.difficulty.toUpperCase()}`;
      document.getElementById('briefing-title').textContent = levelDef.title;
      document.getElementById('briefing-story').textContent = levelDef.briefingStory;
      document.getElementById('briefing-objective').textContent = `Objective: ${levelDef.objectiveSummary}`;
      this.showScreen('briefing');
    }

    showGameplayHUD(levelDef) {
      this.hideAllScreens();
      this.screens.hud.classList.remove('hidden');
      document.getElementById('hud-level-label').textContent = levelDef.title.toUpperCase();
      document.getElementById('hud-objective-text').textContent = levelDef.objectiveSummary;
      document.getElementById('pause-level-name').textContent = levelDef.title;
    }

    updateCinematic(info) {
      if (!info) return;
      document.getElementById('cinematic-scene-tag').textContent = info.scene.tag;
      document.getElementById('cinematic-subtitle-text').textContent = info.scene.narration;

      const progEl = document.getElementById('cinematic-progress-fill');
      if (progEl) {
        progEl.style.width = `${Math.round((info.totalProgress || 0) * 100)}%`;
      }

      const titleEl = document.getElementById('cinematic-title-reveal');
      if (info.scene.id === 5 && info.localTime > 1.4) {
        titleEl.classList.remove('hidden');
      } else {
        titleEl.classList.add('hidden');
      }
    }

    updateHUD(state) {
      const { stability, waveSolution, level, player, nearTarget, tutorialStep, exitUnlocked, elapsedTime } = state;

      // Stability bar
      const pct = Math.max(0, Math.min(100, Math.round(stability)));
      document.getElementById('hud-stability-pct').textContent = `${pct}%`;
      const fill = document.getElementById('hud-stability-fill');
      fill.style.width = `${pct}%`;
      fill.className = 'stability-fill' + (pct <= 28 ? ' danger' : pct <= 55 ? ' warn' : '');

      // Phase summary
      const resPct = Math.round(waveSolution.maxInstability * 100);
      const phaseEl = document.getElementById('hud-phase-summary');
      if (waveSolution.allCancelled) {
        if (level.stabilizer && !level.stabilizerActivated) {
          phaseEl.textContent = `All Channels Cancelled (0%) · Activate ${level.stabilizer.label} [E]!`;
        } else {
          phaseEl.textContent = exitUnlocked
            ? 'All Channels Cancelled (0%) · Reach Exit Hatch!'
            : 'Phase Cancellation Locked · Stabilizing...';
        }
      } else if (waveSolution.anyClash) {
        phaseEl.textContent = `Phase Clash! Constructive Surge (${resPct}%)`;
      } else {
        phaseEl.textContent = `Residual Ripple Energy: ${resPct}%`;
      }

      // Active channel status readout
      const channelsText = level.chambers
        .map((ch) => {
          const r = waveSolution.chamberResults[ch.id];
          return r && r.cancelled
            ? `${ch.label}: STABLE`
            : `${ch.label}: ${Math.round((r ? r.residualAmp : 1) * 100)}%`;
        })
        .join(' · ');
      document.getElementById('hud-channels-readout').textContent = channelsText;

      // Engine Pulse / Core Sync readout
      const pulseEl = document.getElementById('hud-pulse-readout');
      if (level.enginePulse) {
        pulseEl.classList.remove('hidden');
        const ep = level.enginePulse;
        if (ep.locked) {
          pulseEl.className = 'telemetry-card pulse-locked';
          pulseEl.textContent = `${ep.label}: LOCKED (0°)`;
        } else {
          const isInv = ep.currentShiftDeg === 180;
          pulseEl.className = 'telemetry-card' + (isInv ? ' pulse-shifted' : '');
          const rem = ep.timeRemaining !== undefined ? ` (${ep.timeRemaining.toFixed(1)}s)` : '';
          pulseEl.textContent = `${ep.label}: +${ep.currentShiftDeg}°${rem}`;
        }
      } else {
        pulseEl.classList.add('hidden');
      }

      // Ballast alert state (worst state among ballasts)
      let worst = level.ballasts.every((b) => b.state === 'halted') ? 'halted' : 'patrol';
      for (const b of level.ballasts) {
        if (b.state === 'surge') {
          worst = 'surge';
          break;
        }
        if (b.state === 'warning') worst = 'warning';
      }
      const alertBox = document.getElementById('hud-ballast-box');
      const alertText = document.getElementById('hud-alert-text');
      alertBox.className = 'hud-panel hud-alert-box' +
        (worst === 'surge' ? ' surge' : worst === 'warning' ? ' caution' : '');
      alertText.textContent =
        worst === 'halted'
          ? 'HALTED (SAFE)'
          : worst === 'surge'
            ? 'SURGE ACTIVE! (DANGER)'
            : worst === 'warning'
              ? 'SURGE WARNING — HIDE!'
              : 'PATROLLING (SAFE)';

      // Splitter & Mirror telemetry
      const splitterText = level.splitters
        .map((s) => `${s.id}: ${s.modes[s.modeIndex].short}`)
        .join(' · ');
      document.getElementById('hud-splitter-readout').textContent = splitterText;

      const mirrorText = level.mirrors
        .map((m) => `${m.id}: ${m.angleDeg}°`)
        .join(' · ');
      document.getElementById('hud-mirrors-readout').textContent = mirrorText;

      const stealthEl = document.getElementById('hud-stealth-readout');
      stealthEl.className = 'telemetry-card stealth-card' + (player.hidden ? ' hidden-active' : '');
      stealthEl.textContent = player.hidden
        ? 'Stealth: HIDDEN IN COVER'
        : player.crouching
          ? 'Stealth: Crouched (Dimmed)'
          : 'Stealth: Upright';

      const timerEl = document.getElementById('hud-timer-readout');
      if (timerEl) {
        const solved = level.chambers.filter((ch) => waveSolution.chamberResults[ch.id]?.cancelled).length;
        timerEl.textContent = `Solved: ${solved}/${level.chambers.length} · ${(elapsedTime || 0).toFixed(1)}s`;
      }

      // Context interaction prompt
      const promptEl = document.getElementById('hud-interact-prompt');
      if (nearTarget && this.save.data.gameplaySettings.showHints) {
        promptEl.textContent = nearTarget.prompt;
        promptEl.classList.remove('hidden');
      } else {
        promptEl.classList.add('hidden');
      }

      // Tutorial banner (Level 1)
      const tutBanner = document.getElementById('hud-tutorial-banner');
      if (tutorialStep && this.save.data.gameplaySettings.showHints) {
        document.getElementById('hud-tutorial-step').textContent = tutorialStep.pill;
        document.getElementById('hud-tutorial-text').textContent = tutorialStep.text;
        tutBanner.classList.remove('hidden');
      } else {
        tutBanner.classList.add('hidden');
      }
    }

    showVictory(levelDef, timeSec, stabilityPct, record, hasNextLevel) {
      const badgeEl = document.querySelector('#victory-screen .briefing-badge');
      const replayBtn = document.getElementById('btn-victory-replay');
      const contBtn = document.getElementById('btn-victory-continue');
      const menuBtn = document.getElementById('btn-victory-menu');

      if (hasNextLevel) {
        badgeEl.textContent = 'INTERFEROMETER STABILIZED';
        document.getElementById('victory-title').textContent = levelDef.title;
        document.getElementById('victory-message').textContent =
          'Destructive ripples neutralized. Chamber hatch unlocked and stabilized.';
        contBtn.textContent = `Continue to Level ${levelDef.id + 1}`;
        replayBtn.textContent = 'Replay Chamber';
        menuBtn.classList.remove('hidden');
      } else {
        badgeEl.textContent = 'EXPEDITION COMPLETE';
        document.getElementById('victory-title').textContent = 'THE INTERFEROMETER IS RESTORED';
        document.getElementById('victory-message').textContent = 'THE SUNKEN GALLEON IS AT PEACE';
        contBtn.textContent = 'Return to Main Menu';
        replayBtn.textContent = 'Replay Level';
        menuBtn.classList.add('hidden');
      }

      document.getElementById('victory-stats').innerHTML = `
        <div class="stat-tile"><span>Clear Time</span><strong>${timeSec.toFixed(1)}s</strong></div>
        <div class="stat-tile"><span>Stability</span><strong>${Math.round(stabilityPct)}%</strong></div>
        <div class="stat-tile"><span>Score · Rank</span><strong>${record.score} (${record.rank || 'Gold'})</strong></div>
      `;

      this.showScreen('victory');
    }

    showGameOver(reason) {
      document.getElementById('gameover-reason').textContent = reason;
      this.showScreen('gameover');
    }
  }

  GG.UIManager = UIManager;
})(window);
