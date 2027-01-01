import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { createProduct, MARKS, PAIRS, PRIMES, REACH, settled, share, solutions, type Product } from '@/lib/langlands/reflection';
import { createPanel } from './panel';
import { course, END, lot, QUAY, shore, tall, TOWERS } from './place';
import { alongShore, bridgeMould, ground, LAMP, noiseSquare, primeSheet, quayside, towerMoulds } from './shapes';
import {
  BRIDGE_FRAGMENT, BRIDGE_VERTEX, GLASS_FRAGMENT, LAMP_FRAGMENT, LAMP_VERTEX, LAND_FRAGMENT, LAND_VERTEX, MIST_FRAGMENT, MIST_VERTEX, MOTE_FRAGMENT, MOTE_VERTEX,
  NUMBER_FRAGMENT, NUMBER_VERTEX, SKY_FRAGMENT, SKY_VERTEX, STONE_FRAGMENT, TOWER_VERTEX, WATER_FRAGMENT, WATER_VERTEX,
} from './shaders';
import { ABOUT_PAIR, COMPLETE, countedWords, MENDED, MULTIPLYING, power, RIPPLE, signed, SLIDING, SPOILT, STILL, TIMES, towerWords, WHOLE } from './words';

const COUNT = PRIMES.length;
const LAST = MARKS.length - 1;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Where the eye is, which way it looks (from x towards z), where the horizon lies (0 top, 1 bottom) and how wide it sees, in degrees from top to bottom. The eye always looks level, so towers stay upright. */
type View = [number, number, number, number, number, number];
const FACING = 3;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.30, radius: 0.62, threshold: 0.62 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0.2,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  const upright = container.clientWidth / container.clientHeight < 0.8;
  camera.near = 0.3;
  camera.far = 3200;

  // ---- what the shaders share
  const state = new Float32Array(64 * Math.ceil(COUNT / 64) * 4);
  const heights = new THREE.DataTexture(state, 64, Math.ceil(COUNT / 64), THREE.RGBAFormat, THREE.FloatType);
  heights.minFilter = heights.magFilter = THREE.NearestFilter;
  const MOON = upright ? [0.05, 9.2] : [0.36, 16.5]; // bearing from straight down the bay, and height in degrees
  const shared: Record<string, THREE.IUniform> = {
    uTime: { value: 0 }, uNoise: { value: noiseSquare() }, uMoon: { value: new THREE.Vector3() }, uState: { value: heights }, uPick: { value: -1 },
    uClear: { value: calm ? 1 : 0 }, uReached: { value: calm ? END + 60 : 4 }, uPixel: { value: 1000 },
  };
  {
    const [bearing, up] = [MOON[0], (MOON[1] * Math.PI) / 180];
    shared.uMoon.value.set(Math.cos(bearing) * Math.cos(up), Math.sin(up), Math.sin(bearing) * Math.cos(up));
  }
  const deep = new THREE.Scene();
  const under = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthWrite: false } as const;
  const material = (vertexShader: string, fragmentShader: string, below: boolean, extra: THREE.ShaderMaterialParameters = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: THREE.DoubleSide, defines: below ? { BELOW: 1 } : {}, ...extra, uniforms: { ...shared, ...extra.uniforms } });
  const put = <T extends THREE.Object3D>(thing: T, below: boolean, order = 0): T => {
    thing.frustumCulled = false;
    thing.renderOrder = order;
    (below ? deep : scene).add(thing);
    return thing;
  };

  // ---- the two cities
  const [stone, glass] = [material(TOWER_VERTEX, STONE_FRAGMENT, false), material(TOWER_VERTEX, GLASS_FRAGMENT, true)];
  towerMoulds().forEach(({ cap, geometry }, style) => {
    const own = TOWERS.flatMap((t, i) => (t.style === style ? [i] : []));
    const many = new THREE.InstancedBufferGeometry();
    for (const [name, a] of Object.entries(geometry.attributes)) many.setAttribute(name, a);
    many.setAttribute('aSpot', new THREE.InstancedBufferAttribute(Float32Array.from(own.flatMap((i) => [TOWERS[i].x, TOWERS[i].z, Math.cos(TOWERS[i].way), Math.sin(TOWERS[i].way)])), 4));
    many.setAttribute('aMake', new THREE.InstancedBufferAttribute(Float32Array.from(own.flatMap((i) => [TOWERS[i].half, i, cap, lot(i, 6)])), 4));
    many.instanceCount = own.length;
    put(new THREE.Mesh(many, stone), false);
    put(new THREE.Mesh(many, glass), true);
  });
  const joined = TOWERS.flatMap((t, i) => {
    const next = TOWERS[i + 1];
    return next && lot(i, 8) < 0.20 && i > 2 && t.style !== 1 && Math.abs(t.half - next.half) < 0.5 ? [i] : [];
  });
  const mould = bridgeMould();
  const spans = new THREE.InstancedBufferGeometry();
  for (const [name, a] of Object.entries(mould.attributes)) spans.setAttribute(name, a);
  const ends = (d: number) => new THREE.InstancedBufferAttribute(Float32Array.from(joined.flatMap((i) => [TOWERS[i + d].x, TOWERS[i + d].z, TOWERS[i + d].half, i + d])), 4);
  spans.setAttribute('aFrom', ends(0));
  spans.setAttribute('aTo', ends(1));
  spans.instanceCount = joined.length;
  put(new THREE.Mesh(spans, material(BRIDGE_VERTEX, BRIDGE_FRAGMENT, false)), false);
  put(new THREE.Mesh(spans, material(BRIDGE_VERTEX, BRIDGE_FRAGMENT, true)), true);

  // ---- the place around them
  const land = material(LAND_VERTEX, LAND_FRAGMENT, false);
  put(new THREE.Mesh(alongShore([[0, -0.2], [0, QUAY - 0.12], [-0.08, QUAY - 0.12], [-0.08, QUAY], [3, QUAY], [7.5, QUAY], [8, QUAY - 0.1]]), land), false);
  put(new THREE.Mesh(ground(), land), false);
  put(new THREE.Mesh(quayside(), land), false);
  put(new THREE.Mesh(alongShore([[0, 0], [0, 0.12 - QUAY], [-0.08, 0.12 - QUAY], [-0.08, -QUAY], [3, -QUAY], [7.5, -QUAY]]), material(LAND_VERTEX, LAND_FRAGMENT, true)), true);
  const veil = alongShore([[8, -22], [8, -12], [8, -6], [8, -2], [8, 0], [8, 2], [8, 6], [8, 12], [8, 22]]);
  put(new THREE.Mesh(veil, material(MIST_VERTEX, MIST_FRAGMENT, false, ADD)), false, 1);
  put(new THREE.Mesh(veil, material(MIST_VERTEX, MIST_FRAGMENT, true, ADD)), true, 1);

  const numbers = new THREE.InstancedBufferGeometry();
  const plate = new THREE.PlaneGeometry(1, 1);
  numbers.index = plate.index;
  numbers.setAttribute('position', plate.attributes.position);
  numbers.setAttribute('aPlace', new THREE.InstancedBufferAttribute(Float32Array.from(TOWERS.flatMap((t, i) => { const p = shore(t.s); return [p.x, p.z, p.way, i]; })), 4));
  numbers.setAttribute('aWide', new THREE.InstancedBufferAttribute(Float32Array.from(TOWERS, (t) => t.room > 1 ? Math.min(1.5, t.room * 0.96) : 0.9), 1));
  numbers.instanceCount = COUNT;
  const sheet = primeSheet(PRIMES, small);
  put(new THREE.Mesh(numbers, material(NUMBER_VERTEX, NUMBER_FRAGMENT, false, { transparent: true, depthWrite: false, uniforms: { uSheet: { value: sheet } } })), false, 2);

  const points = (at: number[], name: string, rest: [string, number[]][] = []) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((at.length / 4) * 3), 3));
    for (const [n, a] of [[name, at], ...rest] as [string, number[]][]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 4));
    return g;
  };
  const lights: number[] = [];
  for (let s = LAMP.first; s < END + 30; s += LAMP.every) { const p = shore(s); lights.push(p.x + Math.sin(p.way) * LAMP.inland, LAMP.high, p.z - Math.cos(p.way) * LAMP.inland, Math.max(0, s)); }
  TOWERS.forEach((t, i) => lights.push(t.x, 0, t.z, -i - 1));
  const lamps = points(lights, 'aLamp');
  put(new THREE.Points(lamps, material(LAMP_VERTEX, LAMP_FRAGMENT, false, ADD)), false, 3);
  put(new THREE.Points(lamps, material(LAMP_VERTEX, LAMP_FRAGMENT, true, ADD)), true, 3);
  const motes: number[] = [];
  const luck: number[] = [];
  if (!calm) TOWERS.slice(0, 46).forEach((t, i) => { for (let k = 0; k < (small ? 26 : 44); k++) { motes.push(t.x, t.z, i, t.half); luck.push(...[1, 2, 3, 4].map((n) => lot(i * 97 + k, 20 + n))); } });
  if (!calm) put(new THREE.Points(points(motes, 'aMote', [['aLots', luck]]), material(MOTE_VERTEX, MOTE_FRAGMENT, true, ADD)), true, 3);

  const unproject = { value: new THREE.Matrix4() };
  put(screenFiller(material(SKY_VERTEX, SKY_FRAGMENT, false, { depthTest: false, depthWrite: false, uniforms: { uUnproject: unproject } })), false, -2);
  const rings = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0));
  const around = new THREE.Vector2();
  const view = new THREE.Vector2(1, 1);
  const sea = new THREE.PlaneGeometry(6400, 6400);
  put(new THREE.Mesh(sea, material(WATER_VERTEX, WATER_FRAGMENT, false, { uniforms: { uUnder: { value: under.texture }, uView: { value: view }, uRings: { value: rings }, uAround: { value: around } } })), false, -1);

  // ---- the two lists of numbers
  let which = 0;
  let spoilt = false;
  const products: Product[] = [];
  const productOf = (i: number) => (products[i] ??= createProduct(PAIRS[i].brackets));
  const tables = new Map<string, Int16Array>();
  /** Solutions for each prime: counted when they are needed, a few primes at a time. −1 is not counted yet. */
  const found = () => {
    const key = `${which}${spoilt}`;
    if (!tables.has(key)) tables.set(key, new Int16Array(COUNT).fill(-1));
    return tables.get(key)!;
  };
  const equation = () => (spoilt ? PAIRS[which].spoilt : PAIRS[which]);
  const countAt = (i: number) => { const t = found(); if (t[i] < 0) t[i] = solutions(equation().curve, PRIMES[i]); return t[i]; };
  let counted = 0; // how many towers in a row have been counted
  const countOn = (upTo: number, budget = Infinity) => {
    const start = performance.now();
    while (counted < upTo) { countAt(counted++); if (performance.now() - start > budget) break; }
  };

  // ---- what stands where now
  let step = calm ? LAST : 0;
  let rising = calm ? COUNT : 1; // towers that may stand
  let hanging = calm ? COUNT : 0; // towers below that may be seen
  let stirred = 1;
  const flash = new Float32Array(COUNT);
  const goals = new Float32Array(COUNT); // the heights the towers above are on their way to
  const ready = (wanted: number) => Math.min(wanted, MARKS.findLastIndex((m) => m <= productOf(which).done));
  const final = (at: number) => settled(PAIRS[which].brackets, MARKS[at]);
  let was = 0;
  /** Bring every tower nearer to the height its number asks for */
  const build = (dt: number, clock: number) => {
    const at = ready(step);
    const list = productOf(which).at(at);
    const still = final(at);
    const table = found();
    const [quick, slow] = calm ? [1, 1] : [1 - Math.exp(-dt * 5), 1 - Math.exp(-dt * 2.2)];
    let moving = 0;
    for (let i = 0; i < COUNT; i++) {
      const p = PRIMES[i];
      const k = i * 4;
      const up = i < rising && i < counted ? tall(share(p, p - table[i])) : 0;
      const unsure = i >= still;
      goals[i] = up;
      let want = tall(clamp(share(p, list[i]), -1.15, 1.15));
      if (unsure && !calm && i < 120) want += 0.22 * Math.sin(clock * (7 + 5 * lot(i, 30)) + i * 2.4) + 0.14 * Math.sin(clock * 17 + i);
      const lit = i < hanging ? (unsure ? 0.72 : 1) : 0;
      const before = state[k] + state[k + 1] + state[k + 2] + state[k + 3];
      state[k] += (up - state[k]) * (up ? slow * (calm ? 1 : 0.95) : quick);
      state[k + 1] += (want - state[k + 1]) * (unsure ? quick * 0.8 : quick);
      const risen = up ? smooth((state[k] / up - 0.55) / 0.42) : 0;
      state[k + 2] += ((calm ? (up ? 1 : 0) : risen) - state[k + 2]) * quick;
      if (i < still && i >= was && i < hanging && !calm) flash[i] = 1;
      flash[i] *= Math.exp(-dt * 1.8);
      const glow = Math.min(1, state[k + 3]);
      const next = lit > glow ? Math.min(lit, glow + dt * (i < 46 ? 0.42 : 1.1)) : glow + (lit - glow) * quick;
      state[k + 3] = (calm ? lit : next) + (next > 0.98 ? flash[i] : 0);
      moving += Math.abs(state[k] + state[k + 1] + state[k + 2] + state[k + 3] - before);
    }
    was = still;
    if (moving > 1e-4 || stirred) { heights.needsUpdate = true; stirred = 0; }
  };

  // ---- where the eye is
  /** In the water off the shore, facing it */
  const beside = (s: number, out: number, high: number, horizon: number, wide: number): View => {
    const [p, q] = [course(s), shore(s)];
    const [x, z] = [p.x - Math.sin(p.way) * out, p.z + Math.cos(p.way) * out];
    return [x, high, z, Math.atan2(q.z - z, q.x - x), horizon, wide];
  };
  const LEVEL = upright ? 0.555 : 0.575;
  const ROUND = 2 * Math.PI;
  // At the mouth of the bay, with the first towers on the left and the last on the right
  const REST: View = upright ? [-30, 4.4, 17, -0.10, 0.545, 46] : [-37, 4.2, 22, 0.03, 0.60, 43];
  const walkView = (s: number) => beside(s, 42 + 8 * smooth(s / 160) * smooth((END - s) / 160), 3.4, LEVEL, upright ? 58 : 52);
  const KEYS: [number, View][] = [
    ...(upright ? [
      [0, beside(0, 16, 1.5, 0.60, 48)], [5.5, beside(0.6, 17, 1.7, 0.60, 48)], [12.5, beside(9, 38, 2.6, 0.57, 54)], [20.5, beside(11, 41, 3.0, LEVEL, 58)], [28, beside(12, 42, 3.2, LEVEL, 58)], [33.5, beside(14, 42, 3.2, LEVEL, 58)],
    ] : [
      [0, beside(0.5, 12.6, 1.4, 0.70, 48)], [5.5, beside(1.5, 15.5, 1.6, 0.68, 48)], [12.5, beside(15, 38, 2.6, 0.60, 52)], [20.5, beside(20, 41, 3.0, LEVEL, 54)], [28, beside(22, 42, 3.2, LEVEL, 54)], [33.5, beside(24, 42, 3.2, LEVEL, 54)],
    ]) as [number, View][],
    // Low over the water from headland to headland, up before the far shore, and back out between the two sides until the bay lies open
    [35.3, [50, 2.3, 17.5, -0.10, 0.58, 58]], [36.8, [98, 2.0, 17, 0.10, 0.58, 62]], [38.1, [141, 2.2, 4.5, 0.10, 0.58, 64]], [39.3, [163, 4.5, 13, 0.08, 0.57, 62]], [40.6, [162, 10, 27, upright ? 0.0 : -0.04, upright ? 0.56 : 0.53, 58]],
    ...(upright ? [[42.2, [132, 15, 34, 0.0, 0.54, 54]], [44.2, [76, 16, 30, -0.03, 0.53, 52]], [46.2, [6, 10, 23, -0.07, 0.535, 48]]]
      : [[42.2, [132, 18, 36, -0.06, 0.47, 54]], [44.2, [76, 20, 33, -0.05, 0.46, 50]], [46.2, [6, 12, 26, 0.0, 0.52, 46]]]) as [number, View][],
    [48, REST],
  ];
  /** Through all the stops without standing still at any */
  const flight = (clock: number): View => {
    let k = 0;
    while (k < KEYS.length - 2 && clock > KEYS[k + 1][0]) k++;
    const [[t0, a], [t1, b]] = [KEYS[k], KEYS[k + 1]];
    const t = clamp((clock - t0) / (t1 - t0), 0, 1);
    const speed = (j: number, n: number) => {
      if (j <= 0 || j >= KEYS.length - 1) return 0;
      // The steadier of the two ways on counts for more, so that nothing swings past a stop
      const [u, v] = [KEYS[j][0] - KEYS[j - 1][0], KEYS[j + 1][0] - KEYS[j][0]];
      const [before, after] = [(KEYS[j][1][n] - KEYS[j - 1][1][n]) / u, (KEYS[j + 1][1][n] - KEYS[j][1][n]) / v];
      return before * after <= 0 ? 0 : (3 * (u + v)) / ((2 * v + u) / before + (v + 2 * u) / after);
    };
    return a.map((v, n) => {
      const h = t1 - t0;
      return v * (2 * t ** 3 - 3 * t ** 2 + 1) + b[n] * (3 * t ** 2 - 2 * t ** 3) + h * speed(k, n) * (t ** 3 - 2 * t ** 2 + t) + h * speed(k + 1, n) * (t ** 3 - t ** 2);
    }) as View;
  };
  let picked = -1;
  // ---- no tower may reach behind the words
  const ROOF = small ? 258 : 236; // where the sky under the words begins, in pixels
  const HALF = small ? 400 : 325; // half the width of the words
  const WIDEST = upright ? 92 : 72;
  /** How wide to look so that towers between the words and the water have room */
  const fitted = (v: View, now: boolean, clock: number): number => {
    const half = size.h / 2;
    // A label needs a little room above the towers too
    const roof = ROOF + (picked >= 0 ? 64 : !over && clock > TIMES.rise && clock < TIMES.fly ? (small ? 62 : 36) : 0);
    const guess = half / Math.tan((eye[5] * Math.PI) / 360);
    let focal = half / Math.tan((v[5] * Math.PI) / 360);
    let space = 0;
    const [c, s] = [Math.cos(v[FACING]), Math.sin(v[FACING])];
    for (let i = 0; i < Math.min(rising, COUNT); i++) {
      const [dx, dz] = [TOWERS[i].x - v[0], TOWERS[i].z - v[2]];
      const depth = dx * c + dz * s;
      const rise = (now ? state[i * 4] : goals[i]) + 0.4 - v[1];
      if (depth < 5 || rise <= 0) continue;
      const aside = (Math.abs(dz * c - dx * s) / depth) * guess;
      if (aside > size.w / 2) continue;
      const room = v[4] * size.h - roof + Math.max(0, aside - HALF) * 1.2;
      if ((room * depth) / rise < focal) { focal = (room * depth) / rise; space = room; }
    }
    // Wider than this looks bent, so what is still missing comes from a lower horizon
    const least = half / Math.tan((WIDEST * Math.PI) / 360);
    if (focal < least && !now) v[4] = Math.min(v[4] + (upright ? 0.02 : 0.08), v[4] + (space * (least / focal - 1)) / size.h);
    return Math.min(WIDEST, (Math.atan(half / focal) * 360) / Math.PI);
  };
  let over = calm;
  let eye: View = calm ? [...REST] : flight(0);
  let walk: number | null = null; // how far along the shore, or null for the whole bay
  let lift = 0;
  let drift = 0;
  const look = (dt: number, clock: number) => {
    let goal: View;
    if (!over) goal = flight(clock);
    else if (walk === null) { goal = [...REST]; goal[0] += 1.2 * Math.sin(drift * 0.11); goal[2] += 1.1 * Math.sin(drift * 0.083); }
    else goal = walkView(walk);
    if (over) { goal[1] += lift; goal[4] -= lift * 0.011; }
    // The short way round
    goal[FACING] += Math.round((eye[FACING] - goal[FACING]) / ROUND) * ROUND;
    goal[5] = fitted(goal, !over, clock);
    const near = calm ? 1 : 1 - Math.exp(-dt * 2.6);
    eye = eye.map((v, n) => v + (goal[n] - v) * (over || n === 5 ? near : 1)) as View;
    camera.position.set(eye[0], eye[1], eye[2]);
    camera.lookAt(eye[0] + Math.cos(eye[FACING]), eye[1], eye[2] + Math.sin(eye[FACING]));
    camera.fov = eye[5];
    camera.updateProjectionMatrix();
    // Slide the picture up or down instead of tilting the eye
    camera.projectionMatrix.elements[9] = 2 * eye[4] - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    shared.uPixel.value = stage.rows / 2 / Math.tan((camera.fov * Math.PI) / 360);
    unproject.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    around.set(Math.round(eye[0]), Math.round(eye[2]));
  };

  // ---- words on the picture
  const spot = new THREE.Vector3();
  const pixel = (x: number, y: number, z: number) => {
    spot.set(x, y, z).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h, seen: spot.z < 1 && Math.abs(spot.x) < 1.05 };
  };
  const label = (slot: number, i: number, seen: number) => {
    const [t, p] = [TOWERS[i], PRIMES[i]];
    // Above the tower, and above every other that the label would cover
    const near = (TOWERS[i].x - eye[0]) ** 2 + (TOWERS[i].z - eye[2]) ** 2;
    const clear = (x: number, wide: number, side: number, y: number) => {
      for (let j = 0; j < COUNT; j++) {
        const o = TOWERS[j];
        // Those far behind may pass under the label
        if ((o.x - eye[0]) ** 2 + (o.z - eye[2]) ** 2 > near * 2) continue;
        const p = pixel(o.x, side > 0 ? state[j * 4] : -state[j * 4 + 1], o.z);
        if (p.seen && Math.abs(p.x - x) < wide + 6) y = side > 0 ? Math.min(y, p.y) : Math.max(y, p.y);
      }
      return y;
    };
    const at = ready(step);
    const second = `${power(p)}: ${i < final(at) ? signed(productOf(which).at(at)[i]) : 'not final yet'}`;
    const two = seen * smooth(state[i * 4 + 3] * 1.4 - 0.4);
    const b = pixel(t.x, -state[i * 4 + 1] - 0.25, t.z);
    const deep = panel.width(slot + 1, second);
    const bx = clamp(b.x, deep + 6, size.w - deep - 6);
    const by = clear(bx, deep, -1, b.y) + 9;
    // Where there is no room below the city, and always on a phone, both numbers stand above the tower
    const both = small || by > size.h - (Math.abs(bx - size.w / 2) < 190 - deep || (!over && bx - deep > 390) ? 92 : 146);
    const a = pixel(t.x, state[i * 4] + 0.25, t.z);
    if (a.seen && seen > 0.01) {
      const wide = panel.width(slot, countedWords(p, countAt(i)));
      const x = clamp(a.x, wide + 6, size.w - wide - 6);
      const more = (small ? 27 : 31) * (two / seen); // the second opens its own place
      const y = Math.max(clear(x, wide, 1, a.y) - 9, Math.abs(x - size.w / 2) > HALF + wide ? 84 : ROOF + 22 + (both ? more : 0));
      const shown = seen * smooth(state[i * 4 + 2]);
      panel.tag(slot, a.x, a.y, x, both ? y - more : y, shown, y);
      if (both) panel.tag(slot + 1, x, y - more, x, y - more, Math.min(shown, two));
    } else { panel.tag(slot, 0, 0, 0, 0, 0); if (both) panel.tag(slot + 1, 0, 0, 0, 0, 0); }
    if (!both) panel.tag(slot + 1, b.x, b.y, bx, by, b.seen ? two : 0);
  };
  const figures = (clock: number) => {
    if (picked >= 0) label(0, picked, 1);
    else if (!over && clock > TIMES.rise + 0.8 && clock < TIMES.fly) {
      // Seven stands for all of them
      label(0, 3, smooth((clock - TIMES.rise - 1.5) / 0.8) * (1 - smooth((clock - TIMES.match - 3.5) / 1)));
    } else { panel.tag(0, 0, 0, 0, 0, 0); panel.tag(1, 0, 0, 0, 0, 0); }
    const at = ready(step);
    const pair = PAIRS[which];
    const sure = Math.min(final(at), hanging);
    const done = at === LAST;
    if (!over) {
      panel.read(`Brackets in: ${done ? 'all' : MARKS[at].toLocaleString('en-GB')}`, `Towers below that stand still: ${sure.toLocaleString('en-GB')}`, '');
      return;
    }
    let agree = 0;
    const [table, list] = [found(), productOf(which).at(at)];
    const all = Math.min(counted, sure);
    for (let i = 0; i < all; i++) if (PRIMES[i] - table[i] === list[i]) agree++;
    panel.read(equation().equation, pair.product, all === agree ? `${agree.toLocaleString('en-GB')} pairs of towers, all equal` : `${agree.toLocaleString('en-GB')} of ${all.toLocaleString('en-GB')} pairs of towers are equal`);
  };

  // ---- what the visitor can do
  const settle = () => panel.set(ready(step), spoilt);
  const unpick = () => { picked = -1; shared.uPick.value = -1; };
  const leave = () => {
    if (over) return;
    over = true;
    rising = hanging = COUNT;
    step = LAST;
    panel.show(true);
    settle();
  };
  let playing = false;
  const recount = () => { counted = 0; if (calm) countOn(COUNT); };
  const slide = (to: number) => {
    leave();
    unpick();
    playing = false;
    if (calm && productOf(which).done < MARKS[clamp(to, 0, LAST)]) productOf(which).advance(MARKS[clamp(to, 0, LAST)]);
    step = clamp(to, 0, LAST);
    was = 0;
    stirred = 1;
    settle();
    say(step === LAST ? COMPLETE : SLIDING);
  };
  const multiply = () => {
    leave();
    unpick();
    if (calm) { slide(20); return; }
    if (walk === null) walk = 20;
    step = 0;
    was = 0;
    hanging = 0;
    playing = true;
    pace = 0;
    settle();
    say(MULTIPLYING);
  };
  const next = () => {
    leave();
    unpick();
    which = (which + 1) % PAIRS.length;
    spoilt = false;
    playing = false;
    step = LAST;
    was = 0;
    stirred = 1;
    if (calm) productOf(which).advance(REACH);
    recount();
    settle();
    say(ABOUT_PAIR[which]);
  };
  const spoil = () => {
    leave();
    spoilt = !spoilt;
    recount();
    stirred = 1;
    settle();
    // From afar the cities look alike, so go where the heights can be compared
    if (spoilt && walk === null) walk = 20;
    if (picked >= 0) read(picked); else say(spoilt ? SPOILT : MENDED);
  };
  const whole = () => { leave(); unpick(); walk = null; lift = 0; say(WHOLE); };
  const panel = createPanel(container, small, { step: slide, again: multiply, next, spoil, whole });
  const read = (i: number) => {
    const at = ready(step);
    say(towerWords(which, spoilt, PRIMES[i], countAt(i), productOf(which).at(at)[i], i < final(at)));
  };
  const pick = (i: number) => {
    leave();
    picked = i;
    shared.uPick.value = i;
    // Go there, unless the tower can be seen well from here
    const t = TOWERS[i];
    const [a, b] = [pixel(t.x, 0, t.z), pixel(t.x, state[i * 4], t.z)];
    if (!a.seen || a.y - b.y < size.h * 0.24 || a.x < size.w * 0.08 || a.x > size.w * 0.92) walk = t.s;
    read(i);
  };
  const ripple = (x: number, z: number) => {
    rings.pop();
    rings.unshift(new THREE.Vector4(x, z, calm ? shared.uTime.value - 1.6 : shared.uTime.value, 1));
  };
  const ray = new THREE.Raycaster();
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  const tap = (x: number, y: number) => {
    leave();
    // The nearest tower whose stone or glass is under the finger
    let [best, score] = [-1, Infinity];
    for (let i = 0; i < COUNT; i++) {
      const t = TOWERS[i];
      const far = Math.hypot(t.x - eye[0], t.z - eye[2]);
      const foot = pixel(t.x, 0, t.z);
      if (!foot.seen || spot.z > 1 || Math.abs(foot.x - x) > 60) continue;
      const [top, tip] = [pixel(t.x, state[i * 4], t.z).y, pixel(t.x, -state[i * 4 + 1], t.z).y];
      const wide = (t.half * shared.uPixel.value * size.h) / stage.rows / far + (small ? 9 : 5);
      const aside = Math.max(0, Math.abs(foot.x - x) - wide);
      const over_ = Math.max(0, top - y, y - tip);
      if (aside > 0 || over_ > 8) continue;
      const s = Math.abs(foot.x - x) / wide + far * 0.004 + over_ * 0.1;
      if (s < score) [best, score] = [i, s];
    }
    if (best >= 0) { pick(best); return; }
    unpick();
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    if (ray.ray.intersectPlane(level, hit)) { ripple(hit.x, hit.z); say(RIPPLE); } else say(WHOLE);
  };
  const stepTo = (d: number) => pick(picked < 0 ? (walk === null ? 0 : nearest()) : (picked + d + COUNT) % COUNT);
  const nearest = () => TOWERS.findIndex((t) => t.s >= (walk ?? 0));
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      ',': () => stepTo(-1), '.': () => stepTo(1), '+': () => slide(ready(step) + 1), '=': () => slide(ready(step) + 1), '-': () => slide(ready(step) - 1),
      m: multiply, e: next, s: spoil, v: whole,
      r: () => { leave(); camera.getWorldDirection(hit); const k = 26 / Math.hypot(hit.x, hit.z); ripple(eye[0] + hit.x * k, eye[2] + hit.z * k); say(RIPPLE); },
      escape: () => { leave(); playing = false; which = 0; spoilt = false; step = LAST; was = 0; recount(); stirred = 1; settle(); whole(); },
    };
    const run = act[e.key.toLowerCase()];
    if (run) { e.preventDefault(); run(); }
  };
  container.addEventListener('keydown', keys);

  // ---- the course of things
  let pace = 0;
  const story = (clock: number) => {
    // Towers rise one by one, then faster and faster round the bay
    const t = clock - TIMES.rise;
    rising = t < 0 ? 1 : Math.floor(1 + Math.min(22, t * 2.6) + (clock > 15 ? (clock - 15) * 5 : 0) + (clock > TIMES.fly ? COUNT * smooth((clock - TIMES.fly) / 2.8) ** 1.5 : 0));
    hanging = clock < TIMES.multiply + 3 ? 0 : Math.floor((clock - TIMES.multiply - 3) * 7 + (clock > TIMES.fly ? COUNT * smooth((clock - TIMES.fly - 0.2) / 2.8) ** 1.5 : 0));
    // Brackets go in one at a time
    const b = clock - TIMES.multiply - 4.5;
    step = clock > TIMES.fly - 1.2 ? LAST : b < 0 ? 0 : Math.min(150, Math.floor(b * 2.4 + Math.max(0, b - 7) ** 2 * 1.6));
    if (MARKS[step] === undefined) step = LAST;
  };
  productOf(0).advance(60);
  if (calm) { productOf(0).advance(REACH); countOn(COUNT); panel.show(true); settle(); say(STILL); } else {
    countOn(40);
    state.set([tall(share(PRIMES[0], PRIMES[0] - countAt(0))), 0, 1, 0]);
  }

  stage.run((dt, clock) => {
    shared.uTime.value = calm ? 40 : clock;
    drift += calm ? 0 : dt;
    if (!over) {
      story(clock);
      if (clock > TIMES.multiply + 2.5) panel.show(false);
      if (clock > TIMES.over) leave();
      settle();
    }
    if (playing) {
      pace += dt;
      hanging = pace > 2.2 ? COUNT : Math.floor(pace * 60);
      step = pace < 2.4 ? 0 : Math.min(LAST, Math.floor((pace - 2.4) * 5 + Math.max(0, pace - 9) ** 2 * 3));
      settle();
      if (step === LAST) { playing = false; say(COMPLETE); }
    }
    // Work out a few more numbers of each list, without holding up the picture
    countOn(COUNT, 2.5);
    if (productOf(which).done < REACH && !calm) { productOf(which).advance(REACH, 3); if (over) { settle(); was = Math.min(was, final(ready(step))); } }
    const clear = over || clock > TIMES.match ? 1 : 0;
    shared.uClear.value += (clear - shared.uClear.value) * (calm ? 1 : 1 - Math.exp(-dt * 0.8));
    const lampsTo = Math.min(END, TOWERS[Math.min(COUNT, Math.max(1, rising)) - 1].s) + 6 + (rising >= COUNT ? 60 : 0);
    shared.uReached.value += (lampsTo - shared.uReached.value) * (calm ? 1 : 1 - Math.exp(-dt * 3));
    build(dt, clock);
    look(dt, clock);
    figures(clock);
    renderer.setRenderTarget(under);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(deep, camera);
    renderer.setRenderTarget(null);
  }, () => {
    const [w, h] = [Math.round((stage.rows * size.w) / size.h), Math.round(stage.rows)];
    under.setSize(w, h);
    view.set(w, h);
  });

  return {
    drag(dx, dy) {
      leave();
      if (walk === null) walk = picked >= 0 ? TOWERS[picked].s : 20;
      walk = clamp(walk - dx * 0.05 * (1 + Math.min(4, Math.abs(dx) / 14)), 10, END - 22);
      lift = clamp(lift + dy * 0.03, -1.6, 16);
    },
    tap,
    dispose() {
      container.removeEventListener('keydown', keys);
      panel.dispose();
      disposeDeep();
      stage.dispose();
    },
  };

  function disposeDeep() {
    deep.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    under.dispose();
    heights.dispose();
    sheet.dispose();
    (shared.uNoise.value as THREE.Texture).dispose();
  }
}
