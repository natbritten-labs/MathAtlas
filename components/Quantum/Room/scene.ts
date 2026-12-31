import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { ANSWERS, BEST_ROUNDS, bitOf, bits, QUBITS } from '@/lib/quantum/register';
import { CHIP, CHIP_TOP, createMachine, DISCS, PUCK } from './machine';
import { createPanel } from './panel';
import { createSearch } from './search';
import {
  CHIP_FRAGMENT, CHIP_VERTEX, DARK_FRAGMENT, DARK_VERTEX, GEM_FRAGMENT, GLASS_FRAGMENT, GLASS_VERTEX, LENGTH, METAL_FRAGMENT, METAL_VERTEX, RING, RING_FRAGMENT,
  RING_VERTEX, THICK, WATER, WATER_FRAGMENT,
} from './shaders';
import { AGAIN, CABLES, CHIP as ABOUT_CHIP, INVITE, percent, rounds, tellHidden, tellPlate, tellRead, tellReady, tellRound, TIMES } from './words';

/** The first hidden answer: 101101 */
const FIRST = 0b101101;
const DEGREE = Math.PI / 180;
const FOV = 24;
/** Where on the ring a crystal stands */
const angleOf = (answer: number) => (answer / ANSWERS) * 2 * Math.PI;

/** Where the camera looks: a height on the axis, how much height fills the screen, and its angles */
interface Look { y: number; high: number; pitch: number; yaw: number }

/** The way down. The chip is seen through one of the four openings between its cables, a quarter turn apart. */
function journey(tall: boolean, whole: Look, near64: Look, rest: Look, grown: Look): [number, Look][] {
  const end = rest.yaw;
  const opening = Math.round((end - 0.35) / (Math.PI / 2)) * (Math.PI / 2);
  const near = tall ? 1.5 : 1;
  const at = (y: number, high: number, pitch: number, yaw: number): Look => ({ y, high, pitch: pitch * DEGREE, yaw });
  return [
    [0, { ...whole, high: whole.high * 1.12, pitch: -5 * DEGREE, yaw: opening - 3.2 }],
    [TIMES.down - 0.4, { ...whole, high: whole.high * 0.97, pitch: -3 * DEGREE, yaw: opening - 2.75 }],
    [TIMES.down + 2.2, at(4.45, 2.5 * near, 5, opening - 2.2)],
    [TIMES.space, at(3.05, 2.3 * near, 8, opening - 1.4)],
    [TIMES.space + 3.4, at(1.5, 2.2 * near, 9, opening - 0.65)],
    [TIMES.chip + 1.2, at(0.06, tall ? 1.55 : 0.98, 33, opening - 0.05)],
    [TIMES.crystals - 0.8, at(0.04, tall ? 1.38 : 0.86, 38, opening + 0.05)],
    // Close and from above for the first sight of all 64, and back as the marked one grows
    [TIMES.crystals + 2, { ...near64, yaw: end - 0.55 }],
    [TIMES.first + 0.6, { ...near64, yaw: end - 0.1 }],
    [TIMES.more, { ...rest, high: rest.high * 0.94 }],
    [TIMES.more + 5, grown],
    [TIMES.over, { ...grown, yaw: end + 0.08 }],
  ];
}

function lookAt(keys: [number, Look][], clock: number): Look {
  const i = keys.findIndex(([at]) => at > clock);
  if (i < 0) return keys[keys.length - 1][1];
  if (i === 0) return keys[0][1];
  const mix = (name: keyof Look, change = (x: number) => x) => {
    const v = (k: number) => change(keys[k][1][name]);
    // Each stretch meets the next at the harmonic mean of their speeds, or at rest where the way turns back
    const speed = (k: number) => {
      if (k <= 0 || k >= keys.length - 1) return 0;
      const before = (v(k) - v(k - 1)) / (keys[k][0] - keys[k - 1][0]);
      const after = (v(k + 1) - v(k)) / (keys[k + 1][0] - keys[k][0]);
      return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    };
    const span = keys[i][0] - keys[i - 1][0];
    const s = (clock - keys[i - 1][0]) / span;
    const [s2, s3] = [s * s, s * s * s];
    return (2 * s3 - 3 * s2 + 1) * v(i - 1) + (s3 - 2 * s2 + s) * span * speed(i - 1) + (3 * s2 - 2 * s3) * v(i) + (s3 - s2) * span * speed(i);
  };
  return { y: mix('y'), high: Math.exp(mix('high', Math.log)), pitch: mix('pitch'), yaw: mix('yaw') };
}

