/**
 * Lattice basis reduction in exact whole numbers (the LLL algorithm of Lenstra, Lenstra and Lovász, 1982, in
 * de Weger's integral form), and a hunt for integer relations built on it.
 *
 * Two different answers come out of the hunt. A short vector is only a suspect: its sum is small, which is not
 * the same as zero. The bound is a theorem: no vector of a lattice is shorter than the shortest Gram–Schmidt
 * vector of a basis, so no relation smaller than that exists.
 */
import { type Ball, type CBall, type Reals, sizeInBits } from './ball';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B2 = BigInt(2);
const B3 = BigInt(3);
const B4 = BigInt(4);

export interface Reduced {
  basis: bigint[][];
  /** Squared lengths of the Gram–Schmidt vectors are d[i+1] / d[i]. */
  d: bigint[];
  swaps: number;
}

const dot = (a: readonly bigint[], b: readonly bigint[]): bigint => a.reduce((s, x, i) => s + x * b[i], B0);
/** Nearest whole number to a / b, for b > 0. */
const nearest = (a: bigint, b: bigint): bigint => {
  const t = B2 * a + b;
  const q = t / (B2 * b);
  return t < B0 && t % (B2 * b) ? q - B1 : q;
};

/** Reduce linearly independent rows. */
export function lll(rows: readonly (readonly bigint[])[], onSwap?: (basis: bigint[][]) => void): Reduced {
  const b = rows.map((r) => r.slice());
  const n = b.length;
  // d[0] = 1 and d[i+1] = det of the Gram matrix of the first i+1 rows; l[i][j] = d[j+1] μ_ij.
  const d: bigint[] = [B1];
  const l: bigint[][] = b.map(() => Array<bigint>(n).fill(B0));
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) {
      let u = dot(b[i], b[j]);
      for (let k = 0; k < j; k++) u = (d[k + 1] * u - l[i][k] * l[j][k]) / d[k];
      if (j < i) l[i][j] = u;
      else {
        if (u <= B0) throw new Error('The rows are linearly dependent');
        d[i + 1] = u;
      }
    }
  const shrink = (k: number, j: number) => {
    const q = nearest(l[k][j], d[j + 1]);
    if (!q) return;
    for (let c = 0; c < b[k].length; c++) b[k][c] -= q * b[j][c];
    for (let c = 0; c < j; c++) l[k][c] -= q * l[j][c];
    l[k][j] -= q * d[j + 1];
  };
  let swaps = 0;
  let k = 1;
  while (k < n) {
    shrink(k, k - 1);
    // Lovász's condition with the constant 3/4.
    if (B4 * (d[k + 1] * d[k - 1] + l[k][k - 1] ** B2) < B3 * d[k] * d[k]) {
      [b[k], b[k - 1]] = [b[k - 1], b[k]];
      for (let j = 0; j < k - 1; j++) [l[k][j], l[k - 1][j]] = [l[k - 1][j], l[k][j]];
      const m = l[k][k - 1];
      const e = (d[k - 1] * d[k + 1] + m * m) / d[k];
      for (let i = k + 1; i < n; i++) {
        const t = l[i][k];
        l[i][k] = (d[k + 1] * l[i][k - 1] - m * t) / d[k];
        l[i][k - 1] = (e * t + m * l[i][k]) / d[k + 1];
      }
      d[k] = e;
      swaps++;
      onSwap?.(b.map((r) => r.slice()));
      k = Math.max(1, k - 1);
    } else {
      for (let j = k - 2; j >= 0; j--) shrink(k, j);
      k++;
    }
  }
  return { basis: b, d, swaps };
}

/** The whole-number part of the square root of a / b. */
function rootOfRatio(a: bigint, b: bigint): bigint {
  const n = a / b;
  if (n < B2) return n;
  let x = B1 << BigInt((sizeInBits(n) + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> B1;
    if (y >= x) return x;
    x = y;
  }
}

export interface Hunt {
  /** The best suspect: whole numbers whose combination is as small as the method could make it. */
  relation: bigint[];
  /** Every reduced row's coefficients, shortest first. */
  rows: bigint[][];
  /** Proven: any true relation has length √(m₁² + … + mₙ²) at least this. */
  atLeast: bigint;
  /** Digits of the inputs that were used. */
  digits: number;
}

/**
 * Look for whole numbers m with m₁x₁ + … + mₙxₙ = 0. `digits` says how many decimals to use; the balls must be
 * at least that good.
 */
export function huntRelation(R: Reals, xs: readonly CBall[], digits: number): Hunt {
  const n = xs.length;
  const S = BigInt(Math.min(R.bits, Math.ceil(digits * 3.3219281)));
  const down = R.P - S;
  const cut = (a: Ball) => (down > B0 ? (a.m + (B1 << (down - B1))) >> down : a.m);
  const real = xs.every((x) => x.im.m === B0 && x.im.r === B0);
  const rows = xs.map((x, i) => [
    ...Array.from({ length: n }, (_, j) => (i === j ? B1 : B0)),
    cut(x.re),
    ...(real ? [] : [cut(x.im)]),
  ]);
  // Each entry is within `off` of the exact scaled number.
  const off = xs.reduce((a, x) => [a, x.re.r, x.im.r].reduce((p, q) => (q > p ? q : p)), B0);
  const slip = (down > B0 ? off >> down : off) + B1;
  const { basis, d } = lll(rows);
  // A true relation m gives a lattice vector of squared length at most |m|²(1 + columns · n · slip²).
  const loss = B1 + BigInt((real ? 1 : 2) * n) * slip * slip;
  let least: bigint | null = null;
  for (let i = 0; i < n; i++) {
    const v = rootOfRatio(d[i + 1], d[i] * loss);
    if (least === null || v < least) least = v;
  }
  const parts = basis.map((r) => r.slice(0, n)).filter((r) => r.some((v) => v));
  const size = (r: readonly bigint[]) => dot(r, r);
  const order = basis.map((r) => ({ r: r.slice(0, n), s: size(r) })).sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
  const relation = signed(order[0]?.r ?? parts[0]);
  return { relation, rows: order.map((o) => signed(o.r)), atLeast: least ?? B0, digits };
}
const signed = (r: readonly bigint[]): bigint[] => {
  const last = [...r].reverse().find((v) => v !== B0) ?? B1;
  return last < B0 ? r.map((v) => -v) : r.slice();
};

/** The combination Σ mᵢxᵢ as a ball. */
export function combine(R: Reals, m: readonly bigint[], xs: readonly CBall[]): CBall {
  const zero = { m: B0, r: B0 };
  return m.reduce<CBall>((s, k, i) => ({ re: R.add(s.re, R.scale(xs[i].re, k)), im: R.add(s.im, R.scale(xs[i].im, k)) }), { re: zero, im: zero });
}
