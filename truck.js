/* The truck. Faces +x. Painted the way trucks should be. */
import {
  T, C, toon, glow, printed, box, cyl, cone, ball, ring, slab, board, group, moving, bake, beads,
  paint, letter, lozenges, lotus, peacock, stripes,
} from './kit.js';

const sideArt = () =>
  paint(1536, 540, (g, w, h) => {
    g.fillStyle = '#f0371d';
    g.fillRect(0, 0, w, h);
    lozenges(g, 0, 0, w, h, 48, C.marigold, C.vermilion, C.peacock);
    lozenges(g, 48, 48, w - 96, h - 96, 26, C.peacock, C.cream, C.rani);
    // end panels
    [[86, 266], [w - 86 - 266, 266]].forEach(([x, pw], i) => {
      g.fillStyle = i ? '#ffd65a' : '#ffe9b0';
      g.fillRect(x, 88, pw, h - 176);
      g.lineWidth = 7;
      g.strokeStyle = '#1d0f33';
      g.strokeRect(x, 88, pw, h - 176);
    });
    lotus(g, 219, h / 2, 118);
    peacock(g, w - 219, h / 2 + 76, 128);
    // sun rays behind the name
    g.save();
    g.beginPath();
    g.rect(366, 80, w - 732, h - 160);
    g.clip();
    g.translate(w / 2, h / 2 + 30);
    for (let i = 0; i < 28; i += 2) {
      g.fillStyle = '#d92410';
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 700, (i * Math.PI) / 14, ((i + 1) * Math.PI) / 14);
      g.fill();
    }
    g.restore();
    letter(g, 'SHIVAM', w / 2, 188, 190, { fill: C.marigold, edge: C.ink, width: 740 });
    letter(g, 'BUILDS', w / 2, 352, 190, { fill: C.cream, edge: C.ink, width: 740 });
  });

const tailArt = () =>
  paint(640, 620, (g, w, h) => {
    g.fillStyle = '#ffb40a';
    g.fillRect(0, 0, w, h);
    lozenges(g, 0, 0, w, h, 50, C.peacock, C.cream, C.rani);
    letter(g, 'HORN', w / 2, 160, 170, { fill: C.vermilion, edge: C.cream });
    letter(g, 'OK', w / 2, 306, 170, { fill: C.peacock, edge: C.cream });
    letter(g, 'PLEASE', w / 2, 456, 150, { fill: C.vermilion, edge: C.cream, width: 480 });
  });

const crownArt = () =>
  paint(768, 256, (g, w, h) => {
    g.fillStyle = '#ef2b7c';
    g.fillRect(0, 0, w, h);
    lozenges(g, 0, 0, w, h, 38, C.marigold, C.peacock, C.vermilion);
    letter(g, 'SHIVAM BUILDS', w / 2, h / 2, 130, { width: w - 120, fill: C.cream });
  });

const doorArt = () =>
  paint(400, 300, (g, w, h) => {
    g.fillStyle = '#ffe9b0';
    g.fillRect(0, 0, w, h);
    lozenges(g, 0, 0, w, h, 30, C.vermilion, C.marigold, C.cream);
    lotus(g, w / 2, h / 2, 96, C.vermilion, C.marigold, C.peacock);
  });

const hubArt = () =>
  paint(256, 256, (g, w) => {
    g.fillStyle = '#ffb40a';
    g.fillRect(0, 0, w, w);
    lotus(g, w / 2, w / 2, 122, C.vermilion, C.cream, C.peacock);
  });

const SLOTS = 7;

