'use strict';
// All dimensions are world units. Up in the renderer is the opposite of screen Y in game.js.
const T = THREE,
  SEA = 744,
  vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const palette = {
  rock: 0x324563,
  stone: 0x536581,
  grass: 0x37998b,
  edge: 0x68cab1,
  ink: 0x131734,
  brass: 0xd78a37,
  gold: 0xffda85,
  light: 0xfff3bd,
  teal: 0x63ffe0,
  crystal: 0x7ec6ff,
  tree: 0x493243,
};
const { sin, cos, PI } = Math;
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function geometryCache() {
  const shapes = new Map(),
    materials = new Map();
  return {
    shape(name, create) {
      if (!shapes.has(name)) shapes.set(name, create());
      return shapes.get(name);
    },
    material(hex, mode) {
      const id = hex + ':' + mode;
      if (!materials.has(id)) {
        const m =
          mode === 'glow'
            ? new T.MeshBasicMaterial({ color: hex })
            : mode === 'metal'
              ? new T.MeshPhongMaterial({ color: hex, specular: 0xffd599, shininess: 55 })
              : mode === 'silk'
                ? new T.MeshPhongMaterial({ color: hex, specular: 0x262743, shininess: 28 })
                : new T.MeshLambertMaterial({ color: hex });
        materials.set(id, m);
      }
      return materials.get(id);
    },
    release() {
      for (const v of [...shapes.values(), ...materials.values()]) v.dispose();
    },
  };
}
let cache = geometryCache();
function mesh(parent, geo, col, x = 0, y = 0, z = 0, mode = 'matte') {
  const m = new T.Mesh(geo, typeof col === 'object' ? col : cache.material(col, mode));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = mode !== 'glow';
  parent.add(m);
  return m;
}
function box(p, x, y, z, w, h, d, c, mode) {
  const m = mesh(
    p,
    cache.shape('box', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    mode
  );
  m.scale.set(w, h, d);
  return m;
}
function orb(p, x, y, z, w, h, d, c, mode = 'matte', detail = 1) {
  const m = mesh(
    p,
    cache.shape('orb' + detail, () =>
      detail < 3 ? new T.DodecahedronGeometry(1, detail) : new T.SphereGeometry(1, 26, 18)
    ),
    c,
    x,
    y,
    z,
    mode
  );
  m.scale.set(w, h, d);
  return m;
}
function cyl(p, x, y, z, r1, r2, h, c, n = 12, mode) {
  const geo = cache.shape(['c', r1, r2, n].join(), () => new T.CylinderGeometry(r1, r2, 1, n));
  const m = mesh(p, geo, c, x, y, z, mode);
  m.scale.y = h;
  return m;
}
function branch(p, a, b, r1, r2, c, n = 7, mode) {
  const A = vec(...a),
    B = vec(...b),
    d = B.clone().sub(A),
    mid = A.add(B).multiplyScalar(0.5);
  const m = cyl(p, ...mid.toArray(), r2, r1, d.length(), c, n, mode);
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), d.normalize());
  return m;
}
function hoop(p, x, y, z, r, thick, c, mode = 'metal', seg = 64) {
  return mesh(
    p,
    cache.shape(['ring', r, thick, seg].join(), () => new T.TorusGeometry(r, thick, 8, seg)),
    c,
    x,
    y,
    z,
    mode
  );
}
function crystal(p, x, y, z, r, h, c, mode = 'glow') {
  const m = mesh(
    p,
    cache.shape('jewel', () => new T.OctahedronGeometry(1)),
    c,
    x,
    y,
    z,
    mode
  );
  m.scale.set(r, h, r);
  return m;
}
// Bake scenery with vertex colors to reduce the number of draw calls.
function bake(root) {
  const batches = new Map();
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const key = m.type;
    if (!batches.has(key)) batches.set(key, { sample: m, pos: [], norm: [], col: [] });
    const s = batches.get(key),
      tr = inv.clone().multiply(o.matrixWorld);
    const nm = new T.Matrix3().getNormalMatrix(tr),
      g = o.geometry,
      v = vec();
    const pos = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < (g.index?.count || pos.count); i++) {
      const j = g.index ? g.index.getX(i) : i;
      v.fromBufferAttribute(pos, j).applyMatrix4(tr);
      s.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, j).applyNormalMatrix(nm);
      s.norm.push(v.x, v.y, v.z);
      s.col.push(m.color.r, m.color.g, m.color.b);
    }
  });
  root.clear();
  for (const b of batches.values()) {
    const g = new T.BufferGeometry();
    for (const [attr, data] of [
      ['position', b.pos],
      ['normal', b.norm],
      ['color', b.col],
    ])
      g.setAttribute(attr, new T.Float32BufferAttribute(data, 3));
    const mat = b.sample.clone();
    mat.color.set(0xffffff);
    mat.vertexColors = true;
    mesh(root, g, mat, 0, 0, 0, mat.isMeshBasicMaterial ? 'glow' : 'matte');
  }
}
function radialTexture(shadow) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d'),
    gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, a] of shadow
    ? [
        [0, 0.83],
        [0.35, 0.63],
        [0.75, 0.17],
        [1, 0],
      ]
    : [
        [0, 1],
        [0.11, 0.65],
        [0.31, 0.28],
        [0.58, 0.085],
        [1, 0],
      ])
    gradient.addColorStop(t, 'rgba(255,255,255,' + a + ')');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
