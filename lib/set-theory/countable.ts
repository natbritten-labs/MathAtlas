/**
 * Countable sets: the maps behind the "Countable Sets" lesson.
 *
 *  - Cantor's pairing function π(x, y) = (x + y)(x + y + 1)/2 + y, a bijection ℕ × ℕ → ℕ, and its
 *    inverse through the triangular root. Number versions for small inputs (the grid) and BigInt
 *    versions, exact at any size, for numbers the reader types.
 *  - The zigzag ℤ ↔ ℕ: 0, 1, −1, 2, −2, …
 *  - Hilbert's Hotel: each arrival or departure is a map from old rooms to new rooms together with
 *    the rooms the newcomers get. A hotel's state is the list of events so far; who is in room r is
 *    found by running the events backwards.
 *  - The Calkin–Wilf tree (children of a/b are a/(a + b) and (a + b)/b), its breadth-first list,
 *    Newman's successor formula, Stern's diatomic sequence, and the position of any fraction in the
 *    list from its path to the root (Euclid's algorithm by subtraction, run-length coded).
 *  - A list of all of ℚ: 0, then q, −q for each Calkin–Wilf fraction q.
 *
 * ℕ starts at 0 throughout. The Calkin–Wilf list is numbered from 1 (q₁ = 1/1), as in Stern's
 * formula q_n = s(n)/s(n + 1); the signed list of ℚ is numbered from 0 (r₀ = 0).
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

// ---------------------------------------------------------------- pairing

/** The triangular number T(w) = w(w + 1)/2, the count of cells on diagonals 0 … w − 1. */
export function triangular(w: number): number {
  return (w * (w + 1)) / 2;
}

/** Cantor's pairing π(x, y) = T(x + y) + y. Exact while the answer is below 2⁵³. */
export function pair(x: number, y: number): number {
  return triangular(x + y) + y;
}

/** The inverse of `pair` for 0 ≤ n ≤ 2⁵⁰: the pair (x, y) with π(x, y) = n. */
export function unpair(n: number): [number, number] {
  let w = Math.floor((Math.sqrt(8 * n + 1) - 1) / 2);
  // The square root can be off by one for large n; nudge w until T(w) ≤ n < T(w + 1).
  while (triangular(w) > n) w--;
  while (triangular(w + 1) <= n) w++;
  const y = n - triangular(w);
  return [w - y, y];
}

/** ⌊√n⌋ for a non-negative BigInt, by Newton's method from a power of two above the root. */
export function isqrt(n: bigint): bigint {
  if (n < ZERO) throw new RangeError('isqrt of a negative number');
  if (n < TWO) return n;
  let x = ONE << BigInt(Math.ceil(n.toString(2).length / 2));
  let y = (x + n / x) / TWO;
  while (y < x) {
    x = y;
    y = (x + n / x) / TWO;
  }
  return x;
}

/** π(x, y) on BigInt, exact at any size. */
export function pairBig(x: bigint, y: bigint): bigint {
  const w = x + y;
  return (w * (w + ONE)) / TWO + y;
}

/**
 * The inverse of π on BigInt, with the working: w = x + y is the diagonal, the largest w with
 * T(w) ≤ n, found as ⌊(√(8n + 1) − 1)/2⌋; then y = n − T(w) and x = w − y.
 */
export function unpairBig(n: bigint): { x: bigint; y: bigint; w: bigint; t: bigint } {
  if (n < ZERO) throw new RangeError('unpair of a negative number');
  const w = (isqrt(n * BigInt(8) + ONE) - ONE) / TWO;
  const t = (w * (w + ONE)) / TWO;
  const y = n - t;
  return { x: w - y, y, w, t };
}

// ---------------------------------------------------------------- ℤ ↔ ℕ

/** The zigzag ℕ → ℤ: 0, 1, −1, 2, −2, … (odd n ↦ (n + 1)/2, even n ↦ −n/2). */
export function natToInt(n: number): number {
  return n % 2 === 1 ? (n + 1) / 2 : n === 0 ? 0 : -n / 2;
}

/** The inverse zigzag ℤ → ℕ: z > 0 ↦ 2z − 1, z ≤ 0 ↦ −2z. */
export function intToNat(z: number): number {
  return z > 0 ? 2 * z - 1 : z === 0 ? 0 : -2 * z;
}

// ---------------------------------------------------------------- Hilbert's Hotel

