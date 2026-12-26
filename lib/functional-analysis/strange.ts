/** Round slices of cornered balls, the smallest room that holds a vector, and one step of the December 2026 operator. */
import { makeRng } from '@/lib/mechanics/numerics';

export type Cornered = 'cube' | 'diamond';
/** Four random directions in n dimensions at right angles to one another: enough to turn a slice through. */
export function directions(n: number, seed: number): Float64Array[] {
  const rng = makeRng(seed);
  const out: Float64Array[] = [];
  while (out.length < Math.min(4, n)) {
    const v = Float64Array.from({ length: n }, () => rng.gaussian());
    for (let pass = 0; pass < 2; pass++)
      for (const e of out) {
        const c = v.reduce((s, x, i) => s + x * e[i], 0);
        for (let i = 0; i < n; i++) v[i] -= c * e[i];
      }
    const l = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    if (l > 1e-6) out.push(v.map((x) => x / l));
  }
  while (out.length < 4) out.push(new Float64Array(n));
  return out;
}
/** Distance from the middle to the edge of the n-dimensional cube or diamond, within a flat slice, in every direction. */
export function sliceEdge(kind: Cornered, e: readonly Float64Array[], turn: number, parts = 360): Float64Array {
  const n = e[0].length;
  // In three dimensions there is no fourth direction, so only one arm of the slice turns.
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const free = n >= 4;
  const a = e[0].map((x, i) => c * x + s * e[2][i]);
  const b = free ? e[1].map((x, i) => c * x + s * e[3][i]) : e[1];
  return Float64Array.from({ length: parts }, (_, k) => {
    const [u, v] = [Math.cos((2 * Math.PI * k) / parts), Math.sin((2 * Math.PI * k) / parts)];
    let l = 0;
    for (let i = 0; i < n; i++) {
      const x = Math.abs(u * a[i] + v * b[i]);
      l = kind === 'cube' ? Math.max(l, x) : l + x;
    }
    return 1 / l;
  });
}
/** Longest radius over shortest: 1 for a circle. */
export const outOfRound = (r: ArrayLike<number>) => {
  let [lo, hi] = [Infinity, 0];
  for (let i = 0; i < r.length; i++) {
    lo = Math.min(lo, r[i]);
    hi = Math.max(hi, r[i]);
  }
  return hi / lo;
};

export const SIDE = 6;
export const MACHINES6 = {
  dials: { name: 'Six separate dials', at: (i: number, j: number) => (i === j ? 1 - i * 0.3 : 0) },
  chain: { name: 'A chain', at: (i: number, j: number) => (i === j + 1 ? 1 : 0) },
  ring: { name: 'A ring', at: (i: number, j: number) => ((j + 1) % SIDE === i ? 1 : 0) },
  pairs: { name: 'Three turning pairs', at: (i: number, j: number) => { if (i >> 1 !== j >> 1) return 0; const t = 0.6 + (i >> 1) * 0.7; return i === j ? Math.cos(t) : i > j ? Math.sin(t) : -Math.sin(t); } },
} as const;
export type Machine6 = keyof typeof MACHINES6;
/** An orthonormal basis of the span of v, Tv, T²v …: the smallest subspace that holds v and that T never leaves. */
export function smallestRoom(at: (i: number, j: number) => number, v: readonly number[]): number[][] {
  const basis: number[][] = [];
  let w = v.slice();
  for (let step = 0; step < v.length; step++) {
    const size = Math.hypot(...w);
    if (size < 1e-9) break;
    let r = w.map((x) => x / size);
    for (let pass = 0; pass < 2; pass++)
      for (const e of basis) {
        const c = r.reduce((s, x, i) => s + x * e[i], 0);
        r = r.map((x, i) => x - c * e[i]);
      }
    const l = Math.hypot(...r);
    if (l < 1e-8) break;
    basis.push(r.map((x) => x / l));
    w = v.map((_, i) => w.reduce((s, x, j) => s + at(i, j) * x, 0) / size);
  }
  return basis;
}

/**
 * One step of the construction in "A counterexample to the invariant subspace problem on ℓ²" (Claude, Anthropic,
 * 2 December 2026), for a block of size 3. D copies of the block are coupled through multipliers u_j, with −1 on the
 * first copy, 1 on the last, and only small ones between, chosen so that Π(1 − u_j z) has no terms in z or z².
 */
