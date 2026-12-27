'use strict';
// Clipped corners, faceted stone, thin bronze inlays, wild grass and cloud-shaped treetops.
function slabGeometry(w, h, d, cut, bevel) {
  const ring = (inset, y) => {
    const x = w / 2 - inset,
      z = d / 2 - inset,
      c = Math.min(cut, x * 0.75, z * 0.75);
    return [
      [-x + c, y, z],
      [x - c, y, z],
      [x, y, z - c],
      [x, y, -z + c],
      [x - c, y, -z],
      [-x + c, y, -z],
      [-x, y, -z + c],
      [-x, y, z - c],
    ];
  };
  const pos = [],
    A = ring(bevel, 0),
    B = ring(0, -bevel),
    C = ring(0, -h);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    pos.push(0, 0, 0, ...A[i], ...A[j], 0, -h, 0, ...C[j], ...C[i]);
    for (const [u, v] of [
      [A, B],
      [B, C],
    ])
      pos.push(...u[i], ...v[i], ...v[j], ...u[i], ...v[j], ...u[j]);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}
function block(p, x, y, z, w, h, d, cut, bevel, col, mode) {
  return mesh(
    p,
    cache.shape(['slab', w, h, d, cut, bevel].join(), () => slabGeometry(w, h, d, cut, bevel)),
    col,
    x,
    y,
    z,
    mode
  );
}
function maple(g, x, y, z, size, seed, pink = true) {
  const p = group(g, x, y, z);
  p.scale.setScalar(size);
  const rng = randomStream(seed),
    bark = 0x3f3550;
  const shades = pink
    ? [0xfb7069, 0xffad6f, 0xc44952, 0xf38569, 0xff976e]
    : [0x276978, 0x4ba6a3, 0x2b7477, 0x62c1a0, 0x91cf97];
  const fork = (a, b, r, s) => branch(p, a, b, r, s, bark, 7);
  fork([0, -13, 0], [17, 67, 2], 19, 12);
  fork([17, 65, 2], [-7, 119, -3], 12, 9);
  fork([-7, 118, -3], [9, 166, -11], 9, 5);
  for (let i = 0; i < 5; i++) fork([3, 18, 0], [cos(i * 1.26) * 45, 0, sin(i * 1.26) * 41], 10, 2);
  const clusters = [
    [84, 117, 18, 52],
    [-68, 133, -3, 59],
    [-25, 169, 46, 48],
    [69, 176, -32, 57],
    [2, 216, -7, 70],
    [-57, 204, -36, 39],
  ];
  for (let i = 0; i < clusters.length; i++) {
    const [cx, cy, cz, r] = clusters[i],
      elbow = [cx * 0.7, cy - 36, cz * 0.7];
    fork(i < 2 ? [17, 68, 2] : i < 4 ? [-7, 110, -3] : [9, 158, -11], elbow, 7, 4.6);
    fork(elbow, [cx, cy, cz], 5, 2);
    orb(p, cx, cy - 4, cz, r, r * 0.46, r * 0.72, shades[2], undefined, 0);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        d = r * rng() * 0.79,
        k = r * (0.39 + rng() * 0.38);
      const leaf = orb(
        p,
        cx + d * cos(a),
        cy + (0.17 + rng() * 0.28) * r - d * 0.2,
        cz + d * sin(a),
        k,
        k * (0.47 + rng() * 0.21),
        0.83 * k,
        shades[[0, 0, 3, 1, 4][Math.floor(rng() * 5)]],
        undefined,
        0
      );
      leaf.rotation.z = (rng() - 0.5) * 0.5;
      leaf.rotation.y = a;
    }
  }
}
function grass(root, x, y, z, size, rng) {
  for (let i = 0; i < 4; i++) {
    const leaf = cyl(
      root,
      x + (rng() - 0.5) * size,
      y + 0.3 * size,
      z + (rng() - 0.5) * size,
      0.22,
      2 + size * 0.08,
      size * (0.49 + rng() * 0.63),
      [0x349e86, 0x77cf90, 0x9ad593, 0x3bb0a8][i],
      4
    );
    leaf.rotation.z = (rng() - 0.5) * 1.6;
    leaf.rotation.x = (rng() - 0.5) * 1.3;
  }
}
function gems(p, x, y, z, s) {
  for (const [a, h, r] of [
    [-12, 32, 0.43],
    [0, 55, 0.12],
    [13, 27, -0.3],
  ]) {
    const m = crystal(p, x + a * s, y + h * 0.34 * s, z, 10 * s, h * 0.68 * s, 0x64e9d8, 'silk');
    m.rotation.z = r;
    crystal(
      p,
      x + (a - 3) * s,
      y + h * 0.67 * s,
      z + 6 * s,
      2.7 * s,
      h * 0.25 * s,
      0xb0ffde
    ).rotation.z = r;
  }
}
function island(root, s, rng, title = false) {
  const a = Math.max(title ? -1500 : -164, s.a),
    b = Math.min(title ? 1600 : 1764, s.b),
    w = b - a,
    x = (a + b) / 2;
  const y = SEA - s.y,
    d = s.half * 2,
    small = w < 270,
    shade = small ? 0x546177 : 0x53657a;
  const cut = small ? 25 : 48;
  block(root, x, y - 23, 0, w - 9, Math.max(y + 8, 50), d - 12, cut, 8, 0x2a3752);
  const n = Math.ceil(w / 60);
  for (let i = 0; i < n; i++) {
    const px = a + (w * (i + 0.5)) / n,
      h = (y + 35) * (0.79 + 0.29 * rng());
    const col = [0x495573, 0x384868, 0x3f5b70, 0x576078][Math.floor(rng() * 4)];
    const rock = cyl(root, px, y - 36 - h * 0.5, d * 0.39, 34, 42, h, col, 6);
    rock.rotation.y = rng();
    rock.rotation.x = rng() * 0.12;
    if (!small || i % 2 === 0)
      orb(
        root,
        px,
        3,
        d * 0.48,
        22 + rng() * 27,
        13 + rng() * 14,
        20 + rng() * 23,
        0x405673,
        undefined,
        0
      );
  }
  block(root, x, y - 15, 0, w + 2, 28, d + 2, cut, 5, shade);
  block(root, x, y - 21, 0, w + 3, 4, d + 3, cut, 1, 0xae7853, 'metal');
  block(root, x, y - 6, 0, w - 1, 13, d, cut, 5, small ? 0x9990ad : 0x36877e);
  block(root, x, y, 0, w, 11, d, cut, 4, small ? 0x74718d : 0x60b595);
  // The unbroken central stone lane aligns with the landing zone of each bridge.
  const count = Math.max(1, Math.floor(w / 95)),
    span = (w - 9) / count;
  for (let i = 0; i < count; i++) {
    const px = a + 4.5 + (i + 0.5) * span;
    for (let j = 0; j < 2; j++)
      block(
        root,
        px,
        y + 1,
        (-0.5 + j) * 78,
        span - 1,
        5,
        76,
        8,
        1.4,
        small ? 0x777493 : [0x829498, 0x90a0a0, 0x83969f][(i + j) % 3]
      );
  }
  if (s.kind === 'cast') {
    for (const side of [-1, 1]) box(root, x, y + 1.7, side * 73, w - 17, 1.8, 2.7, 0xebae6f, 'metal');
    const badge = box(root, x, y - 44, d / 2 + 3, 36, 36, 8, 0x343357);
    badge.rotation.z = 0.785;
    box(root, x, y - 44, d / 2 + 8, 27, 27, 1.5, 0xa397ff, 'glow').rotation.z = 0.785;
    box(root, x, y - 44, d / 2 + 10, 21, 21, 2, 0x575082).rotation.z = 0.785;
    crystal(root, x, y - 44, d / 2 + 12, 6, 11, 0xeadcff);
  }
  for (let i = 0; i < w / 8; i++) {
    const px = a + cut + rng() * (w - 2 * cut),
      pz = (i % 2 ? -1 : 1) * (d / 2 - 7 - rng() * (small ? 16 : 64));
    const k = small ? 7 : 12;
    if (small && i % 3) continue;
    grass(root, px, y, pz, k * (0.63 + 1.22 * rng()), rng);
    if (!small && i % 4 === 0) {
      const height = 10 + rng() * 16;
      cyl(root, px, y + height / 2, pz, 0.6, 1, height, 0x285851, 4);
      orb(root, px, y + height, pz, 3.1, 3.8, 3.1, i % 8 ? 0xffc777 : 0xffafa7, 'glow', 0);
    }
  }
  if (!small) {
    for (let i = 0; i < w / 67; i++) {
      const px = a + 45 + rng() * (w - 90),
        steps = 3 + Math.floor(rng() * Math.min(10, y / 14));
      for (let j = 0; j < steps; j++) {
        const m = orb(
          root,
          px + sin(j * 1.2) * 6,
          y - j * 10,
          d / 2 + 5,
          7 - j * 0.25,
          10 - j * 0.25,
          5,
          j % 2 ? 0x2f8b79 : 0x479d88,
          undefined,
          0
        );
        m.rotation.z = j % 2 ? 0.55 : -0.52;
      }
    }
    for (const q of [-1, 1]) {
      const X = q < 0 ? a + 56 : b - 56;
      gems(root, X, y, -d * 0.34, 0.68);
      grass(root, X, y, -d * 0.34, 24, rng);
    }
  }
}
function orrery(scene, x, y, z, r) {
  const g = group(scene, x, y, z);
  const r1 = hoop(g, 0, 0, 0, r, r * 0.048, 0x8a583c, 'metal', 80);
  hoop(g, 0, 0, 1, r * 0.97, r * 0.008, 0xffbf63, 'glow', 80);
  const orbit = group(g);
  const ecliptic = hoop(orbit, 0, 0, 0, r * 1.1, r * 0.014, 0xe6a450, 'metal', 80);
  ecliptic.rotation.x = 1.24;
  ecliptic.rotation.y = 0.2;
  const meridian = hoop(g, 0, 0, 0, r * 0.82, r * 0.019, 0xd98b42, 'metal', 72);
  meridian.rotation.y = 0.9;
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12,
      b = crystal(
        g,
        (r + 1) * cos(a),
        (r + 1) * sin(a),
        6,
        r * 0.035,
        r * (j % 3 ? 0.063 : 0.128),
        0xffd278,
        'glow'
      );
    b.rotation.z = a - PI / 2;
  }
  for (let j = 0; j < 3; j++) {
    const a = j * 2.1;
    orb(
      orbit,
      cos(a) * r * 1.1,
      sin(a) * r * 0.32,
      sin(a) * r,
      r * 0.052,
      r * 0.052,
      r * 0.052,
      0xffdc8f,
      'glow',
      1
    );
  }
  return { g, orbit, meridian, r1 };
}
function ancientPillar(p, x, y, z, r, h) {
  cyl(p, x, y + h / 2, z, r * 0.83, r, h, 0x546078, 8);
  for (let j of [-1, 1])
    cyl(p, x, y + h / 2 + j * (h * 0.5 - 11), z, r * 1.16, r * 1.16, 16, 0x657383, 8);
  cyl(p, x, y + h - 24, z, r, r, 4, 0xffbf6a, 8, 'metal');
  crystal(p, x, y + h + 14, z, r * 0.35, 22, 0x9ef7d9);
}
function buildLand(scene, g, title) {
  const rng = randomStream(781 + g.index),
    land = group(scene);
  let rings = [];
  if (title) {
    island(land, { a: -144, b: 244, y: 603, half: 186 }, rng, true);
    island(land, { a: 300, b: 539, y: 510, half: 130 }, rng, true);
    maple(land, 153, 141, -89, 1.19, 116, true);
    gems(land, 130, 142, 92, 1.19);
    gems(land, -108, 142, -55, 1.15);
    ancientPillar(land, 343, 234, -15, 31, 156);
    ancientPillar(land, 465, 234, 49, 23, 99);
    rings.push(orrery(scene, 0, 332, -135, 198));
  } else {
    for (const [i, s] of g.platforms.entries()) {
      if (!['cast', 'island'].includes(s.kind)) continue;
      island(land, s, rng);
      if (s.b - s.a > 270) {
        const left = s.a < 0,
          dir = left ? -1 : 1,
          edge = left ? s.b : s.a;
        const X = left ? Math.min(99, edge - 199) : Math.max(1520, edge + 240),
          Y = SEA - s.y;
        maple(land, X, Y, -158, i === 0 ? 1.18 : 0.92, g.index * 9 + i + 4, (g.index + i) % 3 !== 1);
        maple(land, X + 149 * dir, Y, -155, 0.69, 998, false);
        if (!i || g.level.exitZ >= 0) ancientPillar(land, edge + dir * 66, Y, -152, 22, 93);
        if (!i) ancientPillar(land, edge + dir * 129, Y, -169, 18, 54);
      }
    }
  }
  bake(land);
  return rings;
}
// Layered ridges and small tree-covered outcrops break up the far shore.
function backlands(scene, home, index) {
  const root = group(scene),
    rng = randomStream(374 + (home ? 0 : index)),
    ox = home ? 0 : 800;
  for (let row = 0; row < 3; row++) {
    const peaks = [],
      color = [0x234656, 0x41577d, 0x4d628e][row];
    for (let j = -67; j <= 67; j++) {
      const x = ox + j * 122,
        z = -2170 - row * 945 + 230 * sin(j * 0.3 + row * 4);
      const h =
        (home ? 0.77 : 1) *
        (80 +
          row * 57 +
          (85 + row * 47) *
            (0.65 + 0.51 * cos(j * 0.49 + row) + 0.48 * cos(j * 0.27 + row * 4) + 0.58 * rng()));
      peaks.push([
        [x, -20, z + 514 + rng() * 251],
        [x + 54 * rng(), h * 0.55, z + 294 + rng() * 124],
        [x + rng() * 61, h, z],
        [x, 40, z - 490],
      ]);
    }
    const tris = [];
    for (let j = 1; j < peaks.length; j++) {
      for (let k = 0; k < 3; k++) {
        const a = peaks[j - 1],
          b = peaks[j];
        tris.push(...a[k], ...b[k], ...a[k + 1], ...b[k], ...b[k + 1], ...a[k + 1]);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(tris, 3));
    g.computeVertexNormals();
    mesh(root, g, color);
  }
  for (let j = -7; j <= 7; j++) {
    const x = ox + j * 681 + 220 * rng(),
      z = -980 - rng() * 486,
      r = 85 + rng() * 190;
    const h = 27 + rng() * 54;
    for (let k = 0; k < 5; k++) {
      const u = k / 4;
      orb(
        root,
        x + r * (u * 1.8 - 0.9),
        -2,
        z + 34 * sin(k),
        r * (0.35 + 0.23 * rng()),
        h * (0.43 + 0.7 * sin(u * PI)),
        r * (0.34 + 0.2 * rng()),
        0x233f59,
        undefined,
        0
      );
    }
    for (let k = 0; k < 15; k++) {
      const u = rng() - 0.5,
        height = (1 - Math.abs(u) * 1.25) * (46 + rng() * 135),
        y = h * 0.38;
      const px = x + u * r * 1.87,
        pz = z + r * (rng() - 0.5) * 0.45;
      const col = 0x13384a;
      cyl(root, px, y + height * 0.38, pz, 1, height * 0.21, height * 0.73, col, 7);
      cyl(root, px, y + height * 0.68, pz, 0, height * 0.155, height * 0.64, col, 7);
    }
  }
  bake(root);
  root.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
  });
}
