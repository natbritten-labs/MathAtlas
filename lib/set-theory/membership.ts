/**
 * Sets and membership, for the first Set Theory lesson.
 *
 * Three small tools:
 *  1. A safe rule language for set-builder notation over a window of integers. A rule is up to three
 *     clauses from a fixed menu (even, prime, multiple of k, x² < k, …), each optionally negated, joined
 *     by "and" / "or" ("and" binds tighter, as usual). Nothing typed by the reader is ever run as code.
 *  2. Rosters such as "{3, 1, 2, 2}" or "{a, {b}, ∅}" parsed into nested sets, with canonical form
 *     (sorted, duplicates removed), equality, ∈ and ⊆, and size. Equality is extensional: two sets are
 *     equal exactly when they have the same members.
 *  3. The lattice of subsets of a small set, by size, with the "add one element" edges.
 */
import { has, members, size, subsetsOf, type Mask } from './finite';

// ---------------------------------------------------------------------------------------------------
// 1. Set-builder rules
// ---------------------------------------------------------------------------------------------------

/** ℕ = {0, 1, 2, …} (0 included, as in set theory) or ℤ. */
export type Universe = 'N' | 'Z';

/** The integers drawn on the number strip. */
export const WINDOW: Record<Universe, { min: number; max: number }> = {
  N: { min: 0, max: 39 },
  Z: { min: -20, max: 39 },
};

const UNIVERSE_SYMBOL: Record<Universe, string> = { N: 'ℕ', Z: 'ℤ' };

/**
 * How far past the window to look for further members. With the parameter ranges below every rule is
 * either bounded inside ±2000 or has a member within a few thousand of the window (squares in a residue
 * class mod k ≤ 20 recur within (7 + k)², primes in a class mod k ≤ 12 appear well below 1000), so a
 * search to 20 000 decides "does it continue?" exactly for every rule the menus can build.
 */
const SEARCH = 20000;

export type PredicateKind =
  | 'even'
  | 'odd'
  | 'prime'
  | 'square'
  | 'multiple'
  | 'divisor'
  | 'greater'
  | 'less'
  | 'between'
  | 'squareBelow'
  | 'remainder'
  | 'any';

export type Join = 'and' | 'or';

export interface Clause {
  kind: PredicateKind;
  /** Negate the predicate ("x is not prime"). */
  not: boolean;
  /** First parameter (k, a bound, the divisor); ignored when the predicate has none. */
  p: number;
  /** Second parameter (upper bound, remainder). */
  q: number;
}

export interface Rule {
  universe: Universe;
  clauses: Clause[];
  /** joins[i] sits between clauses[i] and clauses[i + 1]. */
  joins: Join[];
}

interface ParamSpec {
  label: string;
  min: number;
  max: number;
  initial: number;
}

interface PredicateSpec {
  menu: string;
  p?: ParamSpec;
  q?: ParamSpec;
}

/** The menu, in display order, with parameter ranges. */
export const PREDICATES: Record<PredicateKind, PredicateSpec> = {
  even: { menu: 'x is even' },
  odd: { menu: 'x is odd' },
  prime: { menu: 'x is prime' },
  square: { menu: 'x is a perfect square' },
  multiple: { menu: 'x is a multiple of k', p: { label: 'k', min: 1, max: 20, initial: 3 } },
  divisor: { menu: 'x divides k', p: { label: 'k', min: 1, max: 100, initial: 36 } },
  greater: { menu: 'x is greater than k', p: { label: 'k', min: -20, max: 40, initial: 3 } },
  less: { menu: 'x is less than k', p: { label: 'k', min: -20, max: 40, initial: 10 } },
  between: {
    menu: 'x is between a and b',
    p: { label: 'a', min: -20, max: 40, initial: 2 },
    q: { label: 'b', min: -20, max: 40, initial: 9 },
  },
  squareBelow: { menu: 'x² < k', p: { label: 'k', min: 0, max: 2000, initial: 30 } },
  remainder: {
    menu: 'x leaves remainder r on division by k',
    p: { label: 'k', min: 2, max: 12, initial: 4 },
    q: { label: 'r', min: 0, max: 11, initial: 1 },
  },
  any: { menu: 'x is anything (x = x)' },
};

export const PREDICATE_ORDER = Object.keys(PREDICATES) as PredicateKind[];

const clampInt = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);

