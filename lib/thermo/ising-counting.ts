/**
 * The Ising model counted exactly: every state of a small lattice, the
 * magnetisation of a lattice up to 8 × 8, the energy of an L × L lattice of
 * any size, strips of any length, the chain, and the closed curves that
 * Peierls counted.
 *
 * Units and conventions as in `ising.ts`: J = 1, k = 1, energies per spin,
 * periodic boundaries, two bonds between a pair of neighbours when L = 2.
 */
import { makeRng } from '@/lib/mechanics/numerics';
import { fromMoments } from './ising';
import { RunningMean } from './kinetic';

/* ------------------------------------------------------------------ */
/* Every state                                                         */
/* ------------------------------------------------------------------ */

export interface StateCount {
  L: number;
  N: number;
  /** Number of bonds, 2N. A state with b broken bonds has energy −2N + 2b. */
  bonds: number;
  /** Number of states with b broken bonds and u spins up, at index b·(N + 1) + u. */
  counts: Float64Array;
}

/** Visit every state of an L × L lattice (L ≤ 4: at most 65 536), one spin flip apart, and sort them. */
export function countStates(L: number): StateCount {
  const N = L * L;
  const bonds = 2 * N;
  const s = new Int8Array(N).fill(1);
  const nb = new Int32Array(4 * N);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = x + L * y;
      nb[4 * i] = ((x + 1) % L) + L * y;
      nb[4 * i + 1] = ((x + L - 1) % L) + L * y;
      nb[4 * i + 2] = x + L * ((y + 1) % L);
      nb[4 * i + 3] = x + L * ((y + L - 1) % L);
    }
  }
  const counts = new Float64Array((bonds + 1) * (N + 1));
  let broken = 0;
  let up = N;
  counts[up]++;
  for (let k = 1; k < 2 ** N; k++) {
    // The reflected binary code changes the spin at the lowest set bit of k.
    const i = 31 - Math.clz32(k & -k);
    let sum = 0;
    for (let j = 4 * i; j < 4 * i + 4; j++) sum += s[nb[j]];
    broken += s[i] * sum;
    up -= s[i];
    s[i] = -s[i];
    counts[broken * (N + 1) + up]++;
  }
  return { L, N, bonds, counts };
}

export interface ExactAverages {
  e: number;
  /** ⟨|m|⟩. */
  m: number;
  C: number;
  chi: number;
  U: number;
  /** ln Z. */
  logZ: number;
  /** Probability of each number of broken bonds. */
  byEnergy: Float64Array;
  /** Probability of each number of spins up. */
  byUp: Float64Array;
}

/** Boltzmann averages over a counted lattice. With a field, m² and m⁴ are about zero, as elsewhere. */
export function averages(count: StateCount, T: number, J = 1, h = 0): ExactAverages {
  const { N, bonds, counts } = count;
  const byEnergy = new Float64Array(bonds + 1);
  const byUp = new Float64Array(N + 1);
  const energyOf = (b: number, u: number) => J * (2 * b - bonds) - h * (2 * u - N);
  let lowest = Infinity;
  for (let b = 0; b <= bonds; b++) for (let u = 0; u <= N; u++) if (counts[b * (N + 1) + u] > 0) lowest = Math.min(lowest, energyOf(b, u));
  let Z = 0;
  const sums = new Float64Array(5);
  for (let b = 0; b <= bonds; b++) {
    for (let u = 0; u <= N; u++) {
      const g = counts[b * (N + 1) + u];
      if (g === 0) continue;
      const E = energyOf(b, u);
      const w = g * Math.exp(-(E - lowest) / T);
      const e = E / N;
      const m = (2 * u - N) / N;
      Z += w;
      sums[0] += w * e;
      sums[1] += w * e * e;
      sums[2] += w * Math.abs(m);
      sums[3] += w * m * m;
      sums[4] += w * m ** 4;
      byEnergy[b] += w;
      byUp[u] += w;
    }
  }
  const [e, m, C, chi, U] = fromMoments(sums.map((v) => v / Z), N, T);
  return { e, m, C, chi, U, logZ: Math.log(Z) - lowest / T, byEnergy: byEnergy.map((v) => v / Z), byUp: byUp.map((v) => v / Z) };
}

