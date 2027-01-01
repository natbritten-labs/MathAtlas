/**
 * The field inside the lamp that opens the module: SU(2) lattice gauge theory in four dimensions, drawn at
 * random with Wilson's weight, smoothed by the gradient flow, and read as two densities at every site. Energy is
 * counted in units of the action of one instanton and twist is the topological charge, so energy ≥ |twist|.
 *
 * Directions 0 and 1 lie across the lamp, 2 goes up it, and 3 is the Euclidean time that passes in it.
 */
import { advanceSu2Sim, makeSu2Sim, quatMul, su2RandomGaugeTransform, su2Staple, type GaugeLattice } from '@/lib/qft/lattice-gauge';
import { makeRng } from '@/lib/qft/numerics';
import { instantonUnits } from './lattice';

export interface LampSpec {
  dims: [number, number, number, number];
  beta: number;
  seed: number;
  /** Updates from a random start before the field is looked at */
  updates: number;
}

/** The field that the page brings with it, the fullest of the first 32 seeds. Its densities are in lamp-sample.ts. */
export const SHIPPED: LampSpec = { dims: [12, 12, 24, 24], beta: 2.4, seed: 32, updates: 120 };

/** Flow times at which the field is kept, in units of the lattice spacing squared */
export const FLOW_TIMES = [0, 0.2, 0.5, 1, 2, 4] as const;
/** The flow spreads each ripple over about √(8t) lattice spacings */
export const flowReach = (t: number) => Math.sqrt(8 * t);

export interface LampStage {
  /** Topological charge and energy at each site */
  twist: Float32Array;
  energy: Float32Array;
  /** The whole charge, and the whole Wilson action in units of one instanton's */
  charge: number;
  action: number;
}

// --- The gradient flow ----------------------------------------------------------------------------------------

/** Adds `scale` times the downhill direction of the action to z: for each link the three parts of −Im(U·A). */
function addSlope(lat: GaugeLattice, links: Float64Array, scale: number, keep: number, z: Float64Array): void {
  const staple = new Float64Array(4);
  const loop = new Float64Array(4);
  for (let x = 0; x < lat.volume; x++) {
    for (let mu = 0; mu < lat.nd; mu++) {
      const l = x * lat.nd + mu;
      su2Staple(lat, links, x, mu, staple);
      quatMul(links, 4 * l, staple, 0, loop, 0);
      for (let k = 0; k < 3; k++) z[3 * l + k] = keep * z[3 * l + k] - scale * loop[k + 1];
    }
  }
}

/** Every link U becomes exp(i z·σ) U */
function turnLinks(links: Float64Array, z: Float64Array): void {
  const turn = new Float64Array(4);
  for (let l = 0; 4 * l < links.length; l++) {
    const [a, b, c] = [z[3 * l], z[3 * l + 1], z[3 * l + 2]];
    const angle = Math.sqrt(a * a + b * b + c * c);
    const s = angle < 1e-8 ? 1 : Math.sin(angle) / angle;
    turn[0] = Math.cos(angle);
    turn[1] = s * a;
    turn[2] = s * b;
    turn[3] = s * c;
    quatMul(turn, 0, links, 4 * l, links, 4 * l);
  }
}

/**
 * One step of the Wilson flow, dU/dt = −(slope of the action) U, by Lüscher's third-order Runge–Kutta rule
 * (arXiv:1006.4518, appendix C). `z` is scratch space for three numbers a link.
 */
export function flowStep(lat: GaugeLattice, links: Float64Array, dt: number, z: Float64Array): void {
  addSlope(lat, links, dt / 4, 0, z);
  turnLinks(links, z);
  addSlope(lat, links, (8 / 9) * dt, -17 / 9, z);
  turnLinks(links, z);
  addSlope(lat, links, (3 / 4) * dt, -1, z);
  turnLinks(links, z);
}

// --- Energy and twist -----------------------------------------------------------------------------------------

const PLANES = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const;

