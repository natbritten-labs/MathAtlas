/**
 * Quotients: gluing a set by an equivalence relation, for the Equivalence Relations lesson.
 *
 * Four families of examples, all exact (ordinary JavaScript integers, small enough to stay exact):
 *  - partitions of a small set as block labels, normalised to restricted growth strings so they match
 *    `allPartitions` in relations.ts, and the three stages of the equivalence closure;
 *  - congruence mod n: classes on a window of integers, the addition and multiplication tables of ℤ/nℤ,
 *    and the check that an operation on representatives lands in the class the table predicts;
 *  - the integers as pairs of naturals, (a, b) standing for a − b, equal when a + d = b + c;
 *  - the rationals as pairs of integers, (p, q) standing for p/q with q ≠ 0, equal when pq′ = p′q;
 *    and the mediant (a + c)/(b + d), an operation on pairs that is not well defined on fractions.
 * Minus signs in formatted output are the real minus sign, U+2212.
 */
import {
  equivalenceClasses,
  reflexiveClosure,
  symmetricClosure,
  transitiveClosure,
  type Relation,
} from './relations';

const MINUS = '−';

/** An integer written with a real minus sign. */
export const signed = (x: number): string => (x < 0 ? `${MINUS}${-x}` : String(x));

// ---------------------------------------------------------------------------------------------
// Partitions as block labels

/**
 * Renumbers block labels in order of first appearance, so the first element is in block 0 and each
 * new block gets the next number: the restricted growth string of the partition. Two label arrays
 * describe the same partition exactly when their normal forms agree.
 */
export function normaliseLabels(labels: readonly number[]): number[] {
  const rename = new Map<number, number>();
  return labels.map((l) => {
    if (!rename.has(l)) rename.set(l, rename.size);
    return rename.get(l)!;
  });
}

/** Moves element i into block `block` (a label in use, or any new number for a block of its own). */
export function moveToBlock(labels: readonly number[], i: number, block: number): number[] {
  const next = labels.slice();
  next[i] = block;
  return normaliseLabels(next);
}

/** The block labels (a restricted growth string) of an equivalence relation, or null if r is not one. */
export function labelsOfRelation(r: Relation): number[] | null {
  const classes = equivalenceClasses(r);
  if (!classes) return null;
  const labels = new Array<number>(r.length).fill(0);
  classes.forEach((cls, k) => cls.forEach((x) => (labels[x] = k)));
  return labels;
}

/**
 * The equivalence closure built in three visible stages: add the loops (reflexive), then the mirror
 * pairs (symmetric), then whatever transitivity forces (Warshall). The last stage is the smallest
 * equivalence relation containing r.
 */
export function closureStages(r: Relation): { reflexive: boolean[][]; symmetric: boolean[][]; transitive: boolean[][] } {
  const reflexive = reflexiveClosure(r);
  const symmetric = symmetricClosure(reflexive);
  return { reflexive, symmetric, transitive: transitiveClosure(symmetric) };
}

// ---------------------------------------------------------------------------------------------
// Congruence mod n

/** The remainder of a on division by n, always in {0, …, n − 1} (also for negative a). */
export function mod(a: number, n: number): number {
  if (!Number.isInteger(n) || n < 1) throw new RangeError('the modulus must be a positive integer');
  return ((a % n) + n) % n;
}

/** The members of the class [a] mod n among the integers lo, …, hi, in increasing order. */
export function classOf(a: number, n: number, lo: number, hi: number): number[] {
  const out: number[] = [];
  const start = lo + mod(a - lo, n);
  for (let x = start; x <= hi; x += n) out.push(x);
  return out;
}

/** The classes mod n of the integers lo, …, hi: entry r lists the members congruent to r. */
export function residueClasses(n: number, lo: number, hi: number): number[][] {
  return Array.from({ length: n }, (_, r) => classOf(r, n, lo, hi));
}

/**
 * The class [a] mod n written out as "{…, −7, 5, 17, …}", showing at most `maxShown` members of the
 * window lo…hi centred on a (a is clamped into the window). The dots always appear: the class is infinite.
 */
export function formatClass(a: number, n: number, lo: number, hi: number, maxShown = 7): string {
  const members = classOf(a, n, lo, hi);
  if (members.length === 0) return '{…}';
  let at = members.findIndex((x) => x >= a);
  if (at < 0) at = members.length - 1;
  const half = Math.floor(maxShown / 2);
  const start = Math.max(0, Math.min(at - half, members.length - maxShown));
  const shown = members.slice(start, start + maxShown);
  return `{…, ${shown.map(signed).join(', ')}, …}`;
}

export type ModOp = 'add' | 'mul';

/** x + y or x × y as ordinary integers. */
const applyOp = (op: ModOp, x: number, y: number): number => (op === 'add' ? x + y : x * y);

/** The table of ℤ/nℤ: entry [a][b] is the class of a + b (or a × b) for a, b in {0, …, n − 1}. */
export function operationTable(n: number, op: ModOp): number[][] {
  return Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => mod(applyOp(op, a, b), n)));
}

/**
 * Well-definedness in one instance: compute with representatives x and y themselves, reduce mod n,
 * and compare with the table entry for their classes. `agrees` is always true for + and ×; that is the
 * theorem the demo lets the reader test.
 */
export function representativeCheck(op: ModOp, x: number, y: number, n: number): { raw: number; cls: number; tableCls: number; agrees: boolean } {
  const raw = applyOp(op, x, y);
  const cls = mod(raw, n);
  const tableCls = mod(applyOp(op, mod(x, n), mod(y, n)), n);
  return { raw, cls, tableCls, agrees: cls === tableCls };
}

