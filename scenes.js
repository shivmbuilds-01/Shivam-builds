/*
  One landmark per project. Each builder returns
    group  the scenery, drawn just behind the road
    tick   (t, dt, near, honk): near is 0..1, honk is seconds since the last horn
    token  the souvenir that hops onto the truck
  LOOKS holds the sky, light and sign colours for each stop.
*/
import {
  T, C, rng, toon, glow, facet, printed, mesh, box, cyl, cone, ball, ring, slab, board, rod, beads, group, moving, bake,
  paint, letter, lozenges, stripes,
} from './kit.js';

const { sin, cos, PI, max, min, abs, floor } = Math;

/* dawn at the far left, midnight at the far right */
export const LOOKS = {
  hazard: {
    top: 0x5a6be0, bottom: 0xffc3cf, ground: 0xe6ebff, hills: 0xb9b6ee, sun: 0xffd9c4, sunK: 2.5, sky: 0xc9ceff, skyK: 1.5,
    orb: 0xfff0c9, orbY: 0.16, rays: 0.16, night: 0, trees: 'pine',
    sign: { fill: '#fff', edge: '#27348b', drop: '#ef2b7c', line: '#fff' },
  },
  upi: {
    top: 0x0fa3d8, bottom: 0xd9f6d2, ground: 0x7ccb3f, hills: 0x37a86b, sun: 0xfff3cf, sunK: 2.9, sky: 0xd6f4ff, skyK: 1.5,
    orb: 0xfff6c9, orbY: 0.32, rays: 0.16, night: 0, trees: 'round',
    sign: { fill: '#ffb40a', edge: '#1d0f33', drop: '#f0371d', line: '#1d0f33', halo: '#fff3d6' },
  },
  home: {
    top: 0xffa800, bottom: 0xffe08a, ground: 0xe8683f, hills: 0xf08a35, sun: 0xfff0c4, sunK: 3.0, sky: 0xffe9c0, skyK: 1.45,
    orb: 0xfffbe0, orbY: 0.4, rays: 0.34, night: 0, trees: 'round',
    sign: { fill: '#f0371d', edge: '#fff3d6', drop: '#1d0f33', line: '#1d0f33', halo: '#fff3d6' },
  },
  showdown: {
    top: 0xf0371d, bottom: 0xffb347, ground: 0xb5274a, hills: 0xd43f3a, sun: 0xffe0a0, sunK: 2.9, sky: 0xffc9a0, skyK: 1.4,
    orb: 0xffe27a, orbY: 0.34, rays: 0.34, night: 0, trees: 'palm',
    sign: { fill: '#ffd23e', edge: '#1d0f33', drop: '#2447d8', line: '#fff' },
  },
  hallabol: {
    top: 0xee2f7b, bottom: 0xffc76b, ground: 0xd9793a, hills: 0xe0566b, sun: 0xffd08a, sunK: 2.8, sky: 0xffb9c4, skyK: 1.35,
    orb: 0xfff0a8, orbY: 0.22, rays: 0.3, night: 0, trees: 'round',
    sign: { fill: '#fff3d6', edge: '#1d0f33', drop: '#00a39b', line: '#fff' },
  },
  visarjan: {
    top: 0x4a1a78, bottom: 0xff7a3c, ground: 0x8a3b63, hills: 0x6b2a78, sun: 0xffa35c, sunK: 2.5, sky: 0xd58ad6, skyK: 1.35,
    orb: 0xffd84a, orbY: 0.035, rays: 0.3, night: 0.25, trees: 'palm',
    sign: { fill: '#ffb40a', edge: '#5b0f3f', drop: '#ef2b7c', line: '#fff3d6' },
  },
  irctc: {
    top: 0x12175c, bottom: 0x8d5bd0, ground: 0x3b3a7c, hills: 0x2e2f78, sun: 0xcfd0ff, sunK: 2.0, sky: 0x8f93ff, skyK: 1.3,
    orb: 0xff9b5a, orbY: -0.3, rays: 0, night: 0.75, trees: 'round',
    sign: { fill: '#ffe14a', edge: '#12175c', drop: '#f0371d', line: '#fff' },
  },
  mankiraat: {
    top: 0x03100f, bottom: 0x14594c, ground: 0x12332f, hills: 0x0b2a28, sun: 0xc4ffe9, sunK: 1.5, sky: 0x6cc4b0, skyK: 1.1,
    orb: 0xe9ffe8, orbY: 0.36, rays: 0, night: 1, trees: 'dead',
    sign: { fill: '#e9ffe8', edge: '#03100f', drop: '#d0142c', line: '#c8f5e4' },
  },
};
export const PLAIN = { ...LOOKS.home, trees: 'round' };

/* ── people ─────────────────────────────────────────── */
const SKINS = [0x8d5535, 0xa86a42, 0xc4865a, 0x71422a];

function person({ top = C.cream, vest, skin = SKINS[0], hat, legs = C.cream, gloves, s = 1 } = {}) {
  const g = moving(0, 0, 0);
  const b = group();
  b.add(cyl(0.13, 0.12, 0.7, legs, 0, 0.35, 0.2, 8), cyl(0.13, 0.12, 0.7, legs, 0, 0.35, -0.2, 8));
  b.add(cyl(0.33, 0.5, 1.25, top, 0, 1.2, 0));
  if (vest) b.add(cyl(0.37, 0.45, 0.85, vest, 0, 1.45, 0));
  b.add(ball(0.36, skin, 0, 2.2, 0));
  b.add(ball(0.05, C.ink, 0.33, 2.26, 0.13), ball(0.05, C.ink, 0.33, 2.26, -0.13));
  if (hat === 'topi') b.add(slab([[-0.4, 2.42], [0.42, 2.42], [0.3, 2.74], [-0.3, 2.7]], 0.56, C.white, 0.05));
  if (hat === 'turban') b.add(ball(0.42, vest || C.vermilion, 0, 2.48, 0, 1.05, 0.62, 1.05), ball(0.1, C.gold, 0.4, 2.52, 0));
  if (hat === 'cap') b.add(cyl(0.38, 0.34, 0.18, 0x8a7440, 0, 2.5, 0), box(0.3, 0.05, 0.5, C.ink, 0.38, 2.44, 0));
  if (hat === 'hair') b.add(ball(0.38, C.ink, -0.05, 2.32, 0, 1, 0.85, 1.04));
  g.add(bake(b));
  const arm = (z) => {
    const a = moving(0, 1.72, z);
    a.add(cyl(0.12, 0.1, 0.8, top, 0, -0.4, 0, 8), ball(gloves ? 0.3 : 0.13, gloves || skin, 0, -0.88, 0));
    g.add(a);
    return a;
  };
  g.userData.L = arm(0.46);
  g.userData.R = arm(-0.46);
  g.scale.setScalar(s);
  return g;
}

const bunting = (a, b, n, sag, colors) => {
  const g = group();
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t];
    if (prev) {
      g.add(rod(prev, p, 0.03, C.ink));
      const f = cone(0.32, 0.62, colors[i % colors.length], (p[0] + prev[0]) / 2, (p[1] + prev[1]) / 2 - 0.34, p[2], 3);
      f.rotation.x = PI;
      f.scale.z = 0.15;
      g.add(f);
    }
    prev = p;
  }
  return g;
};

const spring = (now, goal, k, dt) => now + (goal - now) * (1 - Math.exp(-k * dt));

