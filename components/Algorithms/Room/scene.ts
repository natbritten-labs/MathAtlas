import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { DisjointSets } from '@/lib/algorithms/core/mst';
import { seededRng } from '@/lib/algorithms/core/random';
import {
  floodedPlaces, GAPS, growGarden, HUB, MAZE_RADIUS, paths, PLACES, RING_CELLS, search, type Search,
} from '@/lib/algorithms/garden-maze';
import { FIRST } from './first';
import { plant, type Bush } from './plan';
import {
  FLAME, FLAME_FRAGMENT, FLAME_VERTEX, GARDEN_FRAGMENT, GARDEN_VERTEX, HEDGE, LANTERN_FRAGMENT, LANTERN_VERTEX, LEAF_FRAGMENT, LEAF_VERTEX,
  LIGHT_FRAGMENT, LIGHT_VERTEX, LOW_FRAGMENT, LOW_VERTEX, PLAN_FRAGMENT, PLAN_VERTEX, QUAD_VERTEX, SHADE_FRAGMENT, TILE_FRAGMENT, TILE_VERTEX, TILES,
} from './shaders';
import { HINT } from './words';

const COUNT = PLACES.length;
const TURN = 2 * Math.PI;
type Colour = readonly [number, number, number];
/** A lantern as the search reaches it, afterwards, on the best route, and waiting to be found */
const FRONT: Colour = [3.7, 2.05, 0.8];
const SEEN: Colour = [1.0, 0.175, 0.04];
const BEST: Colour = [4.6, 2.95, 1.3];
const GOAL: Colour = [0.35, 0.85, 1.25];
/** While a garden grows: one for each piece that is joined up so far */
const PIECES: readonly Colour[] = [[0.03, 0.55, 0.62], [0.06, 0.19, 1.0], [0.38, 0.07, 0.85], [0.04, 0.50, 0.17], [0.85, 0.07, 0.17], [1.15, 0.52, 0.09]];
/** The opening, in seconds: first search, water, second search, and handing over */
const ACTS = { rise: 4.6, first: 5.5, flood: 17.5, second: 21.8, hand: 34 };
/** How long the best route shines before the next search sets out by itself */
const REST = 15;

