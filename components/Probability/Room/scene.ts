import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { ALL_PATHS, ROWS, dropBead, expectedShare, heapUp, pathsTo, type Fall, type Rule } from '@/lib/probability/bead-fall';
import { mulberry32, type Rng } from '@/lib/probability/random';
import {
  BEAD_FRAGMENT, BEAD_VERTEX, BOKEH_FRAGMENT, BOKEH_VERTEX, FLOOR_FRAGMENT, FRAME_FRAGMENT, FRAME_VERTEX, GLASS_FRAGMENT, GLASS_VERTEX, LINE_FRAGMENT, LINE_VERTEX,
  MACHINE, PIN_FRAGMENT, PIN_VERTEX, PLATE_FRAGMENT, PLATE_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX, WORDS_FRAGMENT, WORDS_VERTEX,
} from './shaders';

const RULES: (Rule & { lean: number })[] = [{ p: 0.5, kick: 0, lean: 0 }, { p: 0.7, kick: 0, lean: 0.62 }, { p: 0.5, kick: 3, lean: 0 }];
const MIDDLE = ROWS / 2;
/** Where the front glass is */
const FRONT = MACHINE.bed - MACHINE.deep / 2;
const TOP = MACHINE.pins + MACHINE.step * (ROWS - 1);
/** Threads shown with the bead that was tapped */
const THREADS = 150;
/** Samples of the predicted line, across 28 channels */
const SAMPLES = 256;

/** Three shades of glass for each round, and the light that goes with them */
const GLASS = [
  { a: [0.006, 0.075, 0.72], b: [0.004, 0.40, 0.66], c: [0.46, 0.60, 0.80], tint: [0.10, 0.30, 1.0] },
  { a: [0.62, 0.004, 0.012], b: [0.20, 0.002, 0.045], c: [0.85, 0.52, 0.36], tint: [0.60, 0.05, 0.07] },
  { a: [0.002, 0.40, 0.17], b: [0.004, 0.30, 0.42], c: [0.55, 0.78, 0.55], tint: [0.04, 0.62, 0.60] },
];
/** The beads come in waves, each of one kind (0 for gold), so the heaps show in layers when each part fell */
const WAVES: [kind: number, share: number][] = [[1, 0.13], [0, 0.035], [2, 0.13], [1, 0.10], [3, 0.09], [0, 0.05], [1, 0.14], [2, 0.08], [0, 0.03], [3, 0.09], [1, 0.08], [0, 0.045]];
function waveAt(share: number): number {
  let sum = 0;
  return (WAVES.find(([, size]) => (sum += size) > share) ?? WAVES[WAVES.length - 1])[0];
}

/** Seconds, then where the camera looks (x, y), from how far, turned how far to the side, and from how far above */
type Shot = [at: number, x: number, y: number, far: number, turn: number, above: number];
const HOME: Shot = [0, 0.4, 5.0, 21, -0.55, -0.1];
const PATHS: Shot = [0, 0, 10.6, 41, 0.14, -0.05];
/** Seconds of a round, whose heaps are full at 20. It opens on the last one falling out. */
const TOUR: Shot[] = [
  [0, 0, 5, 30, -0.3, -0.08], [4.5, 0, 17, 13, -0.6, -0.1], [9.5, -1, 4.4, 13, -0.8, -0.05], [20, 3, 4.6, 12, -0.68, -0.08], [25, 0, 4.0, 29, -0.5, -0.08], [40, 0, 4.0, 28, -0.32, -0.08],
];
const REVEAL: Shot[] = [
  [10.4, 0, 8, 9, 0.45, 0.04], [11.8, 0, 18, 11, 0.42, 0.04], [14.5, 0, 11.5, 13, 0.35, 0], [17, 0, 12, 15, -0.2, -0.08], [21.5, -1.5, 3.2, 13, -0.8, -0.04], [35, 3, 4.6, 12.5, -0.66, -0.08], [41, 0, 4.0, 29, -0.5, -0.08], [60, 0, 4.0, 28, -0.32, -0.08],
];

