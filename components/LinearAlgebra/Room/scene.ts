import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { cross, det, identity, matMul, matVec, norm, vScale, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { rotationAxis, scaling3 } from '@/lib/linear-algebra/maps';
import { between, keptLines, partOf, pressFlat, pull, reach, stretchAlong, within, type Kept } from '@/lib/linear-algebra/murmuration';
import { cloudTexture, ON_LINE, plantReeds, sowFlock, sowMarked } from './flock';
import { createPanel } from './panel';
import { growReeds } from './reeds';
import {
  BACKDROP_FRAGMENT, BACKDROP_VERTEX, BIRD_FRAGMENT, FLOCK_VERTEX, MARKED_VERTEX, REED_FRAGMENT, REED_VERTEX, STRAND_FRAGMENT, STRAND_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX,
} from './shaders';
import {
  AFRESH, AGAIN, CHOSEN, FLATTENED, HOLDING, HOME, INVITE, INVITE_FINGER, KEYS, PULLED, ROUNDING, TIMES, type Named,
} from './words';

/** Left alone for this long, the flock takes up another matrix by itself, and then this often */
const PATIENCE = 30;
const TURN = 11;
const VIEW = 36;
const HALF = Math.tan((VIEW * Math.PI) / 360);
/** The height of the eye over the water, when the flock has a radius of 1 */
const EYE = 0.12;

const on = (m: Matrix, v: Vec) => matVec(m, v) as Vec;
const times = (a: Matrix, b: Matrix) => matMul(a, b) as Matrix;
const unit = (v: Vec) => vScale(v, 1 / norm(v));
const ROUND = identity(3);

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.24, radius: 0.55, threshold: 1.1 }, sharpness: { max: small ? 2 : 1.5, min: 0.7 }, samples: 0, glow: 0,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.fov = VIEW;
  camera.near = 0.02;
  camera.far = 200;

  // ---- the matrices. On an upright screen the strongest line stands steeper, to fill the height.
  const upright = container.clientHeight > container.clientWidth * 1.15;
  const HIGH = upright ? 1.86 : 1.13;            // the middle of the flock over the water
  const LIMIT = { height: HIGH - 0.1, length: upright ? 2.5 : 2.9 };
  const tilt = rotationAxis([0, 0, 1], upright ? 0.62 : 0)!;
  const facing = (v: Vec) => unit(on(tilt, v));
  const LINES = [facing([0.955, 0.235, 0.18]), facing([-0.42, 0.86, 0.30]), facing([0.30, -0.42, 0.86])];
  const AXIS = facing([0.62, 0.74, 0.26]);
  const RULES: Record<Named, Matrix> = {
    stretch: stretchAlong(LINES, upright ? [1.34, 0.88, 0.62] : [1.42, 0.88, 0.62]),
    shear: [[1, 0.95, 0], [0, 1, 0], [0, 0, 1]],
    rotate: rotationAxis(AXIS, 2.1)!,
    flatten: stretchAlong([LINES[0], unit([-0.10, 0.16, 0.98]), LINES[1]], [1.35, 0.9, 0]),
  };
  const FIRST = unit(upright ? [-0.60, 0.62, 0.50] : [-0.66, 0.55, 0.51]);
  const home = new THREE.Vector3(0, HIGH, 0);

  // ---- the picture
  const cloud = cloudTexture();
  const vectors = (n: number) => ({ value: Array.from({ length: n }, () => new THREE.Vector3()) });
  const air = {
    uCloud: { value: cloud }, uTime: { value: 40 }, uShape: { value: new THREE.Matrix3() }, uRate: { value: new THREE.Matrix3() }, uHome: { value: home },
    uScale: { value: 1000 }, uSpan: { value: upright ? 0.0180 : 0.0132 }, uTurn: { value: 1.2 }, uTurning: { value: 0 }, uGather: { value: calm ? 1 : 0 },
    uKeep: vectors(3), uKeepOn: { value: new THREE.Vector3() }, uLevel: { value: new THREE.Vector4(0, 1, 0, 0) },
    uMiddle: vectors(5), uAlong: vectors(5), uAcross: vectors(5), uBright: { value: [0, 0, 0, 0, 1] }, uFirst: { value: 0 }, uDrift: { value: 0 }, uFill: { value: [1, 1, 1] }, uBank: { value: new THREE.Vector3() },
  };
  const LAID = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const;
  const mirror = new THREE.Scene();
  const add = <T extends THREE.Object3D & { material: unknown }>(object: T, order: number, vertexShader: string, fragmentShader: string, extra: Record<string, THREE.IUniform> = {}) => {
    // Everything is drawn twice: in the air, and upside down for the water
    const two = [1, -1].map((side) => {
      const copy = side > 0 ? object : object.clone();
      copy.material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...air, ...extra, uSide: { value: side } }, ...LAID });
      copy.frustumCulled = false;
      copy.renderOrder = order;
      (side > 0 ? scene : mirror).add(copy);
      return copy;
    });
    return two[0];
  };
  const backdrop = {
    uCloud: air.uCloud, uTime: air.uTime, uLook: { value: new THREE.Matrix3() }, uEye: { value: camera.position }, uMirror: { value: null as THREE.Texture | null },
  };
  const back = screenFiller(new THREE.ShaderMaterial({ vertexShader: BACKDROP_VERTEX, fragmentShader: BACKDROP_FRAGMENT, uniforms: backdrop, depthTest: false, depthWrite: false }));
  back.renderOrder = -10;
  scene.add(back);
  const water = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  backdrop.uMirror.value = water.texture;

  // The golden lines run through the middle of the flock: half of it is drawn behind them, and half in front
  const birds = sowFlock(small ? 60000 : 130000);
  add(new THREE.Points(birds), 2, FLOCK_VERTEX, BIRD_FRAGMENT, { uLayer: { value: -1 }, uFine: { value: 7 } });
  add(new THREE.Points(birds), 5, FLOCK_VERTEX, BIRD_FRAGMENT, { uLayer: { value: 1 }, uFine: { value: 7 } });
  const marked = sowMarked();
  // Drawn once inside the flock, and once more, faintly, through the birds in front
  add(new THREE.Points(marked), 4, MARKED_VERTEX, BIRD_FRAGMENT, { uShare: { value: 1 }, uFine: { value: 3.4 } });
  add(new THREE.Points(marked), 5.5, MARKED_VERTEX, BIRD_FRAGMENT, { uShare: { value: 0.36 }, uFine: { value: 3.4 } });

  const wide = Math.max(0.45, container.clientWidth / Math.max(1, container.clientHeight));
  let distance = 8;                // from the eye to the flock, once it is out over the water
  const measure = () => {
    const across = upright ? Math.min(size.w * 0.285, size.h * 0.140) : Math.min(size.h * 0.220, size.w * 0.150);
    distance = size.h / (2 * HALF * across);
  };
  measure();
  add(new THREE.Mesh(plantReeds(HALF * wide, small)), 6, REED_VERTEX, REED_FRAGMENT);
  // One small group close by, in front of the light and clear of the numbers and buttons
  add(new THREE.Mesh(growReeds(upright
    ? { across: [0.80, 0.95], away: [3.3, 3.8], tall: [0.24, 0.40], stems: 7, stout: 0.0050 }
    : { across: [0.815, 0.915], away: [0.78, 1.0], tall: [0.145, 0.215], stems: 11, stout: 0.0036 }, HALF * wide)), 7, STRAND_VERTEX, STRAND_FRAGMENT);

  const strands = new THREE.BufferGeometry();
  const quads = [0, 1, 2, 3, 4].flatMap((i) => [[0, -1], [1, -1], [0, 1], [0, 1], [1, -1], [1, 1]].map(([t, s]) => [t, i, s]));
  strands.setAttribute('position', new THREE.Float32BufferAttribute(quads.flatMap(([t]) => [t, 0, 0]), 3));
  strands.setAttribute('aWhich', new THREE.Float32BufferAttribute(quads.flatMap(([, i, s]) => [i, s]), 2));
  const threads = { uFrom: vectors(5), uTo: vectors(5), uTint: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 1)) }, uPixel: { value: new THREE.Vector2(1, 1) } };
  const strand = new THREE.Mesh(strands, new THREE.ShaderMaterial({ vertexShader: THREAD_VERTEX, fragmentShader: THREAD_FRAGMENT, uniforms: threads, ...LAID }));
  strand.frustumCulled = false;
  strand.renderOrder = 3;
  scene.add(strand);

  // ---- the matrix in force, and how it changes: by an act of a matrix, or after the finger
  let shape: Matrix = ROUND;
  let speed: Matrix = scaling3(0, 0, 0);
  let goal: Matrix = ROUND;
  let act: { at: (t: number) => Matrix; seconds: number; t: number } | null = null;
  const queue: { to: Matrix; rule: Matrix | null; seconds: number; lit: boolean; starts?: string; ends?: string }[] = [];
  /** The matrix that a tap applies again */
  let rule: Matrix = RULES.stretch;
  let named: Named | null = 'stretch';
  let kept: Kept = { lines: [], plane: null, all: true };
  let lit = false;
  let spoken = true;
  let ends: string | undefined;    // what is true only once the matrix has finished
  let telling = false;             // the visitor has let go, and the flock is still settling

  const fits = (m: Matrix) => { const r = reach(m); return r.height <= LIMIT.height && r.length <= LIMIT.length; };
  const send = (to: Matrix, by: Matrix | null, seconds: number, show = true, starts?: string, after?: string) => queue.push({ to, rule: by, seconds, lit: show, starts, ends: after });
  const next = () => {
    const step = queue.shift();
    if (!step) return;
    const from = goal;
    goal = step.to;
    lit = step.lit;
    if (step.lit) kept = keptLines(step.rule && !fits(goal) ? step.rule : goal);
    spoken = !step.lit;
    if (step.starts) say(step.starts);
    ends = step.ends;
    act = { at: step.rule ? (t) => times(partOf(step.rule!, t), from) : (t) => between(from, step.to, t), seconds: step.seconds, t: 0 };
    if (calm) { shape = goal; act = null; if (ends) say(ends); }
  };
  /** Start afresh from what is on the screen */
  const stop = () => { queue.length = 0; goal = shape; act = null; telling = false; ends = undefined; };
  const round = () => norm(goal.map((row, i) => norm(row.map((x, j) => x - ROUND[i][j])))) < 1e-6;
  const toRound = (seconds: number, words?: string) => { if (!round()) send(ROUND, null, seconds, false, words); };
  const choose = (name: Named, seconds = 3.4, aloud = false) => {
    stop();
    rule = RULES[name];
    named = name;
    panel.mark(name);
    toRound(1.5, aloud ? ROUNDING : undefined);
    send(rule, rule, seconds, true, aloud ? CHOSEN[name][0] : undefined, aloud && name === 'flatten' ? FLATTENED : undefined);
  };
  /** Apply the matrix in hand once more. When the flock has no more room, it goes back to the ball first. */
  const again = (aloud = false) => {
    stop();
    const more = times(rule, goal);
    if (!fits(more)) {
      toRound(1.5, aloud ? HOME : undefined);
      send(rule, rule, 2.6, true, aloud ? AFRESH : undefined);
      return;
    }
    send(more, rule, 2.6, true, aloud ? (named ? CHOSEN[named][1] : AGAIN) : undefined);
  };

  let clock = 0;
  let free = calm;
  let touched = -1e3;
  let played = 0;
  let shown = 0;
  let arrived = calm ? 1 : 0;      // 0 beside the first bird, 1 across the water
  let first: Vec = FIRST;
  let ghost = 0;                   // the first bird's old arrow, drawn to compare
  let row = 0;                     // the plain straight line of birds
  const shine = { first: calm ? 0 : 1, arrow: 0, ghost: 0, row: 0 };

  const panel = createPanel(container, small, (name) => {
    const once = named === name && !queue.length && free;
    takeOver();
    if (once) again(true);
    else choose(name, 3.4, true);
  });
  const begin = () => { if (!free) { free = true; ghost = row = 0; panel.showChoice(); panel.showNumbers(true); panel.mark(named); } };
  const takeOver = () => { begin(); touched = clock; };

  const cues: { at: number; go: () => void }[] = [
    { at: TIMES.matrix - 0.6, go: () => { row = 1; } },
    { at: TIMES.matrix + 1.6, go: () => { ghost = 1; send(RULES.stretch, RULES.stretch, 4.6, false); } },
    { at: TIMES.lines - 0.2, go: () => { row = 0; send(ROUND, null, 1.8, false); } },
    { at: TIMES.lines + 2.0, go: () => { panel.showNumbers(true); send(RULES.stretch, RULES.stretch, 4.4); } },
    { at: TIMES.again + 1.4, go: () => { ghost = 0; const two = times(RULES.stretch, RULES.stretch); send(two, RULES.stretch, 2.3); send(times(RULES.stretch, two), RULES.stretch, 2.3); } },
    { at: TIMES.turn - 0.4, go: () => { send(ROUND, null, 1.9, false); send(RULES.rotate, RULES.rotate, 5.0); } },
    { at: TIMES.over, go: () => { named = 'stretch'; rule = RULES.stretch; begin(); choose('stretch', 2.6); send(times(rule, rule), rule, 2.4); played = clock + 4; if (small) say(INVITE_FINGER); } },
  ];
  if (calm) {
    const two = times(rule, rule);
    shape = goal = two;
    kept = keptLines(two);
    lit = true;
    panel.showNumbers(true);
    panel.showChoice();
    panel.mark(named);
    panel.tell(two, kept);
    if (small) say(INVITE_FINGER);
  }

  // ---- the golden lines: three places, each with a line that is there, and a light that comes and goes
  const slots = [0, 1, 2].map(() => ({ along: null as Vec | null, across: null as Vec | null, light: 0 }));
  const lightLines = (dt: number) => {
    const wanted: { along: Vec; across: Vec | null }[] = !lit || kept.all ? []
      : [...(kept.plane ? [{ along: kept.plane.across[0], across: kept.plane.across[1] }] : []), ...kept.lines.map((l) => ({ along: l.direction, across: null }))];
    const e = calm ? 1 : Math.min(1, dt * (held || !lit ? 9 : 3.2));
    const taken = new Set<number>();
    // Each line keeps the place of the line that it grew out of
    slots.forEach((s) => {
      let best = -1;
      let near = 0.94;
      if (s.along) wanted.forEach((w, i) => { const d = Math.abs(w.along.reduce((t, x, k) => t + x * s.along![k], 0)); if (!taken.has(i) && !w.across === !s.across && d > near) { near = d; best = i; } });
      if (best >= 0) {
        taken.add(best);
        const w = wanted[best];
        const way = w.along.reduce((t, x, k) => t + x * s.along![k], 0) < 0 ? -1 : 1;
        s.along = vScale(w.along, way);
        s.across = w.across;
      }
      s.light += ((best >= 0 ? 1 : 0) - s.light) * e;
      if (best < 0 && s.light < 0.02) { s.along = null; s.light = 0; }
    });
    wanted.forEach((w, i) => { if (!taken.has(i)) { const s = slots.find((x) => !x.along); if (s) { s.along = w.along; s.across = w.across; if (calm) s.light = 1; } } });
    air.uLevel.value.w = 0;
    slots.forEach((s, i) => {
      const along = s.along ?? [0, 0, 0];
      air.uAlong.value[i].fromArray(along);
      air.uAcross.value[i].fromArray(s.across ?? [0, 0, 0]);
      air.uKeep.value[i].fromArray(along);
      air.uKeepOn.value.setComponent(i, s.across ? 0 : s.light);
      if (s.across) air.uLevel.value.set(...(unit(cross(along, s.across)) as [number, number, number]), s.light);
      air.uBright.value[i] = s.light;
      const tip = on(shape, along);
      // A line that points towards us is short in the picture, and needs fewer birds
      const [a, b] = [1, -1].map((k) => new THREE.Vector3().fromArray(vScale(tip, k)).add(home).project(camera));
      const long = Math.hypot((a.x - b.x) * size.w, (a.y - b.y) * size.h) / 2;
      air.uFill.value[i] = Math.min(1, long / (ON_LINE * (small ? 3.6 : 4.6)));
      const glow = s.across ? 0 : s.light * 0.07 * smooth(long / 200);
      threads.uFrom.value[i].fromArray(vScale(tip, -1.02)).add(home);
      threads.uTo.value[i].fromArray(vScale(tip, 1.02)).add(home);
      threads.uTint.value[i].set(0.62 * glow, 0.33 * glow, 0.09 * glow, small ? 6 : 8);
    });
  };

  // ---- the eye: beside the first bird, then out over the water
  const wideEye = new THREE.Vector3();
  const nearEye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const bird = new THREE.Vector3();
  const wideWay = new THREE.Vector3();
  const pose = () => {
    const t = smooth(arrived);
    const sway = calm ? 0 : Math.sin(clock * 0.09);
    const d = distance;
    // The horizon lies a little below the middle of the picture
    const pitch = Math.atan((upright ? 0.47 : 0.29) * HALF);
    const round = 0.05 * sway;
    wideEye.set(d * Math.sin(round), EYE + (calm ? 0 : 0.012 * Math.sin(clock * 0.13)), d * Math.cos(round));
    air.uBank.value.set(wideEye.x, wideEye.z, round);
    wideWay.set(-Math.sin(round) * Math.cos(pitch), Math.sin(pitch), -Math.cos(round) * Math.cos(pitch));
    bird.fromArray(on(shape, FIRST)).add(home);
    const close = upright ? 0.21 : 0.17;
    nearEye.set(bird.x + close * 0.30 + 0.01 * Math.sin(clock * 0.5), bird.y - close * 0.10, bird.z + close);
    camera.position.lerpVectors(nearEye, wideEye, (Math.exp(4.2 * t) - 1) / (Math.exp(4.2) - 1));
    // Look at the bird, then level out to the whole view
    look.copy(bird).sub(camera.position).normalize();
    look.y += (upright ? 0.10 : 0.02) * (1 - t);
    look.lerp(wideWay, smooth((arrived - 0.25) / 0.75)).normalize().add(camera.position);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const [x, y, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    camera.matrixWorld.extractBasis(x, y, z);
    x.multiplyScalar(HALF * camera.aspect);
    y.multiplyScalar(HALF);
    z.negate();
    backdrop.uLook.value.set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
  };

  // ---- the finger holds one bird
  let held: { v: Vec; start: Matrix; at: THREE.Vector3; plane: THREE.Plane } | null = null;
  let last = ROUND;

  const step = (dt: number) => {
    last = shape;
    if (!act && queue.length) next();
    if (act) {
      act.t = Math.min(1, act.t + dt / act.seconds);
      shape = act.at(smooth(act.t));
      if (act.t === 1) { shape = goal; act = null; if (ends) say(ends); ends = undefined; }
      speed = shape.map((r, i) => r.map((x, j) => (x - last[i][j]) / Math.max(dt, 1e-3)));
    } else if (calm) shape = goal;
    else {
      // After the finger the flock swings a little before it settles
      const [pullBack, drag] = [70, 11];
      speed = speed.map((r, i) => r.map((x, j) => x + ((goal[i][j] - shape[i][j]) * pullBack - x * drag) * dt));
      shape = shape.map((r, i) => r.map((x, j) => x + speed[i][j] * dt));
      const off = Math.max(...shape.flatMap((r, i) => r.map((x, j) => Math.abs(x - goal[i][j]) + 0.1 * Math.abs(speed[i][j]))));
      if (!held && off < 0.003) { shape = goal; speed = scaling3(0, 0, 0); }
      // Lines and numbers are those of the matrix at this moment, not of the one it is settling to
      if (lit && !queue.length) kept = keptLines(shape);
    }
    const s = shape.flat() as Parameters<THREE.Matrix3['set']>;
    air.uShape.value.set(...s);
    air.uRate.value.set(...(speed.flat() as Parameters<THREE.Matrix3['set']>));
    return Math.min(1, norm(speed.map(norm)) / 0.8);
  };

  let turning = 0.1;
  if (calm) air.uTurn.value = 1.2;
  stage.run((dt, time) => {
    clock = time;
    if (!free) while (cues[0] && clock > cues[0].at) cues.shift()!.go();
    else if (!calm && !held && clock - touched > PATIENCE && clock - played > TURN) {
      // Left alone, it goes on by itself: a matrix, the same again, and then another
      played = clock;
      shown++;
      say(small ? INVITE_FINGER : INVITE);
      const name = (['rotate', 'stretch', 'shear', 'stretch'] as const)[Math.floor(shown / 2) % 4];
      if (shown % 2 && named === name) again();
      else choose(name);
    }
    const busy = step(dt);
    if (!calm) {
      air.uTime.value = 40 + clock;
      // While a matrix acts, the flock hardly turns within its shape, so that what is seen is the matrix
      turning += ((0.135 * (1 - 0.85 * busy)) - turning) * Math.min(1, dt * 2.5);
      air.uTurn.value += turning * dt;
      air.uTurning.value = turning;
      air.uDrift.value += 0.02 * dt;
      air.uGather.value = free ? Math.min(1, air.uGather.value + dt / 3.5) : Math.min(1, Math.max(0, (clock - TIMES.flock + 1.6) / 8.0));
      arrived = free ? Math.min(1, arrived + dt / 2.5) : Math.min(1, Math.max(0, (clock - TIMES.flock + 2.4) / 5.2));
    }
    pose();
    air.uScale.value = stage.rows / (2 * HALF);
    threads.uPixel.value.set(size.w, size.h);

    lightLines(dt);
    panel.tell(shape, !lit ? null : act ? keptNow() : kept);
    if (telling && !held && shape === goal) { telling = false; tellPulled(); }
    if (!act && !queue.length && !held && shape === goal && !spoken) { spoken = true; panel.read(goal, kept); }

    // The first bird, its arrow, and the arrow it had before
    const e = calm ? 1 : Math.min(1, dt * 2.2);
    const story = !free;
    shine.arrow += ((story ? (clock > 2.4 && clock < TIMES.again + 1 ? 1 : 0) : held ? 1 : 0.0) - shine.arrow) * e;
    shine.ghost += ((story ? ghost : 0) - shine.ghost) * e;
    shine.row += (row - shine.row) * e;
    air.uFirst.value += ((arrived > 0.55 ? 1 : 0) - air.uFirst.value) * e;
    air.uMiddle.value[4].fromArray(first);
    air.uMiddle.value[3].set(0.04, upright ? -0.42 : -0.50, 0.55);
    air.uAlong.value[3].fromArray(upright ? [0.42, 0.50, -0.05] : [0.60, 0.30, -0.10]);
    air.uBright.value[3] = shine.row;
    const now = on(shape, first);
    threads.uFrom.value[3].copy(home);
    threads.uTo.value[3].fromArray(now).add(home);
    threads.uTint.value[3].set(0.62 * shine.arrow, 0.60 * shine.arrow, 0.58 * shine.arrow, 1.9);
    threads.uFrom.value[4].copy(home);
    threads.uTo.value[4].fromArray(first).add(home);
    threads.uTint.value[4].set(0.13 * shine.ghost, 0.15 * shine.ghost, 0.20 * shine.ghost, 1.7);

    renderer.setRenderTarget(water);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(mirror, camera);
    renderer.setRenderTarget(null);
  }, () => {
    measure();
    water.setSize(Math.ceil(size.w * (small ? 0.75 : 0.6)), Math.ceil(size.h * (small ? 0.75 : 0.6)));
  });

  /** The numbers of the lines while the matrix is still at work: how far their birds are out just now */
  function keptNow(): Kept {
    const factor = (d: Vec) => { const w = on(shape, d); return w.reduce((s, x, i) => s + x * d[i], 0); };
    return { ...kept, lines: kept.lines.map((l) => ({ direction: l.direction, factor: factor(l.direction) })) };
  }

  // ---- touch
  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector3();
  const seat = new THREE.Vector3();
  const aim = (x: number, y: number) => ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
  /** The bird on the edge of the ball that is drawn nearest to this spot */
  const nearest = (x: number, y: number): Vec => {
    let best: Vec = first;
    let least = Infinity;
    for (let i = 0; i < 2400; i++) {
      const h = 1 - (2 * i + 1) / 2400;
      const a = i * 2.399963;
      const r = Math.sqrt(1 - h * h);
      const v = [r * Math.cos(a), h, r * Math.sin(a)];
      const w = on(goal, v);
      seat.fromArray(w).add(home).project(camera);
      const away = Math.hypot(((seat.x + 1) * size.w) / 2 - x, ((1 - seat.y) * size.h) / 2 - y) - 6 * w[2];
      if (away < least) { least = away; best = v; }
    }
    return best;
  };
  const hold = (v: Vec) => {
    stop();
    const at = new THREE.Vector3().fromArray(on(goal, v)).add(home);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), at);
    held = { v, start: goal, at, plane };
    kept = keptLines(goal);
    first = v;
  };
  const pullTo = (to: Vec) => {
    goal = pressFlat(within(held!.start, pull(held!.start, held!.v, to), LIMIT.height, LIMIT.length), 0.06);
    rule = goal;
    lit = true;
    if (named) { named = null; panel.mark(null); }
  };
  let pulls = 0;
  let mirrored = false;
  const tellPulled = () => {
    const d = det(goal);
    const count = kept.lines.length;
    if (Math.abs(d) < 1e-9) say(PULLED.flat);
    else if (d < 0 && !mirrored) say(PULLED.mirrored);
    else if (pulls === 0) say(PULLED.first);
    else if (d < 0 && kept.lines.some((l) => l.factor < 0)) say(PULLED.flipped);
    else if (count === 1 && !kept.plane) say(PULLED.one);
    else say([count === 3 ? PULLED.three : PULLED.slant, PULLED.slant, PULLED.true][pulls % 3]);
    mirrored = d < 0;
    pulls++;
  };
  const letGo = () => {
    if (!held) return;
    held = null;
    touched = clock;
    spoken = false;
    telling = true;
  };
  /** The browser took the finger to scroll the page: put the flock back as it was */
  const drop = () => { if (held) { goal = held.start; held = null; say(small ? INVITE_FINGER : INVITE); } };
  container.addEventListener('pointerup', letGo);
  container.addEventListener('pointercancel', drop);
  let moved = 0;
  let from = { x: 0, y: 0 };
  const down = (e: PointerEvent) => { moved = 0; const box = container.getBoundingClientRect(); from = { x: e.clientX - box.left, y: e.clientY - box.top }; };
  container.addEventListener('pointerdown', down);

  return {
    drag(dx, dy, at) {
      takeOver();
      if (!at) {
        // Arrow keys: the bright bird goes the way of the arrow
        say(KEYS);
        hold(first);
        const to = on(goal, first);
        pullTo([to[0] - dx * 0.004, to[1] + dy * 0.006, to[2]]);
        held = null;
        spoken = false;
        return;
      }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 4 || arrived < 1) return;
      if (!held) { hold(nearest(from.x, from.y)); mirrored = det(goal) < 0; say(HOLDING); }
      aim(at.x, at.y);
      if (!ray.ray.intersectPlane(held!.plane, spot)) return;
      const to = spot.clone().sub(home).toArray();
      aim(from.x, from.y);
      if (!ray.ray.intersectPlane(held!.plane, spot)) return;
      // Move the bird as far as the finger moved, wherever on the flock it took hold
      const grabbed = spot.clone().sub(home).toArray();
      const start = on(held!.start, held!.v);
      pullTo(start.map((x, i) => x + to[i] - grabbed[i]));
    },
    tap() {
      const early = arrived < 1;
      takeOver();
      if (early) { say(small ? INVITE_FINGER : INVITE); return; }
      again(true);
    },
    dispose() {
      container.removeEventListener('pointerup', letGo);
      container.removeEventListener('pointercancel', drop);
      container.removeEventListener('pointerdown', down);
      panel.dispose();
      water.dispose();
      cloud.dispose();
      mirror.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) (m as THREE.Material).dispose(); });
      stage.dispose();
    },
  };
}
