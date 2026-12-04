/**
 * Automated Node QA test runner for Galleon Interferometer – The Sunken Quest.
 * Parses index.html to load all game scripts in exact browser order (excluding DOM boot).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// Extract deferred script paths from index.html in exact order
const scriptMatches = Array.from(html.matchAll(/<script\s+[^>]*src="([^"]+)"/g)).map((m) => m[1]);
assert(scriptMatches.length >= 10, 'Expected modular script tags in index.html');

// Verify syntax of every script referenced by index.html
for (const relPath of scriptMatches) {
  const fullPath = path.join(ROOT, relPath);
  assert(fs.existsSync(fullPath), `Referenced script missing: ${relPath}`);
  const code = fs.readFileSync(fullPath, 'utf8');
  new vm.Script(code, { filename: relPath });
}
console.log(`✓ Verified syntax and existence of ${scriptMatches.length} script modules`);

// Load headless logic modules into VM
const store = {};
const sandbox = {
  window: null,
  performance: { now: () => 1000 },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  },
  console,
  Math,
};
sandbox.window = sandbox;
vm.createContext(sandbox);

const skipDomOnly = new Set([
  'js/audioManager.js',
  'js/artwork.js',
  'js/cinematic.js',
  'js/renderer.js',
  'js/inputManager.js',
  'js/uiManager.js',
  'js/main.js',
]);

for (const relPath of scriptMatches) {
  if (skipDomOnly.has(relPath)) continue;
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  vm.runInContext(code, sandbox, { filename: relPath });
}

// Verify all SVG asset files referenced in ASSET_MANIFEST exist on disk
assert(sandbox.GalleonGame.ASSET_MANIFEST, 'ASSET_MANIFEST should be loaded');
for (const [key, relAsset] of Object.entries(sandbox.GalleonGame.ASSET_MANIFEST)) {
  const fullAsset = path.join(ROOT, relAsset);
  assert(fs.existsSync(fullAsset), `Missing asset for key "${key}": ${relAsset}`);
  const svgText = fs.readFileSync(fullAsset, 'utf8');
  assert(svgText.includes('<svg') && svgText.includes('</svg>'), `Invalid SVG asset: ${relAsset}`);
}
console.log(`✓ Verified all ${Object.keys(sandbox.GalleonGame.ASSET_MANIFEST).length} SVG assets on disk`);

const GG = sandbox.GalleonGame;
const solver = new GG.WavePhysicsSolver();
const noopAudio = { playFootstep() {}, playWarningAlert() {}, playBallastMove() {} };

function toggleMirrorSteps(level, switchId, steps) {
  const sw = level.switches.find((s) => s.id === switchId);
  const mir = level.mirrors.find((m) => m.id === sw.targetMirrorId);
  for (let i = 0; i < steps; i++) {
    mir.angleDeg = (mir.angleDeg + 45) % 360;
  }
}

// Verify Levels 1-5 interactables are physically reachable
const expectedPlatforms = {
  1: { S1: 575, SW1: 575, SW2: 575, exit: 575 },
  2: { S1: 290, SW1: 290, SW2: 290, S2: 595, SW3: 595, SW4: 595, exit: 595 },
  3: { S1: 205, SW1: 205, SW2: 205, S2: 405, SW3: 405, SW4: 405, S3: 605, SW5: 605, SW6: 605, STAB: 605, exit: 605 },
  4: { S1: 210, SW1: 210, SW2: 405, SW3: 405, S3: 405, SW6: 405, S2: 600, SW4: 600, SW5: 600, SW7: 600, STAB: 600, exit: 600 },
  5: { S1: 205, SW1: 205, S2: 205, SW3: 205, SW2: 400, SW4: 400, STAB: 400, S3: 600, SW5: 600, SW6: 600 },
};

for (const lvlId of [1, 2, 3, 4, 5]) {
  const lvl = GG.createLevelInstance(lvlId);
  const map = expectedPlatforms[lvlId];
  const check = (obj, pY) => {
    const dist = Math.abs(pY - GG.CONFIG.PLAYER.standHeight / 2 - obj.y);
    assert(dist <= GG.CONFIG.PLAYER.interactRadius, `L${lvlId} object unreachable vertically`);
    assert(lvl.platforms.some((p) => p.y === pY && obj.x >= p.x + 16 && obj.x <= p.x + p.w - 16), `L${lvlId} object off platform`);
  };
  lvl.splitters.forEach((s) => check(s, map[s.id]));
  lvl.switches.forEach((sw) => check(sw, map[sw.id]));
  if (lvl.stabilizer) check(lvl.stabilizer, map[lvl.stabilizer.id]);
  if (lvl.exit) check(lvl.exit, map.exit);
}
console.log('✓ Verified interactable reachability for Levels 1–5');

// Level 1
const l1 = GG.createLevelInstance(1);
assert.strictEqual(solver.solve(l1).allCancelled, false);
l1.splitters[0].modeIndex = 2;
toggleMirrorSteps(l1, 'SW1', 2);
toggleMirrorSteps(l1, 'SW2', 2);
assert.strictEqual(solver.solve(l1).allCancelled, true);

// Level 2
const l2 = GG.createLevelInstance(2);
l2.splitters[0].modeIndex = 2;
l2.splitters[1].modeIndex = 2;
toggleMirrorSteps(l2, 'SW1', 2);
toggleMirrorSteps(l2, 'SW2', 1);
toggleMirrorSteps(l2, 'SW3', 1);
toggleMirrorSteps(l2, 'SW4', 2);
assert.strictEqual(solver.solve(l2).allCancelled, true);

// Level 3 (Engine Pulse)
const l3 = GG.createLevelInstance(3);
l3.splitters[0].modeIndex = 2;
l3.splitters[1].modeIndex = 2;
l3.splitters[2].modeIndex = 2;
toggleMirrorSteps(l3, 'SW1', 2);
toggleMirrorSteps(l3, 'SW2', 1);
toggleMirrorSteps(l3, 'SW3', 1);
toggleMirrorSteps(l3, 'SW4', 3);
toggleMirrorSteps(l3, 'SW5', 2);
toggleMirrorSteps(l3, 'SW6', 1);
l3.enginePulse.currentShiftDeg = 0;
assert.strictEqual(solver.solve(l3).allCancelled, true);
l3.enginePulse.currentShiftDeg = 180;
assert.strictEqual(solver.solve(l3).allCancelled, false);
l3.splitters[2].modeIndex = 1;
assert.strictEqual(solver.solve(l3).allCancelled, true);

// Level 4 (Branching routes + leaks)
const l4 = GG.createLevelInstance(4);
l4.splitters[0].modeIndex = 2;
l4.splitters[1].modeIndex = 2;
l4.splitters[2].modeIndex = 2;
toggleMirrorSteps(l4, 'SW1', 3);
toggleMirrorSteps(l4, 'SW2', 1);
toggleMirrorSteps(l4, 'SW3', 1);
toggleMirrorSteps(l4, 'SW4', 2);
toggleMirrorSteps(l4, 'SW5', 1);
toggleMirrorSteps(l4, 'SW6', 2);
toggleMirrorSteps(l4, 'SW7', 1);
assert.strictEqual(solver.solve(l4).allCancelled, true);
toggleMirrorSteps(l4, 'SW1', 1);
assert.strictEqual(solver.solve(l4).allCancelled, false);

// Level 5 (Core Sync + Halt + Ladders)
const l5 = GG.createLevelInstance(5);
l5.splitters[0].modeIndex = 2;
l5.splitters[1].modeIndex = 2;
l5.splitters[2].modeIndex = 2;
toggleMirrorSteps(l5, 'SW1', 1);
toggleMirrorSteps(l5, 'SW2', 1);
toggleMirrorSteps(l5, 'SW3', 1);
toggleMirrorSteps(l5, 'SW4', 1);
toggleMirrorSteps(l5, 'SW5', 2);
toggleMirrorSteps(l5, 'SW6', 1);
l5.enginePulse.currentShiftDeg = 0;
assert.strictEqual(solver.solve(l5).allCancelled, true);
l5.ballasts.forEach((b) => b.halt());
l5.ballasts.forEach((b) => assert.strictEqual(b.state, 'halted'));

const p3 = new GG.PlayerController(640, 605);
for (let i = 0; i < 30; i++) {
  p3.update(0.05, { isDown: (k) => k === 'KeyW' || (p3.y <= 415 && k === 'KeyD') }, l3, noopAudio);
  if (!p3.onLadder && p3.y === 405) break;
}
assert.strictEqual(p3.y, 405);
console.log('✓ Verified Levels 1–5 puzzles, Engine Pulse, branching leaks, Core Sync, and ladders');

// Stealth & Cannon Ballast collision
const p1 = new GG.PlayerController(685, 575);
const b1 = l1.ballasts[0];
b1.x = 695;
b1.state = 'patrol';
assert.strictEqual(b1.checkPlayerHit(p1), false);
b1.state = 'surge';
assert.strictEqual(b1.checkPlayerHit(p1), true);
p1.crouching = true;
p1.hidden = p1.crouching && l1.hideAlcoves.some((a) => GG.rectsOverlap(p1.getHitbox(), a));
assert.strictEqual(b1.checkPlayerHit(p1), false);

// Full 1->5 Progression, Ranks, & persistence
const save = new GG.SaveManager();
for (let id = 1; id <= 5; id++) {
  assert.strictEqual(save.isLevelUnlocked(id), true);
  const rec = save.recordLevelCompletion(id, 42 + id, 95 - id);
  assert.strictEqual(rec.rank, 'Gold');
}
const reloaded = new GG.SaveManager();
for (let id = 1; id <= 5; id++) {
  assert.strictEqual(reloaded.isLevelCompleted(id), true);
  assert.strictEqual(reloaded.getBestRank(id), 'Gold');
}
reloaded.markIntroCompleted();
reloaded.resetProgressKeepSettings();
assert.strictEqual(reloaded.isIntroCompleted(), true);
assert.strictEqual(reloaded.isLevelUnlocked(1), true);
assert.strictEqual(reloaded.isLevelUnlocked(2), false);

// GameStateManager stability collapse + Level 1 tutorial + InterferometerController 45° checks
const gs = new GG.GameStateManager();
const inter = new GG.InterferometerController();
const l1Test = GG.createLevelInstance(1);
const sw1 = l1Test.switches[0];
const m1Start = l1Test.mirrors[0].angleDeg;
const m1Next = inter.toggleSwitch(sw1, l1Test, null, null, null);
assert.strictEqual(m1Next, (m1Start + 45) % 360);
inter.updateEnginePulse(l3, 4.7, null);
assert.strictEqual(l3.enginePulse.currentShiftDeg, 180);

const unstable = { allCancelled: false, anyClash: true, maxInstability: 1.0 };
let collapsed = false;
for (let i = 0; i < 60; i++) {
  if (gs.updateStability(l1Test, unstable, 1.0)) {
    collapsed = true;
    break;
  }
}
assert.strictEqual(collapsed, true, 'Unstable clash must eventually collapse stability to 0%');
console.log('✓ Verified ranks, reset-progress safety, 45° switch delta, pulse timer, and collapse');
