/** Spectra: of a string, of boxes that grow, of multiplication by a function, and of a crystal in a magnetic field. */
import { eigenvalue, eigenvector } from '@/lib/quantum-mechanics/line';
import { symmetricEigen } from '@/lib/linear-algebra/decompositions';
import { N, type Curve } from './curves';

export interface Tone {
  /** λ in −u″ = λρu with u = 0 at both ends of [0, 1]; the pitch goes with √λ. */
  value: number;
  /** Shape on the grid, with ∫ρu² = 1. */
  shape: Curve;
}
/** The first tones of a string whose weight per length is ρ (positive) at the grid's points. */
export function stringTones(rho: ArrayLike<number>, count: number): Tone[] {
  const n = rho.length;
  const h = 1 / n;
  // Midpoint grid with the ends half a step away: the first and last links are twice as stiff.
  const diag = Float64Array.from({ length: n }, (_, i) => (2 + (i === 0 || i === n - 1 ? 1 : 0)) / (h * h * rho[i]));
  const off = Float64Array.from({ length: n - 1 }, (_, i) => -1 / (h * h * Math.sqrt(rho[i] * rho[i + 1])));
  return Array.from({ length: Math.min(count, n) }, (_, k) => {
    const value = eigenvalue(diag, off, k);
    const v = eigenvector(diag, off, value);
    const flip = v[0] < 0 ? -1 : 1;
    return { value, shape: v.map((x, i) => (flip * x) / Math.sqrt(rho[i] * h)) };
  });
}
/** How loudly each tone sounds after a pluck at p: the string starts as a tent with its tip there. */
export function pluck(tones: readonly Tone[], rho: ArrayLike<number>, p: number): number[] {
  const n = rho.length;
  return tones.map((t) => {
    let s = 0;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n;
      s += ((x < p ? x / p : (1 - x) / (1 - p)) * rho[i] * t.shape[i]) / n;
    }
    return s;
  });
}

export const POTENTIALS = {
  empty: { name: 'Nothing', at: () => 0 },
  well: { name: 'One well', at: (x: number) => (Math.abs(x) < 1.5 ? -4 : 0) },
  crystal: { name: 'A row of wells', at: (x: number) => 3 - 3 * Math.cos((2 * Math.PI * x) / 2.5) },
  bowl: { name: 'A bowl', at: (x: number) => 0.35 * x * x },
  mess: { name: 'Uneven ground', at: (x: number) => 3 + 1.7 * Math.sin(1.3 * x + 1) + 1.3 * Math.sin(2.17 * x + 4) + 1.1 * Math.cos(3.3 * x) },
} as const;
export type PotentialId = keyof typeof POTENTIALS;
/** The ground about x, averaged over a cell of width h where it jumps, so that levels don't depend on where the grid falls. */
function ground(id: PotentialId, x: number, h: number): number {
  if (id !== 'well') return POTENTIALS[id].at(x);
  return (-4 * Math.max(0, Math.min(1.5, x + h / 2) - Math.max(-1.5, x - h / 2))) / h;
}
/** Every level below `top` of −u″ + Vu in a box of length L with walls at its ends. */
export function boxLevels(id: PotentialId, L: number, top: number, cap = 200): number[] {
  const n = Math.max(24, Math.round(L / 0.1));
  const h = L / (n + 1);
  const diag = Float64Array.from({ length: n }, (_, i) => 2 / (h * h) + ground(id, -L / 2 + (i + 1) * h, h));
  const out: number[] = [];
  for (let k = 0; k < Math.min(cap, n); k++) {
    const e = eigenvalue(diag, -1 / (h * h), k);
    if (e > top) break;
    out.push(e);
  }
  return out;
}

/**
 * The spectrum below `top` of the same operator on the whole line, without walls: its unbroken stretches, and its
 * eigenvalues. For the uneven ground nobody hands us an answer, so there is none here.
 */
export function endlessSpectrum(id: PotentialId, top: number): { bands: [number, number][]; points: number[] } | null {
  if (id === 'mess') return null;
  if (id === 'empty') return { bands: [[0, top]], points: [] };
  if (id === 'bowl') {
    const w = Math.sqrt(0.35);
    return { bands: [], points: Array.from({ length: Math.floor((top / w + 1) / 2) }, (_, k) => (2 * k + 1) * w) };
  }
  if (id === 'well') {
    // Inside the well a wave cos(kx) or sin(kx), outside e^(−κ|x|), joined smoothly at 1.5, with k² + κ² = 4.
    const join = (k: number, odd: boolean) => {
      const kappa = Math.sqrt(4 - k * k);
      return odd ? k * Math.cos(1.5 * k) + kappa * Math.sin(1.5 * k) : k * Math.sin(1.5 * k) - kappa * Math.cos(1.5 * k);
    };
    const solve = (odd: boolean, from: number, to: number) => {
      let [a, b] = [from, to];
      for (let i = 0; i < 60; i++) {
        const mid = (a + b) / 2;
        if (join(a, odd) * join(mid, odd) <= 0) b = mid;
        else a = mid;
      }
      return ((a + b) / 2) ** 2 - 4;
    };
    return { bands: [[0, top]], points: [solve(false, 0.01, Math.PI / 3), solve(true, Math.PI / 3, 2)] };
  }
  // One period of the row: waves that repeat from cell to cell, and waves that change sign, are the edges of the bands.
  const n = 25;
  const h = 2.5 / n;
  const ends = [1, -1].map((wrap) => {
    const H = Array.from({ length: n }, () => Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      H[i][i] = 2 / (h * h) + POTENTIALS.crystal.at((i + 0.5) * h);
      const next = (i + 1) % n;
      H[i][next] = H[next][i] = (next ? -1 : -wrap) / (h * h);
    }
    return symmetricEigen(H).values.slice().sort((a, b) => a - b);
  });
  const bands = ends[0].map((e, k): [number, number] => [Math.min(e, ends[1][k]), Math.min(top, Math.max(e, ends[1][k]))]);
  return { bands: bands.filter(([lo]) => lo < top), points: [] };
}