/** Number of states at each number of broken bonds. */
export function densityOfStates(count: StateCount): Float64Array {
  const { N, bonds, counts } = count;
  return Float64Array.from({ length: bonds + 1 }, (_, b) => {
    let g = 0;
    for (let u = 0; u <= N; u++) g += counts[b * (N + 1) + u];
    return g;
  });
}

/* ------------------------------------------------------------------ */
/* The distribution of the magnetisation, up to 8 × 8                  */
/* ------------------------------------------------------------------ */

/**
 * The probability of each number of spins up, 0 … N, on an L × L lattice with
 * no field, summed exactly over all 2^N states by building the lattice one
 * spin at a time. Yields between the pieces of a long sum (L = 8) and returns
 * the distribution. L ≤ 8.
 */
export function* magnetisationSteps(L: number, T: number): Generator<void, Float64Array> {
  const N = L * L;
  const rows = 1 << L;
  const pay = Math.exp(-2 / T);
  const ones = (v: number) => {
    let c = 0;
    for (let x = v; x; x &= x - 1) c++;
    return c;
  };
  const rotate = (v: number) => ((v << 1) | (v >> (L - 1))) & (rows - 1);
  /** Weight of the bonds within a row. */
  const within = Float64Array.from({ length: rows }, (_, v) => pay ** ones(v ^ rotate(v)));
  const total = new Float64Array(N + 1);
  const size = rows * (N + 1);
  let now = new Float64Array(size);
  let next = new Float64Array(size);
  for (let first = 0; first < rows; first++) {
    // Rows that differ by a rotation or by turning every spin over give the same sum, up to relabelling.
    let copies = 0;
    let leader = true;
    let v = first;
    const seen = new Set<number>();
    for (let k = 0; k < L && leader; k++) {
      if (v < first) leader = false;
      seen.add(v);
      v = rotate(v);
    }
    if (!leader) continue;
    copies = seen.size;
    now.fill(0);
    now[first * (N + 1) + ones(first)] = within[first];
    for (let row = 1; row <= L; row++) {
      // Give each spin in turn a new value, paying for the bond to the one it replaces (in the row above).
      for (let bit = 0; bit < L; bit++) {
        const mask = 1 << bit;
        next.fill(0);
        for (let r = 0; r < rows; r++) {
          const same = r * (N + 1);
          const other = (r ^ mask) * (N + 1);
          const top = Math.min(N, row * L + L);
          for (let u = 0; u <= top; u++) next[same + u] = now[same + u] + pay * now[other + u];
        }
        [now, next] = [next, now];
      }
      if (row === L) break;
      // The new row's own bonds and spins.
      next.fill(0);
      for (let r = 0; r < rows; r++) {
        const base = r * (N + 1);
        const up = ones(r);
        for (let u = 0; u + up <= N; u++) next[base + u + up] = within[r] * now[base + u];
      }
      [now, next] = [next, now];
    }
    // Close the lattice on itself: the row after the last is the first.
    for (let u = 0; u <= N; u++) total[u] += copies * now[first * (N + 1) + u];
    yield;
  }
  let Z = 0;
  for (let u = 0; u <= N; u++) Z += total[u];
  return total.map((p) => p / Z);
}

/** The whole distribution at once. */
export function magnetisationDistribution(L: number, T: number): Float64Array {
  const work = magnetisationSteps(L, T);
  for (;;) {
    const { done, value } = work.next();
    if (done) return value as Float64Array;
  }
}

