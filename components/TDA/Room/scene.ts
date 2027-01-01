import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { dice, plant, ringChain, type Cloud } from '@/lib/tda/clouds';
import { countAt, growGarden, OUTSIDE, poolsAt, raftSizes, triangleAt, type Garden, type Place } from '@/lib/tda/lilies';
import { createPanel } from './panel';
import {
  BEAD_FRAGMENT, BEAD_VERTEX, BED_FRAGMENT, CARP_FRAGMENT, CARP_VERTEX, FACE_FRAGMENT, FIELD_FRAGMENT, FIELD_VERTEX, FLOWER_FRAGMENT, FLOWER_VERTEX, LEAF_BAKE, LEAF_FRAGMENT, LEAF_VERTEX,
  NET_FRAGMENT, NET_VERTEX, NOISE_FRAGMENT, PEBBLE_FRAGMENT, PLAIN_VERTEX, POOL_FRAGMENT, POOL_VERTEX, RANK_FRAGMENT, RANK_VERTEX, WATER_VERTEX, WEED_FRAGMENT,
} from './shaders';
import { carpShape, copies, flowerShape, leafShape } from './shapes';
import { aboutCloud, counts, FULL, INVITE, LONG, MOVED, NOISE, planted, tellPool, tellRaft, TIMES } from './words';

const FOV = 30;
const PITCH = (66 * Math.PI) / 180;
/**
 * Which garden each cloud gives. Any seed does for the mathematics. For the rings these were picked because the great pools open one after
 * another; for the spiral and for chance, because their longest bar is as long as it is in the middle one of 800 such gardens.
 */
