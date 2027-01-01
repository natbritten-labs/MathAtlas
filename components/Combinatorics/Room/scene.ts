import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room as Exhibit, type RoomOptions } from '@/components/shared/room/stage';
import { canLower, canRaise, type Heights, type Room } from '@/lib/combinatorics/boxes';
import { allStacks, arctic, between, chance, frozen, read, settle } from '@/lib/combinatorics/quarry';
import { QUARRY } from '@/lib/combinatorics/quarry-sample';
import { makeRng } from '@/lib/combinatorics/random';
import { createPanel, type Act } from './panel';
import type { Order } from './settle.worker';
import {
  DUST_FRAGMENT, DUST_VERTEX, LAND_BAKE, LAND_FRAGMENT, LAND_VERTEX, POOL_FRAGMENT, POOL_VERTEX, QUARRY_FRAGMENT, QUARRY_VERTEX, SHADE_FRAGMENT, SKY_FRAGMENT, SKY_VERTEX, STACK_FRAGMENT, STACK_VERTEX,
} from './shaders';
import { APRON, landShape, noiseTexture, POOL, quarryShape, stackShape } from './solids';
import {
  ADDED, blocksOf, circled, circledByHand, countOf, DRAWING, EMPTY, FLAT, FULL, FULL_HERE, GAP, HELD, INVITE, LIFTED, OUTSIDE, sizeOf, sized, TIMES,
} from './words';

/** The box’s longest side in the world, however many blocks it has */
const SPAN = 60;
/** The draw that fills the box of six */
const SIX = 13;
const DIAGONAL = { yaw: 0, pitch: Math.asin(1 / Math.sqrt(3)) };
const HALVES = new THREE.Vector3(0.5, 0.5, 0.5);
const degrees = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where we look from: angles from the diagonal, how flat the lens is, how much fits into the height of the picture, what we look at, and how high up in the picture it lies */
interface View { yaw: number; pitch: number; flat: number; high: number; x: number; y: number; z: number; mid: number }
const VIEW_KEYS = ['yaw', 'pitch', 'flat', 'high', 'x', 'y', 'z', 'mid'] as const;
const blend = (from: View, to: View, t: number): View => {
  const out = { ...from };
  for (const k of VIEW_KEYS) out[k] = k === 'high' ? from.high * (to.high / from.high) ** t : mix(from[k], to[k], t);
  return out;
};