/** ⟨|m|⟩, χ and U from a distribution of the number of spins up, at temperature T. */
export function magneticAverages(byUp: ArrayLike<number>, T: number): { m: number; chi: number; U: number } {
  const N = byUp.length - 1;
  const sums = [0, 0, 0, 0, 0];
  for (let u = 0; u <= N; u++) {
    const m = (2 * u - N) / N;
    sums[2] += byUp[u] * Math.abs(m);
    sums[3] += byUp[u] * m * m;
    sums[4] += byUp[u] * m ** 4;
  }
  const [, m, , chi, U] = fromMoments(sums, N, T);
  return { m, chi, U };
}

/** How many times likelier the top of a valley is than the pass at m = 0 (N even): e to the barrier over kT. */
export function barrierFactor(byUp: ArrayLike<number>): number {
  const N = byUp.length - 1;
  let top = 0;
  for (let u = 0; u <= N; u++) top = Math.max(top, byUp[u]);
  return top / byUp[N / 2];
}

/* ------------------------------------------------------------------ */
/* An L × L lattice of any size (Kaufman 1949)                         */
/* ------------------------------------------------------------------ */

/** ln Z of an L × L periodic lattice at coupling K = 1/T, from Kaufman's four products. */
export function kaufmanLogZ(L: number, K: number): number {
  const gamma = (l: number) => {
    if (l === 0) return 2 * K + Math.log(Math.tanh(K));
    const c = Math.cosh(2 * K) ** 2 / Math.sinh(2 * K) - Math.cos((l * Math.PI) / L);
    return Math.log(c + Math.sqrt(Math.max(0, c * c - 1)));
  };
  // Each product as a logarithm and a sign.
  const terms: [number, number][] = [];
  for (const odd of [1, 0]) {
    let logCosh = 0;
    let logSinh = 0;
    let sign = 1;
    for (let r = 0; r < L; r++) {
      const x = (L * gamma(2 * r + odd)) / 2;
      const a = Math.abs(x);
      logCosh += a + Math.log1p(Math.exp(-2 * a));
      logSinh += a + Math.log(-Math.expm1(-2 * a));
      if (x < 0) sign = -sign;
    }
    terms.push([logCosh, 1], [logSinh, sign]);
  }
  const largest = Math.max(...terms.map(([v]) => v));
  let sum = 0;
  for (const [v, sign] of terms) if (v > -Infinity) sum += sign * Math.exp(v - largest);
  return -Math.LN2 + ((L * L) / 2) * Math.log(2 * Math.sinh(2 * K)) + largest + Math.log(sum);
}

/** Exact energy per spin of an L × L lattice, the slope of −ln Z in K (by central difference). */
export function finiteEnergy(L: number, T: number): number {
  const K = 1 / T;
  const d = 1e-4 * K;
  return -(kaufmanLogZ(L, K + d) - kaufmanLogZ(L, K - d)) / (2 * d * L * L);
}

/** Exact heat capacity per spin of an L × L lattice, K² times the curvature of ln Z (by central difference). */
export function finiteHeatCapacity(L: number, T: number): number {
  const K = 1 / T;
  const d = 2e-3 * K;
  // Fourth-order differences, so the step may be wide enough for rounding not to show.
  const f = (n: number) => kaufmanLogZ(L, K + n * d);
  const second = (-f(2) + 16 * f(1) - 30 * f(0) + 16 * f(-1) - f(-2)) / (12 * d * d);
  return (K * K * second) / (L * L);
}

/* ------------------------------------------------------------------ */
/* Strips                                                              */
/* ------------------------------------------------------------------ */

