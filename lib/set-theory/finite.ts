/**
 * Finite sets as bitmasks, for the Set Theory demos.
 *
 * A set of elements drawn from a universe {0, 1, …, n − 1} is stored as a number whose bit i is set
 * when i is a member: {0, 2, 3} is 0b1101 = 13. That makes union OR, intersection AND, difference
 * AND NOT, and lets a demo list all 2ⁿ subsets by counting from 0 to 2ⁿ − 1. Universes are kept to
 * at most 30 elements so every mask is a small non-negative integer (bitwise operators in JavaScript
 * work on 32-bit signed integers).
 */

export type Mask = number;

/** The largest universe a mask can describe. */
const MAX_UNIVERSE = 30;

function checkSize(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > MAX_UNIVERSE) throw new RangeError(`universe size must be 0…${MAX_UNIVERSE}`);
}

/** The whole universe {0, …, n − 1}. */
export function fullMask(n: number): Mask {
  checkSize(n);
  return n === 0 ? 0 : n === 30 ? 0x3fffffff : (1 << n) - 1;
}

/** The mask with exactly the given members (duplicates and order do not matter). */
export function fromMembers(members: readonly number[]): Mask {
  let m = 0;
  for (const x of members) {
    if (!Number.isInteger(x) || x < 0 || x >= MAX_UNIVERSE) throw new RangeError(`element ${x} is outside 0…${MAX_UNIVERSE - 1}`);
    m |= 1 << x;
  }
  return m;
}

/** The members of a set, in increasing order. */
export function members(m: Mask): number[] {
  const out: number[] = [];
  for (let i = 0; i < MAX_UNIVERSE && 1 << i <= m; i++) if (m & (1 << i)) out.push(i);
  return out;
}

export function has(m: Mask, x: number): boolean {
  return x >= 0 && x < MAX_UNIVERSE && (m & (1 << x)) !== 0;
}

/** Number of members. */
export function size(m: Mask): number {
  let c = 0;
  let x = m;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

export const union = (a: Mask, b: Mask): Mask => a | b;
export const intersection = (a: Mask, b: Mask): Mask => a & b;
export const difference = (a: Mask, b: Mask): Mask => a & ~b;
export const symmetricDifference = (a: Mask, b: Mask): Mask => a ^ b;
/** Complement inside the universe {0, …, n − 1}. */
export const complement = (a: Mask, n: number): Mask => fullMask(n) & ~a;
export const isSubset = (a: Mask, b: Mask): boolean => (a & ~b) === 0;
export const isProperSubset = (a: Mask, b: Mask): boolean => a !== b && isSubset(a, b);

/** Every subset of {0, …, n − 1}, ordered by size and then by mask (n ≤ 20 to stay small). */
export function allSubsets(n: number): Mask[] {
  checkSize(n);
  if (n > 20) throw new RangeError('allSubsets is limited to n ≤ 20');
  const out: Mask[] = [];
  for (let m = 0; m < 1 << n; m++) out.push(m);
  return out.sort((a, b) => size(a) - size(b) || a - b);
}

/** The subsets of a given set (the power set of `m`), ordered by size and then by mask. */
export function subsetsOf(m: Mask): Mask[] {
  const out: Mask[] = [];
  // Standard trick: s runs through the submasks of m in decreasing order.
  let s = m;
  for (;;) {
    out.push(s);
    if (s === 0) break;
    s = (s - 1) & m;
  }
  return out.sort((a, b) => size(a) - size(b) || a - b);
}

/**
 * Write a set the way it is written on paper: "{a, c, d}", "∅" for the empty set. `names` gives the
 * name of each element (default: the numbers themselves).
 */
export function formatSet(m: Mask, names?: readonly string[]): string {
  const xs = members(m);
  if (xs.length === 0) return '∅';
  return `{${xs.map((x) => names?.[x] ?? String(x)).join(', ')}}`;
}

/** The mask as a bit string of length n, element 0 first ("1011" means {0, 2, 3}). */
export function bitString(m: Mask, n: number): string {
  checkSize(n);
  let s = '';
  for (let i = 0; i < n; i++) s += m & (1 << i) ? '1' : '0';
  return s;
}

/**
 * The region of a Venn diagram with k sets that an element lands in: bit j of the result is set when
 * the element is in set j. Region 0 is "in none of them".
 */
export function vennRegion(x: number, sets: readonly Mask[]): number {
  let r = 0;
  sets.forEach((s, j) => {
    if (has(s, x)) r |= 1 << j;
  });
  return r;
}

/** The elements of the universe {0, …, n − 1} lying in each of the 2ᵏ Venn regions. */
export function vennRegions(n: number, sets: readonly Mask[]): Mask[] {
  checkSize(n);
  const out: Mask[] = new Array(1 << sets.length).fill(0);
  for (let x = 0; x < n; x++) out[vennRegion(x, sets)] |= 1 << x;
  return out;
}