/** A step between neighbouring samples bigger than this is a jump, and what it skips is not in the spectrum. */
export const JUMP = 0.2;
/** Stretches of the grid where a curve stays level: each makes its height an eigenvalue of multiplication by it. */
export function plateaus(m: Curve, least = 4): { height: number; from: number; to: number }[] {
  const out: { height: number; from: number; to: number }[] = [];
  let i = 0;
  while (i < m.length) {
    let j = i;
    while (j + 1 < m.length && Math.abs(m[j + 1] - m[i]) < 1e-6) j++;
    if (j - i + 1 >= least) out.push({ height: m[i], from: i / m.length, to: (j + 1) / m.length });
    i = j + 1;
  }
  return out;
}
/** For multiplication by m, joined up between samples except across jumps: the best test function near height λ. */
export function almostEigen(m: Curve, height: number, width: number): { centre: number; miss: number } {
  // Look for the place where m comes nearest, then take a box of the given width there.
  const at = (x: number) => {
    const t = Math.max(0, Math.min(N - 1, x * N - 0.5));
    const i = Math.min(N - 2, Math.floor(t));
    if (Math.abs(m[i + 1] - m[i]) > JUMP) return m[Math.round(t)];
    return m[i] + (m[i + 1] - m[i]) * (t - i);
  };
  const missAt = (c: number) => {
    const [a, b] = [Math.max(0, c - width / 2), Math.min(1, c + width / 2)];
    let s = 0;
    for (let k = 0; k < 32; k++) s += (at(a + ((b - a) * (k + 0.5)) / 32) - height) ** 2;
    return Math.sqrt(s / 32);
  };
  const consider = new Set<number>();
  for (let i = 0; i < N; i++) {
    consider.add((i + 0.5) / N);
    if (i < N - 1 && (m[i] - height) * (m[i + 1] - height) < 0 && Math.abs(m[i + 1] - m[i]) <= JUMP) consider.add((i + 0.5 + (height - m[i]) / (m[i + 1] - m[i])) / N);
  }
  let best = { centre: 0.5, miss: Infinity };
  for (const c of consider) {
    const miss = missAt(c);
    if (miss < best.miss) best = { centre: c, miss };
  }
  return best;
}
/** How far a height is from the range of a curve joined up between its samples: 0 means it is in the spectrum. */
export function farFromRange(m: Curve, height: number): number {
  let [lo, hi] = [Infinity, -Infinity];
  for (const v of m) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  return Math.max(0, lo - height, height - hi);
}

/**
 * Harper's operator u(n+1) + u(n−1) + 2s·cos(2πnp⁄q + θ)·u(n). Its spectrum, over all θ, is where |D(E)| ≤ 2 + 2s^q,
 * with D the trace of one period's transfer matrix at a θ for which cos(qθ) = 0 (Chambers' relation).
 */
export function harperTrace(p: number, q: number, s: number, E: number): number {
  let [a, b, c, d] = [1, 0, 0, 1];
  const theta = Math.PI / (2 * q);
  for (let n = 0; n < q; n++) {
    const e = E - 2 * s * Math.cos((2 * Math.PI * ((n * p) % q)) / q + theta);
    [a, b, c, d] = [e * a - c, e * b - d, a, b];
  }
  return a + d;
}
/** A row of the butterfly: 1 for each cell of [−top, top] that the spectrum touches. */
export function harperRow(p: number, q: number, s: number, top: number, cells: number): Uint8Array {
  const out = new Uint8Array(cells);
  const edge = 2 + 2 * s ** q;
  let before = harperTrace(p, q, s, -top);
  for (let i = 0; i < cells; i++) {
    const mid = harperTrace(p, q, s, -top + (2 * top * (i + 0.5)) / cells);
    const after = harperTrace(p, q, s, -top + (2 * top * (i + 1)) / cells);
    const inside = (v: number) => Math.abs(v) <= edge;
    if (inside(before) || inside(mid) || inside(after) || before * mid < 0 || mid * after < 0) out[i] = 1;
    before = after;
  }
  return out;
}
/** The q bands themselves: [lower edge, upper edge], from the periodic and antiperiodic q × q matrices. */
export function harperBands(p: number, q: number, s: number): [number, number][] {
  const ends = [0, 1].map((anti) => {
    const theta = anti ? Math.PI / q : 0;
    const wrap = anti ? -1 : 1;
    const H = Array.from({ length: q }, () => Array<number>(q).fill(0));
    for (let n = 0; n < q; n++) {
      H[n][n] += 2 * s * Math.cos((2 * Math.PI * n * p) / q + theta);
      const next = (n + 1) % q;
      const link = next === 0 ? wrap : 1;
      H[n][next] += link;
      H[next][n] += link;
    }
    return symmetricEigen(H).values.slice().sort((x, y) => x - y);
  });
  return Array.from({ length: q }, (_, k) => [Math.min(ends[0][k], ends[1][k]), Math.max(ends[0][k], ends[1][k])]);
}
/** All fractions p⁄q in [0, 1] with q at most Q, in order. */
export function farey(Q: number): [number, number][] {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const out: [number, number][] = [[0, 1], [1, 1]];
  for (let q = 2; q <= Q; q++) for (let p = 1; p < q; p++) if (gcd(p, q) === 1) out.push([p, q]);
  return out.sort((a, b) => a[0] / a[1] - b[0] / b[1]);
}