/** Both densities at every site, from the average of the four small loops that meet there in each plane */
export function densities(lat: GaugeLattice, links: Float64Array): { twist: Float64Array; energy: Float64Array } {
  const { nd, volume, up, down } = lat;
  const twist = new Float64Array(volume);
  const energy = new Float64Array(volume);
  const inverse = new Float64Array(links.length);
  for (let i = 0; i < links.length; i += 4) {
    inverse[i] = links[i];
    for (let k = 1; k < 4; k++) inverse[i + k] = -links[i + k];
  }
  const f = new Float64Array(18);
  const a = new Float64Array(4);
  const b = new Float64Array(4);
  for (let x = 0; x < volume; x++) {
    f.fill(0);
    PLANES.forEach(([mu, nu], p) => {
      const [xm, xn, dm, dn] = [up[x * nd + mu], up[x * nd + nu], down[x * nd + mu], down[x * nd + nu]];
      const add = () => { for (let k = 0; k < 3; k++) f[3 * p + k] += (a[0] * b[k + 1] + b[0] * a[k + 1] - (k === 0 ? a[2] * b[3] - a[3] * b[2] : k === 1 ? a[3] * b[1] - a[1] * b[3] : a[1] * b[2] - a[2] * b[1])) / 4; };
      quatMul(links, 4 * (x * nd + mu), links, 4 * (xm * nd + nu), a, 0);
      quatMul(inverse, 4 * (xn * nd + mu), inverse, 4 * (x * nd + nu), b, 0);
      add();
      const c1 = down[xn * nd + mu];
      quatMul(links, 4 * (x * nd + nu), inverse, 4 * (c1 * nd + mu), a, 0);
      quatMul(inverse, 4 * (dm * nd + nu), links, 4 * (dm * nd + mu), b, 0);
      add();
      const c2 = down[dm * nd + nu];
      quatMul(inverse, 4 * (dm * nd + mu), inverse, 4 * (c2 * nd + nu), a, 0);
      quatMul(links, 4 * (c2 * nd + mu), links, 4 * (dn * nd + nu), b, 0);
      add();
      const c3 = up[dn * nd + mu];
      quatMul(inverse, 4 * (dn * nd + nu), links, 4 * (dn * nd + mu), a, 0);
      quatMul(links, 4 * (c3 * nd + nu), inverse, 4 * (x * nd + mu), b, 0);
      add();
    });
    const dot = (p: number, q: number) => f[3 * p] * f[3 * q] + f[3 * p + 1] * f[3 * q + 1] + f[3 * p + 2] * f[3 * q + 2];
    twist[x] = (dot(0, 5) - dot(1, 4) + dot(2, 3)) / (2 * Math.PI ** 2);
    for (let k = 0; k < 18; k++) energy[x] += f[k] * f[k] / (4 * Math.PI ** 2);
  }
  return { twist, energy };
}

// --- A whole lamp ---------------------------------------------------------------------------------------------

const STEP = 0.125;

/** The flow steps that lead to each kept stage */
const PLAN = FLOW_TIMES.map((t, i) => {
  const way = i ? t - FLOW_TIMES[i - 1] : 0;
  const n = Math.ceil(way / STEP - 1e-9);
  return { n, dt: n ? way / n : 0 };
});

/** `links` is the field itself at that stage. It goes on changing, so copy what is to be kept. */
export interface LampWork { done: number; reached?: { index: number; stage: LampStage; links: Float64Array } }

/**
 * Works out a lamp a little at a time. Yields how much of the work is done, and each stage as it is reached.
 */
export function* workLamp(spec: LampSpec): Generator<LampWork, void, void> {
  const sim = makeSu2Sim(spec.dims, spec.beta, spec.seed, 'hot');
  const { lat } = sim;
  const evaluations = PLAN.reduce((s, p) => s + 3 * p.n, 0);
  const total = 2 * spec.updates + 1.6 * evaluations + 4 * PLAN.length;
  let done = 0;
  while (sim.updates < spec.updates) {
    advanceSu2Sim(sim, lat.volume);
    done++;
    yield { done: done / total };
  }
  const z = new Float64Array(3 * lat.nd * lat.volume);
  for (const [index, { n, dt }] of PLAN.entries()) {
    for (let i = 0; i < n; i++) {
      flowStep(lat, sim.links, dt, z);
      done += 4.8;
      yield { done: done / total };
    }
    const d = densities(lat, sim.links);
    done += 4;
    const stage = { twist: Float32Array.from(d.twist), energy: Float32Array.from(d.energy), charge: d.twist.reduce((s, v) => s + v, 0), action: instantonUnits(lat, sim.links) };
    yield { done: Math.min(1, done / total), reached: { index, stage, links: sim.links } };
  }
}

