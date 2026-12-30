import * as THREE from 'three';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { chainFrom, free, freeing, goodExample, pick, startAgain, swapped, type Swap } from '@/lib/four-color-theorem/kempe-search';
import { outside, STYLES, topOf, windowMap, type WindowMap } from '@/lib/four-color-theorem/windows';
import { mulberry32 } from '@/lib/statistics/random';
import { buildFrame, buildNave } from './nave';
import {
  AIR_FRAGMENT, DEPTH_FRAGMENT, DUST_FRAGMENT, DUST_VERTEX, FLAT_VERTEX, GLASS_FRAGMENT, GLASS_VERTEX, JOIN_FRAGMENT, LIT_FRAGMENT, MARK_FRAGMENT, MARK_VERTEX,
  NAME_FRAGMENT, NAME_VERTEX, PATCHES, STONE_FRAGMENT, STONE_VERTEX,
} from './shaders';

const HINT = 'Drag to move the sun. Tap a piece of glass, or its light on the floor, to change its color.';
const NAMES = ['red', 'blue', 'gold', 'green'];
/** How much red, green and blue the glass lets through: ruby, cobalt, honey, sea green, and then clear. They differ in lightness too, for eyes that do not tell red from green. */
const GLASS = [[0.60, 0.010, 0.020], [0.008, 0.095, 0.60], [0.95, 0.56, 0.075], [0.035, 0.37, 0.20], [0.46, 0.45, 0.42]];
const CLEAR = 4;
/** What it says about the windows after the first */
const FACTS = [
  'Another window. Francis Guthrie raised the question in 1852, while coloring a map of the counties of England.',
  'This one is an invented country. In 1879 Alfred Kempe published a proof that used these chains. In 1890 Percy Heawood found the gap in it.',
  'Another window. In 2005 Georges Gonthier had the whole proof checked, step by step, by a proof assistant called Coq.',
];
/** Where the opening looks first, and the piece that is stuck for all to see */
const FOCUS = [-1.32, 3.55] as const;
const STUCK_AT = 14.4;
/** With this seed, once this many pieces have their color, one stuck piece can be freed by a long chain near the middle */
const OPENING = { seed: 817, pieces: 56 };
/** How long a finished window stays, and how long the light takes to go and come back */
const STAY = 20;
const DUSK = 4.5;
/** Room in the table of pieces */
const TABLE = 64;