/** One crystal: six sides and a point. The shader gives it its length. */
function crystal(): THREE.InstancedBufferGeometry {
  const [position, normal, edge]: number[][] = [[], [], []];
  const corner = (k: number, y: number) => new THREE.Vector3(THICK * Math.sin((k * Math.PI) / 3), y, THICK * Math.cos((k * Math.PI) / 3));
  const face = (points: THREE.Vector3[], up: number, k: number, weights: number[][]) => {
    const a = ((k + 0.5) * Math.PI) / 3;
    points.forEach((p, i) => {
      position.push(p.x, p.y, p.z);
      normal.push(Math.sin(a), up, Math.cos(a));
      edge.push(...weights[i]);
    });
  };
  for (let k = 0; k < 6; k++) {
    const [a, b, c, d] = [corner(k, 0), corner(k + 1, 0), corner(k + 1, 1), corner(k, 1)];
    // Only the long edges are lines: the diagonal and the foot are kept from showing
    face([a, b, c, a, c, d], 0, k, [[0, 1, 1], [1, 0, 1], [1, 0, 1], [0, 1, 1], [1, 0, 1], [0, 1, 1]]);
    face([d, c, new THREE.Vector3(0, 2, 0)], 1, k, [[0, 1, 0], [1, 0, 0], [1, 1, 1]]);
  }
  const g = new THREE.InstancedBufferGeometry();
  for (const [name, values] of [['position', position], ['normal', normal], ['aEdge', edge]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  g.instanceCount = ANSWERS;
  return g;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > 1.1 * container.clientWidth;
  /** The camera's angle that brings a crystal to the front, on the right */
  const facing = (answer: number) => angleOf(answer) - (tall ? 38 : 52) * DEGREE;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.11, radius: 0.3, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0.1,
  });
  if (!stage) return null;
  const { camera, scene, size, renderer } = stage;

  // ---- what everything shares
  const search = createSearch(FIRST);
  /** For each answer its amplitude as shown, and how much light its crystal gives */
  const amps = new THREE.DataTexture(new Float32Array(2 * ANSWERS), ANSWERS, 1, THREE.RGFormat, THREE.FloatType);
  const ampsData = amps.image.data as unknown as Float32Array;
  const shared = {
    uYaw: { value: new THREE.Vector2(1, 0) }, uLamp: { value: 1 }, uAmps: { value: amps }, uIce: { value: 0 },
    uPick: { value: 0 }, uPicked: { value: 0 }, uPulse: { value: new THREE.Vector3(-9, 0, 0.1) },
    uCome: { value: 0 }, uPixel: { value: 1e-3 }, uFlash: { value: 0 }, uTall: { value: 0 }, uClip: { value: -99 },
    uLights: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  };
  const METALS = { gold: [1.0, 0.745, 0.33], copper: [0.96, 0.56, 0.38], steel: [0.80, 0.81, 0.83] };
  const gem = new THREE.ShaderMaterial({ vertexShader: METAL_VERTEX, fragmentShader: GEM_FRAGMENT, defines: { BOUNCES: 1, CAP: 1 }, uniforms: shared });
  const KINDS = { plain: {}, plate: { PLATE: 1 }, cable: { CABLE: 1 }, cap: { CAP: 1 }, rail: { RAIL: 1 } };
  const machine = createMachine((metal, kind) => new THREE.ShaderMaterial({
    vertexShader: METAL_VERTEX, fragmentShader: METAL_FRAGMENT,
    defines: { BOUNCES: kind === 'plate' ? 3 : 2, ...KINDS[kind] },
    uniforms: { ...shared, uColour: { value: new THREE.Vector3(...METALS[metal]) }, uBlur: { value: kind === 'cable' ? 0.09 : 0.05 } },
  }), small, { r: RING, count: ANSWERS, gem });
  scene.add(machine.group);

  const dark = screenFiller(new THREE.ShaderMaterial({
    vertexShader: DARK_VERTEX, fragmentShader: DARK_FRAGMENT, uniforms: { ...shared, uUnproject: { value: new THREE.Matrix4() } }, depthTest: false, depthWrite: false,
  }));
  dark.renderOrder = -1;
  scene.add(dark);

  const qubits = { value: new Array<number>(QUBITS).fill(0) };
  const chip = new THREE.Mesh(new THREE.PlaneGeometry(2 * CHIP, 2 * CHIP).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader: CHIP_VERTEX, fragmentShader: CHIP_FRAGMENT, defines: { BOUNCES: 2 }, uniforms: { ...shared, uPlan: { value: machine.plan }, uQubits: qubits },
  }));
  chip.position.y = CHIP_TOP;
  scene.add(chip);

  // ---- the 64 amplitudes
  const cut = crystal();
  const ones = new THREE.InstancedBufferAttribute(new Float32Array(4 * ANSWERS), 4).setUsage(THREE.DynamicDrawUsage);
  cut.setAttribute('aOne', ones);
  const glass = new THREE.Mesh(cut, new THREE.ShaderMaterial({
    vertexShader: GLASS_VERTEX, fragmentShader: GLASS_FRAGMENT, defines: { BOUNCES: 1 }, uniforms: shared, side: THREE.DoubleSide,
  }));
  glass.frustumCulled = false;
  scene.add(glass);
  const show = { value: 0 };
  const mean = new THREE.Mesh(new THREE.TorusGeometry(RING, 0.0075, 8, 256).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader: RING_VERTEX, fragmentShader: RING_FRAGMENT, uniforms: { uShow: show, uYaw: shared.uYaw }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(mean);

  // ---- the water, and the second camera that sees what it mirrors
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const below = new THREE.PerspectiveCamera();
  const drops = [new THREE.Vector4(0, 0, 99, 0), new THREE.Vector4(0, 0, 99, 0), new THREE.Vector4(0, 0, 99, 0)];
  const waves = { uMirror: { value: mirror.texture }, uMirrored: { value: new THREE.Matrix4() }, uDrops: { value: drops }, uTime: { value: 0 } };
  const water = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2).translate(0, WATER, 0), new THREE.ShaderMaterial({
    vertexShader: RING_VERTEX, fragmentShader: WATER_FRAGMENT, uniforms: { ...shared, ...waves },
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  water.renderOrder = 4;
  scene.add(water);
  let dropped = 0;
  const drop = (x: number, z: number, strength: number) => { drops[dropped++ % drops.length].set(x, z, 0, strength); };
  const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  /** Draw what the water mirrors: the scene seen from as far below the water as the eye is above it */
  const reflect = (aim: number) => {
    below.position.set(camera.position.x, 2 * WATER - camera.position.y, camera.position.z);
    below.lookAt(0, 2 * WATER - aim, 0);
    below.projectionMatrix.copy(camera.projectionMatrix);
    // Up and down change places
    below.projectionMatrix.elements[9] *= -1;
    below.projectionMatrixInverse.copy(below.projectionMatrix).invert();
    below.updateMatrixWorld();
    waves.uMirrored.value.multiplyMatrices(BIAS, below.projectionMatrix).multiply(below.matrixWorldInverse);
    const rows = Math.round(stage.rows * 0.6);
    mirror.setSize(Math.round((rows * size.w) / size.h), rows);
    const pixel = shared.uPixel.value;
    shared.uPixel.value = pixel / 0.6;
    shared.uClip.value = WATER;
    dark.visible = water.visible = false;
    renderer.setRenderTarget(mirror);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, below);
    renderer.setRenderTarget(null);
    dark.visible = water.visible = true;
    shared.uClip.value = -99;
    shared.uPixel.value = pixel;
  };

  // ---- where you look from
  const rest: Look = tall
    ? { y: 0.32, high: 6.8, pitch: 14 * DEGREE, yaw: facing(FIRST) }
    : { y: 0.12, high: 3.95, pitch: 15 * DEGREE, yaw: facing(FIRST) };
  /** Room for a crystal at its longest */
  const grown: Look = tall ? { ...rest, y: 0.45, high: 7.4 } : { ...rest, y: 0.36, high: 4.9 };
  const near64: Look = tall ? { ...rest, y: 0.15, high: 5.6, pitch: 20 * DEGREE } : { ...rest, y: 0.02, high: 3.35, pitch: 20 * DEGREE };
  const wholeView: Look = tall ? { y: 1.35, high: 10.2, pitch: -2 * DEGREE, yaw: 0 } : { y: 1.75, high: 8.5, pitch: -2 * DEGREE, yaw: 0 };
  /** The picture's middle lies below the screen's, clear of the words */
  const DROP = tall ? 0.11 : 0.17;
  const keys = journey(tall, tall ? { ...wholeView, y: 2.35, high: 8.8 } : { ...wholeView, y: 1.72, high: 7.35 }, near64, rest, grown);
  let look: Look = calm ? rest : keys[0][1];
  let far = false;
  const hand = { yaw: 0, pitch: 0, spin: 0, tip: 0 };
  let base = facing(FIRST);

  let clock = 0;
  /** Turn the machine the short way, until this crystal stands on the right, clear of the gold */
  const present = (answer: number) => {
    const from = look.yaw + hand.yaw;
    base = facing(answer) + Math.round((from - facing(answer)) / (2 * Math.PI)) * 2 * Math.PI;
    look = { ...look, yaw: from };
    Object.assign(hand, { yaw: 0, spin: 0 });
  };
  let over = calm;       // the opening has ended, or was cut short
  let overAt = calm ? -1e3 : TIMES.over;
  let told: { at: number; line: string } | null = null;
  const later = (line: string, wait: number) => { told = { at: clock + (calm ? 0 : wait), line }; };
  let pulseAt = -9;
  let touched = -1e3;
  let picked = 0;
  let pointed: number | null = null; // the crystal under the pointer
  // A tap that comes without a press of the pointer is a key
  let pressed = false;
  const press = () => { pressed = true; };
  container.addEventListener('pointerdown', press, true);

  let flashAt = -9;
  /** One round, with a signal down the cables as it begins */
  const round = (turn: number, pause: number, swing: number, begins = clock) => { pulseAt = search.round(begins, turn, pause, swing) - 0.1; };
  const measure = (random: () => number) => {
    const got = search.measure(random, clock);
    flashAt = clock;
    drop(RING * Math.sin(angleOf(got)), RING * Math.cos(angleOf(got)), 0.8);
    return got;
  };

  // ---- what happens by itself: the opening, and later one search after another
  let script: [number, () => void][] = calm ? [] : [
    [TIMES.first + 0.6, () => round(1.3, 1, 2.1)],
    ...Array.from({ length: BEST_ROUNDS - 1 }, (_, k): [number, () => void] => [TIMES.more + 0.1 + 1.06 * k, () => round(0.4, 0.14, 0.52)]),
    [TIMES.read + 0.8, () => { measure(() => 0.5); }],
  ];
  const SLOW = [1.3, 0.9, 2.1] as const;
  /** Hide an answer, look for it slowly, wait where all 64 can be seen, then finish and read */
  const searchAlone = () => {
    const at = clock;
    script = [
      [at, () => { search.restart(clock, Math.floor(Math.random() * ANSWERS)); present(search.answer); }],
      [at + 4, () => round(...SLOW)],
      [at + 9.5, () => round(...SLOW)],
      ...[0, 1, 2, 3].map((k): [number, () => void] => [at + 23 + 2.3 * k, () => round(0.7, 0.35, 1.1)]),
      [at + 34, () => { measure(Math.random); }],
      [at + 41, () => {}],
    ];
  };
  const run = () => { for (let k = 0; k < BEST_ROUNDS; k++) round(0.42, 0.14, 0.56, clock + 0.9); };
  /** The still picture rests where the marked crystal stands out and the others are still tall */
  const RESTING = 2;
  if (calm) { for (let k = 0; k < RESTING; k++) search.round(0, 0, 0, 0); search.settle(); }

  const panel = createPanel(container, tall, {
    round() {
      ready();
      if (search.got !== null) { search.restart(clock); say(AGAIN); } else {
        if (search.busy(clock)) return;
        const before = search.chanceOf(search.answer);
        round(0.8, 0.5, 1.2);
        later(tellRound(search.rounds, before, search.chanceOf(search.answer)), 2.3);
      }
      if (calm) search.settle();
    },
    read() {
      ready();
      if (search.got !== null || search.busy(clock)) return;
      const before = Array.from({ length: ANSWERS }, (_, i) => search.chanceOf(i));
      const got = measure(Math.random);
      later(tellRead(got, search.answer, before[got]), 0.8);
      if (calm) search.settle();
    },
    whole() { ready(); far = !far; hand.pitch = 0; },
  });
  if (calm) panel.showButtons();

  /** The visitor takes over: the opening stops where it is */
  function ready() {
    touched = clock;
    told = null;
    script = [];
    if (over) return;
    over = true;
    overAt = clock;
    base = facing(search.answer);
    search.cut(clock);
    search.restart(clock);
  }

  const p = new THREE.Vector3();
  const screen = (x: number, y: number, z: number) => {
    p.set(x, y, z).project(camera);
    return { x: (p.x + 1) * 0.5 * size.w, y: (1 - p.y) * 0.5 * size.h };
  };
  const tipOf = (i: number, share = 1) => {
    const a = angleOf(i);
    return screen(RING * Math.sin(a), search.shown[i] * LENGTH * share, RING * Math.cos(a));
  };
  /** The crystal nearest a place on the screen, and how far off it is */
  const rodAt = (x: number, y: number) => {
    let best = { i: 0, gap: Infinity };
    for (let i = 0; i < ANSWERS; i++) {
      const [a, b] = [tipOf(i, 0), tipOf(i)];
      const [ux, uy] = [b.x - a.x, b.y - a.y];
      const t = Math.min(1, Math.max(0, ((x - a.x) * ux + (y - a.y) * uy) / Math.max(1, ux * ux + uy * uy)));
      // Where the near and the far side of the ring are both close, the near one is meant
      const front = Math.cos(angleOf(i) - look.yaw);
      const gap = Math.hypot(x - a.x - ux * t, y - a.y - uy * t) - 2 * front;
      if (gap < best.gap) best = { i, gap };
    }
    return best;
  };
  const ray = new THREE.Raycaster();
  /** What part of the machine is under a place on the screen */
  const partAt = (x: number, y: number): number | 'chip' | 'cables' | null => {
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    const plates = [...DISCS.map((q, i) => ({ ...q, what: i as number | 'chip' })), { ...PUCK, what: 'chip' as const }];
    let best: { t: number; what: number | 'chip' } | null = null;
    for (const { y: h, r, what } of plates) {
      // The closest the ray comes to the plate's thin edge, or where it goes through its face
      const slack = (6 / size.h) * look.high;
      for (const height of [h + 0.025 + slack, h, h - 0.025 - slack]) {
        const t = (height - o.y) / (Math.abs(d.y) < 1e-5 ? 1e-5 : d.y);
        if (t > 0 && Math.hypot(o.x + d.x * t, o.z + d.z * t) < r && (!best || t < best.t)) best = { t, what };
      }
    }
    if (best) return best.what;
    const t = -(o.x * d.x + o.z * d.z) / (d.x * d.x + d.z * d.z);
    const [h, off] = [o.y + d.y * t, Math.hypot(o.x + d.x * t, o.z + d.z * t)];
    return h > -0.45 && h < 5.9 && off < 1.25 ? 'cables' : null;
  };

  let sunk = false; // the marked crystal's point is under water
  const plateSeen = DISCS.map(() => 0);
  const unproject = (dark.material as THREE.ShaderMaterial).uniforms.uUnproject.value as THREE.Matrix4;
  const ease = (dt: number, rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
  let warm = false;

  stage.run((dt, time) => {
    clock = time;
    if (!over && clock >= TIMES.over) { over = true; overAt = clock; }
    while (script.length && clock >= script[0][0]) script.shift()![1]();
    // Left alone, it hides another answer and finds it, again and again
    if (over && !calm && !far && !script.length && !search.busy(clock) && clock - Math.max(overAt, touched) > (touched > overAt ? 38 : 3)) {
      if (touched > overAt) say(INVITE);
      touched = -1e3;
      searchAlone();
    }
    search.step(clock);

    // ---- the eye
    hand.yaw += hand.spin * dt;
    hand.pitch += hand.tip * dt;
    hand.spin *= Math.exp(-dt * 2.6);
    hand.tip *= Math.exp(-dt * 3.4);
    const drift = calm ? 0 : 1;
    if (over) {
      // Further back while the marked crystal is long
      const long = smooth((Math.abs(search.shown[search.got ?? search.answer]) - 0.55) / 0.4);
      const to = far ? wholeView : { ...rest, y: rest.y + (grown.y - rest.y) * long, high: rest.high + (grown.high - rest.high) * long };
      const rate = ease(dt, 1.9);
      const since = Math.max(0, clock - overAt);
      look = {
        y: look.y + (to.y - look.y) * rate,
        high: look.high * Math.pow(to.high / look.high, rate),
        pitch: look.pitch + (to.pitch - look.pitch) * rate,
        yaw: look.yaw + (base + drift * 0.16 * Math.sin(since * 0.13) - look.yaw) * rate,
      };
    } else look = lookAt(keys, clock);
    const away = look.high / 2 / Math.tan((FOV * DEGREE) / 2);
    // Never under water
    const lowest = Math.max(-14 * DEGREE, Math.asin(Math.min(0.9, (WATER + 0.4 - look.y) / away)));
    hand.pitch = Math.min(38 * DEGREE - look.pitch, Math.max(lowest - look.pitch, hand.pitch));
    const [yaw, pitch] = [look.yaw + hand.yaw, look.pitch + hand.pitch];
    camera.fov = FOV;
    // Near enough for the water at the bottom of the picture
    const down = Math.sin(pitch) + Math.cos(pitch) * Math.tan((FOV * DEGREE) / 2) * 1.25;
    const shore = down > 0 ? (0.95 * (look.y + away * Math.sin(pitch) - WATER)) / down : Infinity;
    camera.near = Math.max(0.05, Math.min(away - 4, shore));
    camera.far = away + 40;
    camera.position.set(away * Math.cos(pitch) * Math.sin(yaw), look.y + away * Math.sin(pitch), away * Math.cos(pitch) * Math.cos(yaw));
    camera.lookAt(0, look.y, 0);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = DROP * smooth((look.high - 0.6) / 2.5) + 0.05;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    unproject.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    shared.uPixel.value = (2 * Math.tan((FOV * DEGREE) / 2)) / stage.rows;
    shared.uYaw.value.set(Math.cos(yaw), Math.sin(yaw));

    // ---- light
    shared.uLamp.value = (calm ? 1 : smooth((clock - 0.2) / 2.6)) * (1 + 0.35 * smooth((look.high - 5) / 2.5));
    const come = over ? 1 : Math.min(1, Math.max(0, (clock - TIMES.crystals + 0.2) / 3.4));
    shared.uCome.value = come;
    shared.uIce.value = come;
    show.value = search.ring.seen;
    mean.position.y = search.ring.at * LENGTH;
    mean.visible = search.ring.seen > 0.01;
    const since = clock - pulseAt;
    shared.uPulse.value.set(5.9 - 7.2 * since, since > 0 && since < 1.4 && !calm ? 1.5 * Math.min(1, since * 6) : 0, 0.3);
    shared.uPicked.value += ((clock < picked ? 1 : 0) - shared.uPicked.value) * ease(dt, 5);
    const main = search.got ?? search.answer;
    const { turn, front } = search.pose;
    shared.uFlash.value = clock > flashAt && !calm ? Math.exp(-2.4 * (clock - flashAt)) * Math.min(1, (clock - flashAt) * 9) : 0;
    for (let i = 0; i < ANSWERS; i++) {
      const amp = search.shown[i] * smooth(come * 2.16 - (i / ANSWERS) * 1.15);
      const marked = i === main && (over || clock > TIMES.first);
      const upset = marked && (turn > 0 || amp < 0);
      // Longer is brighter. Turned over it is dim.
      const wanted = Math.min(1.3, (0.05 + Math.abs(amp)) * (upset ? 0.35 : 1) + 0.35 * search.stir[i] + (marked && !upset ? 0.2 : 0) + (i === pointed ? 0.45 : 0));
      const light = ampsData[2 * i + 1] + (wanted - ampsData[2 * i + 1]) * ease(dt, 9);
      ampsData[2 * i] = amp;
      ampsData[2 * i + 1] = light;
      ones.setXYZW(i, i, amp, i === search.answer ? turn : 0, light);
    }
    amps.needsUpdate = ones.needsUpdate = true;
    // The marked crystal lights the metal from the side, and so do the two fronts of the swing
    const [lamp, ...fronts] = shared.uLights.value;
    const [at0, reach] = [angleOf(main), ampsData[2 * main] * LENGTH];
    shared.uTall.value = reach * Math.cos(turn);
    lamp.set(RING * Math.sin(at0), 0, RING * Math.cos(at0), ampsData[2 * main + 1] * Math.abs(ampsData[2 * main]) * 2.2 + 5 * shared.uFlash.value);
    fronts.forEach((l, k) => {
      const a = angleOf(search.answer) + (k ? -1 : 1) * Math.PI * front;
      l.set(RING * Math.sin(a), 0.25, RING * Math.cos(a), front < 0 ? 0 : 1.3 * Math.sin(Math.PI * Math.min(1, front * 0.9 + 0.1)));
    });
    // The water moves where the point goes in or comes out
    const out = RING + reach * Math.sin(turn);
    const wet = reach * Math.cos(turn) < WATER;
    if (wet !== sunk) { sunk = wet; drop(out * Math.sin(at0), out * Math.cos(at0), Math.min(1, Math.abs(reach))); }
    for (const d of drops) d.z += dt;
    waves.uTime.value = calm ? 0 : clock;
    // Before a reading a qubit glows as its chance of being 1. After it, it is lit for 1 and dark for 0.
    const chipSeen = over ? 1 : smooth((clock - TIMES.chip) / 2);
    for (let q = 0; q < QUBITS; q++) {
      let one = 0;
      for (let i = 0; i < ANSWERS; i++) if (bitOf(i, q)) one += search.shown[i] ** 2;
      qubits.value[q] = chipSeen * (0.06 + 0.8 * Math.min(1, one) * (search.got === null && !calm ? 0.85 + 0.15 * Math.sin(clock * 2.1 + q * 1.7) : 1));
    }

    reflect(look.y);

    // ---- signs
    const right = { x: Math.cos(yaw), z: -Math.sin(yaw) };
    DISCS.forEach((d, i) => {
      const passing = !over && clock > TIMES.down + 0.8 && clock < TIMES.chip + 0.4 ? smooth(1.6 - Math.abs(look.y - d.y - 0.1) / 0.42) : 0;
      const chosen = clock < picked && Math.abs(shared.uPick.value - d.y) < 0.1 ? 1 : 0;
      const wanted = Math.max(passing, far && over && look.high > wholeView.high * 0.85 ? 1 : 0, chosen);
      plateSeen[i] += (wanted - plateSeen[i]) * ease(dt, 7);
      // On the left once the crystals are there, for the tall one stands on the right
      const at = screen((over ? -d.r : d.r) * right.x, d.y, (over ? -d.r : d.r) * right.z);
      // The words at the top keep their place to themselves
      panel.plate(i, at.x, at.y, plateSeen[i] * smooth((at.y - size.h * 0.2) / 30) * smooth((size.h * 0.93 - at.y) / 30), over);
    });
    const tip = tipOf(main);
    // Under a crystal that hangs low there is no room for its name above the figures
    const named = over || clock > TIMES.first + 0.4 ? smooth((size.h - (tall ? 200 : 105) - tip.y) / 25) : 0;
    panel.rod(0, bits(main), tip.x, tip.y, search.shown[main] < 0, named, !far && search.got !== null && !search.busy(clock));
    const hovered = pointed !== null && over && pointed !== main ? pointed : null;
    const under = hovered === null ? tip : tipOf(hovered);
    panel.rod(1, hovered === null ? '' : bits(hovered), under.x, under.y, hovered !== null && search.shown[hovered] < -0.03, hovered === null ? 0 : 1);
    const counted = over || clock > TIMES.first + 1.2;
    panel.figures(!counted ? null : search.got !== null ? `Reading: ${bits(search.got)}` : `Chance of reading ${bits(search.answer)}: ${percent(search.chance)}`,
      search.got !== null ? `read after ${rounds(search.rounds)}` : `after ${rounds(search.roundsShown)} of the search`);
    if (over && !warm) { warm = true; panel.showButtons(); }
    panel.buttons(search.got !== null, far);
    if (told && clock >= told.at) { say(told.line); told = null; }
  });

  return {
    drag(dx, dy, at) {
      if (over) touched = Math.max(touched, clock - 20);
      const [x, y] = [-dx * (at ? 0.0055 : 0.004), dy * 0.004];
      hand.yaw += x;
      hand.pitch += y;
      if (!calm) { hand.spin = x * 14; hand.tip = y * 10; }
    },
    hover(at) {
      if (!at || !over) { pointed = null; return; }
      const near = rodAt(at.x, at.y);
      pointed = near.gap < 14 ? near.i : null;
    },
    tap(x, y) {
      const early = !over;
      const key = !pressed;
      pressed = false;
      pointed = null;
      ready();
      if (early) { say(INVITE); return; }
      const near = rodAt(x, y);
      const part = key || near.gap < (small ? 12 : 9) ? null : partAt(x, y);
      if (part === 'chip') { say(ABOUT_CHIP); return; }
      if (part === 'cables') { say(CABLES); if (!calm) pulseAt = clock; return; }
      if (part !== null) {
        shared.uPick.value = DISCS[part].y;
        picked = calm ? Infinity : clock + 7;
        say(tellPlate(part));
        return;
      }
      // The same crystal again, or a key pressed again: hide it somewhere else
      let answer = key ? search.answer : near.i;
      while (answer === search.answer) answer = Math.floor(Math.random() * ANSWERS);
      search.cut(clock);
      search.restart(clock, answer);
      present(answer);
      say(tellHidden(answer));
      if (calm) { for (let k = 0; k < BEST_ROUNDS; k++) search.round(clock, 0, 0, 0); search.settle(); } else run();
      later(tellReady(answer, search.chanceOf(search.answer)), 7.8);
      if (calm) told = null;
    },
    dispose() {
      container.removeEventListener('pointerdown', press, true);
      panel.dispose();
      amps.dispose();
      mirror.dispose();
      machine.plan.dispose();
      renderer.renderLists.dispose();
      stage.dispose();
    },
  };
}
