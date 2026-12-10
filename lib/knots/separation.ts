/**
 * How well invariants separate the knots in the table, and how fast the table grows.
 *
 * An invariant is a function from knots to comparable keys. Combining several means comparing the
 * tuple of their keys, so two knots stay together only if every chosen invariant agrees on them.
 * Every key here is taken up to mirror image, because the table lists one knot of each mirror pair.
 */
import { type Diagram } from './diagram';
import { alexanderPolynomial, determinantOf } from './alexander';
import { jones } from './bracket';
import { homfly } from './homfly';
import { type Laurent, type Laurent2, format, format2, l2, substitutePower, terms2 } from './poly';
import { signature } from './signature';
import { type KnotRecord, diagramOf } from './table';

/** Keys of the invariants computed from a diagram, each up to mirror image. */
export interface ComputedKeys {
  determinant: string;
  signature: string;
  alexander: string;
  jones: string;
  homfly: string;
}

const smaller = (a: string, b: string) => (a < b ? a : b);

/** The Jones polynomial up to mirror image (t ↔ t⁻¹). */
export const jonesKey = (p: Laurent) => smaller(format(p), format(substitutePower(p, -1)));

/**
 * The HOMFLY-PT polynomial up to mirror image. With KnotInfo's skein relation the mirror image has
 * P(v⁻¹, −z); a knot has only even powers of z, so this is P(v⁻¹, z) for knots.
 */
export function homflyKey(p: Laurent2): string {
  const m = l2(terms2(p).map(([v, z, c]) => [-v, z, z % 2 === 0 ? c : -c]));
  return smaller(format2(p, ['v', 'z']), format2(m, ['v', 'z']));
}

/** Computes the diagram invariants of a knot. HOMFLY-PT is the slow one (a few ms at 12 crossings). */
export function computeKeys(d: Diagram): ComputedKeys {
  const delta = alexanderPolynomial(d);
  return {
    determinant: String(determinantOf(delta)),
    signature: String(Math.abs(signature(d))),
    alexander: delta.join(','),
    jones: jonesKey(jones(d)),
    homfly: homflyKey(homfly(d)),
  };
}

export const computeKeysOf = (k: KnotRecord) => computeKeys(diagramOf(k));

/** Keys of the invariants read from KnotInfo, up to mirror image. */
export const tableKeys = (k: KnotRecord) => ({
  genus: String(k.genus),
  tau: String(Math.abs(k.tau)),
  rasmussen: String(Math.abs(k.rasmussen)),
  volume: k.volume.toFixed(8),
});

export interface Partition<T> {
  /** Classes of items that every chosen invariant fails to tell apart, largest first. */
  classes: T[][];
  /** Items alone in their class: identified by the chosen invariants among the items. */
  pinned: number;
}

/** Splits items into classes by the tuple of keys. With no keys, everything is one class. */
export function partition<T>(items: readonly T[], keys: readonly ((t: T) => string)[]): Partition<T> {
  const m = new Map<string, T[]>();
  for (const t of items) {
    const k = keys.map((f) => f(t)).join('|');
    const g = m.get(k);
    if (g) g.push(t);
    else m.set(k, [t]);
  }
  const classes = [...m.values()].sort((a, b) => b.length - a.length);
  return { classes, pinned: classes.filter((g) => g.length === 1).length };
}

/** Number of unordered pairs of items that the keys tell apart. */
export function separatedPairs<T>(p: Partition<T>): number {
  const n = p.classes.reduce((s, g) => s + g.length, 0);
  return (n * (n - 1)) / 2 - p.classes.reduce((s, g) => s + (g.length * (g.length - 1)) / 2, 0);
}

/**
 * Least-squares line through (n, log₁₀ count) for the points with lo ≤ n ≤ hi. Returns the slope,
 * intercept, the growth factor per crossing (10^slope) and a predictor.
 */
export function logLinearFit(points: readonly (readonly [number, number])[], lo: number, hi: number) {
  const use = points.filter(([n]) => n >= lo && n <= hi);
  if (use.length < 2) throw new Error('A fit needs at least two points.');
  const xs = use.map(([n]) => n);
  const ys = use.map(([, c]) => Math.log10(c));
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length;
  const my = ys.reduce((s, v) => s + v, 0) / ys.length;
  let sxy = 0;
  let sxx = 0;
  xs.forEach((x, i) => {
    sxy += (x - mx) * (ys[i] - my);
    sxx += (x - mx) ** 2;
  });
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  return { slope, intercept, factor: 10 ** slope, predict: (n: number) => 10 ** (intercept + slope * n) };
}
