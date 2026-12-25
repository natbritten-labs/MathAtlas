/**
 * Six products are not enough for 2 × 2 matrices, checked by trying everything modulo 2.
 *
 * Modulo 2 a product is one of 15 sums of a's times one of 15 sums of b's: 225 in all. Each is a 4 × 4 table
 * of bits saying which a·b it contains, kept as a 16-bit number. The four entries of the answer are four
 * more tables. If six products were enough, the six tables would span a space of dimension 6 containing
 * the four answers; two of the six could then be chosen to complete the answers to the whole space. So it
 * is enough to try each pair of products, 25,200 of them, and see whether the space spanned by the answers
 * and that pair is itself spanned by products.
 */

/** The table of (sum of a's in mask x) × (sum of b's in mask y): bit 4a + b. */
export const table = (x: number, y: number): number => {
  let t = 0;
  for (let a = 0; a < 4; a++) if ((x >> a) & 1) t |= y << (4 * a);
  return t;
};

export const PRODUCTS: readonly { x: number; y: number; t: number }[] = Array.from({ length: 225 }, (_, i) => {
  const x = Math.floor(i / 15) + 1;
  const y = (i % 15) + 1;
  return { x, y, t: table(x, y) };
});

const isProduct = new Uint8Array(65536);
for (const { t } of PRODUCTS) isProduct[t] = 1;

/** The four answers c11, c12, c21, c22. */
export const ANSWERS: readonly number[] = [0, 1, 2, 3].map((c) => {
  const i = c >> 1;
  const k = c & 1;
  return table(1 << (2 * i), 1 << k) | table(1 << (2 * i + 1), 1 << (2 + k));
});

/** The dimension of the space spanned by some tables, by elimination. */
export function dimension(tables: readonly number[]): number {
  const pivots: number[] = [];
  for (let t of tables) {
    for (const q of pivots) t = Math.min(t, t ^ q);
    if (t) pivots.push(t);
  }
  return pivots.length;
}

export interface Report {
  /** Dimension of the space spanned by the answers and the extra products. */
  space: number;
  /** The products lying in that space. */
  inside: number[];
  /** The dimension those products span. The extras work exactly when this equals `space`. */
  reach: number;
}

export function tryExtras(extras: readonly number[]): Report {
  const span = [0];
  let space = 0;
  for (const t of [...ANSWERS, ...extras]) {
    if (span.includes(t)) continue;
    space++;
    for (let i = 0, size = span.length; i < size; i++) span.push(span[i] ^ t);
  }
  const inside = span.filter((t) => isProduct[t]);
  return { space, inside, reach: dimension(inside) };
}

/** A set of products spanning the space, when there is one. */
export function basisFrom(inside: readonly number[]): number[] {
  const kept: number[] = [];
  for (const t of inside) if (dimension([...kept, t]) > kept.length) kept.push(t);
  return kept;
}

export const productOf = (t: number): { x: number; y: number } | null => PRODUCTS.find((q) => q.t === t) ?? null;

/** Pair number k of the 25,200, in order. */
export function pairAt(k: number): [number, number] {
  let i = 0;
  while (k >= 224 - i) k -= 224 - i++;
  return [i, i + 1 + k];
}
export const PAIRS = (225 * 224) / 2;
