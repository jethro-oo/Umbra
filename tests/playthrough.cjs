// Run with "node tests/playthrough.cjs". This tests the game logic without the renderer.
const assert = require('node:assert/strict');
const { Game, STEP, levels } = require('../js/game.js');

// [x,y] positions the lamp. A number means "move toward the exit until this X position".
// The routes use normal movement, jumps and lantern changes. No teleporting.
const routes = [
  [[413, 297], 469, 'jump', 1450],
  [[222, 443], 351, 'jump', 722, 'jump', 1020, 'jump', 1400],
  [287, 'jump', 530, 'brake', [779, 408], [265, 507], 1155, 'jump', 1460],
  [
    [150, 440],
    206,
    'jump',
    479,
    'jump',
    769,
    'brake',
    [1495, 145],
    814,
    'jump',
    1229,
    'jump',
    1471,
    'depth',
  ],
  [
    [180, 476],
    277,
    'jump',
    827,
    'jump',
    947,
    'brake',
    [985, 349],
    1050,
    'brake',
    [535, 518],
    'jump',
    1471,
    'depth',
  ],
  [1362, 'jump', 1184, 'brake', [1425, 456], 142, 'depth'],
];
assert.equal(routes.length, levels.length);
function checkLevel(actions, index, mirrored = false) {
  const game = new Game(index);
  if (mirrored) game.load(index, true);
  function advance(seconds, stop = () => false) {
    for (let i = 0; i < seconds / STEP; i++) {
      if (game.finished || stop()) break;
      game.step(STEP);
    }
  }
  for (let action of actions) {
    if (mirrored) {
      if (typeof action === 'number') action = 1600 - action;
      else if (Array.isArray(action)) action = [1600 - action[0], action[1]];
    }
    if (Array.isArray(action)) {
      game.aim(...action);
      advance(0.55);
    } else if (action === 'jump') {
      game.press('Space');
      advance(0.025);
      game.keys.delete('Space');
    } else if (action === 'depth') {
      game.keys.clear();
      advance(0.25);
      assert.equal(game.finished, false, 'A ring in another lane cannot be entered from the middle');
      game.press(game.level.exitZ < 0 ? 'KeyW' : 'KeyS');
      advance(0.8);
    } else if (action === 'brake') {
      game.keys.clear();
      advance(0.25);
    } else {
      const left = game.level.start > game.level.gate;
      game.press(left ? 'KeyA' : 'KeyD');
      advance(4, () => (left ? game.player.x <= action : game.player.x >= action));
    }
  }
  assert.equal(game.finished, true, game.level.name + ' ring missed');
  assert.equal(game.stars.filter((s) => s.found).length, 3, game.level.name + ' star missed');
  console.log(mirrored ? 'Passed mirror' : 'Passed', game.level.name, '3/3 stars');
}
for (const mirrored of [false, true]) routes.forEach((seq, i) => checkLevel(seq, i, mirrored));
const demo = new Game(0);
demo.aim(413, 297);
for (let i = 0; i < 96; i++) demo.step(STEP);
const bridge = demo.platforms.find((s) => s.kind === 'beam');
assert.equal(bridge.b, 1210);
assert.equal(bridge.end, 522);
const edge = new Game(0);
edge.press('KeyW');
for (let i = 0; i < 120; i++) edge.step(STEP);
assert.equal(edge.player.floor, null);
console.log('Passed depth collision and ledge checks');

// Keep estimation and replay helpers separate from real game events.
const events = [];
const attempt = new Game(0, (name) => events.push(name));
const frames = (count) => {
  for (let i = 0; i < count; i++) attempt.step(STEP);
};
attempt.beginMove();
attempt.aim(555, 235);
attempt.aim(413, 297);
attempt.endMove();
frames(65);
assert.equal(attempt.history.length, 1);
attempt.press('KeyD');
frames(84);
attempt.press('Space');
frames(22);
const snapshot = JSON.stringify(attempt),
  eventCount = events.length;
const forecast = attempt.predictLanding();
assert.equal(JSON.stringify(attempt), snapshot, 'A marker cannot move the cat');
assert.equal(events.length, eventCount, 'A marker cannot award a star or play a sound');
assert.equal(forecast.floor, 'land1');
frames(Math.round(forecast.seconds / STEP));
assert.equal(attempt.player.floor, forecast.floor);
assert.equal(attempt.player.x, forecast.x);
const found = attempt.stars.filter((s) => s.found).length;
assert.ok(found > 0);
assert.equal(attempt.undoMove(), true);
assert.deepEqual([attempt.lamp.tx, attempt.lamp.ty], levels[0].lamp);
assert.equal(attempt.stars.filter((s) => s.found).length, found);
assert.equal(attempt.undoMove(), false);
attempt.load(0);
attempt.press('ShiftLeft');
frames(10);
assert.equal(attempt.time, 0);
attempt.press('KeyJ');
frames(24);
const slowDistance = levels[0].lamp[0] - attempt.lamp.tx;
attempt.load(0);
attempt.press('KeyJ');
frames(24);
assert.ok(slowDistance > 0 && slowDistance < (levels[0].lamp[0] - attempt.lamp.tx) * 0.3);
attempt.load(0);
attempt.press('KeyW');
frames(122);
assert.equal(attempt.predictLanding(), null);
attempt.keys.clear();
frames(124);
assert.equal(attempt.falls, 1);
assert.equal(attempt.player.floor, 'land0');
attempt.load(0);
assert.equal(attempt.falls, 0);
for (let i = 0; i < 16; i++) {
  attempt.beginMove();
  attempt.aim(400 + i * 10, 280);
  attempt.endMove();
}
assert.equal(attempt.history.length, 12);
attempt.load(0, true);
assert.equal(attempt.history.length, 0);
assert.equal(attempt.level.start, 1600 - levels[0].start);
assert.ok(attempt.level.hint.includes('right'));
attempt.load(0);
assert.equal(attempt.level.start, levels[0].start);
console.log('Passed forecast accuracy, undo, fine control, falls and restart checks');