/** A clause of the given kind with its default parameters. */
export function makeClause(kind: PredicateKind, not = false, p?: number, q?: number): Clause {
  const spec = PREDICATES[kind];
  return normaliseClause({ kind, not, p: p ?? spec.p?.initial ?? 0, q: q ?? spec.q?.initial ?? 0 });
}

/** Clamp parameters into range (and a remainder below its divisor); NaN becomes the lower end. */
export function normaliseClause(c: Clause): Clause {
  const spec = PREDICATES[c.kind];
  const p = spec.p ? clampInt(c.p, spec.p.min, spec.p.max) : 0;
  let q = spec.q ? clampInt(c.q, spec.q.min, spec.q.max) : 0;
  if (c.kind === 'remainder') q = Math.min(q, p - 1);
  return { kind: c.kind, not: !!c.not, p, q };
}

// A sieve covering everything the search can reach.
let sieve: Uint8Array | null = null;
function isPrime(x: number): boolean {
  if (x < 2) return false;
  if (x > SEARCH + 100) {
    for (let d = 2; d * d <= x; d++) if (x % d === 0) return false;
    return true;
  }
  if (!sieve) {
    const n = SEARCH + 100;
    const s = new Uint8Array(n + 1).fill(1);
    s[0] = 0;
    s[1] = 0;
    for (let i = 2; i * i <= n; i++) if (s[i]) for (let j = i * i; j <= n; j += i) s[j] = 0;
    sieve = s;
  }
  return sieve[x] === 1;
}

function isSquare(x: number): boolean {
  if (x < 0) return false;
  const r = Math.round(Math.sqrt(x));
  return r * r === x;
}

/** Remainder in 0…k−1, also for negative x (−1 leaves remainder 3 on division by 4). */
const mod = (x: number, k: number) => ((x % k) + k) % k;

function base(c: Clause, x: number): boolean {
  switch (c.kind) {
    case 'even':
      return mod(x, 2) === 0;
    case 'odd':
      return mod(x, 2) === 1;
    case 'prime':
      return isPrime(x);
    case 'square':
      return isSquare(x);
    case 'multiple':
      return mod(x, c.p) === 0;
    case 'divisor':
      return x !== 0 && c.p % x === 0;
    case 'greater':
      return x > c.p;
    case 'less':
      return x < c.p;
    case 'between':
      return c.p <= x && x <= c.q;
    case 'squareBelow':
      return x * x < c.p;
    case 'remainder':
      return mod(x, c.p) === c.q;
    case 'any':
      return true;
  }
}

/** Does x satisfy one clause? */
export function holds(c: Clause, x: number): boolean {
  return base(c, x) !== c.not;
}

/** The clauses grouped into "or" of "and"-chains: and binds tighter than or. */
function groups(rule: Rule): number[][] {
  const out: number[][] = [[]];
  rule.clauses.forEach((_, i) => {
    if (i > 0 && rule.joins[i - 1] === 'or') out.push([]);
    out[out.length - 1].push(i);
  });
  return out;
}

function inUniverse(rule: Rule, x: number): boolean {
  return rule.universe === 'Z' || x >= 0;
}

/** Is x a member of the set the rule describes? */
export function evaluate(rule: Rule, x: number): boolean {
  if (!inUniverse(rule, x)) return false;
  if (rule.clauses.length === 0) return true;
  return groups(rule).some((g) => g.every((i) => holds(rule.clauses[i], x)));
}

/** Each clause's verdict for x, and the overall answer, for "why is 12 in the set?". */
export function explain(rule: Rule, x: number): { clauses: boolean[]; member: boolean } {
  return { clauses: rule.clauses.map((c) => holds(c, x)), member: evaluate(rule, x) };
}

/** The clause in words: "x is even", "x is not a multiple of 3", "x² < 30". */
export function describeClause(c: Clause): string {
  const n = c.not;
  const v = (k: number) => (k < 0 ? `−${-k}` : String(k));
  switch (c.kind) {
    case 'even':
      return n ? 'x is not even' : 'x is even';
    case 'odd':
      return n ? 'x is not odd' : 'x is odd';
    case 'prime':
      return n ? 'x is not prime' : 'x is prime';
    case 'square':
      return n ? 'x is not a perfect square' : 'x is a perfect square';
    case 'multiple':
      return n ? `x is not a multiple of ${c.p}` : `x is a multiple of ${c.p}`;
    case 'divisor':
      return n ? `x does not divide ${c.p}` : `x divides ${c.p}`;
    case 'greater':
      return n ? `x ≤ ${v(c.p)}` : `x > ${v(c.p)}`;
    case 'less':
      return n ? `x ≥ ${v(c.p)}` : `x < ${v(c.p)}`;
    case 'between':
      return n ? `not ${v(c.p)} ≤ x ≤ ${v(c.q)}` : `${v(c.p)} ≤ x ≤ ${v(c.q)}`;
    case 'squareBelow':
      return n ? `x² ≥ ${c.p}` : `x² < ${c.p}`;
    case 'remainder':
      return n ? `x does not leave remainder ${c.q} on division by ${c.p}` : `x leaves remainder ${c.q} on division by ${c.p}`;
    case 'any':
      return n ? 'x ≠ x' : 'x = x';
  }
}

