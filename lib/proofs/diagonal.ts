/**
 * Cantor’s diagonal argument, run on finite data.
 *
 * Lists of expansions. Each row is an infinite expansion 0.d₁d₂…dₙ ttt… in base 2 or 10: n digits
 * the reader edits, then a tail digit t repeated forever. A finite list of n rows is treated as
 * the start of an infinite list whose later rows are all 0.000…, so the diagonal number D has a
 * digit at every position: rule(row i’s digit i) for i ≤ n, and rule(0) after that.
 *
 * As sequences, D always differs from row i at position i. As real numbers it can still equal a
 * row, because 0.4999… = 0.5000…: two different expansions can name one number. The digit rule
 * “5, or 4 if the digit is 5” never produces 0 or 9, so D has only one decimal expansion and
 * cannot equal any row as a number. Comparison as numbers is exact, with BigInt fractions.
 *
 * Cantor’s theorem on a finite set. A = {0, …, n − 1} and f : A → P(A), f(x) a bit mask. The
 * diagonal set D = {x : x ∉ f(x)} differs from f(x) at x for every x, so f is never onto.
 */

export type Base = 2 | 10;
export type DigitRule = 'flip' | 'nine-minus' | 'five-four';

export interface Expansion {
  digits: number[];
  /** The digit repeated forever after `digits`. */
  tail: number;
}

export const MAX_ROWS = 10;

/** The rule applied to a digit on the diagonal. */
export function applyRule(rule: DigitRule, d: number): number {
  if (rule === 'flip') return 1 - d;
  if (rule === 'nine-minus') return 9 - d;
  return d === 5 ? 4 : 5;
}

/** The digit of an expansion at position i (0-based), tail included. */
export const digitAt = (e: Expansion, i: number) => (i < e.digits.length ? e.digits[i] : e.tail);

/** D: rule(row i’s digit i) for each listed row, then rule(0) for the padding rows 0.000…. */
export function diagonalOf(rows: readonly Expansion[], rule: DigitRule): Expansion {
  return { digits: rows.map((r, i) => applyRule(rule, digitAt(r, i))), tail: applyRule(rule, 0) };
}

/** The exact value of an expansion as a fraction num/den. */
export function valueOf(e: Expansion, base: Base): { num: bigint; den: bigint } {
  const B = BigInt(base);
  let prefix = BigInt(0);
  for (const d of e.digits) prefix = prefix * B + BigInt(d);
  const scale = B ** BigInt(e.digits.length);
  // Σ dᵢ B^(−i) + t / (B − 1) · B^(−n) = (prefix · (B − 1) + t) / ((B − 1) · Bⁿ)
  return { num: prefix * (B - BigInt(1)) + BigInt(e.tail), den: (B - BigInt(1)) * scale };
}

export function sameNumber(a: Expansion, b: Expansion, base: Base): boolean {
  const x = valueOf(a, base);
  const y = valueOf(b, base);
  return x.num * y.den === y.num * x.den;
}

/** Same digit at every position (compared up to the longer prefix, then the tails). */
export function sameSequence(a: Expansion, b: Expansion): boolean {
  const len = Math.max(a.digits.length, b.digits.length);
  for (let i = 0; i < len; i++) if (digitAt(a, i) !== digitAt(b, i)) return false;
  return a.tail === b.tail;
}

export interface DiagonalReport {
  diagonal: Expansion;
  /** Row i and D differ at position i (always true, by construction). */
  differsOnDiagonal: boolean[];
  /** Rows equal to D as real numbers, despite differing as digit strings. */
  equalAsNumbers: number[];
  /** D also has a second expansion (it ends in repeated 0s or repeated (base − 1)s). */
  twoExpansions: boolean;
}