export type HotelEvent =
  | { kind: 'one' }
  | { kind: 'k'; k: number }
  | { kind: 'bus' }
  | { kind: 'buses' }
  | { kind: 'oddLeave' };

/** A newcomer's place in the arrival: bus b (from 1; 0 for a single queue), seat s (from 0). */
export interface Seat {
  bus: number;
  seat: number;
}

/** Where an existing guest in room r goes, or null if they leave. */
export function forwardRoom(event: HotelEvent, r: number): number | null {
  switch (event.kind) {
    case 'one':
      return r + 1;
    case 'k':
      return r + event.k;
    case 'bus':
      return 2 * r;
    case 'buses':
      return pair(0, r);
    case 'oddLeave':
      return r % 2 === 1 ? null : r / 2;
  }
}

/** The room a newcomer gets, or null when the event brings nobody (or no such seat). */
export function newcomerRoom(event: HotelEvent, { bus, seat }: Seat): number | null {
  switch (event.kind) {
    case 'one':
      return bus === 0 && seat === 0 ? 0 : null;
    case 'k':
      return bus === 0 && seat < event.k ? seat : null;
    case 'bus':
      return bus === 1 ? 2 * seat + 1 : null;
    case 'buses':
      // Bus 0 is the people already inside; buses 1, 2, 3, … are the newcomers.
      return bus >= 1 ? pair(bus, seat) : null;
    case 'oddLeave':
      return null;
  }
}

/** Who is in room r just after the event: an old guest (from their old room) or a newcomer. */
export function occupantBefore(event: HotelEvent, r: number): { old: number } | { seat: Seat } {
  switch (event.kind) {
    case 'one':
      return r === 0 ? { seat: { bus: 0, seat: 0 } } : { old: r - 1 };
    case 'k':
      return r < event.k ? { seat: { bus: 0, seat: r } } : { old: r - event.k };
    case 'bus':
      return r % 2 === 0 ? { old: r / 2 } : { seat: { bus: 1, seat: (r - 1) / 2 } };
    case 'buses': {
      const [b, s] = unpair(r);
      return b === 0 ? { old: s } : { seat: { bus: b, seat: s } };
    }
    case 'oddLeave':
      return { old: 2 * r };
  }
}

/** A guest: who arrived with event number `arrival` (0 for the opening night), on bus/seat. */
export interface Guest extends Seat {
  arrival: number;
}

/**
 * Who is in room r after the given events, and the rooms they have been in, oldest first (the last
 * entry is r). Every room is always occupied: the function never returns an empty room.
 */
export function occupantTrail(events: readonly HotelEvent[], r: number): { guest: Guest; rooms: number[] } {
  const rooms = [r];
  let room = r;
  for (let k = events.length - 1; k >= 0; k--) {
    const who = occupantBefore(events[k], room);
    if ('seat' in who) return { guest: { arrival: k + 1, ...who.seat }, rooms: rooms.reverse() };
    room = who.old;
    rooms.push(room);
  }
  return { guest: { arrival: 0, bus: 0, seat: room }, rooms: rooms.reverse() };
}

// ---------------------------------------------------------------- Calkin–Wilf

export type Frac = readonly [number, number];

export function cwChildren([a, b]: Frac): [Frac, Frac] {
  return [
    [a, a + b],
    [a + b, b],
  ];
}

/** The first `count` fractions of the Calkin–Wilf tree in breadth-first order, by a queue. */
export function cwBreadthFirst(count: number): Frac[] {
  const out: Frac[] = [];
  if (count <= 0) return out;
  const queue: Frac[] = [[1, 1]];
  let head = 0;
  while (out.length < count) {
    const f = queue[head++];
    out.push(f);
    queue.push(...cwChildren(f));
  }
  return out;
}

/** Newman's successor x ↦ 1/(2⌊x⌋ − x + 1), on a fraction a/b in lowest terms. */
export function newmanNext([a, b]: Frac): Frac {
  const q = Math.floor(a / b);
  return [b, (2 * q + 1) * b - a];
}

/** Stern's diatomic sequence s(0), …, s(n): s(0) = 0, s(1) = 1, s(2k) = s(k), s(2k + 1) = s(k) + s(k + 1). */
export function sternUpTo(n: number): number[] {
  const s = [0, 1];
  for (let i = 2; i <= n; i++) s.push(i % 2 === 0 ? s[i / 2] : s[(i - 1) / 2] + s[(i + 1) / 2]);
  return s.slice(0, Math.max(0, n + 1));
}

