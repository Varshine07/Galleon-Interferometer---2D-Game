/**
 * levelManager.js
 * Level catalog, puzzle definitions, structural layout, and progressive chamber builders for Levels 1-5.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  const LEVEL_CATALOG = [
    {
      id: 1,
      name: 'The Silent Hold',
      difficulty: 'Tutorial / Medium',
      subtitle: 'Learn wave splitting, 45° mirror switches, and stealth cover inside the flooded cargo hold.',
      story:
        'Descending through a breached hull plank, you enter the forward cargo hold. A single brass Interferometer emitter floods the upper channel with unstable cyan ripples while a rusted cannon ballast patrols the lower deck.',
      objective:
        'Split the wave into ANTI-PHASE, align Mirrors M1 & M2 to 135°, hide in Cover from the ballast, and reach the Exit Hatch.',
      badge: 'CHAMBER 01 · THE SILENT HOLD',
    },
    {
      id: 2,
      name: 'The Twin Channels',
      difficulty: 'Medium-Hard',
      subtitle: 'Balance two converging brass conduits while timing dual cannon ballast rails.',
      story:
        'Deeper inside the galleon, twin pressure ducts amplify each other into violent resonance. Only synchronized counter-phases across both chambers will calm the timber bulkheads.',
      objective:
        'Set Splitters S1 & S2 to ANTI-PHASE, rotate Mirrors M1-M4 to align both channels, and unlock the aft bulkhead hatch.',
      badge: 'CHAMBER 02 · THE TWIN CHANNELS',
    },
    {
      id: 3,
      name: 'The Engine Chamber',
      difficulty: 'Hard',
      subtitle: 'Navigate multi-deck gear catwalks and lock the Engine Pulse Harmonic Stabilizer.',
      story:
        'Huge brass flywheels churn the flooded engine bay. Every 7 seconds, an Engine Pulse flips Mirror M2’s reflected phase by 180°—requiring you to align the grid and trigger the Stabilizer before exiting.',
      objective:
        'Configure S1/S2 & Mirrors M1-M3, press [E] on the Harmonic Stabilizer while all chambers are cancelled, then escape via the upper hatch.',
      badge: 'CHAMBER 03 · THE ENGINE CHAMBER',
    },
    {
      id: 4,
      name: 'The Depth Junction',
      difficulty: 'Very Hard',
      subtitle: 'Route high-amplitude waves through branching relays with zero conduit leaks.',
      story:
        'High-pressure brass conduits crisscross this sunken junction. Stray ripples colliding with corroded ribs destabilize the chamber instantly—every splitter and relay mirror must lock cleanly into dual interference chambers.',
      objective:
        'Route E1 & E2 cleanly through S1-S3 and Mirrors M1-M5 into CH1 & CH2 with zero wall leaks, evade dual ballasts, and exit.',
      badge: 'CHAMBER 04 · THE DEPTH JUNCTION',
    },
    {
      id: 5,
      name: 'The Lost Core',
      difficulty: 'Extreme / Finale',
      subtitle: 'Synchronize three converging core chambers, tame the Engine Pulse, and restore the Galleon Interferometer.',
      story:
        'At the heart of the sunken galleon towers the prime brass Interferometer Core. Destructive ripples lash across three harmonic chambers at once while the Core Engine Pulse shifts mirror phases.',
      objective:
        'Cancel Channels 1, 2 & 3 simultaneously, stabilize the Core Synchronizer, and enter the Restoration Sanctum.',
      badge: 'CHAMBER 05 · THE LOST CORE',
    },
  ];

  function makeMirror(id, x, y, angleDeg, pulsePhaseAffected = false, phaseShiftDeg = 0) {
    return {
      id,
      x,
      y,
      angleDeg,
      visualAngleDeg: angleDeg,
      pulsePhaseAffected,
      phaseShiftDeg,
      toggleAppliedOnce: false,
    };
  }

  function makeSplitter(id, x, y, modes, modeIndex = 0) {
    return {
      id,
      x,
      y,
      modes,
      modeIndex,
      visualLerp: modeIndex,
    };
  }

  function buildLevel1() {
    return {
      id: 1,
      name: 'The Silent Hold',
      difficulty: 'Tutorial / Medium',
      subtitle: LEVEL_CATALOG[0].subtitle,
      objective: LEVEL_CATALOG[0].objective,
      theme: 'hold',
      spawn: { x: 105, y: 560 },
      stabilityDrainRate: 1.5,
      recoveryRate: 14,
      clashDrainMultiplier: 1.45,
      strictNoLeaks: false,
      hasCoreSync: false,
      stabilizerActivated: false,
      stabilizer: null,
      enginePulse: null,
      platforms: [
        { x1: 40, x2: 1240, y: 560, label: 'Cargo Deck' },
        { x1: 545, x2: 920, y: 410, label: 'Upper Catwalk' },
      ],
      ladders: [
        { x: 575, y1: 410, y2: 560 },
        { x: 890, y1: 410, y2: 560 },
      ],
      solidObstacles: [
        { x: 34, y: 516, w: 30, h: 44, kind: 'crate', label: 'Port Cargo Crate' },
      ],
      coverZones: [
        { x1: 642, x2: 734, y1: 455, y2: 560, label: 'Bulkhead Alcove' },
      ],
      emitters: [
        { id: 'E1', x: 220, y: 465, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
      ],
      splitters: [
        makeSplitter('S1', 410, 465, [
          {
            name: 'PASS (0°)',
            type: 'pass',
            outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
          },
          {
            name: 'IN-PHASE (0° / 0°)',
            type: 'split',
            outputs: [
              { dirDeg: -90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 0 },
            ],
          },
          {
            name: 'ANTI-PHASE (0° / 180°)',
            type: 'anti',
            outputs: [
              { dirDeg: -90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 180 },
            ],
          },
        ], 0),
      ],
      mirrors: [
        makeMirror('M1', 410, 250, 45),
        makeMirror('M2', 980, 465, 45),
      ],
      switches: [
        { id: 'SW1', x: 515, y: 525, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 775, y: 525, targetMirrorId: 'M2', toggleCount: 0 },
      ],
      chambers: [
        { id: 'CH1', x: 980, y: 250, label: 'Fore Dampening Chamber' },
      ],
      ballasts: [
        new GG.CannonBallast({
          id: 'B1',
          x: 880,
          y: 558,
          minX: 605,
          maxX: 935,
          dir: -1,
          patrolSpeed: 68,
          surgeSpeed: 170,
          warningTime: 1.05,
          surgeTime: 1.1,
          cooldownTime: 2.3,
          width: 48,
          height: 36,
        }),
      ],
      exit: { x: 1165, y: 516 },
    };
  }

  function buildLevel2() {
    return {
      id: 2,
      name: 'The Twin Channels',
      difficulty: 'Medium-Hard',
      subtitle: LEVEL_CATALOG[1].subtitle,
      objective: LEVEL_CATALOG[1].objective,
      theme: 'channels',
      spawn: { x: 90, y: 580 },
      stabilityDrainRate: 2.2,
      recoveryRate: 13,
      clashDrainMultiplier: 1.5,
      strictNoLeaks: false,
      hasCoreSync: false,
      stabilizerActivated: false,
      stabilizer: null,
      enginePulse: null,
      platforms: [
        { x1: 40, x2: 1240, y: 580, label: 'Lower Conduit Deck' },
        { x1: 185, x2: 1190, y: 390, label: 'Upper Valve Catwalk' },
      ],
      ladders: [
        { x: 215, y1: 390, y2: 580 },
        { x: 770, y1: 390, y2: 580 },
        { x: 1160, y1: 390, y2: 580 },
      ],
      solidObstacles: [
        { x: 920, y: 532, w: 46, h: 48, kind: 'crate', label: 'Reinforced Bulkhead Chest' },
      ],
      coverZones: [
        { x1: 455, x2: 535, y1: 475, y2: 580, label: 'Lower Pipe Niche' },
        { x1: 955, x2: 1025, y1: 285, y2: 390, label: 'Catwalk Valve Alcove' },
      ],
      emitters: [
        { id: 'E1', x: 120, y: 500, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
        { id: 'E2', x: 730, y: 315, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
      ],
      splitters: [
        makeSplitter('S1', 300, 500, [
          {
            name: 'PASS (0°)',
            type: 'pass',
            outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
          },
          {
            name: 'IN-PHASE (0° / 0°)',
            type: 'split',
            outputs: [
              { dirDeg: -90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 0 },
            ],
          },
          {
            name: 'ANTI-PHASE (0° / 180°)',
            type: 'anti',
            outputs: [
              { dirDeg: -90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 180 },
            ],
          },
        ], 0),
        makeSplitter('S2', 860, 315, [
          {
            name: 'PASS (0°)',
            type: 'pass',
            outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
          },
          {
            name: 'ANTI-PHASE (0° / 180°)',
            type: 'anti',
            outputs: [
              { dirDeg: -90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 180 },
            ],
          },
          {
            name: 'IN-PHASE (0° / 0°)',
            type: 'split',
            outputs: [
              { dirDeg: -90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 0 },
            ],
          },
        ], 0),
      ],
      mirrors: [
        makeMirror('M1', 300, 270, 45),
        makeMirror('M2', 620, 500, 45),
        makeMirror('M3', 860, 145, 45),
        makeMirror('M4', 1110, 315, 45),
      ],
      switches: [
        { id: 'SW1', x: 380, y: 545, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 560, y: 545, targetMirrorId: 'M2', toggleCount: 0 },
        { id: 'SW3', x: 935, y: 355, targetMirrorId: 'M3', toggleCount: 0 },
        { id: 'SW4', x: 1045, y: 355, targetMirrorId: 'M4', toggleCount: 0 },
      ],
      chambers: [
        { id: 'CH1', x: 620, y: 270, label: 'Fore Twin Channel' },
        { id: 'CH2', x: 1110, y: 145, label: 'Aft Twin Channel' },
      ],
      ballasts: [
        new GG.CannonBallast({
          id: 'B1',
          x: 720,
          y: 578,
          minX: 395,
          maxX: 840,
          dir: -1,
          patrolSpeed: 88,
          surgeSpeed: 215,
          warningTime: 0.9,
          surgeTime: 1.0,
          cooldownTime: 2.0,
          width: 48,
          height: 36,
        }),
        new GG.CannonBallast({
          id: 'B2',
          x: 1090,
          y: 388,
          minX: 800,
          maxX: 1130,
          dir: -1,
          patrolSpeed: 84,
          surgeSpeed: 205,
          warningTime: 0.95,
          surgeTime: 1.0,
          cooldownTime: 2.1,
          width: 46,
          height: 34,
        }),
      ],
      exit: { x: 1190, y: 536 },
    };
  }

  class LevelManager {
    getCatalog() {
      return LEVEL_CATALOG.map((item) => ({ ...item }));
    }

    getMetadata(levelId) {
      return LEVEL_CATALOG.find((l) => l.id === levelId) || LEVEL_CATALOG[0];
    }

    createLevel(levelId) {
      switch (levelId) {
        case 2:
          return buildLevel2();
        case 1:
        default:
          return buildLevel1();
      }
    }
  }

  GG.LevelManager = LevelManager;
})(window);
