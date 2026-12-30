import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { COLS, FINE, ROWS } from '@/lib/economic-geography/night-country';
import { GLOW, type Ask, type Land, type State } from './country.worker';
import {
  CLOUD_FRAGMENT, CLOUD_VERTEX, HAZE_FRAGMENT, HAZE_VERTEX, HOUSE_FRAGMENT, HOUSE_VERTEX, LAND_FRAGMENT, LAND_VERTEX, LIGHT_FRAGMENT, LIGHT_VERTEX,
  MIST_FRAGMENT, MIST_VERTEX, POOL_FRAGMENT, POOL_VERTEX, RING_FRAGMENT, RING_VERTEX, ROAD_FRAGMENT, ROAD_VERTEX, SEA_FRAGMENT, SEA_VERTEX, SKY_FRAGMENT, STREET_VERTEX,
  TREE_FRAGMENT, TREE_VERTEX,
} from './shaders';

const SIZE = COLS * ROWS;
/** Transport costs per cell, from dear to cheap. Towns hold on to their workers, so smaller steps would change little. */
const COSTS = [0.5, 0.33, 0.2, 0.11];
/** The cost the opening begins with, which keeps the country even, and the one it ends with */
const DEAREST = 1;
const SETTLED = 2;
/** Seconds between two pictures of the economy, and how many steps it takes in that time */
const BEAT = 0.3;
const STRIDE = 18;
/** While a town that was moved competes with what is left of it, time runs slowly enough to watch */
const CONTEST = 2;
/** Beats before it begins, for the lights to arrive */
const ARRIVE = 6;
/** When the opening's transport starts to get cheaper, and when it stops */
const FALL: [number, number] = [5.5, 23];
const BEND = 1 / 2400;
const RAD = Math.PI / 180;
/** Streets are laid for this many towns at a time, those nearest to where the camera is or is going */
const SLOTS = 4;
/** Round the village where a flight begins, out to this many cells */
const HOUSES = 2000;
const TREES = 2400;
const PUFFS = 90;
const AROUND = 6;

const FATES: Record<NonNullable<State['fate']>, string> = {
  new: 'Your new town has won. Wages bought more there, and the old one has emptied. Where a town stands can depend on history as well as on the land.',
  old: 'Your new town has withered. Wages bought more in the old place, so the workers went back.',
  neither: 'Split in two, neither half could keep its workers. They have left for other towns.',
  both: 'Both towns live on for now. Each has customers of its own nearby.',
};

interface View { x: number; z: number; far: number; pitch: number; turn: number }

/** Clouds of noise that repeat without a seam, one kind in each colour */
function softNoise(n: number) {
  const out = new Uint8Array(4 * n * n);
  for (let k = 0; k < 4; k++) {
    const sum = new Float32Array(n * n);
    for (let grid = 4, size = 0.5; grid <= 128; grid *= 2, size *= 0.55) {
      const at = Float32Array.from({ length: grid * grid }, Math.random);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const [u, v] = [(x * grid) / n, (y * grid) / n];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [a, b] = [smooth(u - i), smooth(v - j)];
        const [i1, j1] = [(i + 1) % grid, (j + 1) % grid];
        sum[y * n + x] += size * ((at[j * grid + i] * (1 - a) + at[j * grid + i1] * a) * (1 - b) + (at[j1 * grid + i] * (1 - a) + at[j1 * grid + i1] * a) * b);
      }
    }
    // Stretched so that its values fill 0 to 1
    const [low, high] = sum.reduce(([l, h], v) => [Math.min(l, v), Math.max(h, v)], [9, -9]);
    for (let i = 0; i < sum.length; i++) out[4 * i + k] = (255 * (sum[i] - low)) / (high - low);
  }
  return out;
}

