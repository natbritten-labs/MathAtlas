/**
 * Pure sets: the hereditarily finite sets of the "Axiomatic Set Theory" lesson.
 *
 * A pure set is a finite set whose members are again pure sets, all the way down to the empty set.
 * Every value here is canonical and interned: members are deduplicated and sorted, and two pure
 * sets with the same members are the same JavaScript object, so equality is `===`.
 *
 * Members are kept in the Ackermann order: A comes before B when the largest set in exactly one of
 * them lies in B. It is the order of the Ackermann codes (code(A) = Σ 2^code(x) over x ∈ A), so it
 * is total, and x ∈ y implies x comes before y. Because of that, the first member of a non-empty set
 * is always a member disjoint from it (the foundation witness), and the von Neumann numeral
 * n = {0, 1, …, n − 1} lists its members in numerical order.
 *
 * Also here: the set operations each ZFC axiom provides (pairing, union, power set, separation,
 * replacement), the von Neumann numerals (0 = ∅, n + 1 = n ∪ {n}) and Zermelo numerals
 * (0 = ∅, n + 1 = {n}), Kuratowski pairs (a, b) = {{a}, {a, b}} and the projection back, a function
 * written as a pure set of pairs, the Ackermann coding and its inverse, rank, the brace string
 * "{∅, {∅}}", a parser for typed brace strings, and the diagonal set {x : x ∉ x} over a toy universe
 * whose membership the reader draws (Russell's paradox, relativised).
 */

export interface PureSet {
  /** The members, deduplicated, in Ackermann order (ascending code). */
  readonly members: readonly PureSet[];
  /** A canonical string, "{}" for ∅ and "{{}}" for {∅}: equal sets have equal keys. */
  readonly key: string;
  /** The rank: 0 for ∅, otherwise one more than the largest rank of a member. */
  readonly rank: number;
}

const INTERN = new Map<string, PureSet>();

/** The order of the Ackermann codes, computed without building the codes. */
export function compare(a: PureSet, b: PureSet): number {
  if (a === b) return 0;
  let i = a.members.length - 1;
  let j = b.members.length - 1;
  while (i >= 0 && j >= 0) {
    const c = compare(a.members[i], b.members[j]);
    if (c !== 0) return c;
    i--;
    j--;
  }
  return i >= 0 ? 1 : j >= 0 ? -1 : 0;
}

/** The pure set whose members are the given sets (in any order, repeats allowed). */
export function make(members: readonly PureSet[]): PureSet {
  const unique = Array.from(new Set(members)).sort(compare);
  const key = `{${unique.map((m) => m.key).join(',')}}`;
  const known = INTERN.get(key);
  if (known) return known;
  const set: PureSet = { members: unique, key, rank: unique.length ? unique[unique.length - 1].rank + 1 : 0 };
  INTERN.set(key, set);
  return set;
}

export const EMPTY: PureSet = make([]);

export const size = (a: PureSet) => a.members.length;
export const isMember = (x: PureSet, a: PureSet) => a.members.includes(x);
export const isSubset = (a: PureSet, b: PureSet) => a.members.every((x) => b.members.includes(x));

/** {a, b} (the axiom of pairing); {a} when a = b. */
export const pairSet = (a: PureSet, b: PureSet) => make([a, b]);
export const singleton = (a: PureSet) => make([a]);
export const union = (a: PureSet, b: PureSet) => make([...a.members, ...b.members]);

/** ⋃F, the set of members of members of F (the axiom of union). */
export const bigUnion = (f: PureSet) => make(f.members.flatMap((x) => x.members));

/** The first member of A in `b` that is not in `a`, or null: a witness that A ⊄ B, read the other way. */
export function memberNotIn(a: PureSet, b: PureSet): PureSet | null {
  return a.members.find((x) => !b.members.includes(x)) ?? null;
}

/** {x ∈ A : φ(x)} (the separation schema). */
export const separate = (a: PureSet, keep: (x: PureSet) => boolean) => make(a.members.filter(keep));

/** {F(x) : x ∈ A} (the replacement schema). */
export const replace = (a: PureSet, f: (x: PureSet) => PureSet) => make(a.members.map(f));

/** The largest set whose power set `powerSet` will build: 2¹⁰ = 1024 subsets. */
const MAX_POWER_SET_SIZE = 10;

