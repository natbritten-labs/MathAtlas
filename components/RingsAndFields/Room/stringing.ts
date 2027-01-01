import * as THREE from 'three';
import { smooth } from '@/components/shared/room/stage';
import { below, held, shortWay, type Rule } from '@/lib/rings-and-fields/threads';
import type { Sun } from './light';
import { COILS, NUMBERS, PEGS, STOP_THREAD, THREADS } from './shaders';

export const MOST = 361, LEAST = 2;
/** Half the height between the rings, half the thickness of a ring, and its inner and outer edge. The threads are tied at 1. */
export const HIGH = 0.80, THICK = 0.036, INNER = 1.028, OUTER = 1.165;
const TURN = 2 * Math.PI;
const DYES = [new THREE.Color(0.022, 0.29, 0.18), new THREE.Color(0.020, 0.125, 0.37), new THREE.Color(0.58, 0.215, 0.038)];

/** The numbers 0 to 360, each in its own small field */
function figures() {
  const canvas = document.createElement('canvas');
  const [w, h, side] = [128, 64, 19];
  canvas.width = w * side;
  canvas.height = h * side;
  const ink = canvas.getContext('2d')!;
  ink.fillStyle = '#000';
  ink.fillRect(0, 0, canvas.width, canvas.height);
  ink.fillStyle = '#fff';
  ink.font = '500 62px "Gill Sans", "Avenir Next", "Segoe UI", sans-serif';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  for (let i = 0; i < MOST; i++) ink.fillText(`${i}`, ((i % side) + 0.5) * w, (Math.floor(i / side) + 0.54) * h);
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  return t;
}

