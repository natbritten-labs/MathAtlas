/** Machines that take a function and give a function back, as matrices on the grid of curves.ts. */
import { symmetricEigen } from '@/lib/linear-algebra/decompositions';
import { N, type Curve } from './curves';

/** Row by row; (Tf)_i = Σ M[i·n + j] f_j. */
export interface Machine {
  n: number;
  M: Float64Array;
}
export function machine(n: number, at: (i: number, j: number) => number): Machine {
  const M = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M[i * n + j] = at(i, j);
  return { n, M };
}
export function run({ n, M }: Machine, f: ArrayLike<number>, back = false): Float64Array {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const v = f[i];
    if (back) for (let j = 0; j < n; j++) out[j] += M[i * n + j] * v;
    else {
      let s = 0;
      for (let j = 0; j < n; j++) s += M[i * n + j] * f[j];
      out[i] = s;
    }
  }
  return out;
}
const blurRow = (n: number, width: number) => {
  // Reflected at both ends, so that the average is kept.
  const g = (d: number) => Math.exp(-((d / n / width) ** 2) / 2);
  const rows = machine(n, (i, j) => g(i - j) + g(i + j + 1) + g(2 * n - 1 - i - j));
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += rows.M[i * n + j];
    for (let j = 0; j < n; j++) rows.M[i * n + j] /= s;
  }
  return rows;
};
export const blur = blurRow;
export const MACHINES = {
  tilt: { name: 'Multiply by x', exact: 1, make: (n: number) => machine(n, (i, j) => (i === j ? (i + 0.5) / n : 0)) },
  total: { name: 'Add up from the start', exact: 2 / Math.PI, make: (n: number) => machine(n, (i, j) => (j < i ? 1 : j === i ? 0.5 : 0) / n) },
  late: { name: 'Play it later', exact: 1, make: (n: number) => machine(n, (i, j) => (i - j === Math.round(n / 4) ? 1 : 0)) },
  blur: { name: 'Blur', exact: 1, make: (n: number) => blurRow(n, 0.05) },
  slope: { name: 'Take the slope', exact: Infinity, make: (n: number) => machine(n, (i, j) => (i === 0 ? (j === 1 ? n : j === 0 ? -n : 0) : j === i ? n : j === i - 1 ? -n : 0)) },
} as const;
export type MachineId = keyof typeof MACHINES;
/** Repeat f → T*Tf, which turns any start towards the inputs that T stretches most. */
export function mostStretched(m: Machine, start: ArrayLike<number>, rounds: number): { input: Float64Array; gain: number } {
  let f: Float64Array = Float64Array.from(start);
  let gain = 0;
  for (let r = 0; r <= rounds; r++) {
    const l = Math.sqrt(f.reduce((s, v) => s + v * v, 0));
    if (l < 1e-300) return { input: f, gain: 0 };
    f = f.map((v) => v / l);
    const g = run(m, f);
    gain = Math.sqrt(g.reduce((s, v) => s + v * v, 0));
    if (r < rounds) f = run(m, g, true);
  }
  const scale = Math.sqrt(m.n);
  return { input: f.map((v) => v * scale), gain };
}

/** Singular values and functions of a kernel painted on an n × n board: (Kf)(x) = ∫ K(x, y) f(y) dy. */
export function takeApart(K: Float64Array, n: number): { s: number[]; left: Float64Array[]; right: Float64Array[] } {
  const M = K.map((v) => v / n);
  const gram = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    let t = 0;
    for (let k = 0; k < n; k++) t += M[k * n + i] * M[k * n + j];
    return t;
  }));
  const { values, vectors } = symmetricEigen(gram);
  const order = values.map((_, i) => i).sort((a, b) => values[b] - values[a]);
  const s = order.map((k) => Math.sqrt(Math.max(0, values[k])));
  const right = order.map((k) => Float64Array.from({ length: n }, (_, i) => vectors[i][k] * Math.sqrt(n)));
  const left = right.map((v, k) => {
    const out = run({ n, M }, v);
    return s[k] > 1e-9 * Math.max(1e-12, s[0]) ? out.map((x) => x / s[k]) : new Float64Array(n);
  });
  return { s, left, right };
}
export function rebuild(parts: ReturnType<typeof takeApart>, n: number, keep: number): Float64Array {
  const K = new Float64Array(n * n);
  for (let k = 0; k < Math.min(keep, n); k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) K[i * n + j] += parts.s[k] * parts.left[k][i] * parts.right[k][j];
  return K;
}
export const KERNELS = {
  blur: { name: 'Blur', at: (x: number, y: number) => 3 * Math.exp(-((x - y) ** 2) / 0.02) },
  string: { name: 'Plucked string', at: (x: number, y: number) => 8 * (Math.min(x, y) - x * y) },
  total: { name: 'Add up from the start', at: (x: number, y: number) => (y <= x ? 1 : 0) },
  spots: { name: 'Two spots', at: (x: number, y: number) => 2.5 * Math.exp(-((x - 0.25) ** 2 + (y - 0.7) ** 2) / 0.015) + 2 * Math.exp(-((x - 0.75) ** 2 + (y - 0.3) ** 2) / 0.03) },
} as const;
export type KernelId = keyof typeof KERNELS;
export const board = (id: KernelId, n: number) => machine(n, (i, j) => KERNELS[id].at((i + 0.5) / n, (j + 0.5) / n)).M;

