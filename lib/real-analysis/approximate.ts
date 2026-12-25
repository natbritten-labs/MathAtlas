/** Smooth stand-ins for a curve on [0, 1] that is known by its values at evenly spaced points. */

export type Values = Float64Array;
export const gridX = (n: number) => Float64Array.from({ length: n }, (_, i) => i / (n - 1));
/** Straight lines between the values. */
export function lerp(v: ArrayLike<number>, x: number): number {
  const at = Math.max(0, Math.min(1, x)) * (v.length - 1);
  const i = Math.min(v.length - 2, Math.floor(at));
  return v[i] + (at - i) * (v[i + 1] - v[i]);
}

/** Σ f(k/n)·C(n, k)·x^k·(1 − x)^(n − k): the average height at which n coin flips with chance x land. */
export function bernstein(f: (x: number) => number, n: number, x: Float64Array): Values {
  const c = Float64Array.from({ length: n + 1 }, (_, k) => f(k / n));
  return x.map((t) => {
    if (t <= 0) return c[0];
    if (t >= 1) return c[n];
    // start at the likeliest count, where nothing underflows, and work outwards
    const mode = Math.min(n, Math.floor((n + 1) * t));
    let [sum, weight] = [c[mode], 1];
    for (let k = mode, w = 1; k > 0 && w > 1e-18; k--) {
      w *= (k * (1 - t)) / ((n - k + 1) * t);
      sum += w * c[k - 1];
      weight += w;
    }
    for (let k = mode, w = 1; k < n && w > 1e-18; k++) {
      w *= ((n - k) * t) / ((k + 1) * (1 - t));
      sum += w * c[k + 1];
      weight += w;
    }
    return sum / weight;
  });
}

/** Simpson's rule on an odd number of evenly spaced values over [0, 1]. */
export function integral01(v: ArrayLike<number>): number {
  const n = v.length - 1;
  let s = v[0] + v[n];
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * v[i];
  return s / (3 * n);
}

/** The polynomial of degree n nearest in mean square: Legendre's polynomials, one at a time. */
export function leastSquares(v: Values, n: number): Values {
  const m = v.length;
  const out = new Float64Array(m);
  const x = gridX(m).map((t) => 2 * t - 1);
  let before = new Float64Array(m);
  let now = new Float64Array(m).fill(1);
  for (let k = 0; k <= n; k++) {
    const c = (2 * k + 1) * integral01(now.map((p, i) => p * v[i]));
    for (let i = 0; i < m; i++) out[i] += c * now[i];
    const next = now.map((p, i) => ((2 * k + 1) * x[i] * p - k * before[i]) / (k + 1));
    [before, now] = [now, next];
  }
  return out;
}

/** The first n waves of the Fourier series with period 1; `mean` averages the partial sums, as Fejér did. */
export function fourierSum(v: Values, n: number, mean = false): Values {
  const m = v.length;
  const x = gridX(m);
  const out = new Float64Array(m).fill(integral01(v));
  for (let k = 1; k <= n; k++) {
    const c = x.map((t) => Math.cos(2 * Math.PI * k * t));
    const s = x.map((t) => Math.sin(2 * Math.PI * k * t));
    const a = 2 * integral01(c.map((p, i) => p * v[i]));
    const b = 2 * integral01(s.map((p, i) => p * v[i]));
    const w = mean ? 1 - k / (n + 1) : 1;
    for (let i = 0; i < m; i++) out[i] += w * (a * c[i] + b * s[i]);
  }
  return out;
}

/** The polynomial through the points (nodes, values), by the barycentric formula. */
export function interpolant(nodes: readonly number[], values: readonly number[]): (x: number) => number {
  const w = weights(nodes);
  return (x) => {
    let [top, bottom] = [0, 0];
    for (let k = 0; k < nodes.length; k++) {
      const d = x - nodes[k];
      if (d === 0) return values[k];
      top += (w[k] / d) * values[k];
      bottom += w[k] / d;
    }
    return top / bottom;
  };
}
function weights(nodes: readonly number[]): number[] {
  // logs, so that many nodes neither overflow nor underflow
  const logs = nodes.map((a, i) => nodes.reduce((s, b, j) => (i === j ? s : s - Math.log(Math.abs(a - b))), 0));
  const top = Math.max(...logs);
  return nodes.map((a, i) => Math.exp(logs[i] - top) * (nodes.filter((b) => b > a).length % 2 ? -1 : 1));
}
/** By how much errors in the values can be magnified at x: Σ|ℓ_k(x)|. */
export function lebesgueFunction(nodes: readonly number[]): (x: number) => number {
  const w = weights(nodes);
  return (x) => {
    let [top, bottom] = [0, 0];
    for (let k = 0; k < nodes.length; k++) {
      const d = x - nodes[k];
      if (d === 0) return 1;
      top += Math.abs(w[k] / d);
      bottom += w[k] / d;
    }
    return top / Math.abs(bottom);
  };
}
export const evenNodes = (n: number) => Array.from({ length: n }, (_, k) => (n === 1 ? 0 : -1 + (2 * k) / (n - 1)));
export const chebyshevNodes = (n: number) => Array.from({ length: n }, (_, k) => -Math.cos(((2 * k + 1) * Math.PI) / (2 * n)));