export function makeTruck() {
  const root = group();
  const body = moving(0, 0, 0); // sways on its springs
  root.add(body);

  /* chassis */
  const still = group();
  still.add(box(10.3, 0.42, 1.7, C.ink, -0.1, 1.2, 0));
  still.add(box(1.3, 0.75, 0.6, C.steel, 0.3, 1.0, 1.25), box(1.3, 0.75, 0.6, C.steel, 0.3, 1.0, -1.25));

  /* cargo body */
  still.add(box(7.4, 0.3, 3.3, C.marigold, -1.75, 1.62, 0));
  still.add(box(7.4, 2.5, 0.16, C.vermilion, -1.75, 3.0, 1.54), box(7.4, 2.5, 0.16, C.vermilion, -1.75, 3.0, -1.54));
  still.add(box(0.16, 2.5, 3.1, C.marigold, -5.4, 3.0, 0), box(0.16, 2.9, 3.1, C.marigold, 1.88, 3.2, 0));
  still.add(box(7.0, 0.1, 2.9, 0x8a4b22, -1.75, 3.5, 0));
  const bulb = (i) => glow([0xfff0b0, 0xff5a4a, 0x7dffd0, 0xffc933][i % 4]);
  for (let i = 0; i <= 8; i++) {
    const x = -5.4 + i * 0.91;
    still.add(box(0.13, 2.72, 0.13, i % 2 ? C.marigold : C.peacock, x, 3.06, 1.68));
    still.add(ball(0.15, bulb(i), x, 4.52, 1.68));
    still.add(box(0.13, 2.72, 0.13, i % 2 ? C.marigold : C.peacock, x, 3.06, -1.68));
    still.add(ball(0.15, bulb(i + 2), x, 4.52, -1.68));
  }
  const side = sideArt();
  const near = board(7.3, 2.46, side, -1.75, 3.0, 1.76);
  const far = board(7.3, 2.46, side, -1.75, 3.0, -1.76);
  far.rotation.y = Math.PI;
  far.material = near.material;
  const tail = board(3.0, 2.46, tailArt(), -5.5, 3.0, 0);
  // fairy lights keep the paintwork bright after dark
  const lit = [near.material, tail.material];
  lit.forEach((m) => {
    m.emissiveMap = m.map;
    m.emissive.set(0xffffff);
    m.emissiveIntensity = 0;
  });
  tail.rotation.y = -Math.PI / 2;
  still.add(near, far, tail);

  /* cab */
  const cab = slab(
    [[2.2, 1.35], [5.05, 1.35], [5.3, 1.6], [5.3, 2.75], [4.85, 4.35], [4.6, 4.5], [2.2, 4.5]],
    3.0, C.peacock, 0.14
  );
  still.add(cab);
  still.add(box(3.3, 0.26, 3.1, C.marigold, 3.78, 1.42, 0));
  [1, -1].forEach((s) => {
    const win = slab([[2.75, 2.95], [4.98, 2.95], [4.62, 4.15], [2.75, 4.15]], 0.06, 0x24406e, 0.02);
    win.position.z = s * 1.52;
    const shine = slab([[3.2, 2.95], [3.55, 2.95], [3.9, 4.15], [3.55, 4.15]], 0.03, 0x9fe0f5, 0);
    shine.position.z = s * 1.56;
    const door = board(1.9, 1.26, doorArt(), 3.6, 2.15, s * 1.53);
    if (s < 0) door.rotation.y = Math.PI;
    still.add(win, shine, door);
    still.add(box(0.07, 0.62, 0.3, C.ink, 5.3, 3.45, s * 1.86), box(0.3, 0.06, 0.4, C.steel, 5.15, 3.75, s * 1.7));
    // headlamps with eyelids
    const lamp = cyl(0.31, 0.31, 0.12, C.steel, 5.46, 2.0, s * 1.02);
    lamp.rotation.z = Math.PI / 2;
    const eye = cyl(0.25, 0.25, 0.14, glow(0xfff7c8), 5.49, 2.0, s * 1.02);
    eye.rotation.z = Math.PI / 2;
    still.add(lamp, eye, box(0.2, 0.1, 0.72, C.vermilion, 5.5, 2.34, s * 1.02));
    const lampTail = box(0.06, 0.24, 0.34, glow(0xff2a2a), -5.52, 1.5, s * 1.25);
    still.add(lampTail);
  });
  /* windscreen in two panes */
  [0.68, -0.68].forEach((z) => {
    const pane = box(0.06, 1.28, 1.22, 0x24406e, 5.2, 3.5, z);
    pane.rotation.z = 0.27;
    still.add(pane);
  });
  /* grille */
  still.add(box(0.1, 0.72, 1.36, C.ink, 5.43, 2.05, 0));
  for (let i = 0; i < 5; i++) still.add(box(0.14, 0.07, 1.36, C.marigold, 5.45, 1.78 + i * 0.14, 0));
  /* bumpers */
  const chev = stripes(256, 64, 8, C.marigold, C.ink);
  const bump = board(3.2, 0.5, chev, 5.73, 1.28, 0);
  bump.rotation.y = Math.PI / 2;
  still.add(box(0.26, 0.5, 3.3, C.ink, 5.58, 1.28, 0), bump);

  /* the crown over the cab */
  const crown = slab([[1.95, 4.62], [5.35, 4.62], [6.15, 5.95], [5.75, 6.05], [1.95, 5.35]], 3.3, C.rani, 0.1);
  still.add(crown);
  [1, -1].forEach((s) => {
    const a = slab([[2.25, 4.82], [5.2, 4.82], [5.65, 5.6], [2.25, 5.08]], 0.06, C.marigold, 0.02);
    a.position.z = s * 1.67;
    const b = slab([[2.7, 4.9], [4.95, 4.9], [5.15, 5.28], [2.7, 5.0]], 0.06, C.peacock, 0.02);
    b.position.z = s * 1.71;
    still.add(a, b);
  });
  const name = board(3.1, 1.36, crownArt(), 5.95, 5.3, 0);
  name.rotation.set(0, Math.PI / 2, 0);
  const tilt = group(0, 0, 0, name);
  tilt.position.set(0, 0, 0);
  name.rotation.order = 'YXZ';
  name.rotation.x = 0.54;
  still.add(tilt);
  for (let i = 0; i < 7; i++) {
    const z = -1.5 + i * 0.5;
    still.add(cone(0.15, 0.5, [C.marigold, C.vermilion, C.cream][i % 3], 5.95, 6.25, z, 6));
  }
  still.add(beads([[5.42, 4.35, -1.4], [5.66, 3.72, 0], [5.42, 4.35, 1.4]], 0.13, 0.13, 17, [toon(0xff8a00), toon(C.gold)]));
  body.add(bake(still));

  /* tassels: swing with every pothole */
  const tassels = [];
  const bead = toon(C.cream);
  for (let i = 0; i < 15; i++) {
    const t = moving(-5.1 + i * 0.5, 1.5, 1.7);
    t.add(
      cyl(0.018, 0.018, 0.2, toon(C.ink), 0, -0.1, 0, 5),
      ball(0.07, bead, 0, -0.2, 0),
      cone(0.13, 0.36, [C.vermilion, C.marigold, C.rani, C.parrot][i % 4], 0, -0.42, 0, 8)
    );
    bake(t);
    body.add(t);
    tassels.push(t);
  }
  [-1.68, 1.68].forEach((z) => {
    const t = moving(6.0, 5.75, z);
    t.add(cyl(0.02, 0.02, 0.7, toon(C.ink), 0, -0.35, 0, 5), ball(0.12, bead, 0, -0.72, 0), cone(0.22, 0.75, C.vermilion, 0, -1.12, 0, 9));
    bake(t);
    body.add(t);
    tassels.push(t);
  });

  /* wheels */
  const hub = printed(hubArt());
  const wheels = [];
  [[3.75, 1], [-2.35, 1], [-4.2, 1], [3.75, -1], [-2.35, -1], [-4.2, -1]].forEach(([x, s]) => {
    const w = moving(x, 0.92, s * 1.38);
    const tyre = cyl(0.92, 0.92, 0.56, 0x2a1d3d, 0, 0, 0, 26);
    tyre.rotation.x = Math.PI / 2;
    const face = new T.Mesh(new T.CircleGeometry(0.56, 26), hub);
    face.position.z = s * 0.29;
    if (s < 0) face.rotation.y = Math.PI;
    const rim = ring(0.6, 0.06, C.cream, 0, 0, s * 0.27);
    w.add(tyre, face, rim);
    root.add(w);
    wheels.push(w);
  });

  /* souvenirs ride on top of the load */
  const slots = Array.from({ length: SLOTS }, (_, i) => {
    const s = moving(1.15 - i * 0.97, 3.55, i % 2 ? 0.55 : -0.35);
    body.add(s);
    return { g: s, pop: 0, vel: 0, full: false };
  });

  /* headlights */
  const beam = new T.SpotLight(0xffeaa8, 0, 46, 0.42, 0.7, 0.9);
  beam.position.set(5.2, 2.6, 0);
  beam.target.position.set(22, -0.5, 0);
  const halo = new T.Mesh(
    new T.ConeGeometry(3.6, 15, 28, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { k: { value: 0 } },
      vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float k;varying float v;void main(){gl_FragColor=vec4(1.,.86,.5,k*.3*pow(v,1.8));}',
    })
  );
  halo.rotation.z = Math.PI / 2 - 0.09;
  halo.position.set(12.9, 1.55, 0);
  body.add(beam, beam.target, halo);

  let bounce = 0;
  let bounceV = 0;
  let pitch = 0;
  let pitchV = 0;
  let lastV = 0;
  let turn = 0;
  let phase = 0;

  return {
    root,
    kick(k) {
      bounceV += k;
    },
    face(dir) {
      this.dir = dir;
    },
    dir: 1,
    load(i, token) {
      const s = slots[i % SLOTS];
      if (s.full) return;
      s.full = true;
      s.g.add(token);
      s.vel = 9;
      s.pop = 0.01;
      bounceV -= 1.6;
    },
    update(dt, x, v, night, t) {
      root.position.x = x;
      const goal = this.dir > 0 ? 0 : Math.PI;
      turn += (goal - turn) * (1 - Math.exp(-7 * dt));
      root.rotation.y = turn;
      const facing = Math.cos(turn) >= 0 ? 1 : -1;
      const rolled = (v * dt * facing) / 0.92;
      wheels.forEach((w) => (w.rotation.z -= rolled));

      const speed = Math.abs(v);
      phase += speed * dt;
      const accel = ((v - lastV) / Math.max(dt, 1 / 240)) * facing;
      lastV = v;
      bounceV += (-150 * bounce - 9 * bounceV + Math.sin(phase * 1.9) * Math.min(speed, 26) * 0.5) * dt;
      bounce += bounceV * dt;
      pitchV += (-90 * pitch - 8 * pitchV + T.MathUtils.clamp(accel, -90, 90) * 0.055) * dt;
      pitch += pitchV * dt;
      body.position.y = bounce + Math.sin(t * 34) * 0.012; // idling diesel
      body.rotation.z = pitch * 0.55;
      body.rotation.x = Math.sin(phase * 0.7) * 0.012 * Math.min(1, speed / 12);

      tassels.forEach((s, i) => {
        s.rotation.z = -pitch * 3 + Math.sin(t * 5 + i) * 0.06 + Math.sin(phase * 1.4 + i * 0.8) * Math.min(0.4, speed * 0.018);
      });
      slots.forEach((s, i) => {
        if (!s.full) return;
        s.vel += (-140 * (s.pop - 1) - 9 * s.vel) * dt;
        s.pop += s.vel * dt;
        s.g.scale.setScalar(Math.max(0.01, s.pop));
        s.g.position.y = 3.55 + Math.max(0, -bounceV * 0.05) + Math.max(0, 1 - s.pop) * 3;
        s.g.rotation.z = Math.sin(phase * 1.1 + i) * Math.min(0.14, speed * 0.008);
      });
      lit.forEach((m) => (m.emissiveIntensity = night * 0.5));
      beam.intensity = night * 260;
      halo.material.uniforms.k.value = night;
      halo.visible = night > 0.02;
    },
  };
}
