import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { densityNear, Marbles, PYRAMID, pyramidSites, type Site } from '@/lib/sphere-packing/marbles';
import { makeSeededRandom } from '@/lib/sphere-packing/pour';
import { BLEND_FRAGMENT, BLOCK, CELL, FILL_VERTEX, GATHER_FRAGMENT, GRID, LIGHT_FRAGMENT, LIGHT_VERTEX, SHOW_FRAGMENT, TRACE_FRAGMENT } from './shaders';

/** Loose marbles lying about on the slate, and a few more that wait to be dropped on the pile */
const STRAYS = 30;
const SPARE = 4;
/** When things happen in the opening, in seconds */
const STORY = { pour: 7, shake: 21.5, end: 37.5 };
/** How long the pour takes, and how long it takes to call up one layer of the pyramid after another */
const POUR = 6.5;
const CALL = 0.24;
const STIR = 2.8;
const TICK = 1 / 60;
/** Kinds of glass: ruby, cobalt passing into sea green from 1 to 2, clear, gold */
const [RUBY, COBALT, CLEAR, GOLD] = [0, 1, 3, 4];
/** Each layer has its own colour, from cobalt at the bottom to sea green. The four sloping edges are gold, the top is ruby, and inside one family in four is clear and one is ruby. */
const glassAt = ({ x, z, layer, family }: Site) => {
  const edge = PYRAMID - layer - 1;
  const [a, b] = [Math.abs(x), Math.abs(z)];
  if (edge === 0) return RUBY;
  if (a === edge && b === edge) return GOLD;
  if (a < edge && b < edge && family === 3) return CLEAR;
  if (a < edge - 2 && b < edge - 2 && family === 2) return RUBY;
  return COBALT + Math.min(1, layer / 7);
};
/** Where the window is: how far round to the left from straight ahead, how high, and the colour of its light. By day, and with the low sun behind the pile. */
const DAY = { side: -0.95, up: 0.5, light: [0.86, 0.95, 1.08], inner: 0.006, pool: 6, glint: 0.02 };
const LOW_SUN = { side: -0.42, up: 0.36, light: [1.3, 1.12, 0.92], inner: 0.12, pool: 60 };
/** Tangent of half the angle of view: a long lens, held close */
const TAN = 0.27;
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const HINT = 'Drag to turn the pile. Tap a marble to see how many others touch it.';

const sites = pyramidSites(PYRAMID);
const glasses = sites.map(glassAt);
const PILE = sites.length;
const COUNT = PILE + STRAYS + SPARE;
/** The marble that the opening looks at. It ends up on the very top. */
const FIRST = PILE - 1;

type Vec = [number, number, number];
/** Where the eye looks from: how far away, how high round, and at what, all as the room sees it */
interface Shot { far: number; up: number; at: Vec }
/** A marble that has been picked out, with the ones that touch it */
interface Lift { middle: number; members: number[]; from: Vec; offsets: Vec[]; begun: number; back: number }

