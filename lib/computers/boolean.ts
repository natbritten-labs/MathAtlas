/**
 * From a truth table to a circuit: canonical sum of products, Karnaugh map layout, minimal sums of
 * products by the Quine–McCluskey method (with don't-cares), and the gates that result.
 *
 * Variables are numbered from the most significant bit of the row number: with variables A, B, C,
 * row 6 = 110 means A = 1, B = 1, C = 0.
 */
import { CircuitBuilder } from './circuits';
import { circuitDepth, gateCount, type Circuit } from './logic';

/** A product term: the variables where `mask` is 0 must equal the bits of `value`. */
export interface Implicant {
  value: number;
  /** Bits set here are "don't care" (the variable does not appear). */
  mask: number;
}

export type Cell = 0 | 1 | 'x';

export const MAX_VARS = 6;

/** The minterm rows (rows equal to 1). */
export const mintermsOf = (table: readonly Cell[]) => table.flatMap((v, i) => (v === 1 ? [i] : []));
export const dontCaresOf = (table: readonly Cell[]) => table.flatMap((v, i) => (v === 'x' ? [i] : []));

/** Does the implicant cover row r? */
export const covers = (imp: Implicant, r: number) => (r & ~imp.mask) === (imp.value & ~imp.mask);

/** Number of literals in a product term over n variables. */
export function literalCount(imp: Implicant, n: number) {
  let c = 0;
  for (let i = 0; i < n; i++) if (!((imp.mask >> i) & 1)) c++;
  return c;
}

/** A product term as text, e.g. "A·B̄" (or "1" for the empty product). */
export function termText(imp: Implicant, names: readonly string[]): string {
  const n = names.length;
  const parts: string[] = [];
  for (let k = 0; k < n; k++) {
    const bit = n - 1 - k;
    if ((imp.mask >> bit) & 1) continue;
    parts.push((imp.value >> bit) & 1 ? names[k] : `${names[k]}̄`);
  }
  return parts.length ? parts.join('·') : '1';
}

/** A sum of products as text ("0" if empty). */
export const sopText = (terms: readonly Implicant[], names: readonly string[]) => (terms.length ? terms.map((t) => termText(t, names)).join(' + ') : '0');

/** The canonical sum of products: one full term per 1 row. */
export const canonicalSop = (table: readonly Cell[], n: number): Implicant[] => mintermsOf(table).map((m) => ({ value: m, mask: 0 }));

const popcount = (x: number) => {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
};

/** All prime implicants of the 1s and don't-cares, by repeated merging (Quine–McCluskey). */
export function primeImplicants(table: readonly Cell[], n: number): Implicant[] {
  let current: Implicant[] = table.flatMap((v, i) => (v === 1 || v === 'x' ? [{ value: i, mask: 0 }] : []));
  const primes: Implicant[] = [];
  const key = (t: Implicant) => `${t.value & ~t.mask}/${t.mask}`;
  while (current.length) {
    const used = new Set<number>();
    const next = new Map<string, Implicant>();
    for (let i = 0; i < current.length; i++) {
      for (let j = i + 1; j < current.length; j++) {
        const a = current[i];
        const b = current[j];
        if (a.mask !== b.mask) continue;
        const diff = (a.value ^ b.value) & ~a.mask;
        if (popcount(diff) !== 1) continue;
        used.add(i);
        used.add(j);
        const merged = { value: a.value & ~diff & ~a.mask, mask: a.mask | diff };
        next.set(key(merged), merged);
      }
    }
    current.forEach((t, i) => {
      if (!used.has(i) && !primes.some((p) => key(p) === key(t))) primes.push({ value: t.value & ~t.mask, mask: t.mask });
    });
    current = [...next.values()];
  }
  void n;
  return primes;
}

/**
 * A minimal sum of products: the fewest terms covering every 1 (don't-cares optional), ties
 * broken by fewest literals. Essential prime implicants first, then an exact search over the rest
 * (small, since n ≤ 6).
 */
