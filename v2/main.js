/* The drive: one stop at a time, always clear which side you are on. */
import { T, INK, CREAM, RED, css, ZONES, setZones, toon, flat, mesh, box, group, bake, rng, paint, word } from './kit.js';
import { makeTruck } from './truck.js';
import { makeStop, zoneOf, tree, cow } from './scenes.js';
import { sound, duck } from './music.js';

const { sin, PI, max, min, abs, sign, floor } = Math;
const { clamp, smoothstep: smooth } = T.MathUtils;
const $ = (id) => document.getElementById(id);
const html = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const GAP = 56; // road between two stops
const LEAD = 5; // the camera looks this far past the truck

/* ── the route comes straight from the markup ───────── */
const read = (box) => [...document.querySelectorAll(`.${box} [data-stop]`)];
const apps = read('apps');
const games = read('games');
const stops = [...apps, null, ...games].map((el, i) => {
  const at = i - apps.length;
  const isApp = at < 0;
  if (!el) return { id: 'home', at, x: 0, zone: null };
  return {
    el,
    id: el.dataset.stop,
    at,
    x: at * GAP,
    zone: zoneOf(el.dataset.stop, isApp),
    title: el.querySelector('b').textContent,
    line: el.querySelector('span').textContent,
    href: el.href,
    kind: `${isApp ? 'App' : 'Game'} ${abs(at)} of ${isApp ? apps.length : games.length}`,
    verb: isApp ? 'Open app' : 'Play game',
  };
});
const HOME = stops[apps.length];
const FIRST = stops[0].x;
const LAST = stops[stops.length - 1].x;
$('n-apps').textContent = `${apps.length} to use`;
$('n-games').textContent = `${games.length} to play`;

const canvas = $('world');
let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch {
  // no WebGL: index.html already is a perfectly good list of apps and games
}
if (renderer) start();