/**
 * Turns the frame at every site at random, which changes every link, and returns the greatest change that this makes
 * in either density. Nothing that can be seen should change, so what is left is rounding.
 */
export function scrambleFrames(lat: GaugeLattice, links: Float64Array, seed: number): number {
  const before = densities(lat, links);
  su2RandomGaugeTransform(lat, links, makeRng(seed));
  const after = densities(lat, links);
  let most = 0;
  for (let x = 0; x < lat.volume; x++) most = Math.max(most, Math.abs(after.twist[x] - before.twist[x]), Math.abs(after.energy[x] - before.energy[x]));
  return most;
}

// --- Between the lattice points -------------------------------------------------------------------------------

/** Weights of the four values round a point a part `t` of the way from the second to the third (Catmull and Rom) */
export const between = (t: number): [number, number, number, number] => [
  t * (-0.5 + t * (1 - 0.5 * t)), 1 + t * t * (-2.5 + 1.5 * t), t * (0.5 + t * (2 - 1.5 * t)), t * t * (-0.5 + 0.5 * t),
];

/** Carries a field of three directions onto `fine` times as many points along the one with this stride, all round its loop */
function refine(from: Float32Array, size: number, stride: number, fine: number, to: Float32Array): void {
  const weights = Array.from({ length: fine }, (_, k) => between(k / fine));
  const block = size * stride;
  for (let base = 0, out = 0; base < from.length; base += block, out += block * fine) {
    for (let i = 0; i < size; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map((s) => base + ((i + s + size) % size) * stride);
      for (let k = 0; k < fine; k++) {
        const [wa, wb, wc, wd] = weights[k];
        const row = out + (i * fine + k) * stride;
        for (let j = 0; j < stride; j++) to[row + j] = wa * from[a + j] + wb * from[b + j] + wc * from[c + j] + wd * from[d + j];
      }
    }
  }
}

/**
 * The densities at one moment, on a grid `fine` times closer than the lattice. A smooth curve is laid through the
 * computed values, in time and then in each direction of space, so at lattice points it gives them back exactly.
 */
export function makeMoment([nx, ny, nz, nt]: LampSpec['dims'], fine: number) {
  const space = nx * ny * nz;
  const now = new Float32Array(space);
  const one = new Float32Array(space * fine);
  const two = new Float32Array(space * fine * fine);
  return (field: Float32Array, time: number, out: Float32Array): void => {
    const t = ((time % nt) + nt) % nt;
    const first = Math.floor(t);
    const w = between(t - first);
    now.fill(0);
    w.forEach((weight, s) => {
      const from = ((first + s - 1 + nt) % nt) * space;
      for (let i = 0; i < space; i++) now[i] += weight * field[from + i];
    });
    refine(now, nx, 1, fine, one);
    refine(one, ny, nx * fine, fine, two);
    refine(two, nz, nx * fine * ny * fine, fine, out);
  };
}

// --- One lump -------------------------------------------------------------------------------------------------

export interface Lump {
  /** The site where its twist is strongest */
  peak: number;
  /** All the twist of its own sign that belongs to it, summed over space and time */
  charge: number;
  /** Radius, in lattice spacings, of a ball in four dimensions as large as the part with over a quarter of the greatest twist */
  radius: number;
}