/* ── junction: one sign, two directions ─────────────── */
function home() {
  const g = group(0, 0, -7);
  const s = group();
  const art = paint(1400, 720, (c, w, h) => {
    c.fillStyle = '#007a4d';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#fff';
    c.lineWidth = 14;
    c.beginPath();
    c.roundRect(26, 26, w - 52, h - 52, 40);
    c.stroke();
    c.fillStyle = '#fff';
    c.fillRect(w / 2 - 6, 80, 12, h - 160);
    const arrow = (x, d) => {
      c.save();
      c.translate(x, 505);
      c.scale(d, 1);
      c.beginPath();
      c.moveTo(-190, -34);
      c.lineTo(60, -34);
      c.lineTo(60, -104);
      c.lineTo(200, 0);
      c.lineTo(60, 104);
      c.lineTo(60, 34);
      c.lineTo(-190, 34);
      c.fill();
      c.restore();
    };
    arrow(w * 0.26, -1);
    arrow(w * 0.74, 1);
    letter(c, 'APPS', w * 0.26, 235, 250, { fill: '#ffffff', drop: null, stroke: 0, width: 560 });
    letter(c, 'GAMES', w * 0.74, 235, 250, { fill: '#ffd23e', drop: null, stroke: 0, width: 580 });
  });
  s.add(box(13.4, 7.1, 0.4, C.steel, 0, 9.0, -0.25), board(13, 6.7, art, 0, 9.0, 0));
  [-4.8, 4.8].forEach((x) => s.add(cyl(0.3, 0.34, 9, C.steel, x, 4.5, -0.7)));
  // a kilometre stone and a chai stall for company
  const stone = paint(256, 320, (c, w, h) => {
    c.fillStyle = '#fff3d6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffb40a';
    c.fillRect(0, 0, w, h * 0.42);
    letter(c, '0', w / 2, h * 0.6, 130, { fill: C.ink, drop: null, stroke: 0, font: 'Baloo', weight: 800 });
    letter(c, 'KM', w / 2, h * 0.86, 72, { fill: C.ink, drop: null, stroke: 0, font: 'Baloo', weight: 800 });
  });
  s.add(box(1.5, 2.1, 0.5, C.cream, 8.8, 1.05, 1.6));
  const top = cyl(0.75, 0.75, 0.5, C.marigold, 8.8, 2.1, 1.6, 28);
  top.rotation.x = PI / 2;
  s.add(top, board(1.5, 1.6, stone, 8.8, 1.3, 1.87));
  const awn = printed(stripes(256, 128, 8, C.vermilion, C.cream, 0));
  const roof = box(5.4, 0.16, 3.2, awn, -0.2, 3.5, 0.2);
  roof.rotation.x = 0.22;
  s.add(roof, box(4.6, 1.5, 1.1, C.peacock, -0.2, 0.75, 0.6), box(5, 0.16, 1.5, C.marigold, -0.2, 1.56, 0.6));
  [-2.4, 2].forEach((x) => s.add(cyl(0.07, 0.07, 3.4, 0x7a4420, x, 1.7, 1.5, 8)));
  s.add(cyl(0.34, 0.26, 0.5, C.steel, -1.2, 1.9, 0.6), ball(0.32, C.steel, -1.2, 2.15, 0.6, 1, 0.5, 1));
  for (let i = 0; i < 4; i++) s.add(cyl(0.11, 0.08, 0.26, 0xc96a35, 0.1 + i * 0.36, 1.78, 0.75, 10));
  const wala = person({ top: C.white, vest: C.rani, skin: SKINS[1], hat: 'hair', s: 1.15 });
  wala.position.set(0.2, 0, -0.5);
  wala.rotation.y = -PI / 2;
  const steam = [0, 1, 2].map((i) => {
    const p = ball(0.18, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }), 0, 0, 0);
    p.castShadow = false;
    const m = moving(-1.2, 2.4, 0.6, p);
    m.userData.k = i / 3;
    m.userData.p = p;
    g.add(m);
    return m;
  });
  g.add(bake(s), wala);
  return {
    group: g,
    tick(t) {
      wala.userData.R.rotation.z = 1.5 + sin(t * 3) * 0.4;
      steam.forEach((m) => {
        const k = (t * 0.4 + m.userData.k) % 1;
        m.position.y = 2.4 + k * 1.8;
        m.position.x = -1.2 + sin(k * 6) * 0.15;
        m.scale.setScalar(0.5 + k * 1.3);
        m.userData.p.material.opacity = 0.6 * (1 - k);
      });
    },
  };
}

/* ── ₹1,999 Splitter: a toll plaza that takes UPI ───── */
const QR = '8tq1kv 4il5c1 6gvxwd 6h5g7x 6harml 4j4z0h 8tz2pr r4lc 6ltldo 8r86sx 7amr9c 5pzl6 6nbdos 702fo1 1n5ji4 6alqa 7bugwc 5qk7at 67m3f8 4r4c2a 5ofmk7 129en 8tj68s 4jds7m 6h7sol 6hgpik 6hgrjy 4igke2 8udwcc'
  .split(' ')
  .map((r) => parseInt(r, 36).toString(2).padStart(29, '0'));

const rupee = () =>
  paint(256, 256, (c, w) => {
    c.fillStyle = '#ffc933';
    c.fillRect(0, 0, w, w);
    c.strokeStyle = '#c97a00';
    c.lineWidth = 12;
    c.beginPath();
    c.arc(w / 2, w / 2, 104, 0, 7);
    c.stroke();
    letter(c, '₹', w / 2, w / 2, 170, { fill: '#b35c00', drop: null, stroke: 0, font: 'Baloo', weight: 800 });
  });

function coin(r, tex) {
  const g = group();
  const rim = cyl(r, r, r * 0.22, C.gold, 0, 0, 0, 36);
  rim.rotation.x = PI / 2;
  const a = mesh(new T.CircleGeometry(r * 0.96, 36), printed(tex), 0, 0, r * 0.115);
  const b = a.clone();
  b.position.z *= -1;
  b.rotation.y = PI;
  g.add(rim, a, b);
  return g;
}

function upi() {
  const g = group();
  const s = group();
  const fascia = paint(1536, 200, (c, w, h) => {
    c.fillStyle = '#1d0f33';
    c.fillRect(0, 0, w, h);
    letter(c, 'UPI TOLL PLAZA', w / 2, h / 2, 150, { fill: C.marigold, drop: C.vermilion, stroke: 0 });
  });
  const hazard = printed(stripes(512, 64, 16, C.marigold, C.ink));
  s.add(box(19, 0.9, 11, C.cream, 0, 9.3, -7.5), box(19.2, 0.34, 11.2, hazard, 0, 8.75, -7.5));
  s.add(box(14, 1.9, 0.3, C.ink, 0, 10.4, -1.9), board(13.6, 1.77, fascia, 0, 10.4, -1.74));
  [-7.6, 0, 7.6].forEach((x) => {
    s.add(box(0.8, 8.6, 0.8, C.cream, x, 4.3, -6), box(0.86, 1.5, 0.86, hazard, x, 0.9, -6));
  });
  // booth
  s.add(box(3.4, 1.7, 2.6, C.royal, -3.8, 0.85, -6), box(3.4, 0.4, 2.6, C.marigold, -3.8, 4.2, -6));
  s.add(box(0.2, 2.4, 2.6, C.royal, -5.4, 2.9, -6), box(0.2, 2.4, 2.6, C.royal, -2.2, 2.9, -6), box(3.2, 2.4, 0.1, 0x9fe0f5, -3.8, 2.9, -7.2));
  // the payment, in one huge QR. it is real: it opens the app
  const qr = paint(33 * 20, 33 * 20, (c, w) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#1d0f33';
    QR.forEach((row, y) => [...row].forEach((b, x) => b === '1' && c.fillRect((x + 2) * 20, (y + 2) * 20, 20.5, 20.5)));
  });
  s.add(box(6.6, 6.6, 0.4, C.vermilion, 3.9, 4.9, -5.1), board(6, 6, qr, 3.9, 4.9, -4.88, true));
  s.add(cyl(0.2, 0.2, 2, C.ink, 2, 1, -5.2), cyl(0.2, 0.2, 2, C.ink, 5.8, 1, -5.2));
  g.add(bake(s));

  const clerk = person({ top: 0xbfe3ff, skin: SKINS[2], hat: 'hair', s: 1.25 });
  clerk.position.set(-3.8, 0.55, -5.9);
  clerk.rotation.y = -PI / 2;
  g.add(clerk);

  // boom across the road
  const arm = moving(-1.2, 1.9, -4.6);
  const boom = box(0.3, 0.3, 9, printed(stripes(512, 32, 12, C.vermilion, C.white)), 0, 0, 4.5);
  arm.add(boom);
  g.add(arm);
  const post = group(-1.2, 0, -4.8, box(0.9, 2.2, 0.9, C.marigold, 0, 1.1, 0));
  g.add(post);

  // one tall pile of coins becomes neat little stacks
  const tex = rupee();
  const stacks = moving(0, 0, -3.9);
  const pile = [];
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 5; i++) {
      const c = cyl(0.62, 0.62, 0.22, C.gold, 0, 0, 0, 24);
      c.userData = { k, i };
      stacks.add(c);
      pile.push(c);
    }
  stacks.position.x = 11.4;
  g.add(stacks);
  const big = moving(11.4, 7.4, -4.4, coin(1.5, tex));
  g.add(big);

  let lift = 0;
  return {
    group: g,
    token: () => {
      const c = coin(0.75, tex);
      c.position.y = 0.8;
      return c;
    },
    tick(t, dt, near, honk, truckX) {
      lift = spring(lift, abs(truckX) < 26 ? 1 : 0, 3.5, dt);
      arm.rotation.x = -lift * 1.35;
      big.rotation.y = t * 1.6;
      big.position.y = 7.2 + sin(t * 2) * 0.25;
      clerk.userData.R.rotation.z = 2.3 + sin(t * 6) * 0.35;
      const split = T.MathUtils.smoothstep((sin(t * 0.9) + 1) / 2, 0.3, 0.7);
      pile.forEach((c) => {
        const { k, i } = c.userData;
        c.position.set((k - 1.5) * 1.42 * split, 0.13 + (i + (1 - split) * k * 5) * 0.23, 0);
      });
    },
  };
}

/* ── Himalayan Hazard Watch ─────────────────────────── */
function peak(r, h, seed, snow = 0.55) {
  const rnd = rng(seed);
  const geo = new T.ConeGeometry(r, h, 13, 9);
  const p = geo.attributes.position;
  const jitter = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(2)).join();
    if (!jitter.has(key)) jitter.set(key, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
    const j = jitter.get(key);
    const low = 1 - (p.getY(i) / h + 0.5);
    p.setXYZ(i, p.getX(i) + j[0] * r * 0.34 * low, p.getY(i) + j[1] * h * 0.07, p.getZ(i) + j[2] * r * 0.34 * low);
  }
  const g = geo.toNonIndexed();
  const q = g.attributes.position;
  const col = new Float32Array(q.count * 3);
  const c = new T.Color();
  for (let i = 0; i < q.count; i += 3) {
    const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3 / h + 0.5 + (rnd() - 0.5) * 0.2;
    c.set(y > snow ? 0xffffff : y > snow - 0.2 ? 0x8f8fd6 : 0x5d5bb0);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const o = mesh(g, facet());
  o.position.y = h / 2 - 0.4;
  return o;
}

