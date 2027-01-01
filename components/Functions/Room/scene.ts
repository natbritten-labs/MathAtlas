import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { doublings, firstToPass, heapHeight, lengthText, SQUARES, type RuleId } from '@/lib/functions/grains';
import { PER_GRAIN, pour } from '@/lib/functions/pile';
import { BOARD_HALF, FLOOR, groundAt, layEven, layOut, rivalHeap, TERRACE, type Heap } from './layout';
import { createPanel } from './panel';
import { countsTexture, grainTile, noiseTexture, thingsGeometry, treePlaces, treeTexture } from './props';
import {
  ALL, BIG, BIRD_FRAGMENT, BIRD_VERTEX, BOARD_FRAGMENT, BOARD_VERTEX, GRAIN_FRAGMENT, GRAIN_VERTEX, GROUND_FRAGMENT, GROUND_VERTEX, HEAP_FRAGMENT, HEAP_VERTEX, PAD_FRAGMENT, PAD_VERTEX,
  SHADE_FRAGMENT, SHINE_FRAGMENT, SKIN_VERTEX, SKY_FRAGMENT, SKY_VERTEX, THING_FRAGMENT, THING_VERTEX, TREE_FRAGMENT, TREE_VERTEX,
} from './shaders';
import { EVEN, GOALS, INVITE, readHeap, RIVAL, RULES, STILL, tellHeap, tellPass, TIMES } from './words';

const RIVAL_AT = 64;
/** Heaps with up to this many grains are poured grain by grain, as long as one rule needs no more than MOST altogether */
const COUNTED = 2048;
const MOST = 6000;
/** Nearer than this, a counted heap is drawn as its grains */
const LOWEST = 5;
/** Left alone for this long, the picture takes a flight of its own */
const PATIENCE = 45;
const CROWD = 56;
/** With these, the first few grains come to lie side by side */
const SEEDS: Record<number, number> = { 2: 209, 4: 283 };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

interface View { eye: THREE.Vector3; turn: THREE.Quaternion; fov: number; rise: number; focus: number; lens: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.08, radius: 0.55, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  camera.near = 0.003;
  camera.far = 1e6;