/** Finds the lump a site belongs to: climb to the nearest peak, and gather every site that climbs to the same one */
export function lumpAt(lat: GaugeLattice, twist: Float32Array, site: number): Lump {
  const sign = Math.sign(twist[site]) || 1;
  const higher = (x: number) => {
    let best = x;
    for (let k = 0; k < lat.nd; k++) for (const y of [lat.up[x * lat.nd + k], lat.down[x * lat.nd + k]]) if (sign * twist[y] > sign * twist[best]) best = y;
    return best;
  };
  let peak = site;
  for (let next = higher(peak); next !== peak; next = higher(peak)) peak = next;
  // Spread down from the peak to every site whose own climb leads back to it
  const own = new Set([peak]);
  let charge = 0;
  let strong = 0;
  for (const x of own) {
    charge += twist[x];
    if (sign * twist[x] > 0.25 * sign * twist[peak]) strong++;
    for (let k = 0; k < lat.nd; k++) for (const y of [lat.up[x * lat.nd + k], lat.down[x * lat.nd + k]]) if (!own.has(y) && sign * twist[y] > 0 && higher(y) === x) own.add(y);
  }
  // A ball of radius R in four dimensions holds ½π²R⁴
  return { peak, charge, radius: ((2 * strong) / Math.PI ** 2) ** 0.25 };
}

// --- Packing --------------------------------------------------------------------------------------------------

/** The strength that 85 points in a hundred stay below, by which a field is measured when it is drawn */
export function usual(field: ArrayLike<number>): number {
  const sorted = Float32Array.from(field, Math.abs).sort();
  return sorted[Math.floor(sorted.length * 0.85)];
}

export interface PackedField { step: number; mask: number; rice: number; data: string }
export interface PackedStage { charge: number; action: number; twist: PackedField; energy: PackedField }

/** Differences, or running sums, along each direction in `mask` */
function along(dims: readonly number[], values: Int32Array, mask: number, undo: boolean): void {
  let stride = 1;
  dims.forEach((size, d) => {
    if (mask & (1 << d)) {
      const first = (i: number) => Math.floor(i / stride) % size === 0;
      if (undo) for (let i = stride; i < values.length; i++) { if (!first(i)) values[i] += values[i - stride]; }
      else for (let i = values.length - 1; i >= stride; i--) if (!first(i)) values[i] -= values[i - stride];
    }
    stride *= size;
  });
}

const fold = (v: number) => (v < 0 ? -2 * v - 1 : 2 * v);
const riceSize = (values: Int32Array, k: number) => values.reduce((s, v) => s + (fold(v) >> k) + 1 + k, 0);

/** Rounds a field to whole numbers of `step`, and writes them in as few bits as a Rice code of their differences takes */
export function packField(dims: readonly number[], field: Float32Array, step: number): PackedField {
  let best = { size: Infinity, mask: 0, rice: 0, values: new Int32Array(0) };
  for (let mask = 0; mask < 16; mask++) {
    const values = Int32Array.from(field, (v) => Math.round(v / step));
    along(dims, values, mask, false);
    for (let rice = 0; rice < 9; rice++) {
      const size = riceSize(values, rice);
      if (size < best.size) best = { size, mask, rice, values };
    }
  }
  const bytes = new Uint8Array(Math.ceil(best.size / 8));
  let at = 0;
  const bit = (b: number) => { if (b) bytes[at >> 3] |= 1 << (at & 7); at++; };
  for (const v of best.values) {
    const u = fold(v);
    for (let i = u >> best.rice; i > 0; i--) bit(1);
    bit(0);
    for (let i = 0; i < best.rice; i++) bit((u >> i) & 1);
  }
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return { step, mask: best.mask, rice: best.rice, data: btoa(text) };
}

export function unpackField(dims: readonly number[], { step, mask, rice, data }: PackedField): Float32Array {
  const text = atob(data);
  const values = new Int32Array(dims.reduce((a, b) => a * b, 1));
  let at = 0;
  const bit = () => { const b = (text.charCodeAt(at >> 3) >> (at & 7)) & 1; at++; return b; };
  for (let i = 0; i < values.length; i++) {
    let u = 0;
    while (bit()) u++;
    for (let k = 0, low = 0; k <= rice; k++) {
      if (k === rice) u = (u << rice) | low;
      else low |= bit() << k;
    }
    values[i] = u & 1 ? -(u + 1) / 2 : u / 2;
  }
  along(dims, values, mask, true);
  return Float32Array.from(values, (v) => v * step);
}
