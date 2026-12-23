/**
 * Perfect powers and powerful numbers that sit close together.
 *
 * - Catalan (1844): 8 and 9 are the only consecutive perfect powers. Proved by Preda Mihăilescu
 *   (2002, published 2004).
 * - Pillai (1931): for each k ≥ 1, x^p − y^q = k has only finitely many solutions (p, q ≥ 2).
 *   No proof is known without abc for any k ≥ 2; it follows from abc.
 * - Hall (1971): x³ − y² ≠ 0 forces |x³ − y²| ≫ x^(1/2 − ε) (the weak form, as now stated). It
 *   follows from abc; Hall's original version without the ε is believed false.
 * - Erdős (1976): no three consecutive powerful numbers. abc implies there are only finitely many.
 */
import { ONE, TWO, ZERO, abs, iroot, ln } from './bigint';
import { perfectPowerTable, type PowerEntry } from './fermat';

export { perfectPowerTable, type PowerEntry };

/** Pairs of perfect powers (u, u + k) with u + k ≤ N, for each gap k from 1 to maxGap. */
export function powerGaps(N: number, maxGap = 100): Map<number, [PowerEntry, PowerEntry][]> {
  const table = perfectPowerTable(N).filter((p) => p.value > 1);
  const lookup = new Map(table.map((p) => [p.value, p]));
  const out = new Map<number, [PowerEntry, PowerEntry][]>();
  for (let k = 1; k <= maxGap; k++) out.set(k, []);
  for (const u of table) {
    for (let k = 1; k <= maxGap; k++) {
      const v = lookup.get(u.value + k);
      if (v) out.get(k)!.push([u, v]);
    }
  }
  return out;
}

// ————— Hall's conjecture —————

export interface HallPair {
  x: bigint;
  y: bigint;
  /** x³ − y² (non-zero). */
  k: bigint;
  /** √x / |k|: Hall's conjecture says this is at most x^ε for large x. */
  ratio: number;
}

export function hallPair(x: bigint, y: bigint): HallPair {
  const k = x ** BigInt(3) - y * y;
  return { x, y, k, ratio: k === ZERO ? Infinity : Math.exp(0.5 * ln(x) - ln(abs(k))) };
}

/**
 * For each x in [from, to), the y nearest √(x³), keeping the pairs with ratio √x/|x³ − y²| at least
 * `minRatio`. Perfect squares x (where x³ is a square) are skipped. Safe for x below about 10^9.
 */
export function hallSearch(from: number, to: number, minRatio = 1): HallPair[] {
  const out: HallPair[] = [];
  const start = Math.max(2, Math.floor(from));
  for (let xn = start; xn < to; xn++) {
    const x = BigInt(xn);
    const x3 = x * x * x;
    let y = BigInt(Math.round(Math.sqrt(xn) * xn));
    // Correct the floating estimate to the true nearest integer.
    while (y * y > x3) y -= ONE;
    while ((y + ONE) * (y + ONE) <= x3) y += ONE;
    const below = x3 - y * y; // ≥ 0
    const above = (y + ONE) * (y + ONE) - x3; // > 0
    if (below === ZERO) continue; // x is a perfect square
    const nearest = below <= above ? y : y + ONE;
    const p = hallPair(x, nearest);
    if (p.ratio >= minRatio) out.push(p);
  }
  return out;
}

/**
 * Noam Elkies’s record, found with his lattice-reduction method (“Rational points near
 * curves and small nonzero |x³ − y²| via lattice reduction”, ANTS IV, 2000): x³ − y² = 1641843
 * with x = 5853886516781223, about 46.6 times √x smaller than |x³ − y²| would allow. Checked exactly
 * in __tests__/abc/powers.test.ts.
 */
export const ELKIES_HALL = {
  x: '5853886516781223',
  y: '447884928428402042307918',
  k: '1641843',
} as const;

// ————— Consecutive powerful numbers —————

/** The first `count` solutions (x, y) of x² − d·y² = 1 after (1, 0), from the fundamental one by (x + y√d)^k. */
export function pellSolutions(d: number, fundamental: [number, number], count: number): [bigint, bigint][] {
  const D = BigInt(d);
  const [x1, y1] = [BigInt(fundamental[0]), BigInt(fundamental[1])];
  const out: [bigint, bigint][] = [];
  let x = x1;
  let y = y1;
  for (let i = 0; i < Math.max(0, Math.min(200, Math.floor(count))); i++) {
    out.push([x, y]);
    [x, y] = [x * x1 + D * y * y1, x * y1 + y * x1];
  }
  return out;
}

/** n is powerful when p | n implies p² | n. BigInt version by trial division up to the cube root, then checking the rest is a square. */
export function isPowerfulBig(n: bigint): boolean {
  if (n < ONE) return false;
  if (n === ONE) return true;
  let m = n;
  // Any powerful m with no prime factor below m^(1/3) is a perfect square, so trial division to the cube root suffices.
  for (let p = TWO; p * p * p <= m; p += p === TWO ? ONE : TWO) {
    if (m % p === ZERO) {
      let e = 0;
      while (m % p === ZERO) {
        m /= p;
        e++;
      }
      if (e === 1) return false;
    }
  }
  if (m === ONE) return true;
  const r = iroot(m, 2);
  return r * r === m;
}

/** The pair (8y², x²) from a solution of x² − 8y² = 1: two consecutive powerful numbers. */
export function pellPowerfulPair([x, y]: [bigint, bigint]): [bigint, bigint] {
  return [BigInt(8) * y * y, x * x];
}
