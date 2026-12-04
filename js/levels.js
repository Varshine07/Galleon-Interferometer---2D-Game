/**
 * levels.js
 * Modular level configurations for Levels 1 and 2, architected for future Levels 3-5 expansion.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  const STANDARD_SPLITTER_MODES = [
    {
      name: 'Bypass (Single Wave)',
      short: 'BYPASS',
      type: 'bypass',
      outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
    },
    {
      name: 'In-Phase Split (0° / 0°)',
      short: 'IN-PHASE',
      type: 'inphase',
      outputs: [
        { dirDeg: 270, ampScale: 0.5, phaseOffset: 0 },
        { dirDeg: 0, ampScale: 0.5, phaseOffset: 0 },
      ],
    },
    {
      name: 'Anti-Phase Split (0° / 180°)',
      short: 'ANTI-PHASE',
      type: 'anti',
      outputs: [
        { dirDeg: 270, ampScale: 0.5, phaseOffset: 0 },
        { dirDeg: 0, ampScale: 0.5, phaseOffset: 180 },
      ],
    },
  ];

  const LEVEL_DEFS = {
    1: {
      id: 1,
      badge: 'CHAMBER I',
      title: 'Level 1 – The Silent Hold',
      shortTitle: 'The Silent Hold',
      difficulty: 'Beginner',
      briefingStory:
        'You slip into the flooded cargo hold of the sunken galleon. An unstable cyan wave surges through the forward splitter while a loose cannon ballast prowls the starboard rail.',
      objectiveSummary:
        'Shift Splitter S1 to Anti-Phase (0° / 180°) and rotate Mirrors M1 & M2 to 135° so both wave arms cancel inside Channel A.',
      spawn: { x: 110, y: 575 },
      stabilityDrainRate: 0.85,      // Gentle beginner pace
      clashDrainMultiplier: 2.2,
      recoveryRate: 14,
      platforms: [
        { x: 24, y: 575, w: 1232, h: 38 },
      ],
      ladders: [],
      hideAlcoves: [
        { x: 642, y: 485, w: 92, h: 90 },
      ],
      emitters: [
        { id: 'E1', x: 220, y: 510, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'EMITTER' },
      ],
      splitters: [
        {
          id: 'S1',
          x: 410,
          y: 510,
          modeIndex: 0,
          modes: STANDARD_SPLITTER_MODES,
        },
      ],
      mirrors: [
        { id: 'M1', x: 410, y: 330, angleDeg: 45, phaseShiftDeg: 0 },
        { id: 'M2', x: 860, y: 510, angleDeg: 45, phaseShiftDeg: 0 },
      ],
      switches: [
        { id: 'SW1', x: 515, y: 565, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 775, y: 565, targetMirrorId: 'M2', toggleCount: 0 },
      ],
      chambers: [
        { id: 'C1', x: 860, y: 330, label: 'CHANNEL A' },
      ],
      ballasts: [
        {
          id: 'B1',
          railMinX: 690,
          railMaxX: 1020,
          y: 549,
          startX: 980,
          startDir: -1,
          patrolSpeed: 58,
          surgeSpeed: 310,
          patrolDuration: 3.6,
          warningDuration: 1.65,
          cooldownDuration: 1.2,
        },
      ],
      exit: { x: 1165, y: 529 },
      hasTutorial: true,
    },

    2: {
      id: 2,
      badge: 'CHAMBER II',
      title: 'Level 2 – The Twin Channels',
      shortTitle: 'The Twin Channels',
      difficulty: 'Medium',
      briefingStory:
        'Deeper inside the galleon, monumental brass gearworks drive dual glass aqueducts. Two cannon carriages patrol the upper and lower decks on tighter pressure cycles.',
      objectiveSummary:
        'Stabilize BOTH Channel A (upper deck) and Channel B (lower deck) simultaneously, then reach the lower exit hatch.',
      spawn: { x: 96, y: 595 },
      stabilityDrainRate: 1.35,
      clashDrainMultiplier: 2.5,
      recoveryRate: 16,
      platforms: [
        { x: 40, y: 290, w: 1200, h: 28 },
        { x: 24, y: 595, w: 1232, h: 36 },
      ],
      ladders: [
        { x: 165, y1: 290, y2: 595 },
        { x: 595, y1: 290, y2: 595 },
      ],
      hideAlcoves: [
        { x: 695, y: 200, w: 92, h: 90 },
        { x: 695, y: 505, w: 92, h: 90 },
      ],
      emitters: [
        { id: 'E1', x: 230, y: 225, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'EMITTER A' },
        { id: 'E2', x: 230, y: 530, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'EMITTER B' },
      ],
      splitters: [
        {
          id: 'S1',
          x: 390,
          y: 225,
          modeIndex: 0,
          modes: STANDARD_SPLITTER_MODES,
        },
        {
          id: 'S2',
          x: 390,
          y: 530,
          modeIndex: 0,
          modes: STANDARD_SPLITTER_MODES,
        },
      ],
      mirrors: [
        { id: 'M1', x: 390, y: 105, angleDeg: 45, phaseShiftDeg: 0 },
        { id: 'M2', x: 950, y: 225, angleDeg: 90, phaseShiftDeg: 0 },
        { id: 'M3', x: 390, y: 395, angleDeg: 90, phaseShiftDeg: 0 },
        { id: 'M4', x: 950, y: 530, angleDeg: 45, phaseShiftDeg: 0 },
      ],
      switches: [
        { id: 'SW1', x: 485, y: 280, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 840, y: 280, targetMirrorId: 'M2', toggleCount: 0 },
        { id: 'SW3', x: 485, y: 585, targetMirrorId: 'M3', toggleCount: 0 },
        { id: 'SW4', x: 840, y: 585, targetMirrorId: 'M4', toggleCount: 0 },
      ],
      chambers: [
        { id: 'C1', x: 950, y: 105, label: 'CHANNEL A' },
        { id: 'C2', x: 950, y: 395, label: 'CHANNEL B' },
      ],
      ballasts: [
        {
          id: 'B1',
          railMinX: 710,
          railMaxX: 1090,
          y: 264,
          startX: 760,
          startDir: 1,
          patrolSpeed: 84,
          surgeSpeed: 420,
          patrolDuration: 2.7,
          warningDuration: 1.35,
          cooldownDuration: 0.9,
        },
        {
          id: 'B2',
          railMinX: 710,
          railMaxX: 1090,
          y: 569,
          startX: 1050,
          startDir: -1,
          patrolSpeed: 92,
          surgeSpeed: 445,
          patrolDuration: 2.4,
          warningDuration: 1.3,
          cooldownDuration: 0.9,
        },
      ],
      exit: { x: 1175, y: 549 },
      hasTutorial: false,
    },
  };

  // Planned future expansion blueprint (not playable in current release)
  const PLANNED_EXPANSION = [
    { id: 3, title: 'Level 3 – The Engine Chamber', implemented: false },
    { id: 4, title: 'Level 4 – The Depth Junction', implemented: false },
    { id: 5, title: 'Level 5 – The Lost Core', implemented: false },
  ];

  function createLevelInstance(levelId) {
    const def = LEVEL_DEFS[levelId];
    if (!def) throw new Error(`Playable level ${levelId} not found.`);

    const clone = JSON.parse(JSON.stringify(def));
    clone.mirrors.forEach((m) => {
      m.visualAngleDeg = m.angleDeg;
    });
    clone.splitters.forEach((s) => {
      s.visualLerp = s.modeIndex;
    });
    clone.ballasts = clone.ballasts.map((b) => new GG.CannonBallast(b));
    return clone;
  }

  GG.LEVEL_DEFS = LEVEL_DEFS;
  GG.PLANNED_EXPANSION = PLANNED_EXPANSION;
  GG.createLevelInstance = createLevelInstance;
})(window);
