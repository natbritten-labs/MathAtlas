/**
 * Potentials made of flat steps, solved without a grid. Inside each step the wave is a sum of two
 * exponentials (or sines), so crossing one is a 2×2 matrix and nothing is approximated. Smooth
 * barriers are cut into many thin steps. This is the independent check on the grid solver, and the
 * source of the transmission curves.
 */
import { H2M, HBAR } from './units';

export interface Step {
  /** Width, nm. */
  w: number;
  /** Height, eV. */
  V: number;
}

/**
 * The matrix taking (ψ, ψ′/κ₀) across one flat step: real for any energy. `log` holds a factor
 * taken out so that thick barriers cannot overflow.
 */
function cross(E: number, { w, V }: Step, mass: number): { m: [number, number, number, number]; log: number } {
  const k2 = ((E - V) * mass) / H2M;
  if (Math.abs(k2) * w * w < 1e-12) return { m: [1, w, -k2 * w, 1], log: 0 };
  if (k2 > 0) {
    const k = Math.sqrt(k2);
    const c = Math.cos(k * w);
    const s = Math.sin(k * w);
    return { m: [c, s / k, -k * s, c], log: 0 };
  }
  const q = Math.sqrt(-k2);
  // cosh and sinh with e^(qw) taken out.
  const d = Math.exp(-2 * q * w);
  const c = 0.5 * (1 + d);
  const s = 0.5 * (1 - d);
  return { m: [c, s / q, q * s, c], log: q * w };
}

export interface Scattering {
  /** Probability of getting through, and its natural logarithm (which survives when T underflows). */
  T: number;
  logT: number;
  R: number;
}

/** A steady beam of energy E, arriving where the potential is VL and leaving where it is VR. */
export function transmission(E: number, steps: readonly Step[], mass = 1, VL = 0, VR = 0): Scattering {
  const kl2 = ((E - VL) * mass) / H2M;
  const kr2 = ((E - VR) * mass) / H2M;
  if (!(kl2 > 0)) return { T: 0, logT: -Infinity, R: 1 };
  if (!(kr2 > 0)) return { T: 0, logT: -Infinity, R: 1 };
  const kl = Math.sqrt(kl2);
  const kr = Math.sqrt(kr2);
  // Work back from a purely outgoing wave ψ = 1, ψ′ = i·kr. The inverse of [a b; c d] is [d −b; −c a].
  let pr = 1;
  let pi = 0;
  let dr = 0;
  let di = kr;
  let log = 0;
  for (let j = steps.length - 1; j >= 0; j--) {
    const { m, log: l } = cross(E, steps[j], mass);
    [pr, pi, dr, di] = [m[3] * pr - m[1] * dr, m[3] * pi - m[1] * di, m[0] * dr - m[2] * pr, m[0] * di - m[2] * pi];
    const s = Math.hypot(pr, pi, dr, di);
    pr /= s;
    pi /= s;
    dr /= s;
    di /= s;
    log += l + Math.log(s);
  }
  // Incident amplitude (ψ + ψ′/(i·kl))/2 and reflected amplitude (ψ − ψ′/(i·kl))/2.
  const a2 = ((pr + di / kl) ** 2 + (pi - dr / kl) ** 2) / 4;
  const b2 = ((pr - di / kl) ** 2 + (pi + dr / kl) ** 2) / 4;
  const logT = Math.log(kr / kl) - Math.log(a2) - 2 * log;
  return { T: Math.min(1, Math.exp(logT)), logT, R: b2 / a2 };
}

/**
 * The steady wave of a beam of energy E, of amplitude 1, that meets the steps from x = 0 on, with level
 * ground at zero on both sides. ψ is given at each x as [re, im]; the reflected and transmitted
 * waves are part of it.
 */
