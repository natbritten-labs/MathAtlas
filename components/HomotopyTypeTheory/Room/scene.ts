import * as THREE from 'three';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { createPile, part, PLACES, plantFlower, sunk } from '@/lib/homotopy-type-theory/flower';
import { COLUMNS, createPull, evenly, GOLD, lengthOf, loopLength, RING, sweep, tautLength, tautPath, THICK, THIN, turnsOf, type Place } from '@/lib/homotopy-type-theory/ropes';
import { createPanel } from './panel';
import * as glsl from './shaders';
import { band, createRack, tube } from './silk';
import { CARRIED, figures, FIRST_THROW, held, INVITE, LED, MOST, PULLED, reeled, RELEASED, STILL, threw, THROWN, TIMES, wound } from './words';

const RAD = Math.PI / 180, TURN = 2 * Math.PI;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pace = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** From the golden column: how far the ring is, how near the golden rope's middle line can come, and the most turns */
const D = Math.hypot(...GOLD.at), NEAR = GOLD.r + THICK, MOST_TURNS = 4;
/** Half the thickness of a rope you throw yourself, and how many may lie there at once */
const OWN = 0.078, GUESTS = 9;

/** The square of floor that is drawn from above for the shadows, when the flower is out and when it is not */
const WIDE = { x: 0, z: 0, half: 9.4 }, CLOSE = { x: 3.3, z: 0, half: 4.6 };

/** Where to look from: round the court and up, in degrees; the place looked at; half the height of the view there; the lens; and how far down the picture to put it */
interface Pose { az: number; el: number; x: number; y: number; half: number; fov: number; low: number }
const between = (a: Pose, b: Pose, t: number): Pose => ({
  az: mix(a.az, b.az, t), el: mix(a.el, b.el, t), x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), low: mix(a.low, b.low, t),
  half: Math.exp(mix(Math.log(a.half), Math.log(b.half), t)), fov: Math.exp(mix(Math.log(a.fov), Math.log(b.fov), t)),
});

/** Dyes, each as the two colours of its strands. Every rank of the flower has its own family, and goes from one to the next round the ring. */
const FAMILIES: [string, string][][] = [
  [['#123a86', '#1c57a8'], ['#0d6f74', '#1f9a8a'], ['#1b2f7c', '#3350a6'], ['#0a7f6b', '#39ab8c']],
  [['#a30f22', '#c8262f'], ['#c23a5c', '#e07a8e'], ['#8c0d2e', '#b91d3c'], ['#cf4f5c', '#eb9a96']],
  [['#cdb98f', '#e2d0ab'], ['#d67a0c', '#f0a02c'], ['#d3ab86', '#e6c6a4']],
  [['#5b1a5e', '#7e2f7c'], ['#8c2a1a', '#c0512a'], ['#4b1c66', '#70408f']],
];
const OWN_DYES: [string, string][] = [['#e9dcc0', '#faf3e0'], ['#c81e3a', '#e8525c'], ['#15857a', '#46bda4'], ['#d9771a', '#f2ab45'], ['#2a4bb0', '#5b83dd'], ['#a83a86', '#d674b4']];

interface Guest { path: Place[]; length: number; now: number; to: number; rate: number; mode: 'free' | 'carried' | 'pulled' | 'tight'; pull: ReturnType<typeof createPull> | null; born: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const tall = container.clientHeight > container.clientWidth;
  const stage = createStage(container, {
    calm, glow: 0,
    bloom: { strength: 0.16, radius: 0.55, threshold: 1.0 },
    sharpness: { max: small ? 2 : 1.5, min: 0.75 },
  });
  if (!stage) return null;
  const { camera, size, renderer } = stage;
  const scene = new THREE.Scene();
  // The same dark that the far floor fades to
  scene.background = new THREE.Color().setRGB(0.0075 / 1.022, 0.0105 / 1.022, 0.022 / 1.022);

  // ---- what the shaders share
  const T = TIMES;
  const GRAIN = small ? 1024 : 2048;
  const above = (type: THREE.TextureDataType, colours: boolean) => new THREE.WebGLRenderTarget(GRAIN, GRAIN, { type, depthBuffer: colours, generateMipmaps: colours, minFilter: colours ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const [top, dye] = [above(THREE.HalfFloatType, false), above(THREE.UnsignedByteType, true)];
  const light = new THREE.WebGLRenderTarget(GRAIN / 2, GRAIN / 2, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const wide = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const stone = new THREE.WebGLRenderTarget(1024, 1024, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, depthBuffer: false });
  const shared = {
    uColumn: { value: COLUMNS.map((c) => new THREE.Vector3(c.at[0], -c.at[1], c.r)) }, uTop: { value: top.texture }, uDye: { value: dye.texture }, uLit: { value: light.texture }, uPlan: { value: new THREE.Vector3(WIDE.x, WIDE.z, WIDE.half) }, uStone: { value: stone.texture },
    uLamp: { value: new THREE.Vector3() }, uPool: { value: new THREE.Vector3(0.2, 1.2, 11.5) }, uWave: { value: new THREE.Vector2() }, uMoon: { value: new THREE.Vector3(0.22, 0.56, -0.80).normalize() }, uDawn: { value: 1 },
    uClock: { value: 0 }, uPuff: { value: -1 }, uDot: { value: 2 }, uFoot: { value: new THREE.Vector3(GOLD.at[0], -GOLD.at[1], GOLD.r) }, uWound: { value: new THREE.Vector4() }, uGrip: { value: new THREE.Vector2(Math.acos(NEAR / D), 0) },
  };
  const made: { dispose(): void }[] = [top, dye, light, wide, stone];
  const stuff = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}, own: Record<string, THREE.IUniform> = {}) => {
    const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...own }, ...more });
    made.push(m);
    return m;
  };
  const add = (thing: THREE.Object3D, order: number, to: THREE.Object3D = scene) => { thing.frustumCulled = false; thing.renderOrder = order; to.add(thing); return thing; };

  // ---- the ropes: the flower, and then the golden one and those that visitors throw
  const silk = plantFlower(), F = silk.length, GOLDEN = 0;
  const flower = createRack(F, PLACES), rack = createRack(1 + GUESTS, PLACES);
  made.push(flower, rack);
  const heights = [new Float32Array(F * PLACES), new Float32Array((1 + GUESTS) * PLACES)];
