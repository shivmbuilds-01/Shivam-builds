/*
  One landmark per project, one idea per landmark. Built only from tones, ink and cream.
  Each builder returns { group, tick(t, dt, honk) }; honk is seconds since the last horn.
*/
import { T, INK, CREAM, RED, css, rng, toon, flat, mesh, box, cyl, cone, ball, ring, slab, board, rod, beads, group, moving, bake, paint, word } from './kit.js';

const { sin, cos, PI, max, min, abs, floor } = Math;
const near = (now, goal, k, dt) => now + (goal - now) * (1 - Math.exp(-k * dt));

/* the big plain circle that says "look here" */
function disc(r, x, y, camX = -6.3) {
  // sized as if it stood at z -34, then pushed back so it sets on the horizon
  const k = 123 / 77;
  const o = mesh(new T.CircleGeometry(r * k, 72), flat('disc'), camX + (x - camX) * k, 5.6 + (y - 5.6) * k, -80);
  o.castShadow = o.receiveShadow = false;
  return o;
}

const SKIN = 0x8a5733;

function person({ top = CREAM, legs = INK, vest, hat = INK, gloves, s = 1 } = {}) {
  const g = moving(0, 0, 0);
  const b = group();
  b.add(cyl(0.13, 0.12, 0.7, legs, 0, 0.35, 0.2, 8), cyl(0.13, 0.12, 0.7, legs, 0, 0.35, -0.2, 8));
  b.add(cyl(0.33, 0.5, 1.25, top, 0, 1.2, 0), ball(0.37, SKIN, 0, 2.2, 0));
  if (vest) b.add(cyl(0.37, 0.46, 0.85, vest, 0, 1.45, 0));
  b.add(hat === 'topi' ? slab([[-0.4, 2.42], [0.42, 2.42], [0.3, 2.76], [-0.3, 2.72]], 0.56, CREAM, 0.05) : ball(0.39, hat, -0.05, 2.33, 0, 1, 0.85, 1.04));
  g.add(bake(b));
  const arm = (z) => {
    const a = moving(0, 1.72, z, cyl(0.12, 0.1, 0.8, top, 0, -0.4, 0, 8), ball(gloves ? 0.32 : 0.13, gloves || SKIN, 0, -0.88, 0));
    g.add(a);
    return a;
  };
  g.userData.L = arm(0.46);
  g.userData.R = arm(-0.46);
  g.scale.setScalar(s);
  return g;
}

/* ── junction: nothing but the split ────────────────── */
function home() {
  return { group: group(0, 0, 0, disc(7.8, 0, 3.2, 0)), centred: true, tick() {} };
}

/* ── ₹1,999 Splitter: one pile of money, split into QRs ─ */
const QR = '8tq1kv 4il5c1 6gvxwd 6h5g7x 6harml 4j4z0h 8tz2pr r4lc 6ltldo 8r86sx 7amr9c 5pzl6 6nbdos 702fo1 1n5ji4 6alqa 7bugwc 5qk7at 67m3f8 4r4c2a 5ofmk7 129en 8tj68s 4jds7m 6h7sol 6hgpik 6hgrjy 4igke2 8udwcc'
  .split(' ')
  .map((r) => parseInt(r, 36).toString(2).padStart(29, '0'));