function hazard() {
  const g = group();
  const s = group();
  [[2, -27, 15, 24, 3], [-15, -40, 17, 21, 5], [17, -31, 11, 17, 8], [-33, -48, 18, 19, 12], [9.5, -17, 7, 8.5, 33]].forEach(
    ([x, z, r, h, seed]) => {
      const m = peak(r, h, seed, seed === 33 ? 0.6 : 0.5);
      m.position.x = x;
      m.position.z = z;
      s.add(m);
    }
  );
  const warn = paint(512, 460, (c, w, h) => {
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(w / 2, 40);
    c.lineTo(w - 36, h - 40);
    c.lineTo(36, h - 40);
    c.closePath();
    c.fillStyle = '#fff';
    c.fill();
    c.lineWidth = 46;
    c.strokeStyle = '#f0371d';
    c.stroke();
    c.fillStyle = '#1d0f33';
    c.beginPath();
    c.moveTo(150, h - 84);
    c.lineTo(150, 250);
    c.lineTo(230, 210);
    c.lineTo(270, 300);
    c.lineTo(330, h - 84);
    c.fill();
    [[300, 235, 24], [342, 300, 20], [368, 352, 15], [300, 180, 14]].forEach(([x, y, r]) => {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    });
  });
  s.add(cyl(0.13, 0.13, 4.4, C.steel, -6.6, 2.2, -5.4), board(3.6, 3.24, warn, -6.6, 4.6, -5.2, true));
  // weather mast
  s.add(cyl(0.12, 0.2, 7, C.vermilion, 10.6, 3.5, -5.6), box(1.1, 0.9, 0.7, C.white, 10.6, 2.4, -5.3));
  // prayer flags
  const A = [-2.6, 5.4, -5.4];
  const B = [10.6, 6.4, -5.6];
  s.add(cyl(0.1, 0.13, 5.6, 0x7a4420, A[0], 2.8, A[2]));
  g.add(bake(s));
  const flags = [];
  const tint = [0x2447d8, 0xffffff, 0xf0371d, 0x43b02a, 0xffc933];
  for (let i = 0; i < 17; i++) {
    const t = (i + 0.5) / 17;
    const f = moving(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sin(t * PI) * 1.3, A[2]);
    const cloth = mesh(new T.PlaneGeometry(0.58, 0.72), new T.MeshToonMaterial({ color: tint[i % 5], side: T.DoubleSide }), 0, -0.38, 0);
    f.add(cloth);
    g.add(f);
    flags.push(f);
  }
  const vane = moving(10.6, 7.1, -5.6);
  [0, 1, 2].forEach((i) => {
    const a = (i * PI * 2) / 3;
    vane.add(rod([0, 0, 0], [cos(a) * 0.9, 0, sin(a) * 0.9], 0.05, C.ink), ball(0.24, C.marigold, cos(a) * 0.9, 0, sin(a) * 0.9));
  });
  g.add(vane);
  // falling rock
  const rnd = rng(77);
  const rocks = Array.from({ length: 9 }, (_, i) => {
    const m = mesh(new T.DodecahedronGeometry(0.45 + rnd() * 0.6), toon(0x6a5fb0));
    const r = moving(0, 0, 0, m);
    r.userData = { ...r.userData, k: i / 9, x: 1.5 + rnd() * 6, spin: 3 + rnd() * 4 };
    g.add(r);
    return r;
  });
  // risk pulses where they land
  const pulses = [0, 1, 2].map((i) => {
    const m = new T.Mesh(
      new T.RingGeometry(0.9, 1, 48),
      new T.MeshBasicMaterial({ color: C.vermilion, transparent: true, depthWrite: false })
    );
    m.rotation.x = -PI / 2;
    m.position.set(5, 0.08, -8);
    m.userData.moving = true;
    g.add(m);
    return m;
  });
  const flakes = new T.BufferGeometry();
  const fp = new Float32Array(320 * 3);
  for (let i = 0; i < 320; i++) fp.set([rnd() * 80 - 44, rnd() * 26, rnd() * 34 - 26], i * 3);
  flakes.setAttribute('position', new T.BufferAttribute(fp, 3));
  const snow = new T.Points(flakes, new T.PointsMaterial({ color: 0xffffff, size: 0.28, transparent: true, opacity: 0.9 }));
  snow.userData.moving = true;
  g.add(snow);
  return {
    group: g,
    token: () => {
      const m = peak(0.85, 1.7, 4, 0.5);
      m.position.y = 0.8;
      return group(0, 0, 0, m);
    },
    tick(t, dt, near, honk) {
      flags.forEach((f, i) => (f.rotation.x = 0.25 + sin(t * 5 + i * 0.7) * 0.35));
      vane.rotation.y = t * 4;
      const rush = honk < 3 ? 1.9 : 1; // never honk in an avalanche zone
      rocks.forEach((r) => {
        const u = r.userData;
        u.k = (u.k + dt * 0.24 * rush) % 1;
        const k = u.k;
        r.position.set(u.x + k * 2, 14 * (1 - k) ** 1.3 + abs(sin(k * 17)) * (1 - k) * 1.6 + 0.4, -21 + k * 14);
        r.rotation.set(t * u.spin, 0, t * u.spin * 0.6);
        r.scale.setScalar(min(1, k * 8, (1 - k) * 8));
      });
      pulses.forEach((m, i) => {
        const k = (t * 0.45 + i / 3) % 1;
        m.scale.setScalar(0.5 + k * 5.5);
        m.material.opacity = 1 - k;
      });
      for (let i = 0; i < 320; i++) {
        fp[i * 3 + 1] -= dt * (1.6 + (i % 5) * 0.4);
        fp[i * 3] += sin(t + i) * dt * 0.6;
        if (fp[i * 3 + 1] < 0) fp[i * 3 + 1] = 26;
      }
      flakes.attributes.position.needsUpdate = true;
    },
  };
}

/* ── Sansad Showdown: a ring, two netas, no debate ──── */
function showdown() {
  const g = group(0, 0, -10.5);
  const s = group();
  const check = paint(512, 512, (c, w) => {
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        c.fillStyle = (x + y) % 2 ? '#fff3d6' : '#ffcf5a';
        c.fillRect(x * 64, y * 64, 64, 64);
      }
    c.lineWidth = 26;
    c.strokeStyle = '#f0371d';
    c.strokeRect(13, 13, w - 26, w - 26);
  });
  const skirt = paint(1280, 180, (c, w, h) => {
    c.fillStyle = '#2447d8';
    c.fillRect(0, 0, w, h);
    lozenges(c, 0, 0, w, h, 30, C.marigold, C.vermilion, C.cream);
    letter(c, 'FIGHT KARO', w / 2, h / 2, 120, { fill: C.marigold });
  });
  s.add(box(13, 1.9, 10, C.royal, 0, 0.95, 0), board(12.9, 1.8, skirt, 0, 0.95, 5.02));
  const mat = board(12.6, 9.6, check, 0, 1.92, 0);
  mat.rotation.x = -PI / 2;
  s.add(mat);
  const corners = [[-6, 4.5], [6, 4.5], [6, -4.5], [-6, -4.5]];
  corners.forEach(([x, z], i) => {
    s.add(cyl(0.2, 0.2, 4, i % 3 ? C.royal : C.vermilion, x, 3.8, z), ball(0.32, C.gold, x, 5.9, z));
    const [nx, nz] = corners[(i + 1) % 4];
    [2.9, 3.9, 4.9].forEach((y, k) => s.add(rod([x, y, z], [nx, y, nz], 0.075, [C.cream, C.vermilion, C.cream][k])));
  });
  // floodlights
  [-8.6, 8.6].forEach((x) => {
    s.add(cyl(0.16, 0.22, 11, C.ink, x, 5.5, -4.5));
    const rig = box(2.6, 1.5, 0.4, C.ink, x, 11.2, -4.4);
    s.add(rig);
    for (let i = 0; i < 6; i++) s.add(ball(0.26, glow(0xfff3b0), x - 0.8 + (i % 3) * 0.8, 10.85 + floor(i / 3) * 0.7, -4.15));
  });
  s.add(bunting([-8.6, 10.2, -4.4], [8.6, 10.2, -4.4], 18, 1.8, [C.marigold, C.peacock, C.rani, C.cream]));
  g.add(bake(s));

  const red = person({ top: C.white, vest: C.vermilion, skin: SKINS[1], hat: 'topi', gloves: C.vermilion, s: 1.75 });
  const blue = person({ top: C.white, vest: C.royal, skin: SKINS[0], hat: 'turban', gloves: C.royal, s: 1.75 });
  red.position.y = blue.position.y = 1.92;
  blue.rotation.y = PI;
  g.add(red, blue);

  // the crowd
  const rnd = rng(5);
  const crowd = [];
  for (let i = 0; i < 20; i++) {
    const shirt = [C.marigold, C.rani, C.peacock, C.white, C.parrot, C.royal][floor(rnd() * 6)];
    const p = moving(-10.5 + (i % 10) * 2.3 + rnd(), 0, -7.2 - floor(i / 10) * 1.8);
    p.add(bake(group(0, 0, 0, cyl(0.42, 0.6, 2.4, shirt, 0, 1.6, 0, 10), ball(0.46, SKINS[floor(rnd() * 4)], 0, 3.2, 0), ball(0.48, C.ink, 0, 3.36, -0.06, 1, 0.8, 1))));
    p.userData.o = rnd() * 7;
    crowd.push(p);
    g.add(p);
  }
  const burst = paint(512, 400, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * PI * 2;
      const r = i % 2 ? 0.66 : 1;
      c.lineTo(cos(a) * 246 * r, sin(a) * 192 * r);
    }
    c.closePath();
    c.fillStyle = '#ffd23e';
    c.fill();
    c.lineWidth = 12;
    c.strokeStyle = '#1d0f33';
    c.stroke();
    c.rotate(-0.12);
    letter(c, 'DHISHOOM!', 0, 0, 120, { fill: C.vermilion, edge: C.white, width: 390 });
  });
  const pow = new T.Sprite(new T.SpriteMaterial({ map: burst, transparent: true, depthTest: false }));
  pow.userData.moving = true;
  pow.position.set(0, 7.4, 2);
  g.add(pow);

  return {
    group: g,
    token: () => {
      const k = group(0, 0.6, 0);
      k.add(ball(0.62, C.vermilion, 0, 0.25, 0, 1.05, 1, 0.9), ball(0.27, C.vermilion, 0.3, 0.2, 0.5), cyl(0.36, 0.42, 0.4, C.cream, 0, -0.45, 0));
      return k;
    },
    tick(t, dt, near, honk) {
      const beat = t * 1.15;
      const n = floor(beat);
      const k = beat % 1;
      const hit = max(0, sin(min(1, k * 2.2) * PI)) ** 2;
      const [a, v] = n % 2 ? [red, blue] : [blue, red];
      const dir = a === red ? 1 : -1;
      const sway = sin(t * 7) * 0.09;
      a.position.x = -dir * (1.95 - hit * 0.7);
      v.position.x = dir * (1.95 + hit * 0.75);
      a.position.y = 1.92 + abs(sway);
      v.position.y = 1.92 + abs(sway) + hit * 0.25;
      a.rotation.z = -hit * 0.18;
      v.rotation.z = hit * 0.42;
      const arms = n % 4 < 2 ? ['L', 'R'] : ['R', 'L'];
      a.userData[arms[0]].rotation.z = 1.25 + hit * 0.45;
      a.userData[arms[1]].rotation.z = 1.9;
      v.userData.L.rotation.z = v.userData.R.rotation.z = 1.7 - hit * 1.4;
      const p = k > 0.18 && k < 0.62 ? 1 : 0;
      const sc = p * (1 + sin((k - 0.18) * 20) * 0.08);
      pow.visible = p > 0;
      pow.scale.set(6.6 * sc, 5.1 * sc, 1);
      pow.position.x = dir * 0.8;
      crowd.forEach((c) => (c.position.y = abs(sin(t * (honk < 2.5 ? 9 : 4.5) + c.userData.o)) * (honk < 2.5 ? 1.3 : 0.45)));
    },
  };
}