/** The whole rule in set-builder notation: "{x ∈ ℕ : (x is even and x > 3) or x is prime}". */
export function formatRule(rule: Rule): string {
  const head = `x ∈ ${UNIVERSE_SYMBOL[rule.universe]}`;
  if (rule.clauses.length === 0) return `{${head}}`;
  const gs = groups(rule);
  const mixed = gs.length > 1 && gs.some((g) => g.length > 1);
  const body = gs
    .map((g) => {
      const s = g.map((i) => describeClause(rule.clauses[i])).join(' and ');
      return mixed && g.length > 1 ? `(${s})` : s;
    })
    .join(' or ');
  return `{${head} : ${body}}`;
}

export interface RuleAnalysis {
  /** Members inside the window, increasing. */
  members: number[];
  /** The nearest member above the window, or null if there is none (up to the search limit). */
  above: number | null;
  /** The nearest member below the window (ℤ only), or null. */
  below: number | null;
}

/** Members in the window, and whether the set carries on beyond it. */
export function analyse(rule: Rule): RuleAnalysis {
  const { min, max } = WINDOW[rule.universe];
  const inside: number[] = [];
  for (let x = min; x <= max; x++) if (evaluate(rule, x)) inside.push(x);
  let above: number | null = null;
  for (let x = max + 1; x <= max + SEARCH; x++)
    if (evaluate(rule, x)) {
      above = x;
      break;
    }
  let below: number | null = null;
  if (rule.universe === 'Z')
    for (let x = min - 1; x >= min - SEARCH; x--)
      if (evaluate(rule, x)) {
        below = x;
        break;
      }
  return { members: inside, above, below };
}

const signed = (x: number) => (x < 0 ? `−${-x}` : String(x));

/** The roster: "{4, 6, 8, …}", with "…" exactly where the set continues past the window; "∅" if empty. */
export function formatRoster(a: RuleAnalysis): string {
  if (a.members.length === 0 && a.above === null && a.below === null) return '∅';
  const parts = a.members.map(signed);
  if (a.below !== null) parts.unshift('…');
  if (a.above !== null) parts.push('…');
  return `{${parts.join(', ')}}`;
}

/** Do two rules describe the same set? Checked member by member over the window and the search range. */
export function sameSet(r1: Rule, r2: Rule): boolean {
  const lo = r1.universe === 'Z' || r2.universe === 'Z' ? WINDOW.Z.min - SEARCH : 0;
  const hi = WINDOW.N.max + SEARCH;
  for (let x = lo; x <= hi; x++) if (evaluate(r1, x) !== evaluate(r2, x)) return false;
  return true;
}

const one = (c: Clause): Rule => ({ universe: 'N', clauses: [c], joins: [] });

export const RULE_PRESETS: { id: string; name: string; rule: Rule }[] = [
  { id: 'evens', name: 'Evens', rule: one(makeClause('even')) },
  { id: 'primes', name: 'Primes', rule: one(makeClause('prime')) },
  { id: 'squares', name: 'Squares', rule: one(makeClause('square')) },
  { id: 'divisors', name: 'Divisors of 36', rule: one(makeClause('divisor', false, 36)) },
  { id: 'small-squares', name: 'x² < 30', rule: one(makeClause('squareBelow', false, 30)) },
  {
    id: 'empty',
    name: 'The empty set',
    rule: { universe: 'N', clauses: [makeClause('less', false, 0), makeClause('greater', false, 0)], joins: ['and'] },
  },
  { id: 'everything', name: 'Everything', rule: one(makeClause('any')) },
];

// ---------------------------------------------------------------------------------------------------
// 2. Rosters and nested sets
// ---------------------------------------------------------------------------------------------------