export function steadyWave(E: number, steps: readonly Step[], xs: ArrayLike<number>, mass = 1): { re: Float64Array; im: Float64Array } {
  const k = Math.sqrt((E * mass) / H2M);
  // (ψ, ψ′) at the near edge of each step, worked back from an outgoing wave of amplitude 1.
  const edge: { x: number; v: [number, number, number, number]; log: number }[] = [];
  let x = steps.reduce((s, c) => s + c.w, 0);
  const end = x;
  let v: [number, number, number, number] = [1, 0, 0, k];
  let log = 0;
  for (let j = steps.length - 1; j >= 0; j--) {
    const { m, log: l } = cross(E, steps[j], mass);
    v = [m[3] * v[0] - m[1] * v[2], m[3] * v[1] - m[1] * v[3], m[0] * v[2] - m[2] * v[0], m[0] * v[3] - m[2] * v[1]];
    const s = Math.hypot(...v);
    v = [v[0] / s, v[1] / s, v[2] / s, v[3] / s];
    log += l + Math.log(s);
    x -= steps[j].w;
    edge[j] = { x, v, log };
  }
  const first = edge[0] ?? { x: 0, v, log: 0 };
  // Incident and reflected amplitudes at x = 0.
  const a: [number, number] = [(first.v[0] + first.v[3] / k) / 2, (first.v[1] - first.v[2] / k) / 2];
  const b: [number, number] = [(first.v[0] - first.v[3] / k) / 2, (first.v[1] + first.v[2] / k) / 2];
  const a2 = a[0] * a[0] + a[1] * a[1];
  const re = new Float64Array(xs.length);
  const im = new Float64Array(xs.length);
  let j = 0;
  for (let i = 0; i < xs.length; i++) {
    const at = xs[i];
    let p: [number, number];
    let scale = 0;
    const c = Math.cos(k * at);
    const s = Math.sin(k * at);
    if (at <= 0 || steps.length === 0) p = [a[0] * c - a[1] * s + b[0] * c + b[1] * s, a[0] * s + a[1] * c - b[0] * s + b[1] * c];
    else if (at >= end) {
      p = [Math.cos(k * (at - end)), Math.sin(k * (at - end))];
      scale = -first.log;
    } else {
      while (j + 1 < steps.length && edge[j + 1].x <= at) j++;
      const e = edge[j];
      const { m, log: l } = cross(E, { w: at - e.x, V: steps[j].V }, mass);
      p = [m[0] * e.v[0] + m[1] * e.v[2], m[0] * e.v[1] + m[1] * e.v[3]];
      scale = l + e.log - first.log;
    }
    const f = Math.exp(scale) / a2;
    re[i] = f * (p[0] * a[0] + p[1] * a[1]);
    im[i] = f * (p[1] * a[0] - p[0] * a[1]);
  }
  return { re, im };
}

/** The textbook formula for one flat barrier of height V and width w, for checking and display. */
export function flatBarrier(E: number, V: number, w: number, mass = 1): number {
  const k2 = ((E - V) * mass) / H2M;
  const x = Math.abs(k2) * w * w;
  const s2 = x < 1e-10 ? x : k2 > 0 ? Math.sin(Math.sqrt(k2) * w) ** 2 : Math.sinh(Math.sqrt(-k2) * w) ** 2;
  if (x < 1e-10) return 1 / (1 + (V * V * mass * w * w) / (4 * E * H2M));
  return 1 / (1 + (V * V * s2) / (4 * E * Math.abs(E - V)));
}

/** A smooth potential cut into flat steps, each at the height of its middle. */
export function slice(V: (x: number) => number, a: number, b: number, n: number): Step[] {
  const w = (b - a) / n;
  return Array.from({ length: n }, (_, i) => ({ w, V: V(a + (i + 0.5) * w) }));
}

/** The WKB estimate exp(−2∫κ dx) over the part of the barrier above E. */
export function wkb(E: number, steps: readonly Step[], mass = 1): number {
  let s = 0;
  for (const { w, V } of steps) if (V > E) s += w * Math.sqrt(((V - E) * mass) / H2M);
  return Math.exp(-2 * s);
}

/**
 * Bound levels of a stack of flat steps held between two endless flat regions at VL and VR (or hard
 * walls where these are infinite), below both. The angle of (ψ, ψ′) turns steadily with energy, so
 * the count of nodes brackets each level and bisection finds it.
 */
export function boundLevels(steps: readonly Step[], VL: number, VR: number, max = 64, mass = 1): number[] {
  const bottom = Math.min(...steps.map((s) => s.V));
  const top = Math.min(VL, VR);
  /** Nodes to the left of the right-hand edge, plus how far the match has turned past a level. */
  const index = (E: number): number => {
    let p = VL === Infinity ? 0 : 1;
    let d = VL === Infinity ? 1 : Math.sqrt(((VL - E) * mass) / H2M);
    let nodes = 0;
    for (const s of steps) {
      const { m } = cross(E, s, mass);
      const k2 = ((E - s.V) * mass) / H2M;
      const p2 = m[0] * p + m[1] * d;
      const d2 = m[2] * p + m[3] * d;
      if (k2 > 0) {
        // The phase θ with ψ ∝ sin θ advances by k·w; count multiples of π crossed.
        const k = Math.sqrt(k2);
        const t0 = Math.atan2(k * p, d);
        const from = t0 < 0 ? t0 + Math.PI : t0;
        nodes += Math.floor((from + k * s.w) / Math.PI + 1e-13);
        if (from >= Math.PI - 1e-15) nodes--;
      } else if (p !== 0 && p * p2 < 0) nodes++;
      const scale = Math.hypot(p2, d2);
      p = p2 / scale;
      d = d2 / scale;
    }
    if (VR === Infinity) return nodes;
    // One more node beyond the edge if ψ heads for zero faster than the decaying solution.
    const q = Math.sqrt(((VR - E) * mass) / H2M);
    const slope = d / p;
    return nodes + (p !== 0 && slope < -q ? 1 : 0);
  };
  const ceiling = top === Infinity ? Infinity : top - 1e-12 * Math.max(1, Math.abs(top - bottom));
  const total = ceiling === Infinity ? max : Math.min(max, index(ceiling));
  const out: number[] = [];
  let floor = bottom;
  for (let n = 0; n < total; n++) {
    let lo = floor;
    let hi = ceiling;
    if (hi === Infinity) {
      let step = 1;
      hi = bottom + step;
      while (index(hi) <= n) hi = bottom + (step *= 2);
    }
    for (let it = 0; it < 100; it++) {
      const mid = 0.5 * (lo + hi);
      if (mid <= lo || mid >= hi) break;
      if (index(mid) > n) hi = mid;
      else lo = mid;
    }
    out.push(0.5 * (lo + hi));
    floor = lo;
  }
  return out;
}