/** sin(kπx) as a unit vector on the grid, and the coefficients of a curve along them. */
export function sineParts(f: ArrayLike<number>, count: number): number[] {
  const n = f.length;
  return Array.from({ length: count }, (_, k) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += f[i] * Math.sin(((k + 1) * Math.PI * (i + 0.5)) / n);
    return (Math.SQRT2 * s) / n;
  });
}
export function fromSines(parts: readonly number[], n = N): Curve {
  const out = new Float64Array(n);
  parts.forEach((c, k) => {
    for (let i = 0; i < n; i++) out[i] += Math.SQRT2 * c * Math.sin(((k + 1) * Math.PI * (i + 0.5)) / n);
  });
  return out;
}
/**
 * Fredholm's equation f − λKf = g for the plucked-string kernel K = min(x, y) − xy, whose eigenvalues are 1⁄(kπ)².
 * Null at a resonance that g excites; at a resonance it does not, the part that may be added freely is left out.
 */
export function fredholm(g: Curve, scaled: number, count = 60): { f: Curve; parts: number[]; resonance: number | null; solvable: boolean } {
  // λ is given as (scaled·π)², so resonances sit at whole numbers.
  const c = sineParts(g, count);
  const near = Math.round(scaled);
  const resonance = near >= 1 && Math.abs(scaled - near) < 1e-6 ? near : null;
  const solvable = resonance === null || Math.abs(c[resonance - 1]) < 1e-3;
  // Modes past the last one hardly feel K, so what the sum leaves of g is passed on as it is.
  const rest = g.map((v, i) => v - fromSines(c, g.length)[i]);
  const parts = c.map((v, k) => (k + 1 === resonance ? 0 : v / (1 - (scaled / (k + 1)) ** 2)));
  return { f: fromSines(parts, g.length).map((v, i) => v + rest[i]), parts, resonance, solvable };
}

/** Blurring on the cosine basis: the k-th wave shrinks by exp(−(kπ·width)²⁄2). */
export const blurFactor = (k: number, width: number) => Math.exp(-((k * Math.PI * width) ** 2) / 2);
export function cosineParts(f: ArrayLike<number>): Float64Array {
  const n = f.length;
  return Float64Array.from({ length: n }, (_, k) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += f[i] * Math.cos((k * Math.PI * (i + 0.5)) / n);
    return (s * (k ? Math.SQRT2 : 1)) / n;
  });
}
export function fromCosines(c: ArrayLike<number>): Float64Array {
  const n = c.length;
  return Float64Array.from({ length: n }, (_, i) => {
    let s = 0;
    for (let k = 0; k < n; k++) s += c[k] * (k ? Math.SQRT2 : 1) * Math.cos((k * Math.PI * (i + 0.5)) / n);
    return s;
  });
}
/** Undo a blur, but give up gently on waves that came through weaker than √care. */
export function unblur(seen: ArrayLike<number>, width: number, care: number): Float64Array {
  return fromCosines(cosineParts(seen).map((c, k) => {
    const s = blurFactor(k, width);
    return s < 1e-150 && care === 0 ? 0 : (c * s) / (s * s + care);
  }));
}
