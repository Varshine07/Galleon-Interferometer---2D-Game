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

  const BRANCH_DOWN_RIGHT_MODES = [
    {
      name: 'Bypass Right (Single Wave)',
      short: 'BYPASS',
      type: 'bypass',
      outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
    },
    {
      name: 'In-Phase Branch (0° / 0°)',
      short: 'IN-PHASE',
      type: 'inphase',
      outputs: [
        { dirDeg: 90, ampScale: 0.5, phaseOffset: 0 },
        { dirDeg: 0, ampScale: 0.5, phaseOffset: 0 },
      ],
    },
    {
      name: 'Anti-Phase Branch (0° / 180°)',
      short: 'ANTI-PHASE',
      type: 'anti',
      outputs: [
        { dirDeg: 90, ampScale: 0.5, phaseOffset: 0 },
        { dirDeg: 0, ampScale: 0.5, phaseOffset: 180 },
      ],
    },
  ];

  const BRANCH_LEFT_DOWN_MODES = [
    {
      name: 'Bypass Left (Single Wave)',
      short: 'BYPASS',
      type: 'bypass',
      outputs: [{ dirDeg: 180, ampScale: 1.0, phaseOffset: 0 }],
    },
    {
      name: 'In-Phase Branch (0° / 0°)',
      short: 'IN-PHASE',
      type: 'inphase',
      outputs: [
        { dirDeg: 180, ampScale: 0.5, phaseOffset: 0 },
        { dirDeg: 90, ampScale: 0.5, phaseOffset: 0 },
      ],
    },
    {
      name: 'Anti-Phase Branch (0° / 180°)',
      short: 'ANTI-PHASE',
      type: 'anti',
      outputs: [
        { dirDeg: 180, ampScale: 0.5, phaseOffset: 0 },
        { dirDeg: 90, ampScale: 0.5, phaseOffset: 180 },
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

    3: {
      id: 3,
      badge: 'CHAMBER III',
      title: 'Level 3 – The Engine Chamber',
      shortTitle: 'The Engine Chamber',
      difficulty: 'Medium–Hard',
      briefingStory:
        'Towering brass gears and pressurized copper conduits shake the hull. A rhythmic Engine Pulse periodically shifts Channel C’s phase by 180° until the Central Engine Stabilizer is locked.',
      objectiveSummary:
        'Cancel ripples in Channels A, B, and C, time Splitter S3 with the Engine Pulse, activate the Engine Stabilizer [E], and reach the exit.',
      spawn: { x: 96, y: 605 },
      stabilityDrainRate: 1.45,
      clashDrainMultiplier: 2.3,
      recoveryRate: 18,
      enginePulse: {
        period: 9.0,
        halfPeriod: 4.5,
        currentShiftDeg: 0,
        locked: false,
        label: 'ENGINE PULSE',
      },
      platforms: [
        { x: 60, y: 205, w: 1160, h: 24 },
        { x: 40, y: 405, w: 1200, h: 26 },
        { x: 24, y: 605, w: 1232, h: 36 },
      ],
      ladders: [
        { x: 150, y1: 205, y2: 605 },
        { x: 640, y1: 205, y2: 605 },
      ],
      hideAlcoves: [
        { x: 700, y: 315, w: 90, h: 90 },
        { x: 700, y: 515, w: 90, h: 90 },
      ],
      emitters: [
        { id: 'E1', x: 210, y: 150, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'EMITTER A' },
        { id: 'E2', x: 210, y: 350, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'EMITTER B' },
        { id: 'E3', x: 210, y: 550, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'EMITTER C' },
      ],
      splitters: [
        { id: 'S1', x: 360, y: 150, modeIndex: 0, modes: STANDARD_SPLITTER_MODES },
        { id: 'S2', x: 360, y: 350, modeIndex: 0, modes: STANDARD_SPLITTER_MODES },
        { id: 'S3', x: 360, y: 550, modeIndex: 0, modes: STANDARD_SPLITTER_MODES },
      ],
      mirrors: [
        { id: 'M1', x: 360, y: 75, angleDeg: 45, phaseShiftDeg: 0 },
        { id: 'M2', x: 960, y: 150, angleDeg: 90, phaseShiftDeg: 0 },
        { id: 'M3', x: 360, y: 270, angleDeg: 90, phaseShiftDeg: 0 },
        { id: 'M4', x: 960, y: 350, angleDeg: 0, phaseShiftDeg: 0 },
        { id: 'M5', x: 360, y: 475, angleDeg: 45, phaseShiftDeg: 0 },
        { id: 'M6', x: 960, y: 550, angleDeg: 90, phaseShiftDeg: 0, pulsePhaseAffected: true },
      ],
      switches: [
        { id: 'SW1', x: 430, y: 195, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 885, y: 195, targetMirrorId: 'M2', toggleCount: 0 },
        { id: 'SW3', x: 430, y: 395, targetMirrorId: 'M3', toggleCount: 0 },
        { id: 'SW4', x: 885, y: 395, targetMirrorId: 'M4', toggleCount: 0 },
        { id: 'SW5', x: 430, y: 595, targetMirrorId: 'M5', toggleCount: 0 },
        { id: 'SW6', x: 885, y: 595, targetMirrorId: 'M6', toggleCount: 0 },
      ],
      chambers: [
        { id: 'C1', x: 960, y: 75, label: 'CHANNEL A' },
        { id: 'C2', x: 960, y: 270, label: 'CHANNEL B' },
        { id: 'C3', x: 960, y: 475, label: 'CHANNEL C (PULSED)' },
      ],
      stabilizer: { id: 'STAB', x: 565, y: 595, label: 'ENGINE STABILIZER' },
      ballasts: [
        {
          id: 'B1',
          railMinX: 720,
          railMaxX: 1090,
          y: 379,
          startX: 770,
          startDir: 1,
          patrolSpeed: 94,
          surgeSpeed: 440,
          patrolDuration: 2.6,
          warningDuration: 1.35,
          cooldownDuration: 0.9,
        },
        {
          id: 'B2',
          railMinX: 720,
          railMaxX: 1090,
          y: 579,
          startX: 1050,
          startDir: -1,
          patrolSpeed: 102,
          surgeSpeed: 460,
          patrolDuration: 2.3,
          warningDuration: 1.25,
          cooldownDuration: 0.9,
        },
      ],
      exit: { x: 1175, y: 559 },
      hasTutorial: false,
    },

    4: {
      id: 4,
      badge: 'CHAMBER IV',
      title: 'Level 4 – The Depth Junction',
      shortTitle: 'The Depth Junction',
      difficulty: 'Hard',
      briefingStory:
        'Deep within the flooded junction arches, wave conduits branch across broken catwalks. Misrouted beams bleed instability into neighboring lines.',
      objectiveSummary:
        'Route every wave cleanly without branch leaks to cancel Junctions A, B, and C, then activate the Junction Panel [E].',
      spawn: { x: 88, y: 600 },
      stabilityDrainRate: 1.5,
      clashDrainMultiplier: 2.4,
      recoveryRate: 18,
      strictNoLeaks: true,
      platforms: [
        { x: 50, y: 210, w: 1180, h: 24 },
        { x: 40, y: 405, w: 480, h: 24 },
        { x: 600, y: 405, w: 630, h: 24 },
        { x: 24, y: 600, w: 1232, h: 36 },
      ],
      ladders: [
        { x: 140, y1: 210, y2: 600 },
        { x: 645, y1: 210, y2: 600 },
        { x: 1060, y1: 210, y2: 405 },
      ],
      hideAlcoves: [
        { x: 690, y: 120, w: 88, h: 90 },
        { x: 685, y: 510, w: 88, h: 90 },
      ],
      emitters: [
        { id: 'E1', x: 210, y: 155, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'EMITTER A' },
        { id: 'E2', x: 210, y: 545, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'EMITTER B' },
        { id: 'E3', x: 1140, y: 350, dirDeg: 180, amp: 1.0, phaseDeg: 0, label: 'EMITTER C' },
      ],
      splitters: [
        { id: 'S1', x: 340, y: 155, modeIndex: 0, modes: BRANCH_DOWN_RIGHT_MODES },
        { id: 'S2', x: 380, y: 545, modeIndex: 0, modes: STANDARD_SPLITTER_MODES },
        { id: 'S3', x: 1040, y: 350, modeIndex: 0, modes: BRANCH_LEFT_DOWN_MODES },
      ],
      mirrors: [
        { id: 'M1', x: 540, y: 155, angleDeg: 45, phaseShiftDeg: 0 },
        { id: 'M2', x: 340, y: 350, angleDeg: 0, phaseShiftDeg: 0 },
        { id: 'M3', x: 770, y: 350, angleDeg: 90, phaseShiftDeg: 0 },
        { id: 'M4', x: 380, y: 465, angleDeg: 45, phaseShiftDeg: 0 },
        { id: 'M5', x: 820, y: 545, angleDeg: 90, phaseShiftDeg: 0 },
        { id: 'M6', x: 900, y: 350, angleDeg: 45, phaseShiftDeg: 0 },
        { id: 'M7', x: 1040, y: 510, angleDeg: 90, phaseShiftDeg: 0 },
      ],
      switches: [
        { id: 'SW1', x: 540, y: 200, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 340, y: 395, targetMirrorId: 'M2', toggleCount: 0 },
        { id: 'SW3', x: 770, y: 395, targetMirrorId: 'M3', toggleCount: 0 },
        { id: 'SW4', x: 455, y: 590, targetMirrorId: 'M4', toggleCount: 0 },
        { id: 'SW5', x: 820, y: 590, targetMirrorId: 'M5', toggleCount: 0 },
        { id: 'SW6', x: 900, y: 395, targetMirrorId: 'M6', toggleCount: 0 },
        { id: 'SW7', x: 1040, y: 590, targetMirrorId: 'M7', toggleCount: 0 },
      ],
      chambers: [
        { id: 'J1', x: 770, y: 155, label: 'JUNCTION A' },
        { id: 'J2', x: 820, y: 465, label: 'JUNCTION B' },
        { id: 'J3', x: 900, y: 510, label: 'JUNCTION C' },
      ],
      stabilizer: { id: 'STAB', x: 1125, y: 590, label: 'JUNCTION PANEL' },
      ballasts: [
        {
          id: 'B1',
          railMinX: 720,
          railMaxX: 1040,
          y: 184,
          startX: 740,
          startDir: 1,
          patrolSpeed: 98,
          surgeSpeed: 455,
          patrolDuration: 2.4,
          warningDuration: 1.25,
          cooldownDuration: 0.85,
        },
        {
          id: 'B2',
          railMinX: 700,
          railMaxX: 1070,
          y: 574,
          startX: 1030,
          startDir: -1,
          patrolSpeed: 106,
          surgeSpeed: 475,
          patrolDuration: 2.2,
          warningDuration: 1.2,
          cooldownDuration: 0.85,
        },
      ],
      exit: { x: 1195, y: 554 },
      hasTutorial: false,
    },

    5: {
      id: 5,
      badge: 'CHAMBER V · FINALE',
      title: 'Level 5 – The Lost Core',
      shortTitle: 'The Lost Core',
      difficulty: 'Very Hard',
      briefingStory:
        'At the heart of the sunken galleon towers the Lost Core. Synchronize West, East, and Abyssal wave rings with the Core Pulse, evade three cannon ballasts, and restore the interferometer.',
      objectiveSummary:
        'Cancel West, East, and Core-Sync channels simultaneously, then activate the Core Stabilizer [E] on the central bridge.',
      spawn: { x: 82, y: 600 },
      stabilityDrainRate: 1.55,
      clashDrainMultiplier: 2.5,
      recoveryRate: 20,
      centralCore: { x: 640, y: 280 },
      enginePulse: {
        period: 9.0,
        halfPeriod: 4.5,
        currentShiftDeg: 0,
        locked: false,
        label: 'CORE SYNC',
      },
      platforms: [
        { x: 40, y: 205, w: 495, h: 24 },
        { x: 745, y: 205, w: 495, h: 24 },
        { x: 180, y: 400, w: 920, h: 24 },
        { x: 24, y: 600, w: 1232, h: 36 },
      ],
      ladders: [
        { x: 290, y1: 205, y2: 600 },
        { x: 990, y1: 205, y2: 600 },
        { x: 640, y1: 400, y2: 600 },
      ],
      hideAlcoves: [
        { x: 595, y: 310, w: 90, h: 90 },
        { x: 420, y: 510, w: 88, h: 90 },
        { x: 750, y: 510, w: 88, h: 90 },
      ],
      emitters: [
        { id: 'E1', x: 100, y: 160, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'WEST SOURCE' },
        { id: 'E2', x: 1180, y: 115, dirDeg: 180, amp: 1.0, phaseDeg: 0, label: 'EAST SOURCE' },
        { id: 'E3', x: 140, y: 540, dirDeg: 0, amp: 1.0, phaseDeg: 0, label: 'CORE SOURCE' },
      ],
      splitters: [
        { id: 'S1', x: 220, y: 160, modeIndex: 0, modes: BRANCH_DOWN_RIGHT_MODES },
        { id: 'S2', x: 1060, y: 115, modeIndex: 0, modes: BRANCH_LEFT_DOWN_MODES },
        { id: 'S3', x: 340, y: 540, modeIndex: 0, modes: STANDARD_SPLITTER_MODES },
      ],
      mirrors: [
        { id: 'M1', x: 515, y: 160, angleDeg: 0, phaseShiftDeg: 0 },
        { id: 'M2', x: 220, y: 290, angleDeg: 0, phaseShiftDeg: 0 },
        { id: 'M3', x: 765, y: 115, angleDeg: 90, phaseShiftDeg: 0 },
        { id: 'M4', x: 1060, y: 290, angleDeg: 90, phaseShiftDeg: 0 },
        { id: 'M5', x: 340, y: 470, angleDeg: 45, phaseShiftDeg: 0 },
        { id: 'M6', x: 640, y: 540, angleDeg: 90, phaseShiftDeg: 0, pulsePhaseAffected: true },
      ],
      switches: [
        { id: 'SW1', x: 400, y: 195, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 220, y: 390, targetMirrorId: 'M2', toggleCount: 0 },
        { id: 'SW3', x: 880, y: 195, targetMirrorId: 'M3', toggleCount: 0 },
        { id: 'SW4', x: 1060, y: 390, targetMirrorId: 'M4', toggleCount: 0 },
        { id: 'SW5', x: 400, y: 590, targetMirrorId: 'M5', toggleCount: 0 },
        { id: 'SW6', x: 840, y: 590, targetMirrorId: 'M6', toggleCount: 0 },
      ],
      chambers: [
        { id: 'C1', x: 515, y: 290, label: 'WEST WING' },
        { id: 'C2', x: 765, y: 290, label: 'EAST WING' },
        { id: 'C3', x: 640, y: 470, label: 'CORE SYNC' },
      ],
      stabilizer: { id: 'STAB', x: 640, y: 390, label: 'CORE STABILIZER', isFinalCore: true },
      ballasts: [
        {
          id: 'B1',
          railMinX: 360,
          railMaxX: 920,
          y: 374,
          startX: 400,
          startDir: 1,
          patrolSpeed: 108,
          surgeSpeed: 485,
          patrolDuration: 2.3,
          warningDuration: 1.25,
          cooldownDuration: 0.85,
        },
        {
          id: 'B2',
          railMinX: 185,
          railMaxX: 545,
          y: 574,
          startX: 510,
          startDir: -1,
          patrolSpeed: 102,
          surgeSpeed: 465,
          patrolDuration: 2.5,
          warningDuration: 1.25,
          cooldownDuration: 0.85,
        },
        {
          id: 'B3',
          railMinX: 735,
          railMaxX: 1125,
          y: 574,
          startX: 770,
          startDir: 1,
          patrolSpeed: 110,
          surgeSpeed: 480,
          patrolDuration: 2.2,
          warningDuration: 1.2,
          cooldownDuration: 0.85,
        },
      ],
      exit: null,
      hasTutorial: false,
    },
  };

  const PLANNED_EXPANSION = [];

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