  // ---- what is drawn, and where
  const sun = new THREE.Vector3(-0.80, 0.37, -0.42).normalize();
  const noise = noiseTexture();
  const air = { uEye: { value: new THREE.Vector3() }, uSun: { value: sun }, uPixel: { value: 0.001 }, uTime: { value: 0 }, uVeil: { value: 0 }, uNoise: { value: noise } };
  const near = {
    uBig: { value: Array.from({ length: BIG }, () => new THREE.Vector4()) }, uBigMore: { value: Array.from({ length: BIG }, () => new THREE.Vector4()) },
  };
  const spots = {
    uHeap: { value: Array.from({ length: ALL }, () => new THREE.Vector4()) }, uMore: { value: Array.from({ length: ALL }, () => new THREE.Vector4()) },
  };
  const marked = { uMarked: { value: -1 } };
  const lens = { uLens: { value: new THREE.Vector2(1, 0) } };
  const shared = { ...air, ...near, ...spots, ...marked, ...lens };
  const loose: { dispose(): void }[] = [noise];

  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms: { ...air, uUnproject: { value: new THREE.Matrix4() } }, depthWrite: false, depthTest: false }));
  sky.renderOrder = -1;
  scene.add(sky);
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own = {}, options: THREE.ShaderMaterialParameters = {}, order = 0) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...own }, ...options }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };

  // The ground, in rings that widen with the distance from the board
  {
    const [rings, turns] = [small ? 190 : 260, small ? 150 : 220];
    const [at, faces]: number[][] = [[0, FLOOR, 0], []];
    const reach = [...Array.from({ length: rings }, (_, i) => 0.3 * (400_000 / 0.3) ** (i / (rings - 1))), TERRACE - 0.001, TERRACE + 0.001].sort((a, b) => a - b);
    reach.forEach((d, i) => {
      for (let k = 0; k < turns; k++) {
        const a = (k / turns) * 2 * Math.PI;
        const [x, far] = [d * Math.sin(a), d * Math.cos(a)];
        at.push(x, d < TERRACE ? FLOOR : groundAt(x, far) - 0.25, -far);
        const next = (k + 1) % turns;
        if (i === 0) { faces.push(0, 1 + k, 1 + next); continue; }
        const [p, q] = [1 + (i - 1) * turns, 1 + i * turns];
        faces.push(p + k, q + k, q + next, p + k, q + next, p + next);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setIndex(faces);
    add(g, GROUND_VERTEX, GROUND_FRAGMENT, {}, { side: THREE.DoubleSide });
  }

  // Heaps, fine and coarse
  const cone = (rings: number, turns: number) => {
    const [at, faces]: number[][] = [[], []];
    const steps = [...Array.from({ length: rings - 1 }, (_, i) => 0.955 * (i / (rings - 2)) ** 1.15), 0.96, 1];
    steps.forEach((o, i) => {
      for (let k = 0; k <= turns; k++) {
        at.push(o, (k / turns) * 2 * Math.PI - Math.PI, 0);
        if (i === steps.length - 1 || k === turns) continue;
        const a = i * (turns + 1) + k;
        faces.push(a, a + turns + 2, a + turns + 1, a, a + 1, a + turns + 2);
      }
    });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setIndex(faces);
    const which = new THREE.InstancedBufferAttribute(new Float32Array(ALL), 1);
    which.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aHeap', which);
    g.instanceCount = 0;
    return { g, which };
  };
  const fine = cone(small ? 40 : 56, small ? 220 : 320);
  const coarse = cone(12, 72);
  const tiny = new THREE.SphereGeometry(1, 10, 7);
  const round = new THREE.SphereGeometry(1, 28, 18);
  // The poles of a sphere go to the two ends of the grain
  for (const g of [tiny, round]) g.rotateZ(Math.PI / 2);
  const tile = grainTile(renderer, round);
  loose.push(tile, tile.texture, tiny, round);
  for (const { g } of [fine, coarse]) add(g, HEAP_VERTEX, HEAP_FRAGMENT, { uGrains: { value: tile.texture } }, { side: THREE.DoubleSide });

  const pad = new THREE.InstancedBufferGeometry();
  {
    const box = new THREE.BoxGeometry(2, 1, 2);
    box.translate(0, 0.5, 0);
    pad.index = box.index;
    pad.setAttribute('position', box.getAttribute('position'));
    pad.setAttribute('normal', box.getAttribute('normal'));
    pad.setAttribute('aHeap', new THREE.InstancedBufferAttribute(Float32Array.from({ length: ALL }, (_, i) => i), 1));
    pad.instanceCount = ALL;
  }
  const pads = add(pad, PAD_VERTEX, PAD_FRAGMENT);

  // Things at their true size
  const doublingHeaps = layOut('double');
  const things = add(thingsGeometry(doublingHeaps), THING_VERTEX, THING_FRAGMENT, {}, { side: THREE.DoubleSide });
  {
    const g = new THREE.InstancedBufferGeometry();
    const card = new THREE.PlaneGeometry(1, 1);
    g.index = card.index;
    g.setAttribute('position', card.getAttribute('position'));
    const places = treePlaces(doublingHeaps, small ? 1500 : 3200);
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(places.at, 3));
    g.setAttribute('aKind', new THREE.InstancedBufferAttribute(places.kind, 2));
    g.instanceCount = places.at.length / 3;
    const sheet = treeTexture();
    loose.push(sheet);
    add(g, TREE_VERTEX, TREE_FRAGMENT, { uTrees: { value: sheet } }, { side: THREE.DoubleSide, alphaToCoverage: true });
  }
  const flock = { uFlock: { value: new THREE.Vector3() }, uSpan: { value: 2.3 } };
  {
    const g = new THREE.InstancedBufferGeometry();
    const wing = [[0, -0.5], [0, 0.55], [0.45, -0.3], [0.45, 0.42], [1, 0.1], [1, 0.35]];
    const corner: number[] = [];
    for (const s of [-1, 1]) for (const i of [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]) corner.push(wing[i][0] * s, 0, wing[i][1]);
    // A slender neck and legs
    for (const i of [[0.05, 0.4], [-0.05, 0.4], [0, 1.7], [0.05, -0.4], [-0.05, -0.4], [0, -1.3]]) corner.push(i[0], 0, i[1]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(corner, 3));
    g.setAttribute('aBird', new THREE.InstancedBufferAttribute(Float32Array.from([0, 0, 0, 1, 0.1, -1, 1.1, 0, 1, 2, -0.1, -1, 2.2, 0.1, 1, 3.1, 0, -1, 3.2, 0.2, 1, 4.3, 0, -1]), 3));
    g.instanceCount = 8;
    add(g, BIRD_VERTEX, BIRD_FRAGMENT, flock, { side: THREE.DoubleSide });
  }

  // The board, over a mirror image of its grains
  const counts = countsTexture();
  const shade = new THREE.WebGLRenderTarget(small ? 1024 : 2048, small ? 1024 : 2048, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  loose.push(counts.texture, shade);
  const shading = { uShade: { value: shade.texture }, uShadeFrom: { value: new THREE.Matrix4() }, uShadeOn: { value: 1 } };
  const over: THREE.ShaderMaterialParameters = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const half = BOARD_HALF + 0.035;
  const top = new THREE.PlaneGeometry(2 * half, 2 * half).rotateX(-Math.PI / 2);
  const sides = new THREE.BoxGeometry(2 * half, -FLOOR, 2 * half).translate(0, FLOOR / 2, 0);
  sides.setDrawRange(0, 12);
  const front = new THREE.BoxGeometry(2 * half, -FLOOR, 2 * half).translate(0, FLOOR / 2, 0);
  front.setDrawRange(24, 12);
  const boardKit = { ...shading, uCounts: { value: counts.texture } };
  add(sides, BOARD_VERTEX, BOARD_FRAGMENT, boardKit, { blending: THREE.NoBlending });
  add(front, BOARD_VERTEX, BOARD_FRAGMENT, boardKit, { blending: THREE.NoBlending });
  add(top, BOARD_VERTEX, SHINE_FRAGMENT, {}, {}, 2);
  add(top, BOARD_VERTEX, BOARD_FRAGMENT, boardKit, { ...over, depthWrite: true }, 4);

  // Counted grains
  const grains = new THREE.InstancedBufferGeometry();
  grains.index = round.index;
  grains.setAttribute('position', round.getAttribute('position'));
  const few = { at: new THREE.InstancedBufferAttribute(new Float32Array(3 * MOST), 3), lie: new THREE.InstancedBufferAttribute(new Float32Array(3 * MOST), 3), order: new THREE.InstancedBufferAttribute(new Float32Array(2 * MOST), 2) };
  grains.setAttribute('aAt', few.at);
  grains.setAttribute('aLie', few.lie);
  grains.setAttribute('aOrder', few.order);
  grains.instanceCount = 0;
  const since = { uSince: { value: new Float32Array(8).fill(1e3) }, uLowest: { value: LOWEST } };
  const grainKit = { ...shading, ...since };
  // The first few are seen from very near, and have a finer skin
  const smoothest = new THREE.SphereGeometry(1, 72, 44).rotateZ(Math.PI / 2);
  const first = new THREE.InstancedBufferGeometry();
  first.index = smoothest.index;
  first.setAttribute('position', smoothest.getAttribute('position'));
  first.setAttribute('aAt', few.at);
  first.setAttribute('aLie', few.lie);
  first.setAttribute('aOrder', few.order);
  const split = { first: { value: new THREE.Vector2(0, 1) }, others: { value: new THREE.Vector2(1, 99) } };
  for (const [g, uHeaps] of [[first, split.first], [grains, split.others]] as const) {
    add(g, GRAIN_VERTEX, GRAIN_FRAGMENT, { ...grainKit, uHeaps, uMarked: { value: 0 }, uFlip: { value: -1 } }, { ...over, side: THREE.DoubleSide }, 3);
    add(g, GRAIN_VERTEX, GRAIN_FRAGMENT, { ...grainKit, uHeaps, uMarked: { value: 0 }, uFlip: { value: 1 } }, over, 5);
  }

  /** The same grains from the sun's side, to find their shadows */
  const shadeScene = new THREE.Scene();
  const shadeEye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 4);
  {
    const mesh = new THREE.Mesh(grains, new THREE.ShaderMaterial({ vertexShader: GRAIN_VERTEX, fragmentShader: SHADE_FRAGMENT, uniforms: { ...spots, ...since, uEye: air.uEye, uHeaps: { value: new THREE.Vector2(0, 99) }, uLens: { value: new THREE.Vector2(1, 0) }, uFlip: { value: 1 } } }));
    mesh.frustumCulled = false;
    shadeScene.add(mesh);
    loose.push(mesh.material);
  }
  loose.push(grains);

  // The outermost grains of the next few heaps
  const SKINS = 7;
  const skinMost = small ? 5000 : 9000;
  const skinNumbers = new THREE.InstancedBufferAttribute(Float32Array.from({ length: skinMost }, (_, i) => i), 1);
  const skins = Array.from({ length: SKINS }, () => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = tiny.index;
    g.setAttribute('position', tiny.getAttribute('position'));
    g.setAttribute('aNumber', skinNumbers);
    const own = { uWhere: { value: new THREE.Vector4() }, uKind: { value: new THREE.Vector4() }, uMarked: { value: 0 }, uShadeOn: { value: 0 }, uFlip: { value: 1 }, uShade: shading.uShade, uShadeFrom: shading.uShadeFrom };
    return { mesh: add(g, SKIN_VERTEX, GRAIN_FRAGMENT, own, {}, 1), g, own };
  });

  // ---- which rule, and how the heaps go from one arrangement to another
  const poured = new Map<number, Float32Array>();
  let rule: RuleId = 'double';
  let even = false;
  const rival = rivalHeap(container.clientWidth < 0.8 * container.clientHeight);
  let heaps = doublingHeaps;
  interface Drawn { x: number; y: number; z: number; r: number; h: number; flat: number; seen: number }
  const asDrawn = (h: Heap, flat: number): Drawn => ({ x: h.x, y: h.y, z: h.z, r: h.r, h: h.h, flat, seen: h.drawn ? 1 : 0 });
  const arrange = (): Drawn[] => [...(even ? layEven(rule, small ? 0.046 : 0.095) : heaps).map((h) => asDrawn(h, even ? 1 : 0)), { ...asDrawn(rival, 0), seen: rule === 'double' && !even ? 1 : 0 }];
  let to = arrange();
  let from = to;
  let now = to.map((d) => ({ ...d }));
  let moving = 1;
  /** How many heaps, from the first, are drawn grain by grain */
  let counted = 0;
  const fillGrains = () => {
    let used = 0;
    counted = 0;
    for (const { grains: g } of heaps) {
      if (g > BigInt(COUNTED) || used + Number(g) > MOST) break;
      const many = Number(g);
      if (!poured.has(many)) poured.set(many, pour(many, SEEDS[many] ?? many + 4));
      const p = poured.get(many)!;
      for (let i = 0; i < many; i++) {
        const k = i * PER_GRAIN;
        few.at.set([p[k], p[k + 1], p[k + 2]], 3 * (used + i));
        few.lie.set([p[k + 3], p[k + 4], p[k + 5]], 3 * (used + i));
        few.order.set([counted, i / many], 2 * (used + i));
      }
      used += many;
      counted++;
      if (used < 70) { first.instanceCount = used; split.first.value.y = split.others.value.x = counted; }
    }
    grains.instanceCount = used;
    few.at.needsUpdate = few.lie.needsUpdate = few.order.needsUpdate = true;
    counts.write(heaps);
  };
  fillGrains();
  const rearrange = () => {
    from = now.map((d) => ({ ...d }));
    to = arrange();
    moving = calm ? 1 : 0;
  };
  /** Sizes and distances change by equal factors in equal times, so the whole way from a grain to a mountain can be seen */
  const blend = (a: number, b: number, t: number) => a * (b / a) ** t;
  const settle = (dt: number) => {
    moving = Math.min(1, moving + dt / 2.6);
    const t = smooth(moving);
    now = to.map((b, i) => {
      if (moving === 1) return { ...b };
      const a = from[i];
      const [da, db] = [Math.hypot(a.x, a.z), Math.hypot(b.x, b.z)];
      const d = blend(da, db, t);
      const [x, z] = [mix(a.x / da, b.x / db, t), mix(a.z / da, b.z / db, t)];
      const k = d / Math.max(0.2, Math.hypot(x, z));
      const spot = { x: x * k, z: z * k };
      return {
        ...spot, y: Math.max(groundAt(spot.x, -spot.z), mix(a.y / da, b.y / db, t) * d), r: blend(a.r, b.r, t), h: blend(a.h, b.h, t), flat: mix(a.flat, b.flat, smooth((t - 0.5) * 2)),
        seen: t < 0.5 ? a.seen : b.seen,
      };
    });
  };

  // ---- looking
  let clock = 0;
  let free = calm;
  let touched = 0;
  let chosen = 1;              // the square one is at
  let place = 1;               // the same, gliding
  let away = 0;                // 0 at the board, 1 out along the road
  let awayTo = 0;
  let goal = GOALS.indexOf(BigInt(1_000_000));
  let pointed = -1;
  const look = { yaw: 0, yawTo: 0, lift: 0, liftTo: 0 };
  const up = new THREE.Vector3(0, 1, 0);
  const facing = new THREE.Matrix4();
  const aim = (eye: THREE.Vector3, at: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(facing.lookAt(eye, at, up));
  const narrow = () => size.w / size.h < 0.8;

  /** At the board: its grains near us, and the mountains beyond */
  const atBoard = (): View => {
    const thin = narrow();
    const eye = thin ? new THREE.Vector3(0.0, 0.30, 1.10) : new THREE.Vector3(0.02, 0.205, 0.83);
    const spin = look.yaw * 0.5 + (calm ? 0 : 0.010 * Math.sin(clock * 0.11));
    eye.applyAxisAngle(up, spin);
    eye.y += look.lift * 0.4;
    const way = new THREE.Vector3(Math.sin(thin ? 0.03 : 0.045), 0, -1).applyAxisAngle(up, spin * 0.4);
    return { eye, turn: aim(eye, eye.clone().add(way)), fov: thin ? 68 : 46, rise: thin ? -0.088 : -0.040, focus: 0.8, lens: 0 };
  };
  /** A smooth curve through what each square has, in step with its size */
  const along = (s: number, of: (d: Drawn) => number) => {
    const i = clamp(Math.floor(s), 1, SQUARES - 1);
    const f = s - i;
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => of(now[clamp(i + k, 1, SQUARES) - 1]));
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  };
  /** In front of the heap of square s, as far off as its size asks */
  const atHeap = (s: number): View => {
    // Among the last mountains there is no room to stand back from one. The view rises over them all instead.
    if (s > CROWD && s < SQUARES && to[SQUARES - 1].r > 5000 && to[CROWD - 1].r > 1000) return between(atHeap(CROWD), atHeap(SQUARES), (s - CROWD) / (SQUARES - CROWD));
    const r = Math.exp(along(s, (d) => Math.log(d.r)));
    const at = new THREE.Vector3(along(s, (d) => d.x / d.r), along(s, (d) => d.y / d.r), along(s, (d) => d.z / d.r)).multiplyScalar(r);
    const h = Math.exp(along(s, (d) => Math.log(d.h)));
    const out = smooth((Math.log(r) - Math.log(0.02)) / (Math.log(0.14) - Math.log(0.02)));
    const grand = smooth((Math.log(r) - Math.log(1200)) / (Math.log(7800) - Math.log(1200)));
    const first = smooth((Math.log(r) - Math.log(0.0036)) / (Math.log(0.0095) - Math.log(0.0036)));
    let far = r * mix(mix(mix(5.2, 14, first), 6.4, out), 2.2, grand);
    if (narrow()) far *= mix(mix(1.7, 1.25, first), 1.5, out);
    // Away from the board, or for the squares of the board from its near side
    const way = mix(Math.atan2(at.x * 0.55, 1), Math.atan2(at.x, -at.z), out) * (1 - 0.15 * grand) + look.yaw + mix(0.35, mix(0.24, 0.05, grand), out);
    const tilt = clamp(mix(mix(0.50, 0.62, first), mix(0.20, 0.052, grand), out) + look.lift, 0.05, 1.3);
    const eye = new THREE.Vector3(at.x - Math.sin(way) * Math.cos(tilt) * far, at.y + Math.sin(tilt) * far, at.z + Math.cos(way) * Math.cos(tilt) * far);
    // Keep above the heaps that stand in between
    let low = groundAt(eye.x, -eye.z) + 0.05 * far;
    for (const d of now) if (d.seen && d.flat < 0.5) low = Math.max(low, d.y + d.h * (1.06 - Math.hypot(eye.x - d.x, eye.z - d.z) / (d.r * 1.25)) + 0.04 * far * (Math.hypot(eye.x - d.x, eye.z - d.z) < 1.3 * d.r ? 1 : 0));
    eye.y = Math.max(eye.y, low);
    at.y += h * 0.45;
    const deep = eye.distanceTo(at);
    return { eye, turn: aim(eye, at), fov: mix(narrow() ? 44 : 36, narrow() ? 54 : 47, out * (1 - grand)), rise: mix(0.05, mix(0.23, 0.13, grand), out) - (narrow() ? 0.10 : 0), focus: deep, lens: 0.0021 * (1 - smooth((deep - 0.05) / 0.35)) };
  };
  /** From behind the board, over all the columns */
  const atStairs = (): View => {
    const thin = narrow();
    const eye = new THREE.Vector3(-0.3, thin ? 0.8 : 1.0, thin ? 3.9 : 4.0).applyAxisAngle(up, -0.10 + look.yaw * 0.6 + (calm ? 0 : 0.012 * Math.sin(clock * 0.11)));
    eye.y = Math.max(0.25, eye.y + look.lift * 2);
    const tall = to[SQUARES - 1].h;
    return { eye, turn: aim(eye, new THREE.Vector3(0, 0.33 + 0.12 * tall, -1.35)), fov: thin ? 62 : 40, rise: thin ? -0.02 : 0.05, focus: 3, lens: 0 };
  };
  /** Between two views, distances from the board grow or shrink by equal factors */
  const between = (a: View, b: View, t: number): View => {
    if (t <= 0) return a;
    if (t >= 1) return b;
    const [la, lb] = [a.eye.length(), b.eye.length()];
    const eye = a.eye.clone().divideScalar(la).lerp(b.eye.clone().divideScalar(lb), smooth(t * 1.0)).normalize().multiplyScalar(la * (lb / la) ** t);
    eye.y = Math.max(eye.y, groundAt(eye.x, -eye.z) + 0.05 * Math.min(1, eye.length()));
    return { eye, turn: a.turn.clone().slerp(b.turn, smooth(t)), fov: mix(a.fov, b.fov, t), rise: mix(a.rise, b.rise, t), focus: mix(a.focus, b.focus, t), lens: mix(a.lens, b.lens, t) };
  };

  /** The opening: the square one is at, by the time alone */
  const MARKS: [number, number][] = [[0, 1], [5.2, 1], [TIMES.row + 1.2, 1.6], [TIMES.out - 0.8, 8], [TIMES.land, 21], [TIMES.high, 41], [TIMES.top - 0.5, 60.5], [TIMES.top + 2.5, 64]];
  const film = (t: number) => {
    // A curve through the marks that never turns back (Fritsch and Carlson)
    const i = clamp(MARKS.findIndex(([at]) => at > t) - 1, -1, MARKS.length - 2);
    if (i < 0) return t <= 0 ? 1 : SQUARES;
    const steep = (k: number) => (MARKS[k + 1][1] - MARKS[k][1]) / (MARKS[k + 1][0] - MARKS[k][0]);
    const lean = (k: number) => {
      if (k === 0 || k === MARKS.length - 1) return 0;
      const [a, b] = [steep(k - 1), steep(k)];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    const [[t0, v0], [t1, v1]] = [MARKS[i], MARKS[i + 1]];
    const w = t1 - t0;
    const q = (t - t0) / w;
    return v0 * (1 + 2 * q) * (1 - q) ** 2 + v1 * q * q * (3 - 2 * q) + w * q * (1 - q) * (lean(i) * (1 - q) - lean(i + 1) * q);
  };

  const shadeAround = (view: View) => {
    const shown = view.eye.length() < 6;
    shading.uShadeOn.value = shown ? 1 : 0;
    if (!shown) return;
    // As narrow as the view allows, so that the shadow of one grain is as crisp as that of a hundred
    const wide = clamp(view.focus * 1.5, 0.055, 0.62);
    const middle = wide > 0.5 ? new THREE.Vector3(0.10, 0, 0.0) : new THREE.Vector3(0, 0, -view.focus).applyQuaternion(view.turn).add(view.eye).setY(0);
    const cell = (2 * wide) / shade.width;
    Object.assign(shadeEye, { left: -wide, right: wide, top: wide, bottom: -wide, near: 0, far: 4 });
    shadeEye.position.copy(middle).addScaledVector(sun, 2);
    shadeEye.lookAt(middle);
    // Move in whole cells, or the edges would crawl
    const q = new THREE.Vector3().copy(shadeEye.position).applyQuaternion(shadeEye.quaternion.clone().invert());
    q.x = Math.round(q.x / cell) * cell;
    q.y = Math.round(q.y / cell) * cell;
    shadeEye.position.copy(q.applyQuaternion(shadeEye.quaternion));
    shadeEye.updateProjectionMatrix();
    shadeEye.updateMatrixWorld();
    shading.uShadeFrom.value.multiplyMatrices(shadeEye.projectionMatrix, shadeEye.matrixWorldInverse);
    const colour = renderer.getClearColor(new THREE.Color());
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0xffffff, 1);
    renderer.setRenderTarget(shade);
    renderer.clear();
    renderer.render(shadeScene, shadeEye);
    renderer.setRenderTarget(null);
    renderer.setClearColor(colour, alpha);
  };

  const draw = (view: View) => {
    camera.position.copy(view.eye);
    camera.quaternion.copy(view.turn);
    camera.fov = view.fov;
    camera.setViewOffset(size.w, size.h, 0, -size.h * view.rise, size.w, size.h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    air.uEye.value.copy(view.eye);
    air.uPixel.value = (2 * Math.tan((view.fov * Math.PI) / 360)) / stage.rows;
    lens.uLens.value.set(view.focus, view.lens);
    const m = (sky.material as THREE.ShaderMaterial).uniforms.uUnproject.value as THREE.Matrix4;
    m.copy(camera.projectionMatrix).multiply(new THREE.Matrix4().copy(camera.matrixWorldInverse).setPosition(0, 0, 0)).invert();

    // How large each heap looks decides how finely it is drawn, and whether its shadow is worked out
    const look_ = now.map((d, i) => {
      spots.uHeap.value[i].set(d.x, d.y, d.z, d.r);
      const far = Math.max(d.r * 0.5, view.eye.distanceTo(new THREE.Vector3(d.x, d.y, d.z)));
      const asGrains = i < counted && d.flat < 0.01 && moving === 1 && far <= LOWEST;
      spots.uMore.value[i].set(d.h, d.flat, i === RIVAL_AT ? 1 : 0, d.seen && !(i < SQUARES && moving === 1 && !even && heaps[i].onBoard) ? 1 : 0);
      return { i, d, far, asGrains, large: d.seen && !asGrains ? d.r / far : 0 };
    });
    since.uLowest.value = moving === 1 && !even ? LOWEST : -1;
    let [many, rest] = [0, 0];
    for (const { i, large } of look_) {
      if (large <= 0) continue;
      if (large > 0.045) fine.which.setX(many++, i); else coarse.which.setX(rest++, i);
    }
    fine.g.instanceCount = many;
    coarse.g.instanceCount = rest;
    fine.which.needsUpdate = coarse.which.needsUpdate = true;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(view.turn);
    const big = look_.filter(({ large }) => large > 0).map((l) => {
      const ahead = (forward.x * (l.d.x - view.eye.x) + forward.z * (l.d.z - view.eye.z)) / l.far;
      return { ...l, worth: l.large * (ahead > 0.3 ? 1 : 0.35) };
    }).sort((a, b) => b.worth - a.worth);
    const last = big[BIG]?.worth ?? 0;
    for (let k = 0; k < BIG; k++) {
      const b = big[k];
      if (!b) { near.uBigMore.value[k].set(0, 0, 0, 0); continue; }
      near.uBig.value[k].set(b.d.x, b.d.y, b.d.z, b.d.r);
      near.uBigMore.value[k].set(b.d.h, b.d.flat > 0.5 ? 1 : 0, b.i, last > 0 ? smooth((b.worth / last - 1) * 6) : 1);
    }
    // Real grains lie on the heaps whose grains can be told apart
    const coats = look_.filter(({ i, d, far, large, asGrains }) => !asGrains && large > 0 && d.flat < 0.01 && d.r < 0.34 && far < 2.6 + (i === RIVAL_AT ? 1 : 0)).sort((a, b) => a.far - b.far);
    skins.forEach(({ mesh, g, own }, k) => {
      const c = coats[k];
      mesh.visible = !!c;
      if (!c) return;
      const cover = Math.min(skinMost, Math.round((Math.PI * c.d.r * c.d.r * 1.155) / 10.5e-6));
      g.instanceCount = cover;
      own.uWhere.value.set(c.d.x, c.d.y, c.d.z, c.d.r);
      own.uKind.value.set(c.d.h, cover, c.i === RIVAL_AT ? 1 : 0, c.i);
    });
    shadeAround(view);
  };

  const onScreen = (x: number, y: number, z: number) => {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const ahead = new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse).z < 0;
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h, ahead };
  };

  const begin = () => {
    touched = clock;
    if (free) return;
    free = true;
    since.uSince.value.fill(1e3);
    awayTo = away;
    if (away > 0.5) { chosen = Math.round(place); awayTo = 1; } else awayTo = 0;
    panel.show();
    panel.dim(1);
  };
  const go = (n: number) => { chosen = clamp(Math.round(n), 1, SQUARES); awayTo = 1; pointed = -1; };
  const tellOne = (n: number) => tellHeap(rule, n) + (heaps[n - 1].drawn ? '' : ' This heap is too large to draw here.');
  const leaveStairs = () => { if (even) { even = false; rearrange(); } };
  const panel = createPanel(container, small, {
    square(n) { begin(); leaveStairs(); go(n); say(tellOne(chosen)); },
    goal(i) {
      begin();
      goal = i;
      const n = firstToPass(rule, GOALS[i]);
      leaveStairs();
      go(n ?? SQUARES);
      if (n) pointed = n - 1;
      say(tellPass(rule, GOALS[i], n));
    },
    rule(id) {
      begin();
      rule = id;
      heaps = id === 'double' ? doublingHeaps : layOut(id);
      fillGrains();
      rearrange();
      pointed = -1;
      say(even ? EVEN[id] : RULES.find((r) => r.id === id)!.about);
    },
    even() {
      begin();
      even = !even;
      rearrange();
      pointed = -1;
      if (!even) awayTo = 0;
      say(even ? EVEN[rule] : INVITE);
    },
    home() { begin(); leaveStairs(); awayTo = 0; pointed = -1; look.yawTo = look.liftTo = 0; say(rule === 'double' ? INVITE : RULES.find((r) => r.id === rule)!.about); },
  });
  let stairs = 0; // 0 to 1 as the view goes to the columns

  const tell = (view: View) => {
    const shownSquare = free ? chosen : Math.round(place);
    panel.set({ square: shownSquare, goal, rule, even, home: awayTo === 0 && !even });
    const n = pointed >= 0 && pointed < SQUARES ? pointed + 1 : shownSquare;
    const out = free ? awayTo > 0 || even || (pointed >= 0 && pointed < SQUARES) : away > 0.5;
    if (even && pointed < 0) panel.read('Height counts doublings', `Square 64: ${doublings(heaps[SQUARES - 1].grains)
      .toFixed(1).replace('.0', '')} doublings`, true);
    else if (out) panel.read(...readHeap(rule, n), free || clock > 2);
    else if (pointed === RIVAL_AT || (!free && clock > TIMES.home)) panel.read('Adding 1,000 each time', `Square 64: 63,001 grains, ${lengthText(rival.h)} high`, true);
    else panel.read(rule === 'double' ? 'The same rule, 64 times' : `The rule ${RULES.find(({ id }) => id === rule)!.name}`, rule === 'double' ? 'Far off, square 64 is as high as the Matterhorn' : `Square 64: ${lengthText(heapHeight(heaps[SQUARES - 1].grains))} high`, free);
    const t = pointed;
    if (t < 0 || !now[t].seen) { panel.tag('', 0, 0, false); return; }
    const d = now[t];
    const p = onScreen(d.x, d.y + d.h, d.z);
    const name = even ? `${Math.round(doublings(heaps[t].grains) * 100) / 100} doublings` : lengthText(d.h);
    panel.tag(t === RIVAL_AT ? `8.6 cm` : `${t + 1}: ${name}`, clamp(p.x, 70, size.w - 70), clamp(p.y - 10, size.h * (small ? 0.36 : 0.315), size.h * 0.8), p.ahead && view.eye.distanceTo(new THREE.Vector3(d.x, d.y, d.z)) < d.r * 900);
  };

  if (calm) { panel.show(); panel.dim(1); say(STILL); }

  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    air.uTime.value = calm ? 40 : clock;
    const ease = (speed: number) => (calm ? 1 : 1 - Math.exp(-dt * speed));
    if (!free) {
      place = film(clock);
      away = 1 - smooth((clock - TIMES.top - 3.2) / (TIMES.home + 2 - TIMES.top - 3.2));
      chosen = Math.round(place);
      // The first rows fall as one reads on; the grain on square 1 has always lain there
      for (let i = 0; i < 8; i++) since.uSince.value[i] = i === 0 ? 1e3 : clock - (TIMES.row + 0.4 + 0.86 * (i - 1));
      if (clock > TIMES.over) { begin(); awayTo = 0; away = 0; chosen = 1; place = 1; }
    } else {
      if (!calm && clock - touched > PATIENCE && !even && rule === 'double') {
        // Left alone: out to the mountains along the whole road, and home again
        const t = (clock - touched - PATIENCE) % 74;
        awayTo = t < 46 ? 1 : 0;
        if (t < 46) { if (awayTo === 1 && away < 0.02) place = 9; chosen = clamp(Math.round(9 + t * 1.4), 9, SQUARES); }
      }
      if (away < 0.004 && awayTo === 1 && calm) away = 1;
      // Some rules outgrow the land before the board ends
      const gap = Math.min(chosen, heaps.filter((h) => h.drawn).length) - place;
      place += clamp(gap * ease(2.6), calm ? -99 : -dt * 22, calm ? 99 : dt * 22);
      away += calm ? awayTo - away : clamp((awayTo - away) * (1 - Math.exp(-dt * 2.4)), -dt * 0.55, dt * 0.55);
      if (Math.abs(awayTo - away) < 0.0005) away = awayTo;
      // While one is still at the board, the way out starts at the chosen square
      if (away < 0.01) place = Math.min(chosen, heaps.filter((h) => h.drawn).length);
    }
    stairs += calm ? (even ? 1 : 0) - stairs : clamp(((even ? 1 : 0) - stairs) * (1 - Math.exp(-dt * 2.2)), -dt * 0.5, dt * 0.5);
    look.yaw += (look.yawTo - look.yaw) * ease(5);
    look.lift += (look.liftTo - look.lift) * ease(5);
    settle(dt);
    air.uVeil.value = free ? 0 : 1 - smooth((clock - TIMES.land - 1) / 9);
    marked.uMarked.value = pointed;
    let view = away >= 1 ? atHeap(place) : away <= 0 ? atBoard() : between(atBoard(), atHeap(place), away);
    if (stairs > 0.001) view = between(view, atStairs(), stairs > 0.999 ? 1 : stairs);
    flock.uFlock.value.set(-900 + ((clock * 9 + 900) % 3000), 30 + 10 * Math.sin(clock * 0.05), -1700 - 300 * Math.sin(clock * 0.021));
    flock.uSpan.value = 2.3;
    things.visible = pads.visible = true;
    draw(view);
    tell(view);
    if (!free) panel.dim((clock - 2) / 2);
  });

  // ---- the visitor
  /** The heap under the finger: the nearest whose drawn outline holds it, or the closest one with a little slack */
  const find = (x: number, y: number): number => {
    let best = { i: -1, far: Infinity };
    let close = { i: -1, off: small ? 26 : 18 };
    now.forEach((d, i) => {
      if (!d.seen) return;
      const [peak, foot] = [onScreen(d.x, d.y + d.h, d.z), onScreen(d.x, d.y, d.z)];
      if (!peak.ahead || !foot.ahead) return;
      const far = camera.position.distanceTo(new THREE.Vector3(d.x, d.y, d.z));
      const wide = (d.r / far) * (size.h / 2 / Math.tan((camera.fov * Math.PI) / 360));
      const high = Math.max(4, foot.y - peak.y);
      const t = (y - peak.y) / high;
      const edge = d.flat > 0.5 ? wide : wide * clamp(t, 0, 1);
      if (t > -0.06 && t < 1.15 && Math.abs(x - peak.x) < edge + 3 && far - d.r < best.far) best = { i, far: far - d.r };
      const off = Math.hypot(x - peak.x, y - (peak.y + foot.y) / 2) - wide * 0.4;
      if (off < close.off) close = { i, off };
    });
    return best.i >= 0 ? best.i : close.i;
  };
  let entered = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      begin();
      leaveStairs();
      if (e.key === 'End') { go(SQUARES); say(tellOne(SQUARES)); } else { awayTo = 0; pointed = -1; say(INVITE); }
    }
  };
  container.addEventListener('keydown', keys);
  let carried = 0;

  return {
    drag(dx, dy, where) {
      begin();
      look.liftTo = clamp(look.liftTo + (dy / size.h) * 0.9, -0.12, 0.7);
      if (even) { look.yawTo = clamp(look.yawTo - (dx / size.w) * 1.5, -0.6, 0.6); return; }
      if (!dx) return;
      // Pull the line of heaps towards you, a square at a time
      if (!where) { go(awayTo ? chosen - Math.sign(dx) : chosen); say(tellOne(chosen)); return; }
      carried -= dx / (small ? 20 : 34);
      const whole = Math.trunc(carried);
      if (!whole) return;
      carried -= whole;
      go(awayTo ? chosen + whole : chosen);
      say(tellOne(chosen));
    },
    tap(x, y) {
      begin();
      const key = entered;
      entered = false;
      const i = key ? chosen - 1 : find(x, y);
      pointed = i;
      if (i < 0) { say(INVITE); return; }
      if (i === RIVAL_AT) { say(RIVAL); return; }
      if (awayTo) chosen = i + 1;
      say(even ? EVEN[rule] : tellOne(i + 1));
    },
    hover(where) { container.style.cursor = where && free && find(where.x, where.y) >= 0 ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.style.cursor = '';
      panel.dispose();
      for (const t of loose) t.dispose();
      stage.dispose();
    },
  };
}
