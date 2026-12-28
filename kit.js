/* Toy-box: toon materials, primitive builders, geometry baking and sign painting. */
import * as T from './vendor/three.module.min.js';

export { T };

export const C = {
  ink: 0x1d0f33,
  cream: 0xfff3d6,
  white: 0xffffff,
  marigold: 0xffb40a,
  vermilion: 0xf0371d,
  rani: 0xef2b7c,
  peacock: 0x00a39b,
  royal: 0x2447d8,
  parrot: 0x43b02a,
  gold: 0xffc933,
  steel: 0x9aa0b8,
};

/* deterministic random, so the road looks the same on every visit */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── materials ──────────────────────────────────────── */
const ramp = new T.DataTexture(new Uint8Array([105, 170, 235, 255]), 4, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter;
ramp.needsUpdate = true;

const mats = new Map();
function cached(key, make) {
  if (!mats.has(key)) mats.set(key, make());
  return mats.get(key);
}

export const toon = (color, extra) =>
  extra
    ? new T.MeshToonMaterial({ color, gradientMap: ramp, ...extra })
    : cached('t' + color, () => new T.MeshToonMaterial({ color, gradientMap: ramp }));
export const glow = (color) => cached('g' + color, () => new T.MeshBasicMaterial({ color }));
export const facet = () =>
  cached('facet', () => new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
export const printed = (map, extra) => new T.MeshToonMaterial({ map, gradientMap: ramp, ...extra });

/* ── primitives ─────────────────────────────────────── */
const asMat = (m) => (m && m.isMaterial ? m : toon(m));

export function mesh(geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, asMat(m));
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (rt, rb, h, m, x, y, z, seg = 18) => mesh(new T.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
export const cone = (r, h, m, x, y, z, seg = 18) => mesh(new T.ConeGeometry(r, h, seg), m, x, y, z);
export const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const o = mesh(new T.SphereGeometry(r, 22, 16), m, x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
};
export const ring = (r, tube, m, x, y, z, arc = Math.PI * 2) =>
  mesh(new T.TorusGeometry(r, tube, 10, 40, arc), m, x, y, z);
export function board(w, h, tex, x, y, z, basic) {
  const m = basic ? new T.MeshBasicMaterial({ map: tex, transparent: true }) : printed(tex);
  const o = mesh(new T.PlaneGeometry(w, h), m, x, y, z);
  o.castShadow = false;
  return o;
}
/* side profile in x/y, pushed out along z and centred on it */
export function slab(points, depth, m, bevel = 0.12) {
  const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const g = new T.ExtrudeGeometry(s, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 12,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return mesh(g, m);
}
export function rod(a, b, r, m) {
  const A = new T.Vector3(...a);
  const B = new T.Vector3(...b);
  const o = cyl(r, r, A.distanceTo(B), m, 0, 0, 0, 8);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return o;
}
/* a tapering row of beads along a curve: trunks, arms, garlands */
export function beads(points, r0, r1, n, m) {
  const g = new T.Group();
  const c = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = c.getPoint(t);
    g.add(ball(r0 + (r1 - r0) * t, Array.isArray(m) ? m[i % m.length] : m, p.x, p.y, p.z));
  }
  return g;
}

export function group(x = 0, y = 0, z = 0, ...kids) {
  const g = new T.Group();
  g.position.set(x, y, z);
  if (kids.length) g.add(...kids);
  return g;
}
/* marks a group as animated so bake() leaves it alone */
export function moving(x, y, z, ...kids) {
  const g = group(x, y, z, ...kids);
  g.userData.moving = true;
  return g;
}

/* ── bake: fold every still mesh into one mesh per material ── */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const buckets = new Map();
  const dead = [];
  (function walk(o) {
    if (o !== root && o.userData.moving) return;
    if (o.isMesh && !o.isInstancedMesh && !o.userData.keep) {
      const k = o.material.uuid + o.castShadow + o.receiveShadow;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(o);
      dead.push(o);
    }
    o.children.forEach(walk);
  })(root);

  for (const list of buckets.values()) {
    const names = ['position', 'normal', 'uv'];
    if (list[0].material.vertexColors) names.push('color');
    const parts = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    });
    const out = new T.BufferGeometry();
    for (const n of names) {
      const size = n === 'uv' ? 2 : 3;
      const arr = new Float32Array(parts.reduce((a, g) => a + g.attributes.position.count, 0) * size);
      let at = 0;
      for (const g of parts) {
        if (g.attributes[n]) arr.set(g.attributes[n].array, at);
        at += g.attributes.position.count * size;
      }
      out.setAttribute(n, new T.BufferAttribute(arr, size));
    }
    const m = new T.Mesh(out, list[0].material);
    m.castShadow = list[0].castShadow;
    m.receiveShadow = list[0].receiveShadow;
    root.add(m);
  }
  dead.forEach((o) => o.removeFromParent());
  return root;
}

/* ── sign painting ──────────────────────────────────── */
const hex = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);

