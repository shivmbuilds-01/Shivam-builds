/* The truck: the one red thing on the road. Faces +x. */
import { T, INK, CREAM, RED, css, toon, flat, printed, box, cyl, cone, ball, ring, slab, board, group, moving, bake, paint, word } from './kit.js';

const sideArt = () =>
  paint(1536, 520, RED, (g, w, h) => {
    g.strokeStyle = css(CREAM);
    g.lineWidth = 12;
    g.beginPath();
    g.roundRect(34, 34, w - 68, h - 68, 44);
    g.stroke();
    word(g, 'SHIVAM BUILDS', w / 2, h / 2, 330, CREAM, w - 190);
  });

const tailArt = () =>
  paint(640, 520, RED, (g, w) => {
    word(g, 'HORN', w / 2, 110, 170, CREAM);
    word(g, 'OK', w / 2, 262, 170, CREAM);
    word(g, 'PLEASE', w / 2, 412, 170, CREAM, 540);
  });

export function makeTruck() {
  const root = group();
  const body = moving(0, 0, 0);
  root.add(body);
  const s = group();

  /* chassis and bed */
  s.add(box(10.3, 0.42, 1.7, INK, -0.1, 1.2, 0), box(1.3, 0.7, 2.9, INK, 0.3, 1.0, 0));
  s.add(box(7.4, 0.26, 3.3, CREAM, -1.75, 1.62, 0));
  s.add(box(7.4, 2.7, 3.2, RED, -1.75, 3.05, 0), box(7.5, 0.24, 3.34, CREAM, -1.75, 4.42, 0));
  const near = board(7.3, 2.47, sideArt(), -1.75, 3.05, 1.62);
  near.material = printed(near.material.map);
  near.receiveShadow = true;
  const far = near.clone();
  far.position.z *= -1;
  far.rotation.y = Math.PI;
  const tail = board(3.0, 2.44, tailArt(), -5.47, 3.05, 0);
  tail.material = printed(tail.material.map);
  tail.rotation.y = -Math.PI / 2;
  s.add(near, far, tail);
  for (let i = 0; i < 9; i++) [1.6, -1.6].forEach((z) => s.add(ball(0.13, CREAM, -5.35 + i * 0.9, 4.66, z)));

  /* cab */
  s.add(slab([[2.2, 1.35], [5.05, 1.35], [5.3, 1.6], [5.3, 2.75], [4.85, 4.35], [4.6, 4.5], [2.2, 4.5]], 3, RED, 0.14));
  [1, -1].forEach((k) => {
    const win = slab([[2.75, 2.95], [4.98, 2.95], [4.62, 4.15], [2.75, 4.15]], 0.06, INK, 0.02);
    win.position.z = k * 1.52;
    s.add(win, box(2.9, 0.16, 0.06, CREAM, 3.72, 2.55, k * 1.52), box(0.42, 0.1, 0.1, CREAM, 2.95, 2.25, k * 1.53));
    const lamp = cyl(0.3, 0.3, 0.14, flat(CREAM), 5.46, 2.0, k * 1.02);
    lamp.rotation.z = Math.PI / 2;
    s.add(lamp, box(0.07, 0.62, 0.3, INK, 5.3, 3.45, k * 1.86));
  });
  const screen = box(0.06, 1.28, 2.6, INK, 5.2, 3.5, 0);
  screen.rotation.z = 0.27;
  s.add(screen, box(0.12, 0.66, 1.36, INK, 5.43, 2.05, 0), box(0.28, 0.46, 3.3, CREAM, 5.58, 1.3, 0));

  /* crown */
  s.add(slab([[1.95, 4.62], [5.35, 4.62], [6.15, 5.95], [5.75, 6.05], [1.95, 5.35]], 3.3, RED, 0.1));
  [1, -1].forEach((k) => {
    const stripe = slab([[2.3, 4.86], [5.15, 4.86], [5.55, 5.55], [2.3, 5.05]], 0.06, CREAM, 0.02);
    stripe.position.z = k * 1.67;
    s.add(stripe);
  });
  for (let i = 0; i < 5; i++) s.add(cone(0.16, 0.46, CREAM, 5.95, 6.25, -1.4 + i * 0.7, 8));
  body.add(bake(s));

  /* wheels */
  const wheels = [[3.75, 1], [-2.35, 1], [-4.2, 1], [3.75, -1], [-2.35, -1], [-4.2, -1]].map(([x, k]) => {
    const w = moving(x, 0.92, k * 1.38);
    const tyre = cyl(0.92, 0.92, 0.56, INK, 0, 0, 0, 28);
    const hub = cyl(0.5, 0.5, 0.6, CREAM, 0, 0, 0, 28);
    tyre.rotation.x = hub.rotation.x = Math.PI / 2;
    w.add(tyre, hub);
    for (let i = 0; i < 5; i++) w.add(ball(0.09, INK, Math.cos(i * 1.257) * 0.29, Math.sin(i * 1.257) * 0.29, k * 0.3));
    root.add(bake(w));
    return w;
  });

  /* headlight, for the one stop that needs it */
  const beam = new T.Mesh(
    new T.ConeGeometry(3.4, 14, 28, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { k: { value: 0 } },
      vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float k;varying float v;void main(){gl_FragColor=vec4(1.,.95,.84,k*.34*pow(v,1.7));}',
    })
  );
  beam.rotation.z = Math.PI / 2 - 0.08;
  beam.position.set(12.4, 1.6, 0);
  body.add(beam);

  let bounce = 0;
  let bounceV = 0;
  let pitch = 0;
  let pitchV = 0;
  let lastV = 0;
  let turn = 0;
  let phase = 0;
  return {
    root,
    dir: 1,
    kick(k) {
      bounceV += k;
    },
    update(dt, x, v, night, t) {
      root.position.x = x;
      turn += ((this.dir > 0 ? 0 : Math.PI) - turn) * (1 - Math.exp(-7 * dt));
      root.rotation.y = turn;
      const facing = Math.cos(turn) >= 0 ? 1 : -1;
      wheels.forEach((w) => (w.rotation.z -= (v * dt * facing) / 0.92));
      const speed = Math.abs(v);
      phase += speed * dt;
      const accel = ((v - lastV) / dt) * facing;
      lastV = v;
      bounceV += (-150 * bounce - 9 * bounceV + Math.sin(phase * 1.9) * Math.min(speed, 26) * 0.4) * dt;
      bounce += bounceV * dt;
      pitchV += (-90 * pitch - 8 * pitchV + T.MathUtils.clamp(accel, -90, 90) * 0.055) * dt;
      pitch += pitchV * dt;
      body.position.y = bounce + Math.sin(t * 34) * 0.01;
      body.rotation.z = pitch * 0.55;
      beam.material.uniforms.k.value = night;
      beam.visible = night > 0.02;
    },
  };
}