function shotAt(shots: Shot[], t: number): Shot {
  const i = shots.findIndex((s) => s[0] > t);
  if (i === 0) return shots[0];
  if (i < 0) return shots[shots.length - 1];
  const [a, b] = [shots[i - 1], shots[i]];
  const f = smooth((t - a[0]) / (b[0] - a[0]));
  return a.map((v, k) => v + (b[k] - v) * f) as Shot;
}

/** One filling of the machine */
interface Round {
  rule: Rule & { lean: number };
  falls: Fall[];
  /** When each bead comes to rest, in order */
  landed: Float32Array;
  end: number;
  clock: number;
  drain: number;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.32, radius: 0.55, threshold: 0.75 }, sharpness: { max: 1.5, min: 0.7 }, samples: 4, glow: 0.25,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  camera.far = 200;

  const rng = mulberry32(calm ? 24 : Math.floor(Math.random() * 2 ** 31));
  const small = container.clientWidth < 700;
  const radius = small ? 0.09 : 0.07;

  // One heap is worked out bead by bead, and every channel is filled from it
  const most = small ? 2500 : 5000;
  const heap = heapUp(rng, radius, MACHINE.wide, MACHINE.bed, most);
  let tops = 0;
  for (let i = most - 200; i < most; i++) tops += heap[i * 3 + 1] / i / 200;
  const perBead = tops;
  const room = Math.floor((MACHINE.tall - 0.5) / perBead);
  const count = Math.min(Math.floor(room / 1.06 / expectedShare(RULES[1], 17)), Math.floor(most / 0.2));

  const shared = {
    uEye: { value: new THREE.Vector3() }, uSpark: { value: new THREE.Vector4() }, uLamp: { value: new THREE.Vector3(0, 8, 14) },
    uTint: { value: new THREE.Vector3(...GLASS[0].tint) }, uDim: { value: 1 }, uPixel: { value: 0.001 }, uBead: { value: radius },
    uGlassA: { value: new THREE.Vector3(...GLASS[0].a) }, uGlassB: { value: new THREE.Vector3(...GLASS[0].b) }, uGlassC: { value: new THREE.Vector3(...GLASS[0].c) },
    uLean: { value: 0 }, uLineOn: { value: 1 },
  };
  type Uniforms = Record<string, { value: unknown }>;
  const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
  /** Put something in the room, and again upside down in the polished floor */
  const show = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own: Uniforms = {}, look: THREE.ShaderMaterialParameters = {}) =>
    [1, -1].map((flip) => {
      const uniforms = { ...shared, ...own, uFlip: { value: flip } };
      const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: THREE.DoubleSide, ...look }));
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    });
  const instanced = (base: THREE.BufferGeometry, instances: number) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.attributes = { ...base.attributes };
    g.instanceCount = instances;
    return g;
  };

  const shareOf = (rule: Rule) => Float32Array.from({ length: SAMPLES }, (_, i) => expectedShare(rule, -2 + (i * 28) / (SAMPLES - 1)));
  const shares = RULES.map((rule) => {
    const t = new THREE.DataTexture(shareOf(rule), SAMPLES, 1, THREE.RedFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  });
  const line = { uShare: { value: shares[0] }, uLanded: { value: 0 }, uOn: { value: 1 }, uWide: { value: 1 }, uColour: { value: new THREE.Vector3(2.4, 1.45, 0.62) } };

  const veiled = { uAspect: { value: 1 } };

  // --- The machine ---
  {
    const { pinRadius: r, deep, half, tall, floor, bed } = MACHINE;
    const front = bed - deep / 2;
    const pins: number[] = [];
    for (let row = 0; row < ROWS; row++) for (let x = -12.5 + (row % 2 ? 0 : 0.5); x <= 12.5; x++) pins.push(x, TOP - row * MACHINE.step);
    const rod = new THREE.LatheGeometry([[r, -deep / 2], [r, deep / 2 - 0.03], [r - 0.03, deep / 2], [0, deep / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 28).rotateX(Math.PI / 2);
    const field = instanced(rod, pins.length / 2);
    field.setAttribute('aPin', new THREE.InstancedBufferAttribute(new Float32Array(pins), 2));
    show(field, PIN_VERTEX, PIN_FRAGMENT);

    show(new THREE.PlaneGeometry(2 * half, TOP + 2).translate(0, (TOP + 2) / 2, -deep / 2 - 0.02), PLATE_VERTEX, PLATE_FRAGMENT);

    const bar = (w: number, h: number, d: number, x: number, y: number, z = 0) => show(new RoundedBoxGeometry(w, h, d, 3, 0.07).translate(x, y, z), FRAME_VERTEX, FRAME_FRAGMENT);
    for (const side of [-1, 1]) {
      bar(0.34, TOP + 3.4, 0.34, side * (half + 0.1), (TOP + 3.4) / 2 - 0.4, deep / 2);
      bar(0.34, TOP + 3.4, 0.34, side * (half + 0.1), (TOP + 3.4) / 2 - 0.4, -deep / 2);
      bar(0.34, -floor, 0.34, side * (half + 0.1), floor / 2, front);
      bar(0.34, -floor, 0.34, side * (half + 0.1), floor / 2, -deep / 2);
    }
    bar(2 * half + 0.6, 0.22, 0.16, 0, -0.12, front + 0.06);
    for (const side of [-1, 1]) bar(0.2, 0.22, bed, side * (half + 0.1), -0.12, front - bed / 2);
    bar(2 * half + 0.6, 0.22, 0.16, 0, -0.12, -deep / 2 - 0.06);
    bar(2 * half + 0.6, 0.3, deep + 0.4, 0, TOP + 2.2);
    // The spout the beads come from
    const spout = new THREE.LatheGeometry([[0.26, 0], [0.3, 0.05], [0.26, 0.12], [0.26, 0.5], [0.7, 1.1]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
    show(spout.scale(1, 1, 1.9).translate(0, TOP + 1.05, 0), FRAME_VERTEX, FRAME_FRAGMENT);

    const sheets = instanced(new THREE.BoxGeometry(0.05, tall, bed).translate(0, tall / 2, front - bed / 2), ROWS + 2);
    sheets.setAttribute('aSheet', new THREE.InstancedBufferAttribute(Float32Array.from({ length: ROWS + 2 }, (_, i) => i - 12.5), 1));
    for (const mesh of show(sheets, GLASS_VERTEX, GLASS_FRAGMENT, line, additive)) mesh.renderOrder = 2;

    const ground = new THREE.PlaneGeometry(160, 90).rotateX(-Math.PI / 2).translate(0, floor, 5);
    const [polish, below] = show(ground, PLATE_VERTEX, FLOOR_FRAGMENT, line, additive);
    polish.renderOrder = 1;
    scene.remove(below);
    below.material.dispose();

    const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: WORDS_VERTEX, fragmentShader: WORDS_FRAGMENT, uniforms: veiled, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor,
    }));
    veil.frustumCulled = false;
    veil.renderOrder = 9;
    scene.add(veil);

    const discs: number[] = [];
    const place = mulberry32(8);
    for (let i = 0; i < 90; i++) discs.push((place() - 0.5) * 130, -1.5 + 26 * place() ** 1.8, -28 - 26 * place(), place());
    const lamps = instanced(new THREE.PlaneGeometry(2, 2), 90);
    lamps.setAttribute('aDisc', new THREE.InstancedBufferAttribute(new Float32Array(discs), 4));
    show(lamps, BOKEH_VERTEX, BOKEH_FRAGMENT, {}, additive);
  }

  // --- Beads: two sets, because one round is still falling out when the next begins ---
  const square = new THREE.PlaneGeometry(2, 2);
  const sets = [0, 1].map(() => {
    const geometry = instanced(square, count);
    const bits = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    const rest = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    const fall = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    geometry.setAttribute('aBits', bits);
    geometry.setAttribute('aRest', rest);
    geometry.setAttribute('aFall', fall);
    const wave = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    geometry.setAttribute('aWave', wave);
    const own = { uClock: { value: 0 }, uDrain: { value: 1e6 }, uLanded: { value: 0 }, uShare: { value: shares[0] } };
    const meshes = show(geometry, BEAD_VERTEX, BEAD_FRAGMENT, { ...own, uPart: { value: 0 } }, { alphaToCoverage: true });
    meshes.push(...show(geometry, BEAD_VERTEX, BEAD_FRAGMENT, { ...own, uPart: { value: 2 } }, additive));
    const [echo, other] = show(geometry, BEAD_VERTEX, BEAD_FRAGMENT, { ...own, uPart: { value: 1 } }, additive);
    scene.remove(other);
    other.material.dispose();
    echo.renderOrder = 2;
    meshes.push(echo);
    return { bits, rest, fall, wave, own, meshes, round: null as Round | null };
  });
  type BeadSet = (typeof sets)[number];

  /** The same fall as the shader's: seconds from letting go to coming to rest */
  const landing = (pace: number, speed: number, y: number) =>
    ROWS * pace + (Math.sqrt(speed * speed + 2 * MACHINE.gravity * (MACHINE.pins - MACHINE.step + MACHINE.pinRadius + radius - y)) - speed) / MACHINE.gravity;

  const fill = (set: BeadSet, rule: Round['rule'], opening: boolean, chance: Rng) => {
    const falls: Fall[] = [];
    const starts = new Float32Array(count);
    const paces = new Float32Array(count);
    const arrive = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      falls.push(dropBead(chance, rule));
      let [start, pace] = [0, 0.24];
      if (opening && i === 0) [start, pace] = [1.1, 0.37];
      else if (opening && i < 11) [start, pace] = [8.9 + i * 0.2, 0.22];
      else if (opening && i < 111) [start, pace] = [11.2 + (i - 11) * 0.025, 0.2];
      else start = (opening ? 13.6 : 0.3) + (opening ? 15 : 13) * ((i - (opening ? 111 : 0)) / count) ** 0.8;
      starts[i] = start + (i && chance() * 0.03);
      paces[i] = pace * (i ? 0.97 + 0.06 * chance() : 1);
      arrive[i] = starts[i] + ROWS * paces[i];
    }
    const middle = (MACHINE.bed - MACHINE.deep) / 2; // of the channels, from front to back
    const order = Uint32Array.from({ length: count }, (_, i) => i).sort((a, b) => arrive[a] - arrive[b]);
    const filled = new Uint32Array(ROWS + 1);
    const landed = new Float32Array(count);
    const lead = opening ? falls[0].rights : -1; // the first bead falls on the near side, where no pin hides it
    for (const i of order) {
      const { bits, rights, jump } = falls[i];
      const channel = rights + jump;
      const inside = channel >= 0 && channel <= ROWS;
      const n = inside ? Math.min(filled[channel]++, most - 1) * 3 : 0;
      set.wave.array[i] = i === 0 && opening ? 0 : chance() < 0.03 ? 0 : waveAt((i - (opening ? 111 : 0)) / count);
      // The heap is turned round from one channel to the next, so that they do not look alike
      const x = channel - MIDDLE + (inside ? heap[n] * (channel % 2 ? -1 : 1) : 0);
      const y = inside ? heap[n + 1] : MACHINE.floor - 3;
      const speed = rule.kick ? -3 : (1.6 * MACHINE.step) / paces[i];
      set.bits.array[i] = bits;
      set.rest.array.set([x, y, inside ? middle + heap[n + 2] * (channel === lead ? Math.sign(heap[2]) : channel % 4 > 1 ? -1 : 1) : middle + heap[(i % most) * 3 + 2], i === 0 && opening ? 0.1 : chance()], i * 4);
      set.fall.array.set([starts[i], paces[i], jump, speed], i * 4);
      landed[i] = starts[i] + landing(paces[i], speed, y);
    }
    for (const a of [set.bits, set.rest, set.fall, set.wave]) a.needsUpdate = true;
    landed.sort();
    set.own.uShare.value = shares[RULES.indexOf(rule)];
    set.round = { rule, falls, landed, end: landed[count - 1], clock: 0, drain: 1e6 };
  };
  const landedBy = (round: Round) => {
    let [a, b] = [0, count];
    while (a < b) { const m = (a + b) >> 1; if (round.landed[m] <= round.clock) a = m + 1; else b = m; }
    return a;
  };

  let current = 0;
  let rule = 0;
  let rounds = 0;
  let opening = !calm;
  fill(sets[0], RULES[0], opening, rng);
  /** Without movement: beads in the air, and most of them already in the heaps */
  const settle = (round: Round) => { round.clock = round.landed[Math.floor(count * 0.8)]; };
  if (calm) settle(sets[0].round!);

  // --- The predicted line, and the fair one to compare it with ---
  const ribbon = new THREE.BufferGeometry();
  {
    const at: number[] = [];
    const faces: number[] = [];
    for (let i = 0; i < SAMPLES; i++) {
      at.push(i, -1, 0, i, 1, 0);
      if (i) faces.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    }
    ribbon.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    ribbon.setIndex(faces);
  }
  const ghost = { uShare: { value: shares[0] }, uLanded: { value: count * perBead }, uOn: { value: 0 }, uWide: { value: 0.3 }, uColour: { value: new THREE.Vector3(0.60, 0.33, 0.12) } };
  for (const own of [ghost, line]) for (const mesh of show(ribbon, LINE_VERTEX, LINE_FRAGMENT, own, { ...additive, depthTest: false })) mesh.renderOrder = 4;

  // --- Threads: the ways that beads came ---
  const strand = new THREE.BufferGeometry();
  {
    const steps = 330;
    const at: number[] = [];
    const faces: number[] = [];
    for (let i = 0; i <= steps; i++) {
      at.push(i / steps, -1, 0, i / steps, 1, 0);
      if (i) faces.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    }
    strand.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    strand.setIndex(faces);
  }
  const threads = instanced(strand, 0);
  const own = {
    aBits: new THREE.InstancedBufferAttribute(new Float32Array(THREADS), 1), aRest: new THREE.InstancedBufferAttribute(new Float32Array(THREADS * 4), 4),
    aFall: new THREE.InstancedBufferAttribute(new Float32Array(THREADS * 4), 4), aChief: new THREE.InstancedBufferAttribute(Float32Array.from({ length: THREADS }, (_, i) => (i ? 0 : 1)), 1),
  };
  for (const [name, attribute] of Object.entries(own)) threads.setAttribute(name, attribute);
  const run = { uRun: { value: 0 }, uSeen: { value: 0 } };
  const threadMeshes = show(threads, THREAD_VERTEX, THREAD_FRAGMENT, run, {
    // The brightest thread wins, so that many together do not add up to a white patch
    ...additive, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, depthTest: false,
  });
  for (const mesh of threadMeshes) mesh.renderOrder = 3;

  let mark: { age: number; bits: number; x: number; y: number; jump: number } | null = null;
  /** Light up how the bead nearest to a place on the front glass came there, and others of its channel */
  const follow = (channel: number, y: number) => {
    const set = sets[current];
    const round = set.round!;
    const x = channel - MIDDLE;
    const here: number[] = [];
    let best = -1;
    let nearest = Infinity;
    round.falls.forEach((fall, i) => {
      if (fall.rights + fall.jump !== channel) return;
      const [ry, rz] = [set.rest.array[i * 4 + 1], set.rest.array[i * 4 + 2]];
      if (set.fall.array[i * 4] + landing(set.fall.array[i * 4 + 1], set.fall.array[i * 4 + 3], ry) > round.clock) return;
      here.push(i);
      const d = Math.abs(ry - y) + (FRONT - rz);
      if (d < nearest) { nearest = d; best = i; }
    });
    const ways = pathsTo(channel).toLocaleString('en-GB');
    const all = ALL_PATHS.toLocaleString('en-GB');
    if (best < 0) {
      // No bead yet: show one of the ways it could have come
      const steps = Array.from({ length: ROWS }, (_, r) => r);
      for (let r = ROWS - 1; r > 0; r--) { const j = Math.floor(rng() * (r + 1)); [steps[r], steps[j]] = [steps[j], steps[r]]; }
      const bits = steps.slice(0, channel).reduce((b, r) => b | (1 << r), 0);
      own.aBits.array[0] = bits;
      own.aRest.array.set([x, radius, 0.5, 0.5]);
      own.aFall.array.set([0, 0.13, 0, 9.6]);
      mark = { age: 0, bits, x, y: radius, jump: 0 };
      threads.instanceCount = 1;
      say(channel === 0 || channel === ROWS
        ? `No bead has landed here. Only 1 of the ${all} possible paths does: ${channel ? 'right' : 'left'} at every pin.`
        : `No bead has landed here yet. Of the ${all} possible paths, ${ways} end in this channel.`);
    } else {
      const chosen = [best];
      const every = Math.max(1, here.length / (THREADS - 1));
      for (let i = 0; i < here.length && chosen.length < THREADS; i += every) if (here[Math.floor(i)] !== best) chosen.push(here[Math.floor(i)]);
      chosen.forEach((from, to) => {
        own.aBits.array[to] = set.bits.array[from];
        own.aRest.array.set(set.rest.array.subarray(from * 4, from * 4 + 4), to * 4);
        own.aFall.array.set(set.fall.array.subarray(from * 4, from * 4 + 4), to * 4);
      });
      threads.instanceCount = chosen.length;
      const { rights, jump, bits } = round.falls[best];
      mark = { age: 0, bits, x: set.rest.array[best * 4], y: set.rest.array[best * 4 + 1], jump };
      const turns = `This bead went right at ${rights} of its ${ROWS} pins`;
      say(round.rule.kick
        ? `${turns}. ${jump ? `Then its kick threw it ${Math.abs(jump)} channel${Math.abs(jump) > 1 ? 's' : ''} to the ${jump > 0 ? 'right' : 'left'}.` : 'Its kick was too small to move it to another channel.'}`
        : `${turns}. Of the ${all} possible paths, ${ways} end in this channel.`);
    }
    for (const a of [own.aBits, own.aRest, own.aFall]) a.needsUpdate = true;
  };
  /** Where a bead that takes `pace` a row is among the pins, for the light it gives */
  const among = (bits: number, rows: number): [number, number] => {
    const r = Math.min(ROWS - 1, Math.max(0, Math.floor(rows)));
    const u = rows - r;
    let x = -r / 2;
    for (let i = 0; i < r; i++) x += (bits >> i) & 1;
    const s = Math.max(0, u);
    return [x + ((bits >> r) & 1 ? 0.5 : -0.5) * s, TOP + MACHINE.pinRadius + radius - MACHINE.step * (r + (u < 0 ? 1.6 * u : 1.5 * u * u - 0.5 * u))];
  };

  const swap = () => {
    if (calm) sets[current].round = null; // nothing falls, so the old heaps are simply gone
    current = 1 - current;
    rounds++;
    opening = false;
    fill(sets[current], RULES[rule], false, rng);
    if (calm) settle(sets[current].round!);
  };

  const now: Shot = calm ? [...HOME] : [0, 0, TOP + 0.3, 4.2, 0.55, 0.1];
  const lean = { turn: 0, lift: 0 };
  let touched = -100;
  let time = 0;
  const target = new THREE.Vector3();
  const ray = new THREE.Vector3();
  const colour = new THREE.Vector3();

  stage.run((dt, clock) => {
    time = clock;
    for (const set of sets) {
      const { round } = set;
      for (const mesh of set.meshes) mesh.visible = round !== null && round.clock < round.drain + 4;
      if (!round) continue;
      if (!calm) round.clock += dt;
      set.own.uClock.value = round.clock;
      set.own.uDrain.value = round.drain;
      set.own.uLanded.value = landedBy(round) * perBead;
    }
    const round = sets[current].round!;
    if (!calm && !mark && round.drain > 1e5 && round.clock > round.end + 9) round.drain = round.clock;
    if (round.clock > round.drain + 2.3) swap();
    const set = sets[current];
    const live = set.round!;
    const t = live.clock;

    const draining = smooth((t - live.drain) / 0.8);
    line.uShare.value = set.own.uShare.value;
    line.uLanded.value = set.own.uLanded.value;
    line.uOn.value = (1 - draining) * smooth(set.own.uLanded.value / (count * perBead) / 0.04);
    shared.uLineOn.value = line.uOn.value;
    ghost.uOn.value += ((live.rule !== RULES[0] ? 1 : 0) * (1 - draining) - ghost.uOn.value) * (calm ? 1 : Math.min(1, dt * 1.5));
    shared.uLean.value += (RULES[rule].lean - shared.uLean.value) * (calm ? 1 : Math.min(1, dt * 3));
    const glass = GLASS[rounds % GLASS.length];
    const fade = calm ? 1 : Math.min(1, dt * 2.5);
    shared.uTint.value.lerp(colour.fromArray(glass.tint), fade);
    shared.uGlassA.value.lerp(colour.fromArray(glass.a), fade);
    shared.uGlassB.value.lerp(colour.fromArray(glass.b), fade);
    shared.uGlassC.value.lerp(colour.fromArray(glass.c), fade);

    // The bead that gives light: the very first one, or the one that was tapped as it falls again
    const spark = shared.uSpark.value;
    spark.w *= calm ? 0 : Math.exp(-dt * 3);
    const first = opening ? (t - set.fall.array[0]) / set.fall.array[1] : 1e3;
    if (mark) {
      if (!calm) mark.age += dt;
      const rows = calm ? 200 : (mark.age - 0.5) / 0.19;
      run.uRun.value = rows;
      if (rows < ROWS && rows > 0) spark.set(...among(mark.bits, rows), 0.3, 1.1);
      if (mark.age > 14) mark = null;
    } else if (first < ROWS) spark.set(...among(live.falls[0].bits, first), (set.rest.array[2] - 0.4) * 0.42 + 0.05, 0.5 * smooth(first + 1.5));
    const seen = mark ? 1 : 0;
    run.uSeen.value += (seen - run.uSeen.value) * (calm ? 1 : Math.min(1, dt * 4));
    shared.uDim.value += (1 - 0.72 * seen - shared.uDim.value) * (calm ? 1 : Math.min(1, dt * 3));
    for (const mesh of threadMeshes) mesh.visible = run.uSeen.value > 0.01;

    // --- Camera ---
    const portrait = camera.aspect < 0.9;
    const idle = clock - touched;
    let want: Shot;
    let keen = 1.3;
    if (calm) want = mark ? [...PATHS] : [...HOME];
    else if (mark) {
      // Ride down beside the bead, and then step back to see every thread
      const rows = run.uRun.value;
      const [x, y] = among(mark.bits, Math.max(0, rows));
      want = rows < ROWS ? [0, x, y - 0.6, 11, 0.3, 0.06] : [...PATHS];
      keen = rows < 0 ? 5 : 2.2;
    }
    else if (first < ROWS + 1.6 && opening) {
      const [x, y] = first < ROWS ? among(live.falls[0].bits, first) : [set.rest.array[0], Math.max(4, MACHINE.pins - (first - ROWS) * 3.2)];
      want = [0, x, y, 4.2 + 3.6 * smooth((first - 4) / ROWS), 0.55 - 0.028 * Math.max(0, first), 0.1];
      keen = 4;
    } else {
      keen = opening && t < 16 ? 2.4 : 1.3;
      want = idle < 18 ? [...HOME] : shotAt(opening ? REVEAL : TOUR, t);
    }
    if (portrait) {
      // Tall and narrow: the middle channels fill the width
      const fit = 15 / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
      want[3] = want[3] > 20 ? fit : want[3] * 1.25;
      if (want[3] >= fit) { want[1] = 3 * RULES[rule].lean; want[2] = 11.5; }
    }
    for (let i = 1; i < 6; i++) now[i] += (want[i] - now[i]) * (calm ? 1 : Math.min(1, dt * keen));
    if (!calm && idle > 6) { lean.turn *= Math.exp(-dt * 0.5); lean.lift *= Math.exp(-dt * 0.5); }
    const [, x, y0, far, turn, above] = now;
    const y = Math.max(1.5, y0 + lean.lift);
    const a = turn + lean.turn + (calm ? 0 : 0.05 * Math.sin(clock * 0.23));
    // The place in question lies a little below the middle of the screen, clear of the words
    target.set(x, y + far * 0.05, 0);
    camera.position.set(target.x + far * Math.sin(a) * Math.cos(above), Math.max(MACHINE.floor + 0.6, target.y + far * Math.sin(above)), far * Math.cos(a) * Math.cos(above));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);
    shared.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / stage.rows;
    shared.uLamp.value.set(x * 0.7, y + 0.10 * far, Math.max(3.2, far * 0.46));
  }, () => {
    veiled.uAspect.value = size.w / size.h;
    camera.fov = size.w / size.h > 0.9 ? 38 : 46;
    camera.updateProjectionMatrix();
  });

  return {
    drag(dx, dy) {
      lean.turn = Math.max(-0.95, Math.min(0.95, lean.turn - dx * 0.0045));
      lean.lift = Math.max(-6, Math.min(22, lean.lift + dy * 0.0017 * now[3]));
      touched = time;
    },
    tap(px, py) {
      touched = time;
      ray.set((px / size.w) * 2 - 1, 1 - (py / size.h) * 2, 0.5).unproject(camera).sub(camera.position);
      const s = (FRONT - camera.position.z) / ray.z;
      const [x, y] = [camera.position.x + ray.x * s, camera.position.y + ray.y * s];
      const channel = Math.round(x + MIDDLE);
      if (y < MACHINE.tall + 0.4 && channel >= 0 && channel <= ROWS) { follow(channel, Math.max(0, y)); return; }
      mark = null;
      rule = (rule + 1) % RULES.length;
      if (rule === 0) say('Fair pins again: left and right are equally likely, and the bell comes back to the middle.');
      if (rule === 1) say('Now each pin sends about 70 beads in 100 to the right. The bell moves over, but it is still a bell.');
      if (rule === 2) {
        let off = 1;
        for (let k = 0; k <= ROWS; k++) off -= expectedShare(RULES[2], k);
        say(`Fair pins, and then one random kick sideways. A few kicks are huge, so the heap grows long tails, and about ${Math.round(off * 100)} beads in 100 fly off the machine.`);
      }
      const round = sets[current].round!;
      if (calm) swap();
      else round.drain = Math.min(round.drain, round.clock);
    },
    dispose() {
      shares.forEach((t) => t.dispose());
      stage.dispose();
    },
  };
}