/** 𝒫(A), all subsets of A (the axiom of power set), or null when A has more than `maxSize` members. */
export function powerSet(a: PureSet, maxSize = MAX_POWER_SET_SIZE): PureSet | null {
  const n = a.members.length;
  if (n > maxSize) return null;
  const subsets: PureSet[] = [];
  for (let mask = 0; mask < 1 << n; mask++) subsets.push(make(a.members.filter((_, i) => (mask >> i) & 1)));
  return make(subsets);
}

/** A ∪ {A}, the successor. */
export const successor = (a: PureSet) => union(a, singleton(a));

/** Every member is also a subset: x ∈ y ∈ A implies x ∈ A. */
export const isTransitive = (a: PureSet) => a.members.every((y) => isSubset(y, a));

/**
 * A member of A with no member in common with A (the axiom of foundation), or null for ∅. The first
 * member in Ackermann order works: anything in it has a smaller code, so cannot be in A before it.
 */
export function foundationWitness(a: PureSet): PureSet | null {
  return a.members.length ? a.members[0] : null;
}

// ---------------------------------------------------------------- numerals

/** The largest numeral built on request: the von Neumann numeral n ≥ 1 takes 5·2ⁿ⁻¹ − 2 characters to write, 163 838 for 16. */
export const MAX_NUMERAL = 16;

const VON_NEUMANN: PureSet[] = [EMPTY];

/** The von Neumann numeral n = {0, 1, …, n − 1}, for whole n from 0 to MAX_NUMERAL. */
export function vonNeumann(n: number): PureSet {
  if (!Number.isInteger(n) || n < 0 || n > MAX_NUMERAL) throw new RangeError(`vonNeumann(${n}): n must be a whole number from 0 to ${MAX_NUMERAL}`);
  while (VON_NEUMANN.length <= n) VON_NEUMANN.push(successor(VON_NEUMANN[VON_NEUMANN.length - 1]));
  return VON_NEUMANN[n];
}

/** The largest Zermelo numeral built on request. */
const MAX_ZERMELO = 200;

/** Zermelo's numeral: 0 = ∅ and n + 1 = {n}, so n is ∅ inside n pairs of braces. */
export function zermelo(n: number): PureSet {
  if (!Number.isInteger(n) || n < 0 || n > MAX_ZERMELO) throw new RangeError(`zermelo(${n}): n must be a whole number from 0 to ${MAX_ZERMELO}`);
  let z = EMPTY;
  for (let k = 0; k < n; k++) z = singleton(z);
  return z;
}

/** n when A is the von Neumann numeral n (n ≤ MAX_NUMERAL), otherwise null. */
export function vonNeumannValue(a: PureSet): number | null {
  const n = a.members.length;
  return n <= MAX_NUMERAL && vonNeumann(n) === a ? n : null;
}

/** n when A is the Zermelo numeral n, otherwise null. */
export function zermeloValue(a: PureSet): number | null {
  let n = 0;
  let z = a;
  while (z.members.length === 1) {
    z = z.members[0];
    n++;
  }
  return z === EMPTY ? n : null;
}

// ---------------------------------------------------------------- pairs and functions

/** Kuratowski's ordered pair (a, b) = {{a}, {a, b}}; it is {{a}} when a = b. */
export const kuratowski = (a: PureSet, b: PureSet) => make([singleton(a), pairSet(a, b)]);

/**
 * Reads (a, b) back off a Kuratowski pair: a is in every member, b is the member of the larger one
 * that is not a (or a again, when there is only one member). Null when P is not a Kuratowski pair.
 */
export function unpairKuratowski(p: PureSet): { first: PureSet; second: PureSet } | null {
  if (p.members.length === 1) {
    const [only] = p.members;
    return only.members.length === 1 ? { first: only.members[0], second: only.members[0] } : null;
  }
  if (p.members.length !== 2) return null;
  const small = p.members.find((x) => x.members.length === 1);
  const big = p.members.find((x) => x.members.length === 2);
  if (!small || !big) return null;
  const a = small.members[0];
  if (!big.members.includes(a)) return null;
  return { first: a, second: big.members[0] === a ? big.members[1] : big.members[0] };
}

