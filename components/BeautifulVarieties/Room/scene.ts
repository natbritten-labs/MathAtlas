import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { alongLine, cubicLines, realRoots, SCULPTURES, type Poly, type Sculpture, type Vec3 } from '@/lib/beautiful-varieties/sculptures';
import { MIRROR_FRAGMENT, NODE_FRAGMENT, NODE_VERTEX, POOL_FRAGMENT, POOL_VERTEX, ROOM_FRAGMENT } from './shaders';

/**
 * The colour of each stone, how fast it swallows red, green and blue, whether it is clear glass, how much gold
 * runs through it, and a weight that makes its equation about as steep as the others
 */
const LOOKS: Record<Sculpture['id'], { stone: Vec3; murk: Vec3; glass: number; vein: number; weight: number; tilt: number; far: number }> = {
  cubic: { stone: [0.92, 0.66, 0.42], murk: [1.0, 2.1, 4.4], glass: 0, vein: 0, weight: 0.03, tilt: 0, far: 4.1 },
  kummer: { stone: [0.04, 0.72, 0.34], murk: [22, 4.0, 10.5], glass: 1, vein: 0, weight: 0.02, tilt: -Math.PI / 2, far: 3.5 },
  barth: { stone: [1.0, 0.10, 0.05], murk: [5.4, 42, 34], glass: 1, vein: 0, weight: 0.02, tilt: -Math.PI / 2, far: 2.8 },
  endrass: { stone: [0.03, 0.20, 1.0], murk: [46, 27, 7], glass: 1, vein: 1, weight: 0.0004, tilt: -Math.PI / 2, far: 3.35 },
};
/** φ is the golden ratio, (1 + √5)/2. The spaces inside brackets do not break. */
const EQUATIONS: Record<Sculpture['id'], string> = {
  cubic: 'x² + y² + z² + 2xyz',
  kummer: '(x²\u00a0+\u00a0y²\u00a0+\u00a0z²\u00a0−\u00a03/2)² − 7/3 ((1\u00a0−\u00a0z)²\u00a0−\u00a02x²)((1\u00a0+\u00a0z)²\u00a0−\u00a02y²)',
  barth: 'φ³(x²\u00a0+\u00a0y²\u00a0+\u00a0z²\u00a0−\u00a01)² − 4(φ²x²\u00a0−\u00a0y²)(φ²y²\u00a0−\u00a0z²)(φ²z²\u00a0−\u00a0x²)',
  endrass: 'q(x,\u00a0y,\u00a0z)² − 64(x²\u00a0−\u00a01)(y²\u00a0−\u00a01)((x\u00a0+\u00a0y)²\u00a0−\u00a02)((x\u00a0−\u00a0y)²\u00a0−\u00a02)',
};

/** One stop of the tour. It arrives at `loose`, where the necks are open, and settles to `level`. */
interface Stop { who: number; level: number; loose: number; line: string }
const TOUR: Stop[] = [
  { who: 0, level: 5, loose: 5, line: 'An equation of degree 3. There are 27 straight lines on its surface, three of them infinitely far away.' },
  { who: 0, level: 1, loose: 1.5, line: 'The same equation, with 1 in place of 5. The lines have run together in fours, and four necks have closed to nodes.' },
  { who: 1, level: 0, loose: 0.3, line: 'Degree 4. This surface has 16 nodes, and Kummer proved in 1864 that no surface of degree 4 can have more.' },
  { who: 2, level: 0, loose: 0.3, line: 'Degree 6, found by Wolf Barth in 1996. It has 65 nodes, the most possible, though 15 of them are infinitely far away.' },
  { who: 3, level: 0, loose: 12, line: 'Degree 8, found by Stephan Endraß. It has 168 nodes, some of them beyond this picture. Nobody knows whether more are possible.' },
];
const LOOSEN = 'The number on the right has moved away from 0. That alone opens every node in sight into a neck.';
const HINT = 'Drag to turn the stone. Tap it to send a straight line through, or tap beside it for the next equation.';
/** Seconds to change into the next equation, to settle, to stay, to open the necks, and to close them again */
const PACE = { flow: 6, settle: 3.5, stay: 21, loosen: 3, linger: 5 };
/** The opening is brisker */
const BRISK = { ...PACE, flow: 5, settle: 2.2, loosen: 1.4 };
type Phase = keyof typeof PACE;
const NEXT: Record<Phase, Phase> = { flow: 'settle', settle: 'stay', stay: 'loosen', loosen: 'linger', linger: 'flow' };

