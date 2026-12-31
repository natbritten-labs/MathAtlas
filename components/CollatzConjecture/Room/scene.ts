import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { ONE, orbit } from '@/lib/collatz/core';
import { createCoral } from './coral';
import { createPanel, type Tag } from './panel';
import * as glsl from './shaders';
import { createShoal } from './shoal';
import { DOMES, groundShape } from './shapes';
import { isSmall, MOST, PLOTS, said, TIMES } from './words';

/** Left alone for this long, the reef shows a path of its own choice */
const PATIENCE = 10;
/** Numbers worth asking for, in this order */
const FAMOUS = [27, 97, 871, 7, 703, 1161, 2047, 2463, 1819, 341, 73, 1024];
const FIELD = 34;
const BEADS = 60;
const LONGEST = 3600;

type Three = [number, number, number];
/** Where the picture looks, and from how far */
interface View { x: number; y: number; z: number; far: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = isSmall();
  const tall = container.clientHeight > container.clientWidth * 1.1;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.4, threshold: 1.0 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  const most = small ? MOST.small : MOST.large;

  // ---- the sun's own picture of the coral, which gives the shadows
  const [wide, high] = small ? [1536, 1536] : [3072, 3072];
  const seen = new THREE.WebGLRenderTarget(wide, high, { depthTexture: new THREE.DepthTexture(wide, high, THREE.UnsignedIntType) });
  seen.depthTexture!.compareFunction = THREE.LessEqualCompare;
  seen.depthTexture!.minFilter = seen.depthTexture!.magFilter = THREE.LinearFilter;
  const sun = new THREE.OrthographicCamera(-14, 14, 13, -13, 1, 70);
  sun.position.set(-0.415, 0.831, 0.371).multiplyScalar(34).add(new THREE.Vector3(1, 6, 0));
  sun.lookAt(1, 6, 0);
  sun.updateMatrixWorld();