const haloMap = radialTexture(false),
  contactMap = radialTexture(true);
function glow(p, x, y, z, r, c, alpha = 0.6) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: haloMap,
      color: c,
      transparent: true,
      opacity: alpha,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    })
  );
  s.position.set(x, y, z);
  s.scale.set(r, r, 1);
  p.add(s);
  return s;
}
function footShadow(p) {
  const m = mesh(
    p,
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0x0a0922,
      transparent: true,
      opacity: 0.68,
      map: contactMap,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    0,
    0,
    0,
    'glow'
  );
  m.rotation.x = -PI / 2;
  return m;
}
function star3D(p, x, y, z, r) {
  const g = group(p, x, y, z);
  const shape = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      k = i % 2 ? 0.295 : 1;
    shape[i ? 'lineTo' : 'moveTo'](r * 0.82 * k * cos(a), r * k * sin(a));
  }
  shape.closePath();
  const jewel = mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: r * 0.21,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: r * 0.09,
      bevelThickness: r * 0.13,
    }),
    0xffd051,
    0,
    0,
    -r * 0.1,
    'glow'
  );
  const face = mesh(g, jewel.geometry, 0xfff7cb, 0, 0, r * 0.19, 'glow');
  face.scale.set(0.61, 0.61, 0.61);
  glow(g, 0, 0, 0, r * 4.9, 0xffac26, 0.8);
  return g;
}
function lanternModel(scene) {
  const root = group(scene),
    cage = group(root),
    c = palette;
  for (const s of [-1, 1]) {
    cyl(cage, 0, 29 * s, 0, 28, 28, 5, c.ink, 8, 'metal');
    cyl(cage, 0, 26 * s, 0, 27, 27, 3, c.gold, 8, 'metal');
    cyl(cage, 0, 33 * s, 0, 21, 21, 4, c.brass, 8, 'metal');
  }
  cyl(cage, 0, 39, 0, 9, 31, 13, 0x74402c, 8, 'metal');
  cyl(cage, 0, 47, 0, 9, 10, 5, c.gold, 8, 'metal');
  cyl(cage, 0, -39, 0, 19, 6, 10, c.brass, 8, 'metal');
  hoop(cage, 0, 55, 0, 13, 2.7, 0xffb852, 'metal', 24);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    cyl(cage, 25 * cos(a), 0, 25 * sin(a), 2.2, 2, 50, c.brass, 6, 'metal');
  }
  crystal(cage, 0, -49, 0, 5, 9, c.gold);
  cage.traverse((m) => {
    m.castShadow = false;
  });
  const core = orb(root, 0, 0, 0, 15, 24, 15, 0xfff6ae, 'glow', 3);
  glow(root, 0, 0, 25, 124, 0xff9b2d, 0.91);
  glow(root, 0, 0, 6, 283, 0xff7715, 0.48);
  glow(root, 0, 0, 32, 60, 0xffde6e, 0.87);
  return { root, core };
}
// Jointed cat with layered ears, articulated tail, feet and a wind-driven scarf.
function catModel(p) {
  const root = group(p),
    body = group(root),
    head = group(body, 0, 64, 0);
  const ink = 0x101125,
    midnight = 0x1c1a32;
  orb(body, 0, 30, 0, 23, 25, 20, ink, 'silk', 3);
  const skull = orb(head, 0, 0, 0, 35.5, 28, 29, ink, 'silk', 3);
  const ears = [],
    eyes = [],
    hands = [],
    feet = [];
  for (const s of [-1, 1]) {
    const ear = group(head, 20 * s, 15, -2);
    const outer = cyl(ear, 0, 10, 0, 1.7, 16, 37, ink, 7, 'silk');
    outer.scale.z = 0.68;
    const inner = cyl(ear, 0, 11, 6.5, 0.25, 9.5, 22, 0x684469, 5);
    inner.scale.z = 0.34;
    inner.rotation.x = -0.19;
    ears.push(ear);
    const eye = group(head, s * 12, 1, 26.9);
    eye.rotation.y = s * 0.24;
    orb(eye, 0, 0, 0, 5.7, 9.5, 3.3, 0xfff3c7, 'glow', 3);
    orb(eye, -1, 2, 2.6, 3.5, 6, 1.5, 0xffffff, 'glow', 3);
    glow(eye, 0, 0, 3, 24, 0xffdf95, 0.22);
    eyes.push(eye);
    hands.push(orb(body, s * 21.5, 26, 3, 7, 13, 8, ink, 'silk', 3));
    feet.push(orb(body, s * 12, 8, 4, 10, 8.5, 13, ink, 'silk', 3));
  }
  const collar = hoop(body, 0, 40, 0, 21, 5.8, 0xf57617, 'matte', 32);
  collar.rotation.x = PI / 2;
  const piping = hoop(body, 0, 38, 0, 26.2, 1.15, 0xffcd53, 'glow', 32);
  piping.rotation.x = PI / 2;
  crystal(body, -5, 38, 26, 4.4, 6, 0xffe775);
  const tail = [],
    scarf = [];
  for (let i = 0; i < 10; i++) {
    tail.push(orb(body, 0, 0, 0, 4 + i * 0.29, 4 + i * 0.23, 5 + i * 0.27, midnight, 'silk', 1));
    scarf.push(box(body, 0, 0, 0, 9, 12 - i * 0.39, 3, i === 8 ? 0xffda72 : 0xff941b));
  }
  const crown = group(head, 0, 44, 0);
  for (let i = -1; i <= 1; i++) crystal(crown, i * 10, i === 0 ? 2 : 0, 4, 4, i === 0 ? 8 : 5, 0xffdb70);
  return { root, body, head, skull, ears, eyes, hands, feet, tail, scarf, crown };
}
function poseCat(a, p, t, dt, size, win, title) {
  const run = Math.min(1, Math.hypot(p.vx, p.vz) / 343),
    stride = sin(p.walk) * run;
  const float = p.floor ? Math.abs(stride) * 4 : 0;
  a.root.visible = !p.dying;
  a.root.scale.setScalar(size * (1 - win * 0.8));
  const angle = title ? -0.27 + sin(t * 0.6) * 0.09 : run > 0.1 ? Math.atan2(p.vx, p.vz) : p.face * 0.36;
  let d = angle - a.root.rotation.y;
  a.root.rotation.y += Math.atan2(sin(d), cos(d)) * (title ? 1 : 1 - Math.exp(-dt * 13));
  a.body.position.y = float + win * 78;
  a.body.scale.set(1 + p.squish * 0.6, 1 - p.squish + 0.014 * sin(3 * t), 1 + p.squish * 0.48);
  a.head.position.y = 64 + 1.5 * sin(t * 2.6);
  a.head.rotation.z = 0.035 * cos(1.8 * t) + 0.03 * stride;
  a.head.rotation.x = title ? -0.16 + 0.075 * cos(t) : -0.105 + p.vy * 0.00009;
  const blink = clamp(Math.abs(((t + 0.1) % 4.3) - 0.54) * 12, 0.04, 1);
  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1;
    a.ears[i].rotation.z = -s * (0.31 + 0.055 * sin(t * 2 + i) + 0.033 * Math.sin(t * 8.3 + i));
    a.eyes[i].scale.y = blink;
    a.feet[i].position.z = 6 + stride * s * 13;
    a.feet[i].position.y = 8 + Math.max(0, cos(p.walk) * run * s) * 9 + (p.floor ? 0 : 4 * s);
    a.hands[i].rotation.x = s * stride * 0.95;
    a.hands[i].rotation.z = s * (p.floor ? 0.17 + run * 0.12 : 0.95);
  }
  for (let i = 0; i < 10; i++) {
    const u = (i + 1) / 10;
    a.scarf[i].position.set(
      -17 - u * (43 - 15 * run),
      40 + sin(t * 4 - 5 * u) * 4 + u * 3,
      -9 - u * (29 + 37 * run)
    );
    a.scarf[i].rotation.y = -0.62 - run * 0.45;
    a.scarf[i].rotation.z = 0.41 * cos(t * 4 - 5 * u);
    a.tail[i].position.set(
      -8 - 30 * sin(1.6 * u) + sin(t * 2.3 + u) * 5 * u,
      18 + u * 18 - 13 * sin(PI * u) + cos(t * 2 + u) * 6 * u,
      -14 - u * 37
    );
  }
  a.crown.visible = crowned();
  a.crown.position.y = 43 + 3 * sin(t * 3);
}
function makePortal(p, x, y, z) {
  const g = group(p, x, y + 89, z);
  const rim = hoop(g, 0, 0, 0, 69, 7, 0x9d642b);
  const core = hoop(g, 0, 0, 4, 68, 4, 0xffeea2, 'glow');
  const outside = hoop(g, 0, 0, 0, 81, 1.6, 0xffc572, 'glow');
  const inner = hoop(g, 0, 0, 1, 57, 0.98, 0xfff1ac, 'glow');
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4;
    const gem = crystal(
      g,
      cos(a) * 81,
      sin(a) * 81,
      0,
      j % 2 === 0 ? 6 : 3,
      j % 2 === 0 ? 10 : 5,
      0xffe399
    );
    gem.rotation.z = a - PI / 2;
    glow(g, cos(a) * 68, sin(a) * 68, 3, 71, 0xffbb34, 0.47);
  }
  const aura = glow(g, 0, 0, 5, 244, 0xffbb27, 0.49);
  const base = cyl(g, 0, -86, 0, 81, 84, 7, 0x5e5362, 24);
  hoop(g, 0, -82, 0, 69, 2, 0xfed082, 'glow').rotation.x = PI / 2;
  const lock = group(g);
  for (let i = -1; i <= 1; i++) crystal(lock, 25 * i, 0, 0, 6, 12, 0xabb9d5);
  return { g, rim, core, outside, inner, lock, aura };
}
