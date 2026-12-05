/**
 * hud.js
 * Complete DOM screen & HUD manager: menus, 5-level selector, briefing, HUD telemetry,
 * Level 1 tutorial banner, settings persistence, pause, victory/finale, and game-over overlays.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  const SCREEN_IDS = [
    'cinematic-overlay',
    'main-menu',
    'level-select-screen',
    'controls-screen',
    'settings-screen',
    'credits-screen',
    'level-intro-screen',
    'gameplay-hud',
    'pause-screen',
    'victory-screen',
    'gameover-screen',
  ];

  class HudManager {
    constructor(saveSystem, levelManager, audio, callbacks) {
      this.save = saveSystem;
      this.levels = levelManager;
      this.audio = audio;
      this.cb = callbacks || {};
      this.returnScreen = 'main-menu';
      this.handlersBound = false;
      this._cacheElements();
      this._bindEvents();
    }

    _cacheElements() {
      this.screens = {};
      SCREEN_IDS.forEach((id) => {
        this.screens[id] = document.getElementById(id);
      });

      this.elMenuSummary = document.getElementById('menu-progress-summary');
      this.elLevelGrid = document.getElementById('level-cards-grid');
      this.elVolSlider = document.getElementById('setting-sfx-volume');
      this.elVolLabel = document.getElementById('setting-sfx-volume-label');
      this.elMuteCheck = document.getElementById('setting-mute');
      this.elHintsCheck = document.getElementById('setting-hints');
      this.elShakeCheck = document.getElementById('setting-shake');
      this.elContinueBtn = document.getElementById('btn-continue');

      this.elBriefBadge = document.getElementById('briefing-badge');
      this.elBriefTitle = document.getElementById('briefing-title');
      this.elBriefStory = document.getElementById('briefing-story');
      this.elBriefObj = document.getElementById('briefing-objective');

      this.elHudLevel = document.getElementById('hud-level-label');
      this.elHudObj = document.getElementById('hud-objective-text');
      this.elStabPct = document.getElementById('hud-stability-pct');
      this.elStabFill = document.getElementById('hud-stability-fill');
      this.elPhaseSummary = document.getElementById('hud-phase-summary');
      this.elAlertDot = document.getElementById('hud-alert-dot');
      this.elAlertText = document.getElementById('hud-alert-text');
      this.elChannels = document.getElementById('hud-channels-readout');
      this.elPulse = document.getElementById('hud-pulse-readout');
      this.elSplitters = document.getElementById('hud-splitter-readout');
      this.elMirrors = document.getElementById('hud-mirrors-readout');
      this.elPlayerStatus = document.getElementById('hud-player-status');
      this.elTimer = document.getElementById('hud-timer-readout');
      this.elTutBanner = document.getElementById('hud-tutorial-banner');
      this.elTutStep = document.getElementById('hud-tutorial-step');
      this.elTutText = document.getElementById('hud-tutorial-text');
      this.elInteractPrompt = document.getElementById('hud-interact-prompt');

      this.elPauseName = document.getElementById('pause-level-name');
      this.elVicBadge = document.getElementById('victory-badge');
      this.elVicTitle = document.getElementById('victory-title');
      this.elVicMsg = document.getElementById('victory-message');
      this.elVicStats = document.getElementById('victory-stats');
      this.elVicNext = document.getElementById('btn-victory-next');
      this.elGoReason = document.getElementById('gameover-reason');
      this.elGoCheckpoint = document.getElementById('btn-gameover-checkpoint');
    }

    _onClick(id, fn) {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (this.audio) {
          this.audio.ensureContext();
          this.audio.playUiClick();
        }
        fn();
      });
    }

    _bindEvents() {
      if (this.handlersBound) return;
      this.handlersBound = true;

      this._onClick('btn-skip-intro', () => this.cb.onSkipIntro && this.cb.onSkipIntro());
      this._onClick('btn-new-game', () => this.cb.onNewGame && this.cb.onNewGame());
      this._onClick('btn-continue', () => this.cb.onContinue && this.cb.onContinue());
      this._onClick('btn-level-select', () => {
        this.renderLevelSelect();
        this.showScreen('level-select-screen');
      });
      this._onClick('btn-controls', () => {
        this.returnScreen = 'main-menu';
        this.showScreen('controls-screen');
      });
      this._onClick('btn-settings', () => {
        this.returnScreen = 'main-menu';
        this.syncSettingsUi();
        this.showScreen('settings-screen');
      });
      this._onClick('btn-replay-intro', () => this.cb.onReplayIntro && this.cb.onReplayIntro());
      this._onClick('btn-credits', () => this.showScreen('credits-screen'));
      this._onClick('btn-level-back', () => this.showScreen('main-menu'));
      this._onClick('btn-controls-back', () => this.showScreen(this.returnScreen));
      this._onClick('btn-settings-back', () => this.showScreen(this.returnScreen));
      this._onClick('btn-credits-back', () => this.showScreen('main-menu'));

      this._onClick('btn-briefing-menu', () => this.cb.onQuitToMenu && this.cb.onQuitToMenu());
      this._onClick('btn-briefing-start', () => this.cb.onStartBriefedLevel && this.cb.onStartBriefedLevel());

      this._onClick('btn-hud-restart', () => this.cb.onRestartLevel && this.cb.onRestartLevel());
      this._onClick('btn-hud-pause', () => this.cb.onPause && this.cb.onPause());

      this._onClick('btn-pause-resume', () => this.cb.onResume && this.cb.onResume());
      this._onClick('btn-pause-restart', () => this.cb.onRestartLevel && this.cb.onRestartLevel());
      this._onClick('btn-pause-controls', () => {
        this.returnScreen = 'pause-screen';
        this.showScreen('controls-screen');
      });
      this._onClick('btn-pause-settings', () => {
        this.returnScreen = 'pause-screen';
        this.syncSettingsUi();
        this.showScreen('settings-screen');
      });
      this._onClick('btn-pause-menu', () => this.cb.onQuitToMenu && this.cb.onQuitToMenu());

      this._onClick('btn-victory-next', () => this.cb.onNextLevel && this.cb.onNextLevel());
      this._onClick('btn-victory-replay', () => this.cb.onRestartLevel && this.cb.onRestartLevel());
      this._onClick('btn-victory-menu', () => this.cb.onQuitToMenu && this.cb.onQuitToMenu());

      this._onClick('btn-gameover-checkpoint', () => this.cb.onResumeCheckpoint && this.cb.onResumeCheckpoint());
      this._onClick('btn-gameover-restart', () => this.cb.onRestartLevel && this.cb.onRestartLevel());
      this._onClick('btn-gameover-menu', () => this.cb.onQuitToMenu && this.cb.onQuitToMenu());

      this._onClick('btn-test-sfx', () => this.audio && this.audio.testSfx());
      this._onClick('btn-reset-progress', () => {
        this.save.resetProgressKeepSettings();
        this.refreshMenu();
        this.renderLevelSelect();
      });

      if (this.elVolSlider) {
        this.elVolSlider.addEventListener('input', (e) => {
          const val = Number(e.target.value) / 100;
          if (this.audio) this.audio.setVolume(val);
          this.save.updateAudioSettings({ sfxVolume: val });
          if (this.elVolLabel) this.elVolLabel.textContent = `${e.target.value}%`;
        });
      }
      if (this.elMuteCheck) {
        this.elMuteCheck.addEventListener('change', (e) => {
          if (this.audio) this.audio.setMuted(e.target.checked);
          this.save.updateAudioSettings({ muted: e.target.checked });
        });
      }
      if (this.elHintsCheck) {
        this.elHintsCheck.addEventListener('change', (e) => {
          this.save.updateGameplaySettings({ showHints: e.target.checked });
        });
      }
      if (this.elShakeCheck) {
        this.elShakeCheck.addEventListener('change', (e) => {
          this.save.updateGameplaySettings({ screenShake: e.target.checked });
        });
      }
    }

    showScreen(screenId) {
      SCREEN_IDS.forEach((id) => {
        const el = this.screens[id];
        if (!el) return;
        if (id === screenId) el.classList.remove('hidden');
        else el.classList.add('hidden');
      });
    }

    syncSettingsUi() {
      const a = this.save.data.audioSettings;
      const g = this.save.data.gameplaySettings;
      const pct = Math.round((a.sfxVolume ?? 0.7) * 100);
      if (this.elVolSlider) this.elVolSlider.value = String(pct);
      if (this.elVolLabel) this.elVolLabel.textContent = `${pct}%`;
      if (this.elMuteCheck) this.elMuteCheck.checked = Boolean(a.muted);
      if (this.elHintsCheck) this.elHintsCheck.checked = g.showHints !== false;
      if (this.elShakeCheck) this.elShakeCheck.checked = g.screenShake !== false;
    }

    refreshMenu() {
      const completedCount = this.save.data.completedLevels.length;
      const highest = this.save.getHighestUnlockedLevel();
      if (this.elContinueBtn) {
        this.elContinueBtn.disabled = !this.save.hasSavedProgress();
      }
      if (this.elMenuSummary) {
        this.elMenuSummary.textContent = this.save.hasSavedProgress()
          ? `Expedition Log: ${completedCount}/5 Chambers Restored · Highest Unlocked: Chamber ${highest}`
          : 'New Expedition Ready · Begin in The Silent Hold';
      }
    }

    renderLevelSelect() {
      if (!this.elLevelGrid) return;
      this.elLevelGrid.innerHTML = '';
      const catalog = this.levels.getCatalog();
      const elProg = document.getElementById('level-select-progress');
      const unlockedCount = catalog.filter((m) => this.save.isLevelUnlocked(m.id)).length;
      const completedCount = catalog.filter((m) => this.save.isLevelCompleted(m.id)).length;
      if (elProg) {
        elProg.textContent = `${unlockedCount} / 5 Unlocked · ${completedCount} Cleared`;
      }

      catalog.forEach((meta) => {
        const unlocked = this.save.isLevelUnlocked(meta.id);
        const completed = this.save.isLevelCompleted(meta.id);
        const bestTime = this.save.getBestTime(meta.id);
        const bestRank = this.save.getBestRank(meta.id);

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `level-card level-card-${meta.id} ${unlocked ? 'unlocked' : 'locked'}${completed ? ' completed' : ''}`;
        card.disabled = !unlocked;
        card.setAttribute('aria-label', `Level ${meta.id} - ${meta.name}`);

        const thumbSrc = meta.thumbnail || `assets/thumbnails/level_${meta.id}.svg`;
        const footerLeft = completed
          ? `Best: ${bestTime !== null ? `${bestTime.toFixed(1)}s` : '--'}${bestRank ? ` · ${bestRank}` : ''}`
          : unlocked
            ? 'Ready to Dive'
            : `Complete Level ${meta.id - 1} to Unlock`;

        const ctaMarkup = !unlocked
          ? '<span class="card-cta locked-cta"><span class="lock-icon" aria-hidden="true">🔒</span> LOCKED</span>'
          : completed
            ? '<span class="card-cta cleared-cta">✓ CLEARED · PLAY</span>'
            : '<span class="card-cta play-cta">▶ PLAY</span>';

        card.innerHTML = `
          <div class="level-thumb-wrap">
            <img class="level-thumb" src="${thumbSrc}" alt="Level ${meta.id} – ${meta.name}" />
            <div class="level-thumb-scrim"></div>
            <span class="level-num-pill">0${meta.id}</span>
            <span class="level-easy-pill">★ EASY</span>
            ${
              !unlocked
                ? `<div class="level-lock-overlay" aria-hidden="true">
                    <div class="lock-sigil">🔒</div>
                   </div>`
                : completed
                  ? `<span class="level-cleared-ribbon">CLEARED${bestRank ? ` · ${bestRank}` : ''}</span>`
                  : ''
            }
          </div>
          <div class="level-card-body">
            <h4>LEVEL ${meta.id} – ${meta.name.toUpperCase()}</h4>
            <p class="level-desc">${meta.subtitle}</p>
          </div>
          <div class="level-card-foot">
            <span class="level-req-text">${footerLeft}</span>
            ${ctaMarkup}
          </div>
        `;
        if (unlocked) {
          card.addEventListener('click', () => {
            if (this.audio) {
              this.audio.ensureContext();
              this.audio.playUiClick();
            }
            if (this.cb.onSelectLevel) this.cb.onSelectLevel(meta.id);
          });
        }
        this.elLevelGrid.appendChild(card);
      });
    }

    showBriefing(levelId) {
      const meta = this.levels.getMetadata(levelId);
      if (this.elBriefBadge) this.elBriefBadge.textContent = meta.badge;
      if (this.elBriefTitle) this.elBriefTitle.textContent = meta.name;
      if (this.elBriefStory) this.elBriefStory.textContent = meta.story;
      if (this.elBriefObj) this.elBriefObj.textContent = meta.objective;
      this.showScreen('level-intro-screen');
    }

    updateHud(level, player, waveSolution, gameState, tutorialHint) {
      if (this.elHudLevel) this.elHudLevel.textContent = `LEVEL ${level.id} · ${level.name.toUpperCase()}`;
      if (this.elHudObj) this.elHudObj.textContent = level.objective;

      const stab = Math.round(gameState.stability);
      if (this.elStabPct) this.elStabPct.textContent = `${stab}%`;
      if (this.elStabFill) {
        this.elStabFill.style.width = `${stab}%`;
        this.elStabFill.classList.toggle('warning', stab < 55 && stab >= 25);
        this.elStabFill.classList.toggle('danger', stab < 25);
      }

      if (this.elPhaseSummary) {
        if (waveSolution.allCancelled) {
          this.elPhaseSummary.textContent = level.stabilizer && !level.stabilizerActivated
            ? `READY FOR SYNC — Press [E] at ${level.stabilizer.label}!`
            : 'Wave interference cancelled! Proceed to the Exit Hatch.';
        } else if (level.strictNoLeaks && waveSolution.leakingSources && waveSolution.leakingSources.length > 0) {
          this.elPhaseSummary.textContent = `Channel Leak on ${waveSolution.leakingSources.join(', ')} — align splitters/mirrors to seal!`;
        } else if (waveSolution.anyClash) {
          this.elPhaseSummary.textContent = 'Constructive Clash detected — switch splitters to ANTI-PHASE.';
        } else {
          this.elPhaseSummary.textContent = 'Align mirrors and phase arms to cancel all chamber ripples.';
        }
      }

      const anySurge = level.ballasts.some((b) => b.state === 'surge');
      const anyWarn = level.ballasts.some((b) => b.state === 'warning');
      if (this.elAlertDot) {
        this.elAlertDot.classList.toggle('warning', anyWarn && !anySurge);
        this.elAlertDot.classList.toggle('danger', anySurge);
      }
      if (this.elAlertText) {
        this.elAlertText.textContent = player.hidden
          ? 'Hidden in Cover'
          : anySurge
            ? 'SURGE DANGER!'
            : anyWarn
              ? 'Surge Incoming'
              : 'Stealth Clear';
      }

      if (this.elChannels) {
        const solved = Object.values(waveSolution.chamberResults).filter((r) => r.cancelled).length;
        const total = level.chambers.length;
        this.elChannels.textContent = `${solved} / ${total} Cancelled`;
      }
      if (this.elPulse) {
        const ep = level.enginePulse;
        this.elPulse.classList.remove('pulse-shifted', 'pulse-locked');
        if (!ep) {
          this.elPulse.textContent = 'Pulse: None';
        } else if (ep.locked) {
          this.elPulse.textContent = 'Pulse: LOCKED ✓';
          this.elPulse.classList.add('pulse-locked');
        } else if (ep.preWarning) {
          this.elPulse.textContent = `⚠ PULSE SHIFT IN ${ep.timeRemaining.toFixed(1)}s!`;
          this.elPulse.classList.add('pulse-shifted');
        } else if (ep.currentShiftDeg === 180) {
          this.elPulse.textContent = `Pulse +180° Active (${ep.timeRemaining.toFixed(1)}s)`;
          this.elPulse.classList.add('pulse-shifted');
        } else {
          this.elPulse.textContent = `Pulse Calm 0° (${ep.timeRemaining.toFixed(1)}s)`;
        }
      }
      if (this.elSplitters) {
        this.elSplitters.textContent = level.splitters
          .map((s) => `${s.id}:${s.modes[s.modeIndex].type.toUpperCase()}`)
          .join(' | ');
      }
      if (this.elMirrors) {
        this.elMirrors.textContent = level.mirrors
          .map((m) => {
            const aligned = m.targetAngleDeg !== null && m.angleDeg % 180 === m.targetAngleDeg % 180;
            return `${m.id}:${m.angleDeg}°${aligned ? '✓' : ''}`;
          })
          .join(' ');
      }
      if (this.elPlayerStatus) {
        this.elPlayerStatus.textContent = player.hidden
          ? 'HIDDEN'
          : player.crouching
            ? 'CROUCH'
            : player.onLadder
              ? 'CLIMB'
              : 'ACTIVE';
      }
      if (this.elTimer) {
        this.elTimer.textContent = `${gameState.elapsedLevelTime.toFixed(1)}s`;
      }

      const hintsEnabled = this.save.data.gameplaySettings.showHints !== false;
      if (this.elTutBanner) {
        if (tutorialHint && hintsEnabled) {
          this.elTutBanner.classList.remove('hidden');
          if (this.elTutStep) this.elTutStep.textContent = tutorialHint.pill;
          if (this.elTutText) this.elTutText.textContent = tutorialHint.text;
        } else if (gameState.transientNotice && gameState.transientNoticeTimer > 0) {
          this.elTutBanner.classList.remove('hidden');
          if (this.elTutStep) this.elTutStep.textContent = 'NOTICE';
          if (this.elTutText) this.elTutText.textContent = gameState.transientNotice;
        } else {
          this.elTutBanner.classList.add('hidden');
        }
      }

      if (this.elInteractPrompt) {
        if (gameState.nearTarget && gameState.nearTarget.prompt) {
          this.elInteractPrompt.classList.remove('hidden');
          this.elInteractPrompt.textContent = gameState.nearTarget.prompt;
        } else {
          this.elInteractPrompt.classList.add('hidden');
        }
      }
    }

    showPause(level) {
      if (this.elPauseName && level) {
        this.elPauseName.textContent = `Chamber ${level.id} · ${level.name}`;
      }
      this.showScreen('pause-screen');
    }

    showVictory(level, record, isFinale) {
      if (this.elVicBadge) {
        this.elVicBadge.textContent = isFinale
          ? 'FINAL CHAMBER RESTORED'
          : `CHAMBER ${level.id} COMPLETE`;
      }
      if (this.elVicTitle) {
        this.elVicTitle.textContent = isFinale
          ? 'THE INTERFEROMETER IS RESTORED'
          : `${level.name} Cleared`;
      }
      if (this.elVicMsg) {
        this.elVicMsg.textContent = isFinale
          ? 'THE SUNKEN GALLEON IS AT PEACE. Calm azure ripples settle across every deck as the ancient brass core shines in harmony.'
          : 'All destructive underwater ripples in this chamber have been cancelled cleanly.';
      }
      if (this.elVicStats) {
        this.elVicStats.innerHTML = `
          <div class="stat-pill"><span>Clear Time</span><strong>${record.timeSec.toFixed(1)}s</strong></div>
          <div class="stat-pill"><span>Stability</span><strong>${record.stabilityPct}%</strong></div>
          <div class="stat-pill"><span>Score</span><strong>${record.score}</strong></div>
          <div class="stat-pill"><span>Rank</span><strong>${record.rank}</strong></div>
        `;
      }
      if (this.elVicNext) {
        if (isFinale) this.elVicNext.classList.add('hidden');
        else this.elVicNext.classList.remove('hidden');
      }
      this.showScreen('victory-screen');
    }

    showGameOver(reason, checkpointLabel = null) {
      if (this.elGoReason) {
        this.elGoReason.textContent =
          reason || 'Destructive ripples fractured the flooded chamber before stabilization.';
      }
      if (this.elGoCheckpoint) {
        if (checkpointLabel) {
          this.elGoCheckpoint.textContent = `Resume Checkpoint (${checkpointLabel})`;
          this.elGoCheckpoint.classList.remove('hidden');
        } else {
          this.elGoCheckpoint.classList.add('hidden');
        }
      }
      this.showScreen('gameover-screen');
    }
  }

  GG.HudManager = HudManager;
})(window);
