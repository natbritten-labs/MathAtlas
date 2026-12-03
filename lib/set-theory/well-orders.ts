/**
 * Well-orders, pictures of ordinals, descending chains, Goodstein sequences and the Kirby–Paris hydra,
 * for the "Ordinals and the Continuum" lesson. Ordinal arithmetic itself lives in `ordinals.ts`.
 *
 * Pictures. An ordinal below ω^ω is drawn as an arrangement of points: a `Pic` is a point, a
 * sequence of pictures laid end to end, ω copies of one picture laid end to end (getting smaller, so
 * they fit), a marked copy (for drawing α·β as β copies of α), or the "tower" 1 + ω + ω² + … whose
 * order type is ω^ω. `typeOf` reads the order type back with `add` and `mul`, which is what makes
 * the pictures honest: `typeOf(plusPic(A, B)) = typeOf(A) + typeOf(B)` and
 * `typeOf(timesPic(A, B)) = typeOf(A)·typeOf(B)`. `layout` places the points on a ruler, each with
 * its position (the ordinal of the points before it).
 */
import {
  add,
  compare,
  equals,
  evaluate,
  format,
  formatHereditary,
  hereditary,
  isZero,
  log10Bound,
  mul,
  nat,
  OMEGA,
  omegaPow,
  ONE_ORD,
  toNat,
  toOrdinal,
  ZERO_ORD,
  type Hereditary,
  type HTerm,
  type Ordinal,
  type Term,
} from './ordinals';
import { pair, unpair } from './countable';

// ---------------------------------------------------------------------------------------------
// Text

/** Cut a sum after `maxTerms` terms, adding " + …". */
function shorten(text: string, maxTerms: number): string {
  // Split on the top-level " + " only (not inside the brackets of an exponent).
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0 && text.startsWith(' + ', i)) {
      parts.push(text.slice(start, i));
      start = i + 3;
    }
  }
  parts.push(text.slice(start));
  return parts.length > maxTerms ? `${parts.slice(0, maxTerms).join(' + ')} + …` : text;
}

/** `format`, with ω^(ω) written ω^ω so MathText does not keep the brackets, cut after `maxTerms` terms. */
export function ordinalText(a: Ordinal, maxTerms = Infinity): string {
  return shorten(format(a).replace(/\^\(ω\)/g, '^ω'), maxTerms);
}

/** `formatHereditary`, with b^(b) written b^b for the same reason, cut after `maxTerms` terms. */
export function hereditaryText(h: Hereditary, b: bigint, maxTerms = Infinity): string {
  return shorten(formatHereditary(h, b).replace(/\^\((\d+)\)/g, '^$1'), maxTerms);
}

// ---------------------------------------------------------------------------------------------
// Small ordinal helpers

/** α − 1 for a successor α, or null for 0 and limits (nothing comes just before them). */
export function predecessor(a: Ordinal): Ordinal | null {
  if (a.length === 0) return null;
  const last = a[a.length - 1];
  if (!isZero(last.exp)) return null;
  const rest = a.slice(0, -1);
  return last.coeff > 1 ? [...rest, { exp: ZERO_ORD, coeff: last.coeff - 1 }] : rest;
}

/** The leading exponent as a natural number, or null when it is infinite (0 for α = 0). */
export function degree(a: Ordinal): number | null {
  return a.length === 0 ? 0 : toNat(a[0].exp);
}

/** True when every exponent is finite: α < ω^ω. */
export function belowOmegaOmega(a: Ordinal): boolean {
  return a.every((t) => toNat(t.exp) !== null);
}

/** The coefficient of ω^k in α (α below ω^ω). */
export function coefficientAt(a: Ordinal, k: number): number {
  for (const t of a) if (toNat(t.exp) === k) return t.coeff;
  return 0;
}

// ---------------------------------------------------------------------------------------------
// Pictures

export type Pic =
  | { k: 'pt'; tone: number }
  | { k: 'seq'; items: Pic[] }
  | { k: 'omega'; of: Pic }
  | { k: 'copy'; of: Pic }
  | { k: 'tower'; tone: number };

const pt = (tone: number): Pic => ({ k: 'pt', tone });

function powPic(k: number, tone: number): Pic {
  let p = pt(tone);
  for (let i = 0; i < k; i++) p = { k: 'omega', of: p };
  return p;
}