function upi() {
  const g = group();
  const s = group();
  s.add(disc(10.5, 0.5, 8));
  // a real code: it opens the app
  const qr = paint(33 * 20, 33 * 20, CREAM, (c) => {
    c.fillStyle = css(INK);
    QR.forEach((row, y) => [...row].forEach((b, x) => b === '1' && c.fillRect((x + 2) * 20, (y + 2) * 20, 20.5, 20.5)));
  });
  s.add(box(8.6, 8.6, 0.5, CREAM, 0.6, 6, -6.4), board(7.9, 7.9, qr, 0.6, 6, -6.12));
  [-2, 3.2].forEach((x) => s.add(cyl(0.24, 0.24, 2, INK, x, 1, -6.4)));
  g.add(bake(s));
  const face = paint(256, 256, CREAM, (c, w) => word(c, '₹', w / 2, w / 2, 190, INK, 999, true));
  const coin = moving(8.2, 6.6, -5.6);
  const rim = cyl(1.7, 1.7, 0.36, CREAM, 0, 0, 0, 40);
  rim.rotation.x = PI / 2;
  const heads = mesh(new T.CircleGeometry(1.45, 40), new T.MeshBasicMaterial({ map: face }), 0, 0, 0.19);
  const tails = heads.clone();
  tails.position.z = -0.19;
  tails.rotation.y = PI;
  coin.add(rim, heads, tails);
  g.add(coin);
  const pile = [];
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 5; i++) {
      const c = cyl(0.72, 0.72, 0.24, i % 2 ? 'hi' : CREAM, 0, 0, -5, 26);
      c.userData = { k, i };
      g.add(c);
      pile.push(c);
    }
  return {
    group: g,
    tick(t) {
      coin.rotation.y = t * 1.5;
      coin.position.y = 6.8 + sin(t * 2) * 0.2;
      const split = T.MathUtils.smoothstep((sin(t * 0.9) + 1) / 2, 0.3, 0.7);
      pile.forEach((c) => {
        const { k, i } = c.userData;
        c.position.set(8.2 + (k - 1) * 1.7 * split, 0.13 + (i + (1 - split) * k * 5) * 0.25, -5);
      });
    },
  };
}

/* ── Himalayan Hazard Watch: a mountain letting go ──── */
function peak(r, h, seed, snow = 0.5) {
  const rnd = rng(seed);
  const geo = new T.ConeGeometry(r, h, 11, 7);
  const p = geo.attributes.position;
  const jit = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(2)).join();
    if (!jit.has(key)) jit.set(key, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
    const j = jit.get(key);
    const low = 1 - (p.getY(i) / h + 0.5);
    p.setXYZ(i, p.getX(i) + j[0] * r * 0.3 * low, p.getY(i) + j[1] * h * 0.06, p.getZ(i) + j[2] * r * 0.3 * low);
  }
  const all = geo.toNonIndexed().attributes.position;
  const faces = { snow: [], rock: [] };
  for (let i = 0; i < all.count; i += 3) {
    const y = (all.getY(i) + all.getY(i + 1) + all.getY(i + 2)) / 3 / h + 0.5 + (rnd() - 0.5) * 0.1;
    faces[y > snow ? 'snow' : 'rock'].push(...all.array.slice(i * 3, i * 3 + 9));
  }
  return group(0, h / 2 - 0.4, 0, ...Object.entries(faces).map(([k, arr]) => {
    const f = new T.BufferGeometry();
    f.setAttribute('position', new T.BufferAttribute(new Float32Array(arr), 3));
    f.computeVertexNormals();
    return mesh(f, k === 'snow' ? CREAM : 'mid');
  }));
}

function hazard() {
  const g = group();
  const s = group();
  s.add(disc(9.5, 5, 9.5));
  [[1.5, -25, 12, 19, 3], [-12, -36, 12, 14, 5], [15, -33, 11, 15, 8]].forEach(([x, z, r, h, seed]) => {
    const m = peak(r, h, seed);
    m.position.x = x;
    m.position.z = z;
    s.add(m);
  });
  const sign = paint(512, 460, null, (c, w, h) => {
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(w / 2, 40);
    c.lineTo(w - 36, h - 40);
    c.lineTo(36, h - 40);
    c.closePath();
    c.fillStyle = css(CREAM);
    c.fill();
    c.lineWidth = 40;
    c.strokeStyle = css(INK);
    c.stroke();
    word(c, '!', w / 2, 272, 290, INK, 999, true);
  });
  s.add(cyl(0.16, 0.16, 4, INK, 8.4, 2, -5.2), board(4.4, 3.95, sign, 8.4, 5, -5));
  g.add(bake(s));
  const rnd = rng(77);
  const rocks = Array.from({ length: 8 }, (_, i) => {
    const r = moving(0, 0, 0, mesh(new T.DodecahedronGeometry(0.6 + rnd() * 0.7), INK));
    Object.assign(r.userData, { k: i / 8, x: -1 + rnd() * 5, spin: 3 + rnd() * 4 });
    g.add(r);
    return r;
  });
  return {
    group: g,
    tick(t, dt, honk) {
      rocks.forEach((r) => {
        const u = r.userData;
        u.k = (u.k + dt * 0.22 * (honk < 3 ? 2 : 1)) % 1; // never honk in an avalanche zone
        const k = u.k;
        r.position.set(u.x + k * 2, 12.5 * (1 - k) ** 1.25 + abs(sin(k * 17)) * (1 - k) * 1.5 + 0.5, -19 + k * 13);
        r.rotation.set(t * u.spin, 0, t * u.spin * 0.6);
        r.scale.setScalar(min(1, k * 8, (1 - k) * 8));
      });
    },
  };
}

