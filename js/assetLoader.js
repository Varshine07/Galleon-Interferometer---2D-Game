/**
 * assetLoader.js
 * Preloads standalone SVG art assets for offline/local caching and test verification.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  const ASSET_MANIFEST = [
    'assets/backgrounds/ocean_hull.svg',
    'assets/backgrounds/cargo_hold.svg',
    'assets/backgrounds/engine_chamber.svg',
    'assets/backgrounds/core_sanctum.svg',
    'assets/characters/salvager_idle.svg',
    'assets/characters/salvager_crouch.svg',
    'assets/characters/salvager_interact.svg',
    'assets/machinery/wave_emitter.svg',
    'assets/machinery/wave_splitter.svg',
    'assets/machinery/rotating_mirror.svg',
    'assets/machinery/harmonic_chamber.svg',
    'assets/machinery/cannon_ballast.svg',
    'assets/effects/wave_ripple.svg',
    'assets/effects/bubble_particle.svg',
    'assets/thumbnails/level_1.svg',
    'assets/thumbnails/level_2.svg',
    'assets/thumbnails/level_3.svg',
    'assets/thumbnails/level_4.svg',
    'assets/thumbnails/level_5.svg',
  ];

  class AssetLoader {
    constructor() {
      this.images = new Map();
    }

    getManifest() {
      return ASSET_MANIFEST.slice();
    }

    preloadAll() {
      if (typeof Image === 'undefined') return Promise.resolve([]);
      return Promise.all(
        ASSET_MANIFEST.map(
          (src) =>
            new Promise((resolve) => {
              const img = new Image();
              img.onload = () => {
                this.images.set(src, img);
                resolve({ src, ok: true });
              };
              img.onerror = () => resolve({ src, ok: false });
              img.src = src;
            })
        )
      );
    }
  }

  GG.AssetLoader = AssetLoader;
})(window);
