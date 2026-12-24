/**
 * Binary linear codes with words stored as integers. Bit i of the integer is place i + 1 of the word,
 * so lengths up to 30 are safe with ordinary bitwise operations.
 */
export const popcount = (x: number): number => {
  let n = 0;
  for (let v = x >>> 0; v; v &= v - 1) n++;
  return n;
};

export const parity = (x: number): number => popcount(x) & 1;

/** All sums of the rows (repeats included when the rows are dependent). */
export function span(rows: readonly number[]): number[] {
  let words = [0];
  for (const r of rows) words = [...words, ...words.map((w) => w ^ r)];
  return words;
}

export function rank(rows: readonly number[]): number {
  const basis: number[] = [];
  for (let r of rows) {
    for (const b of basis) r = Math.min(r, r ^ b);
    if (r) basis.push(r);
  }
  return basis.length;
}

/** Smallest nonzero weight, which is the minimum distance of a linear code. */
export function minWeight(words: readonly number[]): number {
  return words.reduce((m, w) => (w === 0 ? m : Math.min(m, popcount(w))), Infinity);
}

/** counts[w] = number of words of weight w. */
export function weightCounts(words: readonly number[], n: number): number[] {
  const counts = new Array<number>(n + 1).fill(0);
  for (const w of words) counts[popcount(w)]++;
  return counts;
}

/** Rows generating the dual code: every word whose overlap with every row is even. */
export function dualRows(rows: readonly number[], n: number): number[] {
  // Reduce to echelon form, tracking pivots; free columns give the dual basis.
  const m = [...rows];
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < m.length; c++) {
    const p = m.findIndex((v, i) => i >= r && (v >> c) & 1);
    if (p < 0) continue;
    [m[r], m[p]] = [m[p], m[r]];
    for (let i = 0; i < m.length; i++) if (i !== r && (m[i] >> c) & 1) m[i] ^= m[r];
    pivots.push(c);
    r++;
  }
  const out: number[] = [];
  for (let c = 0; c < n; c++) {
    if (pivots.includes(c)) continue;
    let v = 1 << c;
    pivots.forEach((p, i) => {
      if ((m[i] >> c) & 1) v |= 1 << p;
    });
    out.push(v);
  }
  return out;
}

/** Syndrome of a word: bit i is the parity of check row i. */
export const syndromeOf = (checks: readonly number[], word: number): number => checks.reduce((s, h, i) => s | (parity(h & word) << i), 0);

/** For every syndrome, the lightest pattern of flips that produces it (ties go to the smaller integer). */
export function cosetLeaders(checks: readonly number[], n: number): number[] {
  const leaders = new Array<number>(1 << checks.length).fill(-1);
  const order = Array.from({ length: 1 << n }, (_, i) => i).sort((a, b) => popcount(a) - popcount(b) || a - b);
  for (const e of order) {
    const s = syndromeOf(checks, e);
    if (leaders[s] < 0) leaders[s] = e;
  }
  return leaders;
}

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return Math.round(c);
}

/** MacWilliams: the dual code's weight counts from the code's own, without listing the dual. */
export function macWilliams(counts: readonly number[]): number[] {
  const n = counts.length - 1;
  const size = counts.reduce((a, b) => a + b, 0);
  return counts.map((_, j) => {
    let total = 0;
    counts.forEach((a, w) => {
      if (!a) return;
      let k = 0;
      for (let i = 0; i <= j; i++) k += (i % 2 ? -1 : 1) * choose(w, i) * choose(n - w, j - i);
      total += a * k;
    });
    return Math.round(total / size);
  });
}

/** Chance that flips at rate p turn one codeword into another, which no check can notice. */
export function undetectedChance(counts: readonly number[], p: number): number {
  const n = counts.length - 1;
  return counts.reduce((sum, a, w) => (w === 0 || a === 0 ? sum : sum + a * p ** w * (1 - p) ** (n - w)), 0);
}

export const bitsOf = (word: number, n: number): number[] => Array.from({ length: n }, (_, i) => (word >> i) & 1);
export const fromBits = (bits: readonly number[]): number => bits.reduce((v, b, i) => v | (b << i), 0);