/* ── Sansad Showdown: two netas, one ring ───────────── */
function showdown() {
  const g = group(0, 0, -10);
  const s = group();
  const skirt = paint(1280, 190, INK, (c, w, h) => word(c, 'FIGHT KARO', w * 0.6, h / 2, 170, CREAM, w * 0.74));
  const back = disc(10.5, 0.5, 9);
  back.position.z += 10;
  s.add(back);
  s.add(box(13, 1.9, 9.6, INK, 0, 0.95, 0), box(13.3, 0.24, 9.9, CREAM, 0, 1.95, 0), board(12.8, 1.8, skirt, 0, 0.93, 4.82));
  const posts = [[-6, 4.3], [6, 4.3], [6, -4.3], [-6, -4.3]];
  posts.forEach(([x, z], i) => {
    s.add(cyl(0.22, 0.22, 4, INK, x, 3.9, z), ball(0.34, CREAM, x, 6, z));
    const [nx, nz] = posts[(i + 1) % 4];
    [3.5, 4.8].forEach((y) => s.add(rod([x, y, z], [nx, y, nz], 0.08, CREAM)));
  });
  g.add(bake(s));
  const a = person({ top: CREAM, vest: INK, hat: 'topi', gloves: INK, s: 2.1 });
  const b = person({ top: INK, vest: CREAM, legs: CREAM, gloves: CREAM, s: 2.1 });
  b.rotation.y = PI;
  g.add(a, b);
  const burst = paint(512, 400, null, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.beginPath();
    for (let i = 0; i < 28; i++) {
      const q = (i / 28) * PI * 2;
      const r = i % 2 ? 0.7 : 1;
      c.lineTo(cos(q) * 250 * r, sin(q) * 194 * r);
    }
    c.closePath();
    c.fillStyle = css(CREAM);
    c.fill();
    c.rotate(-0.1);
    word(c, 'DHISHOOM!', 0, 0, 130, INK, 350);
  });
  const pow = new T.Sprite(new T.SpriteMaterial({ map: burst, depthTest: false }));
  pow.userData.moving = true;
  g.add(pow);
  return {
    group: g,
    tick(t, dt, honk) {
      const beat = t * (honk < 2.5 ? 2 : 0.95);
      const n = floor(beat);
      const k = beat % 1;
      const hit = max(0, sin(min(1, k * 2.2) * PI)) ** 2;
      const [p, q] = n % 2 ? [a, b] : [b, a];
      const d = p === a ? 1 : -1;
      const sway = abs(sin(t * 7)) * 0.1;
      p.position.set(-d * (2.2 - hit * 0.7), 2.05 + sway, 0);
      q.position.set(d * (2.2 + hit * 0.8), 2.05 + sway + hit * 0.25, 0);
      p.rotation.z = -hit * 0.18;
      q.rotation.z = hit * 0.4;
      p.userData.L.rotation.z = 1.25 + hit * 0.45;
      p.userData.R.rotation.z = 1.9;
      q.userData.L.rotation.z = q.userData.R.rotation.z = 1.7 - hit * 1.4;
      pow.visible = k > 0.18 && k < 0.66;
      const z = 1 + sin((k - 0.18) * 20) * 0.06;
      pow.scale.set(8 * z, 6.2 * z, 1);
      pow.position.set(d * 1.2, 10, 2);
    },
  };
}