/* ── Halla Bol!: Jantar Mantar on a busy day ────────── */
function hallabol() {
  const g = group();
  const s = group();
  const brick = 0xd2452b;
  const edge = 0xffd9a0;
  // Samrat Yantra: the great sundial
  const ramp = (z) => {
    const r = slab([[-9, 0], [7, 0], [7, 11.5], [5.2, 11.5]], 0.7, brick, 0.05);
    r.position.set(1.5, 0, z);
    return r;
  };
  s.add(ramp(-15), ramp(-17.4));
  for (let i = 0; i < 26; i++) s.add(box(0.62, 0.3, 1.8, edge, -7.2 + i * 0.555, 0.3 + i * 0.45, -16.2));
  s.add(box(2.4, 0.3, 3.4, edge, 7.6, 11.75, -16.2), cyl(1.05, 1.05, 1.5, brick, 7.6, 12.6, -16.2), ball(1.1, edge, 7.6, 13.4, -16.2, 1, 0.75, 1));
  // its two quadrants
  [-1, 1].forEach((d) => {
    const arc = mesh(new T.RingGeometry(5.2, 6.6, 40, 1, d > 0 ? -PI / 2 : PI, PI / 2), toon(edge, { side: T.DoubleSide }), 2 + d * 1.2, 7, -14.2);
    s.add(arc);
    const back = mesh(new T.TorusGeometry(5.9, 0.7, 6, 24, PI / 2), brick, 2 + d * 1.2, 7, -14.9);
    back.rotation.z = d > 0 ? -PI / 2 : PI;
    s.add(back);
  });
  // barricades
  const plate = paint(512, 256, (c, w, h) => {
    c.fillStyle = '#ffc400';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f0371d';
    c.fillRect(0, 0, w, 34);
    c.fillRect(0, h - 34, w, 34);
    letter(c, 'STOP', w / 2, h / 2, 150, { fill: C.ink, drop: null, stroke: 0 });
  });
  for (let i = 0; i < 5; i++) {
    const x = -6.4 + i * 3.7;
    const b = group(x, 0, -5 + (i % 2) * 0.35);
    b.rotation.y = (i % 2 ? 1 : -1) * 0.07;
    b.add(box(3.1, 1.5, 0.12, C.marigold, 0, 1.5, 0), board(3.05, 1.45, plate, 0, 1.5, 0.08));
    [-1.4, 1.4].forEach((k) => b.add(cyl(0.09, 0.09, 2.5, C.ink, k, 1.25, 0, 8), rod([k, 0, 0.6], [k, 1.1, 0], 0.07, C.ink), rod([k, 0, -0.6], [k, 1.1, 0], 0.07, C.ink)));
    s.add(b);
  }
  g.add(bake(s));

  const cards = [
    ['हल्ला', 'बोल!', '#ef2b7c'], ['HALLA', 'BOL!', '#f0371d'], ['हल्ला', 'बोल!', '#00a39b'], ['HALLA', 'BOL!', '#2447d8'],
  ].map(([a, b, c0]) =>
    paint(320, 260, (c, w, h) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, w, h);
      c.lineWidth = 16;
      c.strokeStyle = c0;
      c.strokeRect(8, 8, w - 16, h - 16);
      letter(c, a, w / 2, 86, 100, { fill: c0, drop: null, stroke: 0, width: 260 });
      letter(c, b, w / 2, 178, 100, { fill: C.ink, drop: null, stroke: 0, width: 260 });
    })
  );
  const rnd = rng(19);
  const mob = [];
  for (let i = 0; i < 14; i++) {
    const p = person({
      top: [C.marigold, C.white, C.rani, C.peacock, C.parrot, 0xff7a3c][i % 6],
      skin: SKINS[i % 4],
      hat: i % 3 ? 'hair' : 'topi',
      legs: C.royal,
      s: 1.15 + rnd() * 0.2,
    });
    p.position.set(-6.8 + (i % 7) * 2.25 + rnd() * 0.6, 0, -7 - floor(i / 7) * 2.2);
    p.rotation.y = -PI / 2 + (rnd() - 0.5) * 0.5;
    if (i % 2) {
      const card = moving(0, 0, 0);
      card.add(cyl(0.05, 0.05, 1.9, 0x7a4420, 0, 0.95, 0, 6));
      const f = board(1.75, 1.42, cards[floor(i / 2) % 4], 0, 2.3, 0.06, true);
      card.add(f, box(1.75, 1.42, 0.05, C.cream, 0, 2.3, 0));
      card.position.set(0.1, 2.3, -0.46);
      card.rotation.y = PI / 2;
      p.add(card);
      p.userData.card = card;
    }
    p.userData.o = rnd() * 6;
    mob.push(p);
    g.add(p);
  }
  // the one with the megaphone
  const horn = (k = 1) => {
    const m = group();
    const bell = cyl(0.16 * k, 0.72 * k, 1.3 * k, C.vermilion, 0.75 * k, 0, 0, 20);
    bell.rotation.z = PI / 2;
    const lip = ring(0.72 * k, 0.09 * k, C.cream, 1.4 * k, 0, 0);
    lip.rotation.y = PI / 2;
    const grip = cyl(0.2 * k, 0.2 * k, 0.5 * k, C.cream, -0.05 * k, 0, 0);
    grip.rotation.z = PI / 2;
    m.add(bell, lip, grip, box(0.14 * k, 0.5 * k, 0.14 * k, C.ink, 0.1 * k, -0.35 * k, 0));
    return m;
  };
  const lead = person({ top: C.vermilion, vest: C.cream, skin: SKINS[1], hat: 'hair', legs: C.ink, s: 1.6 });
  lead.position.set(10.6, 1.3, -6.4);
  lead.rotation.y = PI * 0.92;
  const mega = horn(1);
  mega.position.set(0.5, 2.05, 0);
  lead.add(mega);
  g.add(lead, group(10.6, 0.65, -6.4, box(2.2, 1.3, 2.2, 0x8a4b22, 0, 0, 0)));
  const waves = [0, 1, 2].map((i) => {
    const m = ring(1, 0.06, new T.MeshBasicMaterial({ color: C.cream, transparent: true }), 0, 0, 0);
    m.castShadow = false;
    m.rotation.y = PI / 2;
    m.userData.moving = true;
    g.add(m);
    return m;
  });
  return {
    group: g,
    token: () => {
      const m = horn(0.85);
      m.position.set(-0.4, 0.75, 0);
      m.rotation.set(0, -0.6, 0.35);
      return group(0, 0, 0, m);
    },
    tick(t, dt, near, honk) {
      const wild = honk < 2.5 ? 1.8 : 1;
      mob.forEach((p, i) => {
        const j = abs(sin(t * 4.2 * wild + p.userData.o));
        p.position.y = j * 0.55 * wild;
        p.userData.R.rotation.z = p.userData.card ? PI - 0.1 : 2.4 + j * 0.7;
        p.userData.L.rotation.z = i % 3 ? 0.3 : 2.4 + j * 0.7;
        if (p.userData.card) p.userData.card.rotation.z = sin(t * 5 + p.userData.o) * 0.16;
      });
      lead.userData.L.rotation.z = 1.9;
      lead.userData.R.rotation.z = 2.5 + sin(t * 8) * 0.4;
      waves.forEach((m, i) => {
        const k = (t * 0.9 + i / 3) % 1;
        m.position.set(7.6 - k * 4, 4.6 + k * 0.4, -6.6 + k * 0.6);
        m.scale.setScalar(0.5 + k * 1.3);
        m.material.opacity = 1 - k;
      });
    },
  };
}