/**
 * The picture of α in Cantor normal form: ω^k·c becomes c runs of ω^k, and ω^ω becomes the tower.
 * Null for ordinals with a larger exponent (ω^(ω+1) and beyond).
 */
export function picOf(a: Ordinal, tone = 0): Pic | null {
  const items: Pic[] = [];
  for (const t of a) {
    const k = toNat(t.exp);
    let one: Pic;
    if (k !== null) one = powPic(k, tone);
    else if (equals(t.exp, OMEGA)) one = { k: 'tower', tone };
    else return null;
    for (let i = 0; i < t.coeff; i++) items.push(one);
  }
  return items.length === 1 ? items[0] : { k: 'seq', items };
}

/** α's picture, then β's. */
export function plusPic(a: Pic, b: Pic): Pic {
  return { k: 'seq', items: [a, b] };
}

/** β copies of α: every point of β's picture replaced by a marked copy of α's. */
export function timesPic(a: Pic, b: Pic): Pic {
  switch (b.k) {
    case 'pt':
      return { k: 'copy', of: a };
    case 'seq':
      return { k: 'seq', items: b.items.map((x) => timesPic(a, x)) };
    case 'omega':
      return { k: 'omega', of: timesPic(a, b.of) };
    case 'copy':
      return { k: 'copy', of: timesPic(a, b.of) };
    case 'tower':
      throw new RangeError('timesPic: the tower is only drawn on its own');
  }
}

/** The order type of a picture. */
export function typeOf(p: Pic): Ordinal {
  switch (p.k) {
    case 'pt':
      return ONE_ORD;
    case 'seq':
      return p.items.reduce<Ordinal>((s, x) => add(s, typeOf(x)), ZERO_ORD);
    case 'omega':
      return mul(typeOf(p.of), OMEGA);
    case 'copy':
      return typeOf(p.of);
    case 'tower':
      return omegaPow(OMEGA);
  }
}

function isEmptyPic(p: Pic): boolean {
  if (p.k === 'seq') return p.items.every(isEmptyPic);
  if (p.k === 'omega' || p.k === 'copy') return isEmptyPic(p.of);
  return false;
}

function firstTone(p: Pic): number {
  switch (p.k) {
    case 'pt':
    case 'tower':
      return p.tone;
    case 'seq': {
      const first = p.items.find((x) => !isEmptyPic(x));
      return first ? firstTone(first) : 0;
    }
    default:
      return firstTone(p.of);
  }
}

/** How much of a ruler a picture asks for: grows slowly with nesting so short runs stay visible. */
function weight(p: Pic): number {
  switch (p.k) {
    case 'pt':
      return 1;
    case 'seq':
      return p.items.reduce((s, x) => s + weight(x), 0);
    case 'omega':
      return weight(p.of) + 3;
    case 'copy':
      return weight(p.of);
    case 'tower':
      return 12;
  }
}

export interface Tick {
  x: number;
  /** The position of this point: the ordinal of the points before it. */
  pos: Ordinal;
  tone: number;
  /** 1 at full size, smaller deep inside a run (matchsticks get shorter). */
  scale: number;
}

interface Bracket {
  x0: number;
  x1: number;
}

export interface RulerLayout {
  ticks: Tick[];
  /** Spans of the marked copies in a product picture (only those wide enough to see). */
  brackets: Bracket[];
}

/** Ratio of successive copies in a run of ω copies, and in the tower. */
const RUN_RATIO = 0.7;
const TOWER_RATIO = 0.6;
const TOWER_SHARES: number[] = (() => {
  const raw = Array.from({ length: 40 }, (_, k) => (1 + 3 * k) * Math.pow(TOWER_RATIO, k));
  const total = raw.reduce((x, y) => x + y, 0);
  return raw.map((v) => v / total);
})();

/**
 * Place a picture's points on the interval [x0, x1] (any units, usually pixels). A part narrower
 * than `minWidth` is drawn as a single point, so the number of ticks stays near (x1 − x0)/minWidth.
 * Ticks come out in increasing order of position and of x.
 */
