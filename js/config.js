/**
 * config.js
 * Central palette, dimensions, physics, and gameplay constants.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  GG.CONFIG = {
    WIDTH: 1280,
    HEIGHT: 720,
    VERSION: '2.0.0',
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
      walkSpeed: 235,
      crouchSpeed: 125,
      climbSpeed: 175,
      width: 34,
      standHeight: 68,
      crouchHeight: 42,
      interactRadius: 74,
      clickInteractRadius: 120,
    },

    WAVE: {
      cancellationThreshold: 0.08, // Residual amplitude below 0.08 counts as cancelled
      stabilizeHoldSeconds: 0.45,
      maxBounces: 12,
    },
  };
})(window);
