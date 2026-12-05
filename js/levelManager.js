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

  class LevelManager {
    getCatalog() {
      return LEVEL_CATALOG.map((item) => ({ ...item }));
    }

    getMetadata(levelId) {
      return LEVEL_CATALOG.find((l) => l.id === levelId) || LEVEL_CATALOG[0];
    }

    createLevel(levelId) {
      switch (levelId) {
        case 1:
        default:
          return buildLevel1();
      }
    }
  }

  GG.LevelManager = LevelManager;
})(window);