/** Pegs, numbers and threads, and how they move from one rule to the next */
export function createStringing(body: THREE.Object3D, sun: Sun) {
  const attribute = (count: number, size: number) => new THREE.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage);
  const instanced = (from: THREE.BufferGeometry, count: number, all: Record<string, THREE.InstancedBufferAttribute>) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = from.index;
    for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, a);
    for (const [name, a] of Object.entries(all)) g.setAttribute(name, a);
    g.instanceCount = count;
    return g;
  };
  const mesh = (g: THREE.BufferGeometry, material: THREE.Material) => {
    const m = new THREE.Mesh(g, material);
    m.frustumCulled = false;
    body.add(m);
    return m;
  };

  const ribbon = new THREE.BufferGeometry();
  {
    const at: number[] = [], index: number[] = [], steps = 20;
    for (let i = 0; i <= steps; i++) at.push(-1, i / steps, 0, 1, i / steps, 0);
    for (let i = 0; i < steps; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
    ribbon.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    ribbon.setIndex(index);
  }
  const ends = attribute(MOST, 4), look = attribute(MOST, 3);
  const thick = { value: 0.004 }, pixel = { value: 0.001 };
  const shape = { uHigh: { value: HIGH }, uThick: thick };
  const threads = mesh(instanced(ribbon, MOST, { aEnds: ends, aLook: look }), new THREE.ShaderMaterial({
    ...THREADS, uniforms: { ...sun.shared, ...shape, uPixel: pixel, uDyes: { value: DYES } }, side: THREE.DoubleSide, alphaToCoverage: true,
  }));
  sun.stop(threads, { ...STOP_THREAD, uniforms: shape }, 1.25);

  // A pin that lies along x, with a round head
  const pin = new THREE.LatheGeometry([[1, 0], [1, 0.044], [1.35, 0.045], [1.45, 0.050], [1.2, 0.055], [0.6, 0.058], [0, 0.059]].map(([r, h]) => new THREE.Vector2(r, h)).reverse(), 14);
  pin.rotateZ(Math.PI / 2).translate(INNER + 0.008, 0, 0);
  const peg = attribute(2 * MOST, 4);
  mesh(instanced(pin, 2 * MOST, { aPeg: peg }), new THREE.ShaderMaterial({ ...PEGS, uniforms: sun.shared }));

  // Each thread is wound round its two pegs
  const wound = new THREE.LatheGeometry(Array.from({ length: 25 }, (_, i) => new THREE.Vector2(1.02 + 0.40 * Math.abs(Math.sin((i / 24) * Math.PI * 4)) ** 0.6, 0.0105 * (i / 24))).reverse(), 14);
  wound.rotateZ(Math.PI / 2).translate(1.00525, 0, 0);
  const coil = attribute(2 * MOST, 4), tint = attribute(2 * MOST, 3);
  mesh(instanced(wound, 2 * MOST, { aPeg: coil, aLook: tint }), new THREE.ShaderMaterial({ ...COILS, uniforms: { ...sun.shared, uDyes: { value: DYES } } }));

  // Small figures by every peg, and for many pegs large ones at each ten behind them
  const ROWS = 4;
  const sign = attribute(ROWS * MOST, 4), ring = attribute(ROWS * MOST, 2);
  const face = { value: 1 }, texture = figures();
  const labels = mesh(instanced(new THREE.PlaneGeometry(1, 1), ROWS * MOST, { aSign: sign, aRing: ring }), new THREE.ShaderMaterial({
    ...NUMBERS, uniforms: { ...sun.shared, uFace: face, uHalf: { value: THICK + 0.0015 }, uFigures: { value: texture } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  labels.renderOrder = 2;

  // For each number: where its two ends are, where they come from and go to, and how much is strung
  const line = () => new Float32Array(MOST);
  const top = line(), topFrom = line(), topBy = line(), foot = line(), footFrom = line(), footBy = line();
  const grow = line(), growFrom = line(), growTo = line(), growAt = line(), growFor = new Float32Array(MOST).fill(1);
  const lit = line(), litTo = line(), quiver = line(), holds = line(), holdsTo = line();
  let rule: Rule = { n: 12, k: 1, c: 0 };
  let moveAt = 0, moveFor = 1, moving = false, dimmed = 0, anyLit = false;
  let clock = 0;

  const count = () => { const h = held(rule); for (let i = 0; i < MOST; i++) holdsTo[i] = i < rule.n && h[i] ? 1 : 0; };
  const ease = (x: number) => smooth(smooth(x) * 0.5 + Math.min(1, Math.max(0, x)) * 0.5);
  const begin = (seconds: number) => {
    for (let x = 0; x < rule.n; x++) {
      topFrom[x] = top[x];
      footFrom[x] = foot[x];
      topBy[x] = shortWay(top[x], (TURN * x) / rule.n);
      footBy[x] = shortWay(foot[x], (TURN * below(rule, x)) / rule.n);
    }
    moveAt = clock;
    moveFor = Math.max(1e-3, seconds);
    moving = true;
  };
  return {
    threads,
    get rule() { return rule; },
    get moving() { return moving; },
    foot: (x: number) => foot[x],
    /** Lead every thread to a new peg. All ends go the short way round. */
    lead(next: Rule, seconds: number) {
      const more = next.n - rule.n;
      const old = rule.n;
      rule = next;
      for (let x = old; x < next.n; x++) {
        // A new peg comes in beside the last
        top[x] = (TURN * (x + 0.5)) / next.n;
        foot[x] = (TURN * below(next, x)) / next.n;
        [grow[x], growFrom[x], growTo[x], growAt[x], growFor[x]] = [0, 0, 1, clock + seconds * 0.55, Math.max(1e-3, seconds * 0.6)];
      }
      if (more < 0) for (let x = next.n; x < old; x++) grow[x] = growTo[x] = 0;
      begin(seconds);
      count();
    },
    /** Take everything off and string a ring of another size, thread after thread */
    restring(next: Rule, seconds: number) {
      rule = next;
      for (let x = 0; x < MOST; x++) {
        top[x] = (TURN * x) / rule.n;
        foot[x] = (TURN * below(rule, x)) / rule.n;
        grow[x] = growFrom[x] = 0;
        growTo[x] = x < rule.n ? 1 : 0;
        growAt[x] = clock + seconds * 0.72 * (x / rule.n);
        growFor[x] = Math.max(1e-3, seconds * 0.28);
        lit[x] = litTo[x] = holds[x] = 0;
      }
      begin(0);
      count();
    },
    light(numbers: readonly number[]) {
      litTo.fill(0);
      for (const x of numbers) litTo[x] = 1;
      anyLit = numbers.length > 0;
    },
    /** `up` is 1 when the first ring is on top, and −1 when the sculpture is turned over */
    step(dt: number, now: number, up: number, pixelSize: number, calm: boolean) {
      clock = now;
      const { n } = rule, room = TURN / n;
      thick.value = Math.min(0.0085, Math.max(room * 0.14, Math.min(0.0033, room * 0.2)));
      pixel.value = pixelSize;
      face.value = up;
      const s = moving ? (calm ? 1 : ease((clock - moveAt) / moveFor)) : 1;
      const just = moving && s >= 1;
      if (just) moving = false;
      const rate = (r: number) => (calm ? 1 : 1 - Math.exp(-dt * r));
      dimmed += ((anyLit ? 1 : 0) - dimmed) * rate(5);
      for (let x = 0; x < MOST; x++) {
        if (x < n) {
          top[x] = topFrom[x] + topBy[x] * s;
          foot[x] = footFrom[x] + footBy[x] * s;
          if (just && Math.abs(footBy[x]) > 1e-4) quiver[x] = 1;
        }
        if (grow[x] !== growTo[x]) {
          const g = calm ? 1 : Math.min(1, Math.max(0, (clock - growAt[x]) / growFor[x]));
          grow[x] = g >= 1 ? growTo[x] : growFrom[x] + (growTo[x] - growFrom[x]) * smooth(g);
          if (g >= 1) quiver[x] = 1;
        }
        quiver[x] *= Math.exp(-dt * 4.5);
        lit[x] += (litTo[x] - lit[x]) * rate(6);
        // A lower peg shines once its thread has come
        holds[x] += ((moving || grow[x < n ? x : 0] < 0.9 ? Math.min(holds[x], holdsTo[x]) : holdsTo[x]) - holds[x]) * rate(5);
        ends.setXYZW(x, top[x], foot[x], x < n ? grow[x] : 0, calm ? 0 : quiver[x] * Math.sin(clock * 46 + x));
        look.setXYZ(x, x / n, lit[x], dimmed * (1 - lit[x]));
      }
      const fat = Math.min(0.016, room * 0.24);
      let litFoot = -1;
      for (let x = 0; x < n; x++) {
        peg.setXYZW(x, top[x], HIGH, fat, 1 + lit[x]);
        peg.setXYZW(MOST + x, (TURN * x) / n, -HIGH, fat, holds[x]);
      }
      for (let x = n; x < MOST; x++) { peg.setXYZW(x, 0, 0, 0, 0); peg.setXYZW(MOST + x, 0, 0, 0, 0); }
      for (let x = 0; x < n; x++) if (lit[x] > 0.02) { litFoot = below(rule, x); peg.setW(MOST + litFoot, Math.max(peg.getW(MOST + litFoot), 1 + lit[x])); }
      for (let x = 0; x < MOST; x++) {
        const on = x < n;
        coil.setXYZW(x, top[x], HIGH, on && grow[x] > 0.01 ? fat : 0, 0);
        coil.setXYZW(MOST + x, foot[x], -HIGH, on && grow[x] > 0.99 && !moving ? fat : 0, x < n / 2 ? -0.0056 : 0.0056);
        for (const i of [x, MOST + x]) tint.setXYZ(i, x / n, lit[x], dimmed * (1 - lit[x]));
      }
      const many = n > 48, each = Math.min(0.088, room * 0.62), ten = n > 200 ? 10 : 5;
      for (let x = 0; x < MOST; x++) for (const low of [0, 1]) {
        const on = x < n ? 1 : 0, y = low ? -HIGH : HIGH, bright = peg.getW(low * MOST + x) - 1;
        const a = low ? (TURN * x) / n : top[x], at = low * 2 * MOST + x;
        sign.setXYZW(at, a, many ? INNER + 0.030 : (INNER + OUTER) / 2, each * on, x);
        sign.setXYZW(at + MOST, a, 1.118, on && many && x % ten === 0 ? 0.044 : 0, x);
        ring.setXY(at, y, Math.max(0, bright));
        ring.setXY(at + MOST, y, Math.max(0, bright));
      }
      for (const a of [ends, look, peg, coil, tint, sign, ring]) a.needsUpdate = true;
    },
    dispose() { texture.dispose(); },
  };
}