/* ── Mann Ki Raat: Sansad Bhawan, after dark ────────── */
function ghost() {
  const g = group();
  const geo = new T.LatheGeometry([[0.001, 2.3], [0.34, 2.22], [0.58, 1.95], [0.66, 1.55], [0.74, 1], [0.9, 0.4], [1.06, 0]].map(([x, y]) => new T.Vector2(x, y)), 40);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) < 0.6) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + sin(a * 6) * 0.14 * (0.6 - p.getY(i));
      p.setXYZ(i, p.getX(i) * k, p.getY(i) + sin(a * 6) * 0.13, p.getZ(i) * k);
    }
  geo.computeVertexNormals();
  const sheet = mesh(geo, toon(CREAM, { side: T.DoubleSide }));
  sheet.receiveShadow = false;
  g.add(sheet);
  [-1, 1].forEach((d) => g.add(ball(0.13, flat(RED), d * 0.23, 1.72, 0.55, 1, 1.35, 0.6)));
  g.add(ball(0.15, INK, 0, 1.28, 0.63, 1, 1.6, 0.5));
  return g;
}

function mankiraat() {
  const g = group();
  const s = group();
  const cz = -21;
  s.add(disc(4.6, 5.4, 15.8));
  s.add(cyl(13, 13.4, 1, 'mid', 0, 0.5, cz, 56), cyl(9.6, 9.6, 6.4, 'lo', 0, 4, cz, 48));
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * PI * 2;
    if (sin(a) > -0.3) s.add(cyl(0.42, 0.48, 5.8, 'hi', cos(a) * 11.8, 3.8, cz + sin(a) * 11.8, 12));
  }
  s.add(cyl(12.8, 12.6, 1.3, 'hi', 0, 7.2, cz, 56), cyl(8.4, 8.6, 2, 'mid', 0, 8.8, cz, 48), cyl(8.8, 8.8, 0.4, 'hi', 0, 9.9, cz, 48));
  s.add(ball(5.4, 'mid', 0, 9.9, cz, 1, 0.62, 1), cyl(0.09, 0.09, 4, 'hi', 0, 14.8, cz, 6));
  g.add(bake(s));
  const windows = Array.from({ length: 7 }, (_, i) => {
    const a = PI * 0.18 + (i / 6) * PI * 0.64;
    const m = mesh(new T.PlaneGeometry(1.3, 3), new T.MeshBasicMaterial({ color: CREAM }), cos(a) * 9.8, 4, cz + sin(a) * 9.8);
    m.rotation.y = PI / 2 - a;
    m.castShadow = false;
    g.add(m);
    return m;
  });
  const boo = moving(0, 0, 0, ghost());
  g.add(boo);
  let scare = 0;
  return {
    group: g,
    tick(t, dt, honk) {
      scare = near(scare, honk < 1.6 ? 1 : 0, honk < 1.6 ? 9 : 2.5, dt);
      windows.forEach((m, i) => (m.visible = sin(t * 13 + i * 5) * sin(t * 3.1 + i * 2) < 0.7));
      boo.position.set(5.2 + sin(t * 0.6) * 1.8 - scare * 3, 2.2 + sin(t * 1.7) * 0.5, -7 + scare * 7);
      boo.rotation.set(scare * 0.25, sin(t * 0.6) * -0.35, sin(t * 1.3) * 0.08);
      boo.scale.setScalar(2.5 + scare * 1.2);
    },
  };
}