/**
 * The function i ↦ f[i] from {0, …, n − 1} written as a pure set: the set of Kuratowski pairs
 * (i, f[i]) of von Neumann numerals. The empty function is ∅.
 */
export function functionAsSet(f: readonly number[]): PureSet {
  return make(f.map((v, i) => kuratowski(vonNeumann(i), vonNeumann(v))));
}

/**
 * Reads a pure set of pairs of numerals back as a function on {0, …, n − 1}: f[i] is the second
 * entry of the one pair whose first entry is i. Null if a member is not such a pair, or some i is
 * paired with no value or with two.
 */
export function readFunction(s: PureSet, n: number): number[] | null {
  const f: (number | null)[] = Array.from({ length: n }, () => null);
  for (const p of s.members) {
    const pair = unpairKuratowski(p);
    if (!pair) return null;
    const i = vonNeumannValue(pair.first);
    const v = vonNeumannValue(pair.second);
    if (i === null || v === null || i >= n || f[i] !== null) return null;
    f[i] = v;
  }
  return f.every((v) => v !== null) ? (f as number[]) : null;
}

// ---------------------------------------------------------------- Ackermann coding

/** Member codes up to this size are turned into powers of two; above it the code is too big to hold. */
const MAX_CODE_BIT = 20000;
const CODES = new WeakMap<PureSet, bigint | null>();
const TWO = BigInt(2);

/**
 * Ackermann's number for A: the sum of 2^code(x) over the members x. So ∅ ↦ 0, {∅} ↦ 1, {{∅}} ↦ 2,
 * {∅, {∅}} ↦ 3. Null when a member's code exceeds 20 000, so the code would have more than about
 * 6 000 digits (the von Neumann numeral 6 is the first: its code has 2^2059 binary digits).
 */
export function ackermannCode(a: PureSet): bigint | null {
  const known = CODES.get(a);
  if (known !== undefined) return known;
  let code: bigint | null = BigInt(0);
  for (const x of a.members) {
    const c = ackermannCode(x);
    if (c === null || c > BigInt(MAX_CODE_BIT)) {
      code = null;
      break;
    }
    code += TWO ** c;
  }
  CODES.set(a, code);
  return code;
}

/** The longest binary expansion `fromAckermann` will decode. */
export const MAX_DECODE_BITS = 4096;

/**
 * The pure set with Ackermann code n: bit i of n is set exactly when the set coded by i is a member.
 * Null for a negative n or one with more than MAX_DECODE_BITS binary digits.
 */
export function fromAckermann(n: bigint): PureSet | null {
  if (n < BigInt(0)) return null;
  const bits = n.toString(2);
  if (bits.length > MAX_DECODE_BITS) return null;
  const members: PureSet[] = [];
  for (let i = 0; i < bits.length; i++) {
    if (bits[bits.length - 1 - i] === '1') members.push(fromAckermann(BigInt(i))!);
  }
  return make(members);
}

/** The positions of the 1-bits of n, lowest first: the codes of the members of the set n codes. */
export function onBits(n: bigint): number[] {
  const bits = n.toString(2);
  const out: number[] = [];
  for (let i = 0; i < bits.length; i++) if (bits[bits.length - 1 - i] === '1') out.push(i);
  return out;
}

// ---------------------------------------------------------------- writing sets down

const LENGTHS = new WeakMap<PureSet, number>();

/** The length of braceString(A) with every set written out in braces and ∅, computed without building it. */
export function braceLength(a: PureSet): number {
  const known = LENGTHS.get(a);
  if (known !== undefined) return known;
  const k = a.members.length;
  const len = k === 0 ? 1 : 2 + 2 * (k - 1) + a.members.reduce((s, x) => s + braceLength(x), 0);
  LENGTHS.set(a, len);
  return len;
}

/**
 * A written out: "∅", "{∅, {∅}}". With `numerals`, any member that is a von Neumann numeral is
 * written as its number ("{0, 1}"); `expandTop: false` writes A itself as a number too when it is one.
 */
export function braceString(a: PureSet, options: { numerals?: boolean; expandTop?: boolean } = {}): string {
  const { numerals = false, expandTop = true } = options;
  const write = (x: PureSet, top: boolean): string => {
    if (numerals && !(top && expandTop)) {
      const n = vonNeumannValue(x);
      if (n !== null) return String(n);
    }
    if (x.members.length === 0) return '∅';
    return `{${x.members.map((m) => write(m, false)).join(', ')}}`;
  };
  return write(a, true);
}

