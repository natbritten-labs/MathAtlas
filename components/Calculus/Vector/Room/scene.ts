import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { crossesItself, curlOfWind, edgeTally, insideTally, readTally, tidyLoop, windAt, type Tally, type Whirl } from '@/lib/calculus/barley';
import type { P2 } from '@/lib/calculus/lineIntegrals';
import { seededRandom } from '@/lib/calculus/numeric';
import { ground, sow, type Seats } from './barley';
import { createComb } from './comb';
import { createLoop } from './loop';
import { createPanel } from './panel';
import {
  FIELD_FRAGMENT, FIELD_VERTEX, LAMP_FRAGMENT, LAMP_VERTEX, SEED_FRAGMENT, SEED_VERTEX, SKY_FRAGMENT, SKY_VERTEX, SLOTS, STALK_FRAGMENT,
  STALK_VERTEX, WHEEL_FRAGMENT, WHEEL_VERTEX,
} from './shaders';
import { sails, pole } from './wheel';
import { CROSSED, INVITE_FINGER, KEYS, LOOPS, NOTHING, OPENING, SMALL, SWITCHED, TAPS, TIMES, type Kind } from './words';

/** Left alone for this long, the field changes by itself, and then this often */
const PATIENCE = 45;
const TURN = 24;
const FIRST: P2 = [0.12, 1.2];
const WHEEL = { size: 1.0, high: 1.15 };

/** A round loop with a few soft bulges */
const blob = (x: number, y: number, size: number, bulge: number, phase: number): P2[] => tidyLoop(Array.from({ length: 180 }, (_, i) => {
  const t = (i / 180) * 2 * Math.PI;
  const r = size * (1 + bulge * Math.cos(2 * t + phase) + 0.6 * bulge * Math.cos(3 * t - 2 * phase));
  return [x + r * Math.cos(t), y + r * Math.sin(t)];
}))!;

/** The whirls and the loops that the field shows by itself. The first of each is the picture that the opening ends with. */
const PICTURES = (small: boolean): { whirls: Whirl[]; loop: P2[] }[] => {
  const x = small ? 0 : -1.5;
  return [
    {
      whirls: [
        { x, y: 16.5, core: 3.0, turn: 190, out: -52 }, { x: x + 15.5, y: 19, core: 2.4, turn: -126, out: -32 },
        { x: x - 14.5, y: 23, core: 2.5, turn: -130, out: -34 }, { x: x + 5, y: 32, core: 2.8, turn: 140, out: -36 },
        { x: x + 25, y: 36, core: 3.2, turn: 150, out: -36 }, { x: x - 25, y: 38, core: 3.2, turn: 150, out: -34 },
        { x: x - 8, y: 50, core: 3.4, turn: -170, out: -34 }, { x: x + 17, y: 58, core: 3.6, turn: -180, out: -34 },
      ],
      loop: blob(x + 0.3, 16.0, small ? 5.4 : 6.0, 0.09, 0.6),
    },
    {
      whirls: [
        { x: x + 7, y: 14.5, core: 2.5, turn: -130, out: -34 }, { x: x - 6, y: 17.5, core: 2.8, turn: 160, out: -42 },
        { x: x + 18, y: 26, core: 2.8, turn: 140, out: -34 }, { x: x - 20, y: 27, core: 2.6, turn: -130, out: -30 },
        { x: x + 2, y: 33, core: 3.0, turn: 150, out: -34 }, { x: x + 12, y: 48, core: 3.4, turn: -160, out: -26 },
        { x: x - 14, y: 50, core: 3.4, turn: 170, out: -30 }, { x: x + 33, y: 44, core: 3.4, turn: -170, out: -30 },
      ],
      loop: blob(x + 0.4, 16.2, small ? 5.4 : 10.5, 0.14, 0.2),
    },
    {
      whirls: [
        { x: x + 1, y: 19, core: 4.0, turn: 270, out: -66 }, { x: x + 17, y: 17, core: 2.1, turn: -100, out: -26 },
        { x: x - 15, y: 16.5, core: 2.1, turn: -104, out: -26 }, { x: x + 14, y: 35, core: 2.8, turn: 140, out: -34 },
        { x: x - 13, y: 37, core: 2.8, turn: 140, out: -34 }, { x: x + 1, y: 52, core: 3.4, turn: -160, out: -26 },
        { x: x + 30, y: 44, core: 3.2, turn: -160, out: -30 }, { x: x - 29, y: 46, core: 3.2, turn: -160, out: -30 },
      ],
      loop: blob(x + 1, 18.6, small ? 5.4 : 7.6, 0.06, 2.2),
    },
  ];
};