/** Half the width of the lit floor, as in the shader */
const POOL = 3.4;
/** The cubic is shown from farther away when its necks are wide */
const radiusOf = (who: number, level: number) => (who === 0 ? 2.4 + 0.3 * (level - 1) : SCULPTURES[who].radius);
const ease = (from: number, to: number, x: number) => from + (to - from) * smooth(x);

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.14, radius: 0.3, threshold: 0.85 }, sharpness: { max: 1.5, min: 0.5 }, glow: 0.2,
  });
  if (!stage) return null;
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  // The light on the floor, seen from above
  const across = small ? 256 : 448;
  const pool = new THREE.WebGLRenderTarget(across, across, { type: THREE.HalfFloatType, depthBuffer: false });
  const u = {
    uAspect: { value: 1 }, uTan: { value: 0.4 }, uShift: { value: 0.13 }, uPixel: { value: 0.001 }, uShow: { value: 0 },
    uLook: { value: new THREE.Matrix3() }, uEye: { value: new THREE.Vector3() }, uTurn: { value: new THREE.Matrix3() },
    uWho: { value: new Int32Array(2) }, uMix: { value: 0 }, uDegree: { value: 3 },
    uLevel: { value: new THREE.Vector2() }, uWeight: { value: new THREE.Vector2() }, uRadius: { value: new THREE.Vector2() },
    uKey: { value: new THREE.Vector3(-0.40, 0.85, -0.30).normalize() }, uBack: { value: new THREE.Vector3(0.62, 0.5, 0.6).normalize() },
    uStone: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uMurk: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    uLineAt: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) }, uLineTo: { value: Array.from({ length: 24 }, () => new THREE.Vector3()) },
    uLines: { value: 0 }, uMirror: { value: mirror.texture },
    uBeamAt: { value: new THREE.Vector3() }, uBeamTo: { value: new THREE.Vector3(1, 0, 0) }, uBeam: { value: new THREE.Vector2() },
    uHits: { value: new Float32Array(8) }, uHitCount: { value: 0 },
    uAbove: { value: new THREE.Vector3(-0.22, 0.95, 0.06).normalize() }, uGlass: { value: new THREE.Vector2() }, uVein: { value: new THREE.Vector2() }, uPool: { value: pool.texture }, uSpot: { value: 1 }, uEach: { value: 1 },
    uFlash: { value: 0 }, uSize: { value: 20 },
  };
  const flat = { vertexShader: SCREEN_VERTEX, uniforms: u, depthTest: false, depthWrite: false };
  const picture = screenFiller(new THREE.ShaderMaterial({ ...flat, fragmentShader: ROOM_FRAGMENT, defines: { LIGHT_STEPS: small ? 10 : 16, GOLD_STEPS: small ? 7 : 10 } }));
  stage.scene.add(picture);
  const below = new THREE.Scene();
  const reflection = screenFiller(new THREE.ShaderMaterial({ ...flat, fragmentShader: MIRROR_FRAGMENT }));
  below.add(reflection);

  // ---- the rays that light the floor
  const rows = small ? 110 : 210;
  const gap = 3.9 / rows;
  const bell = gap * 1.1; // the width of one spot, a little more than the gap so that no rows show
  const rays = new THREE.BufferGeometry();
  rays.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: rows * rows }, (_, i) => [((i % rows) + 0.5) * gap - 1.95, (Math.floor(i / rows) + 0.5) * gap - 1.95, 0]).flat(), 3));
  u.uSpot.value = (6 * bell * across) / (2 * POOL);
  u.uEach.value = (gap * gap * u.uAbove.value.y) / (2 * Math.PI * bell * bell);
  const lamp = new THREE.Points(rays, new THREE.ShaderMaterial({
    vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT, uniforms: u, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  lamp.frustumCulled = false;
  const beneath = new THREE.Scene();
  beneath.add(lamp);

  // ---- the nodes of each sculpture, as glints
  const glints = SCULPTURES.map((s, who) => {
    const geometry = new THREE.BufferGeometry();
    const r = radiusOf(who, s.level);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(s.points.flatMap((p) => p.map((v) => v / r)), 3));
    geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(s.points.map((_, i) => Math.sin(i * 12.9) ** 2), 1));
    const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
      vertexShader: NODE_VERTEX, fragmentShader: NODE_FRAGMENT, uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
    }));
    points.frustumCulled = false;
    points.visible = false;
    points.renderOrder = 1;
    stage.scene.add(points);
    return points;
  });

  // ---- the equation, in words
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  // Darkness that thins out so gradually that it has no edge
  const dim = (size: string, at: string, most: number) => `radial-gradient(${size} at 50% ${at},${[1, 0.97, 0.88, 0.74, 0.56, 0.38, 0.22, 0.1, 0.03, 0].map((k) => `rgb(4 5 12/${(most * k).toFixed(3)})`)})`;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(44rem,120vw) 14rem', 'max(7.2rem,calc(7.5svh + 3rem))', 0.9)},${dim('min(38rem,120vw) 8.5rem', 'calc(100% - 3.6rem)', 0.86)}`;
  container.appendChild(shade);
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);width:min(44rem,92vw);bottom:4.5rem;text-align:center;text-wrap:balance;pointer-events:none;font:italic 1rem/1.45 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);font-variant-numeric:tabular-nums lining-nums;transition:opacity 1.2s;opacity:0';
  container.appendChild(readout);

  // ---- where in the tour we are
  let stop = calm ? 3 : 0;
  let phase: Phase = 'stay';
  let since = 0;
  let before = TOUR[stop];
  let opening = !calm; // the opening keeps its own times
  let hurry = false;
  let flash = calm ? 0.6 : 0;
  let landed = 0; // when the nodes last closed
  let lines = 0; // seconds since the lines began to light, 0 for dark
  let beam: { since: number; x: number; y: number } | null = null;
  let hint = 0;
  let now = 0;
  const words = (line: string, clock: number, seconds = 10) => { say(line); hint = clock + seconds; };

  const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.62, 0.785, 0));
  if (calm) spin.setFromEuler(new THREE.Euler(0.12, 0.35, 0));
  const turn = new THREE.Quaternion();
  const [X, Y] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)];
  const drift = { x: 0, y: 0 };
  const tilt = (who: number) => new THREE.Quaternion().setFromAxisAngle(X, LOOKS[SCULPTURES[who].id].tilt);
  const roll = (dx: number, dy: number) => {
    spin.premultiply(turn.setFromAxisAngle(Y, dx)).premultiply(turn.setFromAxisAngle(X, dy)).normalize();
  };

  const put = (slot: 0 | 1, who: number, level: number) => {
    const { id } = SCULPTURES[who];
    u.uWho.value[slot] = who;
    u.uLevel.value.setComponent(slot, level);
    u.uWeight.value.setComponent(slot, LOOKS[id].weight);
    u.uRadius.value.setComponent(slot, radiusOf(who, level));
    u.uGlass.value.setComponent(slot, LOOKS[id].glass);
    u.uVein.value.setComponent(slot, LOOKS[id].vein);
    u.uStone.value[slot].set(...LOOKS[id].stone);
    u.uMurk.value[slot].set(...LOOKS[id].murk);
  };
  /** Two decimals while it changes, and as short as it can be when it rests */
  const number = (v: number) => (phase === 'stay' || phase === 'linger' || (phase === 'settle' && TOUR[stop].loose === TOUR[stop].level) ? `${Number(v.toFixed(2))}` : v.toFixed(2));
  const write = () => {
    const mix = u.uMix.value;
    const part = Math.min(99, Math.max(1, Math.round(100 * mix)));
    const text = mix > 0 && mix < 1
      ? `${100 - part}% of one equation, ${part}% of the next`
      : `${EQUATIONS[SCULPTURES[u.uWho.value[0]].id]} = ${number(u.uLevel.value.x)}${u.uWho.value[0] === 2 ? ', where φ is the golden ratio' : u.uWho.value[0] === 3 ? ', where q has degree 4' : ''}`;
    if (readout.textContent !== text) readout.textContent = text;
  };

  const enter = (next: Phase, clock: number) => {
    phase = next;
    since = 0;
    if (next === 'flow') {
      before = TOUR[stop];
      stop = (stop + 1) % TOUR.length;
      hurry = false;
      beam = null;
      if (!opening) words(TOUR[stop].line, clock, 22);
    }
    if (next === 'stay') { landed = clock; flash = TOUR[stop].level === 5 ? 0 : 2.4; }
    if (next === 'loosen' && TOUR[stop].level === 0 && !opening) words(LOOSEN, clock, 9);
    if (next === 'loosen') beam = null;
  };

  /** Set the equation from the stop, the phase and the time in it */
  const shape = () => {
    const at = TOUR[stop];
    const x = Math.min(1, since / (opening ? BRISK : PACE)[phase]);
    let level = at.level;
    u.uMix.value = 0;
    if (phase === 'flow') {
      if (before.who === at.who) level = ease(before.loose, at.loose, x);
      else {
        put(0, before.who, before.loose);
        put(1, at.who, at.loose);
        u.uMix.value = Math.min(0.9999, Math.max(1e-4, smooth(x)));
        u.uDegree.value = Math.max(SCULPTURES[before.who].degree, SCULPTURES[at.who].degree);
        return;
      }
    } else if (phase === 'settle') level = ease(at.loose, at.level, x);
    else if (phase === 'loosen') level = ease(at.level, at.loose, x);
    else if (phase === 'linger') level = at.loose;
    put(0, at.who, level);
    u.uDegree.value = SCULPTURES[at.who].degree;
  };

  // The lines that cross the first view light up first
  const ahead = new THREE.Vector3(0, -0.1, -0.55).applyQuaternion(spin.clone().invert()).multiplyScalar(radiusOf(0, 5));
  const gaps = cubicLines(5).map(({ at, dir }) => ahead.clone().sub(new THREE.Vector3(...at)).cross(new THREE.Vector3(...dir)).length());
  const rank = gaps.map((g) => gaps.filter((h) => h < g).length);
  const placeLines = () => {
    const mix = u.uMix.value;
    const cubic = u.uWho.value[0] === 0 && mix === 0;
    u.uLines.value = cubic && lines > 0 ? 1 : 0;
    if (!u.uLines.value) return;
    cubicLines(Math.max(1, u.uLevel.value.x)).forEach(({ at, dir }, i) => {
      u.uLineAt.value[i].set(...at, calm ? 9 : 5 * smooth((lines - rank[i] * 0.24) / 1.6));
      u.uLineTo.value[i].set(...dir);
    });
  };

  const eye = u.uEye.value;
  // ---- the camera: far enough to see the whole, or on its way to one node
  let away = LOOKS[SCULPTURES[TOUR[stop].who].id].far;
  let near = 0; // from 0 to 1, how far it has gone in
  let pull = 0; // the same, before smoothing
  let goal: { at: THREE.Vector3 } | null = null; // in the sculpture's space
  let held = 0; // the visitor turned it: stay back until then
  const NEAREST = 0.3;
  const world = (p: THREE.Vector3) => p.clone().applyMatrix3(u.uTurn.value.clone().transpose());
  const outside = (clock: number) => {
    // Wide enough for the whole ball on a narrow screen
    const whole = Math.max(away, (0.27 * away) / (u.uTan.value * Math.min(1, u.uAspect.value)));
    // It starts inside the first stone and leaves backwards through an open mouth. A narrow screen sees less, so it starts farther out.
    const start = u.uAspect.value < 1 ? 0.55 : 0.22;
    const d = calm ? whole : start * Math.pow(whole / start, smooth((clock - 3.5) / 10));
    return new THREE.Vector3(0, d * Math.sin(0.29), d * Math.cos(0.29));
  };
  const look = (clock: number) => {
    eye.copy(outside(clock));
    const target = new THREE.Vector3();
    if (goal && near > 1e-3) {
      const node = world(goal.at);
      const back = eye.clone().sub(node);
      const from = back.length();
      // Straight towards it, by equal factors in equal times, swaying a little so that it never stands still
      back.applyAxisAngle(Y, near * 0.10 * Math.sin(clock * 0.45)).applyAxisAngle(X, near * 0.07 * Math.sin(clock * 0.33));
      eye.copy(node).addScaledVector(back.normalize(), from * Math.pow(NEAREST / from, near));
      target.copy(node).multiplyScalar(smooth(near * 1.6));
    }
    const ahead = target.sub(eye).normalize();
    const right = new THREE.Vector3().crossVectors(ahead, Y).normalize();
    const up = new THREE.Vector3().crossVectors(right, ahead);
    u.uLook.value.set(right.x, up.x, ahead.x, right.y, up.y, ahead.y, right.z, up.z, ahead.z);
  };
  const aim = () => {
    const q = tilt(u.uWho.value[0]);
    if (u.uMix.value > 0) q.slerp(tilt(u.uWho.value[1]), u.uMix.value);
    q.premultiply(spin);
    u.uTurn.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)).transpose();
  };

  /** The polynomial met along a line, in the ball of radius 1 that the shader uses */
  const met = (at: THREE.Vector3, dir: THREE.Vector3): Poly => {
    const r = u.uRadius.value.x;
    const p = alongLine(SCULPTURES[u.uWho.value[0]], [at.x * r, at.y * r, at.z * r], [dir.x * r, dir.y * r, dir.z * r]);
    p[0] -= u.uLevel.value.x;
    return p;
  };
  const inBall = (at: THREE.Vector3, dir: THREE.Vector3): [number, number] | null => {
    const b = at.dot(dir);
    const h = b * b - at.lengthSq() + 1;
    return h > 0 ? [-b - Math.sqrt(h), -b + Math.sqrt(h)] : null;
  };
  /** Where a ray from the screen first meets the stone, in the sculpture's space */
  const touch = (x: number, y: number) => {
    const { w, h } = stage.size;
    const t = u.uTan.value;
    const ray = new THREE.Vector3(((2 * x) / w - 1) * u.uAspect.value * t, (1 - (2 * y) / h + u.uShift.value) * t, 1).applyMatrix3(u.uLook.value).normalize().applyMatrix3(u.uTurn.value);
    const from = eye.clone().applyMatrix3(u.uTurn.value);
    const span = inBall(from, ray);
    if (!span) return null;
    const [hit] = realRoots(met(from, ray), Math.max(0.02, span[0]), span[1]);
    return hit === undefined ? null : { at: from.addScaledVector(ray, hit), ray };
  };
  /** Of many straight lines through a point, seen well from the side, the one that crosses the surface most often */
  const shine = ({ at, ray }: { at: THREE.Vector3; ray: THREE.Vector3 }) => {
    let best: { dir: THREE.Vector3; hits: number[]; score: number } | null = null;
    for (let i = 0; i < 500; i++) {
      const z = 1 - (2 * i + 1) / 500;
      const a = 2.39996 * i;
      const dir = new THREE.Vector3(Math.sqrt(1 - z * z) * Math.cos(a), Math.sqrt(1 - z * z) * Math.sin(a), z);
      const span = inBall(at, dir);
      if (Math.abs(dir.dot(ray)) > 0.45 || !span) continue;
      const hits = realRoots(met(at, dir), span[0], span[1]);
      const gap = hits.reduce((g, v, k) => (k ? Math.min(g, v - hits[k - 1]) : g), 0.12);
      const score = hits.length + (gap < 0.03 ? -2 : gap);
      if (!best || score > best.score) best = { dir, hits, score };
    }
    return best;
  };

  /** A node with nothing in front of it, whose two cones are seen from the side */
  const findNode = () => {
    const who = u.uWho.value[0];
    const s = SCULPTURES[who];
    const from = eye.clone().applyMatrix3(u.uTurn.value);
    let best: { at: THREE.Vector3; score: number } | null = null;
    for (const p of s.points) {
      const at = new THREE.Vector3(...p).divideScalar(radiusOf(who, s.level));
      if (at.length() > 0.93) continue;
      const to = at.clone().sub(from).normalize();
      const side = new THREE.Vector3().crossVectors(to, Math.abs(to.y) < 0.9 ? Y : X).normalize();
      const over = new THREE.Vector3().crossVectors(side, to);
      const span = at.distanceTo(from) - 0.07;
      // The straight way there has to be free, with some room around it
      let clear = true;
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const o = from.clone().addScaledVector(side, a * 0.05).addScaledVector(over, b * 0.05);
        const way = inBall(o, to);
        if (way && realRoots(met(o, to), Math.max(0, way[0]), Math.min(way[1], span - (a || b ? 0.12 : 0))).length) { clear = false; break; }
      }
      if (!clear) continue;
      // Along the axis of the cones the equation falls fastest
      let least = 0;
      let axis = to;
      for (let i = 0; i < 120; i++) {
        const z = 1 - (2 * i + 1) / 240;
        const a = 2.39996 * i;
        const dir = new THREE.Vector3(Math.sqrt(1 - z * z) * Math.cos(a), Math.sqrt(1 - z * z) * Math.sin(a), z);
        const c = met(at, dir)[2];
        if (c < least) { least = c; axis = dir; }
      }
      const score = Math.abs(axis.dot(to)) + 0.25 * at.length();
      if (!best || score < best.score) best = { at, score };
    }
    return best;
  };

  stage.run((dt, clock) => {
    now = clock;
    const seconds = calm ? 0 : dt;
    since += seconds * (hurry ? 4 : 1);
    if (opening) {
      // The hollow stone, then its lines, then four nodes, then Barth's sextic
      // The first line is already growing when the lights come up
      lines += seconds * (clock < 5 ? 0.55 : 1);
      const over = since > BRISK[phase];
      if (stop === 0 && clock > 16.5) enter('flow', clock);
      else if (stop === 1 && phase === 'stay' && clock > 26.8) enter('loosen', clock);
      else if (stop === 1 && phase === 'loosen' && over) { stop = 2; enter('flow', clock); before = TOUR[1]; }
      else if (stop === 3 && phase === 'stay') opening = false;
      else if (phase !== 'stay' && over) enter(NEXT[phase], clock);
    } else if (!calm && since > (phase === 'stay' && TOUR[stop].who === 0 ? 12 : PACE[phase])) {
      // The first cubic has nothing to open
      enter(phase === 'stay' && TOUR[stop].level === 5 ? 'flow' : NEXT[phase], clock);
    }
    if (hint && clock > hint) { hint = 0; say(HINT); }
    shape();
    if (!opening) lines = u.uWho.value[0] === 0 && u.uMix.value === 0 && phase !== 'flow' ? lines + seconds : phase === 'flow' && TOUR[stop].who === 0 && before.who === 0 ? lines : 0;
    if (calm) lines = 9;
    placeLines();

    if (!calm) {
      // Go in to a node for a while, and come back in time for the next change
      const visit = phase === 'stay' && TOUR[stop].who > 0 && since > 2 && since < PACE.stay - 4.5 && !beam && clock > held;
      if (visit && pull < 0.02 && since < PACE.stay - 10) {
        goal = findNode();
        if (goal && !opening && clock > 48) words('One node from close by: two cones of the surface that meet in a single point.', clock, 12);
        if (!goal) held = clock + 3;
      }
      pull += ((visit && goal ? 1 : 0) - pull) * (1 - Math.exp(-dt * (visit ? 0.75 : 1.8)));
      near += (pull - near) * (1 - Math.exp(-dt * 1.6));
      const { far } = LOOKS[SCULPTURES[TOUR[stop].who].id];
      away += (far - away) * (1 - Math.exp(-dt * 0.6));
      // It only starts to turn once the camera is outside
      roll((drift.x + 0.12 * smooth((clock - 11) / 4) * (1 - smooth(pull * 12))) * dt, drift.y * dt);
      drift.x *= Math.exp(-dt * 2.5);
      drift.y *= Math.exp(-dt * 2.5);
      flash = phase === 'stay' && TOUR[stop].level !== 5 ? 0.45 + 2 * Math.exp(-(clock - landed) * 1.8) : flash * Math.exp(-dt * 7);
    }
    const shown = u.uMix.value === 0 ? u.uWho.value[0] : -1;
    glints.forEach((g, i) => { g.visible = i === shown && flash > 0.02; });
    u.uFlash.value = flash;

    if (beam) {
      beam.since += dt;
      u.uBeam.value.set(calm ? 9 : 2.6 * smooth(beam.since / 1.4), 1 - smooth((beam.since - 11) / 2));
      if (beam.since > 13 && !calm) beam = null;
    }
    if (!beam) u.uBeam.value.y = calm ? 0 : Math.max(0, u.uBeam.value.y - dt * 3);

    u.uShow.value = calm ? 1 : smooth(clock / 1.1);
    readout.style.opacity = calm || clock > 2.5 ? '1' : '0';
    look(clock);
    aim();
    write();
    stage.renderer.setRenderTarget(pool);
    stage.renderer.render(beneath, stage.camera);
    stage.renderer.setRenderTarget(mirror);
    stage.renderer.render(below, stage.camera);
    stage.renderer.setRenderTarget(null);
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    u.uAspect.value = aspect;
    u.uPixel.value = (2 * u.uTan.value) / stage.rows;
    u.uSize.value = stage.rows * 0.055;
    const scale = small ? 0.28 : 0.4;
    mirror.setSize(Math.max(4, Math.round(stage.rows * aspect * scale)), Math.max(4, Math.round(stage.rows * scale)));
  });

  const onwards = () => {
    if (calm) {
      stop = (stop + 1) % TOUR.length;
      away = LOOKS[SCULPTURES[TOUR[stop].who].id].far;
      flash = TOUR[stop].level === 5 ? 0 : 0.6;
      beam = null;
      say(TOUR[stop].line);
      return;
    }
    if (opening) { opening = false; stop = Math.min(stop, 2); }
    if (phase === 'flow') { hurry = true; words(TOUR[stop].line, now, 20); } else enter('flow', now);
  };

  return {
    drag(dx, dy) {
      held = now + 7;
      const k = (1 - 0.8 * near) * 3.4 / Math.min(stage.size.h, stage.size.w * 1.2);
      roll(dx * k, dy * k);
      if (!calm) { drift.x = dx * k * 8; drift.y = dy * k * 8; }
    },
    tap(x, y) {
      const again = beam && Math.hypot(beam.x - x, beam.y - y) < 40;
      const place = again || u.uMix.value > 0 || (!calm && now < 13) ? null : touch(x, y);
      const line = place && shine(place);
      if (!place || !line) { onwards(); return; }
      if (opening) opening = false;
      const { degree } = SCULPTURES[u.uWho.value[0]];
      beam = { since: 0, x, y };
      // Let it be looked at before the equation changes again
      if (phase === 'stay') since = Math.min(since, 1);
      u.uBeamAt.value.copy(place.at);
      u.uBeamTo.value.copy(line.dir);
      u.uHits.value.set(line.hits.slice(0, 8));
      u.uHitCount.value = Math.min(8, line.hits.length);
      const n = line.hits.length;
      words(`This straight line meets the surface ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`} here. The equation has degree ${degree}, so a line that does not lie in the surface can meet it at most ${degree} times.`, now, 11);
    },
    dispose() {
      shade.remove();
      readout.remove();
      reflection.geometry.dispose();
      (reflection.material as THREE.Material).dispose();
      rays.dispose();
      lamp.material.dispose();
      pool.dispose();
      mirror.dispose();
      stage.dispose();
    },
  };
}