export function layout(p: Pic, x0: number, x1: number, minWidth = 0.75): RulerLayout {
  const out: RulerLayout = { ticks: [], brackets: [] };
  const typeCache = new Map<Pic, Ordinal>();
  const typeOfCached = (q: Pic) => {
    let t = typeCache.get(q);
    if (!t) {
      t = typeOf(q);
      typeCache.set(q, t);
    }
    return t;
  };

  const lay = (q: Pic, a: number, b: number, offset: Ordinal, scale: number): void => {
    if (isEmptyPic(q)) return;
    const w = b - a;
    if (w < minWidth) {
      out.ticks.push({ x: a, pos: offset, tone: firstTone(q), scale });
      return;
    }
    switch (q.k) {
      case 'pt':
        out.ticks.push({ x: a, pos: offset, tone: q.tone, scale });
        return;
      case 'copy':
        if (w >= 4) out.brackets.push({ x0: a, x1: b });
        lay(q.of, a, b, offset, scale);
        return;
      case 'seq': {
        const total = weight(q);
        let at = a;
        let off = offset;
        for (const item of q.items) {
          const iw = (w * weight(item)) / total;
          lay(item, at, at + iw, off, scale);
          at += iw;
          off = add(off, typeOfCached(item));
        }
        return;
      }
      case 'omega': {
        const t = typeOfCached(q.of);
        for (let k = 0; ; k++) {
          const ca = a + w * (1 - Math.pow(RUN_RATIO, k));
          const cb = a + w * (1 - Math.pow(RUN_RATIO, k + 1));
          if (cb - ca < minWidth / 2 || k > 4000) break;
          lay(q.of, ca, cb, add(offset, mul(t, nat(k))), scale * Math.pow(0.86, k));
        }
        return;
      }
      case 'tower': {
        // 1 + ω + ω² + …: the k-th block is ω^k, starting at position ω^(k−1) (1 for k = 1). Block k
        // gets a share (1 + 3k)·r^k of the width, so the first few blocks are all visible.
        let at = a;
        for (let k = 0; k < TOWER_SHARES.length; k++) {
          const bw = w * TOWER_SHARES[k];
          if (bw < minWidth / 2) break;
          const start = k === 0 ? ZERO_ORD : k === 1 ? ONE_ORD : omegaPow(nat(k - 1));
          lay(powPic(k, q.tone), at, at + bw, add(offset, start), scale * Math.pow(0.9, k));
          at += bw;
        }
        return;
      }
    }
  };

  lay(p, x0, x1, ZERO_ORD, 1);
  return out;
}

/**
 * How tall a ruler mark should be: 0 is the tallest; a limit position is taller the larger its last
 * exponent (ω, ω², …); a successor is the shortest. Returns a level from 0 upwards.
 */
export function markLevel(pos: Ordinal): number {
  if (pos.length === 0) return 6;
  const e = pos[pos.length - 1].exp;
  if (isZero(e)) return 0;
  const k = toNat(e);
  return k === null ? 5 : Math.min(5, k);
}

// ---------------------------------------------------------------------------------------------
// Well-orders of ℕ

export interface NatOrder {
  id: 'usual' | 'zeroLast' | 'evensOdds' | 'mod3' | 'pairs';
  name: string;
  /** The order type. */
  type: Ordinal;
  /** The position of n in this order. */
  position: (n: number) => Ordinal;
  /** The number at a position, or null if the position is beyond the order type. */
  numberAt: (pos: Ordinal) => number | null;
  /** Which run (block of ω) n belongs to, for colouring. */
  run: (n: number) => number;
}

/** Split a position below ω² as ω·i + j, or null. */
function omegaTimes(pos: Ordinal): [number, number] | null {
  let i = 0;
  let j = 0;
  for (const t of pos) {
    const k = toNat(t.exp);
    if (k === 1) i = t.coeff;
    else if (k === 0) j = t.coeff;
    else return null;
  }
  return [i, j];
}

const omegaIJ = (i: number, j: number): Ordinal => add(mul(OMEGA, nat(i)), nat(j));

