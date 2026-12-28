/*
  Toy-box: the zones, tone materials, primitive builders, baking and sign painting.

  The world is painted in tones, not colours. A tone ('sky', 'mid', 'lo'...) looks up
  its colour in whichever zone it is standing in, and the border between two zones is
  one clean vertical line on the screen that wipes across as you drive.
*/
import * as T from '../vendor/three.module.min.js';

export { T };

export const INK = 0x1d0f33;
export const CREAM = 0xfff3d6;
export const RED = 0xe3290f;

export const ZONES = {
  apps: {
    sky: 0x0b7f77, disc: 0x17968d, hill: 0x09716a, ground: 0x07625c, lo: 0x04413d, mid: 0x2fa59b, hi: 0xa6e0d8,
    text: '#fff3d6', dark: 0,
  },
  games: {
    sky: 0xffb90f, disc: 0xffd05a, hill: 0xf5a800, ground: 0xeb9a00, lo: 0x9c5600, mid: 0xcf7d00, hi: 0xffe5a8,
    text: '#1d0f33', dark: 0,
  },
  night: {
    sky: 0x1d0f33, disc: 0xfff3d6, hill: 0x291845, ground: 0x342055, lo: 0x120823, mid: 0x5a4386, hi: 0x9c88c9,
    text: '#fff3d6', dark: 1,
  },
};

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── tones ──────────────────────────────────────────── */
const edge = { value: 0 }; // border position, in drawing-buffer pixels
const pairs = {};
for (const k of ['sky', 'disc', 'hill', 'ground', 'lo', 'mid', 'hi'])
  pairs[k] = { a: { value: new T.Color(ZONES.apps[k]) }, b: { value: new T.Color(ZONES.games[k]) } };

export function setZones(left, right, px) {
  edge.value = px;
  for (const k in pairs) {
    pairs[k].a.value.set(ZONES[left][k]);
    pairs[k].b.value.set(ZONES[right][k]);
  }
}

function toned(mat, name) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.zoneA = pairs[name].a;
    s.uniforms.zoneB = pairs[name].b;
    s.uniforms.zoneEdge = edge;
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform vec3 zoneA;uniform vec3 zoneB;uniform float zoneEdge;\nvoid main() {')
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=gl_FragCoord.x<zoneEdge?zoneA:zoneB;');
  };
  mat.customProgramCacheKey = () => 'toned';
  return mat;
}

const ramp = new T.DataTexture(new Uint8Array([90, 160, 235, 255]), 4, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter;
ramp.needsUpdate = true;

const mats = new Map();
const cached = (key, make) => {
  if (!mats.has(key)) mats.set(key, make());
  return mats.get(key);
};
/* a tone name, or one of the constants INK / CREAM / RED */
export const toon = (c, extra = {}) =>
  cached('t' + c + JSON.stringify(extra), () => {
    const m = new T.MeshToonMaterial({ gradientMap: ramp, ...extra });
    if (typeof c === 'string') return toned(m, c);
    m.color.set(c);
    return m;
  });
/* same, without light */
export const flat = (c, extra = {}) =>
  cached('f' + c + JSON.stringify(extra), () => {
    const m = new T.MeshBasicMaterial(extra);
    if (typeof c === 'string') return toned(m, c);
    m.color.set(c);
    return m;
  });
export const printed = (map) => new T.MeshToonMaterial({ map, gradientMap: ramp });

/* ── primitives ─────────────────────────────────────── */
export function mesh(geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m && m.isMaterial ? m : toon(m));
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (rt, rb, h, m, x, y, z, seg = 20) => mesh(new T.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
export const cone = (r, h, m, x, y, z, seg = 20) => mesh(new T.ConeGeometry(r, h, seg), m, x, y, z);
export const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const o = mesh(new T.SphereGeometry(r, 24, 16), m, x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
};
export const ring = (r, tube, m, x, y, z, arc = Math.PI * 2) => mesh(new T.TorusGeometry(r, tube, 10, 44, arc), m, x, y, z);
export function board(w, h, tex, x, y, z) {
  const o = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true }), x, y, z);
  o.castShadow = o.receiveShadow = false;
  return o;
}
export function slab(points, depth, m, bevel = 0.1) {
  const g = new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return mesh(g, m);
}
export function rod(a, b, r, m) {
  const A = new T.Vector3(...a);
  const B = new T.Vector3(...b);
  const o = cyl(r, r, A.distanceTo(B), m, 0, 0, 0, 8);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize());
  return o;
}
export function beads(points, r0, r1, n, m) {
  const g = new T.Group();
  const c = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  for (let i = 0; i < n; i++) {
    const p = c.getPoint(i / (n - 1));
    g.add(ball(r0 + ((r1 - r0) * i) / (n - 1), Array.isArray(m) ? m[i % m.length] : m, p.x, p.y, p.z));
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
  (function walk(o) {
    if (o !== root && o.userData.moving) return;
    if (o.isMesh) {
      const k = o.material.uuid + o.castShadow + o.receiveShadow;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(o);
    }
    o.children.forEach(walk);
  })(root);
  for (const list of buckets.values()) {
    const parts = list.map((o) =>
      (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    );
    const out = new T.BufferGeometry();
    for (const [n, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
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
    list.forEach((o) => o.removeFromParent());
    root.add(m);
  }
  return root;
}

/* ── sign painting: ink and cream only ──────────────── */
export const css = (c) => '#' + c.toString(16).padStart(6, '0');

export function paint(w, h, bg, draw) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  if (bg != null) {
    g.fillStyle = css(bg);
    g.fillRect(0, 0, w, h);
  }
  draw(g, w, h);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function word(g, text, x, y, size, fill, width = 1e4, plain = false) {
  const set = () => (g.font = plain ? `800 ${size}px "Baloo 2", sans-serif` : `${size}px Modak, "Baloo 2", sans-serif`);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  set();
  const w = g.measureText(text).width;
  if (w > width) {
    size *= width / w;
    set();
  }
  g.fillStyle = css(fill);
  g.fillText(text, x, y + size * 0.06);
}