function instanced(base: THREE.BufferGeometry, count: number, attributes: Record<string, THREE.InstancedBufferAttribute>) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  for (const [name, a] of Object.entries(base.attributes)) g.setAttribute(name, a);
  for (const [name, a] of Object.entries(attributes)) g.setAttribute(name, a);
  g.instanceCount = count;
  return g;
}
const attribute = (values: number[] | Float32Array, size: number) => new THREE.InstancedBufferAttribute(values instanceof Float32Array ? values : new Float32Array(values), size);

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.2, radius: 0.45, threshold: 0.9 }, sharpness: { max: 1.5, min: 0.6 }, glow: 0.2,
  });
  if (!stage) return null;
  const { renderer, camera, scene } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;

  // ---- drawing into textures
  const flat = new THREE.OrthographicCamera();
  const spare: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(thing: T) => { spare.push(thing); return thing; };
  const paint = (mesh: THREE.Mesh, target: THREE.WebGLRenderTarget, clear?: THREE.Color, alpha = 0) => {
    const before = renderer.getRenderTarget();
    const [colour, a] = [renderer.getClearColor(new THREE.Color()), renderer.getClearAlpha()];
    renderer.setRenderTarget(target);
    renderer.setClearColor(clear ?? new THREE.Color(0, 0, 0), alpha);
    renderer.clear();
    renderer.render(mesh, flat);
    renderer.setClearColor(colour, a);
    renderer.setRenderTarget(before);
  };
  const target = (size: number, options: THREE.RenderTargetOptions = {}) => keep(new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...options,
  }));
  const painter = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(keep(geometry), keep(material));
    mesh.frustumCulled = false;
    return mesh;
  };
  const square = keep(new THREE.PlaneGeometry(2, 2));

  // ---- leaves, painted once
  const leaves = target(1024, { type: THREE.UnsignedByteType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
  {
    const rng = seededRng(11);
    const [leaf, lay, wrap]: number[][] = [[], [], []];
    for (let i = 0; i < 5200; i++) {
      const [x, y, turn, size, height, number] = [rng(), rng(), rng() * TURN, 0.017 + rng() * 0.012, i / 5200, rng()];
      for (const dx of [0, x > 0.5 ? -1 : 1]) for (const dy of [0, y > 0.5 ? -1 : 1]) {
        if ((dx && Math.min(x, 1 - x) > 0.04) || (dy && Math.min(y, 1 - y) > 0.04)) continue;
        leaf.push(x, y, turn, size);
        lay.push(height, number);
        wrap.push(dx, dy);
      }
    }
    const mesh = painter(instanced(square, lay.length / 2, { aLeaf: attribute(leaf, 4), aLay: attribute(lay, 2), aWrap: attribute(wrap, 2) }),
      new THREE.ShaderMaterial({ vertexShader: LEAF_VERTEX, fragmentShader: LEAF_FRAGMENT }));
    paint(mesh, leaves, new THREE.Color(0.5, 0.5, 0));
  }

  // ---- the ground plan
  // Low enough for long shadows, and where the resting view finds it in the flooded paths
  const moon = new THREE.Vector3(-0.227, 0.704, -0.673).normalize();
  const planned = plant();
  const bushes: Bush[] = [...planned.maze, ...planned.rest];
  const tops = attribute(bushes.flatMap((b) => [b.height, b.round, b.shade]), 3);
  const plan = target(small ? 2048 : 2560, { depthBuffer: true });
  const planPainter = painter(
    instanced(square, bushes.length, {
      aBox: attribute(bushes.flatMap((b) => b.box), 4), aShape: attribute(bushes.flatMap((b) => b.shape), 4),
      aCentre: attribute(bushes.flatMap((b) => b.centre), 4), aTop: tops,
    }),
    new THREE.ShaderMaterial({ vertexShader: PLAN_VERTEX, fragmentShader: PLAN_FRAGMENT }),
  );
  const shade = target(small ? 1024 : 1536, { format: THREE.RedFormat });
  const shadePainter = painter(square, new THREE.ShaderMaterial({
    vertexShader: QUAD_VERTEX, fragmentShader: SHADE_FRAGMENT, uniforms: { uPlan: { value: plan.texture }, uMoon: { value: moon } }, depthTest: false,
  }));

  // ---- the lanterns and what they light
  const spots = attribute(PLACES.flatMap((p, i) => (i === HUB ? [0, 0] : [p.x, p.z])), 2);
  const numbers = attribute(PLACES.map((_, i) => i), 1);
  const glow = attribute(new Float32Array(COUNT * 3), 3);
  glow.setUsage(THREE.DynamicDrawUsage);
  const tiles = target(TILES * 112, { format: THREE.RedFormat });
  const tilePainter = painter(instanced(square, COUNT, { aPlace: spots, aNumber: numbers }), new THREE.ShaderMaterial({
    vertexShader: TILE_VERTEX, fragmentShader: TILE_FRAGMENT, uniforms: { uPlan: { value: plan.texture } }, depthTest: false,
  }));
  const light = target(small ? 640 : 832, { count: 2 });
  light.textures[0].generateMipmaps = true;
  light.textures[0].minFilter = THREE.LinearMipmapLinearFilter;
  const lightPainter = painter(instanced(square, COUNT, { aPlace: spots, aNumber: numbers, aGlow: glow }), new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: LIGHT_VERTEX, fragmentShader: LIGHT_FRAGMENT, uniforms: { uTiles: { value: tiles.texture } }, depthTest: false,
    transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));

  // ---- low ground, and bridges
  const wetCells = attribute(new Float32Array(COUNT * 2), 2);
  const low = target(1024, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const lowPainter = painter(
    instanced(square, COUNT, { aCell: attribute(PLACES.flatMap((p) => [p.radius, p.angle, p.ring < 0 ? 0 : Math.PI / RING_CELLS[p.ring]]), 3), aIs: wetCells }),
    new THREE.ShaderMaterial({ vertexShader: LOW_VERTEX, fragmentShader: LOW_FRAGMENT, depthTest: false, side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending }),
  );

  // ---- the picture
  const uniforms = {
    uEye: { value: camera.position }, uRay: { value: new THREE.Matrix4() }, uProject: { value: new THREE.Matrix4() }, uMoon: { value: moon },
    uClock: { value: 0 }, uPixel: { value: 0.001 }, uShow: { value: 0 }, uLamp: { value: new THREE.Vector3() }, uFlood: { value: 0 },
    uPlan: { value: plan.texture }, uShade: { value: shade.texture }, uLeaves: { value: leaves.texture }, uLight: { value: light.textures[0] },
    uFrom: { value: light.textures[1] }, uLow: { value: low.texture }, uRows: { value: 900 },
  };
  scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: GARDEN_VERTEX, fragmentShader: GARDEN_FRAGMENT, uniforms, depthFunc: THREE.AlwaysDepth })));

  // Six sides, from the foot up: base, glass, two slopes of roof, and a knob
  const part = (foot: number, head: number, y0: number, y1: number) => new THREE.CylinderGeometry(head, foot, y1 - y0, 6).translate(0, (y0 + y1) / 2, 0);
  const pieces = [part(0.105, 0.1, 0, 0.035), part(0.085, 0.07, 0.035, 0.115), part(0.066, 0.078, 0.115, 0.375), part(0.108, 0.05, 0.375, 0.415), part(0.05, 0.012, 0.415, 0.47), part(0.02, 0.012, 0.47, 0.5)];
  const casing = mergeGeometries(pieces.map((g) => g.toNonIndexed()));
  casing.computeVertexNormals();
  pieces.forEach((g) => g.dispose());
  const lamps = new THREE.Mesh(instanced(casing, COUNT, { aPlace: spots, aGlow: glow }), new THREE.ShaderMaterial({
    vertexShader: LANTERN_VERTEX, fragmentShader: LANTERN_FRAGMENT, uniforms,
  }));
  lamps.frustumCulled = false;
  scene.add(lamps);

  // Flames first, then sparks on their way, then a few fireflies
  const FLIES = calm ? 0 : 46;
  const SPARKS = 2 * COUNT;
  const total = SPARKS + FLIES;
  const sparks = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const look = new THREE.BufferAttribute(new Float32Array(total * 4), 4).setUsage(THREE.DynamicDrawUsage);
  sparks.setAttribute('position', at);
  sparks.setAttribute('aSpark', at);
  sparks.setAttribute('aLook', look);
  for (const mirror of [0, 1]) {
    const fire = new THREE.Points(sparks, new THREE.ShaderMaterial({
      vertexShader: FLAME_VERTEX, fragmentShader: FLAME_FRAGMENT, uniforms: { ...uniforms, uMirror: { value: mirror } }, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    fire.frustumCulled = false;
    scene.add(fire);
  }
  PLACES.forEach((p, i) => at.setXYZ(i, p.x, i === HUB ? 0.62 : FLAME - 0.06, p.z));
  const flies = Array.from({ length: FLIES }, () => {
    const [r, a] = [4 + Math.random() * 11, Math.random() * TURN];
    return { x: r * Math.cos(a), z: r * Math.sin(a), k: Math.random() * 90, y: 0.45 + Math.random() * 0.6 };
  });

  // ---- the garden as it is now
  let garden = growGarden(FIRST.garden);
  let wet = floodedPlaces(FIRST.flood);
  let flooded = calm;
  let full = calm ? 1 : 0;
  const heights = bushes.map((b, k) => (k < GAPS.length && garden.open[k] ? 0 : 1));
  const aims = heights.slice();
  /** While a new garden grows: when it began, and what happens to each hedge */
  let growth: { at: number; stage: number; pieces: DisjointSets; joined: Set<number> } | null = null;
  const opened = new Float32Array(GAPS.length).fill(-1);
  const drawPlan = () => {
    bushes.forEach((b, k) => tops.setX(k, b.height * smooth(heights[k])));
    tops.needsUpdate = true;
    paint(planPainter, plan, new THREE.Color(1.2, 0, 0.05), 0);
    paint(shadePainter, shade);
  };
  const drawGround = () => {
    // The first ring's cells also say whether a bridge leads in from them
    PLACES.forEach((p, i) => wetCells.setXY(i, wet[i] ? 1 : 0, 0));
    wetCells.needsUpdate = true;
    paint(lowPainter, low);
  };
  const bridges = (() => {
    const cells = PLACES.flatMap((p, i) => (p.ring === 0 ? [{ p, gap: GAPS.findIndex((g) => g.u === HUB && g.v === i) }] : []));
    const is = attribute(new Float32Array(cells.length * 2), 2);
    const mesh = painter(instanced(square, cells.length, { aCell: attribute(cells.flatMap(({ p }) => [p.radius, p.angle, 0]), 3), aIs: is }), lowPainter.material as THREE.Material);
    return {
      mesh,
      update() { cells.forEach(({ gap }, i) => is.setXY(i, 0, (growth ? opened[gap] >= 0 : garden.open[gap]) ? 1 : 0)); is.needsUpdate = true; },
    };
  })();
  lowPainter.add(bridges.mesh);
  const drawHedges = () => { drawPlan(); paint(tilePainter, tiles); };
  const settle = () => { bridges.update(); drawGround(); drawHedges(); };

  // ---- searching
  let now: Search = search(paths(garden, flooded ? wet : undefined), FIRST.start, HUB);
  let begun = calm ? -100 : 1e9; // when this search set out
  let pace = 2.6; // steps a second
  let found = calm ? 0 : -1; // when it reached the goal
  let waded = flooded; // whether it had water to weigh
  let touched = false; // the visitor sent this one
  let alone = 0;
  const onRoute = new Map<number, number>();
  const colours = new Float32Array(COUNT * 3);
  const lampLight = [0, 0, 0];
  const steps = (cost: number) => `${Number.isInteger(cost) ? cost : cost.toFixed(1)} ${cost === 1 ? 'step' : 'steps'}`;

  /** The same, once there is water: what the route costs, counted in dry steps */
  const worth = (cost: number) => (waded ? `${steps(cost)}${cost === 1 ? '’s' : '’'} worth of time` : steps(cost));

  const setOut = (start: number, goal: number, clock: number, seconds?: number) => {
    waded = flooded;
    now = search(paths(garden, waded ? wet : undefined), start, goal);
    begun = calm ? -100 : clock;
    const length = Math.max(1, now.dist[goal]);
    pace = length / (seconds ?? Math.min(9, 2.2 + 0.13 * length));
    found = -1;
    onRoute.clear();
    Object.assign(aim, rest, { turn: 0 });
  };
  now.route.forEach((p, i) => onRoute.set(p, i));

  // ---- words at the bottom
  const veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  const dim = (size: string, where: string, much: number) => `radial-gradient(${size} at 50% ${where},rgb(2 6 10/${much}),rgb(2 6 10/${much * 0.92}) 45%,rgb(2 6 10/${much * 0.5}) 72%,transparent)`;
  veil.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(34rem,92vw) 8rem', 'max(8rem,calc(7.5svh + 3.8rem))', 0.62)},${dim('min(20rem,80vw) 6.6rem', 'calc(100% - 4rem)', 0.66)}`;
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.4rem;display:flex;flex-direction:column;align-items:center;gap:.45rem;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.82);text-shadow:0 0 6px rgb(2 6 10),0 0 14px rgb(2 6 10);font-variant-numeric:tabular-nums';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'transition:opacity .8s;opacity:0;text-align:center;padding:0 1rem';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.6rem;transition:opacity 1.2s;opacity:0;visibility:hidden';
  const button = (press: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.45rem 1rem;background:rgb(2 6 10/.5);border:1px solid rgb(255 255 255/.18);font:inherit;font-size:.95rem;color:rgb(255 255 255/.8)';
    // The picture must not take a press on a button for a tap on the maze
    for (const kind of ['pointerdown', 'pointerup', 'pointermove', 'keydown'] as const) b.addEventListener(kind, (e) => e.stopPropagation());
    b.addEventListener('click', press);
    row.appendChild(b);
    return b;
  };
  const water = button(() => { if (!growth) { hand(); tide(!flooded); } });
  button(() => { if (!growth) { hand(); regrow(); } }).textContent = 'New garden';
  panel.append(readout, row);
  container.append(veil, panel);

  // ---- where you stand
  const first = PLACES[FIRST.start];
  let turn = 0;
  let tilt = 0;
  let spin = 0;
  let near = calm ? 0 : 1; // 1 beside the first lantern, 0 above the whole garden
  let swing = calm ? 0 : 1;
  let clock = 0;
  let acts = calm ? [] : [
    { at: ACTS.first, go: () => setOut(FIRST.start, HUB, clock, 8) },
    { at: ACTS.flood, go: () => { flooded = true; } },
    { at: ACTS.second, go: () => setOut(FIRST.start, HUB, clock, 6.6) },
    { at: ACTS.hand, go: () => hand() },
  ];
  let handed = false;
  function hand() {
    acts = [];
    handed = true;
    row.style.visibility = 'visible';
    row.style.opacity = '1';
    alone = clock;
  }

  /** Flood or drain the paths, and look again for the way between the same two places */
  function tide(up: boolean, quiet = false) {
    flooded = up;
    touched = !quiet;
    if (!quiet) say(up ? 'Wading takes five times as long as walking, so the same search has to weigh every step.' : 'The paths are dry again, and every step takes the same time.');
    setOut(now.start, now.goal, clock + (calm ? 0 : 2.5));
  }
  let seed = FIRST.garden;
  function regrow(quiet = false) {
    seed = 1 + Math.floor(Math.random() * 1e6);
    touched = !quiet;
    told = false;
    flooded = false;
    garden = growGarden(seed);
    wet = floodedPlaces(seed);
    begun = 1e9;
    found = -1;
    onRoute.clear();
    opened.fill(-1);
    if (calm) {
      garden.open.forEach((open, k) => { heights[k] = aims[k] = open ? 0 : 1; });
      growth = null;
      settle();
      say('A new garden. Kruskal’s algorithm chose which gaps to leave open, and then a few more hedges were taken out.');
      fresh();
      return;
    }
    for (let k = 0; k < GAPS.length; k++) aims[k] = 0;
    growth = { at: clock, stage: 0, pieces: new DisjointSets(COUNT), joined: new Set() };
    bridges.update();
    drawGround();
    if (!quiet) say('Every gap between two lanterns gets a random number, and the smallest open first. Lanterns that are joined up so far share a colour.');
  }
  /** Any two places far enough apart */
  function fresh() {
    const far = PLACES.flatMap((p, i) => (p.ring > 4 ? [i] : []));
    setOut(far[Math.floor(Math.random() * far.length)], HUB, clock + (calm ? 0 : 0.6));
  }

  let told = false; // about the first hedge
  function grow() {
    if (!growth) return;
    const t = clock - growth.at - 1.4;
    const span = 11;
    const { steps: looked, extra } = garden;
    const upTo = Math.min(looked.length, Math.floor((Math.max(0, t) / span) * looked.length));
    for (; growth.stage < upTo; growth.stage++) {
      const { edge, accepted } = looked[growth.stage];
      if (accepted) {
        const { u, v } = GAPS[edge];
        opened[edge] = clock;
        growth.pieces.union(u, v);
        growth.joined.add(u).add(v);
        if (u === HUB) { bridges.update(); drawGround(); }
      } else {
        aims[edge] = 1;
        if (touched && !told) { told = true; say('A gap that would join a piece to itself would make a loop, so a hedge grows there instead.'); }
      }
    }
    if (t > span && growth.stage === looked.length) {
      // The tree is finished. Every gap not looked at would make a loop too.
      growth.stage++;
      const taken = new Set(looked.map((s) => s.edge));
      GAPS.forEach((_, k) => { if (!taken.has(k)) aims[k] = 1; });
      if (touched) say('That is Kruskal’s algorithm. It leaves exactly one route between any two places. Now a few hedges are taken out, to give a choice.');
    }
    if (t > span + 3.5 && growth.stage === looked.length + 1) {
      growth.stage++;
      for (const k of extra) aims[k] = 0;
    }
    if (t > span + 5.4) {
      growth = null;
      settle();
      fresh();
    }
  }

  const tell = (steady: boolean) => {
    if (growth || begun > clock || (!handed && !steady && found < 0 && clock < ACTS.first)) { readout.style.opacity = growth || begun > 1e8 ? '0' : readout.style.opacity; return; }
    const reach = (clock - begun) * pace;
    let count = now.order.length;
    if (found < 0) { count = 0; for (const p of now.order) if (now.litAt[p] <= reach) count++; }
    const last = now.order[Math.max(0, count - 1)];
    const text = found < 0
      ? `${count} of ${COUNT} places reached, up to ${worth(now.dist[last])} away`
      : `Best route: ${worth(now.dist[now.goal])}. The search looked at ${count} of ${COUNT} places.`;
    if (readout.textContent !== text) readout.textContent = text;
    readout.style.opacity = '1';
  };

  // ---- light every lantern as it should be now
  const want = [0, 0, 0];
  const lightUp = (dt: number) => {
    const reach = (clock - begun) * pace;
    if (found < 0 && reach >= now.litAt[now.goal]) {
      found = clock;
      now.route.forEach((p, i) => onRoute.set(p, i));
      alone = clock;
      showRoute();
      if (touched) {
        const count = now.order.length;
        say(now.goal === now.start ? 'You are already there.' : waded
          ? `Counting the water, the quickest route takes as long as ${steps(now.dist[now.goal])} on dry ground. To be sure, the search looked at ${count} of the ${COUNT} places.`
          : `The shortest route is ${steps(now.dist[now.goal])} from lantern to lantern. To be sure, the search looked at ${count} of the ${COUNT} places.`);
      }
    }
    const since = found < 0 ? 0 : calm ? 1e3 : clock - found;
    const searching = begun < 1e8;
    for (let i = 0; i < COUNT; i++) {
      want.fill(0);
      const age = reach - now.litAt[i];
      if (searching && age >= 0) {
        const fresh2 = Math.exp(-age / 1.15) * Math.exp(-since * 1.6);
        const ember = (0.62 + 0.38 * Math.exp(-age / 4)) * (found < 0 ? 1 : 1 - 0.15 * smooth(since / 2));
        for (let c = 0; c < 3; c++) want[c] = SEEN[c] * ember + FRONT[c] * fresh2;
        const k = onRoute.get(i);
        if (k !== undefined) {
          const shown = smooth((since - 0.3 - ((now.route.length - 1 - k) / now.route.length) * 1.8) / 0.5);
          for (let c = 0; c < 3; c++) want[c] += (BEST[c] - want[c]) * shown;
        }
      }
      if (searching && i === now.goal && age < 0 && handed) want.splice(0, 3, ...GOAL);
      if (growth?.joined.has(i)) want.splice(0, 3, ...PIECES[growth.pieces.find(i) % PIECES.length]);
      if (i === now.start && !growth) { want[0] = Math.max(want[0], BEST[0]); want[1] = Math.max(want[1], BEST[1]); want[2] = Math.max(want[2], BEST[2]); }
      const flicker = calm ? 1 : 1 + 0.07 * Math.sin(clock * 9.1 + i * 2.4) * Math.sin(clock * 5.3 + i);
      for (let c = 0; c < 3; c++) {
        const j = i * 3 + c;
        const speed = calm ? 1 : 1 - Math.exp(-dt * (want[c] > colours[j] ? 9 : 2.2));
        colours[j] += (want[c] - colours[j]) * speed;
        glow.array[j] = i === HUB ? 0 : colours[j] * flicker;
      }
      const j = i * 3;
      const much = colours[j] + colours[j + 1];
      // However little it lights, an ember is still a bright point
      const point = much > 0.02 ? 1 + 1.6 * Math.exp(-much * 1.6) : 0;
      look.setXYZW(i, colours[j] * point, colours[j + 1] * point, colours[j + 2] * point, 0.3);
    }
    for (let c = 0; c < 3; c++) lampLight[c] = colours[c];
    uniforms.uLamp.value.set(0.05 + lampLight[0], 0.04 + lampLight[1], 0.03 + lampLight[2]).multiplyScalar(0.75);
    glow.needsUpdate = true;
  };

  /** A point part of the way along the path between two neighbours */
  const between = (from: number, to: number, t: number, index: number, y: number) => {
    const [a, b] = [PLACES[from], PLACES[to]];
    let [ta, tb] = [a.angle, b.angle];
    if (from === HUB) ta = tb;
    if (to === HUB) tb = ta;
    if (tb - ta > Math.PI) tb -= TURN;
    if (ta - tb > Math.PI) ta -= TURN;
    // Along the ring the path runs, and through the gap in the hedge
    const [r, angle] = [a.radius + (b.radius - a.radius) * t, ta + (tb - ta) * t];
    at.setXYZ(index, r * Math.cos(angle), y, r * Math.sin(angle));
  };
  const fly = () => {
    const reach = (clock - begun) * pace;
    for (let i = 0; i < COUNT; i++) {
      const k = COUNT + i;
      look.setW(k, 0);
      if (growth || calm) continue;
      const from = now.parent[i];
      if (found < 0 && from >= 0 && begun < 1e8 && now.litAt[from] <= reach && now.dist[i] > now.dist[from]) {
        const t = (reach - now.dist[from]) / (Math.min(now.litAt[i], now.dist[i] + 1) - now.dist[from]);
        if (t < 0 || t > 1) continue;
        between(from, i, t, k, FLAME + 0.05);
        look.setXYZW(k, 1.5, 1.0, 0.5, 0.17);
      }
    }
    if (found >= 0 && !calm && !growth) {
      // Sparks run the best route, from start to goal
      const n = now.route.length - 1;
      const lights = Math.min(COUNT, Math.ceil(n / 3.2));
      for (let j = 0; j < lights; j++) {
        const s = ((clock - found) * 2.4 + (j * n) / lights) % Math.max(1, n);
        const leg = Math.min(n - 1, Math.floor(s));
        if (leg < 0) break;
        between(now.route[leg], now.route[leg + 1], s - leg, COUNT + j, 0.42);
        const show = smooth((clock - found - 2) / 1.5);
        look.setXYZW(COUNT + j, 1.8 * show, 1.5 * show, 1.0 * show, 0.16);
      }
    }
    if (growth) {
      GAPS.forEach(({ u, v }, k) => {
        const age = clock - opened[k];
        if (opened[k] < 0 || age > 2 || k >= COUNT * 2) return;
        const index = COUNT + (k % COUNT);
        between(u, v, 0.5, index, 0.2 + age * 0.3);
        const b = (1 - age / 2) ** 2;
        look.setXYZW(index, 0.7 * b, 1.5 * b, 1.7 * b, 0.34);
      });
    }
    flies.forEach((q, i) => {
      const [k, t] = [SPARKS + i, clock * 0.23 + q.k];
      at.setXYZ(k, q.x + Math.sin(t * 1.3) + 0.4 * Math.sin(t * 3.1), q.y + 0.25 * Math.sin(t * 2.3), q.z + Math.cos(t * 1.1) + 0.4 * Math.cos(t * 2.7));
      const b = Math.max(0, Math.sin(clock * 1.1 + q.k * 7)) ** 3 * 0.5;
      look.setXYZW(k, 0.75 * b, 1.0 * b, 0.3 * b, 0.1);
    });
    at.needsUpdate = look.needsUpdate = true;
  };

  // ---- how to stand back
  const rest = { rise: 0.9, away: 40, x: 0, z: 0 };
  const view = { ...rest };
  /** Where the view is easing to, and how much further it has to turn */
  const aim = { ...rest, turn: 0 };
  let tall = false;
  /** Heights on the screen that are clear of the words above and the buttons below: −1 bottom, 1 top */
  const CLEAR = { top: 0.84, bottom: -0.64 };
  const HALF = Math.tan((20 * Math.PI) / 180);
  /** On a wide screen the whole circle fits between the words and the buttons */
  const standBack = () => {
    const aspect = stage.size.w / stage.size.h;
    tall = aspect < 0.8;
    Object.assign(rest, tall ? { rise: 1.1, away: 42, z: -0.6 } : { rise: 0.86 });
    if (!tall) {
      const edge = MAZE_RADIUS + 0.35;
      const [s, c] = [Math.sin(rest.rise), Math.cos(rest.rise)];
      const height = (z: number) => ((rest.z - z) * s) / ((rest.away + (rest.z - z) * c) * HALF);
      for (let i = 0; i < 60; i++) {
        // Slide until the near edge is right, then step back until the far edge is
        rest.z += (CLEAR.bottom - height(edge)) * 6;
        rest.away += (height(-edge) - CLEAR.top) * 8;
      }
      rest.away = Math.max(rest.away, edge / (HALF * aspect * 0.94));
    }
    Object.assign(view, rest);
    Object.assign(aim, rest, { turn: 0 });
  };
  /** On a tall one, turn and step back until the whole route can be seen */
  const showRoute = () => {
    if (!tall) return;
    let best = Infinity;
    for (let i = -24; i < 24; i++) {
      const by = (i / 48) * TURN;
      const [c, s] = [Math.cos(turn + by), Math.sin(turn + by)];
      const across = now.route.map((p) => PLACES[p].x * c - PLACES[p].z * s);
      const deep = now.route.map((p) => PLACES[p].x * s + PLACES[p].z * c);
      const [x0, x1, z0, z1] = [Math.min(...across), Math.max(...across), Math.min(...deep), Math.max(...deep)];
      const wide = (x1 - x0) / 2 + 1.1;
      const long = (z1 - z0) / 2 + 1.1;
      const away = Math.max(38, Math.max(wide / (HALF * (stage.size.w / stage.size.h)), (long * Math.sin(rest.rise)) / (HALF * 0.52)) + long * Math.cos(rest.rise));
      if (away + Math.abs(by) * 1.5 < best) {
        best = away + Math.abs(by) * 1.5;
        const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
        Object.assign(aim, { away, turn: by, x: x * c + z * s, z: z * c - x * s });
      }
    }
    if (calm) { turn += aim.turn; aim.turn = 0; Object.assign(view, { away: aim.away, x: aim.x, z: aim.z }); }
  };
  const ease = (dt: number) => {
    const k = 1 - Math.exp(-dt * 1.3);
    for (const key of ['away', 'x', 'z'] as const) view[key] += (aim[key] - view[key]) * k;
    turn += aim.turn * k;
    aim.turn -= aim.turn * k;
  };
  const focus = new THREE.Vector3();
  const place = () => {
    const k = smooth(near);
    // Pull back by equal ratios, so that the climb looks steady
    const away = Math.exp(Math.log(view.away) * (1 - k) + Math.log(tall ? 5.2 : 3.9) * k);
    const reach = (away - 3.9) / (view.away - 3.9);
    const rise = Math.min(1.45, Math.max(0.6, view.rise + tilt)) * (1 - k) + 0.8 * k;
    // Beside the lantern you look out from the middle, and the climb swings you round
    const yaw = turn + 2.75 * smooth(swing);
    focus.set(first.x * (1 - reach) + view.x * reach, 0.15 * (1 - reach), first.z * (1 - reach) + view.z * reach);
    camera.position.set(
      focus.x + away * Math.cos(rise) * Math.sin(yaw), focus.y + away * Math.sin(rise), focus.z + away * Math.cos(rise) * Math.cos(yaw),
    );
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    uniforms.uRay.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    uniforms.uProject.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  };

  settle();
  if (calm) hand();

  stage.run((dt, time) => {
    clock = time;
    while (acts.length && clock > acts[0].at) acts.shift()!.go();
    uniforms.uClock.value = calm ? 0 : clock;
    uniforms.uShow.value = calm ? 1 : smooth(clock / 2.2);
    full += Math.sign((flooded ? 1 : 0) - full) * Math.min(Math.abs((flooded ? 1 : 0) - full), calm ? 1 : dt / 4);
    uniforms.uFlood.value = smooth(full);
    if (!calm) {
      const climb = handed ? 2.5 : 9;
      if (clock > ACTS.rise || handed) near = Math.max(0, near - dt / climb);
      if (clock > ACTS.rise || handed) swing = Math.max(0, swing - dt / (climb * 1.5));
      turn += (spin + 0.006) * dt;
      spin *= Math.exp(-dt * 3);
      grow();
      let moved = false;
      for (let k = 0; k < GAPS.length; k++) {
        const gap = aims[k] - heights[k];
        if (!gap) continue;
        heights[k] += Math.sign(gap) * Math.min(Math.abs(gap), dt / 1.1);
        moved = true;
      }
      if (moved) drawHedges();
      if (handed && found >= 0 && clock - alone > REST) {
        alone = clock;
        touched = false;
        say(HINT);
        const next = Math.random();
        if (next < 0.14) regrow(true);
        else if (next < 0.4) tide(!flooded, true);
        else {
          const here = PLACES[now.goal];
          const far = PLACES.flatMap((p, i) => (Math.hypot(p.x - here.x, p.z - here.z) > 11 ? [i] : []));
          setOut(now.goal, far[Math.floor(Math.random() * far.length)], clock);
        }
      }
    }
    lightUp(dt);
    ease(dt);
    fly();
    tell(calm);
    row.style.opacity = !handed ? '0' : growth ? '.3' : '1';
    const label = flooded ? 'Drain the paths' : 'Flood the paths';
    if (water.textContent !== label) water.textContent = label;
    paint(lightPainter, light);
    place();
  }, () => {
    camera.fov = 40;
    camera.near = 0.3;
    camera.far = 120;
    camera.updateProjectionMatrix();
    standBack();
    if (found >= 0) showRoute();
    uniforms.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / stage.rows;
    uniforms.uRows.value = stage.rows / 2;
  });

  const pointer = new THREE.Vector2();
  const rays = new THREE.Raycaster();
  return {
    drag(dx, dy) {
      aim.turn = 0;
      turn -= dx * 0.004;
      tilt = Math.max(-0.4, Math.min(0.45, tilt + dy * 0.003));
      if (!calm) spin = -dx * 0.03;
      alone = clock;
    },
    tap(x, y) {
      if (growth) return;
      pointer.set((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2);
      rays.setFromCamera(pointer, camera);
      const { origin: o, direction: d } = rays.ray;
      const t = (HEDGE / 2 - o.y) / d.y;
      const [px, pz] = [o.x + d.x * t, o.z + d.z * t];
      const from = found >= 0 ? now.goal : now.start;
      let goal = HUB;
      if (Math.hypot(px, pz) > 2.6) {
        let best = Infinity;
        PLACES.forEach((p, i) => { const far = Math.hypot(p.x - px, p.z - pz); if (i !== HUB && far < best) { best = far; goal = i; } });
      }
      hand();
      touched = true;
      setOut(from, goal, clock);
    },
    dispose() {
      veil.remove();
      panel.remove();
      spare.forEach((s) => s.dispose());
      stage.dispose();
    },
  };
}
