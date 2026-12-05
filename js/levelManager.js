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
      difficulty: 'Easy',
      thumbnail: 'assets/thumbnails/level_1.svg',
      subtitle: 'Ancient underwater cargo hold with wooden crates, barrels, and first brass interferometer arrays.',
      story:
        'Descending through a breached hull plank, you enter the forward cargo hold. A single brass Interferometer emitter floods the upper channel with unstable cyan ripples while a rusted cannon ballast patrols the lower deck.',
      objective:
        'Split the wave into ANTI-PHASE, align Mirrors M1 & M2 to 135°, hide in Cover from the ballast, and reach the Exit Hatch.',
      badge: 'CHAMBER 01 · THE SILENT HOLD',
    },
    {
      id: 2,
      name: 'The Twin Channels',
      difficulty: 'Easy',
      thumbnail: 'assets/thumbnails/level_2.svg',
      subtitle: 'Twin glowing cyan conduits pulsing across a riveted dual-deck mechanical room.',
      story:
        'Deeper inside the galleon, twin pressure ducts amplify each other into violent resonance. Only synchronized counter-phases across both chambers will calm the timber bulkheads.',
      objective:
        'Set Splitters S1 & S2 to ANTI-PHASE, rotate Mirrors M1-M4 to align both channels, and unlock the aft bulkhead hatch.',
      badge: 'CHAMBER 02 · THE TWIN CHANNELS',
    },
    {
      id: 3,
      name: 'The Engine Chamber',
      difficulty: 'Easy',
      thumbnail: 'assets/thumbnails/level_3.svg',
      subtitle: 'Towering brass gears and a pulsing central engine requiring Harmonic Stabilization.',
      story:
        'Huge brass flywheels churn the flooded engine bay. Every 7.5 seconds, an Engine Pulse briefly flips Mirror M2’s reflected phase for 2.5 seconds—align the grid during the 5-second calm window and trigger the Stabilizer.',
      objective:
        'Configure S1/S2 & Mirrors M1-M4, press [E] on the Harmonic Stabilizer while all chambers are cancelled, then escape via the aft hatch.',
      badge: 'CHAMBER 03 · THE ENGINE CHAMBER',
    },
    {
      id: 4,
      name: 'The Depth Junction',
      difficulty: 'Easy',
      thumbnail: 'assets/thumbnails/level_4.svg',
      subtitle: 'Branching copper pipe networks and glowing zero-leak wave relay junctions.',
      story:
        'High-pressure brass conduits crisscross this sunken junction. Stray ripples colliding with corroded ribs destabilize the chamber instantly—every splitter and relay mirror must lock cleanly into dual interference chambers.',
      objective:
        'Route E1 & E2 cleanly through S1-S3 and Mirrors M1-M6 into CH1 & CH2 with zero wall leaks, evade dual ballasts, and exit.',
      badge: 'CHAMBER 04 · THE DEPTH JUNCTION',
    },
    {
      id: 5,
      name: 'The Lost Core',
      difficulty: 'Easy',
      thumbnail: 'assets/thumbnails/level_5.svg',
      subtitle: 'Ancient sanctum housing a giant radiant cyan energy core and three converging rings.',
      story:
        'At the heart of the sunken galleon towers the prime brass Interferometer Core. Destructive ripples lash across three harmonic chambers at once while the Core Engine Pulse shifts mirror phases.',
      objective:
        'Cancel Channels 1, 2 & 3 simultaneously, stabilize the Core Synchronizer, and enter the Restoration Sanctum.',
      badge: 'CHAMBER 05 · THE LOST CORE',
    },
  ];

  function makeMirror(id, x, y, angleDeg, pulsePhaseAffected = false, phaseShiftDeg = 0, targetAngleDeg = null) {
    return {
      id,
      x,
      y,
      angleDeg,
      visualAngleDeg: angleDeg,
      pulsePhaseAffected,
      phaseShiftDeg,
      targetAngleDeg,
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
      difficulty: 'Easy',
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
        { x: 40, y: 560, w: 1200, h: 16, label: 'Cargo Deck' },
        { x: 545, y: 410, w: 375, h: 14, label: 'Upper Catwalk' },
      ],
      ladders: [
        { x: 575, y1: 410, y2: 560 },
        { x: 890, y1: 410, y2: 560 },
      ],
      solidObstacles: [
        { x: 34, y: 516, w: 30, h: 44, kind: 'crate', label: 'Port Cargo Crate' },
      ],
      hideAlcoves: [
        { x: 642, y: 455, w: 92, h: 105, label: 'Bulkhead Alcove' },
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
        makeMirror('M1', 410, 250, 45, false, 0, 135),
        makeMirror('M2', 980, 465, 45, false, 0, 135),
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
          railMinX: 605,
          railMaxX: 935,
          y: 534,
          startX: 880,
          startDir: -1,
          patrolSpeed: 68,
          surgeSpeed: 280,
          patrolDuration: 3.4,
          warningDuration: 1.5,
          cooldownDuration: 1.2,
        }),
      ],
      exit: { x: 1165, y: 516 },
    };
  }

  function buildLevel2() {
    return {
      id: 2,
      name: 'The Twin Channels',
      difficulty: 'Easy',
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
        { x: 40, y: 580, w: 1200, h: 16, label: 'Lower Conduit Deck' },
        { x: 185, y: 390, w: 1005, h: 14, label: 'Upper Valve Catwalk' },
      ],
      ladders: [
        { x: 215, y1: 390, y2: 580 },
        { x: 770, y1: 390, y2: 580 },
        { x: 1160, y1: 390, y2: 580 },
      ],
      solidObstacles: [
        { x: 920, y: 532, w: 46, h: 48, kind: 'crate', label: 'Reinforced Bulkhead Chest' },
      ],
      hideAlcoves: [
        { x: 455, y: 475, w: 80, h: 105, label: 'Lower Pipe Niche' },
        { x: 955, y: 285, w: 70, h: 105, label: 'Catwalk Valve Alcove' },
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
        makeMirror('M1', 300, 270, 45, false, 0, 135),
        makeMirror('M2', 620, 500, 45, false, 0, 135),
        makeMirror('M3', 860, 145, 45, false, 0, 135),
        makeMirror('M4', 1110, 315, 45, false, 0, 135),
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
          railMinX: 395,
          railMaxX: 840,
          y: 554,
          startX: 720,
          startDir: -1,
          patrolSpeed: 84,
          surgeSpeed: 330,
          patrolDuration: 3.1,
          warningDuration: 1.35,
          cooldownDuration: 1.0,
        }),
        new GG.CannonBallast({
          id: 'B2',
          railMinX: 800,
          railMaxX: 1130,
          y: 364,
          startX: 1090,
          startDir: -1,
          patrolSpeed: 80,
          surgeSpeed: 310,
          patrolDuration: 3.3,
          warningDuration: 1.35,
          cooldownDuration: 1.0,
        }),
      ],
      exit: { x: 1190, y: 536 },
    };
  }

  function buildLevel3() {
    return {
      id: 3,
      name: 'The Engine Chamber',
      difficulty: 'Easy',
      subtitle: LEVEL_CATALOG[2].subtitle,
      objective: LEVEL_CATALOG[2].objective,
      theme: 'engine',
      spawn: { x: 85, y: 600 },
      stabilityDrainRate: 1.8,
      recoveryRate: 15,
      clashDrainMultiplier: 1.35,
      strictNoLeaks: false,
      hasCoreSync: false,
      stabilizerActivated: false,
      stabilizer: { id: 'ST1', x: 460, y: 205, label: 'Harmonic Stabilizer' },
      enginePulse: {
        period: 7.5,
        halfPeriod: 5.0,
        currentShiftDeg: 0,
        timeRemaining: 5.0,
        locked: false,
        preWarning: false,
      },
      platforms: [
        { x: 40, y: 600, w: 1200, h: 16, label: 'Bottom Engine Deck' },
        { x: 120, y: 420, w: 1000, h: 14, label: 'Middle Gear Catwalk' },
        { x: 300, y: 245, w: 795, h: 14, label: 'Upper Turbine Catwalk' },
      ],
      ladders: [
        { x: 155, y1: 420, y2: 600 },
        { x: 740, y1: 420, y2: 600 },
        { x: 340, y1: 245, y2: 420 },
        { x: 990, y1: 245, y2: 420 },
        { x: 1065, y1: 245, y2: 600, label: 'Express Shortcut' },
      ],
      solidObstacles: [
        { x: 34, y: 556, w: 28, h: 44, kind: 'crate', label: 'Port Ballast Housing' },
        { x: 215, y: 376, w: 38, h: 44, kind: 'crate', label: 'Brass Gear Casing' },
      ],
      hideAlcoves: [
        { x: 525, y: 495, w: 72, h: 105, label: 'Lower Switch Alcove' },
        { x: 830, y: 495, w: 80, h: 105, label: 'Lower Flywheel Alcove' },
        { x: 545, y: 315, w: 80, h: 105, label: 'Mid-Deck Boiler Cover' },
      ],
      emitters: [
        { id: 'E1', x: 210, y: 520, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
        { id: 'E2', x: 585, y: 170, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
      ],
      splitters: [
        makeSplitter('S1', 390, 520, [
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
        makeSplitter('S2', 745, 170, [
          {
            name: 'PASS (0°)',
            type: 'pass',
            outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
          },
          {
            name: 'ANTI-PHASE (0° / 180°)',
            type: 'anti',
            outputs: [
              { dirDeg: 90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 180 },
            ],
          },
          {
            name: 'IN-PHASE (0° / 0°)',
            type: 'split',
            outputs: [
              { dirDeg: 90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 0 },
            ],
          },
        ], 0),
      ],
      mirrors: [
        makeMirror('M1', 390, 340, 90, false, 0, 135),
        makeMirror('M2', 665, 520, 90, true, 0, 135),
        makeMirror('M3', 745, 290, 0, false, 0, 45),
        makeMirror('M4', 965, 170, 0, false, 0, 45),
      ],
      switches: [
        { id: 'SW1', x: 475, y: 565, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 605, y: 565, targetMirrorId: 'M2', toggleCount: 0 },
        { id: 'SW3', x: 820, y: 385, targetMirrorId: 'M3', toggleCount: 0 },
        { id: 'SW4', x: 920, y: 210, targetMirrorId: 'M4', toggleCount: 0 },
      ],
      chambers: [
        { id: 'CH1', x: 665, y: 340, label: 'Turbine Resonance Chamber' },
        { id: 'CH2', x: 965, y: 290, label: 'Boiler Relief Chamber' },
      ],
      ballasts: [
        new GG.CannonBallast({
          id: 'B1',
          railMinX: 520,
          railMaxX: 1020,
          y: 574,
          startX: 960,
          startDir: -1,
          patrolSpeed: 64,
          surgeSpeed: 285,
          patrolDuration: 5.5,
          warningDuration: 2.1,
          cooldownDuration: 1.4,
        }),
        new GG.CannonBallast({
          id: 'B2',
          railMinX: 430,
          railMaxX: 960,
          y: 394,
          startX: 490,
          startDir: 1,
          patrolSpeed: 62,
          surgeSpeed: 280,
          patrolDuration: 5.8,
          warningDuration: 2.1,
          cooldownDuration: 1.4,
        }),
      ],
      exit: { x: 1185, y: 556 },
    };
  }

  function buildLevel4() {
    return {
      id: 4,
      name: 'The Depth Junction',
      difficulty: 'Easy',
      subtitle: LEVEL_CATALOG[3].subtitle,
      objective: LEVEL_CATALOG[3].objective,
      theme: 'junction',
      spawn: { x: 85, y: 600 },
      stabilityDrainRate: 2.0,
      recoveryRate: 14,
      clashDrainMultiplier: 1.4,
      strictNoLeaks: true,
      hasCoreSync: false,
      stabilizerActivated: false,
      stabilizer: null,
      enginePulse: null,
      platforms: [
        { x: 40, y: 600, w: 1200, h: 16, label: 'Lower Junction Deck' },
        { x: 160, y: 415, w: 1010, h: 14, label: 'Mid Junction Catwalk' },
        { x: 185, y: 235, w: 975, h: 14, label: 'High Relay Catwalk' },
      ],
      ladders: [
        { x: 205, y1: 235, y2: 600, label: 'Port Express Shaft' },
        { x: 910, y1: 415, y2: 600 },
        { x: 1095, y1: 235, y2: 600, label: 'Aft Express Shaft' },
        { x: 275, y1: 235, y2: 415 },
        { x: 990, y1: 235, y2: 415 },
      ],
      solidObstacles: [
        { x: 34, y: 556, w: 26, h: 44, kind: 'crate', label: 'Port Bulkhead Timber' },
        { x: 1015, y: 552, w: 44, h: 48, kind: 'crate', label: 'Aft Junction Crate' },
      ],
      hideAlcoves: [
        { x: 610, y: 495, w: 76, h: 105, label: 'Lower Valve Niche' },
        { x: 820, y: 495, w: 76, h: 105, label: 'Lower Junction Alcove' },
        { x: 500, y: 310, w: 76, h: 105, label: 'Mid Relay Alcove' },
      ],
      emitters: [
        { id: 'E1', x: 115, y: 515, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
        { id: 'E2', x: 855, y: 160, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
      ],
      splitters: [
        makeSplitter('S1', 295, 515, [
          {
            name: 'PASS (0°)',
            type: 'pass',
            outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
          },
          {
            name: 'ANTI-BRANCH (0° / 180°)',
            type: 'anti',
            outputs: [
              { dirDeg: -90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 180 },
            ],
          },
          {
            name: 'IN-PHASE BRANCH (0° / 0°)',
            type: 'split',
            outputs: [
              { dirDeg: -90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 0 },
            ],
          },
        ], 0),
        makeSplitter('S2', 455, 345, [
          {
            name: 'DIVERT DOWN (90°)',
            type: 'divert',
            outputs: [{ dirDeg: 90, ampScale: 1.0, phaseOffset: 0 }],
          },
          {
            name: 'FORWARD RELAY (0°)',
            type: 'pass',
            outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
          },
        ], 0),
        makeSplitter('S3', 945, 160, [
          {
            name: 'PASS (0°)',
            type: 'pass',
            outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
          },
          {
            name: 'ANTI-BRANCH (0° / 180°)',
            type: 'anti',
            outputs: [
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 90, ampScale: 0.707, phaseOffset: 180 },
            ],
          },
          {
            name: 'IN-PHASE BRANCH (0° / 0°)',
            type: 'split',
            outputs: [
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 90, ampScale: 0.707, phaseOffset: 0 },
            ],
          },
        ], 0),
      ],
      mirrors: [
        makeMirror('M1', 295, 345, 90, false, 0, 135),
        makeMirror('M2', 765, 515, 90, false, 0, 135),
        makeMirror('M3', 665, 345, 90, false, 0, 135),
        makeMirror('M4', 765, 165, 0, false, 0, 45),
        makeMirror('M5', 1125, 160, 0, false, 0, 45),
        makeMirror('M6', 945, 345, 0, false, 0, 45),
      ],
      switches: [
        { id: 'SW1', x: 355, y: 565, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 700, y: 565, targetMirrorId: 'M2', toggleCount: 0 },
        { id: 'SW3', x: 610, y: 380, targetMirrorId: 'M3', toggleCount: 0 },
        { id: 'SW4', x: 805, y: 200, targetMirrorId: 'M4', toggleCount: 0 },
        { id: 'SW5', x: 1070, y: 200, targetMirrorId: 'M5', toggleCount: 0 },
        { id: 'SW6', x: 875, y: 380, targetMirrorId: 'M6', toggleCount: 0 },
      ],
      chambers: [
        { id: 'CH1', x: 665, y: 165, label: 'Deep Port Relay Chamber' },
        { id: 'CH2', x: 1125, y: 345, label: 'Deep Starboard Relay Chamber' },
      ],
      ballasts: [
        new GG.CannonBallast({
          id: 'B1',
          railMinX: 430,
          railMaxX: 980,
          y: 574,
          startX: 920,
          startDir: -1,
          patrolSpeed: 68,
          surgeSpeed: 295,
          patrolDuration: 5.5,
          warningDuration: 2.1,
          cooldownDuration: 1.4,
        }),
        new GG.CannonBallast({
          id: 'B2',
          railMinX: 340,
          railMaxX: 960,
          y: 389,
          startX: 420,
          startDir: 1,
          patrolSpeed: 66,
          surgeSpeed: 290,
          patrolDuration: 5.8,
          warningDuration: 2.1,
          cooldownDuration: 1.4,
        }),
      ],
      exit: { x: 1185, y: 556 },
    };
  }

  function buildLevel5() {
    return {
      id: 5,
      name: 'The Lost Core',
      difficulty: 'Easy',
      subtitle: LEVEL_CATALOG[4].subtitle,
      objective: LEVEL_CATALOG[4].objective,
      theme: 'core',
      spawn: { x: 80, y: 605 },
      stabilityDrainRate: 2.1,
      recoveryRate: 14,
      clashDrainMultiplier: 1.4,
      strictNoLeaks: true,
      hasCoreSync: true,
      stabilizerActivated: false,
      stabilizer: { id: 'ST1', x: 640, y: 205, label: 'Core Synchronizer' },
      enginePulse: {
        period: 7.5,
        halfPeriod: 5.0,
        currentShiftDeg: 0,
        timeRemaining: 5.0,
        locked: false,
        preWarning: false,
      },
      platforms: [
        { x: 40, y: 605, w: 1200, h: 16, label: 'Core Lower Foundation' },
        { x: 110, y: 425, w: 1060, h: 14, label: 'Middle Harmonic Walkway' },
        { x: 200, y: 245, w: 925, h: 14, label: 'Upper Core Bridge' },
      ],
      ladders: [
        { x: 140, y1: 425, y2: 605 },
        { x: 230, y1: 245, y2: 605, label: 'Port Express Core Shaft' },
        { x: 640, y1: 425, y2: 605 },
        { x: 1095, y1: 245, y2: 605, label: 'Express Sanctum Shaft' },
        { x: 1005, y1: 245, y2: 425 },
      ],
      solidObstacles: [
        { x: 34, y: 561, w: 26, h: 44, kind: 'crate', label: 'Port Ballast Stop' },
        { x: 1142, y: 381, w: 26, h: 44, kind: 'crate', label: 'Starboard Valve Crate' },
      ],
      hideAlcoves: [
        { x: 525, y: 500, w: 80, h: 105, label: 'Core Lower Alcove' },
        { x: 805, y: 320, w: 80, h: 105, label: 'Mid Harmonic Alcove' },
        { x: 405, y: 140, w: 80, h: 105, label: 'Upper Core Niche' },
      ],
      emitters: [
        { id: 'E1', x: 95, y: 520, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
        { id: 'E2', x: 495, y: 165, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
        { id: 'E3', x: 835, y: 520, dirDeg: 0, amp: 1.0, phaseDeg: 0 },
      ],
      splitters: [
        makeSplitter('S1', 210, 520, [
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
        makeSplitter('S2', 585, 165, [
          {
            name: 'PASS (0°)',
            type: 'pass',
            outputs: [{ dirDeg: 0, ampScale: 1.0, phaseOffset: 0 }],
          },
          {
            name: 'ANTI-PHASE (0° / 180°)',
            type: 'anti',
            outputs: [
              { dirDeg: 90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 180 },
            ],
          },
          {
            name: 'IN-PHASE (0° / 0°)',
            type: 'split',
            outputs: [
              { dirDeg: 90, ampScale: 0.707, phaseOffset: 0 },
              { dirDeg: 0, ampScale: 0.707, phaseOffset: 0 },
            ],
          },
        ], 0),
        makeSplitter('S3', 940, 520, [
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
        makeMirror('M1', 210, 355, 90, false, 0, 135),
        makeMirror('M2', 430, 520, 90, true, 0, 135),
        makeMirror('M3', 585, 315, 0, false, 0, 45),
        makeMirror('M4', 775, 165, 0, false, 0, 45),
        makeMirror('M5', 940, 355, 90, false, 0, 135),
        makeMirror('M6', 1110, 520, 90, false, 0, 135),
      ],
      switches: [
        { id: 'SW1', x: 250, y: 568, targetMirrorId: 'M1', toggleCount: 0 },
        { id: 'SW2', x: 380, y: 568, targetMirrorId: 'M2', toggleCount: 0 },
        { id: 'SW3', x: 530, y: 390, targetMirrorId: 'M3', toggleCount: 0 },
        { id: 'SW4', x: 730, y: 210, targetMirrorId: 'M4', toggleCount: 0 },
        { id: 'SW5', x: 890, y: 390, targetMirrorId: 'M5', toggleCount: 0 },
        { id: 'SW6', x: 1055, y: 568, targetMirrorId: 'M6', toggleCount: 0 },
      ],
      chambers: [
        { id: 'CH1', x: 430, y: 355, label: 'Port Harmonic Conduit' },
        { id: 'CH2', x: 775, y: 315, label: 'Central Core Conduit' },
        { id: 'CH3', x: 1110, y: 355, label: 'Starboard Core Conduit' },
      ],
      ballasts: [
        new GG.CannonBallast({
          id: 'B1',
          railMinX: 280,
          railMaxX: 1015,
          y: 579,
          startX: 860,
          startDir: -1,
          patrolSpeed: 68,
          surgeSpeed: 295,
          patrolDuration: 5.5,
          warningDuration: 2.1,
          cooldownDuration: 1.4,
        }),
        new GG.CannonBallast({
          id: 'B2',
          railMinX: 300,
          railMaxX: 980,
          y: 399,
          startX: 360,
          startDir: 1,
          patrolSpeed: 66,
          surgeSpeed: 290,
          patrolDuration: 5.6,
          warningDuration: 2.1,
          cooldownDuration: 1.4,
        }),
        new GG.CannonBallast({
          id: 'B3',
          railMinX: 310,
          railMaxX: 950,
          y: 219,
          startX: 890,
          startDir: -1,
          patrolSpeed: 66,
          surgeSpeed: 285,
          patrolDuration: 5.8,
          warningDuration: 2.1,
          cooldownDuration: 1.4,
        }),
      ],
      exit: { x: 1185, y: 561 },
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
        case 5:
          return buildLevel5();
        case 4:
          return buildLevel4();
        case 3:
          return buildLevel3();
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