/* ── Halla Bol!: Jantar Mantar on a busy day ────────── */
function hallabol() {
  const g = group();
  const s = group();
  s.add(disc(10.5, 1.5, 9));
  const wall = (z) => {
    const r = slab([[-8, 0], [6.6, 0], [6.6, 11.5], [4.8, 11.5]], 0.7, 'mid', 0.05);
    r.position.set(1, 0, z);
    return r;
  };
  s.add(wall(-15), wall(-17.4));
  for (let i = 0; i < 24; i++) s.add(box(0.62, 0.3, 1.8, 'hi', -6.4 + i * 0.535, 0.3 + i * 0.48, -16.2));
  s.add(box(2.6, 0.4, 3.4, 'hi', 6.7, 11.8, -16.2), cyl(1.1, 1.1, 1.5, 'mid', 6.7, 12.7, -16.2), ball(1.15, 'hi', 6.7, 13.5, -16.2, 1, 0.75, 1));
  const plate = paint(512, 230, CREAM, (c, w, h) => word(c, 'STOP', w / 2, h / 2, 210, INK));
  for (let i = 0; i < 4; i++) {
    const b = group(-3.4 + i * 3.9, 0, -5);
    b.add(box(3.4, 1.6, 0.14, CREAM, 0, 1.6, 0), board(3.3, 1.48, plate, 0, 1.6, 0.09));
    [-1.5, 1.5].forEach((k) => b.add(cyl(0.1, 0.1, 2.7, INK, k, 1.35, 0, 8), rod([k, 0, 0.7], [k, 1.2, 0], 0.08, INK)));
    s.add(b);
  }
  g.add(bake(s));
  const cards = [['हल्ला', 'बोल!'], ['HALLA', 'BOL!']].map(([a, b]) =>
    paint(320, 260, INK, (c, w) => {
      word(c, a, w / 2, 82, 118, CREAM, 270);
      word(c, b, w / 2, 184, 118, CREAM, 270);
    })
  );
  const rnd = rng(19);
  const mob = Array.from({ length: 6 }, (_, i) => {
    const p = person({ top: i % 2 ? CREAM : 'hi', legs: INK, s: 1.5 });
    p.position.set(-4 + i * 2.5, 0, -7.6 - (i % 2) * 1.2);
    p.rotation.y = -PI / 2 + (rnd() - 0.5) * 0.4;
    p.userData.o = rnd() * 6;
    if (i % 2) {
      const card = moving(0.1, 2.3, -0.46);
      card.add(cyl(0.05, 0.05, 1.9, INK, 0, 0.95, 0, 6), board(2.3, 1.87, cards[floor(i / 2) % 2], 0, 2.5, 0.06), box(2.3, 1.87, 0.05, INK, 0, 2.5, 0));
      card.rotation.y = PI / 2;
      p.add(card);
      p.userData.card = card;
    }
    g.add(p);
    return p;
  });
  return {
    group: g,
    tick(t, dt, honk) {
      const wild = honk < 2.5 ? 1.8 : 1;
      mob.forEach((p, i) => {
        const j = abs(sin(t * 3.8 * wild + p.userData.o));
        p.position.y = j * 0.55 * wild;
        p.userData.R.rotation.z = p.userData.card ? PI - 0.1 : 2.4 + j * 0.7;
        p.userData.L.rotation.z = i % 3 ? 0.3 : 2.4 + j * 0.7;
        if (p.userData.card) p.userData.card.rotation.z = sin(t * 4 + p.userData.o) * 0.12;
      });
    },
  };
}

