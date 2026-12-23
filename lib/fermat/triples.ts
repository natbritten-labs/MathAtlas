/**
 * xⁿ + yⁿ against zⁿ: Pythagorean triples from Euclid's formula, a scan of every pair up to a bound
 * for hits and near misses, and an exact comparison that shows what a calculator's rounding hides.
 */
import { TWO, ZERO, abs, gcdNumber } from '@/lib/abc/bigint';
import { iroot } from './root';

export interface Triple {
  a: number;
  b: number;
  c: number;
}

/** Euclid's formula (m² − n², 2mn, m² + n²) for m > n ≥ 1, with whether the triple is primitive. */
export function euclid(m: number, n: number): Triple & { primitive: boolean } {
  return { a: m * m - n * n, b: 2 * m * n, c: m * m + n * n, primitive: gcdNumber(m, n) === 1 && (m - n) % 2 === 1 };
}

/** Every primitive triple with hypotenuse at most `limit`, in order of hypotenuse, legs sorted. */
export function primitiveTriples(limit: number): Triple[] {
  const out: Triple[] = [];
  for (let m = 2; m * m + 1 <= limit; m++)
    for (let n = 1; n < m && m * m + n * n <= limit; n++) {
      const t = euclid(m, n);
      if (t.primitive) out.push({ a: Math.min(t.a, t.b), b: Math.max(t.a, t.b), c: t.c });
    }
  return out.sort((s, t) => s.c - t.c || s.a - t.a);
}

export interface NearMiss {
  x: number;
  y: number;
  z: number;
  /** xⁿ + yⁿ − zⁿ, exactly. */
  diff: bigint;
  /** (xⁿ + yⁿ)^(1/n) − z. */
  offset: number;
}

export interface PowerScan {
  n: number;
  N: number;
  pairs: number;
  /** offsets[(x − 1)·N + (y − 1)]: distance of the root from the nearest whole number, for x ≤ y and its mirror. */
  offsets: Float32Array;
  hits: NearMiss[];
  /** The closest pairs whose nearest whole number is larger than y, so that x really contributes. */
  misses: NearMiss[];
}

export function exactDiff(x: number, y: number, z: number, n: number): bigint {
  const e = BigInt(n);
  return BigInt(x) ** e + BigInt(y) ** e - BigInt(z) ** e;
}

/** Try every pair 1 ≤ x ≤ y ≤ N. Floating point only picks candidates; hits are decided exactly. */
export function scanPowers(n: number, N: number, keep = 6): PowerScan {
  const offsets = new Float32Array(N * N);
  const hits: NearMiss[] = [];
  const misses: { x: number; y: number; z: number; offset: number }[] = [];
  let worst = Infinity;
  let pairs = 0;
  for (let y = 1; y <= N; y++) {
    for (let x = 1; x <= y; x++) {
      pairs++;
      const root = y * (1 + (x / y) ** n) ** (1 / n);
      const z = Math.round(root);
      const offset = root - z;
      offsets[(x - 1) * N + y - 1] = offsets[(y - 1) * N + x - 1] = offset;
      if (z <= y) continue;
      if (Math.abs(offset) < 1e-7) {
        const diff = exactDiff(x, y, z, n);
        if (diff === ZERO) {
          hits.push({ x, y, z, diff, offset: 0 });
          continue;
        }
      }
      if (Math.abs(offset) < worst) {
        misses.push({ x, y, z, offset });
        misses.sort((s, t) => Math.abs(s.offset) - Math.abs(t.offset));
        if (misses.length > keep) misses.pop();
        if (misses.length === keep) worst = Math.abs(misses[keep - 1].offset);
      }
    }
  }
  return { n, N, pairs, offsets, hits, misses: misses.map((m) => ({ ...m, diff: exactDiff(m.x, m.y, m.z, n) })) };
}

export interface Comparison {
  left: bigint;
  right: bigint;
  diff: bigint;
  /** What a display of `digits` significant digits shows for (xⁿ + yⁿ)^(1/n). */
  display: string;
  /** The same root to 12 more digits. */
  precise: string;
  fooled: boolean;
  /** The smallest modulus at which the two sides leave different remainders, with both remainders. */
  modulus: { m: number; left: number; right: number } | null;
}

/** s^(1/n) rounded to `digits` significant digits, trailing zeros dropped, computed in whole numbers. */
export function rootToDigits(s: bigint, n: number, digits: number): string {
  if (s <= ZERO) return '0';
  const whole = iroot(s, n).toString().length;
  const places = Math.max(0, digits - whole);
  const ten = BigInt(10);
  // One guard digit, then round half up.
  const scaled = iroot(s * ten ** BigInt(n * (places + 1)), n);
  let rounded = (scaled + BigInt(5)) / ten;
  if (whole > digits) {
    const unit = ten ** BigInt(whole - digits);
    rounded = ((rounded + unit / TWO) / unit) * unit;
  }
  const text = rounded.toString().padStart(places + 1, '0');
  if (places === 0) return text;
  return `${text.slice(0, -places)}.${text.slice(-places)}`.replace(/\.?0+$/, '');
}

export function compareSides(x: bigint, y: bigint, z: bigint, n: number, digits: number): Comparison {
  const e = BigInt(n);
  const left = x ** e + y ** e;
  const right = z ** e;
  const diff = left - right;
  let modulus: Comparison['modulus'] = null;
  if (diff !== ZERO) {
    for (let m = 2; m <= 1000 && !modulus; m++) {
      const M = BigInt(m);
      if (abs(diff) % M !== ZERO) modulus = { m, left: Number(left % M), right: Number(right % M) };
    }
  }
  const display = rootToDigits(left, n, digits);
  return { left, right, diff, display, precise: rootToDigits(left, n, digits + 12), fooled: diff !== ZERO && display === z.toString(), modulus };
}

/** How many leading digits two positive whole numbers of the same length share. */
export function sharedDigits(a: bigint, b: bigint): number {
  const s = a.toString();
  const t = b.toString();
  if (s.length !== t.length) return 0;
  let k = 0;
  while (k < s.length && s[k] === t[k]) k++;
  return k;
}

