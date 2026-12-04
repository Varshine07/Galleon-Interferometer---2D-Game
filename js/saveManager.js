/**
 * saveManager.js
 * Persistent localStorage progression, best records, and player settings.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});
  const STORAGE_KEY = 'galleon_interferometer_save_v1';

  function createDefaultState() {
    return {
      introCompleted: false,
      unlockedLevels: [1],
      completedLevels: [],
      bestTimes: {},      // { [levelId]: seconds }
      bestScores: {},     // { [levelId]: score }
      audioSettings: {
        sfxVolume: 0.75,
        muted: false,
      },
      gameplaySettings: {
        showHints: true,
        screenShake: true,
      },
    };
  }

  class SaveManager {
    constructor() {
      this.data = this._load();
    }

    _load() {
      const defaults = createDefaultState();
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
          ...defaults,
          ...parsed,
          audioSettings: { ...defaults.audioSettings, ...(parsed.audioSettings || {}) },
          gameplaySettings: { ...defaults.gameplaySettings, ...(parsed.gameplaySettings || {}) },
          unlockedLevels: Array.isArray(parsed.unlockedLevels) && parsed.unlockedLevels.length
            ? Array.from(new Set([1, ...parsed.unlockedLevels]))
            : [1],
          completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
          bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
          bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
        };
      } catch (_err) {
        return defaults;
      }
    }

    save() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (_err) {
        // Ignore storage quota / privacy mode errors cleanly
      }
    }

    isIntroCompleted() {
      return Boolean(this.data.introCompleted);
    }

    markIntroCompleted() {
      this.data.introCompleted = true;
      this.save();
    }

    isLevelUnlocked(levelId) {
      return this.data.unlockedLevels.includes(levelId);
    }

    isLevelCompleted(levelId) {
      return this.data.completedLevels.includes(levelId);
    }

    recordLevelCompletion(levelId, timeSeconds, stabilityPct) {
      if (!this.data.completedLevels.includes(levelId)) {
        this.data.completedLevels.push(levelId);
      }

      const nextLevel = levelId + 1;
      if (GG.CONFIG.PLAYABLE_LEVEL_IDS.includes(nextLevel) && !this.data.unlockedLevels.includes(nextLevel)) {
        this.data.unlockedLevels.push(nextLevel);
      }

      const prevBestTime = this.data.bestTimes[levelId];
      if (prevBestTime === undefined || timeSeconds < prevBestTime) {
        this.data.bestTimes[levelId] = Number(timeSeconds.toFixed(1));
      }

      const computedScore = Math.max(
        100,
        Math.round(stabilityPct * 12 + Math.max(0, 300 - timeSeconds) * 4)
      );
      const prevScore = this.data.bestScores[levelId];
      if (prevScore === undefined || computedScore > prevScore) {
        this.data.bestScores[levelId] = computedScore;
      }

      this.save();
      return {
        score: computedScore,
        bestTime: this.data.bestTimes[levelId],
        bestScore: this.data.bestScores[levelId],
      };
    }

    getBestTime(levelId) {
      return this.data.bestTimes[levelId] ?? null;
    }

    getBestScore(levelId) {
      return this.data.bestScores[levelId] ?? null;
    }

    getHighestUnlockedLevel() {
      const playableUnlocked = this.data.unlockedLevels.filter((id) =>
        GG.CONFIG.PLAYABLE_LEVEL_IDS.includes(id)
      );
      return playableUnlocked.length ? Math.max(...playableUnlocked) : 1;
    }

    updateAudioSettings(partial) {
      this.data.audioSettings = { ...this.data.audioSettings, ...partial };
      this.save();
    }

    updateGameplaySettings(partial) {
      this.data.gameplaySettings = { ...this.data.gameplaySettings, ...partial };
      this.save();
    }

    resetProgressKeepSettings() {
      const audio = { ...this.data.audioSettings };
      const gameplay = { ...this.data.gameplaySettings };
      const intro = this.data.introCompleted;
      this.data = createDefaultState();
      this.data.audioSettings = audio;
      this.data.gameplaySettings = gameplay;
      this.data.introCompleted = intro;
      this.save();
    }
  }

  GG.SaveManager = SaveManager;
})(window);
