/**
 * assetLoader.js
 * Non-blocking image/SVG asset preloader with graceful fallback tracking.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  const ASSET_MANIFEST = {
    bg_1: 'assets/backgrounds/level1_silent_hold.svg',
    bg_2: 'assets/backgrounds/level2_twin_channels.svg',
    bg_3: 'assets/backgrounds/level3_engine_chamber.svg',
    bg_4: 'assets/backgrounds/level4_depth_junction.svg',
    bg_5: 'assets/backgrounds/level5_lost_core.svg',
    salvager: 'assets/characters/salvager_idle.svg',
    splitter: 'assets/machinery/wave_splitter.svg',
    mirror: 'assets/machinery/rotating_mirror.svg',
    switch: 'assets/machinery/brass_switch.svg',
    emitter: 'assets/machinery/wave_emitter.svg',
    ballast: 'assets/machinery/cannon_ballast.svg',
    exit: 'assets/machinery/exit_hatch.svg',
    wavePulse: 'assets/effects/wave_pulse.svg',
    cancelRing: 'assets/effects/cancellation_ring.svg',
  };

  class AssetLoader {
    constructor(manifest = ASSET_MANIFEST) {
      this.manifest = manifest;
      this.images = {};
      this.status = {}; // 'loading' | 'loaded' | 'missing'
    }

    preloadAll() {
      if (typeof Image === 'undefined') return;
      Object.entries(this.manifest).forEach(([key, src]) => {
        this.status[key] = 'loading';
        const img = new Image();
        img.onload = () => {
          this.images[key] = img;
          this.status[key] = 'loaded';
        };
        img.onerror = () => {
          // Graceful fallback: procedural Canvas renderer handles missing assets cleanly
          this.status[key] = 'missing';
        };
        img.src = src;
      });
    }

    get(key) {
      return this.status[key] === 'loaded' ? this.images[key] : null;
    }

    getSummary() {
      const keys = Object.keys(this.manifest);
      const loaded = keys.filter((k) => this.status[k] === 'loaded').length;
      const missing = keys.filter((k) => this.status[k] === 'missing').length;
      return { total: keys.length, loaded, missing };
    }
  }

  GG.ASSET_MANIFEST = ASSET_MANIFEST;
  GG.AssetLoader = AssetLoader;
})(window);
