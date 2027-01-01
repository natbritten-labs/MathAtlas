import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { makeTable, places, scaleOf, tallest, unpack, yieldTo, type Fill, type Push, type Table } from '@/lib/random-matrix/wires';
import { WIRES_SAMPLE } from '@/lib/random-matrix/wires-sample';
import { mulberry32 } from '@/lib/rl/random';
import { Crowd } from './crowd';
import { Near } from './near';
import { createPanel, ROWS } from './panel';
import { BIRD_FRAGMENT, FIELD_FRAGMENT, FIELD_VERTEX, FLYING_VERTEX, PERCHED_VERTEX, POST_FRAGMENT, POST_VERTEX, SKY_FRAGMENT, SKY_VERTEX, WIRE_FRAGMENT, WIRE_VERTEX } from './shaders';
import { flying, insulator, perched, pole } from './shapes';
import * as words from './words';

const { TIMES } = words;
const FOV = 30;
/** From one pole to the next is twice this. The half circle ends at 2. */
const HALF = 2.5;
/** How far beyond the near wires the crowd gathers */
const FAR = 120;
/** The opening slides its second table this far towards another, in radians */
const SLIDE = 1.3;

/**
 * The opening’s numbers. Any seed would do. These give a first table whose six birds fit the picture, a second one
 * in which two birds come close and turn back near the middle, and places of chance that are as crowded as is usual.
 */
const SEEDS = { first: 310, wide: { rows: 16, seed: 6175, pair: 7, when: 0.73 }, narrow: { rows: 9, seed: 2583, pair: 3, when: 0.57 }, chance: 3 };

interface View { x: number; wide: number; drop: number; level: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.5, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = FOV;
  camera.near = 0.3;
  camera.far = 2400;

  const many = small ? 700 : 2000;
  const stretch = 4.2 / (small ? 56 : 100);
  const plan = small ? SEEDS.narrow : SEEDS.wide;
  const random = mulberry32(calm ? 5 : 21);

  // ---- where things are on the screen, and from that in the world. The camera always looks level.
  const EYE = 5;
  const layout = { horizon: 0.6, rest: 6, drop: [0.3, 0.6] as [number, number] };
  const near = new Near(random);
  const sun = new THREE.Vector4(0, EYE, -FAR, 30);
  /** World units across the screen at the wires, when the view is at rest */
  const WIDE = small ? 4.85 : 5.1;
  const measure = () => {
    layout.horizon = small ? 0.47 : 0.595;
    const focal = size.h / 2 / Math.tan((FOV * Math.PI) / 360);
    const unit = Math.min(size.w / WIDE, (size.h * 1.72) / WIDE);
    layout.rest = focal / unit;
    layout.drop = small ? [(size.h * 0.082) / unit, (size.h * 0.163) / unit] : [(size.h * 0.098) / unit, (size.h * 0.207) / unit];
    const radius = small ? Math.min(size.w * 0.435, size.h * 0.212) : Math.min(size.h * 0.32, size.w * 0.3);
    sun.w = (radius * (FAR + layout.rest)) / focal;
    sun.y = EYE;
    near.hang({ half: HALF, height: [EYE - layout.drop[0], EYE - layout.drop[1]], sag: (size.h * (small ? 0.016 : 0.03)) / unit });
  };
  measure();

  // ---- the numbers
  let fill: Fill = 'gaussian';
  let push: Push = 1;
  let rows: number = plan.rows;
  /** How far the slider of time has gone, and where it was when each wire got its table */
  let angle = 0;
  const since: [number, number] = [0, 0];
  let table: Table = makeTable(rows, 1, 'gaussian', mulberry32(plan.seed));
  let chance: Table = makeTable(rows, 0, 'gaussian', mulberry32(SEEDS.chance));
  /** The opening’s first table, with numbers of one decimal so that what is written is what is used */
  const first = makeTable(6, 1, 'gaussian', mulberry32(SEEDS.first));
  first.first.forEach((x, k) => { first.first[k] = Math.round(x * 10) / 10; });
  const bigPlaces = () => (push === 0 ? places(makeTable(many, 0, fill, random)) : unpack(WIRES_SAMPLE[fill][many as 2000 | 700]));

