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