/** The transfer matrix of a strip of W spins: its action on a vector, in place, and the weights of a row's own bonds, e^(−2 × broken / T). */
function stripMatrix(W: number, T: number, ring: boolean) {
  const rows = 1 << W;
  const pay = Math.exp(-2 / T);
  const within = new Float64Array(rows);
  for (let r = 0; r < rows; r++) {
    let broken = 0;
    for (let k = 0; k < (ring ? W : W - 1); k++) if (((r >> k) & 1) !== ((r >> ((k + 1) % W)) & 1)) broken++;
    within[r] = pay ** broken;
  }
  const root = within.map(Math.sqrt);
  const apply = (v: Float64Array) => {
    for (let r = 0; r < rows; r++) v[r] *= root[r];
    for (let bit = 0; bit < W; bit++) {
      const mask = 1 << bit;
      for (let r = 0; r < rows; r++) {
        if (r & mask) continue;
        const a = v[r];
        const b = v[r | mask];
        v[r] = a + pay * b;
        v[r | mask] = pay * a + b;
      }
    }
    for (let r = 0; r < rows; r++) v[r] *= root[r];
  };
  return { rows, within, pay, apply };
}

/** The largest eigenvalue reached from v by applying a matrix over and over; v becomes its eigenvector. */
function leading(apply: (v: Float64Array) => void, v: Float64Array): number {
  let value = 0;
  for (let k = 0; k < 4000; k++) {
    apply(v);
    let norm = 0;
    for (let r = 0; r < v.length; r++) norm += v[r] * v[r];
    norm = Math.sqrt(norm);
    for (let r = 0; r < v.length; r++) v[r] /= norm;
    const settled = Math.abs(norm - value) < 1e-15 * norm;
    value = norm;
    if (settled && k > 8) break;
  }
  return value;
}

/**
 * The two largest eigenvalues of a strip W spins wide and endlessly long (with
 * the ground state's weight taken out, so the larger is 1 at T = 0), and the
 * correlation length along it, 1/ln(λ₁/λ₂) lattice spacings. `ring` joins the
 * two edges: then a strip of width 2 has two bonds across and one of width 1
 * a bond to itself, which changes nothing. Good for lengths up to about 10⁹.
 */
export function stripSpectrum(W: number, T: number, ring = false): { first: number; second: number; xi: number } {
  const { rows, apply } = stripMatrix(W, T, ring);
  // The first is even under turning every spin over and the second odd, so each can be found on its own.
  const first = leading(apply, new Float64Array(rows).fill(1));
  const second = leading(apply, Float64Array.from({ length: rows }, (_, r) => Math.sign(rowSum(r, W)) + 0.1 * rowSum(r, W)));
  const gap = Math.log(first / second);
  return { first, second, xi: gap > 0 ? 1 / gap : Infinity };
}

export interface StripSampler {
  W: number;
  /** The latest row: bit k is set if spin k is up. */
  row: number;
  /** Draws the next row of an endless strip in equilibrium and returns it. */
  next(): number;
}

/**
 * An endless strip in equilibrium, drawn row by row without any waiting: given
 * one row, the next is r′ with probability V(r, r′) φ(r′) / λ φ(r), where V is
 * the transfer matrix and φ its leading eigenvector. W ≤ 8.
 */
export function createStripSampler(W: number, T: number, ring: boolean, seed: number): StripSampler {
  const { rows, within, pay, apply } = stripMatrix(W, T, ring);
  const rng = makeRng(seed);
  const phi = new Float64Array(rows).fill(1);
  leading(apply, phi);
  // φ belongs to the symmetric matrix, with half of each row's own bonds on either side.
  const weight = phi.map((v, r) => v * Math.sqrt(within[r]));
  const upTo = new Float64Array(rows * rows);
  const powers = Float64Array.from({ length: W + 1 }, (_, k) => pay ** k);
  for (let r = 0; r < rows; r++) {
    let sum = 0;
    for (let q = 0; q < rows; q++) {
      let differ = 0;
      for (let x = r ^ q; x; x &= x - 1) differ++;
      sum += powers[differ] * weight[q];
      upTo[r * rows + q] = sum;
    }
  }
  const sampler: StripSampler = {
    W,
    row: rng.uniform() < 0.5 ? 0 : rows - 1,
    next() {
      const base = sampler.row * rows;
      const target = rng.uniform() * upTo[base + rows - 1];
      let lo = 0;
      let hi = rows - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (upTo[base + mid] > target) hi = mid;
        else lo = mid + 1;
      }
      sampler.row = lo;
      return lo;
    },
  };
  return sampler;
}