/* ── Ganesh Visarjan ────────────────────────────────── */
function ganesha() {
  const g = group();
  const clay = 'hi';
  const G = 'mid';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    const p = ball(0.42, CREAM, cos(a) * 1.75, 0.22, sin(a) * 1.2, 0.8, 1.1, 0.55);
    p.rotation.y = -a + PI / 2;
    g.add(p);
  }
  g.add(cyl(1.75, 1.6, 0.4, G, 0, 0.3, 0, 28));
  [-1, 1].forEach((d) => {
    g.add(ball(0.72, CREAM, d * 0.95, 0.8, 0.4, 1.35, 0.62, 0.95), ball(0.26, clay, d * 0.37, 0.67, 1.08, 1.5, 0.7, 0.9));
    g.add(beads([[d * 0.75, 2.85, -0.1], [d * 1.5, 2.75, -0.05], [d * 1.85, 3.5, 0.05]], 0.27, 0.19, 14, toon(clay)));
    g.add(beads([[d * 0.75, 2.6, 0.1], [d * 1.45, 2.0, 0.35], [d * 1.3, 1.95, 0.95]], 0.27, 0.19, 14, toon(clay)));
    const ear = ball(0.82, clay, d * 1.12, 3.78, -0.12, 0.82, 1.06, 0.16);
    const inner = ball(0.56, CREAM, d * 1.12, 3.76, 0.01, 0.82, 1.06, 0.14);
    ear.rotation.y = inner.rotation.y = d * -0.25;
    g.add(ear, inner);
    g.add(ball(0.13, CREAM, d * 0.36, 3.88, 0.78, 1.25, 0.8, 0.5), ball(0.08, INK, d * 0.35, 3.88, 0.85));
    const brow = ball(0.17, INK, d * 0.38, 4.07, 0.76, 1.2, 0.2, 0.4);
    brow.rotation.z = d * 0.2;
    const tusk = cone(0.1, d > 0 ? 0.5 : 0.28, CREAM, d * 0.42, 3.3, 0.95);
    tusk.rotation.x = PI * 0.72;
    g.add(brow, tusk);
  });
  g.add(ball(1.12, clay, 0, 1.75, 0, 1.06, 0.98, 0.95), ball(0.84, clay, 0, 2.65, -0.05, 1.12, 0.9, 0.85));
  const belt = ring(1.06, 0.1, G, 0, 1.28, 0.02);
  belt.rotation.x = PI / 2;
  g.add(belt);
  g.add(ball(0.24, clay, 1.3, 2.05, 1.08, 0.8, 1.15, 0.5)); // blessing hand
  g.add(ball(0.23, CREAM, -1.3, 2.18, 1.1), cone(0.16, 0.24, CREAM, -1.3, 2.42, 1.1)); // modak
  g.add(ball(0.24, CREAM, 1.88, 3.75, 0.05, 1, 1.2, 1), cyl(0.05, 0.05, 1.1, G, -1.88, 3.85, 0.05, 8), ball(0.17, CREAM, -1.88, 4.4, 0.05));
  g.add(ball(0.86, clay, 0, 3.75, 0.1, 1.02, 0.95, 0.9));
  g.add(beads([[0, 3.62, 0.72], [0, 3.1, 1.12], [0.02, 2.45, 1.28], [-0.25, 1.95, 1.3], [-0.72, 1.92, 1.25], [-0.85, 2.2, 1.2]], 0.36, 0.13, 34, toon(clay)));
  g.add(ball(0.09, INK, 0, 4.12, 0.82, 0.8, 2, 0.5));
  g.add(cyl(0.74, 0.8, 0.3, CREAM, 0, 4.48, 0.05), cyl(0.56, 0.7, 0.4, G, 0, 4.8, 0.02), cyl(0.38, 0.58, 0.36, CREAM, 0, 5.14, 0), cone(0.38, 0.8, G, 0, 5.7, 0), ball(0.13, CREAM, 0, 6.14, 0));
  g.add(beads([[-0.66, 3.05, 0.45], [-0.78, 2.2, 1.0], [0, 1.45, 1.32], [0.78, 2.2, 1.0], [0.66, 3.05, 0.45]], 0.15, 0.15, 26, [toon(CREAM), toon(G)]));
  const back = cyl(2.8, 2.8, 0.08, INK, 0, 3.6, -0.82, 56);
  back.rotation.x = PI / 2;
  g.add(back, ring(2.85, 0.17, CREAM, 0, 3.6, -0.75));
  return g;
}