interface Move { i: number; j: number; up: boolean; at: number; lasts: number; slide?: [number, number, number]; gone?: boolean }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Exhibit | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.4, threshold: 1.45 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  const lens = Math.tan(((small ? 52 : 52) / 2) * degrees);

  // ---- the stack, as it stands and as it is drawn
  let room: Room = { a: SPAN, b: SPAN, c: SPAN };
  let solid: Heights = new Uint8Array(SPAN * SPAN);
  let shown = new Float32Array(SPAN * SPAN);
  const paper = () => new Uint8Array(SPAN * SPAN * 4);
  const sheet = new THREE.DataTexture(paper(), SPAN, SPAN);
  sheet.magFilter = sheet.minFilter = THREE.LinearFilter;
  const trays = new THREE.DataTexture(new Uint8Array(SPAN * SPAN), SPAN, SPAN, THREE.RedFormat);

  const noise = noiseTexture();
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  // What the sun sees: whatever lies behind it is in the shade
  const GRAIN = small ? 2048 : 3072;
  const shade = new THREE.WebGLRenderTarget(GRAIN, GRAIN, { depthTexture: new THREE.DepthTexture(GRAIN, GRAIN, THREE.UnsignedIntType) });
  shade.depthTexture!.compareFunction = THREE.LessEqualCompare;
  shade.depthTexture!.magFilter = shade.depthTexture!.minFilter = THREE.LinearFilter;
  const land = new THREE.WebGLRenderTarget(1400, 560, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false });
  const shared = {
    uNoise: { value: noise }, uSun: { value: new THREE.Vector3() }, uBeam: { value: new THREE.Vector4(1, -200, 0, 0) },
    uShade: { value: shade.depthTexture }, uShadeFrom: { value: new THREE.Matrix4() }, uShadeStep: { value: new THREE.Vector2() },
    uWay: { value: new THREE.Vector3() }, uAim: { value: new THREE.Vector3() }, uLens: { value: 0 }, uAlone: { value: 0 }, uMirror: { value: 0 }, uPool: { value: POOL }, uTime: { value: 0 },
  };
  const own = {
    uStack: { value: sheet }, uBox: { value: new THREE.Vector3() }, uBlock: { value: 1 }, uTrays: { value: trays }, uLoose: { value: 0 }, uSlide: { value: new THREE.Vector3(0, 0, 5) }, uCrest: { value: 0 }, uScatter: { value: 0 },
    uFocus: { value: new THREE.Vector4(0, 0, 0, 0) }, uArctic: { value: new THREE.Vector3() }, uCentre: { value: new THREE.Vector2() }, uCircle: { value: new THREE.Vector2() }, uMark: { value: new THREE.Vector4(0, 0, 0, 0) }, uPulse: { value: 1 },
  };
  const sight = { uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uPicture: { value: new THREE.Vector4() } };
  const pool = { uImage: { value: mirror.texture }, uShore: { value: new THREE.Vector2() } };
  const dust = { uSpan: { value: 1 }, uRows: { value: 1 }, uBright: { value: 0 } };

  const put = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader, fragmentShader, side: THREE.DoubleSide, ...more, defines: { TAPS: small ? 5 : 8, ...more.defines } }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const baker = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: LAND_BAKE, uniforms: { uAspect: { value: 1 } }, depthTest: false }));
  const bakery = new THREE.Scene();
  bakery.add(baker);
  renderer.setRenderTarget(land);
  renderer.render(bakery, camera);
  renderer.setRenderTarget(null);
  baker.geometry.dispose();
  (baker.material as THREE.Material).dispose();

  const mountain = put(new THREE.BufferGeometry(), STACK_VERTEX, STACK_FRAGMENT, own, { defines: { REACH: small ? 1 : 2 } });
  const quarry = put(new THREE.BufferGeometry(), QUARRY_VERTEX, QUARRY_FRAGMENT, {});
  const dark = new THREE.Scene();
  const cast = (from: THREE.Mesh, uniforms: Record<string, THREE.IUniform>) => {
    const mesh = new THREE.Mesh(from.geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: (from.material as THREE.ShaderMaterial).vertexShader, fragmentShader: SHADE_FRAGMENT, side: THREE.DoubleSide, colorWrite: false }));
    mesh.frustumCulled = false;
    dark.add(mesh);
    return mesh;
  };
  const casts = [cast(mountain, own), cast(quarry, {})];
  put(landShape(small ? 420 : 700, small ? 170 : 280), LAND_VERTEX, LAND_FRAGMENT, { uLand: { value: land.texture } });
  const heaven = screenFiller(new THREE.ShaderMaterial({ uniforms: { ...shared, ...sight }, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, depthWrite: false }));
  heaven.renderOrder = -1;
  scene.add(heaven);
  const lake = new THREE.BufferGeometry();
  lake.setAttribute('position', new THREE.Float32BufferAttribute([-3000, -3000, POOL, 3000, -3000, POOL, 3000, 3000, POOL, -3000, 3000, POOL], 3));
  lake.setIndex([0, 1, 2, 0, 2, 3]);
  const water = put(lake, POOL_VERTEX, POOL_FRAGMENT, pool);
  const motes = new THREE.BufferGeometry();
  const rng = makeRng(77);
  const specks = small ? 140 : 260;
  motes.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: specks * 3 }, rng), 3));
  motes.setAttribute('aLuck', new THREE.Float32BufferAttribute(Float32Array.from({ length: specks }, rng), 1));
  const air = new THREE.Points(motes, new THREE.ShaderMaterial({ uniforms: { ...shared, ...dust }, vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  air.frustumCulled = false;
  scene.add(air);

  /** Put the heights into the picture that the shaders read, once for each of the three ways to look at a stack */
  const write = () => {
    const { a, b, c } = room;
    const data = sheet.image.data as Uint8Array;
    data.fill(0);
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
      const v = shown[i * b + j];
      const h = Math.floor(v + 1e-4);
      const k = 4 * (j * SPAN + i);
      data[k] = h;
      data[k + 3] = Math.max(0, Math.round((v - h) * 255));
      for (let z = 0; z < h && z < c; z++) {
        data[4 * (z * SPAN + j) + 1] = Math.max(data[4 * (z * SPAN + j) + 1], i + 1);
        data[4 * (i * SPAN + z) + 2] = Math.max(data[4 * (i * SPAN + z) + 2], j + 1);
      }
    }
    sheet.needsUpdate = true;
  };
  let high = 0;
  const build = (next: Room) => {
    const shape = next.a !== room.a || next.b !== room.b || next.c !== room.c || !mountain.geometry.index;
    room = next;
    const { a, b, c } = room;
    solid = new Uint8Array(a * b);
    shown = new Float32Array(a * b);
    if (!shape) return;
    const block = SPAN / Math.max(a, b, c);
    mountain.geometry.dispose();
    casts[0].geometry = mountain.geometry = stackShape(room);
    if (c * block !== high) {
      high = c * block;
      quarry.geometry.dispose();
      casts[1].geometry = quarry.geometry = quarryShape(high);
    }
    own.uBox.value.set(a, b, c);
    own.uBlock.value = block;
    pool.uShore.value.set(a * block + APRON, b * block + APRON);
    const { centre, p, q, r } = arctic(room);
    own.uArctic.value.set(p, q, r);
    own.uCentre.value.set(...centre);
  };

  // ---- blocks on their way
  let moves: Move[] = [];
  let flow: { stacks: Heights[]; at: number; lasts: number } | null = null;
  let fair = false;
  let drawing = false;
  let fresh = true;
  const busy = (i: number, j: number) => moves.some((m) => Math.abs(m.i - i) + Math.abs(m.j - j) < 2);
  const animate = (clock: number) => {
    own.uScatter.value = flow ? 1 : 0;
    if (flow) {
      const t = clamp((clock - flow.at) / flow.lasts, 0, 1);
      // Quick to begin with, and gently at the end
      const s = (1 - (1 - t) ** 1.7) * (flow.stacks.length - 1);
      const k = Math.min(flow.stacks.length - 2, Math.floor(s));
      between(flow.stacks[k], flow.stacks[k + 1], s - k, shown);
      fresh = true;
      if (t === 1) { solid.set(flow.stacks[flow.stacks.length - 1]); flow = null; read_(); }
      return;
    }
    if (!moves.length) return;
    fresh = true;
    let landed = false;
    moves = moves.filter((m) => {
      const k = m.i * room.b + m.j;
      const t = (clock - m.at) / m.lasts;
      if (t <= 0) return true;
      const e = smooth(t);
      if (m.slide && t < 1) {
        // The block that slides in has to be drawn from where it comes
        own.uSlide.value.set(...m.slide);
      }
      // A block that leaves is no longer part of the stack
      if (!m.up && !m.gone) { solid[k]--; m.gone = true; }
      if (t >= 1) { if (m.up) solid[k]++; shown[k] = solid[k]; landed = true; return false; }
      shown[k] = solid[k] + clamp(m.up ? e : 1 - e, 0.004, 0.996);
      return true;
    });
    if (landed && free) read_();
  };

  // ---- fair stacks are drawn by a helper
  const worker = new Worker(new URL('./settle.worker.ts', import.meta.url), { type: 'module' });
  let order = 0;
  let seed = QUARRY.seed;
  let ready: Heights[] | null = null;
  let arrive: (stacks: Heights[]) => void = () => {};
  worker.onmessage = ({ data }: MessageEvent<{ id: number; stacks: Heights[] }>) => { if (data.id === order) arrive(data.stacks); };
  const ask = (start: Heights, count: number, then: typeof arrive) => {
    arrive = then;
    worker.postMessage({ id: ++order, room, seed, start, count } satisfies Order);
  };
  const pour = (stacks: Heights[], lasts: number) => {
    moves = [];
    flow = { stacks: [solid.slice(), ...stacks], at: clock, lasts: calm ? 0.001 : lasts };
    drawing = false;
    if (free) read_();
  };

  // ---- the opening’s own blocks
  const quarrySample = read({ a: SPAN, b: SPAN, c: SPAN }, QUARRY.text);
  const first: Move[] = [];
  const corner: Heights = new Uint8Array(SPAN * SPAN);
  const plan = () => {
    const slide = (i: number, j: number, at: number, way: [number, number, number]) => first.push({ i, j, up: true, at, lasts: 1.7, slide: way });
    slide(1, 1, 0.7, [3.6, 0, 0]);
    slide(0, 1, 2.7, [0, 3.6, 0]);
    slide(1, 0, 4.5, [3.6, 0, 0]);
    // They go again, so that only the twenty are left
    [[1, 0], [0, 1], [0, 0], [1, 1], [1, 0], [0, 1], [0, 0]].forEach(([i, j], n) => first.push({ i, j, up: false, at: TIMES.twenty + 0.13 * n, lasts: 0.5 }));
    // The twenty stacks of a box of two, in four rows on the floor
    const piles = allStacks({ a: 2, b: 2, c: 2 }).sort((p, q) => p.reduce((s, v) => s + v, 0) - q.reduce((s, v) => s + v, 0));
    const marks = trays.image.data as Uint8Array;
    piles.forEach((pile, n) => {
      const [row, place] = [Math.floor(n / 5), n % 5];
      const [x, y] = [13 + 4 * row - 3 * (place - 2), 13 + 4 * row + 3 * (place - 2)];
      let count = 0;
      for (const [di, dj] of [[0, 0], [0, 1], [1, 0], [1, 1]]) marks[(y + dj) * SPAN + x + di] = 255;
      for (let z = 0; z < 2; z++) for (const [di, dj] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
        if (pile[2 * di + dj] <= z) continue;
        first.push({ i: x + di, j: y + dj, up: true, at: TIMES.twenty + 0.9 + 0.10 * n + 0.14 * count++, lasts: 0.62 });
      }
      for (let z = 1; z >= 0; z--) for (const [di, dj] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
        if (pile[2 * di + dj] > z) first.push({ i: x + di, j: y + dj, up: false, at: TIMES.six - 0.6 + (1 - z) * 0.42 + 0.004 * n, lasts: 0.4 });
      }
    });
    trays.needsUpdate = true;
    // A box of six. It is filled one block at a time up to a stack that was drawn fairly, and now and then a block goes again.
    const six: Room = { a: 6, b: 6, c: 6 };
    const goal = settle(six, SIX, new Uint8Array(36), 1)[0];
    const h = new Uint8Array(36);
    const luck = makeRng(3);
    let at = TIMES.six + 0.9;
    let gap = 0.20;
    const strays = first.length + 70;
    const last: number[] = new Array(36).fill(0);
    while (h.some((v, k) => v !== goal[k])) {
      const m = chance(six, h, luck);
      if (!m) continue;
      const k = m.i * 6 + m.j;
      if ((m.up ? h[k] >= goal[k] : h[k] <= goal[k]) && (first.length > strays || luck() < 0.93)) continue;
      // Whatever it rests on has to have arrived
      const near = Math.max(last[k], m.i ? last[k - 6] : 0, m.j ? last[k - 1] : 0, m.i < 5 ? last[k + 6] : 0, m.j < 5 ? last[k + 1] : 0);
      if (near > at) { at += 0.0008; continue; }
      h[k] += m.up ? 1 : -1;
      first.push({ ...m, at, lasts: 0.26 });
      last[k] = at + 0.27;
      at += gap;
      gap = Math.max(0.030, gap * 0.94);
    }
    first.sort((p, q) => p.at - q.at);
    h.forEach((v, k) => { corner[Math.floor(k / 6) * SPAN + (k % 6)] = v; });
  };

  // ---- the view
  const places: Record<'near' | 'near2' | 'floor' | 'floor2' | 'six' | 'six2' | 'sixFlat' | 'sixFlat2' | 'allFlat' | 'rest', View> = {} as never;
  const measure = () => {
    const shape = size.w / size.h;
    const block = SPAN / Math.max(room.a, room.b, room.c);
    const [A, B, C] = [room.a * block, room.b * block, room.c * block];
    /** As much as is needed to show so many units across and up, in the free part of the picture */
    const fit = (wide: number, tall: number, free: number) => Math.max(wide / shape, tall / free);
    const mid = small ? 0.46 : 0.60;
    places.near = { yaw: -15 * degrees, pitch: 25 * degrees, flat: 0, high: fit(5.6, 2.9, 0.5), x: 1.0, y: 1.0, z: 0.85, mid };
    places.near2 = { ...places.near, yaw: 2 * degrees, pitch: 29 * degrees };
    places.floor = { yaw: 7 * degrees, pitch: 36 * degrees, flat: 0, high: fit(27, 18.5, 0.60), x: 19.5, y: 19.5, z: 0.4, mid: small ? 0.50 : 0.565 };
    places.floor2 = { ...places.floor, yaw: -4 * degrees };
    places.six = { yaw: -20 * degrees, pitch: 23 * degrees, flat: 0, high: fit(13, 9.6, 0.60), x: 2.4, y: 2.4, z: 2.2, mid };
    places.six2 = { ...places.six, yaw: -10 * degrees, pitch: 27 * degrees };
    const middle = small ? 0.452 : 0.56;
    places.sixFlat = { ...DIAGONAL, flat: 1, high: fit(small ? 11.6 : 10.6, 10.6, 0.60), x: 3, y: 3, z: 3, mid: middle };
    places.sixFlat2 = { ...places.sixFlat, high: places.sixFlat.high * 0.96 };
    places.allFlat = { ...DIAGONAL, flat: 1, high: fit((A + B) * 0.74, ((A + B) / 2 + C) * 0.83, small ? 0.425 : 0.665), x: A / 2, y: B / 2, z: C / 2, mid: middle };
    places.rest = { yaw: (small ? 17 : 24) * degrees, pitch: 15 * degrees, flat: 0, high: fit(small ? 104 : 122, small ? 96 : 71 + C * 0.5, small ? 0.5 : 0.735), x: A * 0.44, y: B * 0.44, z: C * 0.47, mid: small ? 0.45 : 0.565 };
  };
  const course = (t: number): View => {
    const p = places;
    const legs: [number, number, View, View][] = [
      [-3, TIMES.twenty, p.near, p.near2], [TIMES.twenty, TIMES.twenty + 2.2, p.near2, p.floor], [TIMES.twenty + 1.2, TIMES.six + 0.2, p.floor, p.floor2], [TIMES.six - 0.5, TIMES.six + 1.6, p.floor2, p.six],
      [TIMES.six + 1, TIMES.turn + 0.4, p.six, p.six2], [TIMES.turn + 0.1, TIMES.turn + 2.8, p.six2, p.sixFlat], [TIMES.turn + 2.8, TIMES.pour, p.sixFlat, p.sixFlat2],
      [TIMES.pour, TIMES.pour + 3.8, p.sixFlat2, p.allFlat], [TIMES.leave, TIMES.over - 0.3, p.allFlat, p.rest],
    ];
    let now = legs[0][2];
    for (const [from, to, a, b] of legs) {
      if (t < from) break;
      const s = smooth((t - from) / (to - from));
      // Slow pans take over from the quick flights
      now = b === p.floor2 || b === p.six2 ? { ...now, yaw: now.yaw + (b.yaw - a.yaw) * s, pitch: now.pitch + (b.pitch - a.pitch) * s } : blend(now, b, s);
    }
    return now;
  };
  // The sun stands low. Along the diagonal it lights everything evenly, and off it the light comes from one side and the steps throw shadows.
  const SUNS = { early: new THREE.Vector3(0.94, 0, 0.31), even: new THREE.Vector3(0.90, 0.03, 0.42), side: new THREE.Vector3(0.80, -0.36, 0.46) };
  const sunEye = new THREE.Camera();
  sunEye.matrixAutoUpdate = sunEye.matrixWorldAutoUpdate = false;
  const [acrossSun, upSun] = [new THREE.Vector3(), new THREE.Vector3()];
  const castShade = (late: boolean) => {
    const sun = shared.uSun.value.copy(late ? SUNS.side : SUNS.early).lerp(SUNS.even, view.flat).normalize();
    acrossSun.set(-sun.y, sun.x, 0).normalize();
    upSun.crossVectors(sun, acrossSun);
    const half = clamp(view.high * 1.1, 8, 135);
    const c = at;
    // Everything that stands towards the sun counts, however far away it is
    sunEye.matrixWorldInverse.set(acrossSun.x, acrossSun.y, acrossSun.z, -acrossSun.dot(c), upSun.x, upSun.y, upSun.z, -upSun.dot(c), sun.x, sun.y, sun.z, -sun.dot(c), 0, 0, 0, 1);
    sunEye.projectionMatrix.set(1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, -1 / 400, 0, 0, 0, 0, 1);
    sunEye.matrixWorld.copy(sunEye.matrixWorldInverse).invert();
    sunEye.projectionMatrixInverse.copy(sunEye.projectionMatrix).invert();
    shared.uShadeFrom.value.makeTranslation(0.5, 0.5, 0.5).scale(HALVES).multiply(sunEye.projectionMatrix).multiply(sunEye.matrixWorldInverse);
    shared.uShadeStep.value.set(1 / GRAIN, (2 * half) / GRAIN);
    renderer.setRenderTarget(shade);
    renderer.clear();
    renderer.render(dark, sunEye);
    renderer.setRenderTarget(null);
  };
  let view: View = {} as View;
  const at = new THREE.Vector3();
  const [right, up, way] = [sight.uRight.value, sight.uUp.value, shared.uWay.value];
  let halfHigh = 1;
  let k = 0;
  const setCamera = () => {
    const round = Math.PI / 4 + view.yaw;
    const [cp, sp] = [Math.cos(view.pitch), Math.sin(view.pitch)];
    way.set(Math.cos(round) * cp, Math.sin(round) * cp, sp);
    right.set(-Math.sin(round), Math.cos(round), 0);
    up.crossVectors(way, right);
    at.set(view.x, view.y, view.z);
    halfHigh = view.high / 2;
    k = (lens * (1 - view.flat)) / halfHigh;
    shared.uAim.value.copy(at);
    shared.uLens.value = k;
    const shape = size.w / size.h;
    const lift = 1 - 2 * view.mid;
    sight.uPicture.value.set(halfHigh * shape, halfHigh, 0, lift);
    // A lens with a distance of 1/k, or none at all if k is 0: then the picture is exactly flat
    const near = Math.min(150, k > 0 ? 0.96 / k : 150);
    const far = -3600;
    const A = -(2 - k * (near + far)) / (near - far);
    const B = 1 - k * far - A * far;
    camera.matrixWorldInverse.set(right.x, right.y, right.z, -right.dot(at), up.x, up.y, up.z, -up.dot(at), way.x, way.y, way.z, -way.dot(at), 0, 0, 0, 1);
    camera.matrixWorld.copy(camera.matrixWorldInverse).invert();
    camera.projectionMatrix.set(1 / (halfHigh * shape), 0, 0, 0, 0, 1 / halfHigh, -k * lift, lift, 0, 0, A, B, 0, 0, -k, 1);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
  camera.matrixAutoUpdate = camera.matrixWorldAutoUpdate = false;
  const upsideDown = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 2 * POOL, 0, 0, 0, 1);
  const upright = new THREE.Matrix4();
  const reflect = () => {
    if (shared.uAlone.value > 0.93 || view.high < 40) return;
    upright.copy(camera.matrixWorldInverse);
    camera.matrixWorldInverse.multiply(upsideDown);
    water.visible = heaven.visible = air.visible = false;
    shared.uMirror.value = 1;
    renderer.setRenderTarget(mirror);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    shared.uMirror.value = 0;
    water.visible = heaven.visible = air.visible = true;
    camera.matrixWorldInverse.copy(upright);
  };

  // ---- what lies under the finger
  interface Hit { way: 0 | 1 | 2; x: number; y: number; z: number }
  const pick = (px: number, py: number): Hit | null => {
    const shape = size.w / size.h;
    const [u, v] = [((px / size.w) * 2 - 1) * halfHigh * shape, (1 - (py / size.h) * 2 - (1 - 2 * view.mid)) * halfHigh];
    const from = at.clone().addScaledVector(right, u).addScaledVector(up, v);
    const to = way.clone().addScaledVector(shared.uAim.value.clone().sub(from), k).normalize();
    const { a, b, c } = room;
    const block = own.uBlock.value;
    from.divideScalar(block);
    const step = 0.02 * Math.max(1, Math.max(a, b) / 30);
    const reach = k > 0 ? Math.min(400 / block, 0.97 / k / block) : 400 / block;
    const last = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let s = reach; s > -400 / block; s -= step) {
      p.copy(from).addScaledVector(to, s);
      if (p.x < a && p.y < b && p.z < c) {
        const inside = p.x < 0 || p.y < 0 || p.z < 0 || p.z < solid[Math.floor(p.x) * b + Math.floor(p.y)];
        if (inside) {
          // Behind the walls, above them or in front of the floor is outside the box
          if (last.x >= a && (p.y < 0 || p.z < 0)) return null;
          if (last.y >= b && (p.x < 0 || p.z < 0)) return null;
          if (last.z >= c && (p.x < 0 || p.y < 0)) return null;
          const free = (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && !(x < a && y < b && z < solid[Math.floor(x) * b + Math.floor(y)]);
          const side = free(p.x, p.y, last.z) ? 0 : free(last.x, p.y, p.z) ? 1 : 2;
          if (side === 0) p.z = Math.round(p.z); else if (side === 1) p.x = Math.round(p.x); else p.y = Math.round(p.y);
          return { way: side, x: p.x, y: p.y, z: p.z };
        }
      }
      last.copy(p);
    }
    return null;
  };
  /** The block behind a face, and the empty place in front of it */
  const sides = (hit: Hit) => {
    const at_ = [hit.x, hit.y, hit.z];
    const axis = [2, 0, 1][hit.way];
    const cell = at_.map(Math.floor);
    return { block: cell.map((v, n) => (n === axis ? at_[n] - 1 : v)), place: cell.map((v, n) => (n === axis ? at_[n] : v)), axis };
  };
  const within = ([i, j, z]: number[]) => i >= 0 && j >= 0 && z >= 0 && i < room.a && j < room.b && z < room.c;
  const canGo = ([i, j, z]: number[]) => within([i, j, z]) && solid[i * room.b + j] === z + 1 && canLower(room, solid, i, j) && !busy(i, j);
  const canCome = ([i, j, z]: number[]) => within([i, j, z]) && solid[i * room.b + j] === z && canRaise(room, solid, i, j) && !busy(i, j);
  /** The legal move nearest to the finger */
  const aim = (px: number, py: number, reach: number): { cell: number[]; up: boolean } | null => {
    for (let r = 0; r <= reach; r += 3) {
      const turns = r ? 8 : 1;
      for (let n = 0; n < turns; n++) {
        const hit = pick(px + r * Math.cos((n * Math.PI) / 4), py + r * Math.sin((n * Math.PI) / 4));
        if (!hit) continue;
        const { block, place, axis } = sides(hit);
        const [go, come] = [canGo(block), canCome(place)];
        const from = [hit.x, hit.y, hit.z].reduce((s, v, m) => (m === axis ? s : s + v - Math.floor(v)), 0);
        if (go && (!come || from > 1)) return { cell: block, up: false };
        if (come) return { cell: place, up: true };
      }
    }
    return null;
  };

  // ---- the visitor’s choices
  let clock = 0;
  let free = calm;
  let sides_ = SPAN;
  let wide = false;
  let round = false;
  let traced = 0;
  const look = { yaw: 0, pitch: 0 };
  const turned = { yaw: 0, pitch: 0, flat: 0 };
  let figures = { one: '', two: '' };
  const read_ = () => {
    const count = solid.reduce((s, v) => s + v, 0);
    figures = { one: sizeOf(room), two: countOf(room) };
    panel.read(`${figures.one}${flow || drawing ? '' : `: ${blocksOf(count)}`}`, figures.two);
  };
  const isFlat = () => Math.abs(look.yaw) < 4.5 * degrees && (small || Math.abs(look.pitch - DIAGONAL.pitch) < 4.5 * degrees);
  const mark = () => panel.set(sides_, wide, round, isFlat());
  const aside = () => { look.yaw = places.rest.yaw; look.pitch = places.rest.pitch; };
  const begin = () => {
    if (free) return;
    free = true;
    // Whatever the opening had not got to yet
    first.length = 0;
    moves = [];
    const unfinished = flow !== null || clock < TIMES.sun;
    flow = null;
    own.uLoose.value = own.uFocus.value.w = own.uCircle.value.x = 0;
    if (unfinished) { solid.set(quarrySample); shown.set(quarrySample); fresh = fair = true; }
    aside();
    mark();
    read_();
    panel.show();
  };
  const draw = () => {
    fair = false;
    drawing = true;
    seed++;
    const r = room;
    if (!calm) say(DRAWING);
    ask(solid.slice(), 54, (stacks) => { if (r !== room) return; pour(stacks, 5.5); fair = true; });
  };
  const rebuild = () => {
    begin();
    const next = { a: sides_, b: sides_, c: wide ? sides_ / 2 : sides_ };
    flow = null;
    moves = [];
    own.uMark.value.w = 0;
    build(next);
    measure();
    draw();
    fresh = true;
    mark();
    read_();
    say(sized(room));
  };
  const panel = createPanel(container, small, {
    size(n) { sides_ = n; rebuild(); },
    wide(on) { wide = on; rebuild(); },
    act(what: Act) {
      begin();
      order++;
      if (what === 'random') { draw(); return; }
      fair = false;
      pour([new Uint8Array(room.a * room.b).fill(what === 'full' ? room.c : 0)], 2.4);
      say(what === 'full' ? FULL : EMPTY);
    },
    circle() {
      begin();
      round = !round;
      traced = calm ? 1.1 : 0;
      mark();
      const { outside, aligned } = frozen(room, solid);
      say(!round ? INVITE : fair && !flow ? circled(room, outside, aligned) : circledByHand(room));
    },
    flat() {
      begin();
      if (isFlat()) { aside(); say(INVITE); } else { Object.assign(look, DIAGONAL); say(FLAT); }
      mark();
    },
  });

  const start = () => {
    build({ a: SPAN, b: SPAN, c: SPAN });
    measure();
    if (calm) { solid.set(quarrySample); shown.set(quarrySample); fair = true; aside(); mark(); read_(); panel.show(); return; }
    plan();
    for (const [n, v] of [[0, 2], [1, 1], [SPAN, 1]]) solid[n] = shown[n] = v;
    // Long before it is needed, work out how the fair stack comes about
    ask(corner, 46, (stacks) => { ready = stacks; });
  };
  start();
  view = { ...places.rest };

  let poured = false;
  const opening = () => {
    while (first.length && first[0].at <= clock) moves.push(first.shift()!);
    const t = clock;
    own.uSlide.value.set(0, 0, t < TIMES.pour ? 2.6 : 5);
    own.uLoose.value = t > TIMES.twenty && t < TIMES.six + 0.9 ? 0.5 + 0.5 * smooth((t - TIMES.twenty - 0.1) / 1.4) * smooth((TIMES.six + 0.5 - t) / 0.6) + 0.001 : 0;
    const narrow = smooth((t - TIMES.turn - 1.4) / 1.4) * smooth((TIMES.pour + 1.2 - t) / 1.4);
    own.uFocus.value.set(0, 0, 6, narrow);
    if (!poured && t > TIMES.pour + 0.9) {
      poured = true;
      // Should the helper be late, go to the same stack by a straight road
      pour(ready ?? [quarrySample], Math.max(2, TIMES.sun + 1.2 - t));
      fair = true;
    }
    // The sun goes behind a cloud, and comes back over the ridge
    const cloud = smooth((t - TIMES.pour + 1) / 2);
    const rise = smooth((t - TIMES.sun + 0.4) / 4.6);
    shared.uBeam.value.set(t < TIMES.sun - 0.6 ? 1 - cloud : 1, t < TIMES.sun - 0.6 ? -200 : mix(78, -62, rise), t < TIMES.sun - 0.6 ? 0 : 0.5 * smooth((t - TIMES.sun + 0.4) / 0.5) * smooth((1 - rise) * 6), cloud * smooth((1 - rise) * 1.5));
    own.uCircle.value.set(smooth((t - TIMES.circle) / 0.3) * smooth((TIMES.leave + 2.6 - t) / 2), 1.03 * smooth((t - TIMES.circle) / 2.4));
    const known = t > TIMES.six + 0.4;
    panel.figures(known);
    if (known) {
      const r: Room = t < TIMES.pour + 0.6 ? { a: 6, b: 6, c: 6 } : room;
      if (figures.one !== sizeOf(r)) { figures = { one: sizeOf(r), two: countOf(r) }; panel.read(figures.one, figures.two); }
    }
    if (flow) {
      let sum = 0;
      let count = 0;
      for (let i = 0; i < SPAN; i++) for (let j = 0; j < SPAN; j++) { const h = shown[i * SPAN + j]; if (h > 0 && h < SPAN) { sum += i + j + 1 + h; count++; } }
      if (count) own.uCrest.value += (sum / count - own.uCrest.value) * 0.1;
    }
    if (t > TIMES.over) begin();
  };

  let owed = 0;
  const live = (dt: number) => {
    if (calm || !fair || flow) return;
    // Now and then a block comes or goes. That leaves every stack as likely as before.
    owed = Math.min(3, owed + dt * clamp((room.a * room.b) / 150, 0.5, 16));
    for (let n = 0; n < 60 && owed >= 1; n++) {
      const m = chance(room, solid, rng);
      if (!m || busy(m.i, m.j)) continue;
      moves.push({ ...m, at: clock, lasts: 1.1 });
      owed--;
    }
  };

  let pointer: { x: number; y: number } | null = null;
  stage.run((dt, time) => {
    clock = calm ? clock + dt : time;
    shared.uTime.value = calm ? 30 : clock;
    if (!free) opening();
    else {
      const ease = calm ? 1 : 1 - Math.exp(-dt * 5);
      const level = isFlat();
      if (calm) shared.uBeam.value.set(1, -62, 0, 0);
      const beam = shared.uBeam.value;
      beam.set(mix(beam.x, 1, ease), mix(beam.y, -62, ease * 0.3), beam.z * (1 - ease), beam.w * (1 - ease));
      turned.yaw += ((level ? 0 : look.yaw) - turned.yaw) * ease;
      turned.pitch += ((level ? DIAGONAL.pitch : look.pitch) - turned.pitch) * ease;
      turned.flat += ((level ? 1 : 0) - turned.flat) * (calm ? 1 : 1 - Math.exp(-dt * 3.2));
      if (level && turned.flat > 0.9995) turned.flat = 1;
      traced = Math.min(1.1, traced + dt * 0.5);
      own.uCircle.value.set(mix(own.uCircle.value.x, round ? 1 : 0, ease), round ? 1.1 * smooth(traced / 1.1) : own.uCircle.value.y);
      own.uSlide.value.set(0, 0, clamp(room.c * 0.3, 1, 6));
      live(dt);
    }
    animate(clock);
    if (fresh) { write(); fresh = false; }

    if (!free) view = course(clock);
    else {
      const want = blend(places.rest, places.allFlat, turned.flat);
      const sway = calm ? 0 : (1 - turned.flat) * 0.9 * degrees;
      want.yaw = turned.yaw + sway * Math.sin(clock * 0.21);
      want.pitch = turned.pitch + 0.5 * sway * Math.sin(clock * 0.16 + 1);
      view = calm || Math.abs(view.high - want.high) < 1e-3 ? want : { ...blend(view, want, 1 - Math.exp(-dt * 4)), yaw: want.yaw, pitch: want.pitch, flat: want.flat };
    }
    if (!free) { Object.assign(turned, { yaw: view.yaw, pitch: view.pitch, flat: view.flat }); }
    shared.uAlone.value = 0.965 * smooth((view.flat - 0.15) / 0.6);
    own.uPulse.value = calm ? 1 : 0.8 + 0.2 * Math.sin(clock * 4);
    dust.uSpan.value = view.high * 1.5;
    dust.uRows.value = stage.rows;
    dust.uBright.value = 1.3 * shared.uBeam.value.x * (1 - view.flat);
    setCamera();
    castShade(free || clock > TIMES.leave);
    if (pointer && free) point();
    reflect();
  }, () => {
    measure();
    const sharp = stage.rows / size.h;
    mirror.setSize(Math.round(size.w * sharp * 0.75), Math.round(size.h * sharp * 0.75));
  });

  const nearness = () => clamp(((own.uBlock.value * 0.35) / view.high) * size.h, small ? 20 : 9, 26);
  const point = () => {
    const found = pointer && !flow ? aim(pointer.x, pointer.y, nearness()) : null;
    if (found) own.uMark.value.set(found.cell[0], found.cell[1], found.cell[2], found.up ? 2 : 1); else own.uMark.value.w = 0;
    container.style.cursor = found ? 'pointer' : '';
  };
  let entered = false;
  const keys = (e: KeyboardEvent) => { entered = e.key === 'Enter' || e.key === ' '; };
  container.addEventListener('keydown', keys);
  const move = (i: number, j: number, up_: boolean) => {
    own.uMark.value.w = 0;
    fair = false;
    moves.push({ i, j, up: up_, at: clock, lasts: calm ? 0.001 : 0.8 });
    say(up_ ? ADDED : LIFTED);
  };

  return {
    drag(dx, dy, at_) {
      begin();
      pointer = null;
      own.uMark.value.w = 0;
      const before = isFlat();
      look.yaw = clamp(look.yaw - (dx / size.w) * (small ? 1.5 : 1.9), -38 * degrees, 38 * degrees);
      look.pitch = clamp(look.pitch + (dy / size.h) * 1.3, 10 * degrees, 68 * degrees);
      const now = isFlat();
      if (now !== before || !at_) { say(now ? FLAT : INVITE); mark(); }
    },
    tap(px, py) {
      const byKey = entered;
      entered = false;
      if (!free) { begin(); say(INVITE); return; }
      if (flow) { say(DRAWING); return; }
      let found = aim(px, py, byKey ? 0 : nearness());
      // From the keyboard, any block will do
      for (let n = 0; byKey && !found && n < 20000; n++) {
        const m = chance(room, solid, rng);
        if (m && !busy(m.i, m.j)) found = { cell: [m.i, m.j], up: m.up };
      }
      if (found) { move(found.cell[0], found.cell[1], found.up); return; }
      const hit = pick(px, py);
      if (!hit) { say(OUTSIDE); return; }
      const { block, place } = sides(hit);
      say(within(block) ? (within(place) ? HELD : FULL_HERE) : GAP);
    },
    hover(at_) { pointer = at_; if (!at_) { own.uMark.value.w = 0; container.style.cursor = ''; } },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.style.cursor = '';
      worker.terminate();
      panel.dispose();
      for (const t of [sheet, trays, noise, mirror, land, shade.depthTexture!, shade]) t.dispose();
      for (const c of casts) (c.material as THREE.Material).dispose();
      stage.dispose();
    },
  };
}
