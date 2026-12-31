import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { arrivals, mostLevels, type Plot } from '@/lib/data-structures/cherry';
import { build, search } from '@/lib/data-structures/trees';
import { createGrove } from './grove';
import { createLand, ground, rootsOf } from './land';
import { createPanel } from './panel';
import * as glsl from './shaders';
import { EYE } from './shaders';
import { isSmall, LONG, MOST, said, TIMES } from './words';

/** Left alone for this long, the tree looks for a number of its own choice */
const PATIENCE = 9;
const SPARKS = 110;

type Three = [number, number, number];
/** What the picture shows: its middle and its height, in units at the trunk */
type Frame = [number, number, number];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = isSmall();
  const tall = container.clientHeight > container.clientWidth * 1.15;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.55, threshold: 0.72 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, samples: 4, glow: 0.12,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  const most = small ? MOST.small : MOST.large;
  const plot: Plot = tall ? { wide: 2.72, high: 3.75, deep: 1.9, fork: 1.9, bough: 4.0 } : { wide: 5.0, high: 2.4, deep: 2.2, fork: 1.4, bough: 5.5 };
  const wide = tall ? 0.82 : 1;

  const uniforms = {
    uTime: { value: 0 }, uWind: { value: calm ? 0 : 1 }, uMirror: { value: 1 }, uEye: { value: new THREE.Vector3() }, uClose: { value: 1 }, uTrunk: { value: 0 }, uWither: { value: 0 },
    uLamps: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 2, 0, 0)) }, uGlowAt: { value: new THREE.Vector3() },
    uMoon: { value: new THREE.Vector3(0, 0, -1) }, uDisc: { value: 0.022 }, uInverse: { value: new THREE.Matrix4() }, uSeen: { value: null as THREE.Texture | null }, uRing: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -100, 0)) },
    uCrown: { value: new THREE.Vector4(1, 2, 1, 0) }, uPetal: { value: 0.06 }, uPixel: { value: 100 }, uPage: { value: new THREE.Vector2(1, 1) }, uThick: { value: 5 },
    uHead: { value: 0 }, uGleam: { value: 0 },
  };
  const make = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...more });
  const grove = createGrove(most, plot, EYE, (x, z) => ground(x, z, wide), rootsOf(wide), {
    limb: make(glsl.LIMB_VERTEX, glsl.BARK_FRAGMENT), flower: make(glsl.FLOWER_VERTEX, glsl.FLOWER_FRAGMENT, { side: THREE.DoubleSide }),
  });
  const { mirrored, water, sky } = createLand(uniforms, small, wide);
  // Light is added, and leaves alone what the reflection knows about what it covers
  const glowing = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false } as const;

  // ---- lights
  const sparkShape = new THREE.BufferGeometry();
  const sparkAt = new THREE.BufferAttribute(new Float32Array(3 * SPARKS), 3).setUsage(THREE.DynamicDrawUsage);
  const sparkLight = new THREE.BufferAttribute(new Float32Array(4 * SPARKS), 4).setUsage(THREE.DynamicDrawUsage);
  sparkShape.setAttribute('position', sparkAt);
  sparkShape.setAttribute('aLight', sparkLight);
  const sparks = new THREE.Points(sparkShape, make(glsl.SPARK_VERTEX, glsl.SPARK_FRAGMENT, { ...glowing, depthTest: false }));
  let burning = 0;
  const spark = (p: ArrayLike<number>, colour: Three, power: number, wideness: number) => {
    if (burning >= SPARKS) return;
    sparkAt.setXYZ(burning, p[0], p[1], p[2]);
    sparkLight.setXYZW(burning++, colour[0] * power, colour[1] * power, colour[2] * power, wideness);
  };
  const GOLD: Three = [1, 0.66, 0.30];

  // ---- the thread of light along a path
  const LONGEST = 900;
  const threadShape = new THREE.BufferGeometry();
  const [threadAt, threadNext] = [0, 1].map(() => new THREE.BufferAttribute(new Float32Array(6 * LONGEST), 3).setUsage(THREE.DynamicDrawUsage));
  const threadSide = new THREE.BufferAttribute(new Float32Array(4 * LONGEST), 2).setUsage(THREE.DynamicDrawUsage);
  threadShape.setAttribute('position', threadAt);
  threadShape.setAttribute('aNext', threadNext);
  threadShape.setAttribute('aSide', threadSide);
  threadShape.setIndex(Array.from({ length: LONGEST - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]).flat());
  const thread = new THREE.Mesh(threadShape, make(glsl.THREAD_VERTEX, glsl.THREAD_FRAGMENT, { ...glowing, depthTest: false, side: THREE.DoubleSide }));

  const world = new THREE.Group();
  world.add(grove.group, mirrored);
  for (const o of [sparks, thread]) { o.frustumCulled = false; o.renderOrder = 5; }
  world.add(thread, sparks);
  scene.add(sky, water, world);
  // What the water sees: the same things upside down, drawn before the picture itself
  const below = new THREE.Scene();
  const seen = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 0 : 4 });
  uniforms.uSeen.value = seen.texture;

  // ---- the eye
  const FRAMES: Record<'young' | 'bough' | 'turn' | 'full' | 'wide', Frame> = tall
    ? { young: [0, 1.95, 7.6], bough: [1.62, 2.2, 10.4], turn: [0.1, 2.0, 7.8], full: [0, 2.95, 12.0], wide: [1.72, 2.6, 11.6] }
    : { young: [0, 1.36, 5.5], bough: [1.9, 1.62, 7.9], turn: [0.1, 1.4, 5.7], full: [0, 1.17, 9.3], wide: [2.0, 2.0, 9.3] };
  const NEEDS: Record<keyof typeof FRAMES, number> = { young: 3.1, bough: tall ? 4.9 : 9, turn: 3.4, full: tall ? 5.5 : 11.2, wide: tall ? 5.1 : 10.5 };
  /** Where the moon stands in each view, in units at the trunk: beside the tree, and below the words */
  const MOONS: Record<keyof typeof FRAMES, [number, number]> = tall
    ? { young: [1.35, 3.3], bough: [2.7, 3.95], turn: [1.5, 3.1], full: [2.1, 5.0], wide: [2.8, 4.3] }
    : { young: [3.4, 2.65], bough: [5.5, 2.95], turn: [3.4, 2.7], full: [5.9, 3.1], wide: [5.9, 3.1] };
  let moon: [number, number] | null = null;
  let aim: keyof typeof FRAMES = calm ? 'full' : 'young';
  let hurry = 1;
  const framed = (name: keyof typeof FRAMES): Frame => {
    const [x, y, h] = FRAMES[name];
    const high = Math.max(h, (NEEDS[name] * size.h) / size.w);
    // A narrower window shows more above and below, and the water keeps its place
    return [x, y * (high / h), high];
  };
  const view: Frame = [...framed(aim)];
  let [yaw, yawTo, lift, liftTo] = [0, 0, 1.2, 1.2];
  const faceFront = () => { yawTo = Math.round(yawTo / (2 * Math.PI)) * 2 * Math.PI; liftTo = 1.2; };
  const look = () => {
    camera.position.set(Math.sin(yaw) * EYE, lift, Math.cos(yaw) * EYE);
    camera.rotation.set(0, yaw, 0);
    camera.near = 1;
    camera.far = 400;
    const [x, y, h] = view;
    const w = (h * size.w) / size.h;
    camera.projectionMatrix.makePerspective((x - w / 2) / EYE, (x + w / 2) / EYE, (y + h / 2 - lift) / EYE, (y - h / 2 - lift) / EYE, camera.near, camera.far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    uniforms.uInverse.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    uniforms.uEye.value.copy(camera.position);
    uniforms.uPixel.value = stage.rows / h;
    uniforms.uPage.value.set((size.w * stage.rows) / size.h, stage.rows);
  };
  const spare = new THREE.Vector3();
  const onScreen = (p: Three) => {
    spare.set(...p).project(camera);
    return { x: ((spare.x + 1) / 2) * size.w, y: ((1 - spare.y) / 2) * size.h };
  };

  // ---- a search
  let quest: { key: number; path: number[]; begun: number; long: number; words: (() => void) | null } | null = null;
  let gleam = 0;
  /** Which fork the light has reached, and how far it is along the limb there. It waits a moment at every fork. */
  const reached = (clock: number) => {
    if (!quest) return { i: 0, s: 0, share: 0, done: false };
    const steps = quest.path.length;
    const share = Math.min(1, (clock - quest.begun) / quest.long);
    const at = Math.min(steps - 1e-4, share * steps);
    const i = Math.floor(at);
    const s = steps > 60 ? at - i : smooth((at - i) / 0.82);
    return { i, s: share >= 1 ? 1 : s, share: (i + (share >= 1 ? 1 : s)) / steps, done: share >= 1 };
  };
  const trace = () => {
    if (!quest) return;
    const { path } = quest;
    const each = Math.max(1, Math.min(40, Math.floor((LONGEST - 1) / path.length)));
    const count = Math.min(LONGEST, path.length * each + 1);
    let last: Three = [0, 0, 0];
    const points = Array.from({ length: count }, (_, j) => {
      const t = (j / (count - 1)) * path.length;
      const i = Math.min(path.length - 1, Math.floor(t));
      return { p: grove.along(path[i], Math.min(1, t - i)), share: t / path.length };
    });
    points.forEach(({ p, share }, j) => {
      const q = points[j + 1]?.p ?? p.map((x, i) => 2 * x - last[i]);
      for (const side of [0, 1]) {
        threadAt.setXYZ(2 * j + side, p[0], p[1], p[2]);
        threadNext.setXYZ(2 * j + side, q[0], q[1], q[2]);
        threadSide.setXY(2 * j + side, side * 2 - 1, share);
      }
      last = p;
    });
    threadShape.setDrawRange(0, 6 * (count - 1));
    for (const a of [threadAt, threadNext, threadSide]) a.needsUpdate = true;
  };
  let traced = false;
  const seek = (key: number, long: number, words: (() => void) | null = null) => {
    quest = { key, path: grove.path(key), begun: clock, long, words };
    traced = false;
    touched = clock + long;
    grove.light([]);
  };
  const drop = () => { quest = null; grove.light([]); };

  // ---- numbers on their way
  let coming: { key: number; path: number[]; begun: number; from: Three }[] = [];
  const DRIFT = 0.62;
  const CLIMB = 0.3;
  const send = (key: number) => {
    const side = coming.length + key;
    coming.push({ key, path: grove.path(key).slice(0, -1), begun: clock, from: [Math.sin(side * 2.4) * 2.6, plot.fork * 1.9 + Math.cos(side) * 0.4, 1.4] });
  };
  let motes: { key: number; begun: number }[] = [];

  /** Forks compared, for the plain tree of the same numbers in the same order */
  let without: ReturnType<typeof build> = null;
  const stepsWithout = (key: number) => search((without ??= build('bst', arrivals(most))), key, false).path.length;

  const panel = createPanel(container, small || tall, (balanced) => {
    if (clock < TIMES.over && !finished) finish();
    if (grove.plain === !balanced) return;
    drop();
    motes = [];
    growing = null;
    grove.replant(balanced ? 'avl' : 'bst', most, calm ? 0 : 5);
    aim = balanced ? 'full' : 'wide';
    faceFront();
    hurry = 0.9;
    panel.mark(balanced);
    touched = clock + 6;
    say(balanced
      ? `The same ${said(most)} numbers in the same order, and the tree turns branches as they arrive. It has ${grove.levels} levels, so no search takes more than ${grove.levels} steps.`
      : `The same ${said(most)} numbers in the same order, but no branch is ever turned. The tree has ${said(grove.levels)} levels, nearly all of them on one bough.`);
  });
  panel.mark(true);

  // ---- the opening
  let clock = calm ? 1e3 : 0;
  let touched = TIMES.over;
  let finished = calm;
  let growing: { from: number; begun: number; long: number } | null = null;
  /** What still has to happen, and when. Everything the tree does is done by the module's own insertion. */
  const script: [number, () => void][] = [];
  const arrive = (key: number, at: number) => script.push([at, () => send(key)]);
  arrivals(7).forEach((key, i) => arrive(key, 0.9 + i * 1.12));
  let queue = 7;
  let turned: ReturnType<typeof grove.insertSlowly> = null;
  const turnOver = (long: number) => { if (turned) grove.turnOver(turned, long); turned = null; };
  script.push(
    [TIMES.order - 0.6, () => { aim = 'bough'; hurry = 0.55; grove.replant('bst', 7, 0.1); queue = 7; }],
    [TIMES.order + 7.2, () => { grove.grow(LONG, 6); seek(LONG, 2.6); }],
    [TIMES.turn - 0.4, () => { drop(); grove.replant('avl', 7, 1.7); aim = 'turn'; hurry = 1.5; }],
    [TIMES.turn + 1.3, () => send(8)],
    [TIMES.turn + 2.5, () => send(9)],
    [TIMES.turn + 4.0, () => turnOver(1.1)],
    [TIMES.turn + 4.6, () => send(10)],
    [TIMES.turn + 6.1, () => turnOver(3.6)],
    [TIMES.grow, () => { growing = { from: 10, begun: clock, long: 8 }; aim = 'full'; hurry = 0.36; }],
    [TIMES.find + 0.2, () => seek(CHOSEN, 3.4)],
    [TIMES.over, () => { finished = true; }],
  );
  script.sort((a, b) => a[0] - b[0]);
  /** A number on the last level, in front of the crown and to the right */
  const CHOSEN = most === MOST.large ? 2867 : 1433;

  /** Somebody could not wait: let the tree grow up at once */
  const finish = () => {
    script.length = 0;
    coming = [];
    finished = true;
    drop();
    if (grove.count < most || grove.plain) {
      if (grove.plain || grove.count < 10) grove.replant('avl', Math.max(10, grove.count), 0.4);
      growing = { from: grove.count, begun: clock, long: 2.4 };
    }
    aim = 'full';
    hurry = 1.4;
    panel.show();
  };

  let shown = false;
  let drips = 0;
  const step = (dt: number, time: number) => {
    clock = time;
    uniforms.uTime.value = calm ? 12 : clock;
    while (script.length && script[0][0] <= clock) script.shift()![1]();
    if (!shown && finished) { shown = true; panel.show(); }

    // Numbers in rising order, one after another and then faster
    if (!finished && clock > TIMES.order && clock < TIMES.order + 7.2) {
      const t = (clock - TIMES.order) / 6.6;
      const n = Math.min(LONG, 7 + Math.floor((LONG - 7) * Math.min(1, t * 0.35 + 0.65 * t * t)));
      if (n > queue) { queue = n; motes.push({ key: n, begun: clock }); grove.grow(n, 4.5); }
    }
    if (growing) {
      const t = Math.min(1, (clock - growing.begun) / growing.long);
      const n = Math.min(most, Math.round(growing.from * (most / growing.from) ** (t * t * 0.25 + t * 0.75)));
      if (n > grove.count) { grove.grow(n, 5); motes.push({ key: n - Math.floor(Math.random() * Math.min(8, n - 1)), begun: clock }); }
      if (t >= 1) growing = null;
    }
    grove.update(dt);
    burning = 0;
    // A few small lights in the moss
    for (let i = 0; i < 9; i++) {
      const [x, z] = [Math.sin(i * 2.4 + 0.5) * (0.62 + 0.09 * i) * wide, 0.42 + 0.62 * Math.abs(Math.cos(i * 1.9))];
      const glow = 0.5 + 0.5 * Math.sin(uniforms.uTime.value * (0.35 + 0.05 * i) + i * 2.3);
      spark([x, ground(x, z, wide) + 0.04, z], [1, 0.74, 0.42], 0.10 + 0.34 * glow ** 2, 0.16);
    }

    // Numbers finding their place
    coming = coming.filter(({ key, path, begun, from }) => {
      const t = clock - begun;
      const foot = grove.along(grove.path(key)[0], 0.02);
      if (t < DRIFT) {
        const e = smooth(t / DRIFT);
        spark(from.map((x, i) => x + (foot[i] - x) * e + (i === 1 ? -0.5 : 0.2) * Math.sin(Math.PI * e)), GOLD, 0.9 * Math.min(1, t * 6), 0.42);
        return true;
      }
      const at = (t - DRIFT) / CLIMB;
      const i = Math.floor(at);
      if (i < path.length) {
        spark(grove.along(path[i], smooth((at - i) / 0.8)), GOLD, 1.1, 0.42);
        grove.light(path.slice(0, i + (at - i > 0.75 ? 1 : 0)));
        return true;
      }
      grove.light([]);
      if (key <= 7) grove.sprout(key);
      else turned = grove.insertSlowly(key);
      return false;
    });
    motes = motes.filter(({ key, begun }) => {
      const t = (clock - begun) / 0.7;
      if (t >= 1 || key > grove.count) return false;
      const path = grove.path(key);
      const at = Math.min(0.999, 0.2 + t * 0.8) * path.length;
      spark(grove.along(path[Math.floor(at)], at % 1), GOLD, 0.8 * (1 - t * t), 0.24);
      return true;
    });

    // The search
    const now = reached(clock);
    if (quest) {
      if (!traced || !grove.resting) { trace(); traced = true; }
      const passed = quest.path.slice(0, now.i + (now.s > 0.85 ? 1 : 0));
      if (quest.path.length <= 60) {
        grove.light(passed);
        for (const k of passed) spark(grove.spot(k), GOLD, k === quest.key ? 0.9 : 0.42, k === quest.key ? 0.62 : 0.26);
      } else if (now.done) { grove.light([quest.key]); spark(grove.spot(quest.key), GOLD, 0.9, 0.5); }
      if (!now.done) spark(grove.along(quest.path[now.i], now.s), [1, 0.78, 0.48], 1.7, 0.7);
      if (now.done && quest.words) { quest.words(); quest.words = null; }
    }
    uniforms.uHead.value = now.share + 1e-4;
    gleam += ((quest ? 1 : 0) - gleam) * (calm ? 1 : Math.min(1, dt * 5));
    uniforms.uGleam.value = gleam;
    thread.visible = gleam > 0.01 && traced;
    if (finished && !calm && !growing && clock - touched > PATIENCE) {
      const half = 0.12 + 0.76 * Math.random();
      seek(Math.round(half * grove.count), grove.plain ? 3.5 : 2.6);
      faceFront();
    }

    // Light inside the crown
    const share = Math.min(1, grove.count / 400);
    grove.lamps().forEach(([p, open], i) => {
      const flicker = 1 + 0.08 * Math.sin(uniforms.uTime.value * (1.1 + 0.3 * i) + i * 2);
      const power = (grove.count < 60 ? (i === 2 ? 0.45 : 0) : 0.35 + 0.95 * Math.min(1, grove.count / most) ** 2) * open * flicker * (grove.plain ? 0.2 : tall ? 0.45 : 1);
      const v = uniforms.uLamps.value[i];
      v.lerp(new THREE.Vector4(p[0], p[1] + 0.1 * share, p[2] + 0.45 * share, power), calm ? 1 : Math.min(1, dt * 3));
    });
    uniforms.uGlowAt.value.z = 0.25 + 0.6 * share;
    const crownWide = (0.4 + 0.6 * share) * plot.wide;
    uniforms.uCrown.value.set(crownWide, plot.fork + 0.2, plot.high * (0.35 + 0.65 * share), Math.min(1, grove.count / 1500) * (grove.plain ? 0.35 : 1));
    uniforms.uClose.value = 1 - Math.min(1, grove.count / (0.6 * most));

    // Now and then a petal touches the water
    if (!calm && clock - drips > 2.7) {
      drips = clock;
      const ring = uniforms.uRing.value.shift()!;
      const a = Math.random() * 6.283;
      ring.set(Math.cos(a) * (2.4 + 2 * Math.random()) * wide, 1.9 + 1.2 * Math.sin(a), uniforms.uTime.value, 0.35);
      uniforms.uRing.value.push(ring);
    }

    const to = framed(aim);
    const quick = calm ? 1 : 1 - Math.exp(-dt * hurry * 1.6);
    for (let i = 0; i < 3; i++) view[i] += (to[i] - view[i]) * quick;
    moon = moon ? [0, 1].map((i) => moon![i] + (MOONS[aim][i] - moon![i]) * quick) as [number, number] : MOONS[aim];
    uniforms.uMoon.value.set(moon[0] / EYE, (moon[1] - 1.2) / EYE, -1);
    uniforms.uDisc.value = 0.0235 * (view[2] / FRAMES.full[2]);
    const nimble = calm ? 1 : 1 - Math.exp(-dt * 6);
    yaw += (yawTo - yaw) * nimble;
    lift += (liftTo - lift) * nimble;
    look();
    uniforms.uThick.value = (small ? 5 : 7) * (stage.rows / size.h) * (grove.plain && grove.count > 300 ? 0.8 : 1);

    sparkShape.setDrawRange(0, burning);
    sparkAt.needsUpdate = sparkLight.needsUpdate = true;
    write(now);

    // The reflection
    const [w, h] = [Math.ceil((size.w / size.h) * stage.rows * 0.62), Math.ceil(stage.rows * 0.62)];
    if (seen.width !== w || seen.height !== h) seen.setSize(w, h);
    below.add(world);
    world.scale.y = -1; // only so that three.js draws the other side of every triangle; the shaders do the mirroring
    uniforms.uMirror.value = -1;
    renderer.setRenderTarget(seen);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(below, camera);
    renderer.setRenderTarget(null);
    world.scale.y = 1;
    uniforms.uMirror.value = 1;
    scene.add(world);
  };

  const write = (now: ReturnType<typeof reached>) => {
    const n = grove.count;
    const labels: Parameters<typeof panel.label>[0] = [];
    const add = (key: number, clear: number, chosen = false) => {
      if (clear < 0.02) return;
      const p = grove.spot(key);
      const { x, y } = onScreen([p[0], p[1] - (chosen ? 0 : 0.25), p[2]]);
      labels.push({ key, x, y: chosen ? y - 30 : y, clear, chosen });
    };
    const chosen = quest && now.done ? quest.key : 0;
    if (n <= 12) for (let k = 1; k <= n; k++) if (grove.isOpen(k) && k !== chosen) add(k, 0.92);
    if (n > 12 && n <= LONG && grove.plain && !chosen) add(n, 0.95, true);
    if (chosen) add(chosen, 1, true);
    panel.label(labels);

    let numbers = 0;
    if (n <= 7) for (let k = 1; k <= n; k++) numbers += grove.isOpen(k) ? 1 : 0;
    else numbers = n;
    const levels = n <= 7 ? Math.ceil(Math.log2(numbers + 1)) : grove.levels;
    let found = '';
    if (quest) {
      const steps = Math.min(quest.path.length, now.i + 1);
      if (!now.done) found = `Looking for ${said(quest.key)}: step ${said(steps)}`;
      else {
        const turns = quest.path.length <= 16 ? quest.path.slice(1).map((k, i) => (k < quest!.path[i] ? '←' : '→')).join(' ') : '';
        found = `${said(quest.key)} found in ${said(steps)} steps ${turns}`.trim();
      }
    }
    panel.tell(numbers ? `${said(numbers)} ${numbers === 1 ? 'number' : 'numbers'} on ${said(levels)} ${levels === 1 ? 'level' : 'levels'}` : '', found);
  };

  if (calm) {
    script.length = 0;
    grove.replant('avl', most, 0);
    grove.update(0.01, true);
    grove.light(grove.path(CHOSEN));
    grove.update(0.01, true);
    seek(CHOSEN, 0.001);
    grove.light(grove.path(CHOSEN));
    quest!.begun = -1;
    panel.show();
  }

  stage.run((dt, time) => {
    if (calm && !grove.resting) grove.update(dt, true);
    step(dt, time);
  }, () => { view.splice(0, 3, ...framed(aim)); look(); });

  const answer = (key: number) => () => {
    const steps = grove.path(key).length;
    const other = stepsWithout(key);
    if (grove.plain) say(`${said(key)} is found in ${said(steps)} steps, one for every number on the way. The tree kept in balance never needs more than ${Math.ceil(Math.log2(most + 1))}.`);
    else if (other > steps) say(`${said(key)} is found in ${steps} steps. If no branch had been turned over, it would have taken ${said(other)}.`);
    else say(`${said(key)} is found in ${steps} ${steps === 1 ? 'step' : 'steps'}. An AVL tree of ${said(most)} numbers has at most ${mostLevels(most)} levels, and this one has ${grove.levels}.`);
  };

  return {
    drag(dx, dy) {
      yawTo -= dx * 0.0055;
      liftTo = Math.min(3.4, Math.max(0.55, liftTo + dy * 0.006));
      touched = Math.max(touched, clock + 4);
    },
    tap(x, y) {
      if (!finished) finish();
      const go = () => {
        let [best, least] = [1, Infinity];
        for (let k = 1; k <= grove.count; k++) {
          const p = grove.spot(k);
          const at = onScreen(p);
          // Of two in the same place, the nearer one
          const d = Math.hypot(at.x - x, at.y - y) + 1.2 * (p[0] * Math.sin(-yaw) - p[2] * Math.cos(yaw) + 2);
          if (d < least) [best, least] = [k, d];
        }
        const steps = grove.path(best).length;
        seek(best, calm ? 0.001 : grove.plain ? Math.min(5, 1 + steps / 900) : 0.5 + steps * 0.19, answer(best));
      };
      if (growing) script.push([growing.begun + growing.long + 0.8, go]);
      else go();
    },
    dispose() {
      panel.dispose();
      grove.dispose();
      seen.dispose();
      stage.dispose();
    },
  };
}