/** Sup distance and root-mean-square distance between two curves on the same grid. */
export function distances(u: ArrayLike<number>, v: ArrayLike<number>): { sup: number; at: number; l2: number } {
  let [sup, at] = [0, 0];
  const d = new Float64Array(u.length);
  for (let i = 0; i < u.length; i++) {
    d[i] = u[i] - v[i];
    if (Math.abs(d[i]) > sup) [sup, at] = [Math.abs(d[i]), i];
  }
  return { sup, at: at / (u.length - 1), l2: Math.sqrt(Math.max(0, integral01(d.map((e) => e * e)))) };
}

export interface Minimax {
  values: Values;
  /** The points where the error is largest, with alternating signs. */
  touches: { x: number; sign: 1 | -1 }[];
  /** The levelled error at those points: no polynomial of this degree can do better (de la Vallée Poussin). */
  floor: number;
  /** The largest error of this one. Equal to the floor when it is the best. */
  error: number;
  rounds: number;
}
/** Remez's exchange: the polynomial of degree n whose largest error on the grid is as small as possible. */
export function minimax(v: Values, n: number, most = 60): Minimax {
  const m = v.length;
  const x = gridX(m).map((t) => 2 * t - 1);
  let ref = Array.from({ length: n + 2 }, (_, k) => Math.round(((1 - Math.cos((k * Math.PI) / (n + 1))) / 2) * (m - 1)));
  for (let k = 1; k < ref.length; k++) if (ref[k] <= ref[k - 1]) ref[k] = ref[k - 1] + 1;
  let best: Minimax | null = null;
  for (let round = 1; round <= most; round++) {
    // solve p(x_k) + (−1)^k E = f(x_k) through divided differences: E = Σ w f / Σ w(−1)^k
    const w = weights(ref.map((i) => x[i]));
    const [top, bottom] = ref.reduce(([a, b], i, k) => [a + w[k] * v[i], b + w[k] * (k % 2 ? -1 : 1)], [0, 0]);
    const E = top / bottom;
    const nodes = ref.slice(0, n + 1).map((i) => x[i]);
    const p = interpolant(nodes, ref.slice(0, n + 1).map((i, k) => v[i] - (k % 2 ? -1 : 1) * E));
    const values = x.map(p);
    const err = values.map((y, i) => v[i] - y);
    const error = err.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
    if (!best || error < best.error) best = { values, touches: ref.map((i) => ({ x: i / (m - 1), sign: err[i] >= 0 ? 1 : -1 })), floor: Math.abs(E), error, rounds: round };
    best.floor = Math.max(best.floor, Math.abs(E));
    best.rounds = round;
    if (error <= Math.abs(E) * (1 + 1e-9) + 1e-14) break;
    // swap in the point of largest error, keeping the signs alternating
    const j = err.findIndex((e) => Math.abs(e) === error);
    const s = Math.sign(err[j]);
    const sign = (k: number) => Math.sign(err[ref[k]]) || 1;
    const next = [...ref];
    if (j < ref[0]) {
      if (sign(0) === s) next[0] = j;
      else {
        next.unshift(j);
        next.pop();
      }
    } else if (j > ref[n + 1]) {
      if (sign(n + 1) === s) next[n + 1] = j;
      else {
        next.push(j);
        next.shift();
      }
    } else {
      const k = ref.findIndex((r, i) => r <= j && j <= (ref[i + 1] ?? Infinity));
      next[sign(k) === s ? k : k + 1] = j;
    }
    if (next.every((r, k) => r === ref[k])) break;
    ref = next;
  }
  return best!;
}
