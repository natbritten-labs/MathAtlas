import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { leaving, pack, searchPairs, type Packing, type Power } from '@/lib/fermat/blocks';
import type { Answer, Ask } from './blocks.worker';
import { CAP, createFlight, type Stack, type Trip } from './flight';
import { createPanel } from './panel';
import { BRASS_FRAGMENT, BRASS_VERTEX, DUST_FRAGMENT, DUST_VERTEX, FLIER_FRAGMENT, FLIER_VERTEX, GLASS_FRAGMENT, LADDER_FRAGMENT, ROOM_FRAGMENT, SUN_FRAGMENT, SUN_VERTEX } from './shaders';
import { blockSay, FAILED, figures, gapSay, SCALE_SAY, SEARCHING, searchSay, sourceSay, spareSay, STILL, TIMES, verdict, WORKING } from './words';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pace = (x: number, from: number, to: number) => smooth((x - from) / (to - from));
/** Cubes up to this size are drawn from a list that changes block by block */
const LARGE = 40;
const PLINTH = 0.14;
/** Places each way in the record of how much sunlight reaches the inside */
const INSIDE = 12;
/** How the cube stands, so that one upright edge is towards us */
const TURN = -0.38;
/** The cube that stands beside a large one */
const BESIDE = 12;
/** Flat squares turn further into the light */
const TURN_FLAT = 0.42;
const SPARES = 400;
const UP = new THREE.Vector3(0, 1, 0), ACROSS = new THREE.Vector3(1, 0, 0);