/** Sum of the spins of a row of W, given as bits. */
export function rowSum(row: number, W: number): number {
  let up = 0;
  for (let x = row; x; x &= x - 1) up++;
  return 2 * up - W;
}

/**
 * Measures how fast the correlation of row sums dies away along a strip: from
 * C(r)/C(2r), with r about half the expected length. Feed it rows in order.
 */
export class StripMemory {
  readonly r: number;
  private past: Float64Array;
  private at = 0;
  private near = new RunningMean();
  private far = new RunningMean();

  constructor(expected: number) {
    this.r = Math.max(1, Math.min(4000, Math.round(expected / 2)));
    this.past = new Float64Array(2 * this.r);
  }

  add(sum: number): void {
    const n = this.past.length;
    if (this.at >= n) {
      this.near.add(sum * this.past[(this.at - this.r) % n]);
      this.far.add(sum * this.past[this.at % n]);
    }
    this.past[this.at % n] = sum;
    this.at++;
  }

  get rows(): number {
    return this.near.count;
  }

  /** Correlation length, with an error that takes the two averages as independent: too large, if anything. */
  get length(): { value: number; error: number } {
    const a = this.near.mean;
    const b = this.far.mean;
    const ratio = Math.log(a / b);
    if (!(b > 0) || !(ratio > 0)) return { value: NaN, error: NaN };
    const value = this.r / ratio;
    return { value, error: (value / ratio) * Math.hypot(this.near.error / a, this.far.error / b) };
  }
}

/** ln Z of a strip W spins wide and `length` rows long whose ends are joined. */
export function stripLogZ(W: number, length: number, T: number, ring = false): number {
  const { rows, apply } = stripMatrix(W, T, ring);
  let trace = 0;
  for (let r = 0; r < rows; r++) {
    const v = new Float64Array(rows);
    v[r] = 1;
    for (let k = 0; k < length; k++) apply(v);
    trace += v[r];
  }
  const bonds = length * (W + (ring ? W : W - 1));
  return Math.log(trace) + bonds / T;
}

/* ------------------------------------------------------------------ */
/* The chain                                                           */
/* ------------------------------------------------------------------ */

/** Energy per spin of an endless chain, −tanh(1/T). */
export function chainEnergy(T: number): number {
  return -Math.tanh(1 / T);
}

/** Heat capacity per spin of an endless chain, (1/T)² / cosh²(1/T). */
export function chainHeatCapacity(T: number): number {
  return (1 / T / Math.cosh(1 / T)) ** 2;
}

/** Share of bonds that are walls, 1/(1 + e^(2/T)): each bond is broken or not independently of the rest. */
export function chainWallShare(T: number): number {
  return 1 / (1 + Math.exp(2 / T));
}

/** Mean length of a run of like spins, 1 + e^(2/T). */
export function chainDomain(T: number): number {
  return 1 + Math.exp(2 / T);
}

/** Correlation length of the chain, −1/ln tanh(1/T); ⟨s_0 s_r⟩ = tanh^r(1/T). */
export function chainCorrelationLength(T: number): number {
  return -1 / Math.log(Math.tanh(1 / T));
}

/** Lengths of the runs of like spins round a closed chain (one run, of them all, if there is no wall). */
export function runLengths(s: ArrayLike<number>): number[] {
  const N = s.length;
  let start = 0;
  while (start < N && s[start] === s[(start + N - 1) % N]) start++;
  if (start === N) return [N];
  const out: number[] = [];
  let length = 0;
  for (let k = 0; k < N; k++) {
    const i = (start + k) % N;
    if (k > 0 && s[i] !== s[(i + N - 1) % N]) {
      out.push(length);
      length = 0;
    }
    length++;
  }
  out.push(length);
  return out;
}