export function diagonalReport(rows: readonly Expansion[], rule: DigitRule, base: Base): DiagonalReport {
  const diagonal = diagonalOf(rows, rule);
  const differsOnDiagonal = rows.map((r, i) => digitAt(r, i) !== digitAt(diagonal, i));
  const equalAsNumbers = rows.map((r, i) => (sameNumber(r, diagonal, base) ? i : -1)).filter((i) => i >= 0);
  // A terminating expansion (tail 0, some nonzero digit) or one ending in (base − 1)s has a twin.
  const twoExpansions = (diagonal.tail === 0 && diagonal.digits.some((d) => d !== 0)) || diagonal.tail === base - 1;
  return { diagonal, differsOnDiagonal, equalAsNumbers, twoExpansions };
}

/** A reproducible list of n rows. */
export function sampleRows(n: number, base: Base, rand: () => number): Expansion[] {
  const count = Math.max(1, Math.min(MAX_ROWS, Math.floor(n)));
  return Array.from({ length: count }, () => ({
    digits: Array.from({ length: count }, () => Math.floor(rand() * base)),
    tail: Math.floor(rand() * base),
  }));
}

/**
 * A list on which the plain rule fails as an argument about numbers. In base 10 with 9 − d, D comes
 * out as 0.4999…, which is the first row, 0.5000…, written the other way; in base 2 with 1 − d,
 * D is 0.0111… and the first row is 0.1000….
 */
export function trapRows(n: number, base: Base = 10): Expansion[] {
  const count = Math.max(2, Math.min(MAX_ROWS, Math.floor(n)));
  const rows: Expansion[] = [];
  for (let i = 0; i < count; i++) {
    // Row 0 is 0.5000… (0.1000… in binary); every later row has 0 on the diagonal.
    const digits = Array.from({ length: count }, (_, j) => (i === 0 ? (j === 0 ? base / 2 : 0) : j === i ? 0 : (i * 3 + j * 7) % base));
    rows.push({ digits, tail: i === 0 ? 0 : (i * 5 + 1) % base });
  }
  return rows;
}

/** A row written out: “0.41592 333…”. */
export function expansionText(e: Expansion): string {
  return `0.${e.digits.join('')}${String(e.tail).repeat(3)}…`;
}

// ---------- Cantor’s theorem on a finite set ----------

/** D = {x : x ∉ f(x)} as a bit mask, for f given as masks f[x]. */
export function diagonalSet(f: readonly number[]): number {
  let d = 0;
  f.forEach((fx, x) => {
    if (!((fx >>> x) & 1)) d |= 1 << x;
  });
  return d;
}

/** Elements of a mask as a set: “{0, 2, 3}”, or “∅”. */
export function setText(mask: number, n: number, names: readonly string[]): string {
  const xs = Array.from({ length: n }, (_, i) => i).filter((i) => (mask >>> i) & 1);
  return xs.length ? `{${xs.map((i) => names[i]).join(', ')}}` : '∅';
}

export const MAX_SET_SIZE = 5;

/** Progress of the check that no f : A → P(A) has its own diagonal set in its image, over all (2ⁿ)ⁿ maps. */
export interface CantorCheck {
  n: number;
  total: number;
  next: number;
  /** Maps whose image contains their diagonal set (the theorem says 0). */
  hits: number;
}

export function startCantorCheck(nInput: number): CantorCheck {
  const n = Math.max(1, Math.min(MAX_SET_SIZE, Math.floor(nInput)));
  return { n, total: 2 ** (n * n), next: 0, hits: 0 };
}

/** Check up to `chunk` more maps. Map number c has f(x) = bits n·x … n·x + n − 1 of c (c < 2²⁵). */
export function continueCantorCheck(s: CantorCheck, chunk: number): CantorCheck {
  const { n } = s;
  const end = Math.min(s.total, s.next + Math.max(1, Math.floor(chunk)));
  const low = (1 << n) - 1;
  let { hits } = s;
  for (let c = s.next; c < end; c++) {
    let d = 0;
    for (let x = 0; x < n; x++) if (!((c >>> (n * x + x)) & 1)) d |= 1 << x;
    for (let x = 0; x < n; x++)
      if (((c >>> (n * x)) & low) === d) {
        hits++;
        break;
      }
  }
  return { ...s, next: end, hits };
}