/** A short name: the numeral's number, or the brace string with numerals inside. */
export const nameOf = (a: PureSet) => braceString(a, { numerals: true, expandTop: false });

/** The longest input `parseBraces` reads. */
const MAX_INPUT = 2000;

/**
 * Reads a typed set such as "{0, {1}, ∅}" or "{{}, {{}}}". "∅" and "{}" are the empty set, a whole
 * number up to MAX_NUMERAL is its von Neumann numeral, spaces are ignored, and repeats and order do
 * not matter. Returns the set, or an error message with the character position it refers to.
 */
export function parseBraces(text: string): { set: PureSet } | { error: string; at: number } {
  if (text.length > MAX_INPUT) return { error: `That is longer than ${MAX_INPUT} characters.`, at: MAX_INPUT };
  let i = 0;
  const skip = () => {
    while (i < text.length && /\s/.test(text[i])) i++;
  };
  const fail = (error: string) => ({ error, at: i });
  type Result = { set: PureSet } | { error: string; at: number };
  const item = (depth: number): Result => {
    skip();
    if (depth > 200) return fail('The braces are nested too deeply.');
    const ch = text[i];
    if (ch === undefined) return fail('The set ends too soon: a closing brace } is missing.');
    if (ch === '∅' || ch === 'Ø' || ch === 'ø') {
      i++;
      return { set: EMPTY };
    }
    if (/\d/.test(ch)) {
      const start = i;
      while (i < text.length && /\d/.test(text[i])) i++;
      const n = Number(text.slice(start, i));
      if (n > MAX_NUMERAL) return { error: `Numbers up to ${MAX_NUMERAL} only (each stands for its von Neumann numeral).`, at: start };
      return { set: vonNeumann(n) };
    }
    if (ch !== '{') return fail(`Unexpected “${ch}”: use braces { }, commas, ∅ and small whole numbers.`);
    i++;
    const members: PureSet[] = [];
    skip();
    if (text[i] === '}') {
      i++;
      return { set: EMPTY };
    }
    for (;;) {
      const r = item(depth + 1);
      if ('error' in r) return r;
      members.push(r.set);
      skip();
      if (text[i] === ',') {
        i++;
        continue;
      }
      if (text[i] === '}') {
        i++;
        return { set: make(members) };
      }
      return text[i] === undefined ? fail('A closing brace } is missing.') : fail(`Expected a comma or a closing brace, not “${text[i]}”.`);
    }
  };
  skip();
  if (i >= text.length) return { error: 'Type a set, such as {0, {1}}.', at: 0 };
  const r = item(0);
  if ('error' in r) return r;
  skip();
  if (i < text.length) return fail(`Unexpected “${text[i]}” after the end of the set.`);
  return r;
}

// ---------------------------------------------------------------- Russell, relativised

/**
 * A toy universe of n objects whose membership the reader draws: inside[x][y] means "x ∈ y". The
 * Russell collection R = {x : x ∉ x} is computed, and for every object y the witness that R is not
 * y: the object y itself, which is in exactly one of R and y. So R is never one of the objects.
 */
export function russellOver(inside: readonly (readonly boolean[])[]): {
  /** The objects x with x ∉ x, the members of R. */
  members: number[];
  /** For each y, whether y ∈ R (true) or y ∈ y (false) is the side of the disagreement at x = y. */
  witnesses: { y: number; inR: boolean; inY: boolean }[];
  /** The objects y whose members are exactly R's: always empty. */
  equalTo: number[];
} {
  const n = inside.length;
  const members = Array.from({ length: n }, (_, x) => x).filter((x) => !inside[x][x]);
  const inR = (x: number) => !inside[x][x];
  const witnesses = Array.from({ length: n }, (_, y) => ({ y, inR: inR(y), inY: inside[y][y] }));
  const equalTo = Array.from({ length: n }, (_, y) => y).filter((y) => Array.from({ length: n }, (_, x) => x).every((x) => inside[x][y] === inR(x)));
  return { members, witnesses, equalTo };
}