  const uniforms = {
    uTime: { value: 40 }, uFlow: { value: calm ? 0 : 1 }, uClock: { value: 0 }, uStout: { value: 1 }, uDim: { value: 1 }, uFoot: { value: 0 },
    uEye: { value: new THREE.Vector3() }, uNear: { value: 30 }, uPixel: { value: 1000 }, uPage: { value: new THREE.Vector2(1, 1) }, uThick: { value: 6 },
    uShade: { value: seen.depthTexture }, uSun: { value: new THREE.Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse) }, uGrain: { value: new THREE.Vector2(1.3 / wide, 1.3 / high) },
    uInverse: { value: new THREE.Matrix4() }, uAspect: { value: 1 }, uDimmer: { value: 1 }, uMiddle: { value: new THREE.Vector3() }, uRoom: { value: FIELD },
    uHead: { value: 0 }, uGleam: { value: 0 }, uTint: { value: new THREE.Color(0.75, 1.0, 0.92) },
  };
  const make = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...more });
  const glowing = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false } as const;
  const add = (g: THREE.BufferGeometry, m: THREE.Material, order = 0, points = false) => {
    const o = points ? new THREE.Points(g, m) : new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = order;
    scene.add(o);
    return o;
  };

  const plot = tall ? PLOTS.tall : PLOTS.broad;
  const coral = createCoral(most, plot, small, {
    coral: make(glsl.CORAL_VERTEX, glsl.CORAL_FRAGMENT), shade: make(glsl.SHADE_VERTEX, glsl.SHADE_FRAGMENT, { side: THREE.DoubleSide }), polyp: make(glsl.POLYP_VERTEX, glsl.POLYP_FRAGMENT, { side: THREE.DoubleSide }),
  });
  scene.add(...coral.meshes);
  const shadows = new THREE.Scene();
  shadows.add(coral.shade);
  add(groundShape(small), make(glsl.GROUND_VERTEX, glsl.GROUND_FRAGMENT));

  const domes = new THREE.InstancedBufferGeometry();
  const ball = new THREE.SphereGeometry(1, 48, 32);
  domes.setAttribute('position', ball.getAttribute('position'));
  domes.setIndex(ball.index);
  domes.setAttribute('aSpot', new THREE.InstancedBufferAttribute(Float32Array.from(DOMES.flatMap((d) => [...d.at, d.wide])), 4));
  domes.setAttribute('aSort', new THREE.InstancedBufferAttribute(Float32Array.from(DOMES.map((d) => d.kind)), 1));
  domes.instanceCount = DOMES.length;
  add(domes, make(glsl.DOME_VERTEX, glsl.DOME_FRAGMENT));

  const shoal = createShoal(small ? 22 : 40, make(glsl.FISH_VERTEX, glsl.FISH_FRAGMENT, { side: THREE.DoubleSide }));
  scene.add(shoal.mesh);

  // ---- open water behind and before
  const page = new THREE.BufferGeometry();
  page.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const SCREEN = 'varying vec2 vScreen; uniform float uAspect; void main() { vScreen = vec2(position.x * uAspect, position.y); gl_Position = vec4(position.xy, 0.99999, 1.0); }';
  const layer = (front: number) => new THREE.ShaderMaterial({ vertexShader: SCREEN, fragmentShader: glsl.WATER_FRAGMENT, uniforms: { ...uniforms, uFront: { value: front } }, depthTest: front === 0, depthWrite: false, ...(front ? glowing : {}) });
  add(page, layer(0), 1);
  add(page, layer(1), 3);

  const drift = new THREE.BufferGeometry();
  const grains = small ? 260 : 620;
  drift.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 3 * grains }, () => Math.random()), 3));
  drift.setAttribute('aSpeck', new THREE.Float32BufferAttribute(Array.from({ length: grains }, () => [0.0006 + 0.0022 * Math.random() ** 4, Math.random()]).flat(), 2));
  add(drift, make(glsl.SPECK_VERTEX, glsl.SPECK_FRAGMENT, glowing), 4, true);

  // ---- the light on a path
  const beadShape = new THREE.BufferGeometry();
  const beadAt = new THREE.BufferAttribute(new Float32Array(3 * BEADS), 3).setUsage(THREE.DynamicDrawUsage);
  const beadGlow = new THREE.BufferAttribute(new Float32Array(4 * BEADS), 4).setUsage(THREE.DynamicDrawUsage);
  beadShape.setAttribute('position', beadAt);
  beadShape.setAttribute('aGlow', beadGlow);
  add(beadShape, make(glsl.BEAD_VERTEX, glsl.BEAD_FRAGMENT, { ...glowing, depthTest: false }), 6, true);
  let beads = 0;
  const bead = (p: Three, colour: Three, power: number, wideness: number) => {
    if (beads >= BEADS || power < 0.004) return;
    beadAt.setXYZ(beads, ...p);
    beadGlow.setXYZW(beads++, colour[0] * power, colour[1] * power, colour[2] * power, wideness);
  };
  const threadShape = new THREE.BufferGeometry();
  const [threadAt, threadNext] = [0, 1].map(() => new THREE.BufferAttribute(new Float32Array(6 * LONGEST), 3).setUsage(THREE.DynamicDrawUsage));
  const threadSide = new THREE.BufferAttribute(new Float32Array(4 * LONGEST), 2).setUsage(THREE.DynamicDrawUsage);
  threadShape.setAttribute('position', threadAt);
  threadShape.setAttribute('aNext', threadNext);
  threadShape.setAttribute('aSide', threadSide);
  threadShape.setIndex(Array.from({ length: LONGEST - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]).flat());
  const thread = add(threadShape, make(glsl.THREAD_VERTEX, glsl.THREAD_FRAGMENT, { ...glowing, blendEquation: THREE.MaxEquation, // or it would burn out where it folds back on itself
    depthTest: false, side: THREE.DoubleSide }), 5);

  // ---- the eye
  camera.fov = 34;
  const slope = Math.tan((camera.fov / 2) * (Math.PI / 180));
  /** The view that fits these nodes into a part of the screen: left, right, top and bottom, as shares of it */
  const fit = (nodes: number[], [l, r, t, b]: Three | number[], trim = 0): View => {
    const [xs, ys, zs] = [0, 1, 2].map((k) => nodes.map((i) => coral.place(i)[k]).sort((p, q) => p - q));
    const cut = Math.floor(trim * nodes.length);
    const [x0, x1, y0, y1] = [xs[cut], xs[xs.length - 1 - cut], Math.min(0, ys[cut]), ys[ys.length - 1 - cut]];
    const aspect = size.w / size.h;
    const tallness = Math.max((y1 - y0) / (b - t), (x1 - x0) / (r - l) / aspect);
    return {
      x: (x0 + x1) / 2 - ((l + r) / 2 - 0.5) * tallness * aspect, y: (y0 + y1) / 2 + ((t + b) / 2 - 0.5) * tallness,
      z: zs[zs.length >> 1], far: tallness / 2 / slope,
    };
  };
  const all = Array.from({ length: coral.reef.values.length }, (_, i) => i);
  const seven = coral.down(coral.node(7));
  const twenty = coral.down(coral.node(27));
  let growing = all;
  const work = (): Record<'seven' | 'branch' | 'meet' | 'all', View> => (tall
    ? { seven: fit(seven, [0.12, 0.8, 0.30, 0.72]), branch: fit(seven, [0.14, 0.86, 0.32, 0.72]), meet: fit([...twenty, ...seven], [0.10, 0.90, 0.33, 0.715]), all: fit(growing, [0.035, 0.965, 0.27, 0.725], 0.001) }
    : { seven: fit(seven, [0.3, 0.7, 0.27, 0.82]), branch: fit(seven, [0.42, 0.72, 0.28, 0.86]), meet: fit([...twenty, ...seven], [0.2, 0.8, 0.29, 0.86]), all: fit(growing, [0.1, 0.95, growing.length < all.length / 2 ? 0.27 : 0.25, 0.83], 0) });
  let views = work();
  /** Go as near as the numbers now growing allow */
  const reframe = () => {
    growing = Array.from({ length: coral.size() }, (_, i) => i).filter((i) => coral.paths(i) > 0);
    views = work();
  };
  let aim: keyof typeof views = calm ? 'all' : 'seven';
  let hurry = 1;
  const view: View = { ...views[aim] };
  let [yaw, yawTo, lift, liftTo] = [0, 0, 0, 0];
  const spare = new THREE.Vector3();
  const look = () => {
    const [cx, cz] = [1.2, -0.5]; // the view turns about the middle of the coral
    const [a, b] = [yaw, lift + 0.045];
    const [x, z] = [view.x - cx, view.z - cz];
    const middle = spare.set(cx + x * Math.cos(a) + z * Math.sin(a), view.y, cz - x * Math.sin(a) + z * Math.cos(a));
    camera.position.set(middle.x + Math.sin(a) * Math.cos(b) * view.far, middle.y + Math.sin(b) * view.far, middle.z + Math.cos(a) * Math.cos(b) * view.far);
    camera.near = Math.max(0.2, view.far * 0.05);
    camera.far = 260;
    camera.lookAt(middle);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    uniforms.uInverse.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    uniforms.uEye.value.copy(camera.position);
    uniforms.uMiddle.value.copy(camera.position).add(camera.getWorldDirection(spare).multiplyScalar(FIELD * 0.45));
    uniforms.uAspect.value = size.w / size.h;
    uniforms.uNear.value = view.far * 0.96;
    uniforms.uPixel.value = stage.rows / 2 / slope;
    uniforms.uPage.value.set((size.w * stage.rows) / size.h / 2, stage.rows / 2);
    uniforms.uThick.value = (small ? 3.4 : 3.6) * (stage.rows / size.h);
  };
  /** Where the current has moved a place to, as in the shaders */
  const swayed = ([x, y, z]: Three): Three => {
    const t = uniforms.uTime.value;
    const h = uniforms.uFlow.value * 0.01 * Math.max(y, 0) ** 1.25;
    return [x + Math.sin(t * 0.62 + y * 0.2 + x * 0.1) * h, y + 0.22 * Math.sin(t * 0.8 + x * 0.45) * h, z + 0.8 * Math.sin(t * 0.47 + y * 0.16 + x * 0.17 + 1) * h];
  };
  const onScreen = (p: Three) => {
    spare.set(...swayed(p)).project(camera);
    return { x: ((spare.x + 1) / 2) * size.w, y: ((1 - spare.y) / 2) * size.h, z: spare.z };
  };

  // ---- a light running down a path
  interface Run { node: number; way: number[]; begun: number; long: number; words: string | null; peak: number; about: string }
  let run: Run | null = null;
  let traced: number[] | null = null;
  const facts = (node: number) => {
    const o = orbit(coral.value(node));
    return { ...o, halvings: o.steps - o.oddSteps };
  };
  const trace = (way: number[]) => {
    const each = Math.max(1, Math.min(7, Math.floor((LONGEST - 1) / Math.max(1, way.length - 1))));
    const points: { p: Three; k: number }[] = [];
    way.slice(0, -1).forEach((node) => {
      const k = coral.steps(node);
      for (let j = 0; j < each; j++) points.push({ p: coral.along(node, 1 - j / each), k: k - j / each });
    });
    points.push({ p: coral.place(way[way.length - 1]), k: 0 });
    let last = points[0].p;
    points.forEach(({ p, k }, j) => {
      const q = points[j + 1]?.p ?? (p.map((x, i) => 2 * x - last[i]) as Three);
      for (const side of [0, 1]) {
        threadAt.setXYZ(2 * j + side, ...p);
        threadNext.setXYZ(2 * j + side, ...q);
        threadSide.setXY(2 * j + side, side * 2 - 1, k);
      }
      last = p;
    });
    threadShape.setDrawRange(0, 6 * Math.max(0, points.length - 1));
    for (const a of [threadAt, threadNext, threadSide]) a.needsUpdate = true;
    traced = way;
  };
  const plural = (n: number, one: string) => `${said(n)} ${one}${n === 1 ? '' : 's'}`;
  const send = (node: number, tell: boolean, long?: number) => {
    const f = facts(node);
    const way = coral.down(node);
    const n = said(coral.value(node));
    const paths = coral.paths(node);
    run = {
      node, way, begun: Math.max(clock, coral.grown(node)), long: calm ? 0.001 : long ?? Math.min(6, 0.7 + f.steps * 0.034), peak: way[f.peakStep],
      words: !tell ? null : f.steps === 0 ? '1 is where every path here ends.' : `${n} comes down to 1 in ${plural(f.steps, 'step')}: ${plural(f.halvings, 'halving')} and ${plural(f.oddSteps, 'tripling')}. It ${f.peakStep === 0 ? 'never rises above where it started' : `climbs as high as ${said(f.peak)} on the way`}.`,
      about: f.steps === 0 ? '' : `${n}: ${plural(f.steps, 'step')}, highest ${said(f.peak)}${paths > 1 ? `\n${said(paths)} of these paths pass through it` : ''}`,
    };
    trace(way);
    coral.show(way);
    touched = run.begun + run.long;
  };
  const drop = () => { run = null; coral.show([]); };

  // ---- buttons
  const choices = small ? [50, 500, most] : [100, 1000, most];
  let famous = 0;
  const panel = createPanel(container, small || tall, choices, {
    another() { ready(); ask(BigInt(FAMOUS[famous++ % FAMOUS.length])); },
    number(n) { ready(); ask(n); },
    count(n) {
      ready();
      drop();
      goal = null;
      coral.grow(n, clock, 0.012);
      reframe();
      extra = [];
      base = n;
      panel.mark(n);
      touched = clock + 4;
      say(n === most ? `All the numbers from 1 to ${said(n)}. The thicker a stem is, the more of their paths pass through it.` : `Only the numbers from 1 to ${said(n)} now, and the larger numbers their paths pass through.`);
    },
    sorry() { say('Type a whole number from 1 up, with no more than 12 digits.'); },
  });
  const ask = (n: bigint) => {
    if (n < ONE) return;
    const before = coral.count;
    const node = coral.invite(n, clock);
    if (coral.count > before) extra.push(n);
    reframe();
    say(`Following ${said(n)} down to 1.`);
    send(node, true);
  };
  /** The numbers growing are 1 to `base`, and any others asked for since */
  let base = most;
  let extra: bigint[] = [];

  // ---- the opening
  let clock = calm ? 1e3 : 0;
  let touched = TIMES.over;
  let finished = calm;
  let goal: { begun: number; long: number } | null = null;
  const EACH = 0.72; // seconds for a step of 7
  const script: [number, () => void][] = calm ? [] : [
    [TIMES.fall, () => { send(coral.node(7), false, 16 * EACH); }],
    [TIMES.branch + 0.6, () => { coral.grow([7], clock, 0.3); aim = 'branch'; hurry = 0.5; }],
    [TIMES.meet - 0.8, () => { drop(); }],
    [TIMES.meet + 0.2, () => { coral.grow([7, 27], clock, 0.028); aim = 'meet'; hurry = 0.42; }],
    [TIMES.meet + 3.6, () => send(coral.node(27), false, 4)],
    [TIMES.all - 0.6, drop],
    [TIMES.all, () => { goal = { begun: clock, long: 6.4 }; aim = 'all'; hurry = 0.42; }],
    [TIMES.open + 1.4, () => send(coral.node(97), false)],
    [TIMES.over, () => { finished = true; panel.show(); }],
  ];
  /** Somebody could not wait: show the whole reef and hand it over */
  const ready = () => {
    if (finished) return;
    script.length = 0;
    finished = true;
    goal = null;
    drop();
    coral.grow(most, clock, 0.006);
    aim = 'all';
    hurry = 1.1;
    reframe();
    panel.show();
  };
  panel.mark(most);
  if (calm) {
    coral.grow(most, clock, 0);
    coral.update(1, clock, true);
    send(coral.node(97), false);
    panel.show();
  }

  const WARM: Three = [1.0, 0.86, 0.58];
  const COOL: Three = [0.62, 1.0, 0.92];
  let gleam = 0;
  let labelled: Tag[] = [];

  const step = (dt: number, time: number) => {
    clock = time;
    uniforms.uTime.value = calm ? 40 : 40 + clock;
    uniforms.uClock.value = clock;
    while (script.length && script[0][0] <= clock) script.shift()![1]();
    if (goal) {
      const t = Math.min(1, (clock - goal.begun) / goal.long);
      const n = Math.round(30 * (most / 30) ** (1 - (1 - t) ** 1.6));
      if (coral.count !== n) coral.grow(n, clock, 0.012);
      if (t >= 1) goal = null;
    }
    coral.update(calm ? 1 : dt, clock, calm);
    uniforms.uStout.value = coral.stout;
    uniforms.uFoot.value = coral.foot;
    if (finished && !calm && !coral.busy && !goal && clock - touched > PATIENCE) {
      let n = 1 + Math.floor(Math.random() * most);
      while (!coral.alive(coral.node(n))) n = Math.max(1, n >> 1);
      send(coral.node(n), false);
    }

    const to = views[aim];
    const quick = calm ? 1 : 1 - Math.exp(-dt * hurry * 1.7);
    for (const k of ['x', 'y', 'z', 'far'] as const) view[k] += (to[k] - view[k]) * quick;
    const nimble = calm ? 1 : 1 - Math.exp(-dt * 5);
    yaw += (yawTo + (calm ? 0 : 0.035 * Math.sin(clock * 0.11)) - yaw) * nimble;
    lift += (liftTo - lift) * nimble;
    look();

    // The running light
    beads = 0;
    const tags: Tag[] = [];
    const tag = (node: number, clear: number, more: Partial<Tag> = {}) => {
      const at = onScreen(coral.place(node));
      tags.push({ key: String(node), text: said(coral.value(node)), x: at.x + 26, y: at.y, clear, ...more });
    };
    const early = !finished && clock < TIMES.all;
    let head = 0;
    let line = '';
    if (run) {
      const total = coral.steps(run.node);
      const share = Math.min(1, Math.max(0, (clock - run.begun) / run.long));
      const slow = run.long / Math.max(1, total) > 0.4;
      const raw = share * total;
      const down = slow ? Math.floor(raw) + smooth((raw % 1) / 0.75) : raw;
      head = Math.max(0, total - down);
      const i = Math.min(run.way.length - 1, Math.floor(down));
      if (clock >= run.begun) {
        const p = i < run.way.length - 1 ? coral.along(run.way[i], 1 - (down - i)) : coral.place(run.way[i]);
        bead(p, share < 1 ? COOL : WARM, share < 1 ? 1.25 : 0.7, view.far * 0.036);
        if (slow || (early && clock < TIMES.branch + 5)) run.way.forEach((node, j) => { if (j <= down + 0.02) bead(coral.place(node), WARM, 0.55, view.far * 0.017); });
      }
      if (slow || (early && run.node === seven[0])) {
        run.way.forEach((node, j) => { if (j <= down + 0.1) tag(node, j === i && share < 1 ? 1 : 0.86); });
        if (share < 1) {
          const v = Number(coral.value(run.way[i]));
          if (clock >= run.begun && v > 1) line = v % 2 ? `${v} is odd: 3 × ${v} + 1 = ${3 * v + 1}` : `${v} is even: ${v} ÷ 2 = ${v / 2}`;
        } else line = '7 comes down to 1 in 16 steps';
      } else {
        const bold = { big: true };
        const lift = { y: onScreen(coral.place(run.node)).y - 22, x: onScreen(coral.place(run.node)).x };
        tag(run.node, 1, { ...bold, ...lift });
        if (run.peak !== run.node && down >= coral.steps(run.node) - coral.steps(run.peak)) {
          const p = onScreen(coral.place(run.peak));
          const near = Math.hypot(p.x - lift.x, p.y - lift.y - 22) < 60;
          if (!near) tag(run.peak, 0.95, { x: p.x, y: p.y - 18 });
        }
        if (share >= 1) { const p = onScreen(coral.place(run.way[run.way.length - 1])); tag(run.way[run.way.length - 1], 0.95, { x: p.x + 26, y: p.y }); }
      }
      if (share >= 1 && run.words) { say(run.words); run.words = null; }
    }
    if (early && clock > TIMES.meet && !(run && run.node === seven[0])) {
      tag(coral.node(7), 0.95);
      tag(coral.node(40), 0.95);
      if (!tags.some((t) => t.text === '1')) tag(0, 0.95);
    }
    if (!run && clock > TIMES.fall - 2 && clock < TIMES.fall) { bead(coral.place(seven[0]), COOL, smooth((clock - TIMES.fall + 2) / 1.2) * 1.2, view.far * 0.036); tag(seven[0], smooth((clock - TIMES.fall + 2) / 1.2)); }
    uniforms.uHead.value = head;
    const bright = run && clock >= run.begun ? 1 : 0;
    gleam += (bright - gleam) * (calm ? 1 : Math.min(1, dt * 5));
    uniforms.uGleam.value = gleam;
    uniforms.uDim.value = 1 - gleam * (early ? 0.10 : 0.28);
    thread.visible = gleam > 0.01 && traced !== null;
    beadShape.setDrawRange(0, beads);
    beadAt.needsUpdate = beadGlow.needsUpdate = true;

    shoal.update(calm ? 0 : dt, clock);

    if (tags.length || labelled.length) panel.label(tags);
    labelled = tags;
    if (clock >= TIMES.meet || finished) {
      const n = coral.count;
      line = n < 3 ? '7 and 27 are one path from 40 down' : `Every number from 1 to ${said(finished ? base : n)}`;
      if (extra.length) line += extra.length < 4 ? `, and ${extra.map(said).join(', ')}` : `, and ${extra.length} more`;
    }
    panel.tell(line, !early || finished ? run?.about ?? '' : '');

    renderer.setRenderTarget(seen);
    renderer.clear();
    renderer.render(shadows, sun);
    renderer.setRenderTarget(null);
  };

  stage.run(step, () => { views = work(); Object.assign(view, views[aim]); look(); });

  let lastTap: { x: number; y: number; nth: number } | null = null;
  return {
    drag(dx, dy) {
      yawTo = Math.min(0.8, Math.max(-0.8, yawTo - dx * 0.0042));
      liftTo = Math.min(0.42, Math.max(-0.05, liftTo + dy * 0.003));
      touched = Math.max(touched, clock + 3);
    },
    tap(x, y) {
      if (!finished) { ready(); return; }
      const keys = x === size.w * 0.62 && y === size.h * 0.6; // where RoomFrame puts Enter
      // The numbers under the finger, the nearest first, and of two in one place the one in front
      const found: { i: number; d: number }[] = [];
      for (let i = 0; i < coral.size(); i++) {
        if (!coral.alive(i)) continue;
        const p = onScreen(coral.place(i));
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < (keys ? 260 : small ? 30 : 24)) found.push({ i, d: d + (p.z - 0.9) * 40 });
      }
      if (!found.length) {
        const p = spare.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
        shoal.scare(camera.position, p);
        touched = clock;
        return;
      }
      found.sort((a, b) => a.d - b.d);
      // Asked again at the same place, for instance by the keyboard: the next one there
      const again = lastTap && Math.hypot(lastTap.x - x, lastTap.y - y) < 1.5;
      lastTap = { x, y, nth: again ? lastTap!.nth + 1 : 0 };
      goal = null;
      send(found[lastTap.nth % found.length].i, true);
    },
    dispose() {
      panel.dispose();
      coral.dispose();
      ball.dispose();
      seen.depthTexture?.dispose();
      seen.dispose();
      stage.dispose();
    },
  };
}