interface Change { at: number; piece: number; colour: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.32, radius: 0.72, threshold: 0.66 }, sharpness: { max: small ? 1.6 : 1.5, min: 0.7 }, glow: 0.2,
  });
  if (!stage) return null;
  const { renderer } = stage;

  // ---- textures
  const noise = clouds();
  const target = (w: number, h: number, options: THREE.RenderTargetOptions) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
  const [across, up] = small ? [1024, 1280] : [1792, 2240];
  const marks = target(across, up, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const names = target(across, up, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const lit = target(small ? 640 : 1024, small ? 800 : 1280, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const nave = target(4, 4, { depthBuffer: true, samples: 4 });
  const haze = target(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  marks.texture.anisotropy = 4;
  const table = new Float32Array(TABLE * 32 * 4);
  const pieces = new THREE.DataTexture(table, TABLE, 32, THREE.RGBAFormat, THREE.FloatType);

  // ---- what the shaders share
  const patchAt = Array.from({ length: PATCHES }, () => new THREE.Vector3());
  const patch = Array.from({ length: PATCHES }, () => new THREE.Vector3());
  const shared = {
    uNoise: { value: noise }, uMarks: { value: marks.texture }, uNames: { value: names.texture }, uPieces: { value: pieces }, uLit: { value: lit.texture },
    uBox: { value: new THREE.Vector4() }, uOutline: { value: new THREE.Vector4() }, uRound: { value: 0 }, uTop: { value: 1 }, uSun: { value: new THREE.Vector3(0.3, -0.7, 1) },
    uPower: { value: 1 }, uGold: { value: new THREE.Vector3(1, 1, 1) }, uDim: { value: 0 }, uClock: { value: 0 }, uShow: { value: 0 }, uHaze: { value: 0 }, uNave: { value: nave.texture }, uAir: { value: haze.texture },
    uEye: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uAhead: { value: new THREE.Vector3() },
    uTan: { value: 0.56 }, uAspect: { value: 1 }, uSharp: { value: 1 }, uPatchAt: { value: patchAt }, uPatch: { value: patch },
  };

  // ---- the church
  const church = new THREE.Scene();
  const eye = new THREE.PerspectiveCamera(58, 1, 0.1, 80);
  const stone = (uCourses: number, uFloor: number) => new THREE.ShaderMaterial({
    vertexShader: STONE_VERTEX, fragmentShader: STONE_FRAGMENT, uniforms: { ...shared, uCourses: { value: uCourses }, uFloor: { value: uFloor } }, side: THREE.DoubleSide,
  });
  const [blocks, smoothStone, slabs] = [stone(1, 0), stone(0, 0), stone(1, 1)];
  const built = buildNave(small);
  church.add(new THREE.Mesh(built.walls, blocks), new THREE.Mesh(built.carved, smoothStone), new THREE.Mesh(built.floor, slabs));
  const [endWall, frame, glass] = [new THREE.Mesh(undefined, blocks), new THREE.Mesh(undefined, smoothStone), new THREE.Mesh(undefined, new THREE.ShaderMaterial({ vertexShader: GLASS_VERTEX, fragmentShader: GLASS_FRAGMENT, uniforms: shared }))];
  church.add(endWall, frame, glass);
  church.traverse((o) => { o.frustumCulled = false; });

  // Depth first, so that the costly stone is worked out only where it is seen
  const depth = new THREE.ShaderMaterial({ vertexShader: STONE_VERTEX, fragmentShader: DEPTH_FRAGMENT, colorWrite: false, side: THREE.DoubleSide });

  // ---- drawing the window into its textures
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const least = { blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const;
  const markMaterial = new THREE.ShaderMaterial({ vertexShader: MARK_VERTEX, fragmentShader: MARK_FRAGMENT, uniforms: shared, ...least });
  const nameMaterial = new THREE.ShaderMaterial({ vertexShader: NAME_VERTEX, fragmentShader: NAME_FRAGMENT, uniforms: shared, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const litMesh = screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: LIT_FRAGMENT, uniforms: shared, depthTest: false, depthWrite: false }));
  const paint = (mesh: THREE.Object3D, into: THREE.WebGLRenderTarget, clear: number) => {
    const scene = new THREE.Scene().add(mesh);
    renderer.setRenderTarget(into);
    renderer.setClearColor(new THREE.Color(clear, clear, clear), 1);
    renderer.clear();
    renderer.render(scene, flat);
    renderer.setRenderTarget(null);
    renderer.setClearColor(0, 0);
  };

  let map!: WindowMap;
  let colour: number[] = [];
  let shown: number[] = []; // the colour each piece has, or is turning into, on the screen
  let changes: Change[] = [];
  let busy = new Float64Array(0); // when the last planned change of each piece begins
  let begun = new Float64Array(0);
  let glow = new Float64Array(0); // pointing a piece out: how brightly, and how brightly it should be
  let wish = new Float64Array(0);
  let order: number[] = [];
  let rand = mulberry32(5);
  let round = 0;

  const install = (n: number) => {
    map = windowMap(STYLES[n % STYLES.length], 7 + n * 13);
    rand = mulberry32(OPENING.seed + n);
    const { outline: o, box, borders, joints, tiles } = map;
    shared.uBox.value.set(box[0], box[1], 1 / (box[2] - box[0]), 1 / (box[3] - box[1]));
    shared.uOutline.value.set(o.w, o.round ? o.s - o.r : o.b, o.s, o.r);
    shared.uRound.value = o.round ? 1 : 0;
    shared.uTop.value = topOf(o);
    const count = borders.length / 5 + joints.length / 2;
    const ends = new Float32Array(count * 4);
    const kind = new Float32Array(count);
    for (let i = 0; i < borders.length / 5; i++) { ends.set(borders.subarray(i * 5, i * 5 + 4), i * 4); kind[i] = borders[i * 5 + 4]; }
    for (let i = 0, k = borders.length / 5; i < joints.length; i += 2, k++) { ends.set([joints[i], joints[i + 1], joints[i], joints[i + 1]], k * 4); kind[k] = 2; }
    const strips = new THREE.InstancedBufferGeometry();
    strips.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3));
    strips.setAttribute('aEnds', new THREE.InstancedBufferAttribute(ends, 4));
    strips.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 1));
    strips.instanceCount = count;
    const lines = new THREE.Mesh(strips, markMaterial);
    lines.frustumCulled = false;
    paint(lines, marks, 1);
    strips.dispose();
    const area = new THREE.BufferGeometry();
    area.setAttribute('position', new THREE.BufferAttribute(tiles, 3));
    const tiled = new THREE.Mesh(area, nameMaterial);
    tiled.frustumCulled = false;
    paint(tiled, names, 0);
    area.dispose();
    const next = buildFrame(o);
    for (const [mesh, g] of [[endWall, next.wall], [frame, next.frame], [glass, next.glass]] as const) { mesh.geometry.dispose(); mesh.geometry = g; }

    const N = map.pieces.length;
    colour = new Array<number>(N).fill(-1);
    shown = new Array<number>(N).fill(CLEAR);
    changes = [];
    busy = new Float64Array(N);
    begun = new Float64Array(N).fill(-1e3);
    glow = new Float64Array(N);
    wish = new Float64Array(N);
    pieces.needsUpdate = true;
    for (let i = 0; i < N; i++) { write(i, 0, GLASS[CLEAR], 1); write(i, 1, GLASS[CLEAR], 0); }
    const [fx, fy] = n ? (o.round ? [0, o.s] : [(rand() - 0.5) * 6, 2 + 5 * rand()]) : FOCUS;
    const far = map.pieces.map((p) => Math.hypot(p.x - fx, p.y - fy) * (0.8 + 0.4 * rand()));
    order = map.pieces.map((_, i) => i).sort((a, b) => far[a] - far[b]);
    // Nine patches of glass, each a lamp for the stone around
    for (let i = 0; i < PATCHES; i++) patchAt[i].set(o.w * 0.62 * ((i % 3) - 1), shared.uOutline.value.y + (topOf(o) - shared.uOutline.value.y) * ((i / 3 | 0) + 0.5) / 3.2, 0);
  };
  function write(piece: number, row: 0 | 1, rgb: readonly number[], a: number) {
    const k = ((Math.floor(piece / TABLE) * 2 + row) * TABLE + (piece % TABLE)) * 4;
    table[k] = rgb[0]; table[k + 1] = rgb[1]; table[k + 2] = rgb[2]; table[k + 3] = a;
  }
  const row = (piece: number, r: 0 | 1) => ((Math.floor(piece / TABLE) * 2 + r) * TABLE + (piece % TABLE)) * 4;

  // ---- colouring. The colours are decided at once, and then shown one after another.
  let now = 0;
  const DYE = 0.75;
  const show = (piece: number, to: number, at: number) => {
    const when = Math.max(at, busy[piece] + 0.06);
    busy[piece] = when;
    changes.push({ at: when, piece, colour: to });
  };
  const play = (swap: Swap, at: number, gap: number, single = false) => {
    if (single) { swap.waves.flat().forEach((v, k) => show(v, colour[v], at + k * gap)); return at + swap.waves.flat().length * gap; }
    swap.waves.forEach((wave, k) => wave.forEach((v) => show(v, colour[v], at + k * gap)));
    return at + swap.waves.length * gap;
  };
  const choose = (v: number) => pick(map.neighbours, colour, v, rand);
  /** Free a stuck piece by Kempe swaps, and colour it. Returns when that will be done. */
  const repair = (v: number, at: number, gap: number, single = false): { swaps: Swap[]; done: number } => {
    const swaps = freeing(map.neighbours, colour, v);
    let t = at;
    if (!swaps) {
      startAgain(map.neighbours).forEach((c, i) => { colour[i] = c; show(i, c, at + 1.5 * rand()); });
      return { swaps: [], done: at + 2 };
    }
    for (const swap of swaps) { colour = swapped(colour, swap); t = play(swap, t, gap, single); }
    colour[v] = choose(v);
    show(v, colour[v], t + 0.1);
    return { swaps, done: t + 0.1 };
  };

  let nextAt = calm ? 0 : 3.8;
  let left = 0; // pieces still clear
  let lesson: { piece: number; at: number; swapAt: number; done: number; chain: number[] } | null = null;
  let taught = false;
  let finishedAt = -1;
  let turnAt = Infinity; // when the light goes, for the next window
  let hintAt = Infinity;
  let started = 0;
  const words = (line: string, seconds = 11) => { say(line); hintAt = now + seconds; };

  /** One stuck piece, slowly: point it out, light up the chain, swap it */
  const teach = (slow: boolean) => {
    const near = round ? order : order.filter((v) => { const p = map.pieces[v]; return Math.hypot(p.x - FOCUS[0], p.y - FOCUS[1]) < 4 && p.y < 4.9; });
    const v = goodExample(map.neighbours, colour, near, (w) => map.pieces[w].area)?.piece;
    if (v === undefined) return false;
    const wait = slow ? 5.2 : 2.2;
    const { swaps, done } = repair(v, now + wait + 2.2, slow ? 0.25 : 0.14, true);
    lesson = { piece: v, at: now, swapAt: now + wait, done, chain: swaps[0].waves.flat() };
    left--;
    return true;
  };
  const colourOne = () => {
    let v = -1;
    for (const w of order) {
      if (colour[w] >= 0) continue;
      // Until the first stuck piece is shown, leave the others that are stuck for later
      if (!taught && !free(map.neighbours, colour, w).length) continue;
      v = w;
      break;
    }
    if (v < 0) v = order.find((w) => colour[w] < 0) ?? -1;
    if (v < 0) return;
    if (free(map.neighbours, colour, v).length) { colour[v] = choose(v); show(v, colour[v], now); } else { wish[v] = 1; repair(v, now + 0.25, 0.07); }
    left--;
  };
  const begin = () => { left = map.pieces.length; taught = false; finishedAt = -1; lesson = null; started = now; };

  install(0);
  begin();
  if (calm) {
    taught = true;
    while (left > 0) { now += 0.01; colourOne(); }
    now = 1e3;
    finishedAt = now;
  }

  /** Move every piece on, and add up the light of each patch. True when something changed. */
  const develop = (dt: number): boolean => {
    let moved = false;
    if (changes.length) {
      changes.sort((a, b) => a.at - b.at);
      while (changes.length && changes[0].at <= now) {
        const { piece, colour: to, at } = changes.shift()!;
        // What it looks like now becomes the old colour
        const [a, b] = [row(piece, 0), row(piece, 1)];
        const s = Math.min(1, Math.max(0, table[a + 3]));
        for (let k = 0; k < 3; k++) { table[b + k] += (table[a + k] - table[b + k]) * s; table[a + k] = GLASS[to][k]; }
        table[a + 3] = 0;
        begun[piece] = at;
        busy[piece] = Math.max(busy[piece], at);
        shown[piece] = to;
        if (wish[piece] && !lesson) wish[piece] = 0;
        glow[piece] = Math.max(glow[piece], 0.5);
        moved = true;
      }
    }
    for (const p of patch) p.set(0, 0, 0);
    for (let i = 0; i < shown.length; i++) {
      const [a, b] = [row(i, 0), row(i, 1)];
      const s = calm ? 1 : Math.min(1, (now - begun[i]) / DYE);
      if (table[a + 3] !== s) { table[a + 3] = s; moved = true; }
      const g = glow[i] + (wish[i] - glow[i]) * Math.min(1, dt * (wish[i] > glow[i] ? 5 : 2.2));
      if (Math.abs(g - glow[i]) > 1e-4) moved = true;
      glow[i] = g;
      table[b + 3] = g;
      const m = map.pieces[i];
      const o = shared.uOutline.value;
      const column = Math.min(2, Math.max(0, Math.floor(((m.x / o.x + 1) / 2) * 3)));
      const level = Math.min(2, Math.max(0, Math.floor(((m.y - o.y) / (shared.uTop.value - o.y)) * 3)));
      const k = level * 3 + column;
      const lamp = m.area * (1 + shared.uDim.value * (0.6 * g - 0.8));
      patch[k].x += lamp * (table[b] + (table[a] - table[b]) * s);
      patch[k].y += lamp * (table[b + 1] + (table[a + 1] - table[b + 1]) * s);
      patch[k].z += lamp * (table[b + 2] + (table[a + 2] - table[b + 2]) * s);
    }
    for (const p of patch) p.multiply(shared.uGold.value);
    if (moved) pieces.needsUpdate = true;
    return moved;
  };

  // ---- the air and the dust, drawn over the picture of the church
  const air = new THREE.Scene().add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: AIR_FRAGMENT, uniforms: shared, defines: { STEPS: small ? 30 : 48 }, depthTest: false, depthWrite: false,
  })));
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: JOIN_FRAGMENT, uniforms: shared, depthTest: false, depthWrite: false })));
  const specks = small ? 2500 : 6000;
  const dust = new THREE.BufferGeometry();
  dust.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: specks * 3 }, () => Math.random()), 3));
  dust.setAttribute('aLuck', new THREE.Float32BufferAttribute(Array.from({ length: specks * 2 }, () => Math.random()), 2));
  const motes = new THREE.Points(dust, new THREE.ShaderMaterial({
    vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms: shared, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  motes.frustumCulled = false;
  motes.renderOrder = 1;
  stage.scene.add(motes);

  // Quiet for the words, fading out smoothly
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  const dim = (size: string, at: string) => `radial-gradient(${size} at 50% ${at},rgb(4 5 12/.8),rgb(4 5 12/.74) 40%,rgb(4 5 12/.5) 62%,rgb(4 5 12/.2) 82%,transparent)`;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(30rem,82vw) 8.6rem', 'max(8.3rem,calc(7.5svh + 4rem))')},${dim('min(9rem,40vw) 3rem', 'calc(100% - 2.6rem)')}`;
  container.appendChild(shade);

  // ---- where you stand, and where the sun is
  const sun = { x: 0.30, y: 0.86 };
  let aim = 0; // where to look so that the top of the window is just under the words
  let back = 22; // how far back to stand to see all of it
  const pull = { x: 0, y: 0 };
  const at = new THREE.Vector3();
  const see = new THREE.Vector3();
  const place = (clock: number, dt: number) => {
    const s = calm ? 1 : 0.62 * smooth((clock - 6.5) / 9) + 0.1 * smooth((clock - 14) / 12) + 0.28 * smooth((clock - 24) / 12);
    const near = 1.25;
    const top = shared.uTop.value;
    const o = shared.uOutline.value;
    const [tan, aspect] = [shared.uTan.value, shared.uAspect.value];
    const wantBack = Math.max(20.5, (top - o.y) / (tan * 1.02), (o.x + 0.8) / (tan * aspect));
    const high = 5.2;
    const wantAim = high + wantBack * Math.tan(Math.atan((top - high) / wantBack) - Math.atan((aspect < 1 ? 0.44 : 0.56) * tan));
    const glide = !aim || calm ? 1 : Math.min(1, dt * 1.2);
    back += (wantBack - back) * glide;
    aim += (wantAim - aim) * glide;
    const z = near * Math.pow(back / near, s);
    const k = (z - near) / (back - near);
    const sway = calm ? 0 : clock;
    at.set(-1.55 - 0.65 * k + 0.25 * Math.sin(sway * 0.11) * Math.min(1, s * 2) + 0.09 * Math.sin(sway * 0.35) * (1 - s), 3.5 + (high - 3.5) * k + 0.05 * Math.sin(sway * 0.27), z);
    const look = Math.pow(s, 1.4);
    see.set(FOCUS[0] + (0.2 - FOCUS[0]) * look, FOCUS[1] + 0.05 + (aim - FOCUS[1]) * look + (calm ? 0 : -2.6 * s * (1 - s)), 0);
    eye.position.copy(at);
    eye.lookAt(see);
    eye.updateMatrixWorld();
    const m = eye.matrixWorld.elements;
    shared.uEye.value.copy(at);
    shared.uRight.value.set(m[0], m[1], m[2]);
    shared.uUp.value.set(m[4], m[5], m[6]);
    shared.uAhead.value.set(-m[8], -m[9], -m[10]);
  };

  let stale = true;
  // The words over the opening keep real time, and so must the picture, even where the first frames are slow
  const born = performance.now();
  stage.run((dt, ran) => {
    const clock = calm ? ran : (performance.now() - born) / 1000;
    now = clock;
    shared.uClock.value = calm ? 40 : clock;
    shared.uShow.value = calm ? 1 : smooth(clock / 2);
    let power = 1;
    if (!calm) {
      const t = now - started;
      // Slowly at first, then faster and faster
      if (left > 0 && now >= nextAt && !lesson) {
        const enough = !round && map.pieces.length - left >= OPENING.pieces;
        if (!taught && t > (round ? 5 : STUCK_AT) && teach(!round)) taught = true;
        else if (taught || !enough || t > STUCK_AT + 1) {
          const rate = taught ? (round ? 18 : 48) : round ? 9 : 0.9 + 14 * smooth((t - 7.5) / 5);
          for (let k = 0; k < 6 && nextAt <= now && left > 0; k++) { colourOne(); nextAt = Math.max(nextAt, now - 0.1) + (0.7 + 0.6 * rand()) / rate; }
        }
      }
      if (!left && !changes.length && finishedAt < 0) { finishedAt = now; turnAt = now + STAY; }
      if (now > turnAt) {
        // The sun goes in. When it comes out again, there is a new window.
        const s = (now - turnAt) / DUSK;
        power = s < 1 ? 1 - smooth(s) : smooth(s - 1.15);
        if (s > 1.05 && finishedAt >= 0) { install(++round); begin(); nextAt = now + DUSK * 0.9; stale = true; words(FACTS[(round - 1) % FACTS.length], 14); }
        if (s > 2.3) { turnAt = Infinity; }
      }
      if (now > hintAt) { hintAt = Infinity; say(HINT); }
    }
    sun.x = Math.min(0.85, Math.max(-0.85, sun.x + pull.x * dt));
    sun.y = Math.min(1.35, Math.max(0.42, sun.y + pull.y * dt));
    pull.x *= Math.exp(-dt * 3);
    pull.y *= Math.exp(-dt * 3);
    // The opening is a sunrise: the sun begins low and gold, straight behind the glass
    const risen = calm ? 1 : smooth((clock - 7) / 20);
    const wander = calm ? 0 : 0.05 * Math.sin(clock * 0.06);
    shared.uSun.value.set(-0.02 + (sun.x + 0.02) * risen + wander, -(0.13 + (sun.y - 0.13) * risen), 1).normalize();
    const gold = shared.uGold.value;
    gold.set(1.2 - 0.16 * risen, 0.86 + 0.10 * risen, 0.42 + 0.46 * risen);
    let focus = 0;
    if (lesson) {
      const l = lesson;
      focus = smooth((now - l.at) / 0.9) * (1 - smooth((now - l.done - 0.6) / 1.2));
      wish[l.piece] = now < l.done ? 0.62 + 0.24 * Math.sin((now - l.at) * 2.6) : 0.8;
      if (now > l.swapAt) l.chain.forEach((v, k) => { if (now > l.swapAt + k * 0.09) wish[v] = 0.55; });
      if (now > l.done + 0.6) { wish.fill(0); lesson = null; nextAt = now + 0.3; }
    }
    const dimmed = shared.uDim.value;
    shared.uDim.value = lesson ? focus : Math.max(0, dimmed - dt / 0.8);
    shared.uPower.value = power * (1 + (finishedAt >= 0 && !calm ? 0.18 * smooth((now - finishedAt) / 3) : calm ? 0.18 : 0));
    if (develop(dt) || shared.uDim.value !== dimmed || stale) { paint(litMesh, lit, 0); stale = false; }

    place(clock, dt);
    // Close to the glass there is no air to speak of in between
    shared.uHaze.value = 0.042 * smooth((at.z - 1.5) / 7);
    renderer.setRenderTarget(nave);
    renderer.clear();
    renderer.autoClear = false;
    church.overrideMaterial = depth;
    renderer.render(church, eye);
    church.overrideMaterial = null;
    renderer.render(church, eye);
    renderer.autoClear = true;
    renderer.setRenderTarget(haze);
    renderer.render(air, eye);
    renderer.setRenderTarget(null);
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    shared.uAspect.value = aspect;
    shared.uTan.value = aspect < 1 ? Math.max(0.56, 0.27 / aspect) : 0.56;
    shared.uSharp.value = stage.rows / stage.size.h;
    eye.fov = (2 * Math.atan(shared.uTan.value) * 180) / Math.PI;
    eye.aspect = aspect;
    eye.updateProjectionMatrix();
    nave.setSize(Math.round(stage.rows * aspect), Math.round(stage.rows));
    haze.setSize(Math.round(stage.rows * aspect / 2), Math.round(stage.rows / 2));
  });

  /** The piece that lets through the light at a place on the screen: in the window itself, or on the floor */
  const pieceUnder = (x: number, y: number): number => {
    const v = new THREE.Vector3((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2, 0.5).unproject(eye).sub(eye.position).normalize();
    const e = eye.position;
    const q = v.z < 0 ? e.clone().addScaledVector(v, -e.z / v.z) : null;
    if (q && q.y > 0) return outside(map.outline, q.x, q.y) < 0 ? map.pieceAt(q.x, q.y) : -1;
    if (v.y >= 0) return -1;
    const f = e.clone().addScaledVector(v, -e.y / v.y);
    const s = shared.uSun.value;
    return map.pieceAt(f.x - (s.x * f.z) / s.z, (-s.y * f.z) / s.z);
  };

  return {
    drag(dx, dy) {
      const [x, y] = [dx * 0.0016, -dy * 0.0018];
      sun.x = Math.min(0.85, Math.max(-0.85, sun.x + x));
      sun.y = Math.min(1.35, Math.max(0.42, sun.y + y));
      if (!calm) { pull.x = x * 14; pull.y = y * 14; }
    },
    tap(x, y) {
      let v = pieceUnder(x, y);
      if (v < 0) v = map.pieces.reduce((best, p, i) => (Math.hypot(p.x, p.y - 6) < Math.hypot(map.pieces[best].x, map.pieces[best].y - 6) ? i : best), 0);
      // Do not wait for a repair that is still going on
      if (lesson) { lesson = null; wish.fill(0); nextAt = now + 0.5; }
      for (const c of changes) c.at = Math.min(c.at, now);
      busy.fill(now - 1);
      if (turnAt < Infinity && now < turnAt) turnAt = now + STAY;
      if (colour[v] < 0) {
        left--;
        if (free(map.neighbours, colour, v).length) {
          colour[v] = choose(v);
          show(v, colour[v], now + 0.05);
          words(`This piece becomes ${NAMES[colour[v]]}, a color that none of its neighbors has.`);
        } else {
          taught = true;
          repair(v, now + 0.5, 0.12);
          words('That piece touched all four colors. Two of them traded places along a chain, and it was free.');
        }
        return;
      }
      const to = (colour[v] + 1) % 4;
      const from = colour[v];
      const chain = chainFrom(map.neighbours, colour, v, to);
      colour = swapped(colour, chain);
      const deep = chain.waves.length;
      play(chain, now + 0.05, Math.min(0.24, 2.6 / deep));
      const others = chain.waves.flat().length - 1;
      const did = `You turned ${NAMES[from]} into ${NAMES[to]}.`;
      words(!others ? `${did} None of its neighbors was ${NAMES[to]}, so nothing else had to change.`
        : others === 1 ? `${did} One neighbor was ${NAMES[to]} already, so it became ${NAMES[from]}.`
        : `${did} Neighbors that now matched had to swap too, and so on along the chain: ${others} more pieces.`);
    },
    dispose() {
      shade.remove();
      disposeObject3D(church);
      disposeObject3D(air);
      for (const t of [marks, names, lit, nave, haze]) t.dispose();
      for (const t of [noise, pieces]) t.dispose();
      depth.dispose();
      markMaterial.dispose();
      nameMaterial.dispose();
      litMesh.geometry.dispose();
      (litMesh.material as THREE.Material).dispose();
      stage.dispose();
    },
  };
}

/** Four seamless clouds of different grain, one to a channel, each spread evenly between 0 and 1 */
function clouds(): THREE.DataTexture {
  const N = 256;
  const data = new Uint16Array(N * N * 4);
  const rand = mulberry32(3);
  [[4, 6], [8, 5], [3, 5], [16, 4]].forEach(([first, octaves], channel) => {
    const sum = new Float32Array(N * N);
    for (let o = 0, f = first, a = 1; o < octaves && f <= N / 2; o++, f *= 2, a *= 0.52) {
      const lattice = Float32Array.from({ length: f * f }, rand);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const [u, v] = [(x * f) / N, (y * f) / N];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [s, t] = [smooth(u - i), smooth(v - j)];
        const get = (p: number, q: number) => lattice[(q % f) * f + (p % f)];
        sum[y * N + x] += a * ((get(i, j) * (1 - s) + get(i + 1, j) * s) * (1 - t) + (get(i, j + 1) * (1 - s) + get(i + 1, j + 1) * s) * t);
      }
    }
    const [lo, hi] = sum.reduce(([l, h], v) => [Math.min(l, v), Math.max(h, v)], [Infinity, -Infinity]);
    sum.forEach((v, i) => { data[i * 4 + channel] = THREE.DataUtils.toHalfFloat((v - lo) / (hi - lo)); });
  });
  const texture = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