/** A house with a pitched roof, a fortieth of a cell long */
function houseShape() {
  const [x, z, wall, top] = [0.0125, 0.0078, 0.0105, 0.0185];
  const corners: number[] = [];
  const face = (...p: number[][]) => { for (let k = 2; k < p.length; k++) corners.push(...p[0], ...p[k - 1], ...p[k]); };
  for (const e of [-1, 1]) {
    face([-x, 0, e * z], [x, 0, e * z], [x, wall, e * z], [-x, wall, e * z]);
    face([e * x, 0, -z], [e * x, 0, z], [e * x, wall, z], [e * x, top, 0], [e * x, wall, -z]);
    // The eaves hang over a little
    face([-x * 1.08, wall * 0.93, e * z * 1.18], [x * 1.08, wall * 0.93, e * z * 1.18], [x * 1.08, top, 0], [-x * 1.08, top, 0]);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  shape.computeVertexNormals();
  // Faces were listed without minding which way they turn, so they are made to look outwards here
  const [p, n] = [shape.getAttribute('position'), shape.getAttribute('normal')];
  for (let i = 0; i < p.count; i += 3) {
    const [cx, cy, cz] = [0, 1, 2].map((k) => (p.array[3 * i + k] + p.array[3 * i + 3 + k] + p.array[3 * i + 6 + k]) / 3);
    if (n.getX(i) * cx + n.getY(i) * (cy - 0.006) + n.getZ(i) * cz < 0) for (let j = i; j < i + 3; j++) n.setXYZ(j, -n.getX(j), -n.getY(j), -n.getZ(j));
  }
  return shape;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.45, threshold: 0.6 }, sharpness: { max: small ? 1.75 : 1.5, min: 0.75 }, samples: 4, glow: 0.25,
  });
  if (!stage) return null;
  const { scene, camera } = stage;
  camera.far = 900;
  const [workers, farmers] = small ? [30000, 16000] : [90000, 34000];

  // ---- sheets the shaders read
  const sheet = (data: THREE.TypedArray, w: number, h: number, format: THREE.PixelFormat, type: THREE.TextureDataType, soft: boolean) => {
    const t = new THREE.DataTexture(data, w, h, format, type);
    t.minFilter = t.magFilter = soft ? THREE.LinearFilter : THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  };
  const cells = sheet(new Float32Array(4 * SIZE), COLS, ROWS, THREE.RGBAFormat, THREE.FloatType, false);
  const bends = sheet(new Float32Array(8 * SIZE), COLS, 2 * ROWS, THREE.RGBAFormat, THREE.FloatType, false);
  const terrain = sheet(new Uint16Array(4 * SIZE * FINE * FINE), COLS * FINE, ROWS * FINE, THREE.RGBAFormat, THREE.HalfFloatType, true);
  terrain.minFilter = THREE.LinearMipmapLinearFilter;
  terrain.generateMipmaps = true;
  terrain.anisotropy = 4;
  const glows = [0, 1].map(() => sheet(new Uint16Array(2 * SIZE * GLOW * GLOW), COLS * GLOW, ROWS * GLOW, THREE.RGFormat, THREE.HalfFloatType, true));
  const speckle = new Uint8Array(4 * 256 * 256);
  for (let i = 0, s = 1; i < speckle.length; i++) { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; speckle[i] = (s ^ (s >>> 13)) >>> 24; }
  const noise = sheet(speckle, 256, 256, THREE.RGBAFormat, THREE.UnsignedByteType, true);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  const cloudy = softNoise(256);
  const soft = sheet(cloudy, 256, 256, THREE.RGBAFormat, THREE.UnsignedByteType, true);
  soft.wrapS = soft.wrapT = THREE.RepeatWrapping;
  soft.minFilter = THREE.LinearMipmapLinearFilter;
  soft.generateMipmaps = true;
  const textures = [cells, bends, terrain, ...glows, noise, soft];

  const uniforms = {
    uEye: { value: new THREE.Vector3() }, uBend: { value: BEND }, uClock: { value: 0 }, uShow: { value: 0 }, uMix: { value: 1 },
    uTerrain: { value: terrain }, uNoise: { value: noise }, uCloud: { value: soft }, uGlowA: { value: glows[0] }, uGlowB: { value: glows[1] },
    uCells: { value: cells }, uBends: { value: bends }, uMoon: { value: new THREE.Vector3(0.34, 0.56, -0.76).normalize() },
    uHorizon: { value: 1 }, uPixels: { value: 1 }, uSharp: { value: 1 }, uFarms: { value: farmers }, uGain: { value: small ? 1.7 : 1 },
    uAspect: { value: 1 }, uLook: { value: new THREE.Matrix3() }, uTan: { value: 1 }, uDip: { value: 0 }, uPixel: { value: 1 },
    uRing: { value: new THREE.Vector3(0, 0, 99) }, uFolds: { value: small ? 2 : 4 },
    uTowns: { value: new THREE.Vector4(-1, -1, -1, -1) }, uLaid: { value: new THREE.Vector4(0, 0, 0, 0) }, uMost: { value: small ? 7000 : 16000 },
  };
  const paint = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthWrite: false, ...more });
  const additive = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
  const over = { ...additive, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const show = <T extends THREE.Object3D>(thing: T, order: number) => {
    thing.renderOrder = order;
    thing.frustumCulled = false;
    scene.add(thing);
    return thing;
  };
  const sky = show(screenFiller(paint(SCREEN_VERTEX, SKY_FRAGMENT, { depthTest: false })), 0);
  sky.visible = false; // until there is a country under it

  const flat = (across: number, down: number, at: (u: number, v: number) => [number, number]) => {
    const g = new THREE.BufferGeometry();
    const points = new Float32Array(3 * (across + 1) * (down + 1));
    const faces = new Uint32Array(6 * across * down);
    for (let j = 0, k = 0; j <= down; j++) for (let i = 0; i <= across; i++, k += 3) points.set(at(i / across, j / down), k);
    for (let j = 0, k = 0; j < down; j++) for (let i = 0; i < across; i++, k += 6) {
      const a = j * (across + 1) + i;
      const b = a + across + 1;
      faces.set([a, b, a + 1, a + 1, b, b + 1], k);
    }
    g.setAttribute('position', new THREE.BufferAttribute(points, 3));
    g.setIndex(new THREE.BufferAttribute(faces, 1));
    return g;
  };
  show(new THREE.Mesh(flat(128, 90, (u, v) => [2 * Math.PI * u, v]), paint(SEA_VERTEX, SEA_FRAGMENT, { side: THREE.DoubleSide, depthTest: false })), 1);
  const folds = uniforms.uFolds.value;
  show(new THREE.Mesh(flat(COLS * folds, ROWS * folds, (u, v) => [u * COLS, v * ROWS]), paint(LAND_VERTEX, LAND_FRAGMENT, {
    side: THREE.DoubleSide, depthWrite: true, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  })), 2);

  const strips = (river: boolean) => {
    const g = new THREE.InstancedBufferGeometry();
    const bits = flat(river ? 1 : small ? 4 : 6, 1, (u, v) => [u, 2 * v - 1]);
    g.setAttribute('position', bits.getAttribute('position'));
    g.setIndex(bits.getIndex());
    g.instanceCount = 0;
    return show(new THREE.Mesh(g, paint(ROAD_VERTEX, ROAD_FRAGMENT, { ...(river ? over : additive), side: THREE.DoubleSide, defines: river ? { RIVER: '' } : {} })), river ? 3 : 4);
  };
  const rivers = strips(true);
  const roads = strips(false);
  const strip = (mesh: typeof roads, ends: Float32Array, busy: Float32Array) => {
    // New buffers for a new country, so the old geometry's are let go first
    mesh.geometry.dispose();
    mesh.geometry.setAttribute('aEnds', new THREE.InstancedBufferAttribute(ends, 4));
    mesh.geometry.setAttribute('aBusy', new THREE.InstancedBufferAttribute(busy, 2));
    mesh.geometry.instanceCount = busy.length / 2;
  };

  const all = workers + farmers;
  const homes = new THREE.BufferAttribute(new Float32Array(3 * all), 3).setUsage(THREE.DynamicDrawUsage);
  const lights = new THREE.BufferGeometry();
  lights.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * all), 3));
  lights.setAttribute('aHome', homes);
  const chance = Float32Array.from({ length: 4 * all }, Math.random);
  lights.setAttribute('aRand', new THREE.BufferAttribute(chance, 4));
  show(new THREE.Points(lights, paint(LIGHT_VERTEX, LIGHT_FRAGMENT, additive)), 7);

  const most = uniforms.uMost.value;
  const lamps = new THREE.BufferAttribute(new Float32Array(4 * SLOTS * most), 4);
  const streets = new THREE.BufferGeometry();
  streets.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * SLOTS * most), 3));
  streets.setAttribute('aLamp', lamps);
  const lampPoints = show(new THREE.Points(streets, paint(STREET_VERTEX, LIGHT_FRAGMENT, additive)), 7);

  /** Many copies of one shape, each with its own numbers */
  const copies = (shape: THREE.BufferGeometry, most: number, attributes: Record<string, number>) => {
    const g = new THREE.InstancedBufferGeometry();
    for (const name of Object.keys(shape.attributes)) g.setAttribute(name, shape.getAttribute(name));
    g.setIndex(shape.getIndex());
    for (const [name, n] of Object.entries(attributes)) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(n * most), n));
    g.instanceCount = 0;
    return g;
  };
  const fill = (g: THREE.InstancedBufferGeometry, name: string, values: ArrayLike<number>) => {
    const a = g.getAttribute(name);
    a.array.set(values);
    a.needsUpdate = true;
    g.instanceCount = values.length / a.itemSize;
  };
  const square = () => flat(1, 1, (u, v) => [2 * u - 1, 2 * v - 1]);
  const houses = copies(houseShape(), HOUSES, { aHouse: 2, aRand: 4 });
  const trees = copies(square(), TREES, { aTree: 4, aWarm: 1 });
  const pools = copies(square(), HOUSES, { aHouse: 2, aRand: 4 });
  const puffs = copies(square(), PUFFS, { aPuff: 4 });
  const solid = { side: THREE.DoubleSide, depthWrite: true };
  const village = [
    show(new THREE.Mesh(houses, paint(HOUSE_VERTEX, HOUSE_FRAGMENT, solid)), 5),
    show(new THREE.Mesh(trees, paint(TREE_VERTEX, TREE_FRAGMENT, { ...solid, alphaToCoverage: true })), 5),
    show(new THREE.Mesh(pools, paint(POOL_VERTEX, POOL_FRAGMENT, { ...additive, side: THREE.DoubleSide })), 5),
    show(new THREE.Mesh(puffs, paint(MIST_VERTEX, MIST_FRAGMENT, { ...over, side: THREE.DoubleSide })), 6),
  ];
  const hazes = copies(square(), 64, { aCell: 1 });
  show(new THREE.Mesh(hazes, paint(HAZE_VERTEX, HAZE_FRAGMENT, { ...additive, side: THREE.DoubleSide, depthTest: false })), 8);
  const clouds = show(new THREE.Mesh(flat(96, 48, (u, v) => [2 * Math.PI * u, v]), paint(CLOUD_VERTEX, CLOUD_FRAGMENT, { ...over, side: THREE.DoubleSide, depthTest: false })), 9);
  show(new THREE.Mesh(flat(24, 24, (u, v) => [2 * u - 1, 2 * v - 1]), paint(RING_VERTEX, RING_FRAGMENT, { ...additive, depthTest: false, side: THREE.DoubleSide })), 10);

  // ---- the economy, which runs in a worker: ask for a beat, get a picture of it back, glide to it
  const worker = new Worker(new URL('./country.worker.ts', import.meta.url), { type: 'module' });
  let land: Land | null = null;
  let state: State | null = null;
  let next: State | null = null;
  let asked = false;
  let seed = 4;
  let raised = false;          // has this country been asked for
  let moving: number | undefined; // the cell where a town is to go
  let watching = false;           // until we know how that went
  let arriving = 0;
  let cost = calm ? COSTS[SETTLED] : DEAREST;
  let level = SETTLED;
  // Streets: which town each slot holds, and how large it was when they were laid
  const laid = Array.from({ length: SLOTS }, () => ({ cell: -1, size: 0 }));
  const lay = (): Partial<Ask> => {
    if (aim.far > 40) return {};
    const { x, z } = aim;
    const off = (c: number) => Math.hypot(spot(c).x - x, spot(c).z - z) - 0.05 * Math.sqrt(state!.sizes[c]);
    const wanted = state!.towns.filter((c) => state!.sizes[c] > 150 && off(c) < 14).sort((a, b) => off(a) - off(b)).slice(0, SLOTS);
    const missing = wanted.find((c) => !laid.some((l) => l.cell === c && state!.sizes[c] < 1.5 * l.size));
    return missing === undefined ? {} : { streets: [missing], lamps: most };
  };
  const ask = () => {
    if (asked || next) return;
    const order: Ask = { steps: calm ? 160 : watching ? (arriving-- > 0 ? 0 : CONTEST) : small ? 12 : STRIDE, cost };
    if (!raised) { order.seed = seed; order.lights = [workers, farmers]; order.steps = calm ? 420 : 1; raised = true; }
    if (moving !== undefined) { order.move = moving; moving = undefined; }
    if (!calm && state) Object.assign(order, lay());
    asked = true;
    worker.postMessage(order);
  };
  worker.onmessage = ({ data }: MessageEvent<State>) => {
    asked = false;
    // The last news from a country that has been left behind is of no use
    if (state || data.land) next = data;
  };

  let traffic = new Float32Array(0);
  const settle = (s: State, clock: number) => {
    const home = homes.array as Float32Array;
    const fresh = s.land;
    if (fresh) {
      land = fresh;
      (terrain.image.data as unknown as Uint16Array).set(fresh.terrain);
      terrain.needsUpdate = true;
      for (let i = 0; i < farmers; i++) home[3 * i] = home[3 * i + 1] = fresh.farms[i];
      const n = fresh.rivers.length / 5;
      const [ends, wide] = [new Float32Array(4 * n), new Float32Array(2 * n)];
      for (let i = 0; i < n; i++) {
        ends.set(fresh.rivers.subarray(5 * i, 5 * i + 4), 4 * i);
        wide[2 * i] = 0.010 * Math.sqrt(Math.sqrt(fresh.rivers[5 * i + 4]) - 3);
      }
      strip(rivers, ends, wide);
      const n2 = fresh.roadFrom.length;
      strip(roads, new Float32Array(4 * n2), new Float32Array(2 * n2));
      traffic = new Float32Array(n2);
      laid.forEach((l) => { l.cell = -1; });
      uniforms.uLaid.value.set(0, 0, 0, 0);
    }
    const [size, bend] = [cells.image.data, bends.image.data] as unknown as [Float32Array, Float32Array];
    for (let c = 0; c < SIZE; c++) {
      size[4 * c] = land!.villages[2 * c];
      size[4 * c + 1] = land!.villages[2 * c + 1];
      size[4 * c + 2] = fresh ? s.sizes[c] : size[4 * c + 3];
      size[4 * c + 3] = s.sizes[c];
    }
    // The roads as they were, then as they are
    bend.set(fresh ? s.bends : bend.subarray(4 * SIZE));
    bend.set(s.bends, 4 * SIZE);
    const [ends, busy] = ['aEnds', 'aBusy'].map((name) => roads.geometry.getAttribute(name) as THREE.InstancedBufferAttribute);
    let used = 0;
    for (let e = 0; e < s.busy.length; e++) {
      const lane = land!.lanes[e];
      if (!lane && Math.max(traffic[e], s.busy[e]) < 0.012) continue;
      ends.setXYZ(used, land!.roadFrom[e], land!.roadTo[e], lane);
      busy.setXY(used++, traffic[e], s.busy[e]);
    }
    roads.geometry.instanceCount = used;
    ends.needsUpdate = busy.needsUpdate = true;
    traffic.set(s.busy);
    for (const { cell, lamps: list } of s.streets ?? []) {
      // In place of the same town's old streets, or of those farthest away
      const far = (c: number) => (c < 0 ? 1e9 : Math.hypot(spot(c).x - aim.x, spot(c).z - aim.z));
      let slot = laid.findIndex((l) => l.cell === cell);
      if (slot < 0) slot = laid.reduce((a, l, i) => (far(l.cell) > far(laid[a].cell) ? i : a), 0);
      laid[slot] = { cell, size: s.sizes[cell] };
      uniforms.uTowns.value.setComponent(slot, cell);
      uniforms.uLaid.value.setComponent(slot, 0);
      (lamps.array as Float32Array).fill(0, 4 * slot * most, 4 * (slot + 1) * most).set(list, 4 * slot * most);
      lamps.needsUpdate = true;
    }
    fill(hazes, 'aCell', s.towns.slice(0, 64));
    glows.reverse();
    (glows[1].image.data as unknown as Uint16Array).set(s.glow);
    if (fresh) (glows[0].image.data as unknown as Uint16Array).set(s.glow);
    uniforms.uGlowA.value = glows[0];
    uniforms.uGlowB.value = glows[1];
    for (let i = 0, k = 3 * farmers; i < workers; i++, k += 3) {
      if (fresh || calm) home[k] = home[k + 1] = s.homes[i];
      else if (home[k + 1] !== s.homes[i]) { home[k] = home[k + 1]; home[k + 1] = s.homes[i]; home[k + 2] = clock + BEAT * Math.random(); }
    }
    homes.needsUpdate = cells.needsUpdate = bends.needsUpdate = glows[0].needsUpdate = glows[1].needsUpdate = true;
    state = s;
    uniforms.uMix.value = calm || fresh ? 1 : 0;
  };

  // ---- words, and the two buttons
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  const dim = (size: string, at: string, most: number) => `radial-gradient(${size} at 50% ${at},rgb(4 5 12/${most}),rgb(4 5 12/${most * 0.9}) 40%,rgb(4 5 12/${most * 0.62}) 62%,rgb(4 5 12/${most * 0.25}) 82%,transparent)`;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(30rem,86vw) 9rem', 'max(8.3rem,calc(7.5svh + 4rem))', 0.7)},${dim('min(24rem,96vw) 7.5rem', 'calc(100% - 4.2rem)', 0.72)}`;
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.5rem;display:flex;flex-direction:column;align-items:center;gap:.35rem;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.8);text-shadow:0 0 6px rgb(4 5 12),0 0 14px rgb(4 5 12);transition:opacity 1.5s;opacity:0';
  const count = document.createElement('div');
  count.style.fontVariantNumeric = 'tabular-nums';
  const pair = document.createElement('div');
  pair.style.cssText = 'display:flex;gap:.6rem';
  const button = (text: string, by: number) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.45rem 1rem;background:rgb(4 5 12/.45);border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.95rem;color:rgb(255 255 255/.78);transition:opacity .4s,color .2s';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => change(by));
    pair.appendChild(b);
    return b;
  };
  const dearer = button('Dearer transport', -1);
  const cheaper = button('Cheaper transport', 1);
  panel.append(count, pair);
  container.append(shade, panel);

  let now = 0;
  let quiet = calm ? Infinity : 48;  // when the country next changes by itself
  let hint = 0;                      // when to say again what you can do
  const words = (line: string, seconds = 11) => { say(line); hint = now + seconds; };
  const change = (by: number) => {
    const to = Math.max(0, Math.min(COSTS.length - 1, level + by));
    quiet = now + 45;
    started = true;
    if (to === level) {
      words(by > 0 ? 'Transport is as cheap as it gets here. A few cities serve the whole country.' : 'Transport is as dear as it gets here. Every small town keeps its own workshops.');
      return;
    }
    level = to;
    // Go up, to see what it does to the whole country
    if (view.far < 60 && leg) { leg += leg % 2; wander(); slow = 2.6; }
    until = Math.max(until, now + 18);
    words(by > 0
      ? 'Cheaper transport lets a city’s workshops sell farther away. Large cities draw workers from small towns, and many of those fade.'
      : 'Dearer transport shelters far-off workshops from big-city rivals. The old towns stay, and new ones start in the gaps between them.');
  };

  // ---- the flight
  const view: View = { x: COLS / 2, z: ROWS / 2, far: 1, pitch: 12 * RAD, turn: 0.35 };
  const pace: View = { x: 0, z: 0, far: 0, pitch: 0, turn: 0 };
  let aim: View = { ...view };
  let slow = 1;           // seconds it takes to get most of the way to where it is headed
  let leg = 0;            // which part of the tour
  let until = 2.8;        // when it ends
  let from: View | null = null; // where the first climb began
  let started = calm;     // is the opening over, or has it been cut short
  let shown = 0;
  let ending = 0;
  let facing = 0; // the way the tour looks: 0 is north, π/2 east
  const middle = { x: COLS / 2, z: ROWS / 2 }; // of the land
  const high = (): View => {
    // On an upright screen the country is seen from its western end, so that its length runs up the picture
    const tall = facing > 0;
    return { x: middle.x - (tall ? 8 : 0), z: middle.z + (tall ? 0 : 5), far: tall ? 112 : Math.max(56, Math.min(84, 112 / camera.aspect)), pitch: (tall ? 34 : 27.5) * RAD, turn: facing + 0.10 };
  };
  let ground = 0; // height of the land that the camera looks at
  const height = (x: number, z: number) => {
    const at = (i: number, j: number) => {
      const k = Math.max(0, Math.min(ROWS * FINE - 1, j)) * COLS * FINE + Math.max(0, Math.min(COLS * FINE - 1, i));
      return Math.max(0, THREE.DataUtils.fromHalfFloat(land!.terrain[4 * k]));
    };
    const [u, v] = [x * FINE - 0.5, z * FINE - 0.5];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    return (at(i, j) * (i + 1 - u) + at(i + 1, j) * (u - i)) * (j + 1 - v) + (at(i, j + 1) * (i + 1 - u) + at(i + 1, j + 1) * (u - i)) * (v - j);
  };
  const spot = (c: number) => ({ x: land!.villages[2 * c], z: land!.villages[2 * c + 1] });
  /** Where to start: a village on a lane, with a river before it in the moonlight and open country behind */
  const outlook = () => {
    const { rivers: water, lanes, roadFrom, roadTo } = land!;
    const reaches = new Map<number, number[]>();
    for (let i = 0; i < water.length; i += 5) {
      const c = Math.floor(water[i + 1]) * COLS + Math.floor(water[i]);
      const at = reaches.get(c);
      if (at) at.push(i); else reaches.set(c, [i]);
    }
    const onLane = new Uint8Array(SIZE);
    lanes.forEach((lane, e) => { if (lane) onLane[roadFrom[e]] = onLane[roadTo[e]] = 1; });
    let [best, turn, most] = [land!.farms[0], 0.42, -Infinity];
    for (let c = 0; c < SIZE; c++) {
      if (!state!.sizes[c] || !onLane[c]) continue;
      const { x, z } = spot(c);
      const base = height(x, z);
      for (const a of [0, 0.21, 0.42, 0.63, 0.84]) {
        const [fx, fz] = [Math.sin(facing + a), -Math.cos(facing + a)];
        let score = 0.04 * state!.sizes[c] - 0.03 * Math.hypot(x - COLS / 2, z - ROWS / 2 - 6) - 2 * base;
        let river = 0;
        for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) for (const i of reaches.get(c + dj * COLS + di) ?? []) {
          const [dx, dz] = [(water[i] + water[i + 2]) / 2 - x, (water[i + 1] + water[i + 3]) / 2 - z];
          const [ahead, side] = [dx * fx + dz * fz, dz * fx - dx * fz];
          if (ahead > 0.12 && ahead < 1.5 && Math.abs(side) < 0.5 * (ahead + 0.9)) river += (water[i + 4] ** 0.5) / (0.6 + ahead);
        }
        score += Math.min(30, river) / 3;
        // Hills that would hide the country, and sea where there should be land
        let wall = 0;
        for (let d = 0.6; d < 22; d *= 1.25) {
          const h = height(x + d * fx, z + d * fz);
          wall = Math.max(wall, (h - base - 0.2 - d * d * BEND) / (d + 0.9) + 0.03);
          if (h <= 0) score -= 0.5;
        }
        score -= 40 * wall + 30 * Math.max(0, height(x - 0.9 * fx, z - 0.9 * fz) - base - 0.05);
        // The camera backs away over this land, and mountains there would be all you see
        for (let d = 2; d < 26; d += 3) score -= 2.5 * Math.max(0, height(x - 0.7 * d * Math.sin(facing + 0.1), z + 0.7 * d * Math.cos(facing + 0.1)) - 0.45);
        if (score > most) [best, turn, most] = [c, a, score];
      }
    }
    return { cell: best, turn };
  };
  /** Houses for the lights round a village, trees in clumps and along the water, and mist over it */
  const furnish = (cell: number, turn: number) => {
    const { x, z } = spot(cell);
    const home = homes.array as Float32Array;
    const near: number[] = [];
    for (let i = 0; i < all; i++) {
      const c = home[3 * i + 1];
      if (Math.hypot(land!.villages[2 * c] - x, land!.villages[2 * c + 1] - z) < AROUND) near.push(i);
    }
    // Nearest first, in case there are too many
    const off = (i: number) => Math.hypot(land!.villages[2 * home[3 * i + 1]] - x, land!.villages[2 * home[3 * i + 1] + 1] - z);
    near.sort((a, b) => off(a) - off(b)).splice(HOUSES);
    for (const g of [houses, pools]) {
      fill(g, 'aHouse', near.flatMap((i) => [home[3 * i + 1], i < farmers ? 1 : 0]));
      fill(g, 'aRand', near.flatMap((i) => [...chance.subarray(4 * i, 4 * i + 4)]));
    }

    const { rivers: water } = land!;
    const banks: number[] = [];
    for (let i = 0; i < water.length; i += 5) if (Math.hypot(water[i] - x, water[i + 1] - z) < AROUND) banks.push(i);
    const spread = (wide: number) => (Math.random() + Math.random() - 1) * wide;
    const beside = (p: number, q: number) => banks.some((i) => [0, 2].some((k) => Math.hypot(water[i + k] - p, water[i + 1 + k] - q) < 0.1));
    /** Keep the view of the village open, with trees only to the sides of it */
    const inWay = (p: number, q: number) => {
      const [dx, dz] = [p - x, q - z];
      const [ahead, side] = [dx * Math.sin(turn) - dz * Math.cos(turn), Math.abs(dx * Math.cos(turn) + dz * Math.sin(turn))];
      return ahead < 0.12 && ahead > -0.75 && side < 0.10 + 0.24 * (ahead + 0.5);
    };
    const wood: number[] = [];
    const plant = (p: number, q: number, size: number) => {
      if (wood.length < 4 * TREES && !beside(p, q) && !inWay(p, q) && height(p, q) > 0.02) wood.push(p, q, size, Math.random());
    };
    const anywhere = () => {
      const r = AROUND * Math.random();
      const a = 2 * Math.PI * Math.random();
      return [x + r * Math.cos(a), z + r * Math.sin(a)];
    };
    // Hedges, along the same bent lines between fields as in the ground's shader
    const grain = (u: number, v: number) => {
      const [a, b] = [(((u * 0.003) % 1) + 1) * 256 - 0.5, (((v * 0.003) % 1) + 1) * 256 - 0.5];
      const [i, j] = [Math.floor(a), Math.floor(b)];
      const at = (m: number, n: number) => cloudy[4 * ((n % 256) * 256 + (m % 256))] / 255;
      return (at(i, j) * (i + 1 - a) + at(i + 1, j) * (a - i)) * (j + 1 - b) + (at(i, j + 1) * (i + 1 - a) + at(i + 1, j + 1) * (a - i)) * (b - j);
    };
    for (let k = 0; k < 150; k++) {
      const [u, v] = anywhere();
      const upright = Math.random() < 0.5;
      for (let i = 0; i < 9; i++) {
        let [p, q] = upright ? [u, v + i * 0.03] : [u + i * 0.03, v];
        for (let again = 0; again < 3; again++) {
          const f = upright ? p * 3.1 + 1.3 * grain(p, q) : q * 3.1 + 1.3 * grain(p + 40, q + 40);
          if (upright) p += (Math.round(f) - f) / 3.1; else q += (Math.round(f) - f) / 3.1;
        }
        plant(p + spread(0.006), q + spread(0.006), Math.random() < 0.12 ? 0.014 : 0.004 + 0.004 * Math.random());
      }
    }
    // Clumps, half of them beside the water
    for (let k = 0; k < 130; k++) {
      const bank = banks.length && k % 2 ? banks[Math.floor(Math.random() * banks.length)] : -1;
      const [u, v] = bank < 0 ? anywhere() : [water[bank], water[bank + 1]];
      const many = 2 + 14 * Math.random() ** 2;
      for (let i = 0; i < many; i++) plant(u + spread(0.22), v + spread(0.22), 0.009 + 0.011 * Math.random());
    }
    // One large tree beside the first view, which slides away as you rise
    const [ahead, side] = [-0.2, -0.19 * Math.min(1, camera.aspect / 1.6)];
    wood.unshift(x + ahead * Math.sin(turn) + side * Math.cos(turn), z - ahead * Math.cos(turn) + side * Math.sin(turn), 0.05 * Math.min(1, camera.aspect / 1.6 + 0.25), 0.31);
    fill(trees, 'aTree', wood.slice(0, 4 * TREES));
    // Lamplight reaches the trees that stand in a village
    const villages = [...new Set(near.map((i) => home[3 * i + 1]))].map(spot);
    fill(trees, 'aWarm', Array.from({ length: Math.min(TREES, wood.length / 4) }, (_, i) => Math.min(1, villages.reduce((sum, v) => sum + Math.exp(-(((wood[4 * i] - v.x) ** 2 + (wood[4 * i + 1] - v.z) ** 2) / 0.02)), 0))));
    const fog: number[] = [];
    // Smoke from the village and its neighbours, then mist on the water and in the hollows
    for (let k = 0; k < 9; k++) fog.push(x + spread(0.16), z + spread(0.16), -0.035 - 0.03 * Math.random(), Math.random());
    while (fog.length < 4 * PUFFS) {
      const i = banks.length && Math.random() < 0.55 ? banks[Math.floor(Math.random() * banks.length)] : -1;
      const [u, v] = i < 0 ? anywhere() : [water[i], water[i + 1]];
      fog.push(u, v, 0.35 + 0.6 * Math.random(), Math.random());
    }
    fill(puffs, 'aPuff', fog);
  };
  const begin = () => {
    sky.visible = true;
    let [n, sx, sz] = [0, 0, 0];
    for (let c = 0; c < SIZE; c++) if (state!.sizes[c]) { n++; sx += c % COLS; sz += Math.floor(c / COLS); }
    middle.x = sx / n;
    middle.z = sz / n;
    if (calm) Object.assign(view, high());
    else {
      const { cell, turn } = outlook();
      furnish(cell, facing + turn);
      Object.assign(view, { ...spot(cell), far: facing ? 0.5 : 0.52, pitch: 10 * RAD, turn: facing + turn });
      ground = height(view.x, view.z);
    }
    aim = { ...view };
    if (!calm) Object.assign(aim, { turn: view.turn - 0.10, far: 0.6 });
    Object.assign(pace, { x: 0, z: 0, far: 0, pitch: 0, turn: 0 });
    leg = 0;
    slow = 5;
    until = now + 2.8;
  };
  const wander = () => {
    leg++;
    from = leg === 1 ? { ...view } : null;
    if (leg % 2) {
      aim = { ...high(), turn: facing + 0.10 + 0.22 * Math.sin(leg * 1.9) };
      slow = leg === 1 ? 3 : 5;
      until = now + (leg === 1 ? 30 : 20);
    } else {
      const towns = state!.towns;
      const c = towns[Math.floor(Math.random() * Math.min(3, towns.length))] ?? 0;
      aim = { ...spot(c), far: 14 + 4 * Math.random(), pitch: 27 * RAD, turn: facing + 0.10 + 0.5 * Math.sin(leg * 2.7) };
      slow = 4.5;
      until = now + 22;
    }
  };
  const fly = (dt: number) => {
    const start = from;
    for (const k of ['x', 'z', 'far', 'pitch', 'turn'] as const) {
      // A spring without bounce. Distance is felt in proportion, so it works on its logarithm.
      const [at, to] = k === 'far' ? [Math.log(view.far), Math.log(aim.far)] : [view[k], aim[k]];
      const w = 2.6 / slow;
      if (calm) { view[k] = aim[k]; continue; }
      pace[k] += (w * w * (to - at) - 2 * w * pace[k]) * dt;
      view[k] = k === 'far' ? Math.exp(at + pace[k] * dt) : at + pace[k] * dt;
    }
    // On the first climb the village stays below, and slips aside only as the country comes into view
    if (start) for (const k of ['x', 'z'] as const) view[k] = start[k] + ((aim[k] - start[k]) * (view.far - start.far)) / (aim.far - start.far);
  };
  const place = () => {
    const { x, z, far, pitch, turn } = view;
    const flatly = far * Math.cos(pitch);
    const [ex, ez] = [x - Math.sin(turn) * flatly, z + Math.cos(turn) * flatly];
    // Hills matter only from low down
    const low = 1 - smooth((far - 3) / 17);
    if (low > 0) ground += (height(x, z) - ground) * 0.05;
    const base = low * ground;
    const above = low > 0 ? low * (height(ex, ez) + 0.07) : 0;
    camera.position.set(ex, Math.max(base + far * Math.sin(pitch), above), ez);
    camera.up.set(0, 1, 0);
    camera.lookAt(x, base - flatly * flatly * BEND, z);
    camera.near = Math.max(0.03, Math.min(1.5, 0.04 * far));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const eye = camera.position;
    uniforms.uEye.value.copy(eye);
    uniforms.uHorizon.value = Math.sqrt(eye.y / BEND);
    uniforms.uDip.value = Math.atan(2 * Math.sqrt(eye.y * BEND));
    const m = camera.matrixWorld.elements;
    uniforms.uLook.value.set(m[0], m[4], -m[8], m[1], m[5], -m[9], m[2], m[6], -m[10]);
  };
  /** The cell under a point of the screen: null in the sky, -1 at sea */
  const under = (sx: number, sy: number): number | null => {
    const d = new THREE.Vector3((2 * sx) / stage.size.w - 1, 1 - (2 * sy) / stage.size.h, 0.5).unproject(camera).sub(camera.position).normalize();
    // Where the line of sight meets the curved ground: h + t·dy = −BEND·t²(dx² + dz²)
    const [a, b, c] = [BEND * (d.x * d.x + d.z * d.z), d.y, camera.position.y];
    const root = b * b - 4 * a * c;
    if (root < 0 || b >= 0) return null;
    const t = (-b - Math.sqrt(root)) / (2 * a);
    const [x, z] = [camera.position.x + t * d.x, camera.position.z + t * d.z];
    let [best, nearest] = [-1, 1.2];
    for (let j = Math.floor(z) - 1; j <= z + 1; j++) for (let i = Math.floor(x) - 1; i <= x + 1; i++) {
      const c = j * COLS + i;
      if (i < 0 || i >= COLS || j < 0 || j >= ROWS || !state?.sizes[c]) continue;
      const v = spot(c);
      const off = Math.hypot(v.x - x, v.z - z);
      if (off < nearest) [best, nearest] = [c, off];
    }
    return best;
  };

  stage.run((dt, clock) => {
    now = clock;
    uniforms.uClock.value = calm ? 0 : clock;
    const mix = uniforms.uMix;
    if (state && mix.value < 1) mix.value = Math.min(1, mix.value + dt / BEAT);
    if (next && mix.value >= 1) {
      const s = next;
      next = null;
      settle(s, uniforms.uClock.value);
      if (s.land) begin();
      const towns = s.towns.length;
      const text = towns > 1 ? `${towns} towns and cities` : 'Villages everywhere, and no towns yet';
      if (count.textContent !== text) count.textContent = text;
      if (s.fate) {
        watching = false;
        words(FATES[s.fate]);
      }
    }
    // Ask early enough for the answer to be here when it is due. In a calm room, only when something was changed.
    if (!calm || !raised || moving !== undefined || cost !== COSTS[level]) {
      if (calm) cost = COSTS[level];
      if (mix.value > 0.1 || !state) ask();
    }
    if (!state) return;

    if (!calm) {
      const goal = started ? COSTS[level] : DEAREST * (COSTS[SETTLED] / DEAREST) ** Math.min(1, Math.max(0, (clock - FALL[0]) / (FALL[1] - FALL[0])));
      // A new country keeps its dear transport until the camera has left the first village
      if (started && !(leg === 0 && cost > COSTS[0])) cost = Math.abs(Math.log(goal / cost)) < 0.02 ? goal : cost * Math.exp(Math.sign(goal - cost) * dt * (cost > COSTS[0] ? 0.1 : 0.16));
      else if (!started) cost = goal;
      if (!started && clock > FALL[1]) started = true;
      if (clock > quiet && !ending) {
        quiet = clock + 36;
        if (level < COSTS.length - 1) level++;
        else ending = clock;
      }
      if (ending && clock > ending + 3 && raised && shown < 0.01) {
        raised = false;
        watching = false;
        moving = undefined;
        seed++;
        cost = DEAREST;
        level = SETTLED;
        ending = 0;
        quiet = clock + 45;
        state = null;
        next = null;
        mix.value = 1;
        words('A new country, with a new coast. Its people start out almost evenly spread again.', 12);
        return;
      }
      if (clock > until) wander();
      if (hint && clock > hint) { hint = 0; say('Tap the land to move the nearest town there. Drag to fly.'); }
    }
    shown = calm ? 1 : Math.max(0, Math.min(1, shown + (ending ? -dt / 2.6 : dt / 2.2)));
    uniforms.uShow.value = smooth(shown);
    uniforms.uRing.value.z = calm ? 99 : uniforms.uRing.value.z + dt;
    panel.style.opacity = calm || clock > 24 ? '1' : '0';
    dearer.style.opacity = level === 0 ? '0.4' : '1';
    cheaper.style.opacity = level === COSTS.length - 1 ? '0.4' : '1';
    fly(dt);
    place();
    village.forEach((thing) => { thing.visible = view.far < 16; });
    lampPoints.visible = view.far < 45;
    clouds.visible = camera.position.y > 12;
    const { uTowns, uLaid } = uniforms;
    for (let i = 0; i < SLOTS; i++) if (uTowns.value.getComponent(i) >= 0 && laid[i].cell >= 0) uLaid.value.setComponent(i, Math.min(1, uLaid.value.getComponent(i) + dt / 1.6));
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    camera.fov = aspect < 1 ? 50 : 42;
    facing = aspect < 0.8 ? Math.PI / 2 : 0;
    // The moon stands ahead and to the right of the tour, so that its path on the water is in the picture
    uniforms.uMoon.value.set(0.34, 0.56, -0.76).applyAxisAngle(camera.up, -facing).normalize();
    camera.updateProjectionMatrix();
    uniforms.uAspect.value = aspect;
    uniforms.uTan.value = Math.tan((camera.fov * RAD) / 2);
    uniforms.uPixels.value = stage.rows / 2 / uniforms.uTan.value;
    uniforms.uPixel.value = 1 / uniforms.uPixels.value;
    uniforms.uSharp.value = stage.rows / stage.size.h;
  });

  return {
    drag(dx, dy) {
      const scale = ((2 * uniforms.uTan.value) / stage.size.h) * view.far;
      const [c, s] = [Math.cos(view.turn), Math.sin(view.turn)];
      const ahead = (dy * scale) / Math.sin(view.pitch);
      const across = -dx * scale;
      if (aim.x !== view.x) aim = { ...aim, x: view.x, z: view.z, far: view.far, pitch: view.pitch };
      const [x, z] = [across * c + ahead * s, across * s - ahead * c];
      view.x = aim.x = Math.max(4, Math.min(COLS - 4, view.x + x));
      view.z = aim.z = Math.max(4, Math.min(ROWS - 4, view.z + z));
      from = null;
      Object.assign(pace, { x: 0, z: 0, far: 0, pitch: 0 });
      until = now + 25;
      quiet = Math.max(quiet, now + 25);
    },
    tap(x, y) {
      if (!state) return;
      const c = under(x, y);
      quiet = now + 45;
      until = Math.max(until, now + 14);
      if (c === null) { words('Tap the land below to move a town.', 8); return; }
      if (c < 0) { words('That is the sea. Tap the land to move a town.', 8); return; }
      const at = spot(c);
      const near = state.towns.find((t) => Math.hypot(spot(t).x - at.x, spot(t).z - at.z) < 0.6 + 0.052 * Math.sqrt(state!.sizes[t]));
      if (near !== undefined) {
        const part = (100 * state.sizes[near]) / workers;
        words(`This town holds ${part < 9.5 ? part.toFixed(1) : Math.round(part)}% of the country’s workshop workers. Tap the dark country to move the nearest town there.`);
        return;
      }
      if (!state.towns.length) { words('There are no towns to move yet. Nearly everyone still lives in a village.', 8); return; }
      moving = c;
      watching = true;
      arriving = ARRIVE;
      uniforms.uRing.value.set(at.x, at.z, 0);
      words('About two thirds of the nearest town’s workers move here. Now the two places compete for the rest.', 30);
    },
    dispose() {
      worker.terminate();
      shade.remove();
      panel.remove();
      textures.forEach((t) => t.dispose());
      stage.dispose();
    },
  };
}
