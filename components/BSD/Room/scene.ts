import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { getEntry } from '@/lib/bsd/catalogue';
import { sendBeam, shoreCubic } from '@/lib/bsd/coast';
import { countedTo, HILLS, HILL_STEPS, steepness } from '@/lib/bsd/hills';
import { createBeams } from './beams';
import { createLamps, FLAME, PAIRS, TALL, type Lamp } from './lamps';
import { createPanel, type View } from './panel';
import { APART, HILL, PIECES, SHORES, shoreline, TALLNESS, type Spot } from './place';
import { evenly, net, noiseSquare, rock, stonesAlong } from './shapes';
import { FLAT_VERTEX, HILL_FRAGMENT, HILL_VERTEX, LAND_FRAGMENT, LAND_VERTEX, PLAN_FRAGMENT, SKY_FRAGMENT, SKY_VERTEX, STONE_FRAGMENT, STONE_VERTEX, WATER_FRAGMENT, WATER_VERTEX } from './shaders';
import { ABOUT_SHORE, ABOVE_SAID, AGAIN, beamSaid, COUNTING, FULL, HILLS_SAID, INVITE, MORE, numbers, PICKED, STILL, TIMES, WALKING } from './words';

const RAD = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the eye is, and which way it looks: to the right and down, in degrees */
interface Pose { x: number; y: number; z: number; right: number; down: number }
const KEYS = ['x', 'y', 'z', 'right', 'down'] as const;
const between = (a: Pose, b: Pose, t: number): Pose => Object.fromEntries(KEYS.map((k) => [k, mix(a[k], b[k], t)])) as unknown as Pose;
const pose = (x: number, y: number, z: number, right: number, down: number): Pose => ({ x, y, z, right, down });
const on = (coast: number, p: Pose): Pose => ({ ...p, x: p.x + coast * APART });

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.55, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = small ? 62 : 50;
  camera.near = 0.03;
  camera.far = 260;

  const POSES = small ? {
    shore: pose(0.05, 2.0, 5.6, 0, 12.5),
    above: pose(0, 11.5, 0.2, 0, 82),
    hills: pose(1.5 * APART, 3.4, 33, 0, 0.5),
  } : {
    shore: pose(0.1, 1.47, 4.4, 0.5, 8.3),
    above: pose(0, 7.6, -0.1, 0, 82),
    hills: pose(1.5 * APART, 2.3, 25.0, 0, -3.4),
  };

  // ---- the place
  const noise = noiseSquare();
  const plan = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.HalfFloatType, depthBuffer: false });
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const rows = new Float32Array((HILL_STEPS + 1) * 4);
  SHORES.forEach(({ label }, i) => rows.set(HILLS[label], i * (HILL_STEPS + 1)));
  const skyline = new THREE.DataTexture(rows, HILL_STEPS + 1, 4, THREE.RedFormat, THREE.FloatType);
  skyline.minFilter = skyline.magFilter = THREE.NearestFilter;
  skyline.needsUpdate = true;
  const shared: Record<string, THREE.IUniform> = {
    uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uPass: { value: 0 }, uNoise: { value: noise }, uPlan: { value: plan.texture }, uGlow: { value: null },
    uBeamAt: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uBeamOn: { value: [0, 0, 0, 0, 0, 0] },
    uSkyline: { value: skyline }, uCounted: { value: [-1, -1, -1, -1] }, uTall: { value: TALLNESS.shore[1] }, uSize: { value: TALL }, uPixel: { value: 0.001 },
  };
  const add = (g: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform> = {}) => {
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...own }, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const unproject = { value: new THREE.Matrix4() };
  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms: { ...shared, uUnproject: unproject }, depthTest: false, depthWrite: false }));
  sky.renderOrder = -1;
  scene.add(sky);
  const fine = small ? 0.7 : 1;
  const landNet = net(evenly(-APART / 2, APART / 2, Math.round(440 * fine)), evenly(1.7, HILL.foot + 0.12, Math.round(250 * fine)));
  // One column stands on each step of the product, and a few between
  const across = [...evenly(-APART / 2, -HILL.half, 16).slice(0, -1), ...evenly(-HILL.half, HILL.half, HILL_STEPS * (small ? 4 : 6)), ...evenly(HILL.half, APART / 2, 16).slice(1)];
  const hillNet = net(across, [...evenly(HILL.foot + 0.2, HILL.crest, small ? 60 : 96), ...evenly(HILL.crest, HILL.crest - 2.6, 12).slice(1)]);
  const pebble = rock(3, 2);
  const lands = SHORES.map((s, i) => {
    const own = { uCoast: { value: i } };
    add(landNet, LAND_VERTEX, LAND_FRAGMENT, own);
    add(hillNet, HILL_VERTEX, HILL_FRAGMENT, own);
    const many = small ? 500 : 950;
    const stones = new THREE.InstancedBufferGeometry();
    stones.index = pebble.index;
    for (const [name, a] of Object.entries(pebble.attributes)) stones.setAttribute(name, a);
    const at = Float32Array.from(stonesAlong(s, many, i + 2));
    for (let k = 0; k < at.length; k += 4) at[k] += i * APART;
    stones.setAttribute('aStone', new THREE.InstancedBufferAttribute(at, 4));
    stones.instanceCount = many;
    return add(stones, STONE_VERTEX, STONE_FRAGMENT);
  });
  const water = add(new THREE.PlaneGeometry(500, 400), WATER_VERTEX, WATER_FRAGMENT, { uMirror: { value: mirror.texture }, uView: { value: new THREE.Vector2(1, 1) }, uBend: { value: 1000 } });
  const wet = (water.material as THREE.ShaderMaterial).uniforms;
  const lamps = createLamps(scene, shared);
  shared.uGlow.value = lamps.glow;
  const beams = createBeams(scene, shared);

  /** Work out the plan of one coast */
  const survey = (i: number) => {
    const s = SHORES[i];
    const line = new THREE.DataTexture(shoreline(s), PIECES, 1, THREE.RGBAFormat, THREE.FloatType);
    line.needsUpdate = true;
    const drawing = screenFiller(new THREE.ShaderMaterial({
      vertexShader: FLAT_VERTEX, fragmentShader: PLAN_FRAGMENT, depthTest: false, depthWrite: false,
      uniforms: { uLine: { value: line }, uNoise: { value: noise }, uCubic: { value: new THREE.Vector4(...shoreCubic(getEntry(s.label).curve)) }, uStretch: { value: new THREE.Vector3(s.deep, s.wide, s.middle) }, uOwn: { value: i } },
    }));
    const table = new THREE.Scene().add(drawing);
    plan.viewport.set((i % 2) * 1024, Math.floor(i / 2) * 1024, 1024, 1024);
    plan.scissor.copy(plan.viewport);
    plan.scissorTest = true;
    renderer.setRenderTarget(plan);
    renderer.render(table, new THREE.OrthographicCamera());
    renderer.setRenderTarget(null);
    drawing.geometry.dispose();
    (drawing.material as THREE.Material).dispose();
    line.dispose();
  };
  /** The shore of the opening first, and the others while it is looked at */
  const unseen = [1, 0, 2, 3];

  // ---- what is going on
  let clock = 0;
  let free = calm;
  let here = 1;
  let view: View = 'shore';
  const look = { right: 0, up: 0, rightTo: 0, upTo: 0 };
  const counted = { now: [-1, -1, -1, -1], to: 0 };
  const reached = [0, 0, 0, 0]; // how many pairs of each chain are lit
  let held: Lamp | null = null;
  let shown: Lamp | null = null;
  const world = (coast: number, s: Spot): Spot => ({ x: s.x + coast * APART, z: s.z });

  /** Send a beam from one lamp through another. Where it lands a lamp is lit, and then its mirror image, with a glimmer across if it was dark. */
  const shine = (a: Lamp, b: Lamp, { slow = 1, stay = 1.2, quiet = false } = {}) => {
    const { kind, third } = sendBeam(SHORES[a.coast].label, a.at, b.at);
    const [p, q] = [world(a.coast, a.spot), world(b.coast, b.spot)];
    if (!third) {
      // Straight across, and out to sea on both sides
      for (const side of a === b ? [-1, 1] : [Math.sign(q.x - p.x)]) beams.send(p, { x: p.x + side * 15, z: p.z }, clock, { slow: slow * 2, stay });
      return { kind, known: true, gone: true, lamp: null };
    }
    const lamp = lamps.give(a.coast, third);
    const twin = lamps.twin(lamp);
    const known = lamp.lit;
    const c = world(lamp.coast, lamp.spot);
    // The landing may lie behind the first lamp or between the two
    const on_ = (v: Spot) => (v.x - p.x) * (q.x - p.x) + (v.z - p.z) * (q.z - p.z);
    const farthest = a === b || on_(c) < 0 || on_(c) > on_(q) ? c : q;
    const arrive = () => {
      lamps.light(lamp, clock);
      if (!twin.lit && lamp.seen && !calm) {
        beams.send(c, world(twin.coast, twin.spot), clock, { slow: quiet ? 0.5 : 0.9 * slow, stay: 0.1, cool: true, wide: 0.05, lands: () => lamps.light(twin, clock) });
      } else lamps.light(twin, clock);
    };
    if (a !== b && on_(c) < 0) beams.send(p, q, clock, { slow: slow * 0.6, stay: stay + slow * 0.4 });
    beams.send(p, farthest, clock, { slow, stay, lands: arrive });
    return { kind, known, gone: !lamp.seen, lamp };
  };
  const pair = (coast: number, k: number, now: number) => { const l = lamps.give(coast, lamps.chains[coast][k].at); lamps.light(l, now); lamps.light(lamps.twin(l), now); };
  /** Light the chain of a shore at once, as far as `many` */
  const fill = (coast: number, many: number, now = clock) => {
    const chain = lamps.chains[coast];
    for (; reached[coast] < Math.min(many, chain.length); reached[coast]++) pair(coast, reached[coast], now);
  };
  /** The next of the chain, with its beam */
  const next = (coast: number, quiet: boolean) => {
    const found = lamps.chains[coast][reached[coast]];
    if (!found) return false;
    reached[coast]++;
    const [a, b] = (found.from ?? [found.at, found.at]).map((P) => lamps.give(coast, P));
    if (!found.from || !a.seen || !b.seen) { pair(coast, reached[coast] - 1, clock); return true; }
    shine(a, b, { slow: quiet ? 0.45 : 1, stay: quiet ? 0.15 : 1.2, quiet });
    return true;
  };

  /** When nobody touches it, a beam goes out now and then between two lamps that are lit, and the lamp it finds flares up */
  let quietSince = 0;
  const idle = () => {
    if (!free || calm || view === 'hills' || held || clock - quietSince < 7) return;
    quietSince = clock;
    const lit = lamps.all.filter((l) => l.coast === here && l.lit);
    for (let tries = 0; tries < 12 && lit.length > 1; tries++) {
      const [a, b] = [0, 0].map(() => lit[Math.floor(Math.random() * lit.length)]);
      const third = a === b ? null : sendBeam(SHORES[here].label, a.at, b.at).third;
      // Near ones only: the fractions of far ones are long
      const c = third && lamps.give(here, third);
      if (!c || !c.seen || !c.lit || c === a || c === b) continue;
      shine(a, b, { slow: 1.8, stay: 1.6 });
      return;
    }
  };

  // ---- the opening
  const [seven, five] = [0, 1].map((k) => lamps.give(1, lamps.chains[1][k].at));
  const four = lamps.chains[0].map(({ at }) => lamps.give(0, at));
  const events: [number, () => void][] = [
    [0, () => lamps.light(seven, -1)],
    [TIMES.beam - 1.5, () => lamps.light(five, clock)],
    [TIMES.beam + 1.6, () => { shine(seven, five, { slow: 2.6, stay: 3 }); reached[1] = 3; }],
    [TIMES.mirror + 1.2, () => { lamps.light(lamps.twin(seven), clock); lamps.light(lamps.twin(five), clock); }],
    [TIMES.mirror + 1.5, () => { shine(seven, lamps.twin(five), { slow: 1.1, stay: 0.8 }); reached[1] = 4; }],
    ...Array.from({ length: 26 }, (_, i): [number, () => void] => [TIMES.more + 3.9 * (1 - (1 - i / 26) ** 1.5), () => { if (i < 14) next(1, true); else fill(1, Math.min(PAIRS, 18 + (i - 13) * 5)); }]),
    [TIMES.few - 0.4, () => four.forEach((l, i) => lamps.light(l, clock + 0.25 * i))],
    ...([[0, 2], [1, 2], [0, 1], [2, 2], [0, 3]] as const).map(([i, j], k): [number, () => void] => [TIMES.few + 1.7 + 1.0 * k, () => shine(four[i], four[j], { slow: 0.9, stay: 0.5 })]),
    [TIMES.over - 1.2, () => shine(seven, five, { slow: 1.8, stay: 4 })],
    [TIMES.ask - 1, () => { fill(1, PAIRS); fill(2, PAIRS); fill(3, PAIRS); }],
  ];
  let passed = 0;
  const near = world(0, seven.spot);
  const ROAD: [number, Pose][] = (small ? [
    [0, on(1, pose(near.x + 0.02, 0.17, near.z + 0.62, -6, 3))],
    [TIMES.beam - 0.6, on(1, pose(near.x + 0.10, 0.21, near.z + 0.70, -12, 6))],
    [TIMES.beam + 3, on(1, pose(0.9, 1.5, 4.8, -9, 12))],
    [TIMES.mirror + 1, on(1, pose(-0.35, 1.95, 5.9, 0, 12))],
    [TIMES.more + 3, on(1, pose(-0.1, 2.0, 5.5, 0, 12))],
    [TIMES.few - 0.3, on(1, pose(0, 2.0, 5.5, 0, 12))],
    [TIMES.few + 1.8, on(0, pose(0, 2.7, 7.4, 0, 11))],
    [TIMES.ask - 0.4, on(0, pose(0.2, 2.7, 7.4, 0, 11))],
    [TIMES.ask + 3, { ...POSES.hills, x: 0.5 * APART }],
    [TIMES.hills + 2, { ...POSES.hills, x: 0.5 * APART }],
    [TIMES.rank + 2, { ...POSES.hills, x: 2.5 * APART }],
  ] : [
    [0, on(1, pose(near.x + 0.02, 0.135, near.z + 0.50, -13, 2.5))],
    [TIMES.beam - 0.6, on(1, pose(near.x + 0.10, 0.165, near.z + 0.56, -20, 5))],
    [TIMES.beam + 3, on(1, pose(1.62, 0.78, 1.75, -37, 12))],
    [TIMES.mirror + 1, on(1, pose(0.55, 1.22, 2.95, -8, 10))],
    [TIMES.more + 3, on(1, pose(0.15, 1.42, 3.05, 1, 10))],
    [TIMES.few - 0.3, on(1, pose(0.05, 1.45, 3.10, 0, 10))],
    [TIMES.few + 1.8, on(0, pose(-0.3, 1.50, 3.3, 2, 10))],
    [TIMES.ask - 0.4, on(0, pose(0.1, 1.45, 3.2, 0, 9))],
    [TIMES.ask + 3.5, POSES.hills],
    [TIMES.rank + 2, { ...POSES.hills, z: POSES.hills.z - 1.2 }],
  ]) as [number, Pose][];
  ROAD.push([TIMES.over, on(1, POSES.shore)]);
  const filmed = (t: number): Pose => {
    const i = ROAD.findIndex(([at]) => at > t);
    if (i < 0) return ROAD[ROAD.length - 1][1];
    if (i === 0) return ROAD[0][1];
    const [[a, p], [b, q]] = [ROAD[i - 1], ROAD[i]];
    return between(p, q, smooth((t - a) / (b - a)));
  };
  const film = (t: number) => {
    while (passed < events.length && events[passed][0] <= t) events[passed++][1]();
    counted.now = counted.now.map(() => 1.06 * smooth((t - TIMES.ask - 2.5) / (TIMES.hills + 2.6 - TIMES.ask - 2.5)) - 0.06);
  };
  events.sort(([a], [b]) => a - b);

  /** From here on the visitor leads */
  const begin = () => {
    if (free) return;
    free = true;
    if (clock < TIMES.over) beams.clear();
    for (let i = 0; i < 4; i++) fill(i, PAIRS, clock - 5);
    four.forEach((l) => { if (!l.lit) lamps.light(l, clock - 5); });
    quietSince = clock;
    counted.to = 1;
    here = 1;
    view = 'shore';
    panel.show();
  };

  // ---- the camera
  let eye: Pose = calm ? on(1, POSES.shore) : ROAD[0][1];
  const aim = (): Pose => {
    if (!free) return filmed(clock);
    const still = on(view === 'hills' ? 0 : here, POSES[view]);
    const sway = calm ? 0 : Math.sin(clock * 0.11);
    if (view === 'hills') return { ...still, x: still.x + look.right * 20 + 0.25 * sway, y: still.y + look.up * 8 };
    // Turn round a place a little behind the island
    const middle = { x: here * APART, z: -0.9 };
    const turn = look.right + 0.010 * sway;
    const [dx, dz] = [still.x - middle.x, still.z - middle.z];
    const flat = Math.hypot(dx, dz);
    const climb = clamp(Math.atan2(still.y, flat) + look.up, 0.14, 1.45);
    const far = Math.hypot(flat, still.y);
    const from = Math.atan2(dx, dz) + turn;
    return {
      x: middle.x + far * Math.cos(climb) * Math.sin(from), y: far * Math.sin(climb), z: middle.z + far * Math.cos(climb) * Math.cos(from),
      right: still.right - turn / RAD, down: still.down + (climb - Math.atan2(still.y, flat)) / RAD,
    };
  };
  const behind = new THREE.PerspectiveCamera();
  behind.matrixWorldAutoUpdate = false;
  const flip = new THREE.Matrix4().makeScale(1, -1, 1);
  const place = (dt: number) => {
    const to = aim();
    if (!free || calm) eye = to;
    else eye = between(eye, to, 1 - Math.exp(-dt * 2.1));
    const [r, d] = [eye.right * RAD, eye.down * RAD];
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(eye.x + Math.sin(r) * Math.cos(d), eye.y - Math.sin(d), eye.z - Math.cos(r) * Math.cos(d));
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);
    shared.uPixel.value = (2 * Math.tan((camera.fov * RAD) / 2)) / stage.rows;
    wet.uBend.value = stage.rows / 2 / Math.tan((camera.fov * RAD) / 2);
    wet.uView.value.set(Math.round((size.w * stage.rows) / size.h), Math.round(stage.rows));
  };
  const spin = new THREE.Matrix4();
  const turnSky = (viewMatrix: THREE.Matrix4) => unproject.value.copy(camera.projectionMatrix).multiply(spin.copy(viewMatrix).setPosition(0, 0, 0)).invert();
  /** What the water mirrors: the same place, seen from as far below it */
  const reflect = () => {
    const [w, h] = [Math.round(wet.uView.value.x / 2), Math.round(wet.uView.value.y / 2)];
    if (mirror.width !== w || mirror.height !== h) mirror.setSize(w, h);
    behind.projectionMatrix.copy(camera.projectionMatrix);
    behind.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    behind.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip);
    behind.matrixWorld.copy(behind.matrixWorldInverse).invert();
    turnSky(behind.matrixWorldInverse);
    shared.uPass.value = 1;
    water.visible = false;
    lamps.mirror(true);
    renderer.setRenderTarget(mirror);
    renderer.render(scene, behind);
    renderer.setRenderTarget(null);
    lamps.mirror(false);
    water.visible = true;
    shared.uPass.value = 0;
    turnSky(camera.matrixWorldInverse);
  };

  const v = new THREE.Vector3();
  const onScreen = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h, front: v.z < 1 };
  };
  const ofLamp = (l: Lamp) => { const s = world(l.coast, l.spot); return onScreen(s.x, FLAME, s.z); };

  const grouped = (n: number) => n.toLocaleString('en');
  const tell = () => {
    const s = SHORES[here];
    const upTo = grouped(countedTo(counted.to));
    panel.set(here, view, counted.to, upTo);
    if (view === 'hills') {
      panel.read('Steepness of the hills so far', SHORES.map(({ label }) => steepness(HILLS[label], counted.to)).map((n) => (n === null ? '–' : Math.abs(n).toFixed(1))).join(', ') + ' from left to right', `Product over the primes up to ${upTo}`);
    } else if (shown) {
      const [x, y] = numbers(shown.at, small ? 22 : 38);
      panel.read('This lamp stands at', x, y);
    } else {
      const slope = steepness(HILLS[s.label], counted.to);
      const n = lamps.count(here);
      panel.read(getEntry(s.label).equation, s.rank ? `${n} lamps lit so far` : `${n} lamps, and no more`, slope === null ? 'Too few primes to judge the steepness' : `Steepness of the hills so far: ${Math.abs(slope).toFixed(1)}`);
    }
  };
  const tags = () => {
    const ends = ['level', 'rising', 'steeper', 'steepest'];
    const grand = view === 'hills' && free ? 1 : free ? 0 : smooth((clock - TIMES.hills - 2.2) / 1) * (1 - smooth((clock - TIMES.rank - 2) / 0.8));
    SHORES.forEach(({ rank }, i) => {
      // In the close part of the opening the first tags are the fractions of the lamps
      if (!free && clock < TIMES.mirror + 1 && i < 3) {
        const third = lamps.give(1, sendBeam('37a1', seven.at, five.at).third!);
        const l = [seven, five, third][i];
        const p = ofLamp(l);
        const seen = smooth((clock - [1.2, TIMES.beam + 0.3, TIMES.beam + 4.3][i]) / 0.8) * (1 - smooth((clock - TIMES.mirror - 0.2) / 0.7)) * (p.front ? 1 : 0);
        const [x, y] = numbers(l.at, 30);
        const close = i === 0 ? 1 - smooth((clock - TIMES.beam + 0.4) / 2) : 0;
        panel.tag(i, `${x}\n${y}`, clamp(p.x + close * 130, 80, size.w - 80), Math.max(p.y - 46 * (1 - close), size.h * 0.27), seen);
        return;
      }
      const p = onScreen(i * APART, 0, 0);
      const lampsNeeded = ['four lamps', 'endless from one', 'endless from two', 'endless from three'][i];
      const words = !free && clock < TIMES.rank + 0.4 ? `${lampsNeeded}\n${ends[i]}` : `${lampsNeeded}\nrank ${rank}`;
      panel.tag(i, small ? (free || clock > TIMES.rank ? `rank ${rank}` : ends[i]) : words, clamp(p.x, small ? 34 : 96, size.w - (small ? 34 : 96)), p.y + (small ? 54 : 92), grand * (p.front && p.x > -60 && p.x < size.w + 60 ? 1 : 0));
    });
    if (held) { const p = ofLamp(held); panel.ring(p.x, p.y, p.front && view !== 'hills'); } else panel.ring(0, 0, false);
  };

  const goTo = (i: number) => { begin(); quietSince = clock; held = shown = null; here = i; view = 'shore'; look.rightTo = look.upTo = 0; say(ABOUT_SHORE[i]); };
  const seeFrom = (to: View) => {
    begin();
    quietSince = clock;
    held = null;
    view = to;
    look.rightTo = look.upTo = 0;
    say(to === 'hills' ? HILLS_SAID : to === 'above' ? ABOVE_SAID : ABOUT_SHORE[here]);
  };
  const countTo = (to: number) => { begin(); counted.to = clamp(to, 0, 1); say(COUNTING); };
  let waiting: { at: number; go: () => void }[] = [];
  const again = () => {
    begin();
    beams.clear();
    waiting = [];
    held = shown = null;
    if (view === 'hills') view = 'shore';
    lamps.darken(here);
    lamps.restart(here);
    reached[here] = 0;
    fill(here, SHORES[here].rank || 1);
    say(AGAIN);
  };
  /** A few more of the chain, one beam after another */
  let turn = 1;
  const more = () => {
    begin();
    if (view === 'hills') view = 'shore';
    shown = null;
    if (here === 0) {
      const dark = four.filter((l) => !l.lit);
      if (dark.length) { dark.forEach((l) => lamps.light(l, clock)); say(ABOUT_SHORE[0]); return; }
      const pairs = four.flatMap((a, i) => four.slice(i).map((b) => [a, b]));
      const [a, b] = pairs[turn++ % pairs.length];
      say(beamSaid(shine(a, b).kind, true, true));
      return;
    }
    if (reached[here] >= lamps.chains[here].length) { say(FULL); return; }
    const coast = here;
    const many = reached[coast] < 8 ? 4 : 10;
    for (let i = 0; i < many; i++) waiting.push({ at: clock + (calm ? 0 : i * 0.28), go: () => { next(coast, true); } });
    say(MORE);
  };

  const panel = createPanel(container, small, { shore: goTo, more, again, view: seeFrom, count: countTo });
  if (calm) {
    while (unseen.length) survey(unseen.shift()!);
    for (let i = 0; i < 4; i++) fill(i, PAIRS, -9);
    counted.to = 1;
    panel.show();
    shine(seven, five);
    say(STILL);
  }

  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    if (unseen.length) survey(unseen.shift()!);
    shared.uTime.value = calm ? 20 : clock;
    if (!free) { film(clock); if (clock > TIMES.over + 0.1) begin(); }
    else counted.now = counted.now.map((n) => (calm ? counted.to : n + (counted.to - n) * (1 - Math.exp(-dt * 5))));
    shared.uCounted.value = counted.now;
    for (const w of waiting.filter((w_) => w_.at <= clock)) { waiting = waiting.filter((o) => o !== w); w.go(); }
    const ease = calm ? 1 : 1 - Math.exp(-dt * 6);
    look.right += (look.rightTo - look.right) * ease;
    look.up += (look.upTo - look.up) * ease;
    // The four ranges grow taller together when they are seen side by side
    const tall = free ? (view === 'hills' ? 1 : 0) : smooth((clock - TIMES.ask) / 3) * (1 - smooth((clock - TIMES.rank - 2) / (TIMES.over - TIMES.rank - 2)));
    shared.uTall.value += (mix(TALLNESS.shore[free ? here : 1] * (small ? 0.92 : 1), TALLNESS.hills * (small ? 1.2 : 1), tall) - shared.uTall.value) * (calm || !free ? 1 : 1 - Math.exp(-dt * 2.1));
    idle();
    place(dt);
    beams.step(clock, calm);
    lamps.step(renderer, clock, calm);
    reflect();
    tags();
    tell();
  });

  // ---- the visitor
  const nearest = (x: number, y: number, within: number) => {
    let best: Lamp | null = null;
    let far = within;
    for (const l of lamps.all) {
      if (l.coast !== here || !l.lit) continue;
      const p = ofLamp(l);
      const d = Math.hypot(p.x - x, p.y - y);
      if (p.front && d < far) { far = d; best = l; }
    }
    return best;
  };
  const send = (a: Lamp, b: Lamp) => {
    quietSince = clock;
    const got = shine(a, b);
    held = null;
    shown = got.lamp;
    say(beamSaid(got.kind, got.known, got.gone));
  };
  const choose = (l: Lamp) => {
    if (held) { send(held, l); return; }
    held = shown = l;
    say(PICKED);
  };
  let entered = false;
  let touching = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '4') goTo(+k - 1);
    else if (k === 'l') more();
    else if (k === 'r') again();
    else if (k === 'h') seeFrom(view === 'hills' ? 'shore' : 'hills');
    else if (k === 'v') seeFrom(view === 'above' ? 'shore' : 'above');
    else if (k === '+' || k === '=') countTo(counted.to + 0.05);
    else if (k === '-') countTo(counted.to - 0.05);
    else if (k === ',' || k === '.') {
      begin();
      if (view === 'hills') view = 'shore';
      const lit = lamps.all.filter((l) => l.coast === here && l.lit).sort((a, b) => a.spot.x - b.spot.x);
      const i = shown ? lit.indexOf(shown) : -1;
      shown = lit[(i + (k === '.' ? 1 : i < 0 ? 0 : -1) + lit.length) % lit.length];
      const p = ofLamp(shown);
      if (!held) say(WALKING);
      panel.ring(p.x, p.y, true);
    } else if (k === 'b' && shown) { begin(); choose(shown); }
  };
  const pressed = (e: PointerEvent) => { touching = e.pointerType === 'touch'; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerdown', pressed);

  return {
    drag(dx, dy) {
      begin();
      look.rightTo = clamp(look.rightTo - (dx / size.w) * (view === 'hills' ? 1.6 : 1.5), view === 'hills' ? -1 : -0.85, view === 'hills' ? 1 : 0.85);
      look.upTo = clamp(look.upTo + (dy / size.h) * 0.9, -0.2, 0.95);
    },
    tap(x, y) {
      const early = !free;
      begin();
      const key = entered;
      entered = false;
      if (key) { more(); return; }
      if (early) { say(INVITE); return; }
      if (view === 'hills') {
        const i = SHORES.reduce((b, _, k) => (Math.abs(onScreen(k * APART, 0, -2).x - x) < Math.abs(onScreen(b * APART, 0, -2).x - x) ? k : b), 0);
        goTo(i);
        return;
      }
      const l = nearest(x, y, touching ? 40 : 24);
      if (l) choose(l);
      else { held = shown = null; say(INVITE); }
    },
    hover(at) { container.style.cursor = at && free && (view === 'hills' || nearest(at.x, at.y, 20)) ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerdown', pressed);
      container.style.cursor = '';
      panel.dispose();
      lamps.dispose();
      for (const t of [noise, skyline]) t.dispose();
      plan.dispose();
      mirror.dispose();
      for (const l of lands) l.geometry.dispose();
      stage.dispose();
    },
  };
}
