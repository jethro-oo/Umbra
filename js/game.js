'use strict';
// World units use a 1600 x 900 design frame. Y increases down the screen.
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
const mix = (a, b, t) => a + (b - a) * t;
const num = (n) => String(n).padStart(2, '0');
const TAU = 2 * Math.PI;
function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
// Each island is [left, right, surface Y, optional light projector].
const levels = [
  {
    name: 'First Light',
    start: 250,
    lamp: [582, 256],
    land: [
      [-550, 489, 608],
      [672, 838, 567, 'cast'],
      [1210, 2150, 522],
    ],
    stars: [
      [558, 478],
      [941, 496],
      [1250, 450],
    ],
    gate: 1379,
    hint: 'Drag the lantern left to extend the light bridge across the gap. Jump onto the marked island, then cross to the ring.',
  },
  {
    name: 'Sunset Steps',
    start: 198,
    lamp: [341, 222],
    land: [
      [-550, 377, 673],
      [537, 705, 621, 'cast'],
      [1160, 2150, 364],
    ],
    stars: [
      [451, 536],
      [827, 455],
      [1119, 307],
    ],
    gate: 1366,
    hint: 'Move the lantern down and left to tilt the bridge upward. Jump from the high end to the ring.',
  },
  {
    name: 'Drifting Stone',
    start: 197,
    lamp: [1242, 190],
    land: [
      [-550, 388, 632],
      [1240, 2150, 351],
    ],
    lift: { x: 801, y: 478, dx: 0.65, dy: 0.87, min: 478, max: 1155, top: 305, bottom: 660, w: 223 },
    stars: [
      [481, 548],
      [789, 381],
      [1180, 257],
    ],
    gate: 1405,
    hint: 'Jump onto the glowing lift. Drag the lantern left and down to carry the creature right and up. You can jump from the lift.',
  },
  {
    name: 'Switchback',
    start: 129,
    lamp: [778, 278],
    land: [
      [-550, 237, 676],
      [371, 494, 648, 'cast'],
      [742, 874, 521],
      [1131, 1254, 407, 'cast'],
      [1389, 2150, 372],
    ],
    stars: [
      [555, 496],
      [807, 390],
      [1067, 332],
    ],
    gate: 1491,
    hint: 'Pull the lantern far left and down to reach the middle island. Once you land there, move it to the far upper right. The next bridge will point back toward you.',
  },
  {
    name: 'Last Ember',
    start: 160,
    lamp: [677, 205],
    land: [
      [-550, 304, 673],
      [464, 599, 621, 'cast'],
      [913, 1024, 414],
      [1394, 2150, 308],
    ],
    lift: { x: 1122, y: 464, dx: 0.36, dy: 0.77, min: 969, max: 1330, top: 300, bottom: 620, w: 150 },
    stars: [
      [389, 553],
      [853, 378],
      [1250, 207],
    ],
    gate: 1492,
    hint: 'Make a steep ramp up to the small island. Bring the lift close by moving the lantern right, then ride it upward toward the last ring.',
  },
  {
    name: 'Midnight Crossing',
    start: 1474,
    lamp: [739, 200],
    night: true,
    land: [
      [1288, 2150, 666],
      [821, 964, 562, 'cast'],
      [414, 542, 426, 'cast'],
      [-550, 228, 311],
    ],
    stars: [
      [1130, 481],
      [705, 439],
      [313, 248],
    ],
    gate: 123,
    lift: { x: 1124, y: 477, dx: 0.279, dy: 0.72, min: 940, max: 1190, top: 390, bottom: 670, w: 175 },
    hint: 'Go left this time. Jump onto the lift, then drag the lantern right and down. Cross the light bridges to collect the three stars and open the ring.',
  },
];
// The player can cross the full width of an island. Some rings stand off the central path.
levels.forEach((level, i) => {
  level.exitZ = [0, 0, 0, -134, 134, -134][i];
});
// Reflect all world X coordinates while keeping the scene and controls right-side up.
function mirrorLevel(level) {
  const flip = (x) => 1600 - x,
    lift = level.lift;
  return {
    ...level,
    start: flip(level.start),
    gate: flip(level.gate),
    lamp: [flip(level.lamp[0]), level.lamp[1]],
    land: level.land.map(([a, b, ...rest]) => [flip(b), flip(a), ...rest]),
    stars: level.stars.map(([x, y]) => [flip(x), y]),
    lift: lift && { ...lift, x: flip(lift.x), min: flip(lift.max), max: flip(lift.min) },
    hint: level.hint.replace(/\b(left|right)\b/g, (dir) => (dir === 'left' ? 'right' : 'left')),
  };
}
function groundHeight(s, x) {
  return mix(s.y, s.end, clamp((x - s.a) / (s.b - s.a || 1), 0, 1));
}
function over(s, x, z, tolerance = 10) {
  return x >= s.a - tolerance && x <= s.b + tolerance && Math.abs(z - s.z) <= s.half + tolerance;
}
function surfaces(level, L) {
  const list = level.land.map(([a, b, y, kind], i) => ({
    id: 'land' + i,
    kind: kind || 'island',
    z: 0,
    half: b - a > 300 ? 217 : 111,
    a,
    b,
    y,
    end: y,
  }));
  for (let i = 0; i < level.land.length; i++) {
    const stone = list[i];
    if (stone.kind !== 'cast') continue;
    const mid = (stone.a + stone.b) / 2,
      d = mid - L.x;
    // A stylized point projection. Lowering the lantern extends the bridge.
    let length = clamp((Math.abs(d) * 302) / Math.max(168, stone.y - L.y), 0, 527);
    const slope = clamp((250 - L.y) * 0.00255, -0.51, 0.36);
    let tip = Math.min(728, stone.y + slope * length);
    // Snap nearly level ends to the next landing so light bridges do not cut through its paving.
    const landing = list
      .slice(0, level.land.length)
      .map((s) => ({
        distance: d > 0 ? s.a - stone.b : stone.a - s.b,
        y: s.y,
      }))
      .filter((q) => q.distance > 0 && q.distance < length + 6)
      .sort((a, b) => a.distance - b.distance)[0];
    if (
      landing &&
      Math.abs(slope) < 0.2 &&
      Math.abs(stone.y + slope * landing.distance - landing.y) < 9
    ) {
      length = landing.distance;
      tip = landing.y;
    }
    if (length < 4) continue;
    list.push({
      id: 'cast' + i,
      kind: 'beam',
      z: 0,
      half: 83,
      from: mid,
      right: d > 0,
      a: d > 0 ? stone.b - 2 : stone.a - length,
      b: d > 0 ? stone.b + length : stone.a + 2,
      y: d > 0 ? stone.y : tip,
      end: d > 0 ? tip : stone.y,
    });
  }
  if (level.lift) {
    const p = level.lift,
      x = clamp(p.x + (800 - L.x) * p.dx, p.min, p.max);
    const y = clamp(p.y + (310 - L.y) * p.dy, p.top, p.bottom);
    list.push({ id: 'lift', kind: 'lift', z: 0, half: 99, a: x - p.w / 2, b: x + p.w / 2, y, end: y });
  }
  return list;
}
const STEP = 1 / 120;
class Game {
  constructor(index, emit = () => {}) {
    this.emit = emit;
    this.keys = new Set();
    this.load(index);
  }
  load(index, mirrored = false) {
    this.index = index;
    this.mirrored = mirrored;
    this.level = mirrored ? mirrorLevel(levels[index]) : levels[index];
    this.time = 0;
    this.falls = 0;
    this.started = false;
    this.finished = false;
    const [x, y] = this.level.lamp;
    this.lamp = { x, y, tx: x, ty: y, vx: 0, vy: 0 };
    this.moved = false;
    this.history = [];
    this.lampStart = null;
    this.platforms = surfaces(this.level, this.lamp);
    this.stars = this.level.stars.map(([x, y]) => ({ x, y, found: false }));
    this.respawn();
    this.keys.clear();
  }
  respawn() {
    this.player = {
      x: this.level.start,
      y: this.level.land[0][2],
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      face: this.level.start > this.level.gate ? -1 : 1,
      floor: 'land0',
      coyote: 0.09,
      buffer: 0,
      squish: 0,
      walk: 0,
      dying: 0,
    };
  }
  // Record one destination per gesture, even when a drag sends many positions.
  beginMove() {
    if (!this.lampStart) this.lampStart = [this.lamp.tx, this.lamp.ty];
  }
  endMove() {
    const point = this.lampStart;
    this.lampStart = null;
    if (!point || Math.hypot(point[0] - this.lamp.tx, point[1] - this.lamp.ty) < 1) return;
    this.history.push(point);
    if (this.history.length > 12) this.history.shift();
  }
  undoMove() {
    this.endMove();
    const point = this.history.pop();
    if (!point) return false;
    this.aim(...point);
    return true;
  }
  aim(x, y) {
    const L = this.lamp;
    L.tx = clamp(x, 80, 1520);
    L.ty = clamp(y, 143, 518);
    if (Math.hypot(L.tx - this.level.lamp[0], L.ty - this.level.lamp[1]) > 16) this.moved = true;
  }
  press(key) {
    if (this.finished) return;
    if (
      ![
        'KeyA',
        'KeyD',
        'KeyW',
        'KeyS',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'Space',
        'ShiftLeft',
        'ShiftRight',
        'KeyI',
        'KeyJ',
        'KeyK',
        'KeyL',
      ].includes(key)
    )
      return;
    this.keys.add(key);
    if (key === 'Space') this.player.buffer = 0.14;
  }
  // Simulate the current input on an isolated copy. The preview must not award stars or fire effects.
  predictLanding() {
    if (this.player.floor || this.player.dying || this.finished) return null;
    const copy = Object.assign(Object.create(Game.prototype), this, {
      player: { ...this.player },
      lamp: { ...this.lamp },
      stars: [],
      emit: () => {},
    });
    for (let i = 0; i < 144; i++) {
      copy.step(STEP);
      if (copy.player.dying || copy.finished) return null;
      if (copy.player.floor) return { ...copy.player, seconds: (i + 1) * STEP };
    }
    return null;
  }
  step(dt) {
    if (this.finished) return;
    if (
      !this.started &&
      (this.moved || this.player.buffer > 0 || Array.from(this.keys).some((k) => !k.startsWith('Shift')))
    )
      this.started = true;
    if (this.started) this.time += dt;
    const p = this.player,
      L = this.lamp,
      down = (key) => this.keys.has(key);
    const dx = +down('KeyL') - down('KeyJ'),
      dy = +down('KeyK') - down('KeyI');
    if (dx || dy) {
      const pace = (down('ShiftLeft') || down('ShiftRight') ? 0.23 : 1) / Math.hypot(dx, dy);
      this.aim(L.tx + dx * dt * 745 * pace, L.ty + dy * dt * 498 * pace);
    }
    const rate = 1 - Math.exp(-16 * dt);
    L.vx = ((L.tx - L.x) * rate) / dt;
    L.vy = ((L.ty - L.y) * rate) / dt;
    L.x += L.vx * dt;
    L.y += L.vy * dt;
    const before = this.platforms;
    this.platforms = surfaces(this.level, L);
    if (p.dying > 0) {
      p.dying -= dt;
      if (p.dying <= 0) {
        this.respawn();
        this.emit('spawn', this.player);
      }
      return;
    }
    const past = before.find((s) => s.id === p.floor);
    let floor = this.platforms.find((s) => s.id === p.floor);
    if (floor && floor.kind === 'lift') p.x += floor.a - past.a;
    // Stay attached to the same point on a tilting bridge while it still exists.
    if (floor && over(floor, p.x, p.z)) p.y = groundHeight(floor, p.x);
    else {
      floor = null;
      p.floor = null;
    }
    p.coyote = floor ? 0.09 : Math.max(0, p.coyote - dt);
    const dir = +(down('KeyD') || down('ArrowRight')) - +(down('KeyA') || down('ArrowLeft'));
    const forward = +(down('KeyS') || down('ArrowDown')) - +(down('KeyW') || down('ArrowUp'));
    const speed = 343 / Math.max(1, Math.hypot(dir, forward));
    if (dir) p.face = dir;
    const accel = (floor ? 2610 : 1890) * dt;
    p.vx += clamp(speed * dir - p.vx, -accel, accel);
    p.vz += clamp(forward * speed * 0.79 - p.vz, -accel, accel);
    p.squish *= Math.exp(-11 * dt);
    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -748;
      p.buffer = 0;
      p.coyote = 0;
      p.floor = null;
      floor = null;
      p.squish = -0.15;
      this.emit('jump', p);
    }
    p.buffer = Math.max(0, p.buffer - dt);
    const lastY = p.y;
    p.x = clamp(p.x + p.vx * dt, 44, 1556);
    p.z += p.vz * dt;
    if (floor && over(floor, p.x, p.z)) {
      p.y = groundHeight(floor, p.x);
      p.walk += dt * Math.hypot(p.vx, p.vz) * 0.053;
    } else {
      p.floor = null;
      p.vy += 2110 * dt;
      p.y += p.vy * dt;
    }
    // One-way platforms. At a seam the highest reachable surface wins.
    let hit = null,
      high = Infinity;
    for (const s of this.platforms) {
      if (!over(s, p.x, p.z)) continue;
      const y = groundHeight(s, p.x),
        old = before.find((v) => v.id === s.id);
      const prev = old && over(old, p.x, p.z) ? groundHeight(old, p.x) : y;
      const crossed = !p.floor && p.vy >= 0 && lastY <= prev + 3 && p.y >= y;
      const join = p.floor && y <= p.y + 0.01 && y >= p.y - 8;
      if ((crossed || join) && y < high) {
        high = y;
        hit = s;
      }
    }
    if (hit) {
      if (!p.floor && p.vy > 235) {
        p.squish = 0.21;
        this.emit('land', p);
      }
      p.vy = 0;
      p.y = high;
      p.floor = hit.id;
    }
    if (p.y > 751 && !p.floor) {
      this.falls++;
      p.dying = 0.38;
      this.emit('fall', p);
      return;
    }
    for (const star of this.stars) {
      if (!star.found && Math.hypot(star.x - p.x, star.y - (p.y - 39), p.z * 0.7) < 55) {
        star.found = true;
        this.emit('star', star);
      }
    }
    const gy = this.level.land.at(-1)[2];
    if (
      (!this.level.night || this.stars.every((s) => s.found)) &&
      Math.abs(p.x - this.level.gate) < 56 &&
      Math.abs(p.z - this.level.exitZ) < 59 &&
      p.y > gy - 135 &&
      p.y <= gy + 6
    ) {
      this.finished = true;
      this.emit('finish', p);
    }
  }
}

// Expose the same simulation to the optional Node.js checks.
if (typeof module !== 'undefined' && module.exports) module.exports = { Game, STEP, levels };