  // ---- materials
  const seconds = { value: 40 };
  const shared = { uTime: seconds, uSun: { value: sun } };
  const haze = new THREE.Color(0.42, 0.115, 0.085);
  const screen = { value: new THREE.Vector2(1, 1) };
  const crowded = { value: calm ? 1 : 0 };
  const plumes = { uHaze: { value: haze }, uFade: { value: 0 }, uDim: { value: 1 } };
  const sizes = { value: new THREE.Vector2(1, 1) };
  const farBirds = { ...shared, uHaze: { value: haze }, uFade: { value: 0.05 }, uDim: { value: 0.62 }, uNow: seconds, uNear: { value: FAR }, uSize: sizes };
  const put = <M extends THREE.Mesh>(mesh: M, order = 0) => { mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); return mesh; };

  put(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms: shared, side: THREE.BackSide, depthWrite: false, depthTest: false })), -10);
  put(new THREE.Mesh(new THREE.PlaneGeometry(3000, 1300).rotateX(-Math.PI / 2).translate(0, 0, -600), new THREE.ShaderMaterial({ vertexShader: FIELD_VERTEX, fragmentShader: FIELD_FRAGMENT, uniforms: { ...shared, uCrowd: crowded }, depthWrite: false })), -9);

  const flock = (shape: THREE.BufferGeometry, attributes: Record<string, THREE.BufferAttribute>) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = shape.index;
    for (const [name, a] of [...Object.entries(shape.attributes), ...Object.entries(attributes)]) g.setAttribute(name, a as THREE.BufferAttribute);
    return g;
  };
  const bird = (vertexShader: string, uniforms: Record<string, THREE.IUniform>, defines: Record<string, number>) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: BIRD_FRAGMENT, uniforms, defines, side: THREE.DoubleSide });
  const standing = flock(perched(true), { iPlace: near.place, iPose: near.pose, iLife: near.life });
  const aloft = flock(flying(true), { iPlace: near.airPlace, iWay: near.airWay, iBeat: near.airBeat });
  put(new THREE.Mesh(standing, bird(PERCHED_VERTEX, plumes, { NEAR: 1 })), 2);
  put(new THREE.Mesh(aloft, bird(FLYING_VERTEX, plumes, { NEAR: 1, FLIES: 1 })), 2);

  const crowd = new Crowd(many, stretch, random);
  const farList = { iFrom: crowd.from, iTo: crowd.to, iWhen: crowd.when };
  const [sitting, passing] = [flock(perched(false), farList), flock(flying(false), farList)];
  sitting.instanceCount = passing.instanceCount = many;
  const sitters = put(new THREE.Mesh(sitting, bird(PERCHED_VERTEX, farBirds, {})), 1);
  const passers = put(new THREE.Mesh(passing, bird(FLYING_VERTEX, farBirds, { FLIES: 1 })), 1);
  sitters.visible = passers.visible = calm;

  // ---- wires
  const farRows = Math.ceil(tallest(many, stretch)) + 1;
  /** Pure chance needs more wires, but never more than this */
  const mostRows = farRows + 12;
  const pieces = 3 * 40 * 2 + mostRows + 8;
  const strip = new THREE.PlaneGeometry(2, 2);
  const lines = new THREE.InstancedBufferGeometry();
  lines.index = strip.index;
  lines.setAttribute('position', strip.getAttribute('position'));
  const [lineFrom, lineTo, lineThick] = [3, 3, 2].map((w) => new THREE.InstancedBufferAttribute(new Float32Array(pieces * w), w));
  lines.setAttribute('iFrom', lineFrom);
  lines.setAttribute('iTo', lineTo);
  lines.setAttribute('iThick', lineThick);
  put(new THREE.Mesh(lines, new THREE.ShaderMaterial({ vertexShader: WIRE_VERTEX, fragmentShader: WIRE_FRAGMENT, uniforms: { uScreen: screen }, transparent: true, depthWrite: false, side: THREE.DoubleSide })), 0.5);

  // ---- poles and glass
  const wood = { ...shared, uHaze: { value: haze } };
  const post = (fade: number, defines: Record<string, number> = {}) => new THREE.ShaderMaterial({ vertexShader: POST_VERTEX, fragmentShader: POST_FRAGMENT, uniforms: { ...wood, uFade: { value: fade } }, defines });
  const nearPoles = put(new THREE.InstancedMesh(pole(), post(0), 4));
  const arms = put(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), post(0), 8));
  const glasses = put(new THREE.InstancedMesh(insulator(), post(0, { GLASS: 1 }), 8));
  const farPoles = put(new THREE.InstancedMesh(pole(), post(0.16), 2));
  const pegs = put(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), post(0.16), mostRows * 2));
  const model = new THREE.Matrix4();
  const block = (x: number, y: number, z: number, a: number, b: number, c: number) => model.makeScale(a, b, c).setPosition(x, y, z);

  /** How many wires are strung behind, which changes slowly */
  let strung = farRows;
  const string = () => {
    let k = 0;
    const line = (a: [number, number, number], b: [number, number, number], thick: number, dark: number) => {
      lineFrom.setXYZ(k, ...a); lineTo.setXYZ(k, ...b); lineThick.setXY(k, thick, dark); k++;
    };
    for (const wire of [0, 1] as const) {
      for (let i = 0; i < 120; i++) {
        const [a, b] = [(-3 + i / 20) * HALF, (-3 + (i + 1) / 20) * HALF];
        line([a, near.wireAt(a, wire), 0], [b, near.wireAt(b, wire), 0], 0.0095, 1);
      }
    }
    const edge = sun.w * 1.14;
    const count = Math.floor(strung);
    for (let r = 0; r < count; r++) {
      const y = sun.y + r * crowd.pitch;
      line([-edge, y, sun.z], [edge, y, sun.z], crowd.pitch * 0.05, 0.8);
      [-1, 1].forEach((side, i) => pegs.setMatrixAt(2 * r + i, block(side * edge, y - crowd.pitch * 0.1, sun.z + 0.2, sun.w * 0.05, crowd.pitch * 0.22, sun.w * 0.012)));
    }
    const top = sun.y + (strung + 0.6) * crowd.pitch;
    for (const side of [-1, 1]) {
      for (const share of [0.96, 0.62]) line([side * edge, top * share, sun.z], [side * edge * (1.10 + 0.42 * share), 0, sun.z], crowd.pitch * 0.05, 0.7);
      farPoles.setMatrixAt(side > 0 ? 1 : 0, block(side * edge, 0, sun.z, sun.w * 0.013, top, sun.w * 0.013));
    }
    lines.instanceCount = k;
    pegs.count = 2 * count;
    for (const a of [lineFrom, lineTo, lineThick, pegs.instanceMatrix, farPoles.instanceMatrix]) a.needsUpdate = true;
  };
  const build = () => {
    crowd.layout(sun);
    sizes.value.set(crowd.pitch * 2.1, near.size);
    string();

    const stout = 0.062;
    [-3, -1, 1, 3].forEach((side, i) => {
      const x = side * HALF;
      const heights = [near.wireAt(x, 0), near.wireAt(x, 1)];
      const glass = 0.034;
      nearPoles.setMatrixAt(i, block(x, 0, -0.16, stout, heights[0] + 0.16, stout));
      heights.forEach((y, w) => {
        arms.setMatrixAt(2 * i + w, block(x, y - glass * 1.05 - 0.045, -0.045, 0.055, 0.045, 0.16));
        glasses.setMatrixAt(2 * i + w, block(x, y - glass, 0, glass, glass, glass));
      });
    });
    for (const m of [nearPoles, arms, glasses]) m.instanceMatrix.needsUpdate = true;
  };

  // ---- the view
  const unitAt = (wide: number) => size.w / wide;
  const rest = (): View => ({ x: 0, wide: size.w / (size.h / 2 / Math.tan((FOV * Math.PI) / 360) / layout.rest), drop: 0, level: 0 });
  /** A view from close by: the middle, how much of the wire is seen, and how far down the screen the upper wire runs */
  const closeUp = (x: number, wide: number, down: number): View => ({ x, wide, drop: 1, level: down });
  const view: View = rest();
  const look = { x: 0, y: 0 };
  const turned = { x: 0, y: 0 };
  const setCamera = () => {
    const focal = size.h / 2 / Math.tan((FOV * Math.PI) / 360);
    const z = focal / unitAt(view.wide);
    const over = near.wireAt(view.x, 0) + ((view.level - layout.horizon) * size.h) / unitAt(view.wide);
    camera.position.set(view.x + look.x * 1.1, EYE + (over - EYE) * view.drop + look.y * 0.5, z);
    camera.rotation.set(look.y * -0.05, look.x * 0.20, 0, 'YXZ');
    camera.setViewOffset(size.w, size.h, 0, (0.5 - layout.horizon) * size.h, size.w, size.h);
    camera.updateMatrixWorld();
  };
  const spot = new THREE.Vector3();
  const seen = (x: number, y: number, z: number): [number, number] => {
    spot.set(x, y, z).project(camera);
    return [(spot.x * 0.5 + 0.5) * size.w, (0.5 - spot.y * 0.5) * size.h];
  };

  // ---- what happens
  let clock = 0;
  let free = calm;
  let told = 0;
  let quiet = 0;
  let stroll = 6;
  let held: { index: number; hand: number; x: number[] } | null = null;
  let wanted = angle;                     // where the slider of time has been put
  let easing: number[] | null = null;     // places on the way back to the table’s
  const sizeFor = (n: number) => Math.min(small ? 0.74 : 0.50, 6.7 / n);

  const panel = createPanel(container, small, {
    fill(f) {
      begin();
      fill = f;
      if (push === 0) push = 1;
      fresh(0);
      raise(bigPlaces());
      say(words.filled(f, many));
    },
    push(p) {
      begin();
      const before = push;
      push = p;
      fresh(0);
      if ((before === 0) !== (p === 0)) raise(bigPlaces());
      say(words.pushed(p));
    },
    rows(n) {
      begin();
      rows = n;
      fresh(2);
      say(words.sized(n));
    },
    time(share) { begin(); wanted = share * 2 * Math.PI; say(words.SLID); },
    again() { begin(); fresh(2); say(words.NEW_BOTH); },
    edit(row, column, by) {
      begin();
      const [i, j] = [Math.max(row, column), Math.min(row, column)];
      const k = (i * table.n + j) * Math.max(1, table.push);
      const room = 4.5 - Math.abs(table.first[k] * Math.cos(angle - since[0]) + table.second[k] * Math.sin(angle - since[0]));
      table.added[k] = Math.max(-Math.max(3, room), Math.min(Math.max(3, room), table.added[k] + by));
      show();
      say(words.edited(row, column));
    },
  });

  const turnOf = () => (((angle / (2 * Math.PI)) % 1) + 1) % 1;
  const above = () => places(table, angle - since[0]);
  /** Puts the birds of both wires where their tables say */
  const show = () => {
    near.slide(0, above());
    near.slide(1, places(chance, angle - since[1]));
    panel.table(table, angle - since[0]);
    panel.set(rows, turnOf(), fill, push);
  };
  /** A new table for the upper wire (0), new places for the lower one (1), or both (2) */
  const fresh = (which: 0 | 1 | 2) => {
    held = easing = null;
    const both = which === 2 || chance.n !== rows;
    if (both) angle = 0;
    wanted = angle;
    near.size = sizeFor(rows);
    near.loose = push === 0;
    if (which !== 1 || both) { table = makeTable(rows, push, fill, random); since[0] = angle; near.settle(0, places(table), calm); }
    if (which !== 0 || both) { chance = makeTable(rows, 0, fill, random); since[1] = angle; near.settle(1, places(chance), calm); }
    panel.table(table, angle - since[0]);
    panel.set(rows, turnOf(), fill, push);
  };
  const abreast = () => (push === 0 ? 3 : 1);
  const raise = (to: ArrayLike<number> | null) => {
    if (calm) { if (to) crowd.take(to, abreast()); crowd.sit(seconds.value); return; }
    crowd.rise(seconds.value, to, abreast());
    stroll = 14;
  };

  /** The visitor has touched something: the opening is over */
  const begin = () => {
    quiet = 0;
    if (free) return;
    free = true;
    // The places below have not moved so far
    since[1] = angle;
    while (act < ACTS.length) ACTS[act++][1](true);
    for (let i = 0; i < 8; i++) panel.tag(i, '', 0, 0, 0);
    panel.open(false);
    panel.show();
    show();
  };

  // ---- the opening
  const STORY = words.opening(many);
  const list = places(first);
  const resting = small ? [-0.47, -0.12, 0.40] : [-0.78, -0.50, -0.12, 0.27, 0.44, 0.83];
  let act = 0;
  /** Each step, and what it does when the visitor has run ahead of it */
  const ACTS: [number, (hurry: boolean) => void][] = [
    [TIMES.table - 0.2, (hurry) => { if (!hurry) { panel.table(first, 0); panel.open(true); } }],
    [TIMES.places + 0.4, (hurry) => { if (!hurry) near.settle(0, list, false, 2.2); }],
    [TIMES.two - 0.3, (hurry) => {
      if (!hurry) panel.table(table, 0);
      near.size = sizeFor(rows);
      near.settle(0, places(table), false, 1.1);
    }],
    [TIMES.two + 1.9, () => near.settle(1, places(chance), false, 1.1)],
    [TIMES.slide - 1.0, () => panel.open(false)],
    [TIMES.far - 1.4, () => { sitters.visible = passers.visible = true; crowd.arrive(seconds.value, TIMES.round + 2.2 - TIMES.far); }],
  ];
  near.size = sizeFor(6);
  if (calm) {
    near.size = sizeFor(rows);
    near.settle(0, places(table), true);
    near.settle(1, places(chance), true);
    panel.show();
    say(words.STILL);
  } else near.settle(0, resting, true);
  crowd.take(bigPlaces(), 1);
  if (calm) crowd.sit(seconds.value);
  panel.table(table, 0);
  panel.set(rows, 0, fill, push);

  const pairMiddle = () => { const [a, b] = [near.birds[0][plan.pair], near.birds[0][plan.pair + 1]]; return a && b ? (a.x + b.x) / 2 : 0; };
  /** How far the opening’s table has slid: slowly while the two birds are close */
  const slid = (t: number) => {
    const u = Math.min(1, Math.max(0, t));
    const [a, b] = [plan.when / SLIDE, 0.5];
    const f = u < b ? a * (1 - (1 - u / b) ** 1.7) : a + (1 - a) * ((u - b) / (1 - b)) ** 1.7;
    return f * SLIDE;
  };

  const happen = (dt: number) => {
    let speed = 0;
    let below = 0;
    if (!free) {
      while (told < STORY.length && clock >= STORY[told][0]) say(STORY[told++][1]);
      while (act < ACTS.length && clock >= ACTS[act][0]) ACTS[act++][1](false);
      if (clock > TIMES.slide + 0.6 && clock < TIMES.far + 0.5) {
        const next = slid((clock - TIMES.slide - 0.6) / (TIMES.far - TIMES.slide - 1.2));
        speed = next > angle ? 1 : 0;
        angle = wanted = next;
        near.slide(0, places(table, angle));
        panel.table(table, angle);
      }
      if (clock > TIMES.over) { free = true; since[1] = angle; panel.show(); show(); }
    } else if (held) {
      const go = calm ? 1 : 1 - Math.exp(-dt * 10);
      for (let i = 0; i < (calm ? 30 : 1); i++) {
        const goal = push === 0 ? held.x.map((x, j) => (j === held!.index ? held!.hand : x)) : yieldTo(held.x, held.index, held.hand, rows * 5);
        held.x = held.x.map((x, i2) => x + (goal[i2] - x) * go);
      }
      near.slide(0, held.x);
      speed = 1;
    } else {
      quiet += dt;
      // Left alone, the table goes on changing by itself
      if (!calm && quiet > 7) wanted += dt * 0.045;
      const step = calm ? wanted - angle : (wanted - angle) * (1 - Math.exp(-dt * 5));
      const goal = Math.abs(step) > 1e-5;
      if (easing) {
        const home = above();
        const go = calm ? 1 : 1 - Math.exp(-dt * 5);
        easing = easing.map((x, i) => x + (home[i] - x) * go);
        near.slide(0, easing);
        if (easing.every((x, i) => Math.abs(x - home[i]) < 2e-4)) { easing = null; show(); }
        speed = 1;
      } else if (goal) {
        angle += step;
        show();
        speed = below = Math.min(1, Math.abs(step) / Math.max(dt, 1e-3) / 0.3);
      }
      if (!calm && (stroll -= dt) < 0) { crowd.stroll(seconds.value); stroll = 9 + 5 * random(); }
    }
    [speed, below].forEach((to, wire) => { near.stir[wire] += (to - near.stir[wire]) * (calm ? 1 : Math.min(1, dt * 6)); });
    crowded.value += ((act === ACTS.length || calm ? 1 : 0) - crowded.value) * (calm ? 1 : 1 - Math.exp(-dt * 0.45));
  };

  const tighten = (dt: number) => {
    const goal = Math.min(mostRows, Math.max(farRows, crowd.highest));
    if (strung === goal) return;
    const step = calm ? Infinity : dt * 7;
    strung = Math.max(strung - step, Math.min(strung + step, goal));
    string();
  };

  const move = (dt: number) => {
    const home = rest();
    let goal = home;
    if (!free) {
      const start = closeUp(small ? 0.0 : 0.04, small ? 1.45 : 2.05, small ? 0.66 : 0.685);
      const e1 = smooth((clock - TIMES.places + 1.6) / 3.4);
      const blend = (a: View, b: View, e: number): View => {
        const wide = a.wide * (b.wide / a.wide) ** e;
        const shift = Math.abs(b.wide - a.wide) < 1e-3 ? e : (wide - a.wide) / (b.wide - a.wide);
        return { x: a.x + (b.x - a.x) * shift, wide, drop: a.drop + (b.drop - a.drop) * e, level: a.level || b.level ? (a.level || b.level) : 0 };
      };
      start.wide *= 1 - 0.012 * Math.min(clock, 6);
      goal = blend(start, home, e1);
      if (clock > TIMES.slide - 1) {
        const pair = closeUp(pairMiddle(), small ? 1.7 : 1.9, small ? 0.58 : 0.66);
        const e2 = smooth((clock - TIMES.slide + 0.6) / 2.2) * (1 - smooth((clock - TIMES.far + 1.3) / 3.0));
        goal = blend(home, pair, e2);
      }
      Object.assign(view, goal);
    } else {
      const f = calm ? 1 : 1 - Math.exp(-dt * 2.4);
      for (const k of ['x', 'wide', 'drop', 'level'] as const) view[k] += (goal[k] - view[k]) * (k === 'level' ? 0 : f);
      if (view.drop < 1e-3) view.level = layout.horizon;
      if (!calm && quiet > 18) { turned.x *= Math.exp(-dt * 0.4); turned.y *= Math.exp(-dt * 0.4); }
    }
    const f = calm ? 1 : 1 - Math.exp(-dt * 5);
    const sway = calm ? 0 : 1;
    look.x += (turned.x + sway * 0.035 * Math.sin(clock * 0.13) - look.x) * f;
    look.y += (turned.y + sway * 0.02 * Math.sin(clock * 0.19) - look.y) * f;
    setCamera();
  };

  /** In the opening the eigenvalues leave the table one by one, each for its own place */
  const numbers = () => {
    if (free) return;
    const from = TIMES.table + 2.6;
    if (clock < from || clock > TIMES.two + 0.6) { if (clock > TIMES.two) for (let i = 0; i < 6; i++) panel.tag(i, '', 0, 0, 0); return; }
    const box = panel.box();
    list.forEach((x, i) => {
      const come = smooth((clock - from - i * 0.22) / 0.6);
      const go = smooth((clock - TIMES.places - 0.2 - i * 0.25) / 1.5);
      const [ax, ay] = small ? [size.w * (0.5 + (i - 2.5) * 0.155), box.bottom + 18] : [box.right + 44, box.top + 20 + i * 40];
      const [bx, by] = seen(x, near.wireAt(x, 0), 0);
      const low = by + near.size * unitAt(view.wide) * 0.46 + 16;
      panel.tag(i, (x / scaleOf(first)).toFixed(2).replace('-', '−'), ax + (bx - ax) * go, ay + (low - ay) * go - Math.sin(go * Math.PI) * 30, come * (1 - smooth((clock - TIMES.two + 0.2) / 0.6)));
    });
  };

  let read = 0;
  const readings = () => {
    const tell = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : '–');
    const a = tell(near.closest(0));
    const b = tell(near.closest(1));
    panel.read(small ? `Closest pair above: ${a} of the usual gap` : `Closest pair above: ${a} of the usual gap`, `Closest pair below, by chance: ${b}`);
  };

  const size2 = new THREE.Vector2();
  stage.run((dt, time) => {
    clock = time;
    if (!calm) seconds.value = 40 + clock;
    happen(dt);
    move(dt);
    tighten(dt);
    near.step(dt, seconds.value, calm);
    standing.instanceCount = near.standing;
    aloft.instanceCount = near.flying;
    numbers();
    if (free && (read -= dt) <= 0) { read = 0.15; readings(); }
  }, () => {
    measure();
    build();
    Object.assign(view, rest());
    renderer.getDrawingBufferSize(size2);
    screen.value.copy(size2);
    seconds.value = 40 + clock * (calm ? 0 : 1);
  });

  // ---- the visitor
  /** The bird of the upper wire under a finger */
  const birdAt = (px: number, py: number) => {
    let [best, least] = [-1, small ? 30 : 34];
    near.birds[0].forEach((b, i) => {
      if (b.flight) return;
      const [x, y] = seen(b.at.x, b.at.y + near.size * 0.2, 0);
      const d = Math.hypot(x - px, (y - py) * 0.7);
      if (d < least) { least = d; best = i; }
    });
    return best;
  };
  let entered = false;
  let dragging = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    const press = (act_: () => void) => { begin(); act_(); };
    const to = rows + (e.key === '+' || e.key === '=' ? 1 : e.key === '-' ? -1 : 0);
    if (to !== rows && to >= ROWS[0] && to <= ROWS[1]) press(() => { rows = to; fresh(2); say(words.sized(to)); });
    if (e.key === ',' || e.key === '.') press(() => { wanted += e.key === '.' ? 0.12 : -0.12; say(words.SLID); });
    if (['0', '1', '2', '4'].includes(e.key)) press(() => { const [was, p] = [push, +e.key as Push]; push = p; fresh(0); if ((was === 0) !== (p === 0)) raise(bigPlaces()); say(words.pushed(p)); });
    if (e.key === 't' || e.key === 'T') press(() => panel.open(!panel.shown));
    if (e.key === 'Escape') {
      press(() => {
        [fill, push, rows] = ['gaussian', 1, plan.rows];
        table = makeTable(rows, 1, fill, mulberry32(plan.seed));
        chance = makeTable(rows, 0, fill, mulberry32(SEEDS.chance));
        held = easing = null;
        angle = wanted = since[0] = since[1] = turned.x = turned.y = 0;
        near.size = sizeFor(rows);
        near.loose = false;
        near.settle(0, places(table), calm);
        near.settle(1, places(chance), calm);
        raise(bigPlaces());
        show();
        panel.open(false);
        say(words.INVITE);
      });
    }
  };
  const release = () => {
    dragging = false;
    if (!held) return;
    easing = held.x;
    held = null;
    say(words.LET_GO);
  };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);

  return {
    drag(dx, dy, at) {
      const early = !free;
      begin();
      if (at && !dragging && !early) {
        dragging = true;
        const index = birdAt(at.x - dx, at.y - dy);
        if (index >= 0) { held = { index, hand: near.birds[0][index].x, x: near.birds[0].map((b) => b.x) }; easing = null; say(push === 0 ? words.HELD_LOOSE : words.HELD); }
      }
      if (held && at) { held.hand = Math.max(-2.4, Math.min(2.4, held.hand + dx / unitAt(view.wide))); return; }
      turned.x = Math.max(-1, Math.min(1, turned.x - (dx / size.w) * 2.2));
      turned.y = Math.max(-1, Math.min(1, turned.y + (dy / size.h) * 2.2));
    },
    tap(px, py) {
      const early = !free;
      begin();
      if (early) { say(words.INVITE); return; }
      if (entered) { entered = false; fresh(2); say(words.NEW_BOTH); return; }
      const [, up] = seen(0, near.wireAt(0, 0), 0);
      const [, low] = seen(0, near.wireAt(0, 1), 0);
      const [sx, sy] = seen(sun.x, sun.y, sun.z);
      if (Math.hypot(px - sx, py - sy) < size.h * 0.36 && py < sy - 4) { raise(null); say(words.CROWD(many, push === 0)); return; }
      if (py < (up + low) / 2 + near.size * unitAt(view.wide) * 0.1) { fresh(0); say(push === 0 ? words.ABOVE_CHANCE : words.NEW_ABOVE); return; }
      fresh(1);
      say(words.NEW_BELOW);
    },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerup', release);
      container.removeEventListener('pointercancel', release);
      panel.dispose();
      for (const m of [nearPoles, arms, glasses, farPoles, pegs]) m.dispose();
      stage.dispose();
    },
  };
}
