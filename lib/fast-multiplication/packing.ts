/**
 * The packing trick behind ω ≤ 9/4, in the elementary form of Rafael Pass's note (2026): c polynomial products,
 * each carrying a small multiple ε of an extra piece, give c + 1 full products exactly and one more product in
 * the part proportional to ε.
 */

/** A polynomial in z whose coefficients are a + b·ε: [plain part, ε part]. */
export type EpsPoly = { plain: number[]; eps: number[] };

export function multiplyPolys(a: readonly number[], b: readonly number[]): number[] {
  if (!a.length || !b.length) return [];
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
}
const addAt = (into: number[], p: readonly number[], shift: number, sign = 1) => {
  p.forEach((v, i) => {
    while (into.length <= i + shift) into.push(0);
    into[i + shift] += sign * v;
  });
};

export interface Packing {
  a: number;
  b: number;
  c: number;
  A: number[];
  P: number[][];
  Q: number[];
  /** The packed right-hand factors E_j = P_j − z·P_{j+1} + ε·z^b·Q_{j−1}. */
  E: EpsPoly[];
  /** The c products A·E_j. */
  products: EpsPoly[];
  /** The c + 1 products A·P_j recovered from them, and A·Q read off the ε parts. */
  recovered: number[][];
  aq: number[];
}

/** Q has length a + b − 1 and is cut into its single coefficients, one per product, so c ≥ a + b − 1. */
export function pack(A: number[], P: number[][], Q: number[]): Packing {
  const [a, b, c] = [A.length, P[0].length, P.length - 1];
  if (Q.length > c) throw new Error('Q is too long for this many products');
  const E = Array.from({ length: c }, (_, j): EpsPoly => {
    const plain: number[] = [];
    addAt(plain, P[j], 0);
    addAt(plain, P[j + 1], 1, -1);
    const eps: number[] = [];
    addAt(eps, [Q[j] ?? 0], b);
    return { plain, eps };
  });
  const products = E.map((e) => ({ plain: multiplyPolys(A, e.plain), eps: multiplyPolys(A, e.eps) }));
  // Telescoping: Σ z^j·(A·E_j) = A·P₀ − z^c·A·P_c + ε·z^b·A·Q.
  const sum: EpsPoly = { plain: [], eps: [] };
  products.forEach((p, j) => {
    addAt(sum.plain, p.plain, j);
    addAt(sum.eps, p.eps, j);
  });
  const width = a + b - 1;
  const first = Array.from({ length: width }, (_, i) => sum.plain[i] ?? 0);
  const recovered = [first];
  for (let j = 0; j < c; j++) {
    // A·P_{j+1} = (A·P_j − plain part of A·E_j) / z.
    const prev = recovered[j];
    const diff = Array.from({ length: width + 1 }, (_, i) => (prev[i] ?? 0) - (products[j].plain[i] ?? 0));
    recovered.push(diff.slice(1, width + 1));
  }
  const aq = Array.from({ length: a + Q.length - 1 }, (_, i) => sum.eps[i + b] ?? 0);
  return { a, b, c, A, P, Q, E, products, recovered, aq };
}

/** The exponent the packing with c products proves, as stated in Pass's note; it falls towards 9/4. */
export const packingExponent = (c: number): number => (1.5 * Math.log(1 + 3 / (c - 1))) / Math.log(1 + 2 / c);