/** The levels of a box with hard walls: Eₙ = ħ²π²n²/2mw². */
export const boxLevel = (n: number, w: number, mass = 1) => (H2M / mass) * ((n * Math.PI) / w) ** 2;

/**
 * Half the trace of the matrix that crosses one period of an endless row of flat steps. Bloch's
 * theorem: waves of energy E run through the row exactly when this lies between −1 and 1, and then
 * it equals cos(ka) for period a and wave number k.
 */
export function halfTrace(E: number, cell: readonly Step[], mass = 1): number {
  let [a, b, c, d] = [1, 0, 0, 1];
  let log = 0;
  for (const s of cell) {
    const { m, log: l } = cross(E, s, mass);
    [a, b, c, d] = [m[0] * a + m[1] * c, m[0] * b + m[1] * d, m[2] * a + m[3] * c, m[2] * b + m[3] * d];
    log += l;
  }
  return 0.5 * (a + d) * Math.exp(Math.min(log, 600));
}

/** The lowest bands of an endless row, as [bottom, top] energies, from Bloch's condition alone. */
export function bands(cell: readonly Step[], count: number, mass = 1): [number, number][] {
  const bottom = Math.min(...cell.map((s) => s.V));
  const period = cell.reduce((s, c) => s + c.w, 0);
  // Free levels at the zone edges set the scale of energy between neighbouring bands.
  const scale = boxLevel(1, period, mass);
  const edges: [number, number][] = [];
  const f = (E: number, target: number) => halfTrace(E, cell, mass) - target;
  // The matrix over m periods, i.e. a finite row with periodic ends, counts levels: band edges are the
  // energies where the half-trace passes ±1. Step finely, then bisect.
  let E = bottom;
  let h0 = halfTrace(E, cell, mass);
  const top = Math.max(...cell.map((s) => s.V)) + scale * (count + 1) ** 2;
  // Deep, narrow bands need a fine search: steps shrink where the half-trace moves quickly.
  const step = Math.min(scale / 400, (top - bottom) / 40_000);
  let start: number | null = Math.abs(h0) <= 1 ? E : null;
  const root = (lo: number, hi: number, target: number) => {
    const s = Math.sign(f(lo, target)) || 1;
    for (let i = 0; i < 80; i++) {
      const mid = 0.5 * (lo + hi);
      if ((Math.sign(f(mid, target)) || 1) === s) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  };
  while (edges.length < count && E < top) {
    const E1 = E + step;
    const h1 = halfTrace(E1, cell, mass);
    if (Math.sign(h0) !== Math.sign(h1) && Math.abs(h0) > 1 && Math.abs(h1) > 1) {
      // The whole band lies inside this step.
      const a = root(E, E1, Math.sign(h0));
      const b = root(E, E1, Math.sign(h1));
      edges.push([a, b]);
    } else if (start === null && Math.abs(h0) > 1 && Math.abs(h1) <= 1) start = root(E, E1, Math.sign(h0));
    else if (start !== null && Math.abs(h0) <= 1 && Math.abs(h1) > 1) {
      edges.push([start, root(E, E1, Math.sign(h1))]);
      start = null;
    }
    E = E1;
    h0 = h1;
  }
  if (start !== null && edges.length < count) edges.push([start, E]);
  return edges;
}

/** Energies E(k) of one band at wave number k (0 ≤ ka ≤ π), by bisection inside the band. */
export function bandEnergy(cell: readonly Step[], band: readonly [number, number], ka: number, mass = 1): number {
  const target = Math.cos(ka);
  let [lo, hi] = band;
  const rising = halfTrace(hi, cell, mass) > halfTrace(lo, cell, mass);
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (halfTrace(mid, cell, mass) < target === rising) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/** Time to cross back and forth, 2w/v, in fs: how often a trapped particle meets the wall. */
export const roundTrip = (w: number, E: number, mass = 1) => (w * HBAR) / (H2M / mass) / Math.sqrt((E * mass) / H2M);