function visarjan() {
  const g = group();
  const pond = mesh(new T.CircleGeometry(1, 64), flat('mid'), 0, 0.05, -25);
  pond.rotation.x = -PI / 2;
  pond.scale.set(27, 18.5, 1);
  pond.castShadow = false;
  g.add(disc(10.5, 0.5, 8.5), pond);
  const rnd = rng(31);
  const ripples = Array.from({ length: 22 }, (_, i) => {
    const m = mesh(new T.PlaneGeometry(1.8 + rnd() * 2.6, 0.24), flat('hi'), 0, 0.08, 0);
    m.rotation.x = -PI / 2;
    m.castShadow = false;
    const z = rnd() * 30 - 15;
    m.position.z = -25 + z;
    m.userData = { moving: true, x: (rnd() * 2 - 1) * 23 * Math.sqrt(max(0, 1 - (z / 18.5) ** 2)), o: i };
    g.add(m);
    return m;
  });
  const raft = moving(0.5, 0, -12.5);
  const idol = ganesha();
  idol.scale.setScalar(1.6);
  idol.position.y = 0.6;
  raft.add(bake(group(0, 0, 0, cyl(4.4, 4.1, 0.6, INK, 0, 0.3, 0, 40), idol)));
  g.add(raft);
  const lamps = [[7.4, -9.5], [10.6, -13], [14.5, -10.5], [8.2, -18], [14, -21], [-8, -22]].map(([x, z], i) => {
    const flame = ball(0.24, flat(CREAM), 0, 0.95, 0, 1, 1.8, 1);
    flame.castShadow = false;
    const m = moving(x, 0, z, cyl(0.8, 0.4, 0.5, INK, 0, 0.25, 0, 16), flame);
    m.userData.o = i;
    g.add(m);
    return m;
  });
  return {
    group: g,
    tick(t) {
      raft.position.y = sin(t * 1.1) * 0.12 - 0.08;
      raft.rotation.z = sin(t * 0.8) * 0.016;
      lamps.forEach((m) => (m.position.y = sin(t * 1.4 + m.userData.o) * 0.1));
      ripples.forEach((m) => (m.position.x = m.userData.x + sin(t * 0.5 + m.userData.o) * 0.9));
    },
  };
}

/* ── IRCTC Rage Simulator: always loading ───────────── */
const clips = [new T.Plane(new T.Vector3(1, 0, 0), 0), new T.Plane(new T.Vector3(-1, 0, 0), 0)];

function irctc() {
  const g = group();
  const s = group();
  const rail = -11.5;
  s.add(disc(10.5, 0.5, 9));
  s.add(box(68, 0.36, 4.4, 'lo', 0, 0.18, rail));
  [-1.1, 1.1].forEach((z) => s.add(box(68, 0.2, 0.18, 'hi', 0, 0.5, rail + z)));
  const name = paint(1024, 440, CREAM, (c, w, h) => {
    c.lineWidth = 22;
    c.strokeStyle = css(INK);
    c.strokeRect(26, 26, w - 52, h - 52);
    word(c, 'तत्काल', w / 2, 132, 160, INK, 800, true);
    word(c, 'TATKAL', w / 2, 306, 200, INK, 800, true);
  });
  s.add(box(9.6, 4.2, 0.36, INK, 0.6, 4.4, -6.4), board(9.3, 4, name, 0.6, 4.4, -6.2));
  [-2.8, 4].forEach((x) => s.add(cyl(0.24, 0.24, 2.5, INK, x, 1.25, -6.4)));
  g.add(bake(s));
  const clip = { side: T.FrontSide };
  const mk = (c, basic) => {
    const m = (basic ? flat : toon)(c, { ...clip, name: 'train' });
    m.clippingPlanes = clips;
    return m;
  };
  const M = { a: mk(INK), b: mk('mid'), w: mk(CREAM, true) };
  const cars = group();
  for (let c = 0; c < 5; c++) {
    const x = -c * 10.4;
    cars.add(box(9.8, 3.5, 2.7, M.a, x, 2.4, 0), box(9.84, 0.3, 2.76, M.w, x, 1.4, 0));
    for (let i = 0; i < (c ? 6 : 1); i++) cars.add(box(1, 1, 2.8, M.w, c ? x - 3.6 + i * 1.44 : x + 3.8, 3, 0));
  }
  const train = moving(0, 0.6, rail, bake(cars));
  g.add(train);
  const spin = moving(0.6, 11.4, -9);
  const dots = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * PI * 2;
    const d = ball(0.5, new T.MeshBasicMaterial({ color: INK, transparent: true }), cos(a) * 2.2, sin(a) * 2.2, 0);
    d.castShadow = false;
    spin.add(d);
    return d;
  });
  g.add(spin);
  let run = 0;
  return {
    group: g,
    place(x) {
      clips[0].constant = -(x - 34);
      clips[1].constant = x + 34;
    },
    tick(t, dt, honk, off) {
      run = off < 26 ? run + dt : 0;
      train.position.x = -40 + ((run % 7) / 7) * 170;
      const head = floor(t * (honk < 2.5 ? 26 : 9)) % 10;
      dots.forEach((d, i) => (d.material.opacity = 1 - (((i + head) % 10) / 10) * 0.9));
    },
  };
}

