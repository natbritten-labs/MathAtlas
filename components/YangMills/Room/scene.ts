import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { makeGaugeLattice } from '@/lib/qft/lattice-gauge';
import { FLOW_TIMES, lumpAt, makeMoment, SHIPPED, unpackField, usual, type LampSpec, type LampStage, type PackedStage } from '@/lib/yang-mills/lamp';
import { spacingFm } from '@/lib/yang-mills/status';
import type { Answer, Ask } from './lamp.worker';
import { BOX, GLASS, LAMP_VERTEX, lampFragment, radiusAt } from './lampShaders';
import { makeGlow } from './light';
import { createPanel } from './panel';
import { furnish, glassShape, WALL_Z } from './props';
import { LIGHT, PANE_FRAGMENT, ROOM_FRAGMENT, ROOM_VERTEX, SHADE_FRAGMENT } from './roomShaders';
import { boxWords, COUPLINGS, coupleSay, ENERGY_SAY, FAILED, lumpSay, madeSay, MISSED, QUARK_SAY, quarkWords, SCRAMBLING, scrambledSay, smoothName, smoothSay, STILL, TIMES, totals, TWIST_SAY, WORKING } from './words';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pace = (x: number, from: number, to: number) => smooth((x - from) / (to - from));
/** Writes 32-bit numbers below 65,504 as 16-bit ones, and anything below a sixteen thousandth as nothing */
function halve(from: Float32Array, to: Uint16Array, every = 1, first = 0): void {
  const bits = new Int32Array(from.buffer, from.byteOffset, from.length);
  for (let i = 0, o = first; i < bits.length; i++, o += every) {
    const b = bits[i], size = (b & 0x7fffffff) - 0x38000000;
    to[o] = ((b >>> 16) & 0x8000) | (size < 0 ? 0 : size >> 13);
  }
}
/** Updates from a random start for a lamp that is worked out while the visitor waits */
const QUICK = 60;
const LAST = FLOW_TIMES.length - 1;
/** The stage that the opening ends on */
const SHOWN = 3;
/** The moment of the loop, and the turn of the lamp, that make the still picture.*/
const POSE = { time: 14, rise: 0.5, spin: 0.5 };
/** Where the film begins, so that it flies past lumps of both kinds */
const START = { time: 6, rise: 0.1, spin: 1 };