/** Which marbles reach into each cell of the grid, and how far each block of cells is from the nearest marble */
function createGrid() {
  const [gx, gy, gz] = GRID;
  const [bx, by, bz] = [gx / BLOCK, gy / BLOCK, gz / BLOCK];
  const held = new Uint32Array(gx * gy * gz * 4);
  const slots = new Uint16Array(held.buffer);
  const used = new Uint8Array(gx * gy * gz);
  const blocks = new Uint8Array(bx * by * bz);
  const volume = (data: Uint32Array<ArrayBuffer> | Uint8Array<ArrayBuffer>, size: readonly number[], wide: boolean) => {
    const t = new THREE.Data3DTexture(data, size[0], size[1], size[2]);
    t.format = wide ? THREE.RGBAIntegerFormat : THREE.RedIntegerFormat;
    t.type = wide ? THREE.UnsignedIntType : THREE.UnsignedByteType;
    t.internalFormat = wide ? 'RGBA32UI' : 'R8UI';
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.unpackAlignment = wide ? 4 : 1;
    t.needsUpdate = true;
    return t;
  };
  const cells = volume(held, GRID, true);
  const near = volume(blocks, [bx, by, bz], false);
  return {
    cells, near,
    fill(positions: Float32Array, here: Uint8Array) {
      held.fill(0);
      used.fill(0);
      blocks.fill(9);
      const low = [(-gx / 2) * CELL, 0, (-gz / 2) * CELL];
      const box = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < here.length; i++) {
        if (!here[i]) continue;
        const [x, y, z] = [positions[3 * i] - low[0], positions[3 * i + 1], positions[3 * i + 2] - low[2]];
        for (const [a, v] of [x, y, z].entries()) {
          box[a] = Math.max(0, Math.floor((v - 1) / CELL));
          box[a + 3] = Math.min(GRID[a] - 1, Math.floor((v + 1) / CELL));
        }
        for (let w = box[2]; w <= box[5]; w++) for (let v = box[1]; v <= box[4]; v++) for (let u = box[0]; u <= box[3]; u++) {
          // Leave out the cells whose nearest corner is still outside the marble
          const dx = Math.max(u * CELL - x, x - (u + 1) * CELL, 0);
          const dy = Math.max(v * CELL - y, y - (v + 1) * CELL, 0);
          const dz = Math.max(w * CELL - z, z - (w + 1) * CELL, 0);
          if (dx * dx + dy * dy + dz * dz > 1.002) continue;
          const c = (w * gy + v) * gx + u;
          if (used[c] < 8) slots[8 * c + used[c]++] = i + 1;
          blocks[(((w / BLOCK) | 0) * by + ((v / BLOCK) | 0)) * bx + ((u / BLOCK) | 0)] = 0;
        }
      }
      // Two sweeps give the distance to the nearest block that is not empty
      for (const way of [1, -1]) {
        for (let n = 0; n < blocks.length; n++) {
          const at = way > 0 ? n : blocks.length - 1 - n;
          if (!blocks[at]) continue;
          const [u, v, w] = [at % bx, ((at / bx) | 0) % by, (at / (bx * by)) | 0];
          let best = blocks[at];
          for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
            const [a, b, c] = [u + i, v + j, w + k];
            if (a < 0 || b < 0 || c < 0 || a >= bx || b >= by || c >= bz) continue;
            best = Math.min(best, blocks[(c * by + b) * bx + a] + 1);
          }
          blocks[at] = best;
        }
      }
      cells.needsUpdate = near.needsUpdate = true;
    },
  };
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.14, radius: 0.4, threshold: 0.9 }, sharpness: { max: 1.5, min: 0.6 }, glow: 0.1,
  });
  if (!stage) return null;
  const { renderer } = stage;
  const random = makeSeededRandom(20261230);
  for (let i = 0; i < 9; i++) random();

  // ---- the marbles
  const marbles = new Marbles(COUNT);
  marbles.level = PILE;
  const { positions, pull, here, carried } = marbles;
  const table = new Float32Array(COUNT * 3 * 4);
  const turns = new Float32Array(table.buffer, COUNT * 16, COUNT * 4);
  const looks = new Float32Array(table.buffer, COUNT * 32, COUNT * 4);
  for (let i = 0; i < COUNT; i++) {
    const q = [random() - 0.5, random() - 0.5, random() - 0.5, random() - 0.5];
    const long = Math.hypot(...q);
    turns.set(q.map((v) => v / long), 4 * i);
    looks.set([i < PILE ? glasses[i] : [RUBY, GOLD, CLEAR, COBALT + random()][Math.floor(random() * 4)], random(), 0, 0], 4 * i);
  }
  for (let i = PILE; i < PILE + STRAYS; i++) {
    for (let tries = 0; tries < 50; tries++) {
      const [a, r] = [random() * 2 * Math.PI, 20.5 + 11 * Math.sqrt(random())];
      const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
      let free = true;
      for (let j = PILE; j < i; j++) free &&= Math.hypot(positions[3 * j] - x, positions[3 * j + 2] - z) > 2.1;
      if (free) { marbles.put(i, x, 1, z); break; }
    }
  }
  /** The place each marble is called to. Marbles of the same glass can stand in for one another. */
  const home = sites.map((_, i) => i);
  const assign = () => {
    const free = new Set(home.keys());
    // From the bottom up, each place calls the nearest marble of the right glass
    sites.forEach((s, site) => {
      if (site === FIRST) return;
      let [best, least] = [-1, Infinity];
      for (const i of free) {
        if (i === FIRST || Math.abs(looks[4 * i] - glasses[site]) > 0.01) continue;
        const d = (positions[3 * i] - s.x) ** 2 + (positions[3 * i + 1] - s.y) ** 2 + (positions[3 * i + 2] - s.z) ** 2;
        if (d < least) [best, least] = [i, d];
      }
      home[best] = site;
      free.delete(best);
    });
    home[FIRST] = FIRST;
    home.forEach((site, i) => pull.x.set([sites[site].x, sites[site].y, sites[site].z], 3 * i));
  };
  const stack = () => home.forEach((site, i) => {
    marbles.put(i, sites[site].x, sites[site].y, sites[site].z);
    pull.x.set([sites[site].x, sites[site].y, sites[site].z], 3 * i);
    pull.strength[i] = 1;
  });
  /** The order in which they are poured, so that the colours come out mixed */
  const queue = home.slice(0, FIRST);
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }

  let clock = 0;
  let lift: Lift | null = null;
  let hint = 0;
  /** How far up the picked marbles are, from 0 to 1 */
  const lifted = () => {
    if (!lift) return 0;
    if (calm) return clock > lift.back ? 0 : 1;
    return smooth((clock - lift.begun) / 2.2) * (1 - smooth((clock - lift.back) / 2));
  };

  const texture = new THREE.DataTexture(table, COUNT, 3, THREE.RGBAFormat, THREE.FloatType);
  const grid = createGrid();
  /** Marbles that are held up glow a little, the one in the middle most of all */
  const lit = () => {
    for (let i = 0; i < COUNT; i++) table[4 * i + 3] = 0;
    lift?.members.forEach((m, k) => { table[4 * m + 3] = lifted() * (k ? 0.4 : 1.4) * (1 - 0.35 * sun); });
  };
  const upload = () => {
    for (let i = 0; i < COUNT; i++) for (let a = 0; a < 3; a++) table[4 * i + a] = positions[3 * i + a];
    lit();
    texture.needsUpdate = true;
    grid.fill(positions, here);
  };

  // ---- the pictures that the room keeps
  const target = (type: THREE.TextureDataType, filter: THREE.MagnificationTextureFilter) => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, minFilter: filter as THREE.MinificationTextureFilter, magFilter: filter });
  const traced = target(THREE.HalfFloatType, THREE.NearestFilter);
  let [now, before] = [target(THREE.HalfFloatType, THREE.LinearFilter), target(THREE.HalfFloatType, THREE.LinearFilter)];
  const LIGHT = 1024;
  const RAYS = 640;
  const landed = target(THREE.HalfFloatType, THREE.NearestFilter);
  let [glowing, glowed] = [target(THREE.HalfFloatType, THREE.LinearFilter), target(THREE.HalfFloatType, THREE.LinearFilter)];
  for (const t of [landed, glowing, glowed]) t.setSize(LIGHT, LIGHT);
  // The same for the marbles themselves, a pixel for each
  const struck = target(THREE.FloatType, THREE.NearestFilter);
  let [reaching, reached] = [target(THREE.HalfFloatType, THREE.NearestFilter), target(THREE.HalfFloatType, THREE.NearestFilter)];
  for (const t of [struck, reaching, reached]) t.setSize(COUNT, 1);

  const shared = {
    uMarbles: { value: texture }, uGrid: { value: grid.cells }, uBlocks: { value: grid.near },
    uReached: { value: null as THREE.Texture | null }, uSun: { value: new THREE.Vector3() }, uDay: { value: new THREE.Vector3() }, uInner: { value: 0 }, uAcross: { value: new THREE.Vector3() }, uOver: { value: new THREE.Vector3() }, uLamp: { value: new THREE.Vector3() },
  };
  const view = {
    uAspect: { value: 1 }, uTan: { value: 0.3 }, uShift: { value: 0 }, uPixel: { value: 0.001 },
    uEye: { value: new THREE.Vector3() }, uLook: { value: new THREE.Matrix3() },
  };
  const full = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, vertexShader = FILL_VERTEX) =>
    new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const trace = full(TRACE_FRAGMENT, {
    ...shared, ...view, uTable: { value: null }, uPool: { value: 1 }, uGlint: { value: 1 }, uClock: { value: 0 }, uLens: { value: 0.22 }, uSharpAt: { value: 60 }, uDim: { value: 1 },
    uJitter: { value: new THREE.Vector2() }, uSpot: { value: new THREE.Vector2() },
  }, SCREEN_VERTEX.replace('varying', 'out'));
  const blend = full(BLEND_FRAGMENT, {
    ...view, uFresh: { value: traced.texture }, uBefore: { value: null }, uShare: { value: 1 }, uStill: { value: false },
    uEyeWas: { value: new THREE.Vector3() }, uLookWas: { value: new THREE.Matrix3() }, uTanWas: { value: 0.3 }, uShiftWas: { value: 0 },
  });
  const gather = full(GATHER_FRAGMENT, { uFresh: { value: landed.texture }, uBefore: { value: null }, uShare: { value: 1 } });
  const show = full(SHOW_FRAGMENT, { uPicture: { value: null }, uShow: { value: 1 } });
  const rays = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: LIGHT_VERTEX, fragmentShader: LIGHT_FRAGMENT, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true,
    uniforms: { ...shared, uRound: { value: 0 }, uSide: { value: RAYS }, uSize: { value: 3.8 }, uOnMarbles: { value: false }, uDensity: { value: LIGHT ** 2 / RAYS ** 2 } },
  });

  const easel = new THREE.Scene();
  const flat = new THREE.OrthographicCamera();
  const filler = screenFiller(trace);
  easel.add(filler);
  const light = new THREE.Scene();
  const beams = new THREE.BufferGeometry();
  beams.setDrawRange(0, RAYS * RAYS);
  const points = new THREE.Points(beams, rays);
  points.frustumCulled = false;
  light.add(points);
  const paint = (material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) => {
    filler.material = material;
    renderer.setRenderTarget(to);
    renderer.render(easel, flat);
    renderer.setRenderTarget(null);
  };
  stage.scene.add(screenFiller(show));

  // ---- words, and two buttons
  const veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  veil.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(31rem,90vw) 8rem at 50% max(8rem,calc(7.5svh + 3.8rem)),rgb(4 5 12/.7),rgb(4 5 12/.6) 45%,rgb(4 5 12/.3) 72%,transparent),linear-gradient(to top,rgb(4 5 12/.55),transparent 8rem)';
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:1.6rem;right:1.6rem;display:flex;align-items:center;gap:.55rem;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.82);text-shadow:0 0 4px rgb(4 5 12),0 0 12px rgb(4 5 12)';
  const readout = document.createElement('div');
  readout.style.cssText = 'opacity:0;transition:opacity .8s;padding:0 1rem;text-align:center;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.6rem;opacity:0;visibility:hidden;transition:opacity 1.2s';
  const button = (press: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.42rem 1rem;background:rgb(4 5 12/.55);border:1px solid rgb(255 255 255/.18);font:inherit;font-size:.95rem;color:rgb(255 255 255/.82)';
    b.addEventListener('click', press);
    row.appendChild(b);
    return b;
  };
  // Keep the room from taking a press on a button for a drag or a tap on the marbles
  for (const kind of ['pointerdown', 'pointerup', 'keydown']) row.addEventListener(kind, (e) => e.stopPropagation());
  const sorting = button(() => { say(HINT); if (stirring) return; if (mode === 'heap') shake(); else if (mode === 'stacked') scatter(); });
  const looking = button(() => { above = !above; tilt = 0; name(); });
  panel.append(readout, row);
  container.append(veil, panel);

  // ---- what is going on
  /** alone: one marble. Then the pour, the heap, the shaking and sorting, and the finished pyramid. */
  let mode: 'alone' | 'pour' | 'heap' | 'sort' | 'stacked' = calm ? 'stacked' : 'alone';
  let since = 0;
  let poured = 0;
  let ticks = 0;
  let awake = !calm;
  /** Seconds for which nothing has moved to speak of */
  let quiet = 0;
  let above = false;
  /** Seconds left of the stirring that turns the pyramid back into a heap */
  let stirring = 0;
  let handed = calm;
  let moved = false;
  /** Where every marble was at the last step */
  const were = positions.slice();
  let still = 0;
  let nextDrop = STORY.end + 4;
  /** How far the sun has come round behind the pile, from 0 to 1 */
  let sun = calm ? 1 : 0;

  const name = () => {
    sorting.textContent = mode === 'stacked' || mode === 'sort' ? 'Jumble them' : 'Stack them';
    looking.textContent = above ? 'See it from the side' : 'See it from above';
    sorting.style.opacity = mode === 'heap' || mode === 'stacked' ? '1' : '.4';
  };
  const hand = () => {
    if (handed) return;
    handed = true;
    row.style.visibility = 'visible';
    row.style.opacity = '1';
  };
  const enter = (to: typeof mode) => { mode = to; since = clock; awake = true; quiet = 0; name(); };
  /** Measure the pile that is there now, well away from its outside */
  const measure = () => {
    const share = 100 * densityNear(positions, PILE, [0, 4.4, 0], 7, 3.4);
    readout.textContent = `Measured inside the ${mode === 'stacked' ? 'pile' : 'heap'}: ${share.toFixed(1)}% marble`;
    readout.style.opacity = '1';
  };
  const letGo = () => {
    if (!lift) return;
    for (const i of lift.members) { carried[i] = 0; pull.strength[i] = mode === 'stacked' ? 1 : 0; }
    lift = null;
    since = clock;
  };
  /** Without motion, the marbles that were picked are simply back where they were */
  const putBack = () => { positions.set(were); letGo(); awake = false; still = 0; upload(); };
  const shake = () => {
    if (calm) { putBack(); stack(); were.set(positions); enter('stacked'); awake = false; measure(); upload(); return; }
    letGo();
    enter('sort');
    readout.style.opacity = '0';
    assign();
  };
  /** While they are stirred the marbles may slip past one another. Then they are let go, and grow back to full size as they fall. */
  const stir = (dt: number) => {
    if (stirring <= 0) return;
    stirring = Math.max(0, stirring - dt);
    const t = STIR - stirring;
    pull.strength.fill(t < 1.5 ? 0.35 * smooth(t / 0.5) : 0, 0, PILE);
    marbles.girth = Math.min(1, Math.max(0.35, 1 - 1.6 * t, 0.35 + 0.5 * (t - 1.3)));
  };
  const scatter = () => {
    if (calm) putBack();
    letGo();
    enter('heap');
    readout.style.opacity = '0';
    pull.strength.fill(0);
    // The pyramid would stand by itself, so the marbles are stirred: each is drawn to somewhere near another's place
    for (let i = 0; i < PILE; i++) {
      const { x, y, z } = sites[Math.floor(random() * PILE)];
      pull.x.set([0.85 * x + 3 * (random() - 0.5), 1 + 0.9 * y + 2 * random(), 0.85 * z + 3 * (random() - 0.5)], 3 * i);
    }
    stirring = STIR;
    if (!calm) return;
    // Without motion, show only where they end up
    marbles.hollow = 0.8;
    for (let n = 0; n < 600; n++) { stir(TICK); marbles.step(TICK, 5); }
    were.set(positions);
    awake = false;
    measure();
    upload();
  };

  // ---- where the eye is, and the light
  let turn = calm ? 0.36 : -0.45;
  let spin = calm ? 0 : 0.03;
  let tilt = 0;
  const shot: Shot = { far: 7.4, up: 0.13, at: [0, 1, 0] };
  /** From the pile's own directions to the room's, or the other way with −turn */
  const round = ([x, y, z]: Vec, by: number): Vec => [x * Math.cos(by) + z * Math.sin(by), y, -x * Math.sin(by) + z * Math.cos(by)];
  const toPile = (x: number, y: number, z: number, into = new THREE.Vector3()) => into.set(...round([x, y, z], -turn));
  const aim = () => {
    const up = Math.min(1.5, Math.max(0.05, shot.up + tilt));
    const [c, s] = [Math.cos(up), Math.sin(up)];
    const [x, y, z] = shot.at;
    toPile(x, y + shot.far * s, z + shot.far * c, view.uEye.value);
    const [r, u, a] = [toPile(1, 0, 0), toPile(0, c, -s), toPile(0, -s, -c)];
    view.uLook.value.set(r.x, u.x, a.x, r.y, u.y, a.y, r.z, u.z, a.z);
    const between = (a: number, b: number) => a + (b - a) * smooth(sun);
    const side = between(DAY.side, LOW_SUN.side);
    const high = between(DAY.up, LOW_SUN.up);
    const [cs, ss] = [Math.cos(high), Math.sin(high)];
    shared.uDay.value.fromArray(DAY.light.map((v, i) => between(v, LOW_SUN.light[i])));
    shared.uInner.value = between(DAY.inner, LOW_SUN.inner);
    trace.uniforms.uPool.value = between(DAY.pool, LOW_SUN.pool);
    trace.uniforms.uGlint.value = DAY.glint * Math.max(0, 1 - 6 * sun);
    toPile(cs * Math.sin(side), ss, -cs * Math.cos(side), shared.uSun.value);
    toPile(Math.cos(side), 0, Math.sin(side), shared.uAcross.value);
    toPile(-ss * Math.sin(side), cs, ss * Math.cos(side), shared.uOver.value);
    toPile(0.62, 0.62, 0.48, shared.uLamp.value).normalize();
  };
  /** How much farther back to stand on a narrow screen, so that the pile fills its width */
  const back = () => Math.max(1, 1.02 / view.uAspect.value);
  const lifting = () => lift !== null && clock < lift.back;
  const goal = (): Shot => {
    const first: Vec = round([positions[3 * FIRST], positions[3 * FIRST + 1], positions[3 * FIRST + 2]], turn);
    if (mode === 'alone') return { far: 7.4 * Math.max(1, 0.8 / view.uAspect.value), up: 0.13, at: [first[0], 1.05, first[2]] };
    // On a narrow screen come close to the marbles that are held up, and let the pile run off the sides
    if (lift && lifting() && back() > 1.3) return { far: 78, up: 0.27, at: [0, 6, 0] };
    if (above) return { far: 80 * back(), up: 1.5, at: [0, 4, 0] };
    // On a wide screen they fall beside the words, and then the heap comes to the middle
    if (mode === 'pour' && back() === 1) return clock - since < POUR - 0.3 ? { far: 80, up: 0.25, at: [0.6 * 80 * TAN * view.uAspect.value, 5, 2] } : { far: 54, up: 0.27, at: [0, 6.2, 2] };
    if (mode === 'pour') return { far: 62 * back(), up: 0.27, at: [0, 5, 2] };
    if (mode === 'heap') return { far: 56 * back(), up: 0.27, at: [0, 6.2, 2] };
    // The finished pile is looked at from near and far by turns
    const near = mode === 'stacked' && !lift && !calm ? 0.5 - 0.5 * Math.cos(Math.max(0, clock - since - 3) * 0.13) : 0;
    if (back() > 1.3) return { far: (47 - 4 * near) * back(), up: 0.36, at: [0, 2.5, 0] };
    const far = 67 - 13 * near;
    // However near, the top stays the same way below the words
    return { far: far * back(), up: 0.29 - 0.05 * near, at: [1.5 * near, 17.5 - 0.165 * far, 2 + 2 * near] };
  };
  /** The ray under a point of the screen, in the pile's own directions */
  const rayAt = (x: number, y: number) => {
    const s = new THREE.Vector3(((2 * x) / stage.size.w - 1) * view.uAspect.value * TAN, (1 - (2 * y) / stage.size.h + view.uShift.value) * TAN, 1);
    return { from: view.uEye.value, way: s.applyMatrix3(view.uLook.value).normalize() };
  };

  /** The marbles that touch marble i. In the pyramid their places decide, for a marble dropped on top can jar them for a moment. */
  const touching = (i: number) => {
    if (mode !== 'stacked' || i >= PILE) return marbles.touching(i);
    const s = sites[home[i]];
    return home.flatMap((site, j) => (j !== i && Math.hypot(sites[site].x - s.x, sites[site].y - s.y, sites[site].z - s.z) < 2.01 ? [j] : []));
  };
  const pick = (x: number, y: number): number => {
    const { from, way } = rayAt(x, y);
    const met: [number, number][] = [];
    for (let i = 0; i < COUNT; i++) {
      if (!here[i]) continue;
      const o = [positions[3 * i] - from.x, positions[3 * i + 1] - from.y, positions[3 * i + 2] - from.z];
      const along = o[0] * way.x + o[1] * way.y + o[2] * way.z;
      const off = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - along ** 2;
      if (along > 0 && off < 1) met.push([along - Math.sqrt(1 - off), i]);
    }
    met.sort((a, b) => a[0] - b[0]);
    if (!met.length || mode !== 'stacked' || met[0][1] >= PILE) return met.length ? met[0][1] : -1;
    // In the pyramid, go in to the first marble that has others all round it
    return (met.find(([, i]) => i < PILE && touching(i).length === 12) ?? met[0])[1];
  };
  /** How far from the eye they are held. On a narrow screen they fill most of its width. */
  const held = () => shot.far - (back() > 1.3 ? 32 : 30);
  /** The place in front of the eye where the picked marbles are held up */
  const showcase = (): Vec => {
    const p = view.uEye.value.clone().addScaledVector(new THREE.Vector3(0, -view.uShift.value * -TAN - 0.045, 1).applyMatrix3(view.uLook.value), held());
    return [p.x, Math.max(5.2, p.y), p.z];
  };
  const raise = (i: number) => {
    const members = [i, ...touching(i)];
    const from: Vec = [positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]];
    lift = { middle: i, members, from, begun: clock, back: Infinity, offsets: members.map((m) => [0, 1, 2].map((a) => positions[3 * m + a] - from[a]) as Vec) };
    for (const m of members) carried[m] = 1;
    awake = true;
    return members.length - 1;
  };
  const carry = () => {
    if (!lift) return;
    const t = calm ? 9 : clock - lift.begun;
    const down = calm ? (clock > lift.back ? 1 : 0) : smooth((clock - lift.back) / 2);
    const up = lifted();
    const to = showcase();
    const swing = calm ? 0.5 : 0.35 * t * (1 - down);
    // Once they are up they stand apart a little, to show the one in the middle
    const open = 1 + 0.55 * smooth((t - 2.4) / 1.6) * (calm ? 1 : 0.5 + 0.5 * Math.cos(Math.max(0, t - 4) * 0.55)) * (1 - down);
    lift.members.forEach((m, k) => {
      const o = round(lift!.offsets[k], swing);
      for (let a = 0; a < 3; a++) positions[3 * m + a] = lift!.from[a] + (to[a] - lift!.from[a]) * up + o[a] * open;
    });
    if (down === 1) letGo();
  };

  /** Turn every marble as if it rolled the way it went */
  const roll = () => {
    for (let i = 0; i < COUNT; i++) {
      const [x, z] = [positions[3 * i] - were[3 * i], positions[3 * i + 2] - were[3 * i + 2]];
      const far = Math.hypot(x, z);
      if (far < 1e-4 || far > 3 || carried[i]) continue;
      const [s, w] = [Math.sin(far / 2) / far, Math.cos(far / 2)];
      const [ax, az] = [z * s, -x * s];
      const [bx, by, bz, bw] = turns.subarray(4 * i, 4 * i + 4);
      turns.set([w * bx + ax * bw - az * by, w * by + az * bx - ax * bz, w * bz + az * bw + ax * by, w * bw - ax * bx - az * bz], 4 * i);
    }
    were.set(positions);
  };

  /** A loose marble that nobody can see just now, to be dropped on the pile */
  const spare = () => {
    const p = new THREE.Vector3();
    const back = view.uLook.value.clone().transpose();
    for (let i = PILE; i < COUNT; i++) {
      if (!here[i]) return i;
      p.fromArray(positions, 3 * i).sub(view.uEye.value).applyMatrix3(back);
      const [x, y] = [p.x / (p.z * TAN * view.uAspect.value), p.y / (p.z * TAN) - view.uShift.value];
      if (p.z < 0 || Math.abs(x) > 1.15 || Math.abs(y) > 1.15) return i;
    }
    return -1;
  };

  /** Toss marble i in from beyond the edge of the picture, below the words, to land on the pile */
  const lob = (i: number) => {
    const side = random() < 0.5 ? -1 : 1;
    const air = 0.95;
    const [from, to] = [round([33 * side, 2, 3], -turn), round([3.5 * side, 10, 5], -turn)];
    const [vx, vy, vz] = from.map((v, a) => (to[a] - v) / air / 300);
    marbles.put(i, ...from, vx, vy + (35 * air) / 300, vz);
  };

  /** One sixtieth of a second, whatever the screen does: the same pour then always ends in the same heap */
  const move = (dt: number) => {
    if (mode === 'alone' && clock > STORY.pour) enter('pour');
    const t = clock - since;
    if (mode === 'pour') {
      ticks++;
      for (; poured < queue.length && poured < ((ticks * TICK) / POUR) * queue.length; poured++) marbles.pour(queue[poured], poured);
      if (poured === queue.length && t > POUR + 1) { mode = 'heap'; name(); }
    }
    stir(dt);
    if (mode === 'sort') {
      // First a shaking, and then the layers are called up one after another from the bottom
      let far = 0;
      for (let i = 0; i < PILE; i++) {
        if (t < 1.2 && positions[3 * i + 1] < 40) for (let a = 0; a < 3; a++) marbles.previous[3 * i + a] += (random() - 0.5) * 0.035 * smooth(t);
        pull.strength[i] = smooth((t - 1.2 - CALL * sites[home[i]].layer) / 0.7);
        for (let a = 0; a < 3; a++) far = Math.max(far, Math.abs(positions[3 * i + a] - pull.x[3 * i + a]));
      }
      // On the way they may squeeze past one another. Once all are nearly home they are full size again.
      if (t < 1.2) marbles.girth = 1;
      else if (far > 0.35) marbles.girth = Math.max(0.2, 0.75 - 0.35 * Math.max(0, t - 2 - CALL * PYRAMID));
      else marbles.girth = Math.min(1, marbles.girth + dt);
      // Loose marbles that lie where the pyramid will stand are moved aside
      for (let i = PILE; i < COUNT; i++) {
        const out = Math.max(Math.abs(positions[3 * i]), Math.abs(positions[3 * i + 2]));
        pull.strength[i] = out < PYRAMID + 1.5 ? 0.6 : 0;
        const [x, z] = [positions[3 * i], positions[3 * i + 2]].map((v) => (v * (PYRAMID + 5)) / Math.max(out, 0.1));
        pull.x.set([x, 1, z], 3 * i);
      }
      // The last hair's breadth is given to them, and nobody waits for a straggler for ever
      if ((marbles.girth === 1 && far < 0.06 && t > 3) || t > 7 + CALL * PYRAMID) {
        marbles.girth = 1;
        pull.strength.fill(0);
        stack();
        enter('stacked');
        measure();
      }
    }
    if (mode === 'stacked' && !calm && !lift && clock > nextDrop) {
      nextDrop = clock + 9;
      const i = spare();
      if (i > 0) { lob(i); awake = true; quiet = 0; }
    }
    if (!awake) return;
    marbles.hollow = mode === 'stacked' || mode === 'alone' ? 0 : 0.8;
    carry();
    const fastest = marbles.step(dt, 5);
    quiet = fastest < 2.5 && !lift && !stirring && mode !== 'sort' && mode !== 'pour' ? quiet + dt : 0;
    // A heap goes on creeping for a long time, too slowly to see
    if (quiet > 0.7 || (mode === 'heap' && !lift && t > 12)) {
      awake = false;
      if (mode === 'heap') measure();
      if (mode === 'stacked') stack();
    }
    roll();
    moved = true;
  };

  if (calm) { stack(); were.set(positions); upload(); measure(); handed = false; hand(); } else marbles.put(FIRST, 1.5, 1, 7);
  name();
  upload();

  let frame = 0;
  let owed = 0;
  let fresh = true;
  const halton = (n: number, base: number) => { let [f, r] = [1, 0]; for (; n > 0; n = Math.floor(n / base)) { f /= base; r += f * (n % base); } return r; };

  stage.run((dt, time) => {
    frame++;
    still++;
    clock += dt;
    owed = Math.min(owed + dt, 0.05);
    for (; owed >= TICK; owed -= TICK) move(TICK);
    if (moved) upload();
    moved = false;
    turn += spin * dt;
    if (!calm) spin += (0.03 - spin) * (1 - Math.exp(-dt * 1.4));
    const to = goal();
    const near = fresh || calm ? 1 : 1 - Math.exp(-dt * (mode === 'alone' ? 3 : 0.9));
    shot.far += (to.far - shot.far) * near;
    shot.up += (to.up - shot.up) * near;
    for (let a = 0; a < 3; a++) shot.at[a] += (to.at[a] - shot.at[a]) * near;
    fresh = false;
    if (!handed && clock > STORY.end) hand();
    const risen = calm ? Number(mode === 'stacked') : Math.max(0, Math.min(1, sun + (mode === 'stacked' ? dt / 4.5 : -dt / 2)));
    const swinging = risen !== sun;
    sun = risen;
    if (hint && clock > hint) { hint = 0; say(HINT); }
    if (!handed && mode === 'heap' && clock > STORY.shake) shake();

    blend.uniforms.uEyeWas.value.copy(view.uEye.value);
    blend.uniforms.uLookWas.value.copy(view.uLook.value);
    aim();
    if (calm && !blend.uniforms.uEyeWas.value.equals(view.uEye.value)) still = 1;
    const wide = [stage.size.w, stage.size.h].map((v) => Math.max(1, Math.floor((v * stage.rows) / stage.size.h)));
    if (traced.width !== wide[0] || traced.height !== wide[1]) { for (const t of [traced, now, before]) t.setSize(wide[0], wide[1]); still = 1; }
    // Without motion the picture only gets finer, and after a while it is as fine as it will be
    if (calm && still > 260) return;

    rays.uniforms.uRound.value = frame;
    const settle = Math.max(1 / still, calm ? 0.004 : awake || swinging ? 0.12 : 0.03);
    const shed = (onto: THREE.WebGLRenderTarget, old: THREE.WebGLRenderTarget, into: THREE.WebGLRenderTarget) => {
      rays.uniforms.uOnMarbles.value = onto === struck;
      renderer.setRenderTarget(onto);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(light, flat);
      gather.uniforms.uFresh.value = onto.texture;
      gather.uniforms.uBefore.value = old.texture;
      gather.uniforms.uShare.value = settle;
      paint(gather, into);
    };
    shed(landed, glowed, glowing);
    [glowing, glowed] = [glowed, glowing];
    shed(struck, reached, reaching);
    [reaching, reached] = [reached, reaching];
    shared.uReached.value = reached.texture;
    trace.uniforms.uTable.value = glowed.texture;

    trace.uniforms.uJitter.value.set(halton((frame % 64) + 1, 2) - 0.5, halton((frame % 64) + 1, 3) - 0.5);
    const [a, r] = [frame * 2.399963, Math.sqrt(halton((frame % 64) + 1, 5))];
    trace.uniforms.uSpot.value.set(r * Math.cos(a), r * Math.sin(a));
    trace.uniforms.uClock.value = calm ? frame : time;
    const away = mode === 'alone' ? shot.far : shot.far - 6;
    trace.uniforms.uSharpAt.value = away + (held() - 1 - away) * lifted();
    trace.uniforms.uDim.value = 1 - 0.6 * lifted();
    paint(trace, traced);
    blend.uniforms.uBefore.value = before.texture;
    blend.uniforms.uStill.value = calm;
    blend.uniforms.uShare.value = Math.max(1 / still, calm ? 0.004 : awake ? 0.22 : 0.12);
    paint(blend, now);
    [now, before] = [before, now];
    show.uniforms.uPicture.value = before.texture;
    show.uniforms.uShow.value = 1.15 * (calm ? 1 : smooth(time / 1.8));
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    // On a wide screen the figure and the buttons stand in the corners, clear of the pile
    const wide = stage.size.w > 900;
    Object.assign(panel.style, { flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', bottom: wide ? '1.5rem' : '4.3rem' });
    view.uAspect.value = aspect;
    // Marbles fall behind the words only on a narrow screen
    veil.style.opacity = back() > 1 ? '1' : '.35';
    view.uTan.value = TAN;
    view.uPixel.value = TAN / stage.rows;
    view.uShift.value = blend.uniforms.uShiftWas.value = 0.1;
    blend.uniforms.uTanWas.value = TAN;
    still = 0;
    if (calm) fresh = true;
  });

  return {
    drag(dx, dy) {
      const k = 2.2 / Math.min(stage.size.h, 900);
      turn += dx * k;
      if (!calm) spin = Math.max(-1.6, Math.min(1.6, dx * k * 14));
      tilt = Math.max(-1.3, Math.min(1.3, tilt + dy * k * 0.8));
      still = 0;
    },
    tap(x, y) {
      hint = clock + 13;
      still = 0;
      if (lift) {
        say(HINT);
        if (calm) putBack();
        else { lift.back = clock; awake = true; }
        return;
      }
      const i = (mode === 'heap' && !stirring) || mode === 'stacked' ? pick(x, y) : -1;
      if (i < 0) { say(HINT); return; }
      const touch = raise(i);
      if (calm) { awake = false; Object.assign(shot, goal()); aim(); carry(); upload(); }
      const told = touch === 1 ? 'One other marble touches this one.' : `${NUMBERS[touch]} others touch this one.`;
      say(mode === 'heap' ? `${told} In the middle of the pyramid it would be twelve.`
        : touch === 12 ? 'This one was inside the pile, and twelve others touch it. In three dimensions no more than twelve can.'
          : i < PILE ? `${told} It is on the outside of the pile. The ones inside have twelve.` : told);
    },
    dispose() {
      for (const t of [traced, now, before, landed, glowing, glowed, struck, reaching, reached, texture, grid.cells, grid.near, beams, trace, blend, gather, rays, show]) t.dispose();
      veil.remove();
      panel.remove();
      stage.dispose();
    },
  };
}