async function start() {
  html.classList.add('driving');
  $('stop').hidden = false;
  $('horn').hidden = false;

  const from = stops.find((s) => s.el && '#' + s.id === location.hash) || HOME;
  const early = () => ({ '#apps': stops[apps.length - 1], '#games': stops[apps.length + 1] })[location.hash];
  if (from !== HOME) document.body.style.background = '#' + new T.Color(ZONES[from.zone].sky).getHexString();

  const glyphs = 'AZaz₹हल्लाबोल!तत्कालपों';
  await Promise.race([
    Promise.all([document.fonts.load('80px Modak', glyphs), document.fonts.load('800 80px "Baloo 2"', glyphs)]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 1, 400);

  /* white light, tuned so a lit face is exactly its painted colour */
  const sun = new T.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 32, bottom: -14, near: 1, far: 110 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  scene.add(new T.AmbientLight(0xffffff, 1.14), sun, sun.target);

  /* ── a stage set: sky, hills, ground, road ────────── */
  const wide = LAST - FIRST + 300;
  const mid = (LAST + FIRST) / 2;
  const still = (o) => {
    o.castShadow = false;
    scene.add(o);
    return o;
  };
  const sky = still(mesh(new T.PlaneGeometry(400, 200), flat('sky', { depthWrite: false }), 0, 40, -120));
  sky.renderOrder = -5;
  const ground = still(mesh(new T.PlaneGeometry(wide, 200), 'ground', mid, 0, -20));
  ground.rotation.x = -PI / 2;
  const ridge = new T.PlaneGeometry(wide, 1, 200, 1);
  const rp = ridge.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i);
    rp.setY(i, rp.getY(i) > 0 ? 6.5 + 3 * sin(x * 0.045 + 1) + 1.6 * sin(x * 0.11 + 2) : -2);
  }
  still(mesh(ridge, flat('hill'), mid, 0, -84));
  const road = still(box(wide, 0.06, 8.4, INK, mid, 0.02, 0.4));
  road.receiveShadow = false;
  const dashes = group();
  for (let x = FIRST - 60; x < LAST + 60; x += 9) dashes.add(box(4, 0.02, 0.24, flat(CREAM), x, 0.07, 0.4));
  scene.add(bake(dashes));

  const r = rng(12);
  const trees = group();
  stops.slice(0, -1).forEach((s) => {
    // only in the stretch between two stops, never behind the words
    [25, 29.5].forEach((dx) => {
      const t = tree(1 + r() * 0.5);
      t.position.set(s.x + dx + r() * 2, 0, -9 - r() * 6);
      trees.add(t);
    });
  });
  scene.add(bake(trees));

  stops.forEach((s) => {
    s.scene = makeStop(s.id, s.title);
    s.hit = new T.Box3();
    scene.add(s.scene.group);
  });

  // a cow on the road, because it is an Indian road
  const herd = [27, 27 + GAP * 3]
    .filter((x) => x < LAST)
    .map((x, i) => {
      const g = cow();
      g.position.set(x, 0, 0.6);
      g.rotation.y = i ? 2.7 : 0.5;
      scene.add(g);
      return { g, x, side: 0, hop: 0 };
    });

  const truck = makeTruck();
  scene.add(truck.root);

  /* ── the horn ─────────────────────────────────────── */
  const pom = paint(512, 230, null, (g, w, h) => {
    g.lineJoin = 'round';
    g.font = '170px Modak, "Baloo 2", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 34;
    g.strokeStyle = css(INK);
    g.strokeText('पों पों', w / 2, h / 2 + 10);
    word(g, 'पों पों', w / 2, h / 2, 170, CREAM);
  });
  const shout = new T.Sprite(new T.SpriteMaterial({ map: pom, transparent: true, depthTest: false }));
  shout.renderOrder = 9;
  shout.visible = false;
  scene.add(shout);

  let clock = 0;
  let honkAt = -99;
  const honk = () => {
    honkAt = clock;
    truck.kick(2.2);
    $('horn').classList.add('is-honking');
    setTimeout(() => $('horn').classList.remove('is-honking'), 240);
    const audio = sound();
    if (!audio) return;
    duck();
    const out = audio.createGain();
    const tone = audio.createBiquadFilter();
    tone.type = 'bandpass';
    tone.frequency.value = 1250;
    tone.Q.value = 0.7;
    out.gain.value = 0.16;
    tone.connect(out).connect(audio.destination);
    [[0, 0.11, 523], [0.13, 0.11, 659], [0.26, 0.11, 784], [0.39, 0.13, 659], [0.55, 0.5, 784]].forEach(([at, len, f]) => {
      const t0 = audio.currentTime + at;
      const env = audio.createGain();
      env.gain.setValueAtTime(0, t0);
      env.gain.linearRampToValueAtTime(0.5, t0 + 0.012);
      env.gain.setValueAtTime(0.5, t0 + len - 0.03);
      env.gain.linearRampToValueAtTime(0, t0 + len);
      env.connect(tone);
      [1, 1.26, 2.01].forEach((k) => {
        const o = audio.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f * k;
        o.connect(env);
        o.start(t0);
        o.stop(t0 + len + 0.02);
      });
    });
  };
  $('horn').addEventListener('click', honk);

  /* ── words ────────────────────────────────────────── */
  let shown;
  const show = (s) => {
    if (shown === s) return;
    shown = s;
    $('home').classList.toggle('is-away', s !== HOME);
    $('stop').classList.toggle('is-away', !s || s === HOME);
    if (!s || s === HOME) return;
    $('kind').textContent = s.kind;
    $('title').textContent = s.title;
    $('title').classList.toggle('is-long', s.title.length > 18);
    $('line').textContent = s.line;
    $('go').textContent = s.verb;
    $('go').href = s.href;
    $('go').setAttribute('aria-label', `${s.verb}: ${s.title}`);
    [['prev', -1], ['next', 1]].forEach(([id, d]) => {
      const to = stops[stops.indexOf(s) + d];
      $(id).disabled = !to;
      $(id).setAttribute('aria-label', to ? `Go to ${to.title || 'the start'}` : 'End of the road');
    });
  };

  /* ── driving: every input means "go to that stop" ─── */
  let x = from.x;
  let v = 0;
  let target = from;
  const driveTo = (s) => {
    if (!s) return;
    target = s;
    if (calm) x = s.x;
    [...apps, ...games].forEach((a) => a.removeAttribute('aria-current'));
    html.classList.toggle('is-home', s === HOME);
    history.replaceState(null, '', s.el ? '#' + s.id : location.pathname + location.search);
    if (s.el) {
      s.el.setAttribute('aria-current', 'location');
      const map = $('map');
      const a = s.el.getBoundingClientRect();
      map.scrollBy({ left: a.left + a.width / 2 - innerWidth / 2, behavior: calm ? 'auto' : 'smooth' });
    }
  };
  const step = (d) => driveTo(stops[clamp(stops.indexOf(target) + d, 0, stops.length - 1)]);
  const plain = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button);
  const link = (el, act) =>
    el.addEventListener('click', (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      act();
    });
  stops.forEach((s) => s.el && link(s.el, () => driveTo(s)));
  link($('to-apps'), () => driveTo(stops[apps.length - 1]));
  link($('to-games'), () => driveTo(stops[apps.length + 1]));
  link($('brand'), () => driveTo(HOME));
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const on = e.target.closest('a,button');
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      if (!e.repeat) step(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === 'Home') driveTo(HOME);
    else if (e.key === 'h' || (e.key === ' ' && !on)) {
      e.preventDefault();
      if (!e.repeat) honk();
    } else if (e.key === 'Enter' && !on && target.href && shown === target) location.href = target.href;
  });

  // one scroll gesture, one stop
  let pushed = 0;
  let lastWheel = 0;
  let spent = false;
  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const nowMs = performance.now();
      if (nowMs - lastWheel > 160) {
        pushed = 0;
        spent = false;
      }
      lastWheel = nowMs;
      pushed += (abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1);
      if (!spent && abs(pushed) > 36) {
        spent = true;
        step(sign(pushed));
      }
    },
    { passive: false }
  );

  const ray = new T.Raycaster();
  const mouse = new T.Vector2();
  const look = new T.Vector2();
  const truckBox = new T.Box3();
  const spot = new T.Vector3();
  const pick = (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(mouse, camera);
    truckBox.min.set(x - 6, 0, -2);
    truckBox.max.set(x + 6, 6.6, 2);
    if (ray.ray.intersectBox(truckBox, spot)) return honk;
    if (shown === HOME) return () => step(mouse.x < 0 ? -1 : 1);
    if (shown?.href && ray.ray.intersectBox(shown.hit, spot)) return () => (location.href = shown.href);
    return null;
  };
  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') look.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    if (e.target === canvas && !down) canvas.classList.toggle('is-link', !!pick(e));
  });
  addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    down = null;
    if (abs(dx) > 36 && abs(dx) > abs(dy)) step(-sign(dx));
    else if (abs(dx) < 8 && abs(dy) < 8) pick(e)?.();
  });
  addEventListener('pointercancel', () => (down = null));

  /* ── framing ──────────────────────────────────────── */
  let dist = 44;
  let lift = 8;
  let ratio = min(devicePixelRatio || 1, 2);
  const frame = () => {
    const w = innerWidth;
    const h = innerHeight;
    const asp = w / h;
    camera.aspect = asp;
    const tan = Math.tan((camera.fov * PI) / 360);
    dist = clamp(24 / (2 * tan * asp), 43, 104);
    // tilt so the near side of the road always rests just above the map
    const kerbAt = -1 + (2 * ($('map').offsetHeight + (h < 520 ? 14 : 30))) / h;
    lift = 5.6 + Math.tan(-Math.atan(5.6 / (dist - 5)) - Math.atan(kerbAt * tan)) * dist;
    const aside = asp > 1.35 ? 11.3 : 8.6;
    stops.forEach((s) => {
      const at = s.x + (s.scene.centred ? 0 : aside);
      s.scene.group.position.x = at;
      s.scene.place?.(at);
      s.hit.min.set(at - 7, 0, -24);
      s.hit.max.set(at + 11, 13, -3.5);
    });
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', frame);
  frame();

  /* which zones are on screen, and where is the border? */
  const borders = () => {
    const f = clamp((x - FIRST) / GAP, 0, stops.length - 1);
    const i = min(floor(f), stops.length - 2);
    const k = smooth(f - i, 0.12, 0.88);
    const [a, b] = [stops[i], stops[i + 1]];
    let left = a.zone;
    let right = b.zone;
    let at = 1 - k; // the next zone wipes in from the right
    if (a === HOME) {
      left = 'apps'; // home is exactly half and half
      at = 0.5 - k * 0.5;
    } else if (b === HOME) {
      right = 'games';
      at = 1 - k * 0.5;
    }
    setZones(left, right, at * canvas.width);
    const under = (p) => (p < at ? left : right);
    const pad = 0.12;
    html.style.setProperty('--on-left', ZONES[under(pad)].text);
    html.style.setProperty('--on-right', ZONES[under(1 - pad)].text);
    const truckAt = 0.5 - lead() / (2 * dist * Math.tan(PI / 12) * camera.aspect);
    return ZONES[under(truckAt)].dark;
  };
  const lead = () => LEAD * smooth(abs(x), 0, GAP * 0.7); // the truck sits dead centre at home

  let camX = x + lead();
  let night = 0;
  let lastTime = 0;
  let slow = 0;

  const tick = (ms) => {
    const raw = ms - lastTime;
    const dt = clamp(raw / 1000, 0.001, 0.05);
    lastTime = ms;
    clock += dt;
    const t = calm ? 0.55 : clock;
    const wdt = calm ? 0 : dt;

    const gap = target.x - x;
    const top = max(34, abs(gap) * 1.2);
    v += (clamp(gap * 2.7, -top, top) - v) * (1 - Math.exp(-4.6 * dt));
    if (abs(gap) < 0.02 && abs(v) < 0.05) {
      x = target.x;
      v = 0;
    }
    x += v * dt;
    // drives the way it is going, then turns to face what it came for
    if (abs(v) > 7) truck.dir = sign(v);
    else if (abs(gap) < 5) truck.dir = 1;
    show(abs(gap) < 11 ? target : null);

    const since = clock - honkAt;
    night += (borders() - night) * (1 - Math.exp(-8 * dt));
    truck.update(dt, x, v, night, t);
    stops.forEach((s) => {
      const off = abs(s.x - x);
      // a pop-up book: only the page you are on stands up
      const up = calm ? +(off < 28) : 1 - smooth(off, 13, 33);
      const g = s.scene.group;
      g.visible = up > 0.001;
      if (!g.visible) return;
      g.scale.set(0.7 + 0.3 * up, up + sin(up * PI) * 0.12, 1);
      s.scene.tick(t, wdt, since, off);
    });
    herd.forEach((c, i) => {
      // cows own the road. they move when they feel like it, or when you honk
      const d = abs(c.x - x);
      if (!c.side && (d < 17 || (since < 0.1 && d < 45))) c.side = 0.01;
      if (c.side) c.side = min(1, c.side + dt * 2.2);
      if (since < 0.1 && d < 45) c.hop = 1;
      c.hop = max(0, c.hop - dt * 2);
      c.g.position.z = 0.6 - 7.4 * c.side;
      c.g.position.y = sin(c.side * PI) * 2.4 + sin(c.hop * PI) * 1.4;
      c.g.userData.tail.rotation.x = sin(t * 3 + i) * 0.7;
    });
    shout.visible = since < 1;
    if (shout.visible) {
      const k = min(1, since * 5) * Math.sqrt(dist / 43);
      shout.position.set(x + (truck.dir > 0 ? 6.6 : -5), 7.6 + since * 1.4, 3);
      shout.scale.set(6.6 * k, 2.96 * k, 1);
      shout.material.opacity = 1 - smooth(since, 0.65, 1);
    }

    camX += (x + lead() - camX) * (1 - Math.exp(-7 * dt));
    const lx = calm ? 0 : look.x;
    const ly = calm ? 0 : look.y;
    const cam = camera.position;
    cam.x += (camX + lx * 3 - cam.x) * (clock < 0.1 ? 1 : 1 - Math.exp(-9 * dt));
    cam.y += (5.6 - ly * 1.6 - cam.y) * (clock < 0.1 ? 1 : 1 - Math.exp(-5 * dt));
    cam.z = dist;
    camera.lookAt(camX + lx, lift, 0);
    sky.position.x = cam.x;
    sun.position.set(camX - 14, 30, 26);
    sun.target.position.set(camX, 0, -6);
    renderer.render(scene, camera);

    // struggling machine? soften the picture rather than drop frames
    slow = raw > 40 && raw < 500 ? slow + 1 : max(0, slow - 0.5);
    if (slow > 40 && ratio > 1.2) {
      ratio = max(1.2, ratio - 0.4);
      slow = 0;
      frame();
    }
  };

  camera.position.set(camX, 5.6, dist);
  const wish = early();
  show(from);
  driveTo(from);
  borders();
  await renderer.compileAsync(scene, camera).catch(() => {});
  lastTime = performance.now();
  renderer.setAnimationLoop(tick);
  requestAnimationFrame(() => html.classList.add('is-ready'));
  // someone was quicker than the loading: honour the button they pressed
  if (wish || early()) driveTo(wish || early());

  // one handle for tests and the curious
  window.highway = { driveTo: (id) => driveTo(stops.find((s) => s.id === id)), honk, info: renderer.info, get at() { return { x, v, target: target.id, shown: shown?.id }; } };
}