type Shot = [x: number, y: number, aim: number, far: number, azim: number, elev: number, fov: number];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.20, radius: 0.6, threshold: 0.9 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;

  // ---- the sun
  const sun = (small ? new THREE.Vector3(0.42, -0.80, 0.28) : new THREE.Vector3(0.642, -0.70, 0.313)).normalize();
  const across = new THREE.Vector3().crossVectors(sun, UP).normalize();
  const upward = new THREE.Vector3().crossVectors(across, sun);
  const along = sun.clone().applyAxisAngle(UP, -TURN).toArray() as [number, number, number];

  // ---- the blocks
  const stacks: Stack[] = [0, 1, 2].map(() => ({ pos: new THREE.Vector3(), block: 1, size: new THREE.Vector3(1, 1, 1), from: new THREE.Vector3(), fade: 0, solid: 0 }));
  /** Where each stack's list begins in the texture, and its true size */
  const lists = stacks.map(() => ({ shift: 0, n: 1, d: 1, tall: 0, left: 1 }));
  let atlas = new Uint8Array(2);
  let wide = 1, high = 1;
  const makeTexture = (data: Uint8Array<ArrayBuffer>, w: number, h: number, d: number, far: boolean) => {
    const t = new THREE.Data3DTexture(data, w, h, d);
    Object.assign(t, { format: THREE.RGFormat, type: THREE.UnsignedByteType, minFilter: far ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: far, unpackAlignment: 1, needsUpdate: true });
    return t;
  };
  let cells = makeTexture(new Uint8Array(2), 1, 1, 1, false);
  const inside = new Uint8Array(4 * 3 * INSIDE ** 3);
  const insideTexture = new THREE.Data3DTexture(inside, 3 * INSIDE, INSIDE, INSIDE);
  Object.assign(insideTexture, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 });

  const u = {
    uCells: { value: cells as THREE.Data3DTexture }, uAtlas: { value: new THREE.Vector3(1, 1, 1) }, uInside: { value: insideTexture },
    uSun: { value: sun }, uCentre: { value: new THREE.Vector3(0, 0.8, 0) }, uAcross: { value: across }, uUp: { value: upward }, uReach: { value: 2.4 }, uOpen: { value: 1 },
    uPos: { value: stacks.map((s) => s.pos) }, uTurn: { value: new THREE.Vector2(1, 0) }, uBlock: { value: [1, 1, 1] }, uSize: { value: stacks.map((s) => s.size) },
    uOff: { value: stacks.map(() => new THREE.Vector3()) }, uFade: { value: [0, 0, 0] }, uTall: { value: [1, 1, 1] }, uSolid: { value: [0, 0, 0] }, uDense: { value: 0.2 }, uThin: { value: 1 }, uStain: { value: 0.5 }, uMilk: { value: 2 },
    uSunMap: { value: null as THREE.Texture | null }, uRoom: { value: null as THREE.Texture | null }, uInverse: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() },
    uHole: { value: new THREE.Vector4() }, uPick: { value: new THREE.Vector4() }, uPixel: { value: 0.001 }, uRing: { value: 0 }, uBeam: { value: 0.85 }, uDust: { value: 0.30 },
    uCoarse: { value: 1 }, uLod: { value: 0 }, uDay: { value: 1 }, uTwice: { value: 0 }, uTexel: { value: new THREE.Vector2() }, uGlint: { value: new THREE.Vector4() }, uLadder: { value: 0 }, uGlow: { value: 0 }, uGlowTint: { value: new THREE.Vector3(0.22, 0.13, 0.15) },
    uPlinth: { value: new THREE.Vector4(0.60, PLINTH, 0.60, 0) }, uShine: { value: 1 }, uClock: { value: 7 }, uRows: { value: 900 }, uWide: { value: 1440 }, uMapScale: { value: small ? 1 : 1.5 }, uProps: { value: small ? new THREE.Vector4(-0.75, 1.3, -2.6, 1) : new THREE.Vector4(-1.55, 2.5, -2.6, 1) }, uHome: { value: new THREE.Vector3(0.5, 1.0, 0.5) }, uShow: { value: 1 },
  };

  // ---- three pictures: the sun's, the room behind the glass, and the glass
  const sunTarget = new THREE.WebGLRenderTarget(1024 * u.uMapScale.value, 1024 * u.uMapScale.value, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
  const roomTarget = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  u.uSunMap.value = sunTarget.texture;
  u.uRoom.value = roomTarget.texture;
  const sunScene = new THREE.Scene(), roomScene = new THREE.Scene();
  const sunCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  const full = (fragmentShader: string) => {
    const mesh = screenFiller(new THREE.ShaderMaterial({ vertexShader: SUN_VERTEX, fragmentShader, uniforms: u, depthTest: false, depthWrite: false }));
    mesh.renderOrder = -1;
    return mesh;
  };
  sunScene.add(full(SUN_FRAGMENT));
  roomScene.add(full(ROOM_FRAGMENT));
  scene.add(full(GLASS_FRAGMENT));

  const flight = createFlight(small);
  const fliers = (to: THREE.Scene, side: number, mode: number, flat: number) => {
    const mesh = new THREE.Mesh(flight.geometry, new THREE.ShaderMaterial({
      vertexShader: FLIER_VERTEX, fragmentShader: FLIER_FRAGMENT, uniforms: { ...u, uSide: { value: side }, uMode: { value: mode }, uFlat: { value: flat } },
      // Solid blocks hide one another. Only for the sun do they lie over one another as colour.
      ...(mode ? { blending: THREE.NoBlending } : { depthTest: false, depthWrite: false, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true }),
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    to.add(mesh);
  };
  fliers(sunScene, -1, 0, 1);
  fliers(roomScene, 0, 1, 0);
  fliers(scene, 1, 1, 0);

  // The frame: bars behind the glass belong to the room, bars before it are drawn last
  const rod = new THREE.CylinderGeometry(1, 1, 1, 10);
  const bars = [roomScene, scene].map((to) => {
    const mesh = new THREE.InstancedMesh(rod, new THREE.ShaderMaterial({ vertexShader: BRASS_VERTEX, fragmentShader: BRASS_FRAGMENT, uniforms: u }), 12);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    to.add(mesh);
    return mesh;
  });

  // A ladder thirty blocks high leans on a large cube: two rails and nine rungs
  const ladder = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ vertexShader: BRASS_VERTEX, fragmentShader: LADDER_FRAGMENT, uniforms: u, transparent: true }), 11);
  ladder.frustumCulled = false;
  ladder.renderOrder = 3;
  for (let i = 0; i < 11; i++) {
    const rail = i < 2;
    ladder.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(rail ? (i - 0.5) * 6 : 0, rail ? 15 : 3 * (i - 1), 0), new THREE.Quaternion(), rail ? new THREE.Vector3(1.2, 30, 1.2) : new THREE.Vector3(6, 1, 1)));
  }
  scene.add(ladder);

  const dust = new THREE.BufferGeometry();
  const motes = small ? 130 : 260;
  const seeds = Float32Array.from({ length: 3 * motes }, (_, i) => ((i + 1) * [0.819173, 0.671044, 0.549700][i % 3]) % 1);
  dust.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * motes), 3));
  dust.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  const specks = new THREE.Points(dust, new THREE.ShaderMaterial({ vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  specks.frustumCulled = false;
  specks.renderOrder = 5;
  scene.add(specks);

  // ---- lists of blocks
  const now = { turn: TURN, turnSpeed: 0, flat: 0, extent: 9, open: calm ? 0 : 0.3, frame: 1, pick: 0, ring: 0, shine: 1 };
  let shown: Packing = pack(6, 8, 3, along);
  let apart = false;
  let large: { packing: Packing; cells: THREE.Data3DTexture; atlas: Uint8Array } | null = null;
  let stale = 7; // which stacks need their inside light worked out, one bit each
  let shade: { from: number; to: number; t: number; time: number; then(): void } | null = null;
  let melt: { from: Uint8Array; to: Uint8Array; t: number; then(): void } | null = null;

  const spotAt = (slot: number, i: number) => {
    const { shift, n, d } = lists[slot];
    return 2 * (shift + (i % n) + wide * (Math.floor(i / (n * d)) + high * (Math.floor(i / n) % d)));
  };
  const write = (slot: number, i: number, kind: number) => {
    const at = spotAt(slot, i);
    atlas[at] = kind === 1 ? 255 : 0;
    atlas[at + 1] = kind === 2 ? 255 : 0;
  };
  /** Make room for up to three lists */
  const allot = (sizes: [n: number, d: number][]) => {
    wide = 0;
    sizes.forEach(([n, d], i) => { Object.assign(lists[i], { shift: wide, n, d, tall: 0, left: 1 }); wide += n; });
    high = Math.max(...sizes.map(([n]) => n));
    const deep = Math.max(...sizes.map(([, d]) => d));
    atlas = new Uint8Array(2 * wide * high * deep);
    if (!large || u.uCells.value !== large.cells) cells.dispose();
    cells = makeTexture(atlas as Uint8Array<ArrayBuffer>, wide, high, deep, false);
    u.uCells.value = cells;
    u.uAtlas.value.set(wide, high, deep);
    u.uLod.value = 0;
  };
  const settle = (slot: number, n: number, p: Power, block: number, x: number, y: number, z: number) => {
    const s = stacks[slot];
    s.pos.set(x, y, z);
    s.block = block;
    // Tiles are thinner than blocks
    s.size.set(n, n, p === 3 ? n : 0.42);
    s.from.set(0, 0, p === 3 ? 0 : 0.29);
    s.solid = 0;
  };
  /** Where the two cubes stand before they are built into one */
  const beside = (k: Packing): [[number, number, number], [number, number, number]] => {
    const [ra, rb] = [k.a / k.c, k.b / k.c];
    if (small) return [[-0.06 - ra * 0.70, 0, 1.15], [0.10 + rb * 0.66, 0, 1.15]];
    return [[-0.86 - ra * 0.66, 0, 0.25], [0.90 + rb * 0.66, 0, 0.25]];
  };
  const setDense = (k: Packing, extent = k.c) => { u.uDense.value = k.p === 2 ? 1.5 : 0.42 * (9 / extent) ** 0.72; u.uThin.value = k.p === 2 ? 0.42 : 1; u.uStain.value = k.p === 2 ? 1.1 : 1.05 * (9 / extent) ** 0.48; u.uMilk.value = k.p === 2 ? 2.2 : mix(2.0, 1.3, pace(extent, 12, 110)); };

  /** Put everything in its final place at once */
  const stand = (k: Packing, together: boolean) => {
    const d = k.depth;
    shown = k;
    apart = !together;
    face(k.p);
    allot([[k.c, d], [k.a, k.p === 3 ? k.a : 1], [k.b, k.p === 3 ? k.b : 1]]);
    settle(0, k.c, k.p, 1 / k.c, 0, PLINTH, 0);
    const at = beside(k);
    settle(1, k.a, k.p, 1 / k.c, ...at[0]);
    settle(2, k.b, k.p, 1 / k.c, ...at[1]);
    if (together) k.cells.forEach((v, i) => { if (v) write(0, i, v); });
    else for (const slot of [1, 2]) for (let i = 0; i < lists[slot].n ** k.p; i++) write(slot, i, slot);
    for (const l of lists) l.tall = l.n;
    if (!together) lists[0].tall = 0;
    stacks[0].fade = 1;
    stacks[1].fade = stacks[2].fade = together ? 0 : 1;
    now.extent = k.c;
    setDense(k);
    flight.start(together ? spares(k, []) : []);
    stale = 7;
  };
  /** Squares and cubes stand at different angles. Changed in the dark. */
  const face = (p: Power) => { const to = p === 2 ? 1 : 0; now.turn += (to - now.flat) * (TURN_FLAT - TURN); now.flat = to; };
  const spot = (k: Packing, j: number) => {
    // The first lies in front of the plinth, and more of them make rows to its left
    const s = 1 / k.c, row = Math.max(6, Math.floor((small ? 0.7 : 1.1) / (s * 1.45)));
    const r = Math.floor(j / row), c = j % row;
    const at = new THREE.Vector3((small ? 0.2 : -0.35) - c * s * 1.45, s / 2, (small ? 1.25 : 1.02) + r * s * 1.45);
    return { at, turn: 0.5 + Math.sin(j * 7.3) * 0.28, size: s };
  };
  /** Blocks without a place. `from` says where they set out, if they are on their way. */
  const spares = (k: Packing, from: Trip[]): Trip[] => {
    const kinds = [...Array<1>(Math.min(k.spare[0], SPARES)).fill(1), ...Array<2>(Math.min(k.spare[1], SPARES - Math.min(k.spare[0], SPARES))).fill(2)];
    return kinds.map((kind, j) => { const to = spot(k, j); return from[j] ?? { kind, from: to, to, leave: -2, land: -1 }; });
  };

  /** Let blocks fly from where they are into the next arrangement */
  const fly = (k: Packing, together: boolean, time: number) => {
    const old = shown, wasApart = apart;
    const P = k.p === 3 ? 3 : 2;
    /** For each colour, the places it leaves, in the order of leaving */
    const out: { slot: number; cells: number[] }[] = [];
    const into: { slot: number; cells: number[]; kind: 1 | 2 }[] = [];
    const resting = wasApart ? [] : flight.resting();
    if (together) {
      const sameSources = wasApart;
      if (sameSources) {
        allot([[k.c, k.depth], [k.a, P === 3 ? k.a : 1], [k.b, P === 3 ? k.b : 1]]);
        for (const [slot, n] of [[1, k.a], [2, k.b]]) {
          settle(slot, n, P, 1 / k.c, ...beside(k)[slot - 1]);
          for (let i = 0; i < n ** P; i++) write(slot, i, slot);
          out.push({ slot, cells: Array.from({ length: n ** P }, (_, i) => { const at = leaving(i, n, P); return at.x + n * (at.z + (P === 3 ? n : 1) * at.y); }) });
        }
        lists[1].tall = k.a; lists[2].tall = k.b;
      } else {
        allot([[k.c, k.depth], [old.c, old.depth]]);
        settle(1, old.c, old.p, 1 / old.c, 0, PLINTH, 0);
        old.cells.forEach((v, i) => { if (v) write(1, i, v); });
        lists[1].tall = old.c;
        for (const kind of [1, 2]) { const list: number[] = []; for (let i = old.cells.length - 1; i >= 0; i--) if (old.cells[i] === kind) list.push(i); out.push({ slot: 1, cells: list }); }
      }
      settle(0, k.c, P, 1 / k.c, 0, PLINTH, 0);
      for (const kind of [1, 2] as const) { const list: number[] = []; k.cells.forEach((v, i) => { if (v === kind) list.push(i); }); into.push({ slot: 0, cells: list, kind }); }
      stacks[1].fade = 1;
      stacks[2].fade = wasApart ? 1 : 0;
    } else {
      // Take the cube apart: every block goes back to the place it came from
      allot([[k.c, k.depth], [k.a, P === 3 ? k.a : 1], [k.b, P === 3 ? k.b : 1]]);
      settle(0, k.c, P, 1 / k.c, 0, PLINTH, 0);
      k.cells.forEach((v, i) => { if (v) write(0, i, v); });
      lists[0].tall = k.c;
      for (const [kind, n] of [[1, k.a], [2, k.b]] as [1 | 2, number][]) {
        settle(kind, n, P, 1 / k.c, ...beside(k)[kind - 1]);
        const list: number[] = [];
        for (let i = k.cells.length - 1; i >= 0; i--) if (k.cells[i] === kind) list.push(i);
        out.push({ slot: 0, cells: list });
        // The spare blocks were the last to leave, so they are the first to go back
        into.push({ slot: kind, cells: Array.from({ length: n ** P }, (_, i) => i), kind });
      }
      stacks[1].fade = stacks[2].fade = 1;
    }
    const total = Math.max(k.a ** P + k.b ** P, old.a ** old.p + old.b ** old.p);
    const group = Math.ceil(total / (CAP - SPARES - 2));
    const trips: Trip[] = [];
    const above = (kind: 1 | 2, j: number) => ({ at: new THREE.Vector3((kind === 1 ? -1 : 1) * (3.7 + (j % 5) * 0.06), 0.9 + (j % 7) * 0.04, Math.cos(j * 2.4) * 0.16), turn: 0, size: 1 / k.c });
    const spareTo = together ? spares(k, []) : [];
    let usedRest = 0, usedSpare = 0;
    for (const kind of [1, 2] as const) {
      const from = out[kind - 1], to = into[kind - 1], n = (kind === 1 ? k.a : k.b) ** P;
      const extra = together ? k.spare[kind - 1] : 0, lead = together ? 0 : k.spare[kind - 1];
      const most = Math.max(from.cells.length + lead, to.cells.length + extra);
      for (let j = 0; j < most; j += group) {
        const leaves = from.cells.slice(Math.max(0, j - lead), Math.max(0, j - lead + group)), lands = to.cells.slice(j, j + group);
        const start = (0.60 * time * j) / most, stop = time * (0.40 + (0.59 * (lands.length ? (together ? lands[0] / k.cells.length : j / n) : 1)));
        const spare = !lands.length && extra > 0 && j < n ? spareTo[usedSpare++] : null;
        const rest = !leaves.length || (lead && j < lead) ? resting[usedRest++] : null;
        if (!lands.length && !spare && !leaves.length) continue;
        trips.push({
          kind, leave: start, land: Math.max(stop, start + time * 0.34),
          from: leaves.length && !rest ? { slot: from.slot, cells: leaves } : rest ? { at: rest.at, turn: 0.5, size: rest.size } : above(kind, j),
          to: lands.length ? { slot: to.slot, cells: lands } : spare ? spare.to : above(kind, j + 3),
        });
      }
    }
    for (; usedSpare < spareTo.length; usedSpare++) trips.push({ ...spareTo[usedSpare], from: above(spareTo[usedSpare].kind, usedSpare), leave: time * 0.3, land: time });
    // Blocks that came in as part of a group keep nothing behind
    shown = k;
    apart = !together;
    stacks[0].fade = 1;
    now.extent = k.c;
    setDense(k);
    flight.start(trips);
    stale = 7;
  };

  // ---- large cubes
  let worker: Worker | null = null;
  let asked = 0;
  let waiting = false;
  const hear = new Map<number, (a: Answer) => void>();
  const ask = (message: Ask, then: (a: Answer) => void, failed?: () => void) => {
    try {
      if (!worker) {
        worker = new Worker(new URL('./blocks.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }: MessageEvent<Answer>) => { const f = hear.get(data.id); hear.delete(data.id); f?.(data); };
        worker.onerror = (e) => { e.preventDefault(); worker?.terminate(); worker = null; waiting = false; hear.clear(); failed?.(); };
      }
      hear.set(message.id, then);
      worker.postMessage(message);
    } catch { waiting = false; failed?.(); }
  };
  const fetchLarge = (a: number, b: number, then: () => void) => {
    if (large && large.packing.a === a && large.packing.b === b) { then(); return; }
    waiting = true;
    ask({ kind: 'pack', id: ++asked, a, b, along }, (answer) => {
      if (answer.kind !== 'pack') return;
      waiting = false;
      if (large && u.uCells.value === large.cells) { pending = () => { take(answer); then(); }; return; }
      take(answer);
      then();
    }, () => say(FAILED));
  };
  let pending: (() => void) | null = null;
  const take = (answer: Extract<Answer, { kind: 'pack' }>) => {
    large?.cells.dispose();
    const { packing } = answer, c = packing.c;
    large = { packing, atlas: answer.atlas, cells: makeTexture(answer.atlas, c + BESIDE, c, c, true) };
    renderer.initTexture(large.cells);
  };
  const useLarge = () => {
    const { packing: k, cells: t } = large!;
    if (u.uCells.value !== t) cells.dispose();
    shown = k;
    apart = false;
    u.uCells.value = t;
    u.uAtlas.value.set(k.c + BESIDE, k.c, k.c);
    Object.assign(lists[0], { shift: 0, n: k.c, d: k.c, tall: k.c });
    Object.assign(lists[1], { shift: k.c, n: BESIDE, d: BESIDE, tall: BESIDE });
    settle(0, k.c, 3, 1 / k.c, 0, PLINTH, 0);
    settle(1, BESIDE, 3, 1 / k.c, small ? -0.34 : -0.82, 0, small ? 1.05 : 0.75);
    stacks[0].fade = stacks[1].fade = 1;
    stacks[2].fade = 0;
    flight.start(spares(k, []));
    stale = 7;
  };
  /** The corner of the large cube that a smaller one would fill, as a list for the small texture */
  const cornerOf = (n: number) => {
    const { packing: k } = large!, out = new Uint8Array(n ** 3), skip = k.c - n;
    for (let i = 0; i < out.length; i++) out[i] = k.cells[skip + (i % n) + k.c * (skip + (Math.floor(i / n) % n) + k.c * (skip + Math.floor(i / (n * n))))];
    return out;
  };
  const meltInto = (from: Uint8Array, to: Uint8Array, then: () => void) => { melt = { from, to, t: 0, then }; };
  /** From a small cube to a large one, or back, by showing more or fewer blocks of the same size in the same frame */
  const grow = (time: number, then: () => void = () => {}) => {
    const n = shown.c;
    meltInto(shown.cells, cornerOf(n), () => {
      useLarge();
      now.extent = n;
      shade = { from: n, to: large!.packing.c, t: 0, time, then };
    });
  };
  const shrink = (k: Packing, time: number) => {
    shade = { from: now.extent, to: k.c, t: 0, time, then() {
      const corner = cornerOf(k.c);
      stand({ ...k, cells: corner }, true);
      shown = k;
      meltInto(corner, k.cells, () => stand(k, true));
    } };
  };

  /** Everything gives way to something else while the light is low */
  let fade: { t: number; done: boolean; then(): void } | null = null;
  const through = (then: () => void) => { if (calm) then(); else fade = { t: 0, done: false, then }; };

  // ---- what the visitor asks for
  let free = calm;
  const misses = searchPairs(150, 3).misses.sort((s, t) => s.z - t.z), fits = searchPairs(24, 2).hits.sort((s, t) => s.z - t.z);
  const LIMITS = [100, 1000, 10_000];
  let limit = 0;
  const want = { a: 6, b: 8, p: 3 as Power };
  let timer = 0;
  const moving = () => flight.busy || !!shade || !!melt || !!fade || waiting;
  let queued = false;
  /** Build what the sliders say */
  const build = (talk = true) => {
    queued = false;
    const { a, b, p } = want;
    if (p === 3 && Math.cbrt(a ** 3 + b ** 3) > LARGE) {
      if (talk) say(WORKING);
      fetchLarge(a, b, () => {
        if (want.a !== a || want.b !== b || want.p !== p) { build(); return; }
        if (talk) say(verdict(large!.packing));
        if (calm || apart || shown.p === 2 || shown.c > LARGE) through(() => { face(3); useLarge(); now.extent = large!.packing.c; stale = 7; });
        else grow(3.2);
      });
      return;
    }
    const k = pack(a, b, p, along);
    if (talk) say(verdict(k));
    if (calm) stand(k, true);
    else if (shown.c > LARGE) { if (p === 3) shrink(k, 2); else through(() => stand(k, true)); }
    else if (apart || shown.p !== p) through(() => { stand(k, false); fly(k, true, 2.8); });
    else fly(k, true, 2.8);
  };
  /** Changes come quickly from a slider, so the blocks wait for a short pause */
  const soon = () => { clearTimeout(timer); timer = window.setTimeout(() => { if (moving()) queued = true; else build(); }, calm ? 0 : 260); };

  const coords = (slot: number, p: THREE.Vector3) => {
    const s = stacks[slot];
    return p.clone().sub(s.pos).applyAxisAngle(UP, -now.turn).divideScalar(s.block).add(new THREE.Vector3(s.size.x / 2, 0, s.size.z / 2));
  };
  const kindAt = (slot: number, x: number, y: number, z: number): number => {
    const s = stacks[slot], l = lists[slot];
    if (s.solid) return s.solid;
    const i = 2 * (l.shift + clamp(Math.floor(x + s.from.x), 0, l.n - 1) + wideNow() * (clamp(Math.floor(y + s.from.y), 0, l.n - 1) + highNow() * clamp(Math.floor(z + s.from.z), 0, l.d - 1)));
    const from = listNow();
    return from[i] > 127 ? 1 : from[i + 1] > 127 ? 2 : 0;
  };
  const isLarge = () => !!large && u.uCells.value === large.cells;
  const wideNow = () => (isLarge() ? large!.packing.c + BESIDE : wide);
  const highNow = () => (isLarge() ? large!.packing.c : high);
  const listNow = () => (isLarge() ? large!.atlas : atlas);

  /** How much sunlight of each colour reaches the inside of a stack */
  const shine = (slot: number) => {
    const s = stacks[slot], N = INSIDE;
    const d = sun.clone().applyAxisAngle(UP, -now.turn).multiplyScalar(-1);
    const cell = Math.max(s.size.x, s.size.y) / N, step = Math.max(cell * 0.8, 0.35);
    // Large cubes are lit from outside as well, or their heart would be black
    const big = clamp((s.size.x - 9) / 28, 0, 1), least = mix(0.03, 0.20, big), most = 1 - least;
    const dense = u.uDense.value * step * mix(1.15, 0.5, big);
    // The middle of each family of colours
    const [A, B] = [[0.22, 0.92, 2.25], [2.30, 1.12, 0.40]];
    for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let x = ((i + 0.5) / N) * s.size.x, y = ((j + 0.5) / N) * s.size.y, z = ((k + 0.5) / N) * s.size.z;
      let r = 0, g = 0, b = 0;
      for (;;) {
        x += d.x * step; y += d.y * step; z += d.z * step;
        if (x < 0 || y < 0 || z < 0 || x >= s.size.x || y >= s.size.y || z >= s.size.z) break;
        const kind = kindAt(slot, x, y, z);
        if (!kind) continue;
        const c = kind === 1 ? A : B;
        r += c[0]; g += c[1]; b += c[2];
      }
      const [R, G, W] = [Math.exp(-r * dense), Math.exp(-g * dense), Math.exp(-b * dense)];
      const grey = (R + G + W) / 3;
      const at = 4 * (i + slot * N + 3 * N * (j + N * k));
      inside[at] = 255 * (least + most * mix(R, grey, 0.22));
      inside[at + 1] = 255 * (least + most * mix(G, grey, 0.22));
      inside[at + 2] = 255 * (least + most * mix(W, grey, 0.22));
      inside[at + 3] = 255;
    }
    insideTexture.needsUpdate = true;
  };

  // ---- the camera
  const rest: Shot = small ? [0.40, 0.425, 0.70, 9.0, 0, 0.22, 28] : [0.38, 0.415, 0.72, 5.2, 0, 0.16, 28];
  const pair: Shot = small ? [0.475, 0.50, 0.66, 12.7, 0, 0.42, 28] : [0.5, 0.50, 0.78, 7.5, 0, 0.20, 28];
  const course: [number, Shot][] = small
    ? [[0, [0.5, 0.50, 0.66, 10.4, 0, 0.40, 28]], [6.5, [0.46, 0.47, 0.78, 9.0, 0, 0.27, 28]], [TIMES.cubes - 0.6, [0.46, 0.47, 0.78, 9.0, 0, 0.27, 28]], [TIMES.cubes + 1, pair], [TIMES.gap - 2.4, pair], [TIMES.gap + 0.8, [0.40, 0.44, 0.80, 8.9, 0.05, 0.23, 28]], [TIMES.over, [0.40, 0.43, 0.80, 9.0, -0.03, 0.24, 28]], [TIMES.grow, rest]]
    : [[0, [0.5, 0.48, 0.72, 7.2, 0.05, 0.17, 28]], [4.6, [0.49, 0.49, 0.72, 7.0, 0.02, 0.17, 28]], [7.4, [0.44, 0.47, 0.74, 5.6, 0, 0.18, 28]], [TIMES.cubes - 0.6, [0.44, 0.47, 0.74, 5.6, 0, 0.18, 28]], [TIMES.cubes + 1.2, pair], [TIMES.gap - 2.4, pair], [TIMES.gap + 0.8, [0.375, 0.42, 0.74, 4.95, 0.04, 0.15, 28]], [TIMES.over - 1.3, [0.38, 0.42, 0.74, 5.0, -0.03, 0.17, 28]], [TIMES.over + 0.5, [0.48, 0.52, 0.78, 7.6, 0, 0.20, 28]], [TIMES.over + 3.2, [0.46, 0.50, 0.78, 7.0, 0, 0.20, 28]], [TIMES.grow - 0.6, rest]];
  const shotAt = (t: number): Shot => {
    const i = course.findIndex(([when]) => when > t);
    if (i < 0) return rest;
    if (i === 0) return course[0][1];
    const [[t1, a], [t2, b]] = [course[i - 1], course[i]], s = smooth((t - t1) / (t2 - t1));
    return a.map((v, j) => mix(v, b[j], s)) as Shot;
  };
  let shot: Shot = calm ? rest : course[0][1];
  const view = { elev: 0, elevTo: 0 };
  const frame = () => {
    const [x, y, aim, far, azim, elev, fov] = shot;
    camera.fov = fov;
    const lift = clamp(elev + view.elev, 0.05, 0.9);
    camera.position.set(far * Math.cos(lift) * Math.sin(azim), aim + far * Math.sin(lift), far * Math.cos(lift) * Math.cos(azim));
    camera.lookAt(0, aim, 0);
    camera.setViewOffset(size.w, size.h, (0.5 - x) * size.w, (0.5 - y) * size.h, size.w, size.h);
    camera.updateMatrixWorld();
    u.uInverse.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    u.uEye.value.copy(camera.position);
    u.uPixel.value = (2 * Math.tan((fov * Math.PI) / 360)) / stage.rows;
    u.uRows.value = stage.rows;
    u.uWide.value = (size.w * stage.rows) / size.h;
    u.uTexel.value.set(1 / u.uWide.value, 1 / stage.rows);
    u.uTwice.value = stage.rows < 1000 ? 1 : 0;
  };

  /** The twelve bars round the finished cube */
  const matrix = new THREE.Matrix4(), turnQ = new THREE.Quaternion(), barQ = new THREE.Quaternion(), middle = new THREE.Vector3(), scale = new THREE.Vector3();
  const brace = () => {
    const s = stacks[0], h = [s.size.x * s.block / 2, s.size.y * s.block / 2, s.size.z * s.block / 2].map((v) => v + 0.006);
    const eye = coords(0, camera.position).sub(new THREE.Vector3(s.size.x / 2, s.size.y / 2, s.size.z / 2)).multiplyScalar(s.block);
    turnQ.setFromAxisAngle(UP, now.turn);
    const faces = [eye.x, eye.y, eye.z].map((v, i) => (v > h[i] ? 1 : v < -h[i] ? -1 : 0));
    const count = [0, 0];
    for (let d = 0; d < 3; d++) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
      const [e, f] = [(d + 1) % 3, (d + 2) % 3];
      const at = [0, 0, 0];
      at[e] = s1 * h[e];
      at[f] = s2 * h[f];
      const front = faces[e] === s1 || faces[f] === s2 ? 1 : 0;
      barQ.setFromUnitVectors(UP, new THREE.Vector3(d === 0 ? 1 : 0, d === 1 ? 1 : 0, d === 2 ? 1 : 0));
      middle.set(at[0], at[1], at[2]).applyQuaternion(turnQ).add(s.pos);
      middle.y += (s.size.y * s.block) / 2;
      scale.set(0.0075, 2 * h[d] + 0.015, 0.0075);
      matrix.compose(middle, turnQ.clone().multiply(barQ), scale);
      bars[front].setMatrixAt(count[front]++, matrix);
    }
    bars.forEach((b, i) => { b.count = count[i]; b.instanceMatrix.needsUpdate = true; });
  };

  // ---- the opening
  const two = pack(3, 4, 2, along), nine = pack(6, 8, 3, along), twelve = pack(9, 10, 3, along);
  const events: [number, () => void][] = [
    [TIMES.join, () => fly(two, true, 4.2)],
    [TIMES.cubes - 0.5, () => through(() => stand(nine, false))],
    [TIMES.pour, () => fly(nine, true, 6.4)],
    [TIMES.over - 0.2, () => fly(twelve, true, 3.9)],
    [TIMES.grow - 0.4, () => { const go = () => { if (free) return; if (flight.busy) { later = go; return; } grow(4.2); }; fetchLarge(135, 138, go); }],
    [TIMES.back + 0.8, () => { const go = () => { if (free) return; if (shade || melt) { later = go; return; } if (isLarge()) shrink(nine, 3.4); else if (!flight.busy) fly(nine, true, 2.6); else later = go; }; go(); }],
  ];
  let later: (() => void) | null = null;
  let event = 0;
  const begin = (rebuild = true) => {
    if (free) return;
    free = true;
    later = null;
    panel.show();
    if (rebuild && (shown.p !== 3 || shown.a !== 6 || shown.b !== 8 || apart)) { if (moving()) queued = true; else build(false); }
  };

  const panel = createPanel(container, small, {
    size(which, to) { begin(false); want[which] = to; soon(); },
    power(to) { begin(false); if (want.p === to) return; want.p = to; if (Math.max(want.a, want.b) > 30) { want.a = 6; want.b = 8; } soon(); },
    miss() {
      begin(false);
      const list = want.p === 3 ? misses : fits;
      const at = list.findIndex((m) => m.x === Math.min(want.a, want.b) && m.y === Math.max(want.a, want.b));
      const next = list[(at + 1) % list.length];
      want.a = next.x;
      want.b = next.y;
      soon();
    },
    apart() {
      begin(false);
      if (moving()) return;
      if (shown.c > LARGE) {
        say(apart ? verdict(shown) : `${sourceSay(shown, false)} ${sourceSay(shown, true)}`);
        // Too many to fly: the two cubes stand there whole
        const k = shown;
        through(() => {
          if (apart) { useLarge(); return; }
          apart = true;
          const at = beside(k);
          for (const slot of [1, 2] as const) { settle(slot, slot === 1 ? k.a : k.b, 3, 1 / k.c, ...at[slot - 1]); stacks[slot].solid = slot; stacks[slot].fade = 1; }
          stacks[0].fade = 0;
          stale = 7;
        });
        return;
      }
      say(apart ? verdict(shown) : `${sourceSay(shown, false)} ${sourceSay(shown, true)}`);
      if (calm) stand(shown, apart);
      else fly(shown, apart, 3.4);
    },
    search() {
      begin(false);
      const N = LIMITS[limit], p = want.p;
      limit = (limit + 1) % LIMITS.length;
      say(SEARCHING);
      ask({ kind: 'search', id: ++asked, N, p }, (answer) => { if (answer.kind === 'search') say(searchSay(answer.found, N, p)); }, () => say(FAILED));
    },
  });
  if (calm) { panel.show(); say(STILL); stand(nine, true); } else stand(two, false);

  // ---- the visitor's hand
  const picked = new THREE.Vector3();
  const rayTo = (x: number, y: number) => new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
  const touch = (x: number, y: number) => {
    const d = rayTo(x, y);
    for (const r of flight.resting()) {
      const off = r.at.clone().sub(camera.position), t = off.dot(d);
      if (off.addScaledVector(d, -t).length() < Math.max(r.size * 0.8, 0.03)) { say(spareSay(shown)); return; }
    }
    let found: { slot: number; t: number; cell: [number, number, number]; gap: boolean } | null = null;
    const fine = 0.12;
    for (let slot = 0; slot < 3; slot++) {
      const s = stacks[slot];
      if (s.fade < 0.5) continue;
      const o = coords(slot, camera.position), v = d.clone().applyAxisAngle(UP, -now.turn).divideScalar(s.block);
      const box = new THREE.Box3(new THREE.Vector3(), s.size), hit = new THREE.Ray(o, v.clone().normalize()).intersectBox(box, new THREE.Vector3());
      if (!hit) continue;
      const q = hit, step = v.clone().normalize().multiplyScalar(fine);
      let gap = false;
      q.addScaledVector(step, 0.02);
      for (let i = 0; i < 2500 && box.containsPoint(q); i++, q.add(step)) {
        if (!kindAt(slot, q.x, q.y, q.z)) { gap = true; continue; }
        const t = q.distanceTo(o) * s.block;
        if (!found || t < found.t) found = { slot, t, cell: [q.x + s.from.x, q.y + s.from.y, q.z + s.from.z].map(Math.floor) as [number, number, number], gap };
        break;
      }
    }
    if (!found) { say(verdict(shown)); return; }
    if (found.slot > 0) { say(isLarge() && !apart ? SCALE_SAY : sourceSay(shown, found.slot === 2)); return; }
    if (found.gap && shown.missing === 1) { say(gapSay(shown)); return; }
    choose(found.cell);
  };
  const choose = ([x, y, z]: [number, number, number]) => {
    const i = x + shown.c * (z + shown.depth * y);
    if (!shown.cells[i]) { say(gapSay(shown)); return; }
    picked.set(x, y, z);
    now.pick = 1;
    say(blockSay(shown, i));
  };
  let keyed = 0;

  /** True if a settled stack stands between the eye and this point */
  const ray = new THREE.Ray(), bounds = new THREE.Box3(), crossing = new THREE.Vector3();
  const local = new THREE.Vector3(), eyes = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const hidden = (p: THREE.Vector3) => {
    const c = Math.cos(now.turn), s = Math.sin(now.turn);
    for (let slot = 0; slot < 3; slot++) {
      const k = stacks[slot], tall = lists[slot].tall;
      if (k.fade < 0.5 || tall < 1) continue;
      const x = p.x - k.pos.x, z = p.z - k.pos.z;
      local.set((c * x - s * z) / k.block + k.size.x / 2, (p.y - k.pos.y) / k.block, (s * x + c * z) / k.block + k.size.z / 2);
      bounds.max.set(k.size.x, tall, k.size.z);
      ray.origin.copy(local);
      ray.direction.copy(eyes[slot]).sub(local).normalize();
      if (bounds.containsPoint(local) || ray.intersectBox(bounds, crossing)) return true;
    }
    return false;
  };
  bounds.min.set(0, 0, 0);

  const ease = (from: number, to: number, rate: number, dt: number) => (calm ? to : Math.abs(to - from) < 0.0005 ? to : from + (to - from) * (1 - Math.exp(-dt * rate)));
  let wasBusy = false;
  let beat = 0;
  let turnSeen = NaN;
  let clock = 0;

  const advance = (dt: number) => {
    if (fade) {
      fade.t += dt / 0.55;
      if (!fade.done && fade.t >= 1) { fade.done = true; fade.then(); }
      if (fade.t >= 2) fade = null;
    }
    now.shine = fade ? smooth(Math.abs(fade.t - 1)) : 1;
    if (melt) {
      melt.t = calm ? 1 : Math.min(1, melt.t + dt / 0.7);
      const e = smooth(melt.t);
      for (let i = 0; i < melt.to.length; i++) {
        const at = spotAt(0, i), f = melt.from[i], t = melt.to[i];
        atlas[at] = 255 * mix(f === 1 ? 1 : 0, t === 1 ? 1 : 0, e);
        atlas[at + 1] = 255 * mix(f === 2 ? 1 : 0, t === 2 ? 1 : 0, e);
      }
      cells.needsUpdate = true;
      stale |= 1;
      if (melt.t >= 1) { const { then } = melt; melt = null; then(); }
    }
    if (shade) {
      shade.t = calm ? 1 : Math.min(1, shade.t + dt / shade.time);
      // Equal steps in proportion
      const e = smooth(shade.t);
      now.extent = Math.exp(mix(Math.log(shade.from), Math.log(shade.to), e));
      stale |= 3;
      if (shade.t >= 1) { const { then } = shade; now.extent = shade.to; shade = null; then(); }
    }
    if (isLarge() && !apart) {
      const s = stacks[0], n = large!.packing.c, e = now.extent;
      s.size.setScalar(e);
      s.from.setScalar(n - e);
      s.block = stacks[1].block = 1 / e;
      setDense(large!.packing, e);
      // The cube of 12 comes out from behind as the other grows
      stacks[1].fade = pace(e, 50, 90);
    }
    if (flight.busy || flight.geometry.instanceCount) {
      let changed = false;
      const empty = (slot: number, list: number[]) => { for (const i of list) write(slot, i, 0); lists[slot].left = list[list.length - 1]; lists[slot].tall = Math.min(lists[slot].tall, Math.floor(list[0] / (lists[slot].n * lists[slot].d))); changed = true; stale |= 1 << slot; };
      for (let i = 0; i < 3; i++) eyes[i].copy(coords(i, camera.position));
      flight.step(calm ? 0 : dt, stacks, (slot) => lists[slot].d, now.turn, hidden, empty, (slot, list, kind) => {
        for (const i of list) write(slot, i, kind);
        lists[slot].tall = Math.max(lists[slot].tall, Math.floor(list[0] / (lists[slot].n * lists[slot].d)));
        changed = true;
        stale |= 1 << slot;
      });
      if (changed) cells.needsUpdate = true;
    }
    // A source that has given its last block lets the light pass again
    if (!apart) for (const slot of [1, 2]) if (lists[slot].left === 0) stacks[slot].fade = Math.max(0, stacks[slot].fade - dt * 3);
    const busy = flight.busy;
    if (wasBusy && !busy) {
      // Everything has landed
      for (let i = 0; i < 3; i++) lists[i].tall = lists[i].n;
      if (apart) lists[0].tall = 0; else stacks[1].fade = stacks[2].fade = 0;
      if (!apart && !shown.missing && !shown.spare[0] && !shown.spare[1]) now.ring = 1;
    }
    wasBusy = busy;
    if (pending && !shade && !melt && !fade) { const then = pending; pending = null; through(then); }
    if (later && !moving()) { const then = later; later = null; then(); }
    if (queued && !moving()) build();
  };

  const draw = () => {
    frame();
    brace();
    const s0 = stacks[0], big = isLarge();
    u.uTurn.value.set(Math.cos(now.turn), Math.sin(now.turn));
    for (let i = 0; i < 3; i++) {
      u.uBlock.value[i] = stacks[i].block;
      u.uFade.value[i] = stacks[i].fade * now.shine;
      u.uSolid.value[i] = stacks[i].solid;
      u.uTall.value[i] = flight.busy && lists[i].tall < lists[i].n ? Math.min(lists[i].tall + 1, stacks[i].size.y) : stacks[i].size.y;
      u.uOff.value[i].copy(stacks[i].from).add(new THREE.Vector3(lists[i].shift, 0, 0));
    }
    const most = Math.max(...stacks.map((s) => (s.fade > 0 ? s.size.x : 0)));
    u.uCoarse.value = Math.max(1, Math.ceil(most / 44));
    const blockPixels = s0.block / (u.uPixel.value * shot[3]);
    u.uLod.value = big ? clamp(Math.log2(2.2 / blockPixels), 0, 3) : 0;
    // The one empty place, if sunlight can leave it without touching another block
    const d = sun.clone().applyAxisAngle(UP, -now.turn);
    const clean = smooth(d.x / 0.03) * smooth(d.z / 0.03);
    const there = !apart && shown.p === 3 && shown.missing === 1 && !flight.busy && !melt ? 1 : 0;
    u.uHole.value.set(s0.size.x - 1, s0.size.y - 1, s0.size.z - 1, ease(u.uHole.value.w, there * clean * now.shine, 2.6, 1 / 60));
    u.uPick.value.set(picked.x, picked.y, picked.z, calm ? now.pick * 0.9 : smooth(now.pick * 2.2) * 1.1);
    u.uRing.value = now.ring;
    u.uOpen.value = now.open;
    // The sun looks closely when only the one cube stands there, which keeps its colours sharp
    const reach = mix(stacks[1].fade + stacks[2].fade > 0 || flight.geometry.instanceCount ? 1.9 : 1.12, 2.5, smooth(now.open * 8));
    u.uReach.value = reach > u.uReach.value ? reach : ease(u.uReach.value, reach, 2, 1 / 60);
    u.uShine.value = now.shine;
    // The bench keeps the size of the blocks, so it shrinks with them
    u.uProps.value.w = shown.p === 3 ? Math.min(1, 9 / now.extent) : 1;
    const far = big && !apart ? pace(now.extent, 60, 110) : 0;
    u.uLadder.value = far * now.shine;
    ladder.visible = far > 0;
    ladder.scale.setScalar(s0.block);
    ladder.position.set(-0.30, PLINTH, 0.5 + 6 * s0.block).applyAxisAngle(UP, now.turn);
    ladder.quaternion.setFromAxisAngle(UP, now.turn).multiply(barQ.setFromAxisAngle(ACROSS, -0.17));
    u.uBeam.value = mix(0.85, 1.9, far);
    local.set(s0.size.x / 2 - 0.5, s0.size.y - 0.5, s0.size.z / 2 - 0.5).multiplyScalar(s0.block).applyAxisAngle(UP, now.turn).add(s0.pos);
    u.uGlint.value.set(local.x, local.y, local.z, 1.8 * far * u.uHole.value.w);
    u.uGlow.value = now.shine * (apart ? 0.5 : 1);
    u.uPlinth.value.set(0.60, PLINTH, shown.p === 3 ? 0.60 : 0.26, 0);

    const was = renderer.getRenderTarget();
    sunCamera.left = sunCamera.bottom = -u.uReach.value;
    sunCamera.right = sunCamera.top = u.uReach.value;
    sunCamera.position.copy(u.uCentre.value).addScaledVector(sun, -20);
    sunCamera.quaternion.setFromRotationMatrix(matrix.makeBasis(across, upward, sun.clone().negate()));
    sunCamera.updateMatrixWorld();
    sunCamera.updateProjectionMatrix();
    renderer.setRenderTarget(sunTarget);
    renderer.render(sunScene, sunCamera);
    // Drawn twice as finely where that is affordable, since its edges are found ray by ray
    const sharp = stage.rows < 1000 ? 2 : 1;
    const [w, h] = [Math.round(size.w * (stage.rows / size.h)) * sharp, Math.round(stage.rows) * sharp];
    if (roomTarget.width !== w || roomTarget.height !== h) roomTarget.setSize(w, h);
    renderer.setRenderTarget(roomTarget);
    renderer.render(roomScene, camera);
    renderer.setRenderTarget(was);
  };

  stage.run((dt, time) => {
    clock = calm ? 7 : time;
    u.uClock.value = clock;
    if (!free) {
      while (event < events.length && time >= events[event][0]) events[event++][1]();
      if (time > TIMES.rest) begin(false);
      shot = shotAt(time);
    } else {
      const to = apart || (flight.busy && stacks[2].fade > 0) ? pair : rest;
      const soft = calm ? 1 : 1 - Math.exp(-dt * 1.8);
      shot = shot.map((v, i) => mix(v, to[i], soft)) as Shot;
    }
    advance(dt);
    if (!calm) {
      now.turn += dt * now.turnSpeed;
      now.turnSpeed *= Math.exp(-dt * 2.6);
      // At rest the cube sways by a hair, so the light is never quite still
      if (!free || Math.abs(now.turnSpeed) < 0.002) now.turn += dt * 0.0075 * Math.cos(time * 0.32);
      now.pick = Math.max(0, now.pick - dt / 6);
      now.ring = Math.max(0, now.ring - dt / 1.5);
    }
    view.elev = ease(view.elev, view.elevTo, 6, dt);
    const open = flight.busy || apart ? 0.34 : shown.spare[0] + shown.spare[1] > 0 ? 0.16 : 0;
    now.open = calm ? open * 0.7 : ease(now.open, open, open > now.open ? 1.6 : 1.1, dt);
    if (Math.abs(now.turn - turnSeen) > 0.01) { stale = 7; turnSeen = now.turn; }
    // One stack a frame is enough
    for (let i = 0; i < 3; i++) {
      const slot = (beat + i) % 3;
      if (!(stale & (1 << slot))) continue;
      stale &= ~(1 << slot);
      if (stacks[slot].fade > 0) { shine(slot); if (!calm) break; }
    }
    beat++;
    draw();
    panel.set({ a: want.a, b: want.b, p: want.p, apart, next: LIMITS[limit], busy: moving() });
    panel.read(figures(want.a, want.b, want.p), free);
    panel.dim(free ? 1 : 0);
  });

  let entered = false;
  const keys = (e: KeyboardEvent) => { entered = e.key === 'Enter' || e.key === ' '; };
  const pointer = () => { entered = false; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerdown', pointer);

  return {
    drag(dx, dy) {
      begin();
      now.turn += dx * 0.006;
      now.turnSpeed = clamp(dx * 0.08, -1.2, 1.2);
      view.elevTo = clamp(view.elevTo + dy * 0.0022, -0.14, 0.55);
    },
    tap(x, y) {
      if (!free) { begin(); return; }
      if (!entered) { touch(x, y); return; }
      // From the keyboard: along the front of the cube, from the top corner down
      const n = shown.c, i = (keyed++ * 5) % (n * n);
      if (apart || flight.busy) say(verdict(shown)); else choose([n - 1 - (i % n), n - 1 - Math.floor(i / n), shown.depth - 1]);
    },
    dispose() {
      clearTimeout(timer);
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerdown', pointer);
      worker?.terminate();
      panel.dispose();
      flight.dispose();
      for (const s of [sunScene, roomScene]) s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      for (const t of [cells, large?.cells, insideTexture, sunTarget, roomTarget]) t?.dispose();
      stage.dispose();
    },
  };
}