export interface Step {
  tau: number;
  /** Real and imaginary parts of the multipliers. */
  u: [number, number][];
}
export function coupledStep(tau: number): Step {
  // (1 − z²)(1 + z²⁄m)^m = 1 up to z³, and 1 + z²⁄m = (1 − iz⁄√m)(1 + iz⁄√m).
  const m = Math.ceil(1 / tau ** 2 - 1e-9);
  const small: [number, number][] = Array.from({ length: 2 * m }, (_, k) => [0, (k % 2 ? -1 : 1) / Math.sqrt(m)]);
  return { tau, u: [[-1, 0], ...small, ...Array.from({ length: 5 }, (): [number, number] => [0, 0]), [1, 0]] };
}
/**
 * The polynomial G = c₋W₋ + c₊W₊ of the coupled operator, with W± = ½(y² ± xy), copy by copy: how strongly it acts as
 * the wanted t² on each copy, and how much leaks one and two copies along. `block` is the size of t.
 */
export function splitAction(s: Step, minus: number, plus: number, block: number) {
  return s.u.map(([a, b], j) => {
    const sq: [number, number] = [a * a - b * b, 2 * a * b];
    const w = (sign: number): [number, number] => [(sq[0] + sign * a) / 2, (sq[1] + sign * b) / 2];
    const [m, p] = [w(-1), w(1)];
    const next = s.u[j + 1];
    const one = (sign: number): [number, number] => (next ? [(s.tau * (a + next[0] + sign)) / 2, (s.tau * (b + next[1])) / 2] : [0, 0]);
    const [lm, lp] = [one(-1), one(1)];
    return {
      act: [minus * m[0] + plus * p[0], minus * m[1] + plus * p[1]] as [number, number],
      leak: (Math.hypot(minus * lm[0] + plus * lp[0], minus * lm[1] + plus * lp[1]) * block) / block ** 2,
      leak2: s.u[j + 2] ? (Math.abs(minus + plus) * s.tau ** 2) / 2 / block ** 2 : 0,
    };
  });
}
/** ‖G − C‖ ⁄ ‖t²‖, where C is c₋t² on the first copy, c₊t² on the last and 0 between; by the power method. */
export function splitError(s: Step, minus: number, plus: number, block: number, rounds = 60): number {
  const D = s.u.length;
  const n = 3 * D;
  type V = { re: Float64Array; im: Float64Array };
  const zero = (): V => ({ re: new Float64Array(n), im: new Float64Array(n) });
  // t sends the first of three axes to the second and the second to the third, times `block`.
  const act = (v: V, back: boolean): V => {
    const out = zero();
    const add = (row: number, col: number, a: number, b: number) => {
      const [r, c, i] = back ? [col, row, -b] : [row, col, b];
      out.re[r] += a * v.re[c] - i * v.im[c];
      out.im[r] += a * v.im[c] + i * v.re[c];
    };
    for (let j = 0; j < D; j++) {
      const [a, b] = s.u[j];
      const sq = [a * a - b * b, 2 * a * b];
      const main = [((minus * (sq[0] - a) + plus * (sq[0] + a)) / 2) - (j === 0 ? minus : j === D - 1 ? plus : 0), (minus * (sq[1] - b) + plus * (sq[1] + b)) / 2];
      add(3 * j + 2, 3 * j, main[0] * block ** 2, main[1] * block ** 2);
      if (j + 1 < D) {
        const [e, f] = s.u[j + 1];
        const l = [(s.tau * (minus * (a + e - 1) + plus * (a + e + 1))) / 2, (s.tau * (minus + plus) * (b + f)) / 2];
        for (let k = 0; k < 2; k++) add(3 * (j + 1) + k + 1, 3 * j + k, l[0] * block, l[1] * block);
      }
      if (j + 2 < D) for (let k = 0; k < 3; k++) add(3 * (j + 2) + k, 3 * j + k, ((minus + plus) * s.tau ** 2) / 2, 0);
    }
    return out;
  };
  let v: V = { re: Float64Array.from({ length: n }, (_, i) => 1 + Math.sin(3 * i)), im: new Float64Array(n) };
  let size = 0;
  for (let r = 0; r < rounds; r++) {
    const l = Math.sqrt(v.re.reduce((t, x, i) => t + x * x + v.im[i] ** 2, 0));
    if (l < 1e-300) return 0;
    v = { re: v.re.map((x) => x / l), im: v.im.map((x) => x / l) };
    const w = act(v, false);
    size = Math.sqrt(w.re.reduce((t, x, i) => t + x * x + w.im[i] ** 2, 0));
    v = act(w, true);
  }
  return size / block ** 2;
}