export function minimalSop(table: readonly Cell[], n: number): Implicant[] {
  const ones = mintermsOf(table);
  if (ones.length === 0) return [];
  const primes = primeImplicants(table, n);
  const chosen: Implicant[] = [];
  const left = new Set(ones);
  // Essential primes: the only prime covering some 1.
  for (const m of ones) {
    const coverers = primes.filter((p) => covers(p, m));
    if (coverers.length === 1 && !chosen.includes(coverers[0])) chosen.push(coverers[0]);
  }
  for (const c of chosen) for (const m of [...left]) if (covers(c, m)) left.delete(m);
  if (left.size === 0) return sortTerms(chosen);
  const rest = primes.filter((p) => !chosen.includes(p) && [...left].some((m) => covers(p, m)));
  let best: Implicant[] | null = null;
  const cost = (ts: Implicant[]) => ts.length * 1000 + ts.reduce((s, t) => s + literalCount(t, n), 0);
  let budget = 200_000;
  const search = (i: number, picked: Implicant[], uncovered: Set<number>) => {
    if (--budget < 0) return;
    if (best && picked.length > best.length) return;
    if (uncovered.size === 0) {
      if (!best || cost(picked) < cost(best)) best = [...picked];
      return;
    }
    if (i >= rest.length) return;
    const m = Math.min(...uncovered);
    // Branch on the primes that cover the smallest uncovered row.
    for (let k = i; k < rest.length; k++) {
      const p = rest[k];
      if (!covers(p, m)) continue;
      const nextUncovered = new Set([...uncovered].filter((r) => !covers(p, r)));
      search(0, [...picked, p], nextUncovered);
    }
  };
  search(0, [], left);
  if (!best) {
    // Out of budget: fall back to a greedy cover (largest coverage first).
    const greedy: Implicant[] = [];
    const un = new Set(left);
    while (un.size) {
      const p = rest.reduce((x, y) => ([...un].filter((m) => covers(y, m)).length > [...un].filter((m) => covers(x, m)).length ? y : x));
      greedy.push(p);
      for (const m of [...un]) if (covers(p, m)) un.delete(m);
    }
    best = greedy;
  }
  return sortTerms([...chosen, ...best]);
}

const sortTerms = (ts: Implicant[]) => [...ts].sort((a, b) => a.mask - b.mask || a.value - b.value);

/** Evaluate a sum of products on row r. */
export const evalSop = (terms: readonly Implicant[], r: number) => terms.some((t) => covers(t, r));

/** Gray code of k. */
export const gray = (k: number) => k ^ (k >> 1);

/**
 * Karnaugh map layout for 2–4 variables: the first half of the variables index the rows and the
 * rest the columns, each in Gray-code order so neighbouring cells differ in one variable.
 * Returns the row number in each cell.
 */
export function kmapLayout(n: number): { rowVars: number; colVars: number; cells: number[][] } {
  const rowVars = Math.floor(n / 2);
  const colVars = n - rowVars;
  const cells: number[][] = [];
  for (let r = 0; r < 1 << rowVars; r++) {
    const row: number[] = [];
    for (let c = 0; c < 1 << colVars; c++) row.push((gray(r) << colVars) | gray(c));
    cells.push(row);
  }
  return { rowVars, colVars, cells };
}

/** Build a two-level AND–OR circuit for a sum of products, with NOT gates for complemented inputs. */
export function sopCircuit(terms: readonly Implicant[], names: readonly string[], outName = 'Y'): Circuit {
  const n = names.length;
  const b = new CircuitBuilder();
  names.forEach((v) => b.input(v));
  const nots = new Map<number, string>();
  const literal = (k: number, positive: boolean) => {
    if (positive) return names[k];
    if (!nots.has(k)) nots.set(k, b.not(names[k], `not_${names[k]}`));
    return nots.get(k)!;
  };
  const products = terms.map((t, i) => {
    const lits: string[] = [];
    for (let k = 0; k < n; k++) {
      const bit = n - 1 - k;
      if ((t.mask >> bit) & 1) continue;
      lits.push(literal(k, ((t.value >> bit) & 1) === 1));
    }
    if (lits.length === 0) return b.const1(`one${i}`);
    if (lits.length === 1) return lits[0];
    return b.gate('AND', lits, `and${i}`);
  });
  let out: string;
  if (products.length === 0) out = b.const0('zero');
  else if (products.length === 1) out = products[0];
  else out = b.gate('OR', products, 'or');
  b.output(outName, out);
  return b.build();
}

/** Gate count and depth of the AND–OR circuit for a sum of products. */
export function sopCost(terms: readonly Implicant[], names: readonly string[]) {
  const c = sopCircuit(terms, names);
  return { gates: gateCount(c), depth: circuitDepth(c) ?? 0, literals: terms.reduce((s, t) => s + literalCount(t, names.length), 0) };
}

// ── The seven-segment display ───────────────────────────────────────────────

export const SEGMENTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const;
export type Segment = (typeof SEGMENTS)[number];

/**
 * Which segments light for each hexadecimal digit, in the usual arrangement: a top, b upper
 * right, c lower right, d bottom, e lower left, f upper left, g middle. 6, 7 and 9 use the forms
 * with a tail (6 and 9 light a and d; 7 lights a, b, c); b and d are lower case.
 */
export const SEVEN_SEGMENT: Record<number, string> = {
  0: 'abcdef',
  1: 'bc',
  2: 'abdeg',
  3: 'abcdg',
  4: 'bcfg',
  5: 'acdfg',
  6: 'acdefg',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
  10: 'abcefg',
  11: 'cdefg',
  12: 'adef',
  13: 'bcdeg',
  14: 'adefg',
  15: 'aefg',
};

/** The truth table of one segment over a 4-bit input; digits above `maxDigit` are don't-cares. */
export function segmentTable(seg: Segment, maxDigit = 9): Cell[] {
  return Array.from({ length: 16 }, (_, d) => (d > maxDigit ? 'x' : SEVEN_SEGMENT[d].includes(seg) ? 1 : 0));
}
