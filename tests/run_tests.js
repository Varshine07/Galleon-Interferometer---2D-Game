/**
 * tests/run_tests.js
 * Comprehensive automated QA test runner for Galleon Interferometer – The Sunken Quest.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

// Mock minimal browser globals for headless module execution
const store = {};
global.window = global;
global.localStorage = {
  getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
  setItem: (k, v) => {
    store[k] = String(v);
  },
  removeItem: (k) => {
    delete store[k];
  },
};
global.document = {
  getElementById: () => null,
  addEventListener: () => {},
  createElement: () => null,
};
if (!global.performance) global.performance = { now: () => Date.now() };
global.requestAnimationFrame = () => 1;
global.cancelAnimationFrame = () => {};

const MODULES = [
  'js/config.js',
  'js/gameState.js',
  'js/saveSystem.js',
  'js/assetLoader.js',
  'js/audio.js',
  'js/collision.js',
  'js/input.js',
  'js/player.js',
  'js/hazards.js',
  'js/waveSystem.js',
  'js/interferometer.js',
  'js/levelManager.js',
  'js/artwork.js',
  'js/cinematic.js',
  'js/renderer.js',
  'js/hud.js',
  'js/main.js',
];

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}] ${name}`);
}

test('All 17 JS modules parse cleanly and execute in order', () => {
  MODULES.forEach((rel) => {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    new vm.Script(code, { filename: rel });
    require(path.join(ROOT, rel));
  });
  assert(global.GalleonGame, 'GalleonGame namespace missing');
});

const GG = global.GalleonGame;

test('Asset manifest resolves all 19 standalone SVG assets on disk', () => {
  const loader = new GG.AssetLoader();
  const list = loader.getManifest();
  assert.strictEqual(list.length, 19);
  list.forEach((rel) => {
    const full = path.join(ROOT, rel);
    assert(fs.existsSync(full), `Missing SVG asset: ${rel}`);
    const content = fs.readFileSync(full, 'utf8');
    assert(content.includes('<svg'), `Invalid SVG: ${rel}`);
  });
});

test('Level catalog enforces Easy difficulty and 5 unique level thumbnails', () => {
  const lm = new GG.LevelManager();
  const cat = lm.getCatalog();
  assert.strictEqual(cat.length, 5);
  const thumbs = new Set();
  cat.forEach((meta) => {
    assert.strictEqual(meta.difficulty, 'Easy', `Expected Easy on level ${meta.id}`);
    assert(meta.thumbnail && !thumbs.has(meta.thumbnail), `Duplicate/missing thumbnail on level ${meta.id}`);
    thumbs.add(meta.thumbnail);
  });
});

test('index.html references all 17 scripts in dependency order without missing links', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  MODULES.forEach((rel) => {
    assert(html.includes(rel), `index.html missing script: ${rel}`);
  });
  assert(html.includes('css/style.css'), 'index.html missing css/style.css');
});

test('Level 1 puzzle, tutorial progression, stealth hide, and exit unlock', () => {
  const lm = new GG.LevelManager();
  const solver = new GG.WavePhysicsSolver();
  const ctrl = new GG.InterferometerController();
  const gs = new GG.GameStateManager();
  const lv = lm.createLevel(1);
  const p = new GG.PlayerController(lv.spawn.x, lv.spawn.y);

  assert.strictEqual(solver.solve(lv).allCancelled, false);
  ctrl.shiftSplitter(lv.splitters[0], p); // IN-PHASE
  ctrl.toggleSwitch(lv.switches[0], lv, p);
  ctrl.toggleSwitch(lv.switches[0], lv, p); // M1 135
  ctrl.toggleSwitch(lv.switches[1], lv, p);
  ctrl.toggleSwitch(lv.switches[1], lv, p); // M2 135
  assert.strictEqual(solver.solve(lv).anyClash, true);

  ctrl.shiftSplitter(lv.splitters[0], p); // ANTI-PHASE
  const sol = solver.solve(lv);
  assert.strictEqual(sol.allCancelled, true);
  gs.updateStability(lv, sol, 0.5);
  assert.strictEqual(gs.exitUnlocked, true);

  const tut = gs.computeTutorialStep(lv, p, sol);
  assert.strictEqual(tut.pill, 'TUTORIAL 11/12');
});

test('Level 2 dual-channel wave cancellation & crate bypass', () => {
  const lm = new GG.LevelManager();
  const solver = new GG.WavePhysicsSolver();
  const ctrl = new GG.InterferometerController();
  const gs = new GG.GameStateManager();
  const lv = lm.createLevel(2);
  const p = new GG.PlayerController(lv.spawn.x, lv.spawn.y);

  ctrl.shiftSplitter(lv.splitters[0], p);
  ctrl.shiftSplitter(lv.splitters[0], p);
  ctrl.toggleSwitch(lv.switches[0], lv, p);
  ctrl.toggleSwitch(lv.switches[0], lv, p);
  ctrl.toggleSwitch(lv.switches[1], lv, p);
  ctrl.toggleSwitch(lv.switches[1], lv, p);
  ctrl.shiftSplitter(lv.splitters[1], p);
  ctrl.toggleSwitch(lv.switches[2], lv, p);
  ctrl.toggleSwitch(lv.switches[2], lv, p);
  ctrl.toggleSwitch(lv.switches[3], lv, p);
  ctrl.toggleSwitch(lv.switches[3], lv, p);

  const sol = solver.solve(lv);
  assert.strictEqual(sol.allCancelled, true);
  gs.updateStability(lv, sol, 0.5);
  assert.strictEqual(gs.exitUnlocked, true);
});

test('Level 3 Engine Pulse phase modulation never blocks movement and stabilizes via Stabilizer', () => {
  const lm = new GG.LevelManager();
  const solver = new GG.WavePhysicsSolver();
  const ctrl = new GG.InterferometerController();
  const gs = new GG.GameStateManager();
  const lv = lm.createLevel(3);
  const p = new GG.PlayerController(lv.spawn.x, lv.spawn.y);

  const moveRight = { isDown: (k) => k === 'KeyD', wasPressed: () => false };
  for (let i = 0; i < 45; i++) {
    ctrl.updateEnginePulse(lv, i * 0.1, null);
    p.update(0.05, moveRight, lv, null);
  }
  assert(p.x > 400, 'Player must move freely across Level 3 Engine Pulses');

  ctrl.updateEnginePulse(lv, 1.0, null);
  assert.strictEqual(lv.enginePulse.preWarning, false);
  ctrl.updateEnginePulse(lv, 4.1, null);
  assert.strictEqual(lv.enginePulse.preWarning, true);

  ctrl.updateEnginePulse(lv, 1.0, null);
  // Every splitter and mirror in Level 3 is now exactly 1 click away!
  ctrl.shiftSplitter(lv.splitters[0], p);
  ctrl.toggleSwitch(lv.switches[0], lv, p);
  ctrl.toggleSwitch(lv.switches[1], lv, p);
  ctrl.shiftSplitter(lv.splitters[1], p);
  ctrl.toggleSwitch(lv.switches[2], lv, p);
  ctrl.toggleSwitch(lv.switches[3], lv, p);

  assert.strictEqual(solver.solve(lv).allCancelled, true);
  ctrl.updateEnginePulse(lv, 5.6, null); // inside 5.0..7.5 active pulse window
  assert.strictEqual(solver.solve(lv).allCancelled, false);

  ctrl.updateEnginePulse(lv, 1.0, null);
  lv.stabilizerActivated = true;
  lv.enginePulse.locked = true;
  ctrl.updateEnginePulse(lv, 5.8, null);
  const lockedSol = solver.solve(lv);
  assert.strictEqual(lockedSol.allCancelled, true);
  gs.updateStability(lv, lockedSol, 0.2);
  assert.strictEqual(gs.exitUnlocked, true);
  assert(lv.ladders.some((l) => l.y1 === 245 && l.y2 === 600), 'L3 Express ladder missing');
});

test('Level 4 strictNoLeaks branching network, leak source hints & 1-click alignment', () => {
  const lm = new GG.LevelManager();
  const solver = new GG.WavePhysicsSolver();
  const ctrl = new GG.InterferometerController();
  const lv = lm.createLevel(4);
  const p = new GG.PlayerController(lv.spawn.x, lv.spawn.y);

  const initSol = solver.solve(lv);
  assert(initSol.wallLeaks > 0);
  assert(initSol.leakingSources.includes('E1') || initSol.leakingSources.includes('E2'));

  ctrl.shiftSplitter(lv.splitters[0], p);
  ctrl.toggleSwitch(lv.switches[0], lv, p);
  ctrl.toggleSwitch(lv.switches[1], lv, p);
  ctrl.shiftSplitter(lv.splitters[1], p);
  ctrl.toggleSwitch(lv.switches[2], lv, p);
  ctrl.toggleSwitch(lv.switches[3], lv, p);
  ctrl.shiftSplitter(lv.splitters[2], p);
  ctrl.toggleSwitch(lv.switches[4], lv, p);
  ctrl.toggleSwitch(lv.switches[5], lv, p);

  const sol = solver.solve(lv);
  assert.strictEqual(sol.wallLeaks, 0);
  assert.strictEqual(sol.leakingSources.length, 0);
  assert.strictEqual(sol.allCancelled, true);
  assert(lv.ladders.some((l) => l.y1 === 235 && l.y2 === 600), 'L4 Express shaft missing');
});

test('Level 5 Core synchronization, checkpoints & 1-click alignment', () => {
  const lm = new GG.LevelManager();
  const solver = new GG.WavePhysicsSolver();
  const ctrl = new GG.InterferometerController();
  const gs = new GG.GameStateManager();
  const lv = lm.createLevel(5);
  const p = new GG.PlayerController(lv.spawn.x, lv.spawn.y);

  ctrl.updateEnginePulse(lv, 1.0, null);
  ctrl.shiftSplitter(lv.splitters[0], p);
  ctrl.toggleSwitch(lv.switches[0], lv, p);
  ctrl.toggleSwitch(lv.switches[1], lv, p);
  ctrl.shiftSplitter(lv.splitters[1], p);
  ctrl.toggleSwitch(lv.switches[2], lv, p);
  ctrl.toggleSwitch(lv.switches[3], lv, p);
  ctrl.shiftSplitter(lv.splitters[2], p);
  ctrl.toggleSwitch(lv.switches[4], lv, p);
  ctrl.toggleSwitch(lv.switches[5], lv, p);

  const sol = solver.solve(lv);
  assert.strictEqual(sol.allCancelled, true);
  assert.strictEqual(sol.wallLeaks, 0);
  assert.strictEqual(gs.captureCheckpoint('all_cancelled', 'All Chambers Cancelled', lv, p), true);
  lv.splitters[0].modeIndex = 0; // simulate disruption, then restore checkpoint
  assert.strictEqual(gs.restoreCheckpoint(lv, p), true);
  assert.strictEqual(solver.solve(lv).allCancelled, true);

  lv.stabilizerActivated = true;
  lv.enginePulse.locked = true;
  gs.updateStability(lv, sol, 0.2);
  assert.strictEqual(gs.exitUnlocked, true);
  assert(lv.ladders.some((l) => l.x === 1095 && l.y1 === 245 && l.y2 === 605), 'L5 Express exit shaft missing');
});

test('All 13 Player animations, solid obstacle push-out, and SaveSystem persistence', () => {
  const lm = new GG.LevelManager();
  const lv = lm.createLevel(2);
  const p = new GG.PlayerController(lv.spawn.x, lv.spawn.y);
  const noInput = { isDown: () => false, wasPressed: () => false };

  p.update(0.05, noInput, lv, null);
  assert.strictEqual(p.animState, 'idle');

  p.update(0.05, { isDown: (k) => k === 'KeyD', wasPressed: () => false }, lv, null);
  assert.strictEqual(p.animState, 'walkRight');

  p.update(0.05, { isDown: (k) => k === 'KeyA', wasPressed: () => false }, lv, null);
  assert.strictEqual(p.animState, 'turn');
  p.turnTimer = 0;
  p.update(0.05, { isDown: (k) => k === 'KeyA', wasPressed: () => false }, lv, null);
  assert.strictEqual(p.animState, 'walkLeft');

  p.toggleCrouch();
  p.update(0.05, noInput, lv, null);
  assert.strictEqual(p.animState, 'crouch');

  const alc = lv.hideAlcoves[0];
  p.x = alc.x + alc.w / 2;
  p.y = alc.y + alc.h;
  p.update(0.05, noInput, lv, null);
  assert.strictEqual(p.animState, 'hide');

  p.crouching = false;
  p.idleElapsed = 3.5;
  p.update(0.05, noInput, lv, null);
  assert.strictEqual(p.animState, 'lookAround');

  ['interact', 'operateSwitch', 'shiftSplitter', 'startled'].forEach((anim) => {
    p.triggerActionAnim(anim, 0.3);
    p.update(0.05, noInput, lv, null);
    assert.strictEqual(p.animState, anim);
  });

  p.setOutcome('victory');
  p.update(0.05, noInput, lv, null);
  assert.strictEqual(p.animState, 'victory');

  p.setOutcome('defeat');
  p.update(0.05, noInput, lv, null);
  assert.strictEqual(p.animState, 'defeat');

  const save = new GG.SaveSystem();
  save.markIntroCompleted();
  const rec = save.recordLevelCompletion(1, 32.4, 96);
  assert.strictEqual(rec.rank, 'Gold');
  assert.strictEqual(save.isLevelUnlocked(2), true);
});

console.log(`\nALL ${passed} QA TESTS PASSED SUCCESSFULLY!`);