let easels = []; // signs painted before the fonts arrived
export function repaint() {
  const signs = easels || [];
  easels = null;
  // one a frame, so the truck never stutters
  const next = () => {
    signs.shift()?.();
    if (signs.length) requestAnimationFrame(next);
  };
  next();
}
export function paint(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  g.save();
  draw(g, w, h);
  const t = new T.CanvasTexture(cv);
  easels?.push(() => {
    g.restore();
    g.save();
    g.clearRect(0, 0, w, h);
    draw(g, w, h);
    t.needsUpdate = true;
  });
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* chunky lettering with an outline and a hard drop shade */
export function letter(g, text, x, y, size, o = {}) {
  const { fill = C.cream, edge = C.ink, drop = C.ink, width = 1e4, font = 'Modak', weight = 400, stroke = 0.1, depth = 0.09 } = o;
  g.save();
  g.textAlign = o.align || 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const set = () => (g.font = `${weight} ${size}px ${font === 'Modak' ? 'Modak' : '"Baloo 2"'}, "Baloo 2", sans-serif`);
  set();
  const w = g.measureText(text).width;
  if (w > width) {
    size *= width / w;
    set();
  }
  y += size * 0.06;
  g.lineWidth = size * stroke;
  if (drop != null) {
    g.fillStyle = g.strokeStyle = hex(drop);
    for (let i = Math.ceil(size * depth); i > 0; i--) {
      if (stroke) g.strokeText(text, x + i, y + i);
      g.fillText(text, x + i, y + i);
    }
  }
  if (stroke) {
    g.strokeStyle = hex(edge);
    g.strokeText(text, x, y);
  }
  g.fillStyle = hex(fill);
  g.fillText(text, x, y);
  g.restore();
}

/* the lozenge border that runs round every painted truck */
export function lozenges(g, x, y, w, h, s, base, a, b) {
  g.save();
  g.fillStyle = hex(base);
  g.fillRect(x, y, w, s);
  g.fillRect(x, y + h - s, w, s);
  g.fillRect(x, y, s, h);
  g.fillRect(x + w - s, y, s, h);
  const gem = (cx, cy, i) => {
    g.fillStyle = hex(i % 2 ? a : b);
    g.beginPath();
    g.moveTo(cx - s * 0.42, cy);
    g.lineTo(cx, cy - s * 0.42);
    g.lineTo(cx + s * 0.42, cy);
    g.lineTo(cx, cy + s * 0.42);
    g.fill();
  };
  const nx = Math.round(w / s);
  const ny = Math.round(h / s);
  for (let i = 0; i < nx; i++) {
    gem(x + ((i + 0.5) * w) / nx, y + s / 2, i);
    gem(x + ((i + 0.5) * w) / nx, y + h - s / 2, i);
  }
  for (let i = 1; i < ny - 1; i++) {
    gem(x + s / 2, y + ((i + 0.5) * h) / ny, i);
    gem(x + w - s / 2, y + ((i + 0.5) * h) / ny, i);
  }
  g.restore();
}

export function lotus(g, x, y, r, outer = C.rani, inner = '#ff9ec4', heart = C.marigold) {
  const petal = (a, len, wide, fill) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(wide, -len * 0.35, wide * 0.8, -len * 0.8, 0, -len);
    g.bezierCurveTo(-wide * 0.8, -len * 0.8, -wide, -len * 0.35, 0, 0);
    g.fillStyle = hex(fill);
    g.fill();
    g.lineWidth = r * 0.045;
    g.strokeStyle = hex(C.ink);
    g.stroke();
    g.restore();
  };
  for (let i = 0; i < 8; i++) petal((i * Math.PI) / 4, r, r * 0.36, outer);
  for (let i = 0; i < 8; i++) petal(((i + 0.5) * Math.PI) / 4, r * 0.72, r * 0.26, inner);
  g.beginPath();
  g.arc(x, y, r * 0.24, 0, 7);
  g.fillStyle = hex(heart);
  g.fill();
  g.stroke();
}

export function peacock(g, x, y, r) {
  g.save();
  g.translate(x, y);
  const tail = [C.peacock, C.parrot, '#0b6fb8'];
  for (let ringNo = 0; ringNo < 3; ringNo++) {
    const len = r * (1 - ringNo * 0.24);
    const n = 13 - ringNo * 2;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * 0.94 + (i / (n - 1)) * Math.PI * 0.88;
      const px = Math.cos(a) * len;
      const py = Math.sin(a) * len;
      g.strokeStyle = hex(tail[ringNo]);
      g.lineWidth = r * 0.075;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(px, py);
      g.stroke();
      [[0.115, tail[ringNo]], [0.075, C.marigold], [0.045, '#14206b']].forEach(([q, c]) => {
        g.beginPath();
        g.arc(px, py, r * q, 0, 7);
        g.fillStyle = hex(c);
        g.fill();
      });
    }
  }
  g.fillStyle = '#1839b7';
  g.beginPath();
  g.ellipse(0, r * 0.06, r * 0.2, r * 0.3, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(0, -r * 0.24, r * 0.085, r * 0.26, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.arc(0, -r * 0.48, r * 0.115, 0, 7);
  g.fill();
  g.fillStyle = hex(C.marigold);
  g.beginPath();
  g.moveTo(r * 0.09, -r * 0.52);
  g.lineTo(r * 0.25, -r * 0.45);
  g.lineTo(r * 0.09, -r * 0.42);
  g.fill();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(r * 0.03, -r * 0.5, r * 0.032, 0, 7);
  g.fill();
  g.restore();
}

export function stripes(w, h, n, a, b, slant = 0.5) {
  return paint(w, h, (g) => {
    g.fillStyle = hex(a);
    g.fillRect(0, 0, w, h);
    g.fillStyle = hex(b);
    const s = w / n;
    for (let i = -1; i <= n; i += 2) {
      g.beginPath();
      g.moveTo(i * s, h);
      g.lineTo((i + 1) * s, h);
      g.lineTo((i + 1 + slant) * s, 0);
      g.lineTo((i + slant) * s, 0);
      g.fill();
    }
  });
}

export { hex };