export const NAT_ORDERS: readonly NatOrder[] = [
  {
    id: 'usual',
    name: 'the usual order',
    type: OMEGA,
    position: (n) => nat(n),
    numberAt: (pos) => toNat(pos),
    run: () => 0,
  },
  {
    id: 'zeroLast',
    name: '0 moved to the end',
    type: add(OMEGA, ONE_ORD),
    position: (n) => (n === 0 ? OMEGA : nat(n - 1)),
    numberAt: (pos) => {
      const f = toNat(pos);
      if (f !== null) return f + 1;
      return equals(pos, OMEGA) ? 0 : null;
    },
    run: (n) => (n === 0 ? 1 : 0),
  },
  {
    id: 'evensOdds',
    name: 'evens, then odds',
    type: mul(OMEGA, nat(2)),
    position: (n) => omegaIJ(n % 2, Math.floor(n / 2)),
    numberAt: (pos) => {
      const ij = omegaTimes(pos);
      return ij && ij[0] < 2 ? 2 * ij[1] + ij[0] : null;
    },
    run: (n) => n % 2,
  },
  {
    id: 'mod3',
    name: 'by remainder on division by 3',
    type: mul(OMEGA, nat(3)),
    position: (n) => omegaIJ(n % 3, Math.floor(n / 3)),
    numberAt: (pos) => {
      const ij = omegaTimes(pos);
      return ij && ij[0] < 3 ? 3 * ij[1] + ij[0] : null;
    },
    run: (n) => n % 3,
  },
  {
    id: 'pairs',
    name: 'pairs (x, y), x first',
    type: omegaPow(nat(2)),
    // n is the Cantor code of the pair (x, y); pairs are ordered by x, then by y.
    position: (n) => {
      const [x, y] = unpair(n);
      return omegaIJ(x, y);
    },
    numberAt: (pos) => {
      const ij = omegaTimes(pos);
      return ij ? pair(ij[0], ij[1]) : null;
    },
    run: (n) => unpair(n)[0],
  },
];

// ---------------------------------------------------------------------------------------------
// Descending chains

/**
 * Lower the i-th term of α (below ω^ω): keep the terms before it, take one off its coefficient,
 * drop everything after it, and put back m copies of the next power down (nothing for the units).
 * The result is always smaller than α, however large m is. Null for an index out of range.
 */