interface Pose { eye: [number, number, number]; turn: number; tilt: number; view: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.5, threshold: 0.8 }, sharpness: { max: small ? 2 : 1.5, min: 0.8 }, samples: 4, glow: 0.1,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.up.set(0, 0, 1);
  camera.near = 0.08;
  camera.far = 1200;

  // ---- where the eye sits: low among the ears, by the wheel, and above the field
  const LOW: Pose = { eye: [0, 0, 0.70], turn: 0.02, tilt: 0.15, view: small ? 60 : 50 };
  const NEAR: Pose = small ? { eye: [0, 1.5, 7.4], turn: 0, tilt: -0.40, view: 60 } : { eye: [-1.6, 3.6, 5.2], turn: -0.02, tilt: -0.28, view: 54 };
  const HIGH: Pose = small ? { eye: [0, -10.0, 17.2], turn: 0, tilt: -0.37, view: 60 } : { eye: [0, -5.4, 12.8], turn: 0, tilt: -0.265, view: 57 };
  const eyeAt = (p: Pose) => new THREE.Vector3(...p.eye);
  const blend = (a: Pose, b: Pose, t: number): Pose => ({
    eye: [a.eye[0] + (b.eye[0] - a.eye[0]) * t, a.eye[1] + (b.eye[1] - a.eye[1]) * t, a.eye[2] * (b.eye[2] / a.eye[2]) ** t],
    turn: a.turn + (b.turn - a.turn) * t, tilt: a.tilt + (b.tilt - a.tilt) * t, view: a.view + (b.view - a.view) * t,
  });

  // ---- the barley
  const pixel = { value: 0.001 };
  const whirls: THREE.Vector4[] = Array.from({ length: SLOTS }, () => new THREE.Vector4(0, -900, 1, 0));
  const powers: THREE.Vector2[] = Array.from({ length: SLOTS }, () => new THREE.Vector2());
  const loop = createLoop(renderer, scene, pixel, small ? 768 : 1536);
  const uniforms = {
    uWhirls: { value: whirls }, uPowers: { value: powers }, uTime: { value: 20 }, uSun: { value: new THREE.Vector3(0.408, 0.913, 0.036).normalize() },
    uPixel: pixel, uStill: { value: calm ? 0 : 1 }, uGrown: { value: 1 }, uMarks: { value: loop.map }, uLoop: { value: 0 }, uSwept: { value: new THREE.Vector2(-99, 0) }, uKind: { value: 0 },
    uGone: { value: new THREE.Vector2(44, 72) },
  };
  const comb = createComb(renderer, small ? 768 : 1536, { uWhirls: uniforms.uWhirls, uPowers: uniforms.uPowers, uTime: uniforms.uTime });
  Object.assign(uniforms, { uComb: { value: comb.map } });
  const add = (shape: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, extra = {}, options: THREE.ShaderMaterialParameters = {}) => {
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, ...extra }, side: THREE.DoubleSide, ...options }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const wide = Math.max(size.w / size.h, container.clientWidth / Math.max(1, container.clientHeight), small ? 0.62 : 1.6);
  const [low, high] = [eyeAt(LOW), eyeAt(HIGH)];
  const seats: Seats = {
    away: (x, y) => Math.min(Math.hypot(x - low.x, y - low.y, low.z), Math.hypot(x * 0.8, y - high.y, high.z)),
    half: (y) => 2.5 + 0.60 * wide * Math.max(0, y + 11),
    short: (x, y) => Math.hypot(x, y) < 1.0 || (y > 0 && y < 1.95 && Math.abs(x - 0.26 * y) < 0.20 + 0.12 * y),
  };
  const share = small ? 0.5 : 1;
  const SOWINGS = [
    { cut: { stem: 8, ear: 8, awns: 16, awn: 4, leaves: 2 }, from: 0, to: 3.6, crowd: () => 78 * share, thick: () => 1 },
    { cut: { stem: 5, ear: 4, awns: 6, awn: 2, leaves: 0 }, from: 3.6, to: 20, crowd: (d: number) => (d < 8 ? 70 : 54) * share, thick: (d: number) => 1 + 0.07 * d },
    { cut: { stem: 4, ear: 2, awns: 3, awn: 1, leaves: 0 }, from: 20, to: 74, crowd: (d: number) => 50 * share * (20 / d) ** 1.35, thick: (d: number) => 2.4 * (d / 20) ** 0.7 },
  ];
  SOWINGS.forEach((s, i) => {
    const [solid, awns] = sow(s, seats, 11 + i, i ? undefined : FIRST);
    add(solid, STALK_VERTEX, STALK_FRAGMENT);
    add(awns, STALK_VERTEX, STALK_FRAGMENT, {}, { transparent: true, depthWrite: false }).renderOrder = 3 - i * 0.1;
  });
  const land = add(ground(), FIELD_VERTEX, FIELD_FRAGMENT);
  const dome = add(new THREE.SphereGeometry(1, 48, 32), SKY_VERTEX, SKY_FRAGMENT, {}, { depthWrite: false, depthFunc: THREE.LessEqualDepth });
  dome.renderOrder = 2;
  land.renderOrder = 1;

  // ---- the paper wheel
  const paper = { uThere: { value: 0 } };
  const wheel = add(sails(WHEEL.size), WHEEL_VERTEX, WHEEL_FRAGMENT, paper, { alphaToCoverage: true });
  const stand = add(pole(WHEEL.size, WHEEL.high), WHEEL_VERTEX, WHEEL_FRAGMENT, paper, { alphaToCoverage: true });

  // ---- seeds and down on the wind
  const GLOWING = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
  const SEEDS = small ? 170 : 420;
  const drift = new THREE.InstancedBufferGeometry();
  drift.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  drift.setIndex([0, 1, 2, 2, 1, 3]);
  const seedAt = new THREE.InstancedBufferAttribute(new Float32Array(SEEDS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const seedGo = new THREE.InstancedBufferAttribute(new Float32Array(SEEDS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  drift.setAttribute('aAt', seedAt);
  drift.setAttribute('aGo', seedGo);
  drift.instanceCount = SEEDS;
  add(drift, SEED_VERTEX, SEED_FRAGMENT, {}, GLOWING).renderOrder = 5;
  const chance = seededRandom(5);
  const seeds = Array.from({ length: SEEDS }, () => ({ x: 0, y: 0, z: 0, age: 0, life: 0, glow: 0 }));
  const release = (s: (typeof seeds)[number]) => {
    s.y = 0.8 + 38 * chance() ** 1.4;
    s.x = (2 * chance() - 1) * Math.min(26, seats.half(s.y));
    s.z = 0.75 + 1.5 * chance() ** 2;
    s.age = 0;
    s.life = 5 + 8 * chance();
    s.glow = 0.25 + 0.75 * chance() ** 2;
  };
  seeds.forEach((s) => { release(s); s.age = s.life * chance(); });
  const blow = (dt: number, live: readonly Whirl[]) => {
    seeds.forEach((s, i) => {
      if ((s.age += dt) > s.life) release(s);
      const [u, v] = windAt(live, s.x, s.y);
      const [p, q] = windAt(live, s.x + u * dt * 0.4, s.y + v * dt * 0.4);
      s.x += p * dt * 0.8;
      s.y += q * dt * 0.8;
      seedAt.setXYZ(i, s.x, s.y, s.z + 0.12 * Math.sin(s.age * 1.3 + i));
      seedGo.setXYZ(i, p, q, s.glow * smooth(s.age / 1.2) * smooth((s.life - s.age) / 1.2));
    });
    seedAt.needsUpdate = seedGo.needsUpdate = true;
  };

  const lantern = { uAt: { value: new THREE.Vector3() }, uBright: { value: 0 } };
  add(new THREE.PlaneGeometry(2, 2), LAMP_VERTEX, LAMP_FRAGMENT, lantern, { ...GLOWING, depthTest: false }).renderOrder = 6;

  // ---- the wind: each place in the list moves softly towards the whirl that is wanted there
  const now: Whirl[] = Array.from({ length: SLOTS }, () => ({ x: 0, y: -900, core: 2, turn: 0, out: 0 }));
  const wanted: (Whirl | null)[] = now.map(() => null);
  let next = 0;
  const settle = (dt: number) => {
    let changed = false;
    now.forEach((w, i) => {
      const goal = wanted[i];
      const here = goal !== null && Math.hypot(goal.x - w.x, goal.y - w.y) < 0.01;
      const still = Math.abs(w.turn) + Math.abs(w.out) < 0.4;
      if (goal && !here && still) { Object.assign(w, goal, { turn: 0, out: 0 }); changed = true; }
      const [turn, out] = goal && Math.hypot(goal.x - w.x, goal.y - w.y) < 0.01 ? [goal.turn, goal.out] : [0, 0];
      const e = calm ? 1 : 1 - Math.exp(-dt * (goal && here ? 1.5 : 4));
      const [a, b] = [turn - w.turn, out - w.out];
      if (a || b) {
        const close = Math.abs(a) + Math.abs(b) < 0.02;
        w.turn = close ? turn : w.turn + a * e;
        w.out = close ? out : w.out + b * e;
        changed = true;
      }
      whirls[i].set(w.x, w.y, w.core, 0);
      powers[i].set(w.turn, w.out);
    });
    return changed;
  };
  const pictures = PICTURES(small);
  const arrange = (list: readonly Whirl[]) => { wanted.forEach((_, i) => { wanted[i] = list[i] ?? null; }); next = list.length; };

  // ---- the loop and its two totals
  let kind: Kind = 'turning';
  let edge: Tally | null = null;
  let inside: Tally | null = null;
  let round: P2[] | null = null;
  let drawing: P2[] | null = null;
  const done = { edge: 0, inside: 0 };                      // how much of each total has been added up
  const pace = { edge: 0, inside: 0 };                      // and how fast that goes on, in shares a second
  let spoken = true;
  const measure = () => {
    if (!round) return;
    edge = edgeTally(now, round);
    inside = insideTally(now, round);
  };
  const lay = (points: P2[] | null, seconds: { edge: number; inside: number }) => {
    round = points;
    loop.lay(points ?? [], true);
    done.edge = done.inside = calm ? 1 : 0;
    pace.edge = seconds.edge ? 1 / seconds.edge : 0;
    pace.inside = seconds.inside ? 1 / seconds.inside : 0;
    spoken = false;
    measure();
  };

  let clock = 0;
  let free = calm;
  let touched = -1e3;
  let played = 0;
  let shown = 0;
  let wheelAt: P2 = [pictures[0].whirls[0].x, pictures[0].whirls[0].y];
  let wheelGoal = wheelAt;
  let spin = 0.3;
  const panel = createPanel(container, small, (k) => {
    takeOver();
    kind = k;
    panel.mark(k);
    say(SWITCHED[k]);
    if (round) { done.edge = done.inside = calm ? 1 : 0; pace.edge = pace.inside = 1 / 1.4; spoken = false; }
  });
  panel.mark(kind);
  const begin = () => { if (!free) { free = true; panel.show(); } };
  /** The visitor has the field from here on */
  const takeOver = () => {
    if (!free) {
      if (!wanted[1]) arrange(pictures[0].whirls);
      wanted[0] = pictures[0].whirls[0];
      kind = 'turning';
      panel.mark(kind);
      if (round) { pace.edge = pace.inside = 1; }
    }
    begin();
    touched = clock;
  };

  const cues: { at: number; go: () => void }[] = [
    { at: TIMES.whirl - 2.6, go: () => { wanted[0] = pictures[0].whirls[0]; } },
    { at: TIMES.whirl - 0.4, go: () => { [1, 2].forEach((i) => { wanted[i] = pictures[0].whirls[i]; }); } },
    { at: TIMES.whirl + 1.2, go: () => arrange(pictures[0].whirls) },
    { at: TIMES.edge, go: () => lay(pictures[0].loop, { edge: 6.6, inside: 0 }) },
    { at: TIMES.inside + 0.6, go: () => { pace.inside = 1 / 4.6; } },
    { at: TIMES.storm, go: () => {
      wanted[0] = { ...pictures[0].whirls[0], turn: 0, out: 190 };
      kind = 'spreading';
      panel.mark(kind);
      done.edge = done.inside = 0;
      pace.edge = pace.inside = 1 / 4;
    } },
    { at: TIMES.over, go: () => {
      wanted[0] = pictures[0].whirls[0];
      kind = 'turning';
      panel.mark(kind);
      done.edge = done.inside = 0;
      pace.edge = pace.inside = 1 / 2.5;
      begin();
      played = clock;
      if (small) say(INVITE_FINGER);
    } },
  ];
  if (calm) {
    arrange(pictures[0].whirls);
    settle(1);
    settle(1);
    comb.draw();
    lay(pictures[0].loop, { edge: 1, inside: 1 });
    panel.show();
    blow(0, now);
    if (small) say(INVITE_FINGER);
  }

  comb.draw();

  // ---- the eye's path
  let out = calm ? 3 : 0;   // 0 low, 1 above the whole field, 2 by the wheel, 3 above again
  const STOPS = [LOW, HIGH, NEAR, HIGH];
  const path = () => {
    if (free) return Math.min(3, out < 1 ? 1 : out);
    return smooth((clock - TIMES.field + 0.4) / 6.6) + smooth((clock - TIMES.whirl + 0.6) / 4.6) + smooth((clock - TIMES.edge + 1.2) / 4.2);
  };
  const pose = () => {
    const i = Math.min(2, Math.floor(out));
    const p = blend(STOPS[i], STOPS[i + 1], Math.min(1, out - i));
    const sway = calm ? 0 : Math.sin(clock * 0.11);
    camera.position.set(p.eye[0] + sway * 0.045 * p.eye[2], p.eye[1], p.eye[2] * (1 + (calm ? 0 : 0.012 * Math.sin(clock * 0.17))));
    const turn = p.turn - sway * 0.016;
    camera.fov = p.view;
    camera.lookAt(camera.position.x + Math.sin(turn) * Math.cos(p.tilt), camera.position.y + Math.cos(turn) * Math.cos(p.tilt), camera.position.z + Math.sin(p.tilt));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };

  stage.run((dt, time) => {
    clock = time;
    if (!free) while (cues[0] && clock > cues[0].at) cues.shift()!.go();
    else if (!calm && !drawing && clock - touched > PATIENCE && clock - played > TURN) {
      played = clock;
      const picture = pictures[++shown % pictures.length];
      arrange(picture.whirls);
      lay(picture.loop, { edge: 5, inside: 5 });
      wheelGoal = [picture.whirls[0].x, picture.whirls[0].y];
    }

    if (!calm) uniforms.uTime.value = 20 + clock;
    if (settle(dt)) { measure(); comb.draw(); }
    if (!calm) blow(dt, now);

    // Going up from the ears, the eye may be hurried by the visitor
    out = calm ? 3 : free && out < 3 ? Math.min(3, out < 1 ? out + dt / 2.4 : Math.max(out, 2) + dt / 2.4) : path();
    pose();
    uniforms.uGrown.value = smooth((camera.position.z - 0.85) / 0.9);
    pixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / stage.rows;
    land.position.set(camera.position.x, camera.position.y, 0);
    land.updateMatrixWorld();

    // The totals grow as the walker goes round and as the light sweeps over the ground inside
    done.edge = Math.min(1, done.edge + dt * pace.edge);
    done.inside = Math.min(1, done.inside + dt * pace.inside);
    const laid = drawing ? 1 : round ? 1 : 0;
    const e = calm ? 1 : Math.min(1, dt * 5);
    uniforms.uLoop.value += (laid * (drawing ? 1 : Math.min(1, 0.25 + done.edge)) - uniforms.uLoop.value) * e;
    loop.shine(uniforms.uLoop.value * 1.05);
    uniforms.uKind.value += ((kind === 'turning' ? 0 : 1) - uniforms.uKind.value) * e;
    const first = !free && clock < TIMES.edge + 7;
    loop.uniforms.uDrawn.value = drawing || !first ? 1 : done.edge;
    const walked = done.edge < 1 ? done.edge : (clock * 0.055) % 1;
    loop.uniforms.uHead.value = drawing || calm ? -1 : walked;
    if (round && edge && inside && !drawing) {
      const left = inside.at[0], right = inside.at[inside.at.length - 1];
      const swept = left + (right - left) * done.inside;
      uniforms.uSwept.value.set(done.inside < 1 ? swept : 99, done.inside > 0 ? 1 : 0);
      const a = readTally(edge, kind, done.edge);
      const b = done.inside > 0 ? readTally(inside, kind, swept) : null;
      panel.tell(kind, a, b);
      if (done.edge === 1 && done.inside === 1 && !spoken) { spoken = true; panel.read(kind, a, b!); }
      const at = walked * round.length;
      const [p, q] = [round[Math.floor(at) % round.length], round[(Math.floor(at) + 1) % round.length]];
      const t = at % 1;
      lantern.uAt.value.set(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0.55);
    } else { uniforms.uSwept.value.y = 0; if (drawing || !round) panel.tell(kind, null, null); }
    const lit = round && !drawing && !calm ? (done.edge < 1 ? 1 : 0.45) : 0;
    lantern.uBright.value += (lit - lantern.uBright.value) * e;

    // The wheel turns at half the curl, as a tiny wheel would. It is carried out of sight from one place to the next.
    const moving = Math.hypot(wheelGoal[0] - wheelAt[0], wheelGoal[1] - wheelAt[1]) > 0.01;
    const there = !moving && (free || clock > TIMES.whirl - 0.5) ? 1 : 0;
    paper.uThere.value += (there - paper.uThere.value) * (calm ? 1 : Math.min(1, dt * 3.5));
    if (moving && (calm || paper.uThere.value < 0.03)) { wheelAt = wheelGoal; if (calm) paper.uThere.value = 1; }
    if (!calm) spin += (curlOfWind(now, wheelAt[0], wheelAt[1]) / 2) * dt;
    wheel.position.set(wheelAt[0], wheelAt[1], WHEEL.high);
    wheel.rotation.z = spin;
    stand.position.set(wheelAt[0], wheelAt[1], 0);
    wheel.visible = stand.visible = paper.uThere.value > 0.02;
  });

  // ---- touch
  const ray = new THREE.Raycaster();
  const level = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.42);
  const spot = new THREE.Vector3();
  const onField = (x: number, y: number): P2 | null => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    if (!ray.ray.intersectPlane(level, spot) || spot.y > 48 || Math.abs(spot.x) > 30) return null;
    return [spot.x, Math.max(spot.y, 0)];
  };
  const said = { turning: 0, spreading: 0, tapTurning: 0, tapSpreading: 0 };
  const tellLoop = () => {
    if (!round || !edge) return;
    const total = edge[kind][edge[kind].length - 1];
    if (crossesItself(round)) { say(CROSSED); return; }
    if (kind === 'turning' && Math.abs(total) < 6) { say(NOTHING); return; }
    say(LOOPS[kind][said[kind]++ % LOOPS[kind].length]);
  };
  const letGo = () => {
    if (!drawing) return;
    const stroke = drawing;
    drawing = null;
    touched = clock;
    const tidy = tidyLoop(stroke);
    if (!tidy) { lay(null, { edge: 0, inside: 0 }); say(SMALL); return; }
    lay(tidy, { edge: 2.2, inside: 2.2 });
    tellLoop();
  };
  /** The browser took the finger to scroll the page: put back the loop that was there */
  let before: P2[] | null = null;
  const drop = () => { if (drawing) { drawing = null; lay(before, { edge: 1, inside: 1 }); } };
  const sized = (e: KeyboardEvent) => {
    const k = { '+': 1.12, '=': 1.12, '-': 1 / 1.12, _: 1 / 1.12 }[e.key];
    if (!k) return;
    e.preventDefault();
    byKeys(0, 0, k);
  };
  container.addEventListener('pointerup', letGo);
  container.addEventListener('pointercancel', drop);
  container.addEventListener('keydown', sized);

  /** A round loop that the keyboard moves about */
  let ring: { x: number; y: number; size: number } | null = null;
  const byKeys = (dx: number, dy: number, k: number) => {
    takeOver();
    if (!ring) { ring = { x: pictures[0].whirls[0].x, y: pictures[0].whirls[0].y, size: 3.6 }; say(KEYS); }
    ring.x = Math.min(24, Math.max(-24, ring.x + dx));
    ring.y = Math.min(40, Math.max(3, ring.y + dy));
    ring.size = Math.min(9, Math.max(0.8, ring.size * k));
    lay(blob(ring.x, ring.y, ring.size, 0, 0), { edge: 0.5, inside: 0.5 });
  };

  let sideways = 0;
  const down = () => { sideways = 0; };
  container.addEventListener('pointerdown', down);

  return {
    drag(dx, dy, at) {
      if (!at) { byKeys(-dx * 0.02, dy * 0.03, 1); return; }
      sideways += Math.abs(dx) + Math.abs(dy);
      if (!drawing) {
        if (sideways < 8) return;
        takeOver();
        // From close by, wait until the whole field is in view
        if (out < 2.9) return;
        before = round;
        ring = null;
        drawing = [];
        say('Let go to close the loop.');
      }
      touched = clock;
      const p = onField(at.x, at.y);
      const last = drawing[drawing.length - 1];
      if (!p || (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.12) || drawing.length > 500) return;
      drawing.push(p);
      loop.lay(drawing, false);
    },
    tap(x, y) {
      const early = out < 2.9 && !calm;
      takeOver();
      const p: P2 | null = ring ? [ring.x, ring.y] : onField(x, y);
      if (early || !p) { say(small ? INVITE_FINGER : OPENING[OPENING.length - 1][1]); return; }
      const count = kind === 'turning' ? said.tapTurning++ : said.tapSpreading++;
      const way = count % 2 ? -1 : 1;
      const whirl: Whirl = { x: p[0], y: p[1], core: 2.1, turn: kind === 'turning' ? 100 * way : 0, out: kind === 'turning' ? -24 : 100 * way };
      // One set down on top of another takes its place
      const near = wanted.findIndex((w) => w !== null && Math.hypot(w.x - p[0], w.y - p[1]) < 2.2);
      const slot = near >= 0 ? near : next++ % SLOTS;
      wanted[slot] = whirl;
      wheelGoal = p;
      if (calm) { settle(1); settle(1); measure(); comb.draw(); }
      if (kind === 'turning') say(count === 0 || count === 1 ? TAPS.turning[count] : TAPS.turning[2 + (count % 2)]);
      else say(TAPS.spreading[count % 2]);
    },
    dispose() {
      container.removeEventListener('pointerup', letGo);
      container.removeEventListener('pointercancel', drop);
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('keydown', sized);
      panel.dispose();
      loop.dispose();
      comb.dispose();
      stage.dispose();
    },
  };
}