/* ── Ganesh Visarjan: the river at sunset ───────────── */
function ganesha() {
  const g = group();
  const skin = 0xffae6b;
  const G = C.gold;
  // lotus seat
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    const p = ball(0.42, i % 2 ? C.rani : 0xff7fb0, cos(a) * 1.75, 0.22, sin(a) * 1.2, 0.8, 1.1, 0.55);
    p.rotation.y = -a + PI / 2;
    g.add(p);
  }
  g.add(cyl(1.75, 1.6, 0.4, G, 0, 0.3, 0, 28));
  // folded legs, dhoti
  g.add(ball(0.72, C.marigold, -0.95, 0.8, 0.4, 1.35, 0.62, 0.95), ball(0.72, C.marigold, 0.95, 0.8, 0.4, 1.35, 0.62, 0.95));
  g.add(ball(0.26, skin, -0.35, 0.68, 1.05, 1.5, 0.7, 0.9), ball(0.26, skin, 0.4, 0.66, 1.1, 1.5, 0.7, 0.9));
  // belly and chest
  g.add(ball(1.12, skin, 0, 1.75, 0, 1.06, 0.98, 0.95), ball(0.84, skin, 0, 2.65, -0.05, 1.12, 0.9, 0.85));
  const belt = ring(1.06, 0.1, G, 0, 1.28, 0.02);
  belt.rotation.x = PI / 2;
  belt.scale.set(1.04, 0.95, 1);
  g.add(belt);
  // four arms
  const arm = (pts, r0 = 0.27, r1 = 0.19) => g.add(beads(pts, r0, r1, 14, toon(skin)));
  [-1, 1].forEach((d) => {
    arm([[d * 0.75, 2.85, -0.1], [d * 1.5, 2.75, -0.05], [d * 1.85, 3.5, 0.05]]);
    arm([[d * 0.75, 2.6, 0.1], [d * 1.45, 2.0, 0.35], [d * 1.3, 1.95, 0.95]]);
    const band = ring(0.27, 0.07, G, d * 1.42, 2.72, -0.05);
    band.rotation.y = PI / 2;
    g.add(band);
  });
  g.add(ball(0.24, skin, 1.3, 2.05, 1.08, 0.8, 1.15, 0.5)); // blessing hand
  g.add(ball(0.23, C.cream, -1.3, 2.18, 1.1), cone(0.16, 0.24, C.cream, -1.3, 2.42, 1.1)); // modak
  g.add(ball(0.24, C.rani, 1.88, 3.75, 0.05, 1, 1.2, 1), cyl(0.05, 0.05, 1.1, G, -1.88, 3.85, 0.05, 8), ball(0.17, G, -1.88, 4.4, 0.05));
  // head
  g.add(ball(0.86, skin, 0, 3.75, 0.1, 1.02, 0.95, 0.9));
  [-1, 1].forEach((d) => {
    const ear = ball(0.82, skin, d * 1.12, 3.78, -0.12, 0.82, 1.06, 0.16);
    ear.rotation.y = d * -0.25;
    const inner = ball(0.58, 0xffc09a, d * 1.12, 3.76, 0.01, 0.82, 1.06, 0.14);
    inner.rotation.y = d * -0.25;
    g.add(ear, inner, ball(0.1, G, d * 1.42, 3.05, 0));
    g.add(ball(0.13, C.white, d * 0.36, 3.88, 0.78, 1.25, 0.8, 0.5), ball(0.075, C.ink, d * 0.35, 3.88, 0.85));
    const brow = ball(0.17, C.ink, d * 0.38, 4.07, 0.76, 1.2, 0.2, 0.4);
    brow.rotation.z = d * 0.2;
    g.add(brow);
    const tusk = cone(0.1, d > 0 ? 0.5 : 0.28, C.white, d * 0.42, 3.3, 0.95);
    tusk.rotation.x = PI * 0.72;
    g.add(tusk);
  });
  g.add(beads([[0, 3.62, 0.72], [0, 3.1, 1.12], [0.02, 2.45, 1.28], [-0.25, 1.95, 1.3], [-0.72, 1.92, 1.25], [-0.85, 2.2, 1.2]], 0.36, 0.13, 34, toon(skin)));
  g.add(ball(0.09, C.vermilion, 0, 4.12, 0.82, 0.8, 2, 0.5));
  // mukut
  g.add(cyl(0.74, 0.8, 0.3, G, 0, 4.48, 0.05), cyl(0.56, 0.7, 0.4, C.vermilion, 0, 4.8, 0.02), cyl(0.38, 0.58, 0.36, G, 0, 5.14, 0), cone(0.38, 0.8, G, 0, 5.7, 0), ball(0.13, C.vermilion, 0, 6.14, 0));
  g.add(ball(0.15, C.peacock, 0, 4.5, 0.82));
  for (let i = -3; i <= 3; i++) g.add(cone(0.12, 0.34, G, sin(i * 0.4) * 0.76, 4.78, cos(i * 0.4) * 0.72, 5));
  // garland
  g.add(beads([[-0.66, 3.05, 0.45], [-0.78, 2.2, 1.0], [0, 1.45, 1.32], [0.78, 2.2, 1.0], [0.66, 3.05, 0.45]], 0.15, 0.15, 26, [toon(0xff7a00), toon(C.gold), toon(C.vermilion)]));
  // prabhavali, the great halo
  const halo = ring(2.75, 0.16, G, 0, 3.6, -0.75);
  g.add(halo, ring(2.4, 0.09, C.vermilion, 0, 3.6, -0.75));
  const disc = cyl(2.7, 2.7, 0.08, 0xb5174b, 0, 3.6, -0.82, 48);
  disc.rotation.x = PI / 2;
  g.add(disc);
  for (let i = 0; i < 25; i++) {
    const a = (i / 24) * PI * 1.34 - PI * 0.17;
    const f = cone(0.24, 0.72, i % 2 ? G : C.marigold, cos(a) * 3.15, 3.6 + sin(a) * 3.15, -0.75, 6);
    f.rotation.z = a - PI / 2;
    g.add(f);
  }
  return g;
}

function diya(k = 1) {
  const g = group();
  g.add(cyl(0.5 * k, 0.24 * k, 0.3 * k, 0xc4562a, 0, 0.15 * k, 0, 14), cyl(0.4 * k, 0.4 * k, 0.04 * k, 0xffd36b, 0, 0.3 * k, 0, 14));
  const f = ball(0.15 * k, glow(0xfff0a0), 0, 0.56 * k, 0, 1, 1.9, 1);
  f.castShadow = false;
  g.add(f);
  return g;
}