const SEEDS: Record<Cloud, [wide: number, tall: number]> = { rings: [4371, 2733], ring: [861, 1872], eight: [2426, 1231], spiral: [629, 684], chance: [56, 713] };
const USUAL_NOISE = 0.35;
const MOST = 190;
const BUD = 0.045;
const FLOWERS = 40;
const CARP = 9;
const BEADS = 4;
/** Root and tip of the petals: crimson, ivory, rose, gold, violet, coral, and the closed buds */
const INKS = [
  [0.62, 0.030, 0.085], [0.50, 0.006, 0.040], [0.88, 0.84, 0.55], [0.93, 0.90, 0.82], [0.92, 0.66, 0.62], [0.88, 0.22, 0.36], [0.92, 0.72, 0.22], [0.95, 0.62, 0.16],
  [0.70, 0.66, 0.86], [0.36, 0.25, 0.78], [0.92, 0.50, 0.34], [0.90, 0.24, 0.13], [0.52, 0.30, 0.16], [0.80, 0.15, 0.22],
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A number from 0 to 1 that belongs to a place, so that it stays when others come or go */
const own = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.45, threshold: 1.25 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = FOV;

  // ---- pictures that are made once
  const half = { type: THREE.HalfFloatType, depthBuffer: false } as const;
  const tiled = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter } as const;
  const noise = new THREE.WebGLRenderTarget(512, 512, { ...half, ...tiled, anisotropy: 4 });
  const leaves = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const pebbles = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, ...tiled, anisotropy: 4 });
  const weed = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: false, ...tiled, anisotropy: 4 });
  const fine = small ? 768 : 1024;
  const net = new THREE.WebGLRenderTarget(fine, fine, { ...half, ...tiled });
  const field = new THREE.WebGLRenderTarget(4, 4, half);
  const ranks = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const flat = new THREE.Camera();
  const paint = (from: THREE.Scene, onto: THREE.WebGLRenderTarget) => {
    renderer.setRenderTarget(onto);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(from, flat);
    renderer.setRenderTarget(null);
  };
  const square = new THREE.PlaneGeometry(2, 2);
  for (const [fragmentShader, onto] of [[NOISE_FRAGMENT, noise], [LEAF_BAKE, leaves], [PEBBLE_FRAGMENT, pebbles], [WEED_FRAGMENT, weed]] as const) {
    const material = new THREE.ShaderMaterial({ vertexShader: PLAIN_VERTEX, fragmentShader, depthTest: false });
    const once = new THREE.Scene();
    const mesh = new THREE.Mesh(square, material);
    mesh.frustumCulled = false;
    once.add(mesh);
    paint(once, onto);
    material.dispose();
  }

  const shared = {
    uTime: { value: 20 }, uMap: { value: new THREE.Vector4(0, 0, 8, 5) }, uField: { value: field.texture }, uNoise: { value: noise.texture }, uNet: { value: net.texture }, uPebbles: { value: pebbles.texture }, uWeed: { value: weed.texture },
    uRanks: { value: ranks.texture }, uLeaves: { value: leaves.texture }, uScreen: { value: new THREE.Vector2(1, 1) }, uSize: { value: BUD }, uClear: { value: calm ? 0 : 1 },
    uRings: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uInk: { value: INKS.map((c) => new THREE.Vector3(...(c as [number, number, number]))) },
  };

  // ---- the scenes: two maps from straight above, the net of light, and the pond itself
  const [mapField, mapRanks, mapNet] = [new THREE.Scene(), new THREE.Scene(), new THREE.Scene()];
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const most = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
  const put = (to: THREE.Scene, geometry: THREE.BufferGeometry, options: THREE.ShaderMaterialParameters, order = 0) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: shared, side: THREE.DoubleSide, ...options }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    to.add(mesh);
    return mesh;
  };
  // Everything in the pond counts as transparent for three.js, so that it is drawn in the order given here
  const solid = { transparent: true, blending: THREE.NoBlending } as const;

  const leaf = copies(leafShape(), MOST, { iSpot: 4, iLook: 4 });
  put(scene, leaf.geometry, { vertexShader: LEAF_VERTEX, fragmentShader: LEAF_FRAGMENT, ...solid }, 0);
  const disc = new THREE.InstancedBufferGeometry();
  disc.index = square.index;
  disc.setAttribute('position', square.getAttribute('position'));
  disc.setAttribute('iSpot', leaf.sets.iSpot);
  disc.setAttribute('iLook', leaf.sets.iLook);
  put(mapRanks, disc, { vertexShader: RANK_VERTEX, fragmentShader: RANK_FRAGMENT });
  put(mapField, disc, { vertexShader: FIELD_VERTEX, fragmentShader: FIELD_FRAGMENT, ...most });

  const region = new THREE.BufferGeometry();
  const corners = new THREE.BufferAttribute(new Float32Array(MOST * 2 * 9), 3).setUsage(THREE.DynamicDrawUsage);
  const litUp = new THREE.BufferAttribute(new Float32Array(MOST * 2 * 6), 2).setUsage(THREE.DynamicDrawUsage);
  region.setAttribute('position', corners);
  region.setAttribute('aLit', litUp);
  put(mapField, region, { vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT, ...most });

  const bloom = copies(flowerShape(true), FLOWERS, { iPlace: 4, iState: 4 });
  const bud = copies(flowerShape(false), MOST, { iPlace: 4, iState: 4 });
  for (const g of [bloom.geometry, bud.geometry]) {
    put(scene, g, { vertexShader: FLOWER_VERTEX, fragmentShader: FLOWER_FRAGMENT, ...solid }, 1);
    put(mapField, g, { vertexShader: FLOWER_VERTEX, fragmentShader: FLOWER_FRAGMENT, defines: { SHADOW: 1 }, ...most });
  }

  const bead = copies(square, MOST * BEADS, { iBead: 4, iOff: 2 });
  put(scene, bead.geometry, { vertexShader: BEAD_VERTEX, fragmentShader: BEAD_FRAGMENT, ...over }, 2);

  const sheet = new THREE.PlaneGeometry(60, 60);
  const water = (fragmentShader: string, layer: number, order: number, options: THREE.ShaderMaterialParameters) => put(scene, sheet, { vertexShader: WATER_VERTEX, fragmentShader, uniforms: { ...shared, uLayer: { value: layer } }, ...options }, order);
  water(BED_FRAGMENT, 0.99, 3, { ...solid, depthWrite: false });
  const carp = copies(carpShape(), CARP, { iFish: 4, iSwim: 4 });
  const fish = { vertexShader: CARP_VERTEX, fragmentShader: CARP_FRAGMENT, transparent: true } as const;
  put(scene, carp.geometry, { ...fish, defines: { SHADOW: 1 }, depthWrite: false }, 4);
  put(scene, carp.geometry, fish, 5);
  water(FACE_FRAGMENT, 0.955, 6, over);

  put(mapNet, new THREE.PlaneGeometry(2, 2, small ? 200 : 280, small ? 200 : 280), { vertexShader: NET_VERTEX, fragmentShader: NET_FRAGMENT, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });

  // ---- the garden and what is known about it
  let cloud: Cloud = 'rings';
  let shaken = USUAL_NOISE;
  let points: Place[] = [];
  let garden: Garden = growGarden([]);
  let label = new Int32Array(0);
  let light = new Float32Array(0);
  let glow = new Float32Array(0);
  let labelled = -1;
  let top = 1;
  let chosen = -1;
  const looks: [number, number, number, number, number, number][] = [];   // age, turn, rim, its own number, kind, place in the pile
  const flowers = new Map<string, { x: number; z: number; tint: number; size: number; at: number; grown: number }>();

  const lookOf = (i: number) => {
    while (looks.length <= i) {
      const next = dice(1000 + looks.length * 77);
      const pick = next();
      const kind = pick < 0.34 ? 0 : pick < 0.48 ? 3 : pick < 0.74 ? 1 : 2;
      const old = next();
      const age = old < 0.13 ? 0.10 + 0.18 * next() : old > 0.93 ? 0.95 + 0.05 * next() : 0.34 + 0.52 * next();
      looks.push([kind === 1 ? Math.max(0.42, age) : age, next() * 2 * Math.PI, kind === 0 || kind === 3 ? 0.105 + 0.16 * next() ** 1.5 : kind === 1 ? 0.06 : 0.02, next(), kind, next()]);
    }
    return looks[i];
  };

  /** Works everything out again for the buds as they now lie */
  const learn = () => {
    const old = { garden, light };
    garden = growGarden(points);
    const n = garden.triangles.length;
    label = new Int32Array(n);
    light = Float32Array.from(garden.triangles, ({ corners: c }) => {
      const t = triangleAt(old.garden, (points[c[0]][0] + points[c[1]][0] + points[c[2]][0]) / 3, (points[c[0]][1] + points[c[1]][1] + points[c[2]][1]) / 3);
      return t === OUTSIDE ? 0 : old.light[t];
    });
    glow = new Float32Array(n);
    labelled = -1;
    chosen = -1;

    const pile = points.map((_, i) => i).sort((i, j) => lookOf(j)[5] - lookOf(i)[5]);
    pile.forEach((i, k) => {
      const [age, turn, rim, seed, kind] = lookOf(i);
      const rank = points.length - 1 - k;
      leaf.sets.iSpot.array.set([points[i][0], points[i][1], rank, kind], k * 4);
      leaf.sets.iLook.array.set([age, turn, rim, seed], k * 4);
      for (let b = 0; b < BEADS; b++) {
        const [a, far, big] = [own(seed, b) * 2 * Math.PI, 0.12 + 0.55 * own(seed + 3, b), own(seed + 5, b)];
        const has = kind === 1 ? 1 : big > 0.66 ? 0.75 : 0;
        bead.sets.iBead.array.set([points[i][0], points[i][1], rank, has * (0.012 + 0.030 * big * big * big)], (k * BEADS + b) * 4);
        bead.sets.iOff.array.set([Math.cos(a) * far, Math.sin(a) * far], (k * BEADS + b) * 2);
      }
    });
    leaf.geometry.instanceCount = disc.instanceCount = points.length;
    bead.geometry.instanceCount = points.length * BEADS;
    for (const a of [...Object.values(leaf.sets), ...Object.values(bead.sets)]) a.needsUpdate = true;

    garden.triangles.forEach(({ corners: c }, t) => c.forEach((i, k) => corners.setXYZ(t * 3 + k, points[i][0], points[i][1], 0)));
    corners.needsUpdate = true;
    region.setDrawRange(0, n * 3);

    // Flowers stand where two pads have joined, in the colour of a great pool beside them
    const seen = new Set<string>();
    const first = poolsAt(garden, restAt());
    const placed: Place[] = [];
    for (const { a, b, at, sides } of garden.edges) {
      if (at > 0.36) break;
      const [p, q] = [points[a], points[b]];
      if (own(p[0] + q[0], p[1] + q[1]) > 0.30 || placed.length >= FLOWERS - 8) continue;
      const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (placed.some(([u, v]) => Math.hypot(u - x, v - z) < 0.80)) continue;
      placed.push([x, z]);
      const beside = sides.map((s) => (s === OUTSIDE ? OUTSIDE : first[s])).filter((l) => l >= 0 && isLong(l));
      const key = `${a}-${b}`;
      const tint = beside.length ? Math.min(...beside) % 6 : own(x, z) < 0.5 ? 1 : 2;
      const before = flowers.get(key);
      flowers.set(key, { x, z, tint, size: 0.14 + 0.08 * own(z, x), at, grown: before?.grown ?? 0 });
      seen.add(key);
    }
    for (const key of flowers.keys()) if (!seen.has(key)) flowers.delete(key);
    top = Math.max(1, ...garden.pools.slice(0, 12).map((p) => p.death)) * 1.05;
    panel.garden(garden, top);
  };
  const isLong = (pool: number) => garden.pools[pool].death - garden.pools[pool].birth > LONG;
  /** The smallest pads at which as many as possible of the long-lived pools are open */
  const restAt = () => {
    const long = garden.pools.filter((_, i) => isLong(i));
    if (!long.length || cloud === 'spiral') return 0.35;
    // Two rings can trap one more pool between them when the pads are large. It does not count here.
    const starts = long.map((p) => p.birth).filter((b, _, all) => b < Math.min(...all) + 0.25);
    const open = (r: number) => long.filter((p) => p.birth <= r && r < p.death).length;
    const best = Math.max(...starts.map(open));
    return Math.min(...starts.filter((r) => open(r) === best)) + 0.017;
  };

  // ---- the view
  const high = { x: 0, z: 0, far: 20 };
  const near = { x: 0, z: 0, far: 7 };
  const view = { ...high };
  const setCamera = () => {
    camera.position.set(view.x, view.far * Math.sin(PITCH), view.z + view.far * Math.cos(PITCH));
    camera.up.set(0, 1, 0);
    camera.lookAt(view.x, 0, view.z);
    camera.near = 1;
    camera.far = 200;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector2();
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const under = (px: number, py: number): Place => {
    spot.set((px / size.w) * 2 - 1, 1 - (py / size.h) * 2);
    ray.setFromCamera(spot, camera);
    const p = ray.ray.intersectPlane(level, new THREE.Vector3());
    return p ? [p.x, p.z] : [99, 99];
  };
  const measure = () => {
    const slope = 2 * Math.tan((FOV * Math.PI) / 360);
    const shape = size.w / size.h;
    const [wide, tall] = small ? [7.9, 7.1] : [12.9, 5.5];
    const [above, below] = small ? [232, 272] : [size.h * 0.235, 168];
    const band = Math.max(0.3, 1 - (above + below) / size.h);
    high.far = Math.max(wide / (slope * shape), (tall * Math.sin(PITCH)) / (slope * band));
    // The garden’s middle goes to the middle of the band that the words leave free
    const middle = (above + (size.h - below)) / 2 / size.h;
    high.z = -((middle - 0.5) * slope * high.far) / Math.sin(PITCH) + (small ? 0 : 0.12);
    const [first, second] = ringChain(small);
    const t = first[2] / (first[2] + second[2]);
    near.x = mix(first[0], second[0], t) + (small ? 0 : 0.35);
    near.z = mix(first[1], second[1], t) - 0.25;
    near.far = (small ? 2.5 : 4.3) / (slope * shape);
  };
  /** The maps cover what the camera sees, and a little more */
  const cover = () => {
    const seen = [[0, 0], [size.w, 0], [0, size.h], [size.w, size.h]].map(([x, y]) => under(x, y));
    const [xs, zs] = [seen.map((p) => p[0]), seen.map((p) => p[1])];
    const [l, r, t, b] = [Math.min(...xs) - 0.9, Math.max(...xs) + 0.5, Math.min(...zs) - 0.9, Math.max(...zs) + 0.5];
    shared.uMap.value.set((l + r) / 2, (t + b) / 2, (r - l) / 2, (b - t) / 2);
  };

  // ---- what happens
  let clock = 0;
  let free = calm;
  let r = BUD;
  let goal = BUD;
  let reached = 0;
  const rings = shared.uRings.value;
  let turnOfRing = 0;
  const ripple = (x: number, z: number, strong: number) => { if (!calm) rings[turnOfRing++ % rings.length].set(x, z, 0, strong); };
  const waterInk = new Map<number, number>();    // for each great pool how far its flower has opened

  const replant = () => {
    points = plant(cloud, { noise: shaken, seed: SEEDS[cloud][small ? 1 : 0], tall: small });
    learn();
  };
  const begin = () => {
    if (free) return;
    free = true;
    goal = restAt();
    reached = Infinity;
    panel.show();
  };
  const home = () => {
    cloud = 'rings';
    shaken = USUAL_NOISE;
    replant();
    goal = restAt();
    panel.set(cloud, shaken);
  };
  const pick = (pool: number, again: boolean) => {
    chosen = pool;
    const p = garden.pools[pool];
    if (r < p.birth || r >= p.death) goal = mix(p.birth, p.death, 0.3);
    say(tellPool(p, again));
  };
  const panel = createPanel(container, small, {
    size(to) { begin(); goal = r = to; say(INVITE); },
    noise(to) { begin(); shaken = to; replant(); say(NOISE); },
    cloud(kind) {
      begin();
      cloud = kind;
      replant();
      goal = restAt();
      if (!calm) r = BUD;
      panel.set(cloud, shaken);
      say(aboutCloud(kind));
    },
    bar(pool) { begin(); pick(pool, false); },
  });
  panel.set(cloud, shaken);
  replant();
  if (calm) { goal = r = restAt(); reached = Infinity; panel.show(); }

  /** How large the pads are in the opening */
  const PLAN: [number, number][] = (() => {
    const births = garden.pools.filter((_, i) => isLong(i)).map((p) => p.birth);
    const [one, all] = [Math.min(...births), restAt()];
    return [[0, BUD], [TIMES.grow + 0.3, BUD], [TIMES.chance - 0.5, 0.235], [TIMES.great, one - 0.002], [TIMES.great + 5.3, all], [TIMES.close + 0.4, all], [TIMES.record + 2.2, garden.pools[0].death + 0.02], [TIMES.back + 0.2, garden.pools[0].death + 0.02], [TIMES.over - 2, all]];
  })();
  const planned = (t: number) => {
    const k = PLAN.findIndex(([at]) => at > t);
    if (k < 0) return PLAN[PLAN.length - 1][1];
    // The first picture can come a moment before the clock starts
    const [[a, x], [b, y]] = [PLAN[Math.max(k, 1) - 1], PLAN[Math.max(k, 1)]];
    const u = Math.max(0, (t - a) / (b - a));
    // Long runs ease in and out; the slow run through the great pools’ births is even
    return mix(x, y, Math.abs(y - x) > 0.3 ? smooth(u) : u);
  };

  let told = { rafts: 0, pools: 0 };
  const happen = (dt: number) => {
    const before = r;
    if (!free) {
      r = goal = planned(clock);
      reached = Math.max(reached, r);
      if (clock > TIMES.chance - 3) panel.record();
      if (clock > TIMES.over) { free = true; reached = Infinity; panel.show(); }
    } else if (calm) r = goal;
    else r += (goal - r) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(goal - r) < 2e-4) r = goal;
    shared.uSize.value = r;

    // Pads that touch send a small ring over the water
    if (!calm && r > before && r - before < 0.1 && r < 0.5) for (const e of garden.edges) if (e.at > before && e.at <= r) ripple((points[e.a][0] + points[e.b][0]) / 2, (points[e.a][1] + points[e.b][1]) / 2, 0.07);
    for (const ring of rings) { ring.z += dt; if (ring.z > 5) ring.w = 0; }

    const changed = labelled !== r;
    if (changed) {
      const was = labelled < 0 ? null : label.slice();
      poolsAt(garden, r, label);
      labelled = r;
      // A triangle that the leaves give back takes the light of the water it opens on to
      // A small pool gives one flash as it opens
      if (was && !calm && r > before) garden.triangles.forEach((_, i) => { if (was[i] === OUTSIDE && label[i] >= 0 && !isLong(label[i])) glow[i] = 4; });
      if (was) garden.triangles.forEach((t, i) => { if (was[i] === -2 && label[i] !== -2) { const from = t.beside.find((j) => j !== OUTSIDE && was[j] !== -2); light[i] = from === undefined ? 0 : light[from]; } });
      told = countAt(garden, r);
    }
    for (let t = 0; t < label.length; t++) {
      const l = label[t];
      const want = l >= 0 ? 1 : 0;
      const rate = calm ? 1 : Math.min(1, dt * (want ? 2.1 : 3.4));
      light[t] += (want - light[t]) * rate;
      glow[t] += ((l >= 0 && l === chosen ? 1 : 0) - glow[t]) * (calm ? 1 : Math.min(1, dt * (glow[t] > 1 ? 1.6 : 5)));
      for (let k = 0; k < 3; k++) litUp.setXY(t * 3 + k, light[t], glow[t]);
    }
    litUp.needsUpdate = true;
  };

  const flourish = (dt: number) => {
    let n = 0;
    const set = (x: number, z: number, big: number, open: number, turn: number, tint: number) => {
      if (big < 0.004 || n >= FLOWERS) return;
      bloom.sets.iPlace.array.set([x, 0.01, z, big], n * 4);
      bloom.sets.iState.array.set([open, turn, n, tint], n * 4);
      n++;
    };
    const ease = (now: number, want: number, rate: number) => (calm ? want : now + (want - now) * Math.min(1, dt * rate));
    // In each great pool one flower, off to one side, and smaller as the pool closes
    for (let k = 0; k < 6; k++) {
      const p = garden.pools[k];
      const open = p && isLong(k) && p.birth <= r && r < p.death;
      const grown = ease(waterInk.get(k) ?? 0, open ? 1 : 0, open ? 0.75 : 3.5);
      waterInk.set(k, grown);
      if (!p || !open) continue;
      const room = p.death - r;
      const turn = k * 2.4 + 2.2;
      // On a phone the smallest pools give theirs more of the water, or it would hardly be seen
      const tiny = small && k >= 4;
      const big = Math.min([0.50, 0.44, 0.38, 0.30, tiny ? 0.34 : 0.25, 0.22][k], room * (tiny ? 0.74 : 0.44));
      const aside = tiny ? 0.5 : 1;
      set(p.spot[0] + Math.cos(turn) * room * 0.50 * aside, p.spot[1] + Math.sin(turn) * room * 0.40 * aside, big * (0.25 + 0.75 * smooth(grown * 1.6)), 0.06 + 0.88 * smooth(grown * 1.25 - 0.25), k * 1.9, k);
    }
    for (const f of flowers.values()) {
      f.grown = ease(f.grown, r >= f.at + 0.01 ? 1 : 0, r >= f.at ? 0.6 : 4);
      set(f.x, f.z, f.size * smooth(f.grown * 1.5), 0.05 + (0.60 + 0.34 * own(f.x, 2)) * smooth(f.grown * 1.3 - 0.3) + (calm ? 0 : 0.01 * Math.sin(clock * 0.5 + f.x)), f.x * 3 + f.z, f.tint);
    }
    bloom.geometry.instanceCount = n;
    const left = 1 - smooth((r - 0.10) / 0.12);
    bud.geometry.instanceCount = left > 0.01 ? points.length : 0;
    points.forEach(([x, z], i) => {
      const [, turn, , seed] = lookOf(i);
      bud.sets.iPlace.array.set([x, 0.006, z, (0.33 + 0.06 * seed) * left], i * 4);
      bud.sets.iState.array.set([0.02 + 0.08 * seed, turn, Math.min(i, 150) + 40, 2], i * 4);
    });
    for (const a of [...Object.values(bloom.sets), ...Object.values(bud.sets)]) a.needsUpdate = true;
  };

  /** Carp: some keep to the great pools, and two roam the rest of the pond, deep down */
  const KINDS = [0.3, 1.7, 2.2, 3.5, 0.8, 4.4, 1.2];
  const swimmers = [0, 0, 1, 2, 3, 4, 5].map((pool, k) => ({ pool, angle: pool * 2.4 + 2.2 + (k ? 2.6 : 4.2), stroke: k * 1.7, seen: 0, kind: KINDS[k], long: [0.98, 0.84, 0.88, 0.76, 0.60, 0.48, 0.44][k], way: k % 2 ? 1 : -1 }));
  let roam = 0;
  const swim = (dt: number) => {
    let n = 0;
    const set = (x: number, z: number, heading: number, long: number, stroke: number, bend: number, kind: number, seen: number) => {
      carp.sets.iFish.array.set([x, z, heading, long], n * 4);
      carp.sets.iSwim.array.set([stroke, bend, kind, seen], n * 4);
      n++;
    };
    const go = calm ? 0 : dt;
    for (const s of swimmers) {
      const p = garden.pools[s.pool];
      const room = p ? p.death - r : 0;
      const open = p && isLong(s.pool) && p.birth <= r && room > 0.12;
      s.seen = calm ? +!!open : s.seen + ((open ? 1 : 0) - s.seen) * Math.min(1, dt * (open ? 0.9 : 5));
      if (!p || s.seen < 0.01 || room <= 0) continue;
      // It stays inside the largest disc of open water, whose middle is where the pool will close
      const long = Math.min(s.long, room * 0.92);
      const round = Math.max(0.05, (room - long * 0.14) * (0.60 + 0.07 * Math.sin(s.angle * 0.5 + s.pool)));
      const speed = (0.30 + 0.08 * Math.sin(clock * 0.4 + s.stroke * 0.05)) * Math.min(1, long + 0.2);
      s.angle += (go * speed * s.way) / round;
      s.stroke += go * (3.0 + speed * 7);
      const [x, z] = [p.spot[0] + Math.cos(s.angle) * round, p.spot[1] + Math.sin(s.angle) * round];
      // It looks along −z at heading 0
      const heading = Math.atan2(Math.sin(s.angle) * s.way, -Math.cos(s.angle) * s.way);
      set(x, z, heading, long, s.stroke, clamp((long / round) * 0.42, 0, 0.75) * s.way, s.kind, s.seen);
    }
    roam += go * 0.085;
    for (let k = 0; k < 2; k++) {
      const a = roam * (k ? -0.9 : 1) + (k ? 2.55 : 1.1);
      // One goes round the garden, and the other through the middle of it, where the opening begins
      const at = (b: number): Place => (k ? [Math.cos(b) * (small ? 2.6 : 3.9) - 0.2, 1.5 * Math.sin(2 * b) + 0.3] : [Math.cos(b) * (small ? 2.9 : 5.6) + 0.5 * Math.sin(3 * b), Math.sin(b) * (small ? 3.6 : 2.6) + 0.4 * Math.cos(2 * b)]);
      const [p, q] = [at(a), at(a + (k ? -0.01 : 0.01))];
      set(p[0], p[1], Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])), 0.85 - 0.15 * k, clock * 4.2 + k * 2, 0, k ? 0.3 : 1.4, mix(0.8, 1, shared.uClear.value));
    }
    carp.geometry.instanceCount = n;
    for (const a of Object.values(carp.sets)) a.needsUpdate = true;
  };

  const look = (dt: number) => {
    const t = free ? 1 : smooth((clock - TIMES.chance + 2.5) / (TIMES.great - TIMES.chance + 4));
    const want = { far: near.far * (high.far / near.far) ** t, x: 0, z: 0 };
    const shift = (want.far - near.far) / (high.far - near.far);
    want.x = mix(near.x, high.x, shift);
    want.z = mix(near.z, high.z, shift);
    if (!calm) {
      want.x += 0.05 * Math.sin(clock * 0.13) * (want.far / high.far);
      want.far *= 1 + 0.008 * Math.sin(clock * 0.1);
      if (!free) want.far *= 1 - 0.05 * smooth(clock / 9) * (1 - t);
    }
    const f = calm || !free ? 1 : 1 - Math.exp(-dt * 2.4);
    for (const k of ['x', 'z', 'far'] as const) view[k] += (want[k] - view[k]) * f;
    shared.uClear.value = calm || free ? 0 : 1 - smooth((clock - TIMES.chance + 3) / 7);
    setCamera();
    cover();
  };

  stage.run((dt, time) => {
    clock = calm ? 0 : time;
    shared.uTime.value = 20 + clock;
    happen(dt);
    flourish(dt);
    swim(dt);
    look(dt);
    paint(mapNet, net);
    paint(mapField, field);
    paint(mapRanks, ranks);
    panel.draw(r, reached, chosen);
    panel.read(r, counts(told.rafts, told.pools));
  }, () => {
    measure();
    const dense = small ? 1.3 : 1.25;
    const [w, h] = [Math.min(2048, Math.ceil(size.w * dense)), Math.min(2048, Math.ceil(size.h * dense))];
    field.setSize(w, h);
    ranks.setSize(Math.min(2560, Math.ceil(w * 1.3)), Math.min(2560, Math.ceil(h * 1.3)));
    shared.uScreen.value.set(size.w, size.h).multiplyScalar(stage.rows / size.h);
  });

  // ---- the visitor
  let held = -1;
  let entered = false;
  const nearest = (px: number, py: number): number => {
    const [x, z] = under(px, py);
    const reach = ((small ? 20 : 15) / size.h) * 2 * Math.tan((FOV * Math.PI) / 360) * view.far;
    let best = -1;
    let d = Math.min(reach, Math.max(r * 0.55, 0.12));
    points.forEach((p, i) => { const far = Math.hypot(p[0] - x, p[1] - z); if (far < d) { d = far; best = i; } });
    return best;
  };
  const press = (e: PointerEvent) => {
    const box = container.getBoundingClientRect();
    held = free ? nearest(e.clientX - box.left, e.clientY - box.top) : -1;
  };
  const release = () => { held = -1; };
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.key === 'Escape') { begin(); home(); say(INVITE); }
  };
  container.addEventListener('pointerdown', press);
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);
  container.addEventListener('keydown', keys);

  const add = (x: number, z: number) => {
    if (points.length >= MOST - 1) { say(FULL); return; }
    points = [...points, [x, z]];
    learn();
    ripple(x, z, 0.22);
    const now = countAt(garden, r);
    say(planted(now.rafts, now.pools));
  };

  return {
    drag(dx, dy, at) {
      begin();
      if (at && held >= 0) {
        const [x, z] = under(at.x, at.y);
        points = points.map((p, i) => (i === held ? [x, z] : p));
        learn();
        say(MOVED);
        return;
      }
      say(INVITE);
      // Arrow keys come as drags that turn a picture, so right is −dx
      goal = clamp(goal + (at ? (dx / size.w) * (small ? 1.1 : 1.6) : ((-dx + 1.5 * dy) / 30) * 0.015), BUD, top);
    },
    tap(px, py) {
      const early = !free;
      begin();
      if (entered) {
        entered = false;
        if (!garden.pools.length) return;
        const open = garden.pools.length;
        pick((chosen + 1) % Math.min(open, 12), false);
        return;
      }
      if (early) { say(INVITE); return; }
      const [x, z] = under(px, py);
      const on = points.findIndex((p) => Math.hypot(p[0] - x, p[1] - z) <= r);
      if (on >= 0) { chosen = -1; say(tellRaft(raftSizes(garden, r)[on], points.length)); return; }
      const t = triangleAt(garden, x, z);
      const pool = t === OUTSIDE ? OUTSIDE : label[t];
      if (pool >= 0 && pool !== chosen) { pick(pool, true); ripple(x, z, 0.12); return; }
      add(x, z);
    },
    hover(at) {
      container.style.cursor = at && free && nearest(at.x, at.y) >= 0 ? 'move' : '';
    },
    dispose() {
      container.removeEventListener('pointerdown', press);
      container.removeEventListener('pointerup', release);
      container.removeEventListener('pointercancel', release);
      container.removeEventListener('keydown', keys);
      container.style.cursor = '';
      panel.dispose();
      for (const t of [noise, leaves, pebbles, weed, net, field, ranks]) t.dispose();
      for (const s of [mapField, mapRanks, mapNet]) s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      square.dispose();
      stage.dispose();
    },
  };
}