/* any project without its own landmark */
function hoarding(title) {
  const art = paint(1200, 620, INK, (c, w, h) => word(c, title, w / 2, h / 2, 240, CREAM, w - 140));
  const g = group(0, 0, 0, disc(10.5, 0.5, 9), box(13.4, 7.1, 0.4, CREAM, 0.6, 6.4, -7.3), board(12.9, 6.66, art, 0.6, 6.4, -7));
  [-3.6, 4.8].forEach((x) => g.add(cyl(0.28, 0.28, 3, INK, x, 1.5, -7.4)));
  return { group: bake(g), tick() {} };
}

const BUILD = { home, upi, hazard, showdown, mankiraat, hallabol, visarjan, irctc };
export const makeStop = (id, title) => (BUILD[id] ? BUILD[id]() : hoarding(title));
export const zoneOf = (id, isApp) => (id === 'mankiraat' ? 'night' : isApp ? 'apps' : 'games');

/* ── along the way ──────────────────────────────────── */
export function tree(k) {
  const g = group();
  g.add(cyl(0.24, 0.36, 3, 'lo', 0, 1.5, 0, 10), ball(1.9, 'mid', 0, 4.2, 0, 1, 1.15, 1));
  g.scale.setScalar(k);
  return g;
}

export function cow() {
  const g = moving(0, 0, 0);
  const b = group();
  b.add(ball(0.95, CREAM, 0, 1.55, 0, 1.45, 0.86, 0.8), ball(0.46, CREAM, 0.75, 2.3, 0), ball(0.5, INK, -0.5, 1.75, 0.38, 1.2, 0.9, 0.75));
  [[0.85, 0.4], [0.85, -0.4], [-0.85, 0.4], [-0.85, -0.4]].forEach(([x, z]) => b.add(cyl(0.15, 0.13, 1.1, CREAM, x, 0.6, z, 8), cyl(0.16, 0.16, 0.22, INK, x, 0.11, z, 8)));
  b.add(rod([0.9, 2.0, 0], [1.6, 2.6, 0], 0.38, CREAM), ball(0.42, CREAM, 1.75, 2.72, 0, 1.25, 0.95, 0.9), ball(0.26, 'hi', 2.2, 2.58, 0, 0.9, 0.9, 1.05));
  [1, -1].forEach((d) => {
    b.add(ball(0.06, INK, 1.98, 2.86, d * 0.34), ball(0.2, INK, 1.5, 2.8, d * 0.48, 0.5, 0.6, 1.3));
    b.add(beads([[1.58, 3.05, d * 0.2], [1.6, 3.45, d * 0.42], [1.72, 3.8, d * 0.3]], 0.1, 0.035, 9, toon(INK)));
  });
  g.add(bake(b));
  const tail = moving(-1.35, 1.9, 0, cyl(0.05, 0.05, 1.1, CREAM, 0, -0.55, 0, 6), ball(0.14, INK, 0, -1.15, 0));
  g.add(tail);
  g.userData.tail = tail;
  return g;
}