function visarjan() {
  const g = group();
  const uniforms = { t: { value: 0 }, sunX: { value: 0.4 }, fogC: { value: new T.Color(0xff7a3c) } };
  const water = new T.Mesh(
    new T.PlaneGeometry(76, 74),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 p;varying vec4 q;void main(){p=vec2(position.x,45.+position.y);gl_Position=q=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,sunX;uniform vec3 fogC;varying vec2 p;varying vec4 q;
      void main(){
        float x=p.x;float z=p.y;
        float edge=abs(x)-31.+sin(z*.55+t*.5)*1.2+sin(z*.21)*3.;
        float shore=min(-edge,z-8.6+sin(p.x*.8+t)*.18);
        if(shore<0.) discard;
        float f=smoothstep(8.,78.,z);
        vec3 c=mix(vec3(.16,.05,.30),vec3(.86,.20,.18),f);
        float r=sin(p.x*.5+sin(z*.8+t)*1.3)+sin(z*(3.4-f*2.4)-t*1.6+sin(p.x*.35)*1.5);
        c=mix(c,vec3(.55,.12,.38),step(.9,r));
        float w=.13;
        float path=step(.35,sin(z*(2.6-f*1.7)+sin(p.x*1.4+t*2.)*.8+t*2.))*step(abs(q.x/q.w-sunX+sin(z*1.7+t)*.02),w*(.45+.55*sin(z*.9+1.)*sin(z*.9+1.)));
        c=mix(c,vec3(1.,.62,.12),path);
        c=mix(c,vec3(1.,.9,.74),step(shore,.34));
        gl_FragColor=vec4(mix(c,fogC,f*f*.55),1.);
        #include <colorspace_fragment>
      }`,
    })
  );
  water.rotation.x = -PI / 2;
  water.position.set(0, 0.06, -45);
  water.userData.moving = true;
  g.add(water);

  const s = group();
  // ghat steps
  for (let i = 0; i < 3; i++) s.add(box(26, 0.3, 1.1, [0xffd9a0, 0xe89a6a, 0xc46a5a][i], 0, 0.5 - i * 0.17, -5.6 - i * 1.0));
  [-12.6, 12.6].forEach((x) => {
    s.add(cyl(0.7, 0.9, 1.1, C.cream, x, 0.55, -6), cyl(0.18, 0.18, 5, C.gold, x, 3.4, -6), cone(1.1, 1, C.vermilion, x, 6.3, -6), ball(0.42, glow(0xffdf7a), x, 5.5, -6));
  });
  s.add(bunting([-12.6, 5.9, -6], [12.6, 5.9, -6], 26, -2.6, [0xff7a00, C.gold, C.rani]));
  g.add(bake(s));

  const raft = moving(1.4, 0, -12);
  const r = group();
  r.add(cyl(4.5, 4.2, 0.6, 0x8a4b22, 0, 0.3, 0, 32), cyl(4.6, 4.6, 0.2, C.marigold, 0, 0.62, 0, 32));
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * PI * 2;
    r.add(ball(0.32, i % 3 ? 0xff7a00 : C.gold, cos(a) * 4.45, 0.85, sin(a) * 4.45));
  }
  const idol = ganesha();
  idol.scale.setScalar(1.42);
  idol.position.y = 0.7;
  r.add(idol);
  raft.add(bake(r));
  g.add(raft);

  const rnd = rng(31);
  const lamps = [];
  for (let i = 0; i < 34; i++) {
    const x = rnd() * 50 - 25;
    const z = -10 - rnd() * 34;
    if (abs(x - 1.4) < 6 && z > -19) continue;
    const m = moving(x, 0, z);
    m.add(bake(diya(1.25)));
    m.userData.o = rnd() * 7;
    m.userData.x = x;
    lamps.push(m);
    g.add(m);
  }
  const petals = Array.from({ length: 40 }, (_, i) => {
    const m = mesh(new T.CircleGeometry(0.16, 6), new T.MeshBasicMaterial({ color: i % 2 ? 0xffb40a : 0xef2b7c, side: T.DoubleSide }));
    m.castShadow = false;
    m.userData = { moving: true, x: rnd() * 34 - 17, k: rnd(), z: -5 - rnd() * 12 };
    g.add(m);
    return m;
  });
  return {
    group: g,
    sun: uniforms.sunX,
    token: () => {
      const d = diya(1.35);
      d.position.y = 0.05;
      return d;
    },
    tick(t, dt, near, honk) {
      uniforms.t.value = t;
      raft.position.y = sin(t * 1.1) * 0.13 - 0.1;
      raft.rotation.z = sin(t * 0.8) * 0.018;
      lamps.forEach((m) => {
        m.position.y = sin(t * 1.4 + m.userData.o) * 0.08;
        m.position.x = m.userData.x + sin(t * 0.2 + m.userData.o) * 1.2;
      });
      petals.forEach((p, i) => {
        const u = p.userData;
        u.k = (u.k + dt * (honk < 2.5 ? 0.24 : 0.09)) % 1;
        p.position.set(u.x + sin(t + i) * 0.8, 16 * (1 - u.k), u.z);
        p.rotation.set(t * 2 + i, t + i, 0);
      });
    },
  };
}

/* ── IRCTC Rage Simulator: the train that never stops ─ */
export const trainClip = [new T.Plane(new T.Vector3(1, 0, 0), 0), new T.Plane(new T.Vector3(-1, 0, 0), 0)];

function irctc() {
  const g = group();
  const s = group();
  const rail = -11.5;
  s.add(box(50, 0.4, 4.6, 0x5a4f96, -1, 0.2, rail));
  for (let i = 0; i < 33; i++) s.add(box(0.5, 0.14, 3.6, 0x2b1a4a, -25 + i * 1.5, 0.46, rail));
  [-1.1, 1.1].forEach((z) => s.add(box(50, 0.2, 0.16, C.steel, -1, 0.62, rail + z)));
  // tunnel mouths
  [-27, 25].forEach((x) => {
    s.add(ball(5.6, 0x34347f, x + Math.sign(x) * 0.6, 0, rail - 1, 1, 1.15, 1.1));
    const m = cyl(2.9, 2.9, 0.6, C.ink, x + (x > 0 ? -3.7 : 3.7), 2.6, rail, 28);
    m.rotation.z = PI / 2;
    const lip = ring(3, 0.42, 0xffd9a0, x + (x > 0 ? -3.9 : 3.9), 2.6, rail);
    lip.rotation.y = PI / 2;
    s.add(m, lip);
  });
  // platform
  s.add(box(26, 1.2, 4.4, 0xc9b8e8, 0, 0.6, -17), box(26, 0.12, 0.6, C.marigold, 0, 1.24, -15.2));
  s.add(box(24, 0.4, 5, C.vermilion, 0, 8.6, -17.2), box(24.2, 0.7, 0.2, C.cream, 0, 8.4, -14.7));
  for (let i = 0; i < 5; i++) s.add(cyl(0.18, 0.18, 7.4, C.cream, -10 + i * 5, 4.9, -17), ball(0.3, glow(0xffeeb0), -10 + i * 5, 7.7, -15.4));
  const name = paint(1024, 420, (c, w, h) => {
    c.fillStyle = '#ffd400';
    c.fillRect(0, 0, w, h);
    c.lineWidth = 18;
    c.strokeStyle = '#111';
    c.strokeRect(20, 20, w - 40, h - 40);
    letter(c, 'तत्काल', w / 2, 126, 150, { fill: '#111111', drop: null, stroke: 0, font: 'Baloo', weight: 800 });
    letter(c, 'TATKAL', w / 2, 290, 180, { fill: '#111111', drop: null, stroke: 0, font: 'Baloo', weight: 800 });
  });
  s.add(box(7.6, 3.3, 0.3, C.ink, -1.2, 4.2, -6.2), board(7.4, 3.03, name, -1.2, 4.2, -6.03, true));
  [-4.2, 1.8].forEach((x) => s.add(cyl(0.2, 0.2, 2.8, C.ink, x, 1.4, -6.3)));
  // signal
  s.add(cyl(0.16, 0.2, 7.4, C.cream, 12.6, 3.7, -6.2), box(1, 2.4, 0.5, C.ink, 12.6, 7.2, -6), ball(0.34, glow(0x18351d), 12.6, 6.7, -5.75));
  const redLamp = new T.MeshBasicMaterial({ color: 0xff2020 });
  const lamp = ball(0.36, redLamp, 12.6, 7.7, -5.75);
  lamp.userData.keep = true;
  s.add(lamp);
  g.add(bake(s));

  // clock: forever 10:00
  const clock = group(6.4, 6.4, -6.2);
  const rim = cyl(1.35, 1.35, 0.4, C.ink, 0, 0, 0, 32);
  rim.rotation.x = PI / 2;
  const face = cyl(1.18, 1.18, 0.44, C.white, 0, 0, 0, 32);
  face.rotation.x = PI / 2;
  clock.add(rim, face, cyl(0.16, 0.16, 5.4, C.ink, 0, -3.9, 0), rod([0, 0, 0.26], [-0.55, 0.32, 0.26], 0.075, C.ink), rod([0, 0, 0.26], [0, 0.88, 0.26], 0.055, C.ink));
  const sec = moving(0, 0, 0.3, rod([0, -0.2, 0], [0, 0.95, 0], 0.035, C.vermilion));
  clock.add(sec);
  g.add(clock);

  // the train
  const clip = { clippingPlanes: trainClip, clipShadows: true };
  const M = {
    blue: toon(0x2f6bff, clip), stripe: toon(0xffd23e, clip), win: new T.MeshBasicMaterial({ color: 0xffe9a8, ...clip }),
    dark: toon(C.ink, clip), red: toon(C.vermilion, clip), cream: toon(C.cream, clip),
  };
  const train = moving(0, 0.7, rail);
  const cars = group();
  for (let c = 0; c < 6; c++) {
    const x = -c * 10.4;
    const loco = c === 0;
    cars.add(box(9.8, 3.1, 2.7, loco ? M.red : M.blue, x, 2.2, 0), box(9.6, 0.35, 2.4, M.cream, x, 3.9, 0), box(9.84, 0.42, 2.76, M.stripe, x, 1.35, 0));
    if (!loco) for (let i = 0; i < 7; i++) cars.add(box(0.8, 0.85, 2.8, M.win, x - 3.9 + i * 1.3, 2.75, 0));
    else cars.add(box(1.3, 1.1, 2.8, M.win, x + 3.9, 2.8, 0), box(5, 0.5, 2.8, M.cream, x - 1, 2.6, 0), box(0.2, 0.5, 1.6, M.win, x + 4.9, 1.9, 0));
    [-3.4, -2.2, 2.2, 3.4].forEach((k) => {
      const w = cyl(0.42, 0.42, 2.5, M.dark, x + k, 0.42, 0, 12);
      w.rotation.x = PI / 2;
      cars.add(w);
    });
  }
  train.add(bake(cars));
  g.add(train);

  // hopeful passengers
  const wait = [];
  for (let i = 0; i < 9; i++) {
    const p = person({ top: [C.rani, C.white, C.marigold, C.parrot, C.peacock][i % 5], skin: SKINS[i % 4], hat: i % 4 ? 'hair' : 'turban', vest: i % 4 ? undefined : C.vermilion, legs: C.ink, s: 1.2 });
    p.position.set(-10 + i * 2.5, 1.25, -16.2);
    p.rotation.y = -PI / 2;
    wait.push(p);
    g.add(p);
  }
  // the spinner in the sky
  const spin = moving(6.4, 13, -13);
  const dots = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * PI * 2;
    const d = ball(0.42, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }), cos(a) * 1.9, sin(a) * 1.9, 0);
    d.castShadow = false;
    spin.add(d);
    return d;
  });
  g.add(spin);
  return {
    group: g,
    token: () => {
      const art = paint(256, 150, (c, w, h) => {
        c.fillStyle = '#ffe9b0';
        c.fillRect(0, 0, w, h);
        c.lineWidth = 10;
        c.strokeStyle = '#2447d8';
        c.strokeRect(8, 8, w - 16, h - 16);
        letter(c, 'WAITING', w / 2, 52, 52, { fill: C.vermilion, drop: null, stroke: 0, width: 200 });
        letter(c, 'LIST', w / 2, 102, 52, { fill: C.vermilion, drop: null, stroke: 0 });
      });
      const k = group(0, 0.65, 0, box(1.7, 1, 0.08, C.cream, 0, 0, 0), board(1.68, 0.98, art, 0, 0, 0.05), board(1.68, 0.98, art, 0, 0, -0.05));
      k.children[2].rotation.y = PI;
      k.rotation.set(0, 0.25, 0.15);
      return k;
    },
    tick(t, dt, near, honk) {
      const k = (t % 8) / 8;
      train.position.x = -40 + k * 190;
      const passing = train.position.x > -26 && train.position.x < 74;
      redLamp.color.set(sin(t * 9) > 0 || !passing ? 0xff2020 : 0x4a0a14);
      sec.rotation.z = -floor(t * 2) * (PI / 30);
      wait.forEach((p, i) => {
        const mad = honk < 2.5 || !passing;
        p.position.y = 1.25 + (mad ? abs(sin(t * 7 + i)) * 0.4 : 0);
        p.userData.L.rotation.z = p.userData.R.rotation.z = mad ? 2.6 + sin(t * 12 + i) * 0.35 : 0.1;
      });
      const head = floor(t * 10) % 10;
      dots.forEach((d, i) => (d.material.opacity = 1 - (((i + head) % 10) / 10) * 0.88));
    },
  };
}

/* ── Mann Ki Raat: Sansad Bhawan, after dark ────────── */
function ghost(s = 1) {
  const g = group();
  const pts = [[0.001, 2.3], [0.34, 2.22], [0.58, 1.95], [0.66, 1.55], [0.74, 1], [0.9, 0.4], [1.06, 0]].map(([x, y]) => new T.Vector2(x, y));
  const geo = new T.LatheGeometry(pts, 28);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) < 0.6) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + sin(a * 7) * 0.13 * (0.6 - p.getY(i));
      p.setXYZ(i, p.getX(i) * k, p.getY(i) + sin(a * 7) * 0.12, p.getZ(i) * k);
    }
  geo.computeVertexNormals();
  g.add(mesh(geo, toon(0xe9fff4, { emissive: 0x4fbf9a, emissiveIntensity: 0.55, side: T.DoubleSide })));
  [-1, 1].forEach((d) => g.add(ball(0.12, glow(0xff1f2f), d * 0.22, 1.72, 0.55, 1, 1.35, 0.6)));
  g.add(ball(0.13, C.ink, 0, 1.32, 0.62, 1, 1.5, 0.5));
  g.scale.setScalar(s);
  return g;
}

function mankiraat() {
  const g = group();
  const s = group();
  const wall = 0x3d6b62;
  const pale = 0x7fb3a4;
  const cz = -20;
  s.add(cyl(13.2, 13.6, 1, 0x274a45, 0, 0.5, cz, 56), cyl(9.6, 9.6, 6.4, wall, 0, 4, cz, 48));
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * PI * 2;
    if (sin(a) < -0.35) continue; // nobody sees the back
    const x = cos(a) * 12;
    const z = cz + sin(a) * 12;
    s.add(cyl(0.34, 0.4, 5.6, pale, x, 3.8, z, 10), box(0.95, 0.3, 0.95, pale, x, 1.15, z));
  }
  s.add(cyl(12.9, 12.7, 1, pale, 0, 7.1, cz, 56), cyl(12.4, 12.4, 0.5, wall, 0, 7.8, cz, 56));
  s.add(cyl(8.4, 8.6, 2, wall, 0, 9, cz, 48), cyl(8.8, 8.8, 0.4, pale, 0, 10.1, cz, 48));
  s.add(ball(5.2, wall, 0, 10.1, cz, 1, 0.62, 1), cyl(0.7, 0.8, 1, pale, 0, 13.6, cz), cyl(0.07, 0.07, 3.4, pale, 0, 15.4, cz, 6));
  // railings and dead trees
  for (let i = 0; i < 27; i++) s.add(cyl(0.06, 0.06, 1.9, 0x0a1f1d, -13 + i, 0.95, -5.4, 6), cone(0.12, 0.34, 0x0a1f1d, -13 + i, 2.05, -5.4, 6));
  s.add(box(26.4, 0.1, 0.1, 0x0a1f1d, 0, 1.6, -5.4), box(26.4, 0.1, 0.1, 0x0a1f1d, 0, 0.5, -5.4));
  g.add(bake(s));

  // windows that watch you
  const eyes = [];
  for (let i = 0; i < 9; i++) {
    const a = PI * 0.14 + (i / 8) * PI * 0.72;
    const m = mesh(new T.PlaneGeometry(1.15, 2.5), new T.MeshBasicMaterial({ color: 0x7dffb0 }), cos(a) * 9.7, 4, cz + sin(a) * 9.7);
    m.rotation.y = PI / 2 - a;
    m.castShadow = false;
    m.userData.moving = true;
    eyes.push(m);
    g.add(m);
  }
  // the radio is on. nobody turned it on.
  const radio = moving(-2.6, 0, -4.7);
  const front = paint(512, 340, (c, w, h) => {
    c.fillStyle = '#7a2a18';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffce6b';
    c.fillRect(280, 48, 190, 84);
    c.strokeStyle = '#7a2a18';
    c.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(296 + i * 20, 62);
      c.lineTo(296 + i * 20, i % 2 ? 90 : 108);
      c.stroke();
    }
    c.fillStyle = '#d0142c';
    c.fillRect(370, 48, 8, 84);
    c.fillStyle = '#3a120c';
    c.beginPath();
    c.arc(150, h / 2, 112, 0, 7);
    c.fill();
    c.strokeStyle = '#c96a35';
    c.lineWidth = 7;
    for (let r = 20; r < 112; r += 22) {
      c.beginPath();
      c.arc(150, h / 2, r, 0, 7);
      c.stroke();
    }
    [325, 425].forEach((x) => {
      c.fillStyle = '#ffce6b';
      c.beginPath();
      c.arc(x, 230, 40, 0, 7);
      c.fill();
      c.fillStyle = '#3a120c';
      c.fillRect(x - 4, 192, 8, 34);
    });
  });
  radio.add(box(3.4, 2.3, 1.2, 0x5a1c10, 0, 1.15, 0), board(3.2, 2.12, front, 0, 1.15, 0.62, true), rod([1.4, 2.3, 0], [2.4, 4.6, 0], 0.05, C.steel));
  g.add(radio);
  const waves = [0, 1, 2].map(() => {
    const m = ring(1, 0.045, new T.MeshBasicMaterial({ color: 0xff3a4a, transparent: true }), -3.6, 1.2, -4);
    m.castShadow = false;
    m.userData.moving = true;
    g.add(m);
    return m;
  });
  const boos = [[1.7, 0, 6, 0], [1.2, 2.1, 10, 1], [1, 4.2, 8, 2]].map(([k, o, r, i]) => {
    const m = moving(0, 0, 0, ghost(k));
    m.userData = { moving: true, o, r, i };
    g.add(m);
    return m;
  });
  // ground fog
  const puff = paint(128, 128, (c, w) => {
    const q = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, 'rgba(170,255,220,.5)');
    q.addColorStop(1, 'rgba(170,255,220,0)');
    c.fillStyle = q;
    c.fillRect(0, 0, w, w);
  });
  const rnd = rng(8);
  const mist = Array.from({ length: 14 }, () => {
    const m = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0.34 }));
    m.scale.set(16, 5, 1);
    m.userData = { moving: true, x: rnd() * 50 - 25, o: rnd() * 6 };
    m.position.set(0, 1.4, -4 - rnd() * 12);
    g.add(m);
    return m;
  });
  const bat = new T.Shape([[0, 0], [0.5, 0.35], [1.3, 0.3], [1, -0.05], [0.7, 0], [0.45, -0.2], [0, -0.12], [-0.45, -0.2], [-0.7, 0], [-1, -0.05], [-1.3, 0.3], [-0.5, 0.35]].map(([x, y]) => new T.Vector2(x, y)));
  const bats = Array.from({ length: 7 }, (_, i) => {
    const m = new T.Mesh(new T.ShapeGeometry(bat), new T.MeshBasicMaterial({ color: 0x020a09, side: T.DoubleSide }));
    m.userData = { moving: true, i };
    g.add(m);
    return m;
  });
  let scare = 0;
  return {
    group: g,
    token: () => ghost(0.72),
    tick(t, dt, near, honk) {
      scare = spring(scare, honk < 1.6 ? 1 : 0, honk < 1.6 ? 9 : 2.5, dt);
      eyes.forEach((m, i) => {
        const f = sin(t * 13 + i * 5) * sin(t * 3.1 + i * 2) > 0.72 ? 0.12 : 1;
        m.material.color.set(0x7dffb0).multiplyScalar(f);
      });
      waves.forEach((m, i) => {
        const k = (t * 0.8 + i / 3) % 1;
        m.scale.setScalar(0.4 + k * 1.8);
        m.material.opacity = (1 - k) * 0.9;
      });
      radio.rotation.z = sin(t * 22) * 0.012;
      boos.forEach((m) => {
        const { o, r, i } = m.userData;
        const a = t * (0.35 - i * 0.05) + o;
        m.position.set(cos(a) * r + 1, 3.4 + i * 1.3 + sin(t * 1.7 + o) * 0.7 + scare * 2.5, -9.5 + sin(a) * 2 + scare * (i ? 1 : 5));
        m.rotation.set(scare * 0.3, sin(a) * 0.5, sin(t * 1.3 + o) * 0.12);
        m.scale.setScalar(1 + scare * 0.7);
      });
      mist.forEach((m) => (m.position.x = ((m.userData.x + t * 0.7 + 25) % 50) - 25));
      bats.forEach((m) => {
        const { i } = m.userData;
        const a = t * (0.5 + i * 0.06) + i * 1.7;
        m.position.set(cos(a) * (9 + i), 15 + sin(a * 1.7) * 2.5 + i * 0.4, -20 + sin(a) * 6);
        m.scale.set(0.9, 0.9 * sin(t * 16 + i), 1);
      });
    },
  };
}

/* any project without its own landmark gets a painted hoarding */
function hoarding(title) {
  const g = group(0, 0, -8);
  const art = paint(1200, 640, (c, w, h) => {
    c.fillStyle = '#2447d8';
    c.fillRect(0, 0, w, h);
    lozenges(c, 0, 0, w, h, 56, C.marigold, C.vermilion, C.peacock);
    letter(c, title, w / 2, h / 2, 200, { width: w - 200, fill: C.marigold });
  });
  g.add(box(13.4, 7.4, 0.4, C.ink, 0, 7.4, -0.3), board(13, 6.93, art, 0, 7.4, 0), cyl(0.3, 0.34, 7, C.steel, -4, 3.5, -0.8), cyl(0.3, 0.34, 7, C.steel, 4, 3.5, -0.8));
  return {
    group: bake(g),
    token: () => group(0, 0.6, 0, box(1.1, 1.1, 1.1, C.marigold, 0, 0, 0)),
    tick() {},
  };
}

const BUILD = { home, upi, hazard, showdown, hallabol, visarjan, irctc, mankiraat };
export const makeStop = (id, title) => (BUILD[id] ? BUILD[id]() : hoarding(title));

/* ── roadside: trees, flowers, cows ─────────────────── */
const TREES = {
  round(r) {
    const g = group();
    const h = 2 + r() * 1.4;
    const leaf = [0x1f8f4e, 0x3fae4a, 0x157a5a][floor(r() * 3)];
    g.add(cyl(0.22, 0.34, h, 0x7a4420, 0, h / 2, 0, 8), ball(1.7, leaf, 0, h + 1.1, 0, 1.1, 0.9, 1), ball(1.2, leaf, 1.1, h + 0.7, 0.3), ball(1.15, leaf, -1.1, h + 0.8, -0.2));
    return g;
  },
  palm(r) {
    const g = group();
    const h = 5.5 + r() * 2.5;
    const lean = (r() - 0.5) * 1.6;
    g.add(beads([[0, 0, 0], [lean * 0.3, h * 0.5, 0], [lean, h, 0]], 0.34, 0.2, 16, [toon(0x8a4b22), toon(0x6d3820)]));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + r();
      const f = cone(0.42, 3, [0x127a55, 0x1f9a4e][i % 2], lean + cos(a) * 1.25, h - 0.05, sin(a) * 1.25, 4);
      f.scale.z = 0.25;
      f.rotation.order = 'YXZ';
      f.rotation.set(0, -a, -PI / 2 - 0.35);
      g.add(f);
    }
    return g;
  },
  pine(r) {
    const g = group();
    const k = 0.8 + r() * 0.6;
    g.add(cyl(0.2, 0.26, 1, 0x6d3820, 0, 0.5, 0, 8));
    [[1.6, 2.2, 1.9], [1.25, 1.9, 3.2], [0.85, 1.6, 4.4]].forEach(([w, h, y]) => g.add(cone(w, h, 0x2d7a78, 0, y, 0, 9), cone(w * 0.62, h * 0.5, 0xffffff, 0, y + h * 0.27, 0, 9)));
    g.scale.setScalar(k);
    return g;
  },
  dead(r) {
    const g = group();
    const grow = (a, len, w, ang, d) => {
      const b = [a[0] + sin(ang) * len, a[1] + cos(ang) * len, a[2] + (r() - 0.5) * 0.6];
      g.add(rod(a, b, w, 0x061413));
      if (d) for (let i = 0; i < 2; i++) grow(b, len * (0.6 + r() * 0.15), w * 0.62, ang + (i ? 1 : -1) * (0.35 + r() * 0.5), d - 1);
    };
    grow([0, 0, 0], 2.6, 0.26, (r() - 0.5) * 0.25, 4);
    return g;
  },
};

/* yields the roadside one stop at a time, left to right */
export function* scenery(stops, gap) {
  const r = rng(2026);
  for (const [n, s] of stops.entries()) {
    const look = LOOKS[s.id] || PLAIN;
    const g = group();
    for (let i = 0; i < 15; i++) {
      const dx = (r() - 0.5) * gap;
      const z = i < 6 ? -8.5 - r() * 4 : -18 - r() * 26;
      const inScene = abs(dx - 9) < (z > -14 ? 18 : 23);
      if (inScene || (s.id === 'visarjan' && dx > -28)) continue;
      const t = TREES[look.trees](r);
      t.position.set(s.x + dx, 0, z);
      t.rotation.y = r() * 6;
      t.scale.multiplyScalar(1.05 + r() * 0.5);
      g.add(t);
    }
    // verge
    for (let i = 0; i < 44; i++) {
      const x = s.x + (r() - 0.5) * gap;
      const z = i % 3 ? 5.4 + r() * 8 : -5 - r() * 2;
      if (s.id === 'mankiraat' || s.id === 'hazard') {
        const m = mesh(new T.DodecahedronGeometry(0.16 + r() * 0.34), s.id === 'hazard' ? 0xffffff : 0x1d4a44, x, 0.1, z);
        g.add(m);
      } else {
        const c = [C.marigold, C.rani, C.cream, 0xff7a00][floor(r() * 4)];
        g.add(cone(0.24, 0.5, look.night > 0.5 ? 0x25306e : 0x1f8f4e, x, 0.25, z, 5), ball(0.17, c, x, 0.55, z));
      }
    }
    // electricity poles between stops
    if (n) {
      const px = s.x - gap / 2;
      g.add(cyl(0.13, 0.18, 8.5, 0x4b3560, px, 4.25, -6.6, 8), box(0.14, 0.14, 2.6, 0x4b3560, px, 7.9, -6.6));
    }
    yield bake(g);
  }
}

export function cow(color, patch) {
  const g = moving(0, 0, 0);
  const b = group();
  b.add(ball(0.95, color, 0, 1.55, 0, 1.45, 0.86, 0.8), ball(0.46, color, 0.75, 2.3, 0), ball(0.5, patch, -0.5, 1.75, 0.38, 1.2, 0.9, 0.75));
  [[0.85, 0.4], [0.85, -0.4], [-0.85, 0.4], [-0.85, -0.4]].forEach(([x, z]) => b.add(cyl(0.15, 0.13, 1.1, color, x, 0.6, z, 8), cyl(0.16, 0.16, 0.2, C.ink, x, 0.1, z, 8)));
  b.add(rod([0.9, 2.0, 0], [1.6, 2.6, 0], 0.38, color));
  b.add(ball(0.42, color, 1.75, 2.72, 0, 1.25, 0.95, 0.9), ball(0.28, 0xffb7a8, 2.2, 2.58, 0, 0.9, 0.9, 1.05));
  [1, -1].forEach((d) => {
    b.add(ball(0.06, C.ink, 1.98, 2.86, d * 0.32), ball(0.2, patch, 1.5, 2.8, d * 0.48, 0.5, 0.6, 1.3));
    b.add(beads([[1.58, 3.05, d * 0.2], [1.6, 3.45, d * 0.42], [1.72, 3.8, d * 0.3]], 0.1, 0.035, 9, [toon(C.royal), toon(C.marigold)]));
  });
  b.add(beads([[1.05, 2.9, 0], [1.3, 2.3, 0.45], [1.45, 1.75, 0], [1.3, 2.3, -0.45], [1.05, 2.9, 0]], 0.12, 0.12, 16, [toon(0xff7a00), toon(C.gold)]));
  g.add(bake(b));
  const tail = moving(-1.35, 1.9, 0, cyl(0.05, 0.05, 1.1, color, 0, -0.55, 0, 6), ball(0.14, C.ink, 0, -1.15, 0));
  g.add(tail);
  g.userData.tail = tail;
  return g;
}