export function lowerTerm(a: Ordinal, i: number, m: number): Ordinal | null {
  if (i < 0 || i >= a.length || !Number.isInteger(m) || m < 0) return null;
  const k = toNat(a[i].exp);
  if (k === null) return null;
  const out: Term[] = a.slice(0, i).map((t) => t);
  if (a[i].coeff > 1) out.push({ exp: a[i].exp, coeff: a[i].coeff - 1 });
  if (k > 0 && m > 0) out.push({ exp: nat(k - 1), coeff: m });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Goodstein sequences, carried on symbolically

/**
 * Subtract 1 from the number written h in hereditary base B, keeping the hereditary form, without
 * evaluating it. Null when the answer would have more than `maxTerms` top-level terms (subtracting 1
 * from B^e leaves e terms (B − 1)·B^j).
 */
export function decrement(h: Hereditary, B: bigint, maxTerms = 400): Hereditary | null {
  if (h.length === 0) return null;
  const last = h[h.length - 1];
  const out: HTerm[] = h.slice(0, -1).map((t) => t);
  const one = BigInt(1);
  if (last.exp.length === 0) {
    if (last.coeff > one) out.push({ exp: last.exp, coeff: last.coeff - one });
    return out;
  }
  if (log10Bound(last.exp, B) > 6) return null;
  const e = Number(evaluate(last.exp, B));
  if (out.length + 1 + e > maxTerms) return null;
  if (last.coeff > one) out.push({ exp: last.exp, coeff: last.coeff - one });
  for (let j = e - 1; j >= 0; j--) out.push({ exp: hereditary(BigInt(j), B), coeff: B - one });
  return out;
}

/**
 * log₁₀ of the number written h in base b: from its leading digits while it has at most a few
 * thousand digits, otherwise from the leading term alone (off by less than log₁₀ 2), or null when
 * even the exponent is too large to say (and for 0).
 */
export function approxLog10(h: Hereditary, b: bigint): number | null {
  if (h.length === 0) return null;
  if (log10Bound(h, b) <= 5000) {
    const s = evaluate(h, b).toString();
    return s.length - 1 + Math.log10(Number(`${s[0]}.${s.slice(1, 15) || '0'}`));
  }
  const lead = h[0];
  if (log10Bound(lead.exp, b) > 15) return null;
  const e = Number(evaluate(lead.exp, b));
  return Math.log10(Number(lead.coeff)) + e * Math.log10(Number(b));
}

export interface GoodsteinRow {
  step: number;
  base: bigint;
  form: Hereditary;
  /** The exact value, or null once it has more than the digit budget. */
  value: bigint | null;
  /** log₁₀ of the value (null for 0, or when even that is too large). */
  log10: number | null;
  ordinal: Ordinal;
}

export interface GoodsteinRun {
  rows: GoodsteinRow[];
  reachedZero: boolean;
  /** The forms grew too long to carry on (the ordinals still fall, but cannot be listed). */
  stalled: boolean;
}

/**
 * The Goodstein sequence of n, step 0 in base 2, step s in base s + 2, for up to `maxSteps` steps.
 * Values are exact while they have at most `maxDigits` digits; after that only the hereditary form
 * and the ordinal are kept.
 */
export function goodsteinRun(n: number, maxSteps: number, maxDigits = 400, maxTerms = 400): GoodsteinRun {
  const rows: GoodsteinRow[] = [];
  let base = BigInt(2);
  let form: Hereditary = hereditary(BigInt(n), base);
  for (let step = 0; step <= maxSteps; step++) {
    const small = form.length === 0 || log10Bound(form, base) <= maxDigits;
    rows.push({
      step,
      base,
      form,
      value: small ? evaluate(form, base) : null,
      log10: approxLog10(form, base),
      ordinal: toOrdinal(form),
    });
    if (form.length === 0) return { rows, reachedZero: true, stalled: false };
    if (step === maxSteps) break;
    const next = decrement(form, base + BigInt(1), maxTerms);
    if (!next) return { rows, reachedZero: false, stalled: true };
    form = next;
    base += BigInt(1);
  }
  return { rows, reachedZero: false, stalled: false };
}

/**
 * When the sequence first reaches 0, for a value of the form a₂·b² + a₁·b + a₀ in base b (its ordinal
 * is below ω³). Clearing the units takes a₀ steps; clearing each b-term doubles base + 1 (from base B
 * with a₁ = 1 and no units, the next value is B units at base B + 1); and each b²-term turns base
 * + 1 = B + 1 into (B + 1)·2^(B + 1). The final base + 1 is returned as odd·2^pow, since for G(4) it
 * has more than 120 million digits. Null for forms of higher degree, or if a middle step is too big.
 */
export function endBaseDegree2(h: Hereditary, b: bigint): { odd: bigint; pow: bigint } | null {
  let a2 = BigInt(0);
  let a1 = BigInt(0);
  let a0 = BigInt(0);
  // Only exponents written as plain digits (1 or 2, below the base) keep their value when the base grows.
  for (const t of h) {
    const e = t.exp.length === 0 ? 0 : t.exp.length === 1 && t.exp[0].exp.length === 0 ? Number(t.exp[0].coeff) : -1;
    if (e === 0) a0 = t.coeff;
    else if (e === 1) a1 = t.coeff;
    else if (e === 2) a2 = t.coeff;
    else return null;
  }
  const one = BigInt(1);
  const zero = BigInt(0);
  if (h.length === 0) return normalise(b + one, zero);
  // Units, then the b-terms: base + 1 = (b + a₀ + 1)·2^a₁.
  let odd = b + a0 + one;
  let pow = a1;
  const LIMIT = BigInt(4_000_000);
  for (let i = zero; i < a2; i++) {
    // Base + 1 must be known exactly to raise 2 to it, except at the very last b²-term.
    if (pow > LIMIT) return null;
    const x = odd << pow;
    ({ odd, pow } = normalise(odd, pow + x));
    if (i < a2 - one && pow > LIMIT) return null;
  }
  return normalise(odd, pow);
}

function normalise(odd: bigint, pow: bigint): { odd: bigint; pow: bigint } {
  const two = BigInt(2);
  while (odd > BigInt(0) && odd % two === BigInt(0)) {
    odd /= two;
    pow += BigInt(1);
  }
  return { odd, pow };
}

// ---------------------------------------------------------------------------------------------
// The Kirby–Paris hydra

/**
 * A hydra is a rooted tree; identical sibling subtrees are stored once with a count, because cutting
 * regrows many identical copies. Heads are the leaves (other than a bare root).
 */
export interface HydraNode {
  groups: readonly HydraGroup[];
}
interface HydraGroup {
  node: HydraNode;
  count: number;
}

/** A canonical string for a subtree, used to merge identical siblings. */
export function hydraKey(n: HydraNode): string {
  return `(${n.groups
    .map((g) => `${hydraKey(g.node)}${g.count > 1 ? `*${g.count}` : ''}`)
    .sort()
    .join('')})`;
}

/** Build a hydra from nested arrays: [] is a head, [[], []] a neck carrying two heads. */
export function hydraFrom(spec: readonly unknown[]): HydraNode {
  return normaliseNode({ groups: spec.map((s) => ({ node: hydraFrom(s as unknown[]), count: 1 })) });
}

function normaliseNode(n: HydraNode): HydraNode {
  const merged = new Map<string, HydraGroup>();
  for (const g of n.groups) {
    if (g.count <= 0) continue;
    const k = hydraKey(g.node);
    const prev = merged.get(k);
    merged.set(k, prev ? { node: prev.node, count: prev.count + g.count } : g);
  }
  return { groups: [...merged.values()] };
}

/** The hydra's ordinal: a node is the natural sum of ω^(child) over its children. */
export function hydraOrdinal(n: HydraNode): Ordinal {
  const terms: Term[] = n.groups.map((g) => ({ exp: hydraOrdinal(g.node), coeff: g.count }));
  terms.sort((x, y) => compare(y.exp, x.exp));
  const out: Term[] = [];
  for (const t of terms) {
    const prev = out[out.length - 1];
    if (prev && equals(prev.exp, t.exp)) out[out.length - 1] = { exp: prev.exp, coeff: prev.coeff + t.coeff };
    else out.push(t);
  }
  return out;
}

/** The number of heads, as a BigInt because counts multiply. */
export function headCount(n: HydraNode): bigint {
  if (n.groups.length === 0) return BigInt(1);
  return n.groups.reduce((s, g) => s + BigInt(g.count) * headCount(g.node), BigInt(0));
}

/** Paths (group indices from the root) to every head group. */
export function heads(n: HydraNode, prefix: number[] = []): number[][] {
  const out: number[][] = [];
  n.groups.forEach((g, i) => {
    if (g.node.groups.length === 0) out.push([...prefix, i]);
    else out.push(...heads(g.node, [...prefix, i]));
  });
  return out;
}

function nodeAt(n: HydraNode, path: readonly number[]): HydraNode | null {
  let cur: HydraNode = n;
  for (const i of path) {
    const g = cur.groups[i];
    if (!g) return null;
    cur = g.node;
  }
  return cur;
}

/** Replace the node at `path` (group indices) by `f(node)`, splitting a group of copies if needed. */
function updateAt(n: HydraNode, path: readonly number[], f: (x: HydraNode) => HydraNode): HydraNode {
  if (path.length === 0) return f(n);
  const [i, ...rest] = path;
  const g = n.groups[i];
  const changed = updateAt(g.node, rest, f);
  const groups = n.groups.slice();
  groups[i] = { node: g.node, count: g.count - 1 };
  groups.push({ node: changed, count: 1 });
  return normaliseNode({ groups });
}

/**
 * Hercules cuts one head (the head group at `path`) at step `step` (1, 2, 3, …). If the head grows
 * from the root it is simply gone. Otherwise its neck, with the head removed, is regrown `step`
 * more times beside itself, on the node below. Null for a path that is not a head.
 */
export function cutHead(n: HydraNode, path: readonly number[], step: number): HydraNode | null {
  const head = nodeAt(n, path);
  if (!head || head.groups.length > 0 || path.length === 0) return null;
  const removeHead = (parent: HydraNode, i: number): HydraNode => {
    const groups = parent.groups.slice();
    groups[i] = { node: groups[i].node, count: groups[i].count - 1 };
    return normaliseNode({ groups });
  };
  if (path.length === 1) return removeHead(n, path[0]);
  const gpPath = path.slice(0, -2);
  const pIndex = path[path.length - 2];
  const hIndex = path[path.length - 1];
  return updateAt(n, gpPath, (gp) => {
    const groups = gp.groups.slice();
    const pg = groups[pIndex];
    const neck = removeHead(pg.node, hIndex);
    groups[pIndex] = { node: pg.node, count: pg.count - 1 };
    groups.push({ node: neck, count: 1 + step });
    return normaliseNode({ groups });
  });
}