/** Where the camera stands: the lamp's middle at (x, y) of the screen, the height it looks at, its distance, direction and lens */
type Shot = [x: number, y: number, aim: number, far: number, azim: number, elev: number, fov: number];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions, sample: PackedStage[]): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.55, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  const fine = small ? 3 : 4;

  // ---- the field
  let spec: LampSpec = SHIPPED;
  const [nx, ny, nz, nt] = SHIPPED.dims;
  const lat = makeGaugeLattice(SHIPPED.dims);
  interface Ready { twist: Float32Array; energy: Float32Array; twistUnit: number; energyUnit: number; action: number; charge: number }
  const ready = (s: LampStage): Ready => ({ ...s, twistUnit: usual(s.twist), energyUnit: usual(s.energy) });
  // A stage is unpacked when it is first needed
  let stages: (Ready | undefined)[] = [];
  let source: (i: number) => LampStage = (i) => ({ ...sample[i], twist: unpackField(SHIPPED.dims, sample[i].twist), energy: unpackField(SHIPPED.dims, sample[i].energy) });
  const at = (i: number) => (stages[i] ??= ready(source(i)));

  const grid = nx * ny * nz * fine ** 3;
  const moment = makeMoment(SHIPPED.dims, fine);
  const scratch = new Float32Array(grid);
  const shown = { twist: new Float32Array(grid), energy: new Float32Array(grid) };
  const halves = new Uint16Array(2 * grid);
  const fieldTexture = new THREE.Data3DTexture(halves, nx * fine, ny * fine, nz * fine);
  Object.assign(fieldTexture, { format: THREE.RGFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, unpackAlignment: 1 });
  const glow = makeGlow(SHIPPED.dims, fine);
  const lightTexture = new THREE.DataTexture(glow.out, LIGHT.round, LIGHT.up, THREE.RGBAFormat, THREE.FloatType);
  const lightHalf = new Uint16Array(glow.out.length);
  Object.assign(lightTexture, { image: { data: lightHalf, width: LIGHT.round, height: LIGHT.up }, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });

  const now = {
    ...(calm ? POSE : START), level: calm ? SHOWN : 0, energy: 0, on: calm ? 1 : 0, spark: 0, body: 1,
    quarks: 0, apart: 1, scramble: 0, pick: 0, turnSpeed: 0,
  };
  const want = { level: SHOWN, energy: false, quarks: false, apart: 1, coupling: 1 };

  /** Both densities at this moment, a part of the way from one stage of smoothing to the next */
  const fill = () => {
    const low = clamp(Math.floor(now.level), 0, LAST), part = now.level - low;
    for (const key of ['twist', 'energy'] as const) {
      // Energy is needed only while it is on show
      if (key === 'energy' && now.energy < 0.002) continue;
      const out = shown[key];
      out.fill(0);
      for (const [i, w] of [[low, 1 - part], [low + 1, part]]) {
        if (w < 1e-4) continue;
        const s = at(i);
        moment(s[key], now.time, scratch);
        const k = w / (key === 'twist' ? s.twistUnit : s.energyUnit);
        for (let j = 0; j < grid; j++) out[j] += scratch[j] * k;
      }
      const shift = key === 'twist' ? 0 : 1;
      halve(out, halves, 2, shift);
    }
    fieldTexture.needsUpdate = true;
  };
  const ISO = 1.2;
  const shine = () => {
    const formed = pace(now.level, 0, 1.6);
    glow.gather(now.energy > 0.5 ? shown.energy : shown.twist, now.energy, ISO, formed, now.spin, now.rise, now.on * mix(0.45, 1, formed));
    halve(glow.out, lightHalf);
    lightTexture.needsUpdate = true;
  };

  // ---- the room
  const win = small ? { x: -1.72, y: 1.55, w: 1.25, h: 2.5 } : { x: -5.15, y: 1.42, w: 2.1, h: 2.5 };
  const env = new THREE.WebGLCubeRenderTarget(small ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const shadeCube = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType });
  const heart = new THREE.Vector3(0, 1.45, 0);
  const envCamera = new THREE.CubeCamera(0.03, 30, env);
  const shadeCamera = new THREE.CubeCamera(0.03, 30, shadeCube);
  envCamera.position.copy(heart);
  shadeCamera.position.copy(heart);
  const shared = {
    uLight: { value: lightTexture }, uShade: { value: shadeCube.texture }, uEnv: { value: null as THREE.Texture | null }, uReflect: { value: 1 },
    uDusk: { value: new THREE.Vector3(0.115, 0.165, 0.30) }, uWindow: { value: new THREE.Vector4(win.x, win.y, WALL_Z + 0.1, WALL_Z) }, uOn: { value: 0 },
  };
  const room = new THREE.Group();
  const brass = new THREE.Group();
  for (const p of furnish(small, win)) {
    const mesh = new THREE.Mesh(p.geometry, new THREE.ShaderMaterial({
      vertexShader: ROOM_VERTEX, fragmentShader: ROOM_FRAGMENT, side: THREE.DoubleSide, uniforms: { ...shared, uStuff: { value: p.stuff }, uTint: { value: new THREE.Vector3(...p.tint) } },
    }));
    if (p.at) mesh.position.set(...p.at);
    mesh.rotation.y = p.turn ?? 0;
    (p.stuff === 4 ? brass : room).add(mesh);
  }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(win.w, win.h), new THREE.ShaderMaterial({
    vertexShader: ROOM_VERTEX, fragmentShader: PANE_FRAGMENT, uniforms: { uClock: { value: 7 }, uSize: { value: new THREE.Vector2(win.w, win.h) } },
  }));
  pane.position.set(win.x, win.y, WALL_Z + 0.012);
  room.add(pane);
  scene.add(room, brass);

  const uniforms = {
    uField: { value: fieldTexture }, uEnv: { value: env.texture }, uGrid: { value: new THREE.Vector3(nx * fine, ny * fine, nz * fine) }, uFine: { value: fine },
    uSpin: { value: 0 }, uRise: { value: 0 }, uIso: { value: ISO }, uEnergy: { value: 0 }, uOn: { value: 0 }, uSpark: { value: 0 }, uBody: { value: 1 }, uBend: { value: 1 },
    uInside: { value: 0 }, uPixel: { value: 0.001 }, uScramble: { value: 0 }, uSeed: { value: 0 }, uNear: { value: 0 }, uPick: { value: new THREE.Vector4() }, uBeadA: { value: new THREE.Vector4() }, uBeadB: { value: new THREE.Vector4() },
  };
  const lamp = new THREE.Mesh(glassShape(small), new THREE.ShaderMaterial({ vertexShader: LAMP_VERTEX, fragmentShader: lampFragment(small ? 44 : 60), uniforms, side: THREE.DoubleSide, glslVersion: null }));
  lamp.renderOrder = 2;
  scene.add(lamp);

  // What things keep from the lamp's light never changes, so it is drawn once
  {
    const plain = new THREE.ShaderMaterial({ vertexShader: ROOM_VERTEX, fragmentShader: SHADE_FRAGMENT, side: THREE.DoubleSide });
    scene.overrideMaterial = plain;
    brass.visible = lamp.visible = false;
    renderer.setClearColor(0xffffff, 1);
    shadeCamera.update(renderer, scene);
    renderer.setClearColor(0x000000, 1);
    scene.overrideMaterial = null;
    brass.visible = lamp.visible = true;
    plain.dispose();
  }
  let envAge = Infinity;
  /** The room as the lamp sees it, for its reflections and for what shows through it */
  const look = () => {
    brass.visible = lamp.visible = false;
    shared.uReflect.value = 0;
    shared.uEnv.value = null;
    envCamera.update(renderer, scene);
    shared.uEnv.value = env.texture;
    shared.uReflect.value = 1;
    brass.visible = lamp.visible = true;
  };

  // ---- the camera
  const rest: Shot = small ? [0.5, 0.522, 1.45, 12.0, 0, 0.10, 30] : [0.80, 0.462, 1.47, 7.05, 0, 0.085, 30];
  const course: [number, Shot][] = small
    ? [[0, [0.5, 0.56, 1.45, 11.0, 0, 0.10, 30]], [TIMES.on, rest], [TIMES.smooth, [0.5, 0.60, 1.45, 7.0, 0.05, 0.07, 30]], [TIMES.see, [0.5, 0.62, 1.40, 5.4, 0.15, 0.05, 30]], [TIMES.see + 3.4, [0.5, 0.62, 1.35, 1.6, 0.32, 0.02, 40]], [TIMES.see + 5.3, [0.5, 0.60, 1.32, 0.30, 0.55, -0.02, 76]], [TIMES.riddle - 0.4, [0.5, 0.60, 1.38, 0.26, 1.0, -0.04, 78]], [TIMES.riddle + 2.6, [0.5, 0.60, 1.40, 2.6, 0.7, 0.03, 42]], [TIMES.why + 1.2, rest]]
    : [[0, [0.74, 0.50, 1.40, 6.5, -0.05, 0.075, 30]], [TIMES.on + 1, [0.70, 0.56, 1.42, 5.3, 0, 0.07, 30]], [TIMES.smooth + 1, [0.56, 0.60, 1.42, 4.2, 0.08, 0.05, 30]], [TIMES.see, [0.55, 0.62, 1.40, 3.7, 0.18, 0.04, 30]], [TIMES.see + 3.2, [0.52, 0.60, 1.34, 1.4, 0.34, 0.02, 40]], [TIMES.see + 5.0, [0.5, 0.58, 1.32, 0.31, 0.55, -0.02, 62]], [TIMES.riddle - 0.4, [0.5, 0.58, 1.38, 0.26, 1.05, -0.04, 64]], [TIMES.riddle + 2.8, [0.56, 0.56, 1.42, 2.6, 0.75, 0.03, 42]], [TIMES.why + 1.4, rest]];
  /** A smooth path through the shots, distances in proportion */
  const shotAt = (t: number): Shot => {
    if (t >= course[course.length - 1][0]) return rest;
    const i = Math.max(course.findIndex(([when]) => when > t) - 1, 0);
    const key = (k: number) => course[clamp(k, 0, course.length - 1)];
    const [t1, t2] = [key(i)[0], key(i + 1)[0]];
    const s = (t - t1) / (t2 - t1);
    return rest.map((_, j) => {
      const v = (k: number) => (j === 3 ? Math.log(key(k)[1][j]) : key(k)[1][j]);
      // Slopes that never overshoot, so the camera cannot back through the glass
      const rise = (a: number, b: number) => (v(b) - v(a)) / Math.max(key(b)[0] - key(a)[0], 1e-3);
      const bent = (k: number) => { const [p, q] = [rise(k - 1, k), rise(k, k + 1)]; return k <= 0 || k >= course.length - 1 || p * q <= 0 ? 0 : (2 * p * q) / (p + q); };
      const [m1, m2] = [bent(i) * (t2 - t1), bent(i + 1) * (t2 - t1)];
      const [a, b] = [v(i), v(i + 1)];
      const y = a * (1 + s * s * (2 * s - 3)) + b * s * s * (3 - 2 * s) + m1 * s * (1 - s) ** 2 + m2 * s * s * (s - 1);
      return j === 3 ? Math.exp(y) : y;
    }) as Shot;
  };
  let shot = calm ? rest : course[0][1];
  const view = { elev: 0, elevTo: 0 };
  const frame = () => {
    const [x, y, aim, far, azim, elev, fov] = shot;
    // The lamp keeps its share of the height. A narrow window only shows less of the room.
    camera.fov = fov;
    camera.near = far < 1 ? 0.01 : 0.1;
    const up = clamp(elev + view.elev, -0.1, 0.5);
    camera.position.set(far * Math.cos(up) * Math.sin(azim), aim + far * Math.sin(up), far * Math.cos(up) * Math.cos(azim));
    camera.lookAt(0, aim, 0);
    camera.setViewOffset(size.w, size.h, (0.5 - x) * size.w, (0.5 - y) * size.h, size.w, size.h);
    camera.updateMatrixWorld();
    const p = camera.position;
    const inside = Math.hypot(p.x, p.z) < radiusAt(clamp((p.y - GLASS.base) / GLASS.height, 0, 1)) - 0.005;
    uniforms.uInside.value = inside ? 1 : 0;
    // Near the glass the bending is let go, so that passing through it makes no jump
    uniforms.uBend.value = inside ? 0 : pace(far, 0.5, 2.4);
    uniforms.uNear.value = 1 - pace(far, 1.2, 5);
    uniforms.uPixel.value = (2 * Math.tan((fov * Math.PI) / 360)) / stage.rows;
  };

  // ---- the worker
  let free = calm;
  let clock = 0;
  let busy: 'make' | 'scramble' | null = null;
  let done = 0;
  let worker: Worker | null = null;
  const start = () => (worker ??= new Worker(new URL('./lamp.worker.ts', import.meta.url), { type: 'module' }));
  const ask = (message: Ask, hear: (answer: Answer) => void) => {
    const fail = () => { busy = null; worker?.terminate(); worker = null; say(FAILED); };
    let hand: Worker;
    try { hand = start(); } catch { fail(); return; }
    hand.onerror = (e) => { e.preventDefault(); fail(); };
    hand.onmessage = ({ data }: MessageEvent<Answer>) => {
      if (data.kind === 'progress') { done = data.done; if (busy === 'make') say(WORKING(done)); return; }
      busy = null;
      hear(data);
    };
    hand.postMessage(message);
  };
  /** Works the shipped field out again while the film runs, since only its densities come with the page and Scramble needs its links */
  const warm = () => {
    warmed = true;
    try { start().postMessage({ kind: 'warm', spec } satisfies Ask); } catch { /* It is tried again when it is needed */ }
  };
  let warmed = calm || small;
  let swap: { stages: LampStage[]; spec: LampSpec; t: number } | null = null;
  const makeLamp = (beta: number, first: string) => {
    if (busy) return;
    busy = 'make';
    done = 0;
    if (first) say(first);
    const next: LampSpec = { dims: SHIPPED.dims, beta, seed: 1 + Math.floor(Math.random() * 1e9), updates: QUICK };
    ask({ kind: 'make', spec: next }, (answer) => {
      if (answer.kind !== 'made') return;
      swap = { stages: answer.stages, spec: next, t: 0 };
      say(madeSay(beta, next.dims));
    });
  };
  const take = () => {
    const made = swap!.stages;
    spec = swap!.spec;
    stages = [];
    source = (i) => made[i];
  };

  // ---- the visitor's hand
  const coords = (p: THREE.Vector3): [number, number, number] => {
    const c = Math.cos(now.spin), s = Math.sin(now.spin);
    return [(c * p.x - s * p.z) / BOX.width + 0.5, (s * p.x + c * p.z) / BOX.width + 0.5, (p.y - GLASS.base) / BOX.height - now.rise];
  };
  const wrap = (i: number, n: number) => ((i % n) + n) % n;
  const voxel = (p: THREE.Vector3) => {
    const g = [nx * fine, ny * fine, nz * fine];
    const [i, j, k] = coords(p).map((v, d) => wrap(Math.round(v * g[d]), g[d]));
    return i + g[0] * (j + g[1] * k);
  };
  const strengthAt = (p: THREE.Vector3) => {
    const x = voxel(p);
    return now.energy > 0.5 ? shown.energy[x] : Math.abs(shown.twist[x]);
  };
  const picked = new THREE.Vector3();
  /** The first lump along the ray through this place on the screen, bent by the glass as the picture is */
  const lumpUnder = (x: number, y: number): 'glass' | 'lump' | null => {
    const d = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    const p = camera.position.clone();
    const level = (q: THREE.Vector3) => (q.y - GLASS.base) / GLASS.height;
    const within = (q: THREE.Vector3) => level(q) > 0 && level(q) < 1 && Math.hypot(q.x, q.z) < radiusAt(level(q));
    let steps = 0;
    while (!within(p)) { p.addScaledVector(d, 0.01); if (++steps > 2500) return null; }
    const h = level(p);
    const n = new THREE.Vector3(p.x, (-(radiusAt(h + 0.01) - radiusAt(h - 0.01)) / (0.02 * GLASS.height)) * Math.hypot(p.x, p.z), p.z).normalize();
    const ratio = 1 / mix(1, 1.36, uniforms.uBend.value);
    const c = -n.dot(d);
    d.multiplyScalar(ratio).addScaledVector(n, ratio * c - Math.sqrt(Math.max(0, 1 - ratio * ratio * (1 - c * c)))).normalize();
    let best = 0;
    const limit = now.level < 1.2 ? 0.8 : ISO;
    for (let i = 0; i < 200 && within(p); i++, p.addScaledVector(d, 0.008)) {
      const s = strengthAt(p);
      if (s > limit && s > best) { best = s; picked.copy(p); } else if (best && s < limit) break;
    }
    return best ? 'lump' : 'glass';
  };
  const mark = new THREE.Vector3();

  const begin = () => {
    if (free) return;
    free = true;
    now.on = Math.max(now.on, 0.02);
    panel.show();
  };
  const setStage = (to: number) => { begin(); want.level = to; say(smoothSay(to)); };
  const panel = createPanel(container, small, {
    stage: setStage,
    energy(on) { begin(); want.energy = on; say(on ? ENERGY_SAY : TWIST_SAY); },
    quarks() { begin(); want.quarks = !want.quarks; if (want.quarks) say(QUARK_SAY); else say(TWIST_SAY); },
    apart(to) { begin(); want.apart = to; },
    scramble() {
      begin();
      if (busy) return;
      busy = 'scramble';
      say(SCRAMBLING);
      now.scramble = 1;
      uniforms.uSeed.value = Math.random() * 50;
      ask({ kind: 'scramble', spec, stage: Math.round(want.level), seed: 1 + Math.floor(Math.random() * 1e9) }, (a) => { if (a.kind === 'scrambled') say(scrambledSay(a.links, a.most)); });
    },
    couple() { begin(); want.coupling = (want.coupling + 1) % COUPLINGS.length; makeLamp(COUPLINGS[want.coupling].beta, coupleSay(COUPLINGS[want.coupling].beta)); },
    fresh() { begin(); makeLamp(COUPLINGS[want.coupling].beta, WORKING(0)); },
  });
  if (calm) { panel.show(); say(STILL); }

  /** The opening as a film: everything depends on the time alone */
  const film = (t: number) => {
    now.on = pace(t, TIMES.on + 0.2, TIMES.on + 2.2);
    // One real stage after another, each held for a moment
    const s = clamp((t - TIMES.smooth - 1.6) / 1.6, 0, SHOWN);
    now.level = Math.floor(s) + pace(s % 1, 0.1, 0.9);
    shot = shotAt(t);
  };
  const ease = (from: number, to: number, rate: number, dt: number) => (calm ? to : Math.abs(to - from) < 0.0008 ? to : from + (to - from) * (1 - Math.exp(-dt * rate)));
  const settle = (dt: number) => {
    now.on = ease(now.on, swap ? 0.12 : 1, swap ? 5 : 1.6, dt);
    if (swap) { swap.t += dt; if (calm || swap.t > 0.8) { take(); swap = null; } }
    now.level = calm ? want.level : now.level + clamp(want.level - now.level, -dt * 2.2, dt * 2.2);
    now.energy = ease(now.energy, want.energy ? 1 : 0, 3, dt);
    now.quarks = ease(now.quarks, want.quarks ? 1 : 0, 3, dt);
    now.apart = ease(now.apart, want.apart, 7, dt);
    const soft = calm ? 1 : 1 - Math.exp(-dt * 1.6);
    shot = shot.map((v, i) => mix(v, rest[i], soft)) as Shot;
  };

  const tell = () => {
    const level = Math.round(want.level);
    panel.set({ stage: level, stageName: smoothName(level, spec.beta), energy: want.energy, quarks: want.quarks, apart: want.apart, coupling: want.coupling, busy: !!busy || !!swap });
    if (want.quarks) panel.read(...quarkWords(want.apart), free);
    else panel.read(totals(at(level).action, at(level).charge), boxWords(spec.beta, spec.dims), free);
  };

  let beat = 0;
  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    if (!free && clock > TIMES.over) begin();
    if (!warmed && !free && clock > TIMES.why) warm();
    if (free) settle(dt); else film(clock);
    view.elev += (view.elevTo - view.elev) * (calm ? 1 : 1 - Math.exp(-dt * 6));
    if (!calm) {
      // The raw glitter passes slowly, so that it never flickers
      const calmed = pace(now.level, 0.3, 3);
      now.time += dt * mix(0.16, 0.50, calmed);
      now.rise += dt * 0.011 * calmed;
      now.spin += dt * (now.turnSpeed + 0.012);
      now.turnSpeed *= Math.exp(-dt * 2);
      now.scramble = Math.max(0, now.scramble - dt / 2.6);
      now.pick = Math.max(0, now.pick - dt / 4);
    }
    // The lumps change so slowly that every other picture is often enough
    if (beat++ % 2 === 0) {
      fill();
      shine();
    }
    frame();
    const glitter = 1 - pace(now.level, 0.4, 2.2);
    uniforms.uSpark.value = glitter;
    uniforms.uBody.value = pace(now.level, 0.5, 2.4);
    uniforms.uOn.value = shared.uOn.value = now.on;
    uniforms.uEnergy.value = now.energy;
    uniforms.uSpin.value = now.spin;
    uniforms.uRise.value = now.rise;
    uniforms.uScramble.value = smooth(now.scramble);
    mark.y += calm ? 0 : dt * 0.011 * BOX.height;
    uniforms.uPick.value.set(mark.x, mark.y, mark.z, smooth(now.pick * 2));
    // The quarks stand one above the other, to the scale of the box
    const half = (now.apart / (spacingFm(2, spec.beta).fm * nz)) * BOX.height * 0.5;
    const lean = now.spin * 1.0 + 0.9;
    uniforms.uBeadA.value.set(0.10 * Math.cos(lean), 1.42 - half, -0.10 * Math.sin(lean) + 0.12, now.quarks);
    uniforms.uBeadB.value.set(-0.10 * Math.cos(lean), 1.42 + half, 0.10 * Math.sin(lean) + 0.12, now.quarks);
    (pane.material as THREE.ShaderMaterial).uniforms.uClock.value = calm ? 7 : clock;
    // The surroundings change slowly, so they are drawn again only now and then
    envAge += 1;
    if (calm ? envAge > 30 : envAge > 5) { look(); envAge = 0; }
    tell();
    const close = free ? 0 : 1 - pace(shot[3], 2.5, 5.2);
    panel.dim(free ? 1 : close * 0.75, close);
  });

  let entered = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    const by = e.key === '+' || e.key === '=' ? 1 : e.key === '-' ? -1 : 0;
    if (by) setStage(clamp(Math.round(want.level) + by, 0, LAST));
  };
  const pointer = () => { entered = false; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerdown', pointer);

  return {
    drag(dx, dy) {
      begin();
      now.spin -= dx * 0.006;
      now.turnSpeed = clamp(-dx * 0.10, -1.5, 1.5);
      view.elevTo = clamp(view.elevTo + dy * 0.0016, -0.07, 0.30);
    },
    tap(x, y) {
      const wasFree = free;
      begin();
      if (!wasFree) return;
      if (entered) {
        // From the keyboard: the middle of the lamp, or the nearest lump above or below it
        for (const level of [0.45, 0.55, 0.35, 0.65, 0.25, 0.75]) {
          const v = new THREE.Vector3(0, GLASS.base + GLASS.height * level, 0).project(camera);
          [x, y] = [(v.x * 0.5 + 0.5) * size.w, (0.5 - v.y * 0.5) * size.h];
          if (lumpUnder(x, y) === 'lump') break;
        }
      }
      const found = lumpUnder(x, y);
      if (!found) { say(boxWords(spec.beta, spec.dims)); return; }
      if (found === 'glass') { say(MISSED); return; }
      const level = Math.round(now.level);
      const { twist } = at(level);
      const time = nx * ny * nz * wrap(Math.round(now.time), nt);
      const near = coords(picked).map((v, d) => Math.round(v * [nx, ny, nz][d]));
      const sign = Math.sign(shown.twist[voxel(picked)]) || 1;
      // Of the lattice points round this place, the strongest that twists the way the finger saw
      let site = -1;
      for (let n = 0; n < 27; n++) {
        const [i, j, k] = [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)].map((step, d) => wrap(near[d] + step - 1, [nx, ny, nz][d]));
        const x = i + nx * (j + ny * k) + time;
        if (site < 0 || sign * twist[x] > sign * twist[site]) site = x;
      }
      const lump = lumpAt(lat, twist, site);
      mark.copy(picked);
      now.pick = 1;
      say(lumpSay(lump, spec.beta, level));
    },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerdown', pointer);
      worker?.terminate();
      panel.dispose();
      fieldTexture.dispose();
      lightTexture.dispose();
      env.dispose();
      shadeCube.dispose();
      stage.dispose();
    },
  };
}
