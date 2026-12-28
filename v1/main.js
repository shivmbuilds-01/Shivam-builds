/* Horn OK Please: the drive, the camera, the sky and the sign. */
import { T, C, rng, facet, printed, paint, mesh, stripes } from './kit.js';
import { makeTruck } from './truck.js';
import { LOOKS, PLAIN, makeStop, scenery, cow, trainClip } from './scenes.js';

const { sin, cos, PI, max, min, abs, sign, round, floor } = Math;
const clamp = T.MathUtils.clamp;
const smooth = T.MathUtils.smoothstep;
const $ = (id) => document.getElementById(id);
const html = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const GAP = 60; // distance between two stops
const LEAD = 5; // the camera looks this far ahead of the truck

/* ── the route comes straight from the markup ───────── */
const links = [...document.querySelectorAll('[data-stop]')];
const homeAt = links.findIndex((a) => a.dataset.stop === 'home');
const stops = links.map((a, i) => ({
  el: a,
  id: a.dataset.stop,
  x: (i - homeAt) * GAP,
  title: i === homeAt ? $('title').textContent : a.textContent.trim(),
  line: i === homeAt ? $('line').textContent : a.dataset.line,
  href: i === homeAt ? null : a.href,
  verb: i < homeAt ? 'Open' : 'Play',
  look: LOOKS[a.dataset.stop] || PLAIN,
}));
const FIRST = stops[0].x;
const LAST = stops[stops.length - 1].x;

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
  const route = $('route');
  route.style.setProperty('--grid', `${homeAt}fr 1fr ${stops.length - 1 - homeAt}fr`);

  // sign painting needs the real letters, but never wait long for them
  const glyphs = 'AZaz₹0हल्लाबोल!तत्काल';
  await Promise.race([
    Promise.all([document.fonts.load('80px Modak', glyphs), document.fonts.load('800 80px "Baloo 2"', glyphs)]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new T.Scene();
  scene.fog = new T.Fog(0xffffff, 60, 170);
  const camera = new T.PerspectiveCamera(30, 1, 1, 400);

  /* ── light ────────────────────────────────────────── */
  const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1.4);
  const sun = new T.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 32, bottom: -14, near: 1, far: 110 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  scene.add(hemi, sun, sun.target);

  /* ── sky: gradient, sunburst, sun that becomes a moon ── */
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        top: { value: new T.Color() }, bot: { value: new T.Color() }, orb: { value: new T.Color() },
        at: { value: new T.Vector2() }, hz: { value: 0.4 }, asp: { value: 1 }, rays: { value: 0 }, night: { value: 0 }, t: { value: 0 }, size: { value: 0.1 },
      },
      vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `
        uniform vec3 top,bot,orb;uniform vec2 at;uniform float hz,asp,rays,night,t,size;varying vec2 u;
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
        void main(){
          float k=clamp((u.y-hz)/(1.-hz),0.,1.);
          vec3 c=mix(bot,top,pow(k,.82));
          vec2 d=(u-at)*vec2(asp,1.);float r=length(d);
          float a=atan(d.y,d.x);
          float w=fwidth(a*16.)+.001;
          float s=smoothstep(-w,w,sin(a*16.+t*.05));
          c=mix(c,orb,s*rays*exp(-r*1.15));
          vec2 g=u*vec2(asp,1.)*46.;vec2 id=floor(g);
          float st=h(id);
          float tw=.6+.4*sin(t*2.+st*90.);
          float star=smoothstep(.09,.03,length(fract(g)-.5-.3*(vec2(h(id+3.),h(id+7.))-.5)))*step(.88,st);
          c=mix(c,vec3(1.),star*tw*night*smoothstep(.1,.4,k));
          float px=fwidth(r)*1.2;
          c=mix(c,orb,.35*smoothstep(size*1.34+px,size*1.34-px,r));
          c=mix(c,orb,smoothstep(size+px,size-px,r));
          float cr=smoothstep(.2,.17,length(d/size-vec2(-.3,.25)))+smoothstep(.3,.27,length(d/size-vec2(.32,-.2)))+smoothstep(.13,.1,length(d/size-vec2(.25,.5)));
          c=mix(c,orb*.72,cr*smoothstep(.8,1.,night));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    })
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  /* ── what does the world look like at x? ──────────── */
  const KEYS = ['top', 'bottom', 'ground', 'hills', 'sun', 'sky', 'orb'];
  const NUMS = ['sunK', 'skyK', 'orbY', 'rays', 'night'];
  stops.forEach((s) => (s.rgb = Object.fromEntries(KEYS.map((k) => [k, new T.Color(s.look[k])]))));
  const now = Object.fromEntries(KEYS.map((k) => [k, new T.Color()]));
  const lookAt = (x, out = now) => {
    const f = clamp((x - FIRST) / GAP, 0, stops.length - 1.0001);
    const i = floor(f);
    const k = smooth(f - i, 0.2, 0.8);
    const [a, b] = [stops[i], stops[i + 1] || stops[i]];
    KEYS.forEach((n) => out[n] && out[n].copy(a.rgb[n]).lerp(b.rgb[n], k));
    NUMS.forEach((n) => (out[n] = a.look[n] + (b.look[n] - a.look[n]) * k));
    return out;
  };

  /* ── ground, far ridges, road ─────────────────────── */
  const wide = LAST - FIRST + 260;
  const mid = (LAST + FIRST) / 2;
  const tinted = (geo, key, shade = 1) => {
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    const tmp = { [key]: new T.Color() };
    for (let i = 0; i < p.count; i++) lookAt(p.getX(i) + mid, tmp)[key].clone().multiplyScalar(shade).toArray(col, i * 3);
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    return geo;
  };
  const flat = new T.PlaneGeometry(wide, 210, 160, 1);
  flat.rotateX(-PI / 2);
  const ground = new T.Mesh(tinted(flat, 'ground'), new T.MeshLambertMaterial({ vertexColors: true }));
  ground.position.set(mid, 0, -25);
  ground.receiveShadow = true;
  scene.add(ground);
  [[-74, 9, 4, 1], [-100, 16, 9, 0.88]].forEach(([z, h, seed, shade]) => {
    const r = rng(seed);
    const o = [r() * 9, r() * 9, r() * 9];
    const geo = new T.PlaneGeometry(wide, 1, 260, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = h * (0.62 + 0.3 * sin(x * 0.045 + o[0]) + 0.2 * sin(x * 0.11 + o[1]) + 0.08 * sin(x * 0.31 + o[2]));
      p.setY(i, p.getY(i) > 0 ? y : -2);
    }
    const m = new T.Mesh(tinted(geo, 'hills', shade), new T.MeshBasicMaterial({ vertexColors: true }));
    m.position.set(mid, 0, z);
    scene.add(m);
  });

  const tar = paint(512, 256, (g, w, h) => {
    g.fillStyle = '#43305c';
    g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = r() > 0.5 ? '#4c3868' : '#3b2952';
      g.fillRect(r() * w, r() * h, 3 + r() * 5, 2);
    }
    g.fillStyle = '#fff3d6';
    g.fillRect(0, 12, w, 7);
    g.fillRect(0, h - 19, w, 7);
    g.fillRect(90, h / 2 - 5, 250, 10);
  });
  tar.wrapS = T.RepeatWrapping;
  tar.repeat.x = wide / 12;
  const road = mesh(new T.PlaneGeometry(wide, 8.4), printed(tar), mid, 0.03, 0.4);
  road.rotation.x = -PI / 2;
  road.castShadow = false;
  const kerbArt = stripes(256, 32, 2, C.ink, C.marigold, 0);
  kerbArt.wrapS = T.RepeatWrapping;
  kerbArt.repeat.x = wide / 3;
  const kerb = (z) => mesh(new T.BoxGeometry(wide, 0.34, 0.42), printed(kerbArt), mid, 0.17, z);
  scene.add(road, kerb(-4), kerb(4.8));
  scene.add(scenery(stops, GAP));

  /* ── landmarks ────────────────────────────────────── */
  stops.forEach((s) => {
    s.scene = makeStop(s.id, s.title);
    scene.add(s.scene.group);
    s.hit = new T.Box3();
  });

  const herd = [
    [-31, 1.1, 0xfff3e2, 0x9a5b3a], [29, 0.2, 0xfff8ee, 0x3a2a44], [89, -6.2, 0xe9c9a4, 0x7a4420], [92.5, -7, 0xfff3e2, 0x3a2a44], [149, 1.2, 0xfff8ee, 0x9a5b3a], [213, 0.4, 0xe9c9a4, 0x3a2a44],
  ]
    .filter(([x]) => x > FIRST && x < LAST)
    .map(([x, z, a, b], i) => {
      const g = cow(a, b);
      g.position.set(x, 0, z);
      g.rotation.y = [2.5, 0.5, 0.3, 2.8, -0.5, 2.7][i];
      scene.add(g);
      return { g, x, z, on: abs(z) < 4, side: 0, hop: 0 };
    });

  const truck = makeTruck();
  scene.add(truck.root);

  /* ── the horn ─────────────────────────────────────── */
  const pom = paint(512, 256, (g, w, h) => {
    g.font = '170px Modak, "Baloo 2", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 26;
    g.strokeStyle = '#1d0f33';
    g.strokeText('पों पों', w / 2, h / 2 + 12);
    g.fillStyle = '#ffd23e';
    g.fillText('पों पों', w / 2, h / 2 + 12);
  });
  const shout = new T.Sprite(new T.SpriteMaterial({ map: pom, transparent: true, depthTest: false, fog: false }));
  shout.renderOrder = 9;
  shout.visible = false;
  scene.add(shout);

  let audio;
  let honkAt = -99;
  const honk = () => {
    honkAt = clock;
    truck.kick(2.2);
    $('horn').classList.add('is-honking');
    setTimeout(() => $('horn').classList.remove('is-honking'), 240);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio ||= new Ctx();
    audio.resume();
    const out = audio.createGain();
    const tone = audio.createBiquadFilter();
    tone.type = 'bandpass';
    tone.frequency.value = 1250;
    tone.Q.value = 0.7;
    out.gain.value = 0.16;
    tone.connect(out).connect(audio.destination);
    // the musical pressure horn every highway knows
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
  $('horn').hidden = false;
  $('horn').addEventListener('click', honk);

  /* ── the sign ─────────────────────────────────────── */
  const signEl = $('sign');
  const title = $('title');
  const go = $('go');
  let shown = null;
  const hang = (s) => {
    if (shown === s) return;
    shown = s;
    if (!s) {
      signEl.classList.add('is-away');
      return;
    }
    const c = s.look.sign;
    html.style.setProperty('--fill', c.fill);
    html.style.setProperty('--edge', c.edge);
    html.style.setProperty('--drop', c.drop);
    html.style.setProperty('--line', c.line);
    html.style.setProperty('--halo', c.halo || c.edge);
    title.classList.toggle('is-long', s.title.length > 20);
    title.setAttribute('aria-label', s.title);
    title.replaceChildren();
    let n = 0;
    s.title.split(' ').forEach((word, i) => {
      if (i) title.append(' ');
      const w = document.createElement('span');
      w.className = 'word';
      w.ariaHidden = 'true';
      // "₹1,999" and friends stay whole; everything else drops in letter by letter
      for (const ch of word) {
        const e = document.createElement('span');
        e.className = 'ch';
        e.textContent = ch;
        e.style.setProperty('--i', n++);
        e.style.setProperty('--r', `${((n * 37) % 40) - 20}deg`);
        w.append(e);
      }
      title.append(w);
    });
    $('line').textContent = s.line;
    go.hidden = !s.href;
    if (s.href) {
      go.href = s.href;
      go.textContent = s.verb;
      go.setAttribute('aria-label', `${s.verb} ${s.title}`);
    }
    signEl.classList.remove('is-away');
  };

  let here = null;
  const arrive = (s) => {
    if (here === s) return;
    here = s;
    links.forEach((a) => a.removeAttribute('aria-current'));
    if (!s) return;
    s.el.setAttribute('aria-current', 'location');
    history.replaceState(null, '', s.href ? '#' + s.id : location.pathname);
    if (s.scene.token) truck.load(stops.filter((q) => q.href).indexOf(s), s.scene.token());
  };

  /* ── driving ──────────────────────────────────────── */
  const from = stops.find((s) => '#' + s.id === location.hash) || stops[homeAt];
  let x = from.x;
  let v = 0;
  let target = from;
  let clock = 0;
  let idle = 9;
  let turning = 1;
  const keys = new Set();

  const driveTo = (s) => {
    if (!s) return;
    target = s;
    if (calm) {
      x = s.x;
      v = 0;
    }
  };
  const nudge = (dv) => {
    target = null;
    idle = 0;
    v = clamp(v + dv, -46, 46);
  };
  const step = (d) => {
    const i = stops.indexOf(target || here || stops[homeAt]);
    driveTo(stops[clamp(i + d, 0, stops.length - 1)]);
  };

  links.forEach((a, i) =>
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      // already parked there? then the stone is a normal link
      if (here === stops[i] && stops[i].href) return;
      e.preventDefault();
      driveTo(stops[i]);
    })
  );
  $('apps').addEventListener('click', () => driveTo(stops[homeAt - 1]));
  $('games').addEventListener('click', () => driveTo(stops[homeAt + 1]));

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const d = { arrowright: 1, d: 1, arrowleft: -1, a: -1 }[k];
    if (d) {
      e.preventDefault();
      if (calm) return e.repeat || step(d);
      keys.add(d);
      target = null;
    } else if (k === 'home') driveTo(stops[homeAt]);
    else if (k === ' ' || k === 'h') {
      if (k === ' ' && e.target.closest('button')) return;
      e.preventDefault();
      if (!e.repeat) honk();
    } else if (k === 'enter' && !e.target.closest('a,button') && here?.href) location.href = here.href;
  });
  addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    keys.delete({ arrowright: 1, d: 1, arrowleft: -1, a: -1 }[k]);
  });
  addEventListener('blur', () => keys.clear());

  let wheelLock = 0;
  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const d = (abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1);
      if (calm) {
        if (clock > wheelLock && abs(d) > 8) {
          wheelLock = clock + 0.6;
          step(sign(d));
        }
        return;
      }
      nudge(clamp(d, -120, 120) * 0.075);
    },
    { passive: false }
  );

  const ray = new T.Raycaster();
  const mouse = new T.Vector2();
  const look = new T.Vector2();
  const truckBox = new T.Box3();
  const hitPoint = new T.Vector3();
  const pick = (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(mouse, camera);
    truckBox.min.set(x - 6, 0, -2);
    truckBox.max.set(x + 6, 6.6, 2);
    if (ray.ray.intersectBox(truckBox, hitPoint)) return 'truck';
    if (here?.id === 'home' && ray.ray.intersectBox(here.hit, hitPoint) && hitPoint.y > 4.6) return hitPoint.x < x + aside ? 'apps' : 'games';
    if (here?.href && ray.ray.intersectBox(here.hit, hitPoint)) return 'stop';
    return null;
  };
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') look.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    if (!drag) {
      canvas.classList.toggle('is-link', !!pick(e));
      return;
    }
    const dx = e.clientX - drag.last;
    drag.last = e.clientX;
    drag.moved += abs(dx);
    if (drag.moved > 6) {
      canvas.classList.add('is-dragging');
      if (!calm) nudge(-dx * clamp(190 / innerWidth, 0.12, 0.42));
    }
  });
  const drop = (e) => {
    if (!drag) return;
    const { moved } = drag;
    const dx = e.clientX - drag.x;
    drag = null;
    canvas.classList.remove('is-dragging');
    if (e.type === 'pointercancel') return;
    if (moved > 6) {
      if (calm && abs(dx) > 30) step(-sign(dx));
      return;
    }
    const what = pick(e);
    if (what === 'truck') honk();
    else if (what === 'apps') driveTo(stops[homeAt - 1]);
    else if (what === 'games') driveTo(stops[homeAt + 1]);
    else if (what === 'stop') location.href = here.href;
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);

  /* ── framing: always fit truck and landmark ───────── */
  let dist = 44;
  let lift = 8;
  let aside = 11; // how far past the truck a landmark stands
  let ratio = min(devicePixelRatio || 1, 2);
  const frame = () => {
    const w = innerWidth;
    const h = innerHeight;
    const asp = w / h;
    camera.aspect = asp;
    const tan = Math.tan((camera.fov * PI) / 360);
    dist = clamp(24 / (2 * tan * asp), 43, 104);
    // tilt so the near kerb always rests just above the road map
    const kerbAt = -1 + (2 * (route.offsetHeight + 44)) / h;
    const tilt = -Math.atan(5.6 / (dist - 5)) - Math.atan(kerbAt * tan);
    lift = 5.6 + Math.tan(tilt) * dist;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.updateProjectionMatrix();
    aside = asp > 1.35 ? 11.3 : 8.6;
    stops.forEach((s) => {
      const at = s.x + aside;
      s.scene.group.position.x = at;
      s.hit.min.set(at - 9, 0, -24);
      s.hit.max.set(at + 12, 13, -3.5);
      if (s.scene.sun) s.scene.sun.value = asp > 1 ? 0.4 : 0.32;
      if (s.id === 'irctc') {
        trainClip[0].constant = -(at - 23.2);
        trainClip[1].constant = at + 21.2;
      }
    });
    scene.fog.near = dist + 18;
    scene.fog.far = dist + 135;
  };
  addEventListener('resize', frame);
  frame();

  const mini = $('mini');
  const far = new T.Vector3();
  let camX = x + LEAD;
  let lastTime = performance.now();
  let slow = 0;
  let sunX = null;

  const tick = (ms) => {
    const dt = min(0.05, (ms - lastTime) / 1000);
    lastTime = ms;
    clock += dt;
    const t = calm ? 0.6 : clock;
    const wdt = calm ? 0 : dt;

    /* engine */
    if (keys.size) {
      const d = [...keys].pop();
      v += d * 62 * dt;
      idle = 0;
    }
    if (target) {
      const gap = target.x - x;
      const top = max(30, abs(gap) * 1.15);
      const want = clamp(gap * 2.3, -top, top);
      v += (want - v) * (1 - Math.exp(-4.2 * dt));
      if (abs(gap) < 0.02 && abs(v) < 0.05) {
        x = target.x;
        v = 0;
      }
    } else {
      idle += dt;
      v *= Math.exp(-1.15 * dt);
      v = clamp(v, -46, 46);
      if (idle > 0.28 && !drag) {
        // foot off the pedal: roll on to the next stop in that direction
        const ahead = x + v * 0.8 + sign(v) * (abs(v) > 3 ? GAP * 0.32 : 0);
        target = stops.reduce((a, b) => (abs(b.x - ahead) < abs(a.x - ahead) ? b : a));
      }
    }
    x += v * dt;
    if (x < FIRST - 7 || x > LAST + 7) {
      x = clamp(x, FIRST - 7, LAST + 7);
      v *= -0.2;
    }
    if (abs(v) > 2.5) {
      turning = sign(v);
      truck.face(turning);
    }

    const nearest = stops.reduce((a, b) => (abs(b.x - x) < abs(a.x - x) ? b : a));
    const off = abs(nearest.x - x);
    const passing = target ? target !== nearest : abs(v) > 30;
    hang(off < 15 && !passing ? nearest : null);
    if (off < 1.2 && abs(v) < 6 && !passing) arrive(nearest);
    else if (off > 9) arrive(null);

    /* world */
    const e = lookAt(x + LEAD * 0.4);
    const since = clock - honkAt;
    truck.update(max(dt, 0.001), x, v, e.night, t);
    stops.forEach((s) => {
      const d = abs(s.x + aside - camX);
      s.scene.group.visible = d < 74;
      if (d < 60) s.scene.tick(t, wdt, 1 - min(1, abs(s.x - x) / 40), since, x - s.x);
    });
    herd.forEach((c, i) => {
      // cows own the road. they move when they feel like it, or when you honk
      if (c.on && !c.side && (abs(c.x - x) < 17 || (since < 0.1 && abs(c.x - x) < 40))) c.side = 1;
      if (c.side && c.side < 2) c.side = min(2, c.side + dt * 2.2);
      const k = max(0, c.side - 1);
      if (since < 0.1 && abs(c.x - x) < 45) c.hop = 1;
      c.hop = max(0, c.hop - dt * 2);
      c.g.position.z = c.z + (7.6 - c.z) * k * (c.on ? 1 : 0);
      c.g.position.y = sin(k * PI) * 2.6 + sin(c.hop * PI) * 1.5;
      c.g.rotation.x = sin(k * PI) * 0.3;
      c.g.userData.tail.rotation.x = sin(t * 3 + i) * 0.7;
    });
    if (since < 1) {
      shout.visible = true;
      const k = min(1, since * 5);
      const wob = 1 + sin(since * 40) * 0.06 * (1 - since);
      const base = Math.sqrt(dist / 43);
      shout.position.set(x + (turning > 0 ? 6.6 : 1.5), 7.6 + since * 1.6, 3);
      shout.scale.set(7.4 * k * wob * base, 3.7 * k * wob * base, 1);
      shout.material.opacity = 1 - smooth(since, 0.65, 1);
    } else shout.visible = false;

    /* camera */
    camX += (x + LEAD - camX) * (1 - Math.exp(-6.5 * dt));
    const rush = min(1, abs(v) / 60);
    const lx = calm ? 0 : look.x;
    const ly = calm ? 0 : look.y;
    camera.position.x += (camX + lx * 5 - camera.position.x) * (clock < 0.1 ? 1 : 1 - Math.exp(-9 * dt));
    camera.position.y += (5.6 - ly * 2.4 + rush * 1.5 - camera.position.y) * (clock < 0.1 ? 1 : 1 - Math.exp(-5 * dt));
    camera.position.z = dist + rush * 7;
    camera.lookAt(camX + lx * 1.6, lift, 0);

    /* light and sky follow the hour */
    sun.position.set(camX - 14, 30, 26);
    sun.target.position.set(camX, 0, -6);
    sun.color.copy(e.sun);
    sun.intensity = e.sunK;
    hemi.color.copy(e.sky);
    hemi.groundColor.copy(e.ground);
    hemi.intensity = e.skyK;
    scene.fog.color.copy(e.bottom);
    far.set(camera.position.x, camera.position.y, -1e4).project(camera);
    const u = sky.material.uniforms;
    u.top.value.copy(e.top);
    u.bot.value.copy(e.bottom);
    u.orb.value.copy(e.orb);
    u.hz.value = far.y * 0.5 + 0.5;
    u.asp.value = camera.aspect;
    sunX = camera.aspect > 1 ? 0.7 : 0.66;
    u.at.value.set(sunX - lx * 0.02, u.hz.value + e.orbY * (camera.aspect > 1 ? 1 : 0.62));
    u.size.value = camera.aspect > 1 ? 0.115 : 0.075;
    u.rays.value = e.rays;
    u.night.value = e.night;
    u.t.value = t;

    /* map marker */
    const slot = (x - FIRST) / GAP + 0.5;
    mini.style.transform = `translateX(${(slot / stops.length) * innerWidth}px) scaleX(${turning})`;

    renderer.render(scene, camera);

    // struggling machine? soften the picture rather than drop frames
    slow = ms - (tick.prev || ms) > 40 ? slow + 1 : max(0, slow - 0.5);
    tick.prev = ms;
    if (slow > 40 && ratio > 1.2) {
      ratio = max(1.2, ratio - 0.4);
      slow = 0;
      frame();
    }
  };

  camera.position.set(camX, 5.6, dist);
  document.body.style.background = `linear-gradient(${['top', 'bottom', 'ground'].map((k) => '#' + from.rgb[k].getHexString()).join(',')} 90%)`;
  hang(from);
  await renderer.compileAsync(scene, camera).catch(() => {});
  lastTime = performance.now();
  renderer.setAnimationLoop(tick);
  requestAnimationFrame(() => html.classList.add('is-ready'));

  // one handle for tests and the curious
  window.highway = { driveTo: (id) => driveTo(stops.find((s) => s.id === id)), honk, info: renderer.info, get at() { return { x, v, here: here?.id }; } };
}