/** Steps that go down the tree: `count` left moves (a/b → a/(a + b)) or right moves (→ (a + b)/b). */
interface Run {
  dir: 'L' | 'R';
  count: number;
}

/** Positions are computed exactly for paths up to this length (the position has about 0.3 × depth digits). */
export const EXACT_DEPTH = 4000;

export interface CwLocation {
  /** The path from the root 1/1 down to a/b, run-length coded. */
  runs: Run[];
  /** The number of steps from the root (its level in the tree, the root at 0). */
  depth: number;
  /** Its number in the breadth-first list, from 1; null when depth > EXACT_DEPTH. */
  position: bigint | null;
}

/**
 * Locate a positive fraction a/b (lowest terms) in the Calkin–Wilf tree. Going up, a/b with a < b is
 * the left child of a/(b − a) and with a > b the right child of (a − b)/b: subtracting the smaller
 * from the larger, Euclid's algorithm, until 1/1. Runs of equal steps are taken at once with a
 * division. Returns null unless a, b are positive whole numbers with no common factor.
 */
export function cwLocate(a: number, b: number): CwLocation | null {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < 1 || gcd(a, b) !== 1) return null;
  const up: Run[] = [];
  while (!(a === 1 && b === 1)) {
    if (a > b) {
      // Right child repeatedly; stop at 1/1 when b = 1.
      const k = b === 1 ? a - 1 : Math.floor(a / b);
      up.push({ dir: 'R', count: k });
      a -= k * b;
    } else {
      const k = a === 1 ? b - 1 : Math.floor(b / a);
      up.push({ dir: 'L', count: k });
      b -= k * a;
    }
  }
  const runs = up.reverse();
  const depth = runs.reduce((t, r) => t + r.count, 0);
  let position: bigint | null = null;
  if (depth <= EXACT_DEPTH) {
    position = ONE;
    for (const { dir, count } of runs) {
      const scale = TWO ** BigInt(count);
      position = position * scale + (dir === 'R' ? scale - ONE : ZERO);
    }
  }
  return { runs, depth, position };
}

/** The fraction at place n (from 1) of the breadth-first list, read from the binary digits of n. */
export function cwAt(n: number): Frac {
  let a = 1;
  let b = 1;
  const bits = n.toString(2);
  for (let i = 1; i < bits.length; i++) {
    if (bits[i] === '0') b = a + b;
    else a = a + b;
  }
  return [a, b];
}

/** The first `max` fractions met going up from a/b to the root (a/b first), or [] if not reduced. */
export function cwAncestors(a: number, b: number, max: number): Frac[] {
  if (!cwLocate(a, b)) return [];
  const out: Frac[] = [[a, b]];
  while (out.length < max && !(a === 1 && b === 1)) {
    if (a > b) a -= b;
    else b -= a;
    out.push([a, b]);
  }
  return out;
}

// ---------------------------------------------------------------- all of ℚ

/** The signed list of ℚ: r₀ = 0, r₂ₙ₋₁ = qₙ, r₂ₙ = −qₙ. Returns [numerator, denominator]. */
export function rationalAt(k: number): Frac {
  if (k === 0) return [0, 1];
  const [a, b] = cwAt(Math.ceil(k / 2));
  return [k % 2 === 1 ? a : -a, b];
}

/** The place of p/q (q > 0, lowest terms) in the signed list, or null if it is not computed exactly. */
export function rationalIndex(p: number, q: number): bigint | null {
  if (p === 0) return q === 1 ? ZERO : null;
  const loc = cwLocate(Math.abs(p), q);
  if (!loc || loc.position === null) return null;
  return p > 0 ? TWO * loc.position - ONE : TWO * loc.position;
}

// ---------------------------------------------------------------- the grid of fractions

export interface FractionCell {
  p: number;
  q: number;
  /** Its number in the list of positive rationals (from 0), or null when p/q is not in lowest terms. */
  index: number | null;
}

/**
 * Walk the grid of fractions p/q (p, q ≥ 1) along the diagonals in Cantor's order (cell p/q is the
 * pair (p − 1, q − 1)), numbering the fractions in lowest terms and skipping the rest. Returns the
 * first `steps` cells visited.
 */
export function fractionWalk(steps: number): FractionCell[] {
  const out: FractionCell[] = [];
  let index = 0;
  for (let n = 0; n < steps; n++) {
    const [x, y] = unpair(n);
    const p = x + 1;
    const q = y + 1;
    out.push({ p, q, index: gcd(p, q) === 1 ? index++ : null });
  }
  return out;
}
