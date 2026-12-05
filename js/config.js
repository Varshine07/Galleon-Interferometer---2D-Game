/**
 * config.js
 * Central palette, logical 1280x720 dimensions, physics constants, and playable level IDs.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  GG.CONFIG = {
    WIDTH: 1280,
    HEIGHT: 720,
    VERSION: '3.0.0',
    PLAYABLE_LEVEL_IDS: [1, 2, 3, 4, 5],

    PALETTE: {
      abyssNavy: '#071B2B',
      deepOcean: '#103B4A',
      seaTeal: '#167C80',
      glowCyan: '#68E4E0',
      agedBrass: '#B58A4A',
      brassBright: '#E2B870',
      weatheredCopper: '#87583F',
      warningAmber: '#E7A33B',
      dangerRed: '#B94343',
      parchment: '#E9DEC4',
    },

    PLAYER: {
      walkSpeed: 265,
      crouchSpeed: 145,
      climbSpeed: 225,
      width: 34,
      standHeight: 68,
      crouchHeight: 42,
      interactRadius: 96,
      clickInteractRadius: 185,
    },

    WAVE: {
      cancellationThreshold: 0.08,
      stabilizeHoldSeconds: 0.4,
      maxBounces: 12,
    },
  };
})(window);