interface Atom {
  kind: 'atom';
  name: string;
}
export interface SetValue {
  kind: 'set';
  items: Item[];
}
export type Item = Atom | SetValue;

export type ParseResult = { ok: true; value: SetValue } | { ok: false; error: string; at: number };

/** Most braces deep a roster may go ({{{∅}}} is four deep). */
const MAX_DEPTH = 4;
/** Most elements written at the top level, and in all, so the picture stays readable. */
const MAX_TOP = 12;
const MAX_TOTAL = 40;

class RosterError extends Error {
  constructor(
    message: string,
    readonly at: number,
  ) {
    super(message);
  }
}

/**
 * Parse a roster: braces around comma-separated elements, each a whole number, a name (letters and
 * digits), ∅ or {} for the empty set, or another roster. Returns the set exactly as written (order and
 * repeats kept) or an error message with the position it refers to; never throws.
 */
export function parseRoster(text: string): ParseResult {
  const s = text;
  let i = 0;
  let total = 0;
  const skip = () => {
    while (i < s.length && /\s/.test(s[i])) i++;
  };
  const show = (ch: string | undefined) => (ch === undefined ? 'the end' : `“${ch}”`);

  const parseItem = (depth: number): Item => {
    skip();
    const ch = s[i];
    if (ch === '{' || ch === '∅') return parseSet(depth + 1);
    const rest = s.slice(i);
    const num = /^[-−]?\d+/.exec(rest);
    const word = /^[\p{L}\p{N}]+/u.exec(rest);
    if (num && !/^[-−]?\d+[\p{L}]/u.test(rest)) {
      if (rest[num[0].length] === '.') throw new RosterError('Only whole numbers and names, please: no decimals.', i);
      i += num[0].length;
      // Kept as a string, so long numbers stay exact: leading zeros dropped, −0 is 0.
      const negative = /^[-−]/.test(num[0]);
      const digits = num[0].replace(/^[-−]/, '').replace(/^0+(?=\d)/, '');
      return { kind: 'atom', name: negative && digits !== '0' ? `−${digits}` : digits };
    }
    if (word) {
      i += word[0].length;
      return { kind: 'atom', name: word[0] };
    }
    if (ch === undefined) throw new RosterError('The list stops too early: a “}” is missing.', i);
    if (ch === ',' || ch === '}') throw new RosterError('An element is missing: two commas in a row, or a comma just before “}”.', i);
    throw new RosterError(`Unexpected ${show(ch)}: elements are numbers, names, ∅ or sets in braces.`, i);
  };

  const parseSet = (depth: number): SetValue => {
    skip();
    if (depth > MAX_DEPTH) throw new RosterError(`At most ${MAX_DEPTH} levels of braces, so the picture stays readable.`, i);
    if (s[i] === '∅') {
      i++;
      return { kind: 'set', items: [] };
    }
    if (s[i] !== '{') throw new RosterError(`A set starts with “{” (or is ∅), not ${show(s[i])}.`, i);
    const open = i;
    i++;
    skip();
    const items: Item[] = [];
    if (s[i] === '}') {
      i++;
      return { kind: 'set', items };
    }
    for (;;) {
      items.push(parseItem(depth));
      if (++total > MAX_TOTAL) throw new RosterError(`At most ${MAX_TOTAL} elements in all, so the picture stays readable.`, i);
      if (depth === 1 && items.length > MAX_TOP) throw new RosterError(`At most ${MAX_TOP} elements at the top level.`, i);
      skip();
      if (s[i] === ',') {
        i++;
        continue;
      }
      if (s[i] === '}') {
        i++;
        return { kind: 'set', items };
      }
      if (i >= s.length) throw new RosterError('A “{” is never closed: add “}”.', open);
      throw new RosterError(`Expected a comma or “}”, found ${show(s[i])}.`, i);
    }
  };

  try {
    skip();
    if (i >= s.length) return { ok: false, error: 'Type a set, for example {1, 2, 3} or ∅.', at: 0 };
    const value = parseSet(1);
    skip();
    if (i < s.length) return { ok: false, error: `Something follows the end of the set: ${show(s[i])}.`, at: i };
    return { ok: true, value };
  } catch (e) {
    if (e instanceof RosterError) return { ok: false, error: e.message, at: e.at };
    return { ok: false, error: 'That roster could not be read.', at: 0 };
  }
}