// Bundles, from the lowest to the topmost
  const order = Array.from({ length: silk[F - 1].bundle + 1 }, (_, b) => silk.flatMap((v, i) => (v.bundle === b ? [i] : []))).sort((a, b) => [0, 2, 3, 1][silk[a[0]].tier] - [0, 2, 3, 1][silk[b[0]].tier]);
  const a3 = new THREE.Color(), b3 = new THREE.Color();
  silk.forEach((s, i) => {
    s.path.forEach((p, k) => flower.track.set(p, 2 * (i * PLACES + k)));
    flower.setRope(i, s.length, THIN, false);
    // Neighbours go from one dye towards the next, and each bundle is lighter on one side
    const family = FAMILIES[s.tier], at = s.bundle % family.length, shade = 0.5 + 0.5 * s.across;
    const [one, two] = [family[at], family[(at + 1) % family.length]];
    a3.set(one[0]).lerp(b3.set(two[0]), 0.28 * shade);
    const c = a3.clone();
    a3.set(one[1]).lerp(b3.set(two[1]), 0.28 * shade);
    const light = mix(0.72, 1.12, shade);
    flower.setDye(i, c.multiplyScalar(light), a3.multiplyScalar(light));
  });
  flower.sent();
  rack.setDye(GOLDEN, a3.set('#f0a21c'), b3.set('#ffc23e'));

  const above3 = new THREE.Scene();
  const planEye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 20);
  planEye.up.set(0, 0, -1);
  const frameFloor = ({ x, z, half }: typeof WIDE) => {
    if (shared.uPlan.value.z === half && planEye.top === half) return;
    shared.uPlan.value.set(x, z, half);
    Object.assign(planEye, { left: -half, right: half, top: half, bottom: -half });
    planEye.position.set(x, 10, z);
    planEye.lookAt(x, 0, z);
    planEye.updateProjectionMatrix();
    planEye.updateMatrixWorld();
  };
  const most = { depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
  const bands = ([[flower, 130, 0], [rack, 260, 1]] as const).map(([r, long, golden]) => {
    const maps = { uTrack: { value: r.trackMap }, uHigh: { value: r.highMap } };
    const around = golden ? 20 : small ? 8 : 12;
    add(new THREE.Mesh(r.wear(tube(golden ? 420 : small ? 110 : 150, around)), stuff(glsl.ROPE_VERTEX, glsl.ROPE_FRAGMENT, {}, { ...maps, uGolden: { value: golden } })), 0);
    const strips = new THREE.Mesh(r.wear(band(long)), undefined as unknown as THREE.Material);
    add(strips, 0, above3);
    return { strips, high: stuff(glsl.BAND_VERTEX, glsl.HIGH_FRAGMENT, most, maps), dyed: stuff(glsl.BAND_VERTEX, glsl.DYE_FRAGMENT, { side: THREE.DoubleSide }, maps) };
  });

  // ---- the court
  const columnStuff = stuff(glsl.SURFACE_VERTEX, glsl.COLUMN_FRAGMENT);
  for (const c of COLUMNS) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r, 8.4, 72), columnStuff);
    shaft.position.set(c.at[0], 4.2, -c.at[1]);
    shaft.updateMatrixWorld();
    add(shaft, 1);
  }
  // A bronze ring on short posts, so that it stands above the ropes that come out from under it
  const bronze = stuff(glsl.SURFACE_VERTEX, glsl.RING_FRAGMENT);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.072, 28, 120), bronze);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.35;
  add(ring, 1);
  const post = new THREE.LatheGeometry([[0.045, 0], [0.045, 0.02], [0.022, 0.045], [0.018, 0.12], [0.03, 0.16], [0.018, 0.2], [0.022, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(post, bronze), a = ((i + 0.5) / 6) * TURN; m.position.set(0.6 * Math.cos(a), 0, 0.6 * Math.sin(a)); add(m, 1); }
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 96, 1, true), stuff(glsl.SURFACE_VERTEX, glsl.RING_FRAGMENT, { side: THREE.BackSide }));
  well.position.y = -0.6;
  add(well, 1);
  // The floor, three steps up, and the arcade. What stands between the eye and the court is left out.
  const paved = stuff(glsl.SURFACE_VERTEX, glsl.FLOOR_FRAGMENT), risen = stuff(glsl.SURFACE_VERTEX, glsl.FLOOR_FRAGMENT, { side: THREE.BackSide });
  [[0.42, 10.6], [10.6, 11.4], [11.4, 12.2], [12.2, 13.02]].forEach(([from, to], i) => {
    const tread = new THREE.Mesh(new THREE.RingGeometry(from, to, 160), paved);
    tread.rotation.x = -Math.PI / 2;
    tread.position.y = 0.22 * i;
    add(tread, 2);
    if (!i) return;
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(from, from, 0.22, 160, 1, true), risen);
    riser.position.y = 0.22 * i - 0.11;
    add(riser, 2);
  });
  const arcade = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 7, 208, 1, true), stuff(glsl.SURFACE_VERTEX, glsl.ARCADE_FRAGMENT, { side: THREE.BackSide }));
  arcade.position.y = 4.16;
  add(arcade, 2);
  const specks = new THREE.BufferGeometry(), MOTES = small ? 260 : 560;
  specks.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
  specks.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: MOTES * 4 }, (_, i) => (Math.floor(i / 4) * [0.7548776662, 0.5698402910, 0.8191725134, 0.6710436067][i % 4] + 0.37) % 1), 4));
  add(new THREE.Points(specks, stuff(glsl.DUST_VERTEX, glsl.DUST_FRAGMENT, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), 4);

  const bench = new THREE.Scene();
  const graver = stuff(glsl.FILL_VERTEX, glsl.STONE_FRAGMENT, { depthTest: false }), lighter = stuff(glsl.FILL_VERTEX, glsl.LIT_FRAGMENT, { depthTest: false, depthWrite: false });
  const filler = screenFiller(graver);
  bench.add(filler);
  const settle = { uWide: { value: wide.texture }, uStep: { value: new THREE.Vector2() }, uWords: { value: tall ? 0.72 : 0 } };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: glsl.FILL_VERTEX, fragmentShader: glsl.SETTLE_FRAGMENT, uniforms: settle, depthTest: false })));
  /** Each pixel is made from several. A phone has small pixels already. */
  const finer = small ? 1 : clamp(2 / Math.min(window.devicePixelRatio || 1, 1.5), 1.2, 2);
  const draw = (what: THREE.Scene, eye: THREE.Camera, to: THREE.WebGLRenderTarget) => { renderer.setRenderTarget(to); renderer.render(what, eye); renderer.setRenderTarget(null); };
  draw(bench, camera, stone);
  filler.material = lighter;
  const drawCourt = () => {
    const k = (finer * stage.rows) / size.h, [w, h] = [Math.round(size.w * k), Math.round(size.h * k)];
    if (wide.width !== w || wide.height !== h) wide.setSize(w, h);
    settle.uStep.value.set((0.25 * finer) / w, (0.25 * finer) / h);
    draw(scene, camera, wide);
  };
  const drawLight = () => { shared.uLit.value = null as unknown as THREE.Texture; draw(bench, camera, light); shared.uLit.value = light.texture; };
  /** The picture from above is made again when a rope has moved */
  const lookDown = () => {
    renderer.setClearColor(0x000000, 0);
    frameFloor(!free && (clock < T.flower - 0.8 || (clock > T.gold - 0.3 && clock < T.hint - 1.2)) ? CLOSE : WIDE);
    for (const b of bands) b.strips.material = b.high;
    shared.uTop.value = null as unknown as THREE.Texture;
    draw(above3, planEye, top);
    shared.uTop.value = top.texture;
    for (const b of bands) b.strips.material = b.dyed;
    shared.uDye.value = null as unknown as THREE.Texture;
    draw(above3, planEye, dye);
    shared.uDye.value = dye.texture;
  };

  // ---- the state of things
  let free = calm;
  let clock = 0;
  const now = new Float32Array(F), goal = new Float32Array(F), wait = new Float32Array(F), speed = new Float32Array(F).fill(0.3);
  let all = 0; // whether the flower is out
  const look = { az: 0, el: 0, azTo: 0, elTo: 0 };
  let over = 0, overTo = 0;
  let puff = -99;
  /** The ring of light that runs out as the ropes are thrown, and back as they come home */
  const wave = { from: -99, over: 6, out: true };
  let pulling = calm; // whether the golden rope is being pulled in
  let quiet = 0; // seconds since anybody did anything
  const guests: (Guest | null)[] = Array(GUESTS).fill(null);
  let last = -1; // the rope thrown last
  let threwSoFar = 0;
  let holding = false;
  let side = 0; // which way round the next rope goes
  /** The golden rope: a loose loop that is pulled in, and after that always the shortest rope to its far end */
  const gold = { mode: 'none' as 'none' | 'loose' | 'tight', pull: null as ReturnType<typeof createPull> | null, slack: 1, first: 1, out: 0, angle: 0, to: 0, closed: 0, blend: 1, was: null as Place[] | null };

  const looseLoop = (): Place[] => {
    const [cx, cy] = GOLD.at, line: Place[] = [];
    for (let i = 0; i <= 400; i++) {
      const t = i / 400, a = Math.PI + TURN * t, far = Math.pow(Math.abs(Math.cos(Math.PI * t)), 1.7);
      const r = mix(1.72 + 0.16 * Math.sin(5 * TURN * t + 0.6) * Math.sin(Math.PI * t), D, far) ;
      line.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    line[0] = [...RING]; line[400] = [...RING];
    return evenly(line, PLACES);
  };
  const layGold = () => { gold.mode = 'loose'; gold.pull = createPull(looseLoop(), COLUMNS.slice(0, 1), THICK); gold.slack = 1; gold.out = 0; gold.first = lengthOf(gold.pull.points); gold.closed = 0; gold.angle = gold.to = TURN; };
  const goldTight = (n: number) => { gold.mode = 'tight'; gold.angle = gold.to = n * TURN; gold.slack = 0; gold.blend = 1; gold.was = null; };
  /** How far from the column the free end is while it is carried round */
  const reach = (angle: number) => { const s = Math.sin(angle / 2); return mix(D, 1.75, Math.pow(s * s, 0.7)); };
  const goldLength = () => (gold.mode === 'loose' ? lengthOf(gold.pull!.points) : gold.mode === 'tight' ? tautLength(D, NEAR, reach(gold.angle), gold.angle) : 0);
  const atRest = () => gold.mode === 'tight' && Math.abs(gold.angle - gold.to) < 1e-4;

  const throwAll = (fast = 1) => {
    all = 1;
    Object.assign(wave, { from: clock + 0.3, over: 6.5 / fast, out: true });
    silk.forEach((s, i) => {
      // The inmost curls open first, and the outermost last
      goal[i] = s.length; wait[i] = calm ? 0 : ((Math.PI - Math.abs(s.angle)) * 0.16 + [1.5, 0.8, 0, 1.1][s.tier] + 0.09 * (1 + s.across)) / fast; speed[i] = 0.85 * fast;
    });
  };
  const reelAll = () => { all = 0; silk.forEach((_, i) => { goal[i] = 0; wait[i] = 0; speed[i] = 1; }); drawn.from = clock; drawn.start.set(now); drawn.on = true; Object.assign(wave, { from: clock, over: drawn.over, out: false }); };
  /** All of them in one wave: the outermost start first, and the inmost are home last */
  const drawn = { on: false, from: 0, start: new Float32Array(F), over: 6.6 };

  // ---- laying the ropes on each other
  const pile = createPile();
  let stir = 2; // seconds for which something may still be moving
  const layAll = () => {
    pile.clear();
    for (const row of order) {
      const out = row.filter((i) => now[i] > 0.02);
      for (const i of out) pile.lay(flower.track, 2 * i * PLACES, silk[i].length, THIN, heights[0], i * PLACES);
      for (const i of out) pile.leave(flower.track, 2 * i * PLACES, silk[i].length, now[i], THIN, heights[0], i * PLACES);
    }
    for (let g = 0; g <= GUESTS; g++) {
      const k = (g + 1) % (GUESTS + 1), thick = k === GOLDEN ? THICK : OWN;
      if (k === GOLDEN ? gold.mode !== 'loose' : !guests[k - 1]) continue;
      pile.lay(rack.track, 2 * k * PLACES, rack.put.aRope.getY(k), thick, heights[1], k * PLACES);
      if (k !== GOLDEN) pile.leave(rack.track, 2 * k * PLACES, rack.put.aRope.getY(k), rack.put.aNow.getX(k), thick, heights[1], k * PLACES);
    }
  };
  /** A tight rope stands clear of the floor where it goes round a column, each turn on top of the one before */
  const lifts = new Float32Array((1 + GUESTS) * PLACES), flat = new Float32Array(2 * PLACES), rest = new Float32Array(PLACES);
  const winding = (path: Place[], low: number, step: number, thick: number, taut: number, lifted: boolean, k: number) => {
    const out = heights[1], n = path.length;
    let turn = 0, whole = 0;
    const turns = new Float32Array(n), near = new Float32Array(n);
    const close = COLUMNS.map((c) => c.r + thick);
    for (let i = 1; i < n; i++) {
      for (let c = 0; c < COLUMNS.length; c++) {
        const [cx, cy] = COLUMNS[c].at, far = Math.hypot(path[i][0] - cx, path[i][1] - cy);
        if (far < close[c] * 1.03) { turn += Math.abs(sweep([path[i - 1], path[i]], COLUMNS[c].at)); near[i] = 1; }
      }
      turns[i] = turn;
    }
    whole = turn;
    const first = near.indexOf(1), final = near.lastIndexOf(1);
    // Where silk lies in the way, it goes over the silk
    path.forEach((p, i) => flat.set(p, 2 * i));
    pile.lay(flat, 0, lengthOf(path), thick, rest, 0);
    const lip = 0.11 + thick * 0.5, end = lifted ? low * 0.75 : lip;
    for (let i = 0; i < n; i++) {
      let h: number;
      const inn = Math.hypot(...path[i]);
      if (first < 0) h = mix(lip, end, smooth(i / (n - 1)));
      else if (i < first) h = mix(lip, low, i / first);
      else if (i > final) h = mix(low + (step * whole) / TURN, end, (i - final) / Math.max(1, n - 1 - final));
      else h = low + (step * turns[i]) / TURN;
      // Both ends pass under the ring, and go down
      h = Math.min(h, lip + 0.01 + 0.35 * Math.max(0, inn - 0.62));
      h -= sunk(inn);
      const at = k * PLACES + i;
      lifts[at] += ((near[i] ? 0 : rest[i]) - lifts[at]) * (calm ? 1 : 0.15);
      if (!near[i]) h = mix(h, Math.max(h, lifts[at]), smooth((Math.hypot(path[i][0] - GOLD.at[0], path[i][1] - GOLD.at[1]) - NEAR) / 1.3));
      out[k * PLACES + i] = mix(out[k * PLACES + i], h, taut);
    }
    return whole;
  };
  const store = (k: number, path: Place[]) => { for (let i = 0; i < PLACES; i++) { rack.track[2 * (k * PLACES + i)] = path[i][0]; rack.track[2 * (k * PLACES + i) + 1] = path[i][1]; } };

  const moveGold = (dt: number) => {
    if (gold.mode === 'none') { rack.put.aNow.setX(GOLDEN, 0); rack.put.aNow.needsUpdate = true; shared.uGrip.value.y = 0; return; }
    let path: Place[], isHeld = true;
    if (gold.mode === 'loose') {
      const pull = gold.pull!, before = lengthOf(pull.points), least = loopLength(D, NEAR, 1);
      if (!gold.closed) {
        const left = before - least;
        if (pull.pull(dt * clamp(left * 1.7, 0.22, 2.6), 22) || left < 0.02) { gold.closed = clock; puff = clock; }
      }
      path = pull.points;
      gold.slack = clamp((lengthOf(path) - least) / (gold.first - least), 0, 1);
      if (gold.closed && clock - gold.closed > 0.25) { gold.was = path.map((p): Place => [...p]); gold.mode = 'tight'; gold.blend = 0; gold.slack = 0; }
    } else {
      const step = gold.to - gold.angle;
      if (Math.abs(step) > 1e-4) {
        // One end is carried round at a walk, slower as it leaves the ring and comes back to it
        const inTurn = ((gold.angle % TURN) + TURN) % TURN, slow = 0.35 + 0.65 * Math.sin(inTurn / 2);
        gold.angle += Math.sign(step) * Math.min(Math.abs(step), dt * 4.4 * Math.max(slow, 0.35));
        isHeld = Math.abs(gold.to - gold.angle) < 1e-4;
        if (isHeld) { gold.angle = gold.to; if (Math.abs(gold.to) > 1) puff = clock; }
      }
      path = tautPath(GOLD.at, NEAR, reach(gold.angle), gold.angle, PLACES);
      if (gold.blend < 1 && gold.was) { gold.blend = Math.min(1, gold.blend + dt * 2.5); path = path.map((p, i): Place => [mix(gold.was![i][0], p[0], smooth(gold.blend)), mix(gold.was![i][1], p[1], smooth(gold.blend))]); }
    }
    store(GOLDEN, path);
    const length = lengthOf(path), taut = smooth(1 - gold.slack * 1.6);
    const climb = THICK * 2.06, touching = winding(path, 0.62, climb, THICK, taut, !isHeld, GOLDEN);
    shared.uWound.value.set(0.62, climb / TURN, touching, Math.sign(gold.angle));
    shared.uGrip.value.y = touching > 0 ? taut : 0;
    rack.setRope(GOLDEN, length, THICK, isHeld);
    rack.put.aNow.setX(GOLDEN, length);
    rack.put.aNow.needsUpdate = true;
  };

  // ---- ropes that visitors throw
  const slackOf = new Float32Array(GUESTS);
  let waiting = -1; // a rope whose ends are to be held as soon as it has landed
  /** A route to a place, on the chosen side of the golden column */
  const routeTo = (to: Place, way: number): Place[] => {
    const [cx, cy] = GOLD.at, a0 = Math.PI, far = Math.max(NEAR + 0.12, Math.hypot(to[0] - cx, to[1] - cy));
    let a = Math.atan2(to[1] - cy, to[0] - cx) - a0;
    a -= TURN * Math.round(a / TURN);
    if (way && Math.sign(a) !== way) a += way * TURN;
    const big = clamp(Math.abs(a) / TURN, 0, 1), line: Place[] = [];
    for (let i = 0; i <= 240; i++) {
      const t = i / 240, turn = a0 + a * smooth(t) * (1 - 0.06 * Math.sin(TURN * t));
      const r = mix(D, far, t) - big * Math.sin(Math.PI * t) * Math.max(0, mix(D, far, t) - 1.9) * 0.9 + (0.10 + 0.16 * (1 - big)) * Math.sin(2.5 * TURN * t) * Math.sin(Math.PI * t);
      const rr = Math.max(NEAR + 0.1, r);
      line.push(part([cx + rr * Math.cos(turn), cy + rr * Math.sin(turn)], COLUMNS.slice(1), OWN * 1.2));
    }
    line[0] = [...RING];
    return line;
  };
  const putGuest = (k: number, path: Place[], now0: number) => {
    const g = guests[k]!;
    g.path = evenly(path, PLACES);
    g.length = lengthOf(g.path);
    store(k + 1, g.path);
    g.now = Math.min(now0, g.length);
  };
  const newGuest = (path: Place[], out: number, speed0 = 1): number => {
    // The oldest gives up its place
    let k = guests.indexOf(null);
    if (k < 0) k = guests.reduce((o, g, i) => (g!.born < guests[o]!.born ? i : o), 0);
    guests[k] = { path, length: 0, now: 0, to: 0, rate: speed0, mode: 'free', pull: null, born: ++threwSoFar };
    putGuest(k, path, out);
    guests[k]!.to = guests[k]!.length;
    const pair = OWN_DYES[(threwSoFar - 1) % OWN_DYES.length];
    rack.setDye(k + 1, a3.set(pair[0]), b3.set(pair[1]));
    last = k;
    return k;
  };
  const reelGuest = (k: number) => { const g = guests[k]; if (!g) return; g.mode = 'free'; g.pull = null; g.to = 0; g.rate = Math.max(1.4, g.length / 2.6); };
  /** The far end is carried back to the ring, by the nearer way round */
  const carry = (k: number) => {
    const g = guests[k];
    if (!g || g.mode !== 'free' || g.to === 0) return;
    const end = g.path[PLACES - 1], [cx, cy] = GOLD.at, gone = sweep(g.path, GOLD.at), whole = TURN * Math.round(gone / TURN), far = Math.hypot(end[0] - cx, end[1] - cy);
    const back = Array.from({ length: 121 }, (_, i): Place => {
      const t = i / 120, a = Math.PI + mix(gone, whole, t), r = Math.max(NEAR + 0.1, mix(far, D, smooth(t)));
      return part([cx + r * Math.cos(a), cy + r * Math.sin(a)], COLUMNS.slice(1), OWN * 1.2);
    });
    back[120] = [...RING];
    const out = g.length;
    putGuest(k, [...g.path, ...back.slice(1)], out);
    Object.assign(g, { to: g.length, rate: Math.max(2, (g.length - out) / 1.3), mode: 'carried' });
    if (calm) { g.now = g.length; }
  };
  const settled = (g: Guest) => { const loop = g.path; return held(turnsOf(loop, GOLD.at), COLUMNS.slice(1).some((c) => turnsOf(loop, c.at) !== 0)); };
  const moveGuests = (dt: number) => {
    guests.forEach((g, k) => {
      const row = k + 1;
      if (!g) { rack.put.aNow.setX(row, 0); return; }
      const gap = g.to - g.now;
      g.now += clamp(gap, -g.rate * dt * (0.6 + Math.min(1, g.now / 2)), g.rate * dt * (0.5 + Math.min(1.6, Math.abs(gap))));
      if (calm) g.now = g.to;
      if (g.mode === 'carried' && g.now > g.length - 0.01) { g.mode = 'pulled'; g.pull = createPull(g.path, COLUMNS, OWN); say(settled(g)); }
      if (k === waiting && g.to > 0 && g.now > g.length - 0.02) { waiting = -1; if (holding) { carry(k); say(CARRIED); } }
      let taut = 0;
      if (g.mode === 'pulled') {
        let done = false;
        for (let i = 0; i < (calm ? 600 : 1) && !done; i++) done = g.pull!.pull(calm ? 0.05 : dt * clamp(lengthOf(g.pull!.points) * 0.45, 0.5, 4), 26);
        g.path = g.pull!.points;
        g.length = g.now = g.to = lengthOf(g.path);
        if (done) { if (g.length < 0.2) { guests[k] = null; rack.put.aNow.setX(row, 0); return; } g.mode = 'tight'; puff = clock; }
        store(row, g.path);
      }
      if (g.pull) { const around = COLUMNS.some((c) => Math.abs(sweep(g.path, c.at)) > 5); taut = around ? 1 : 0; slackOf[k] = mix(slackOf[k], g.mode === 'tight' ? 1 : 0.25 * taut, 1 - Math.exp(-dt * (calm ? 1e3 : 5))); }
      else slackOf[k] *= Math.exp(-dt * 4);
      if (slackOf[k] > 0.01) winding(g.path, 0.16, OWN * 2.06, OWN, slackOf[k], g.mode === 'free', row);
      if (g.to === 0 && g.now < 0.03) { guests[k] = null; rack.put.aNow.setX(row, 0); return; }
      rack.setRope(row, g.length, OWN, g.mode === 'pulled' || g.mode === 'tight');
      rack.put.aNow.setX(row, g.now);
    });
    rack.put.aNow.needsUpdate = true;
  };

  // ---- the eye

  const fit = (w: number, h: number) => Math.max(w / (size.w / size.h), h);
  const resting = (): Pose => (tall
    ? { az: -100, el: 42, x: 0.9, y: 0.2, half: fit(6.6, 0), fov: 36, low: -0.02 }
    : { az: -100, el: 30, x: -0.7, y: 0.4, half: fit(0, 5.9), fov: 28, low: 0.26 });
  const pose = (): Pose => {
    const high: Pose = { az: -84, el: 63, x: 0.1, y: 0, half: tall ? fit(7.2, 0) : fit(0, 6.9), fov: 24, low: tall ? 0 : 0.13 };
    const rest = resting();
    if (free) return between({ ...rest, az: rest.az + look.az, el: clamp(rest.el + look.el, 14, 86) }, { ...high, az: high.az + look.az }, over);
    const low: Pose = tall ? { az: -118, el: 24, x: 2.3, y: -0.7, half: fit(1.9, 0), fov: 42, low: 0.05 } : { az: -126, el: 18, x: 2.15, y: -0.3, half: 1.8, fov: 36, low: 0.20 };
    const low2: Pose = { ...low, az: low.az + 8, el: low.el + 8, half: low.half * 1.45 };
    const near: Pose = tall ? { az: -122, el: 27, x: 2.8, y: 0, half: fit(2.8, 0), fov: 42, low: 0.02 } : { az: -122, el: 26, x: 2.3, y: 0, half: 2.25, fov: 34, low: 0.18 };
    let p = between(low, { ...low, az: low.az + 6 }, pace(clock, 0, 8));
    p = between(p, low2, pace(clock, 5.6, 10.5));
    p = between(p, high, pace(clock, T.flower - 1.5, T.flower + 4));
    p = between(p, { ...high, az: high.az - 22, el: high.el - 7 }, pace(clock, T.flower + 2, T.gold - 1));
    p = between(p, near, pace(clock, T.gold - 2.4, T.gold + 2.2));
    p = between(p, { ...near, az: near.az + 7, el: near.el + 6 }, pace(clock, T.gold + 3, T.turns + 2));
    return between(p, rest, pace(clock, T.hint - 1.6, T.hint + 3.4));
  };
  const aim = () => {
    const p = pose(), breath = calm ? 0 : 1;
    const az = (p.az + breath * 0.9 * Math.sin(clock * 0.10)) * RAD, el = (p.el + breath * 0.4 * Math.sin(clock * 0.07)) * RAD;
    const out = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az));
    const far = p.half / Math.tan((p.fov * RAD) / 2), at = new THREE.Vector3(p.x, 0.1, -p.y);
    camera.position.copy(at).addScaledVector(out, far);
    camera.up.set(-Math.sin(el) * Math.cos(az), Math.cos(el), Math.sin(el) * Math.sin(az));
    camera.lookAt(at);
    camera.fov = p.fov;
    camera.near = Math.max(0.1, far * 0.12);
    camera.far = far + 40;
    camera.updateProjectionMatrix();
    // The words need the upper part of the picture, so the middle of the view is a little lower
    camera.projectionMatrix.elements[9] += p.low;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    shared.uDot.value = (stage.rows / size.h) * (small ? 2.4 : 2.9);
  };

  // ---- the panel, and what the visitor may do
  const tell = () => {
    const n = Math.round(gold.to / TURN);
    panel.set({ out: all > 0, held: holding, above: overTo > 0.5, least: n <= -MOST_TURNS, most: n >= MOST_TURNS });
    panel.read(figures(n, goldLength(), gold.mode === 'loose' ? 'loose' : atRest() ? 'tight' : 'walking'), free || (clock > T.gold && clock < T.hint));
  };
  const touchAll = () => { stir = 2.5; };
  const begin = () => {
    touchAll();
    quiet = 0;
    if (free) return;
    free = true;
    if (guests[0]) reelGuest(0);
    if (gold.mode === 'none') layGold();
    gold.out = gold.first;
    pulling = true;
    if (!all) throwAll(1.5);
    drawn.on = false;
    panel.controls();
  };
  const turn = (by: number) => {
    begin();
    if (gold.mode !== 'tight') goldTight(1);
    const n = Math.round(gold.to / TURN) + by;
    if (Math.abs(n) > MOST_TURNS) { say(MOST); return; }
    gold.to = n * TURN;
    if (calm) gold.angle = gold.to;
    say(wound(n));
  };
  const everyone = () => {
    begin();
    if (all) { reelAll(); guests.forEach((g, k) => { if (g && g.mode === 'free') reelGuest(k); }); say(PULLED); } else { drawn.on = false; throwAll(1.3); say(THROWN); }
  };
  const hold = () => {
    begin();
    holding = !holding;
    const g = guests[last];
    if (holding) {
      if (g && g.mode === 'free' && g.to > 0) { carry(last); say(CARRIED); } else say(FIRST_THROW);
    } else {
      let any = false;
      guests.forEach((v, k) => { if (v && v.mode !== 'free') { reelGuest(k); any = true; } });
      say(any ? RELEASED : INVITE);
    }
  };
  const seeAbove = () => { begin(); overTo = overTo > 0.5 ? 0 : 1; if (calm) over = overTo; };
  const panel = createPanel(container, tall, { turn, all: everyone, hold, above: seeAbove });
  if (calm) { all = 1; silk.forEach((s, i) => { now[i] = goal[i] = s.length; }); flower.put.aNow.array.set(now); goldTight(3); panel.controls(); say(STILL); }

  /** The one rope of the beginning: past the golden column, once round it, and away */
  const heroPath = (): Place[] => {
    const [cx, cy] = GOLD.at, line: Place[] = [];
    for (let i = 0; i <= 300; i++) {
      const t = i / 300, a = Math.PI + 8.35 * smooth(t) * (0.9 + 0.1 * t), r = mix(D, 2.9, t) - Math.sin(Math.PI * Math.min(1, t * 1.02)) * 2.25 + 0.12 * Math.sin(t * 21) * Math.sin(Math.PI * t);
      line.push([cx + Math.max(NEAR + 0.12 + 0.55 * t, r) * Math.cos(a), cy + Math.max(NEAR + 0.12 + 0.55 * t, r) * Math.sin(a)]);
    }
    line[0] = [...RING];
    return line;
  };
  let beat = 0;
  /** The opening, as it goes by itself */
  const play = () => {
    const next = [0, T.home + 1.4, T.flower - 0.7, T.pull + 0.3, T.gold - 2.9, T.gold + 1.7, T.turns + 0.4, T.turns + 2.8, T.turns + 5.3, T.hint - 0.6][beat];
    if (next === undefined || clock < next) return;
    touchAll();
    [
      () => { newGuest(heroPath(), 99); rack.setDye(1, a3.set('#b30f2b'), b3.set('#dd3a48')); },
      () => { const g = guests[0]; if (g) { reelGuest(0); g.rate = g.length / 7.4; } },
      () => throwAll(),
      reelAll,
      layGold,
      () => { gold.slack = Math.min(gold.slack, 1); pulling = true; },
      () => { gold.to = 2 * TURN; },
      () => { gold.to = 3 * TURN; },
      () => { gold.to = 2 * TURN; },
      () => throwAll(),
    ][beat]();
    beat++;
  };

  const moveFlower = (dt: number) => {
    let moved = false;
    if (drawn.on) {
      const t = calm ? 1 : (clock - drawn.from) / drawn.over;
      // Slow to start, as a weight is, and then steadily
      silk.forEach((s, i) => { now[i] = drawn.start[i] * (1 - smooth(Math.pow(clamp((t - [0, 0.24, 0.40, 0.06][s.tier] - 0.02 * (1 + s.across)) / 0.56, 0, 1), 1.1))); });
      if (t >= 1) { drawn.on = false; now.fill(0); }
      moved = true;
    } else for (let i = 0; i < F; i++) {
      if (wait[i] > 0) { wait[i] -= dt; moved = true; continue; }
      const gap = goal[i] - now[i];
      if (Math.abs(gap) < 1e-3) { now[i] = goal[i]; continue; }
      const go = speed[i] * dt * (gap > 0 ? 0.25 + 1.75 * Math.min(Math.abs(gap), 2.4 + now[i] * 0.8) : 1.2 + 1.1 * Math.min(now[i], 4));
      now[i] += calm ? gap : clamp(gap, -go, go);
      moved = true;
    }
    if (moved) { flower.put.aNow.array.set(now); flower.put.aNow.needsUpdate = true; touchAll(); }
  };
  /** When nobody does anything, one bundle after another goes home and comes out again */
  const idle = { next: 9, bundle: 3 };
  const wander = (dt: number) => {
    quiet += dt;
    if (!all || drawn.on || quiet < 7) return;
    idle.next -= dt;
    if (idle.next > 0) return;
    idle.next = 5.5;
    idle.bundle = (idle.bundle + 11) % (silk[F - 1].bundle + 1);
    silk.forEach((s, i) => { if (s.bundle === idle.bundle && goal[i] > 0) { goal[i] = 0.35; speed[i] = 0.42; wait[i] = 0.12 * (1 + s.across); back[i] = 4.6 + 0.12 * s.across; } });
  };
  const back = new Float32Array(F);

  /** The lamp goes slowly to and fro beyond the court. While the flower is out for the first time, it comes down low and sweeps across. */
  const shine = () => {
    const t = calm ? 0 : clock, sweep2 = free ? 0 : pace(t, T.flower - 2, T.flower + 1) * (1 - pace(t, T.gold - 3, T.gold));
    const way = (152 + 14 * Math.sin(t * 0.16) - sweep2 * 92 * Math.sin(Math.PI * pace(t, T.flower - 1, T.gold - 1)) + 0.4 * Math.sin(t * 2.3)) * RAD;
    const far = mix(8.6, 10, sweep2);
    shared.uLamp.value.set(far * Math.cos(way), mix(6.2, 5.0, sweep2), -far * Math.sin(way));
    shared.uDawn.value = (calm ? 1 : 0.4 + 0.6 * smooth(t / 2.5)) * (1 + 0.015 * Math.sin(t * 5.1) * Math.sin(t * 1.3)) * (1.12 + 0.6 * sweep2);
    const k = clamp((clock - wave.from) / wave.over, 0, 1);
    shared.uWave.value.set(wave.out ? 10 * k : 9 * (1 - k), calm ? 0 : 0.8 * Math.sin(Math.PI * k));
  };

  let since = 0;
  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    if (!free) {
      play();
      if (clock > T.hint) { free = true; panel.controls(); }
    }
    if (!calm && free) wander(dt);
    for (let i = 0; i < F; i++) if (back[i] > 0) { back[i] -= dt; if (back[i] <= 0 && all) { goal[i] = silk[i].length; speed[i] = 0.55; } }
    const soft = calm ? 1 : 1 - Math.exp(-dt * 7);
    look.az += (look.azTo - look.az) * soft;
    look.el += (look.elTo - look.el) * soft;
    over = calm ? overTo : over + clamp(overTo - over, -dt * 0.7, dt * 0.7);
    moveFlower(dt);
    if (stir > 0) {
      stir -= dt;
      since += dt;
      if (since > 0.07 || calm) { since = 0; layAll(); }
      const ease = calm ? 1 : 1 - Math.exp(-dt * 11);
      for (const [to, r] of [[heights[0], flower], [heights[1], rack]] as const) { const h = r.high; for (let i = 0; i < h.length; i++) h[i] += (to[i] - h[i]) * ease; r.highMap.needsUpdate = true; }
      // A tight rope has no time to sag, so its height is not eased
      if (pulling || gold.mode !== 'loose') moveGold(dt); else holdGold(dt);
      moveGuests(dt);
      if (gold.mode === 'tight') rack.high.set(heights[1].subarray(0, PLACES), 0);
      if (gold.mode === 'loose' && !gold.closed || !atRest() || guests.some((g) => g && (g.mode === 'pulled' || Math.abs(g.to - g.now) > 1e-3))) touchAll();
      rack.sent();
      lookDown();
    }
    shared.uClock.value = calm ? 30 : clock;
    shared.uPuff.value = calm || clock - puff > 9 ? -1 : clock - puff;
    shine();
    aim();
    drawLight();
    drawCourt();
    tell();
  }, aim);
  /** Before it is pulled, the golden rope runs out round the column and back to the ring, and then lies still */
  const holdGold = (dt: number) => {
    gold.out = Math.min(gold.first, gold.out + dt * Math.min(gold.first / 2.6, 1.2 + 2.2 * gold.out));
    store(GOLDEN, gold.pull!.points);
    rack.setRope(GOLDEN, gold.first, THICK, gold.out >= gold.first);
    rack.put.aNow.setX(GOLDEN, gold.out);
    rack.put.aNow.needsUpdate = true;
  };

  // ---- what lies under a finger
  const ground = (x: number, y: number, level = 0.06): Place | null => {
    const from = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, -1).unproject(camera);
    const d = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 1).unproject(camera).sub(from);
    if (d.y > -1e-4) return null;
    const t = (level - from.y) / d.y;
    return [from.x + d.x * t, -(from.z + d.z * t)];
  };
  const ropeAt = (p: Place): { kind: 'silk' | 'guest'; k: number } | null => {
    let best = 0.2, hit: { kind: 'silk' | 'guest'; k: number } | null = null, high = -1;
    const scan = (r: typeof flower, row: number, length: number, out: number, slack: number, kind: 'silk' | 'guest', k: number) => {
      const upTo = Math.min(PLACES, Math.ceil((out / Math.max(length, 1e-3)) * (PLACES - 1)));
      for (let i = 0; i < upTo; i++) {
        const q = row * PLACES + i, far = Math.hypot(r.track[2 * q] - p[0], r.track[2 * q + 1] - p[1]);
        if (far < slack && (r.high[q] > high + 0.05 || (far < best && r.high[q] > high - 0.05))) { best = far; high = r.high[q]; hit = { kind, k }; }
      }
    };
    silk.forEach((s, i) => { if (now[i] > 0.1) scan(flower, i, s.length, now[i], 0.085, 'silk', i); });
    guests.forEach((g, k) => { if (g) scan(rack, k + 1, g.length, g.now, 0.16, 'guest', k); });
    return hit;
  };
  let entered = false;
  let pressed: Place | null = null;
  let leading = -1;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    const by = e.key === '+' || e.key === '=' ? 1 : e.key === '-' || e.key === '_' ? -1 : 0;
    if (by) turn(by);
  };
  const touch = (e: PointerEvent) => {
    entered = false;
    leading = -1;
    const box = container.getBoundingClientRect();
    pressed = free ? ground(e.clientX - box.left, e.clientY - box.top) : null;
  };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerdown', touch);
  const endOf = (k: number): Place | null => { const g = guests[k]; return g && g.mode === 'free' && g.to > 0 ? g.path[PLACES - 1] : null; };
  /** The free end follows the finger, and goes round a column that is in the way */
  const lead = (to: Place) => {
    const g = guests[leading];
    if (!g) return;
    const path = [...g.path], end = path[PLACES - 1], far = Math.hypot(to[0] - end[0], to[1] - end[1]);
    if (far < 0.05 || g.length + far > 34) return;
    const n = Math.ceil(far / 0.06);
    let at: Place = end;
    for (let i = 1; i <= n; i++) {
      at = [at[0] + (to[0] - at[0]) / (n - i + 1), at[1] + (to[1] - at[1]) / (n - i + 1)];
      for (const c of COLUMNS) { const need = c.r + OWN * 1.1, d = Math.hypot(at[0] - c.at[0], at[1] - c.at[1]); if (d < need) at = [c.at[0] + ((at[0] - c.at[0]) / d) * need, c.at[1] + ((at[1] - c.at[1]) / d) * need]; }
      path.push(at);
    }
    putGuest(leading, path, 99);
    g.to = g.now = g.length;
  };

  return {
    drag(dx, dy, at) {
      begin();
      if (at && pressed) {
        const end = last >= 0 ? endOf(last) : null, near = (p: Place) => Math.hypot(p[0] - pressed![0], p[1] - pressed![1]);
        if (end && near(end) < 0.45) leading = last;
        else if (near([...RING]) < 0.6) leading = newGuest([[...RING], [0.02, 0]], 99);
        pressed = null;
        if (leading >= 0) say(LED);
      }
      if (leading >= 0 && at) { const to = ground(at.x, at.y); if (to && Math.hypot(...to) < 9) lead(to); return; }
      // A key press is a small drag, so it counts for more
      const gain = at ? 1 : 3;
      look.azTo -= ((gain * dx) / size.w) * 130;
      look.elTo = clamp(look.elTo + ((gain * dy) / size.h) * 80, -28, 42);
      if (at && Math.abs(dx) > 1) side = dx > 0 ? 1 : -1;
      if (Math.abs(dy) > 3 && overTo > 0.5) { overTo = 0; if (calm) over = 0; }
    },
    tap(x, y) {
      const early = !free;
      begin();
      if (entered) { everyone(); return; }
      if (early) { say(INVITE); return; }
      const p = ground(x, y);
      if (!p || Math.hypot(...p) > 9) { say(INVITE); return; }
      if (Math.hypot(...p) < 0.7) { everyone(); return; }
      const hit = ropeAt(p);
      if (hit?.kind === 'silk') {
        const s = silk[hit.k];
        goal[hit.k] = 0; speed[hit.k] = 1; wait[hit.k] = 0; back[hit.k] = 0;
        say(reeled(s.length, Math.max(...COLUMNS.map((c) => Math.abs(sweep(s.path, c.at)) / TURN))));
        return;
      }
      if (hit) {
        const g = guests[hit.k]!, was = g.mode;
        say(was === 'free' ? reeled(g.length, Math.max(...COLUMNS.map((c) => Math.abs(sweep(g.path, c.at)) / TURN))) : RELEASED);
        if (was !== 'free') holding = false;
        reelGuest(hit.k);
        return;
      }
      const path = routeTo(p, side), k = newGuest(path, 0, 2.2);
      say(threw(sweep(path, GOLD.at) / TURN));
      if (holding) waiting = k;
      if (calm) { guests[k]!.now = guests[k]!.length; }
    },
    hover(at) {
      const p = at && free ? ground(at.x, at.y) : null;
      container.style.cursor = p && (Math.hypot(...p) < 0.7 || ropeAt(p)) ? 'pointer' : '';
    },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerdown', touch);
      container.style.cursor = '';
      for (const b of bands) b.strips.geometry.dispose();
      for (const m of made) m.dispose();
      disposeObject3D(scene);
      filler.geometry.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
}