/** ln n! for whole n. */
export function logFactorial(n: number): number {
  if (n < 20) {
    let f = 1;
    for (let k = 2; k <= n; k++) f *= k;
    return Math.log(f);
  }
  return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + 1 / (12 * n) - 1 / (360 * n ** 3) + 1 / (1260 * n ** 5);
}

/** Free energy of a chain of N bonds with exactly `walls` of them broken: 2 each, less T ln(number of ways to place them). */
export function wallsFreeEnergy(walls: number, N: number, T: number): number {
  return 2 * walls - T * (logFactorial(N) - logFactorial(walls) - logFactorial(N - walls));
}

/* ------------------------------------------------------------------ */
/* Peierls's closed curves                                             */
/* ------------------------------------------------------------------ */

export interface PolygonCount {
  /** Closed curves of this length, a curve and its shifts counted once. */
  polygons: number;
  /** The same, each counted as many times as the squares it encloses: the number that go round a given site. */
  around: number;
}

/**
 * Closed curves on the square lattice that do not cross or touch themselves,
 * by length 4, 6 … up to `longest`, found by drawing every one of them.
 * `visit` is shown the corners and steps of each, in order.
 */
export function countPolygons(longest: number, visit?: (points: [number, number][]) => void): Map<number, PolygonCount> {
  const out = new Map<number, PolygonCount>();
  for (let l = 4; l <= longest; l += 2) out.set(l, { polygons: 0, around: 0 });
  const size = longest + 3;
  const visited = new Uint8Array(size * size);
  const at = (x: number, y: number) => (y + 1) * size + x + (size >> 1);
  const path: [number, number][] = [
    [0, 0],
    [1, 0],
  ];
  // Each curve is drawn once: anticlockwise from the leftmost of its lowest points, so the first step is to the right.
  const draw = (x: number, y: number, length: number, twiceArea: number) => {
    for (let k = 0; k < 4; k++) {
      const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0);
      const ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
      if (ny < 0 || (ny === 0 && nx < 0)) continue;
      const area = twiceArea + x * ny - nx * y;
      if (nx === 0 && ny === 0) {
        const entry = length + 1 >= 4 ? out.get(length + 1) : undefined;
        if (entry) {
          entry.polygons++;
          entry.around += area / 2;
          visit?.(path.slice());
        }
        continue;
      }
      if (length + 1 + Math.abs(nx) + ny > longest) continue;
      const cell = at(nx, ny);
      if (visited[cell]) continue;
      visited[cell] = 1;
      path.push([nx, ny]);
      draw(nx, ny, length + 1, area);
      path.pop();
      visited[cell] = 0;
    }
  };
  visited[at(0, 0)] = 1;
  visited[at(1, 0)] = 1;
  draw(1, 0, 1, 0);
  return out;
}

/** The most ways there can be to go round a given site in `length` steps: (length²/16 squares) × (4 · 3^(length − 2) walks) ÷ (2 · length starts). */
export function aroundBound(length: number): number {
  return (length / 8) * 3 ** (length - 2);
}

/**
 * Peierls's bound on the chance that a spin deep inside a lattice with its
 * border held up points down: the sum over lengths of (curves round it) ×
 * e^(−2 length/T), exact for the lengths counted and bounded by `aroundBound`
 * beyond. Infinite when the bound does not converge, at T ≥ 2/ln 3.
 */
export function peierlsBound(counted: Map<number, PolygonCount>, T: number): { counted: number; rest: number } {
  const x = Math.exp(-2 / T);
  let sum = 0;
  let longest = 2;
  for (const [l, { around }] of counted) {
    sum += around * x ** l;
    longest = Math.max(longest, l);
  }
  if (3 * x >= 1) return { counted: sum, rest: Infinity };
  // Σ (l/72) q^l over l = a, a + 2, …, with q = 3x.
  const q = 3 * x;
  const a = longest + 2;
  const ratio = q * q;
  const rest = (q ** a / 72) * (a / (1 - ratio) + (2 * ratio) / (1 - ratio) ** 2);
  return { counted: sum, rest };
}