/** The greatest common divisor of |a| and |b| (gcd(0, 0) = 0). */
export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** The inverse of the class a mod n (the b with ab ≡ 1), or null when gcd(a, n) ≠ 1. Mod 1 there is none. */
export function inverseMod(a: number, n: number): number | null {
  if (n === 1) return null;
  const r = mod(a, n);
  for (let b = 1; b < n; b++) if ((r * b) % n === 1) return b;
  return null;
}

/** The first pair of non-zero classes a ≤ b with a × b ≡ 0 mod n (zero divisors), or null if there is none. */
export function zeroDivisorPair(n: number): [number, number] | null {
  for (let a = 1; a < n; a++) for (let b = a; b < n; b++) if ((a * b) % n === 0) return [a, b];
  return null;
}

// ---------------------------------------------------------------------------------------------
// The integers from pairs of naturals: (a, b) stands for a − b

export type Pair = readonly [number, number];

/** The integer the pair (a, b) of naturals stands for. */
export const intValue = ([a, b]: Pair): number => a - b;

/** The canonical representative of the class of (a, b): subtract the smaller from both, so one entry is 0. */
export function intCanonical([a, b]: Pair): [number, number] {
  const m = Math.min(a, b);
  return [a - m, b - m];
}

/** (a, b) ~ (c, d) when a + d = b + c, which says a − b = c − d without using subtraction. */
export const intEqual = ([a, b]: Pair, [c, d]: Pair): boolean => a + d === b + c;

/** (a, b) + (c, d) = (a + c, b + d). */
export const intAdd = ([a, b]: Pair, [c, d]: Pair): [number, number] => [a + c, b + d];

/** (a, b) × (c, d) = (ac + bd, ad + bc), from (a − b)(c − d) = (ac + bd) − (ad + bc). */
export const intMul = ([a, b]: Pair, [c, d]: Pair): [number, number] => [a * c + b * d, a * d + b * c];

/** The pairs (a, b) with 0 ≤ a, b ≤ max and a − b = c: one class seen on a finite piece of the lattice. */
export function diagonalPoints(c: number, max: number): [number, number][] {
  const out: [number, number][] = [];
  for (let b = 0; b <= max; b++) if (b + c >= 0 && b + c <= max) out.push([b + c, b]);
  return out;
}

// ---------------------------------------------------------------------------------------------
// The rationals from pairs of integers: (p, q) stands for p/q, q ≠ 0

/** The canonical representative of p/q: lowest terms with a positive denominator. Null when q = 0. */
export function ratCanonical([p, q]: Pair): [number, number] | null {
  if (q === 0) return null;
  const g = gcd(p, q);
  const s = q < 0 ? -1 : 1;
  return [(s * p) / g || 0, (s * q) / g];
}

/** (p, q) ~ (p′, q′) when pq′ = p′q, for non-zero denominators. Pairs with q = 0 are not fractions. */
export function ratEqual([p, q]: Pair, [p2, q2]: Pair): boolean {
  if (q === 0 || q2 === 0) return false;
  return p * q2 === p2 * q;
}

/** p/q + r/s = (ps + rq)/(qs), on pairs. */
export const ratAdd = ([p, q]: Pair, [r, s]: Pair): [number, number] => [p * s + r * q, q * s];

/** p/q × r/s = (pr)/(qs), on pairs. */
export const ratMul = ([p, q]: Pair, [r, s]: Pair): [number, number] => [p * r, q * s];

/** A fraction in lowest terms, "2/3", "−1/2", "3" or "0"; "—" when the denominator is 0. */
export function formatRat(x: Pair): string {
  const c = ratCanonical(x);
  if (!c) return '—';
  return c[1] === 1 ? signed(c[0]) : `${signed(c[0])}/${c[1]}`;
}

/** The lattice points k·(p, q) (k ≠ 0) inside [−range, range]², on the line through the origin and (p, q). */
export function ratLinePoints(x: Pair, range: number): [number, number][] {
  const c = ratCanonical(x);
  if (!c) return [];
  const out: [number, number][] = [];
  const kMax = Math.floor(range / Math.max(Math.abs(c[0]), Math.abs(c[1]), 1));
  for (let k = -kMax; k <= kMax; k++) if (k !== 0) out.push([k * c[0] || 0, k * c[1] || 0]);
  return out;
}

/** The mediant (p + r)/(q + s) of the pairs (p, q) and (r, s): “adding tops and bottoms”. */
export const mediant = ([p, q]: Pair, [r, s]: Pair): [number, number] => [p + r, q + s];

/**
 * Proof that the mediant is not an operation on fractions: a second name x′ = (kp, kq) for the same
 * fraction x, with mediant(x, y) ≠ mediant(x′, y). Positive denominators only (so q + s ≠ 0). The
 * mediants of x and kx with y agree only when x = y, so the witness is null exactly then; the
 * smallest k ≥ 2 that breaks it is returned (k = 2 always does when x ≠ y).
 */
export function mediantWitness(x: Pair, y: Pair): { scaled: [number, number]; k: number; first: [number, number]; second: [number, number] } | null {
  if (x[1] <= 0 || y[1] <= 0) return null;
  if (ratEqual(x, y)) return null;
  for (let k = 2; k <= 10; k++) {
    const scaled: [number, number] = [k * x[0], k * x[1]];
    const first = mediant(x, y);
    const second = mediant(scaled, y);
    if (!ratEqual(first, second)) return { scaled, k, first, second };
  }
  return null;
}
