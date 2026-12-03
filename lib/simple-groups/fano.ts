/**
 * The Fano plane PG(2, 2) and its 168 collineations GL(3, 2) ≅ PSL(2, 7).
 *
 * Points are the 7 nonzero vectors of F₂³, stored as integers 1–7 whose bits
 * are the coordinates. Three distinct points a, b, c are collinear exactly
 * when a ⊕ b = c. A collineation is an invertible 3 × 3 matrix over F₂,
 * stored by the images of the basis vectors 1, 2, 4 (its columns).
 */

export type FanoMatrix = readonly [number, number, number];

/** The 7 lines, each as three points. */
export const FANO_LINES: readonly (readonly [number, number, number])[] = [
  [1, 2, 3],
  [2, 4, 6],
  [1, 4, 5],
  [1, 6, 7],
  [2, 5, 7],
  [3, 4, 7],
  [3, 5, 6],
];

export const IDENTITY: FanoMatrix = [1, 2, 4];

/** Image of the point v. */
export function applyMatrix(m: FanoMatrix, v: number): number {
  return (v & 1 ? m[0] : 0) ^ (v & 2 ? m[1] : 0) ^ (v & 4 ? m[2] : 0);
}

/** First a, then b. */
export function composeMatrices(a: FanoMatrix, b: FanoMatrix): FanoMatrix {
  return [applyMatrix(b, a[0]), applyMatrix(b, a[1]), applyMatrix(b, a[2])];
}

function isInvertible(m: FanoMatrix): boolean {
  return m[0] !== 0 && m[1] !== 0 && m[0] !== m[1] && m[2] !== 0 && m[2] !== m[0] && m[2] !== m[1] && m[2] !== (m[0] ^ m[1]);
}

/** Which line (index into FANO_LINES) a line is sent to. */
export function lineImage(m: FanoMatrix, line: number): number {
  const img = FANO_LINES[line].map((p) => applyMatrix(m, p)).sort((a, b) => a - b);
  return FANO_LINES.findIndex((l) => [...l].sort((a, b) => a - b).join() === img.join());
}

/** Rows of the matrix as bit strings, top row = first coordinate. */
export function matrixRows(m: FanoMatrix): number[][] {
  return [0, 1, 2].map((r) => m.map((col) => (col >> r) & 1));
}

/** Coordinates of a point as a column vector string, e.g. 5 -> "101". */
export function pointLabel(v: number): string {
  return `${v & 1}${(v >> 1) & 1}${(v >> 2) & 1}`;
}

export function matrixOrder(m: FanoMatrix): number {
  let k = 1;
  let p = m;
  while (p.join() !== IDENTITY.join()) {
    p = composeMatrices(p, m);
    k++;
  }
  return k;
}

/**
 * Generators: multiplication by x in F₈ = F₂[x]/(x³ + x + 1) (a Singer
 * cycle, order 7), the Frobenius map a ↦ a² (order 3), and a transvection
 * (order 2). Together they generate all of GL(3, 2).
 */
export const FANO_GENERATORS: { id: string; name: string; matrix: FanoMatrix }[] = [
  { id: 'singer', name: 'Spin (order 7)', matrix: [2, 4, 3] },
  { id: 'frobenius', name: 'Twist (order 3)', matrix: [1, 4, 6] },
  { id: 'transvection', name: 'Shear (order 2)', matrix: [1, 2, 5] },
];

/** All 168 invertible matrices. */
export function allCollineations(): FanoMatrix[] {
  const out: FanoMatrix[] = [];
  for (let a = 1; a < 8; a++)
    for (let b = 1; b < 8; b++)
      for (let c = 1; c < 8; c++) {
        const m: FanoMatrix = [a, b, c];
        if (isInvertible(m)) out.push(m);
      }
  return out;
}