const NUMERIC = /^−?\d+$/;
/** Compare two canonical numerals ("−12", "7", "123456789012345678901") exactly, without converting them. */
function compareNumerals(x: string, y: string): number {
  const xNeg = x.startsWith('−');
  const yNeg = y.startsWith('−');
  if (xNeg !== yNeg) return xNeg ? -1 : 1;
  const dx = xNeg ? x.slice(1) : x;
  const dy = yNeg ? y.slice(1) : y;
  const mag = dx.length - dy.length || (dx < dy ? -1 : dx > dy ? 1 : 0);
  return xNeg ? -mag : mag;
}

/** The canonical string of an element: "3", "a", "{1, {1}}", "∅". Equal sets have equal keys. */
export function keyOf(item: Item): string {
  if (item.kind === 'atom') return item.name;
  const c = canonical(item);
  return c.items.length === 0 ? '∅' : `{${c.items.map(keyOf).join(', ')}}`;
}

function depthOf(item: Item): number {
  return item.kind === 'atom' ? 0 : 1 + Math.max(0, ...item.items.map(depthOf));
}

function compareItems(x: Item, y: Item): number {
  if (x.kind !== y.kind) return x.kind === 'atom' ? -1 : 1;
  if (x.kind === 'atom' && y.kind === 'atom') {
    const xn = NUMERIC.test(x.name);
    const yn = NUMERIC.test(y.name);
    if (xn && yn) return compareNumerals(x.name, y.name);
    if (xn !== yn) return xn ? -1 : 1;
    return x.name < y.name ? -1 : x.name > y.name ? 1 : 0;
  }
  const kx = keyOf(x);
  const ky = keyOf(y);
  return depthOf(x) - depthOf(y) || kx.length - ky.length || (kx < ky ? -1 : kx > ky ? 1 : 0);
}

/** Members sorted (numbers, then names, then sets) with repeats removed, all the way down. */
export function canonical(s: SetValue): SetValue {
  const seen = new Map<string, Item>();
  for (const item of s.items) {
    const c = item.kind === 'set' ? canonical(item) : item;
    const k = keyOf(c);
    if (!seen.has(k)) seen.set(k, c);
  }
  return { kind: 'set', items: [...seen.values()].sort(compareItems) };
}

/** The number of distinct members (repeats count once). */
export function cardinality(s: SetValue): number {
  return canonical(s).items.length;
}

/** x ∈ S: x is one of S’s members (a set member must match exactly, by its own members). */
export function isMember(x: Item, s: SetValue): boolean {
  const k = keyOf(x);
  return s.items.some((m) => keyOf(m) === k);
}

/** A ⊆ B: every member of A is a member of B. */
export function isSubsetOf(a: SetValue, b: SetValue): boolean {
  return a.items.every((m) => isMember(m, b));
}

/** Extensionality: equal exactly when each is a subset of the other. */
export function setsEqual(a: SetValue, b: SetValue): boolean {
  return keyOf(a) === keyOf(b);
}

/** A member of one set that is not in the other (searching the first set first), or null if equal. */
export function firstDifference(a: SetValue, b: SetValue): { item: Item; inFirst: boolean } | null {
  for (const m of canonical(a).items) if (!isMember(m, b)) return { item: m, inFirst: true };
  for (const m of canonical(b).items) if (!isMember(m, a)) return { item: m, inFirst: false };
  return null;
}

// ---------------------------------------------------------------------------------------------------
// 3. The subsets of a small set
// ---------------------------------------------------------------------------------------------------

/**
 * Every subset of `chosen`, in rows by size (row k has C(n, k) subsets), and the edges of the Hasse
 * diagram: s → s ∪ {x} for each x in `chosen` outside s.
 */
export function subsetLattice(chosen: Mask): { rows: Mask[][]; edges: [Mask, Mask][] } {
  const n = size(chosen);
  const rows: Mask[][] = Array.from({ length: n + 1 }, () => []);
  for (const s of subsetsOf(chosen)) rows[size(s)].push(s);
  const edges: [Mask, Mask][] = [];
  for (const row of rows) for (const s of row) for (const x of members(chosen)) if (!has(s, x)) edges.push([s, s | (1 << x)]);
  return { rows, edges };
}

/** For each member of `chosen` in increasing order: is it in the subset? (The subset’s bit string.) */
export function inOut(subset: Mask, chosen: Mask): boolean[] {
  return members(chosen).map((x) => has(subset, x));
}
