/**
 * Boundary Matrix Construction and Operations
 *
 * The boundary matrix encodes the boundary operator ∂ₖ : Cₖ → Cₖ₋₁
 * where Cₖ is the chain group of k-simplices.
 *
 * We work over Z/2Z (mod 2), so entries are 0 or 1.
 */

import type {
  Filtration,
  BoundaryMatrix,
  SparseColumn,
} from '../types';
import { simplexBoundary } from '../complex/simplex';

// ============================================================================
// Boundary Matrix Construction
// ============================================================================

/**
 * Build the boundary matrix for a filtration
 *
 * The matrix has one column per simplex (ordered by filtration),
 * and the column entries indicate which lower-dimensional simplices
 * form the boundary.
 *
 * For persistent homology, columns are ordered by filtration value,
 * then by dimension.
 */
export function buildBoundaryMatrix(filtration: Filtration): BoundaryMatrix {
  const simplices = filtration.complex.simplices;
  const n = simplices.length;

  // Create mappings between simplices and column indices
  const simplexToCol = new Map<string, number>();
  const colToSimplex = new Map<number, string>();

  for (let i = 0; i < n; i++) {
    simplexToCol.set(simplices[i].id, i);
    colToSimplex.set(i, simplices[i].id);
  }

  // Build the sparse matrix
  const columns = new Map<number, SparseColumn>();

  for (let col = 0; col < n; col++) {
    const simplex = simplices[col];

    if (simplex.dimension === 0) {
      // Vertices have empty boundary
      columns.set(col, new Set());
      continue;
    }

    // Get boundary faces
    const boundary = simplexBoundary(simplex);
    const column: SparseColumn = new Set();

    for (const { face } of boundary) {
      const row = simplexToCol.get(face.id);
      if (row !== undefined) {
        // In Z/2Z, we just track presence (XOR is addition mod 2)
        column.add(row);
      }
    }

    columns.set(col, column);
  }

  return {
    rows: n,
    cols: n,
    columns,
    simplexToCol,
    colToSimplex,
  };
}

// ============================================================================
// Column Operations (mod 2)
// ============================================================================

/**
 * Add column j to column i (mod 2)
 * This is the basic operation in matrix reduction
 */
export function addColumns(
  matrix: BoundaryMatrix,
  i: number,
  j: number
): void {
  const colI = matrix.columns.get(i);
  const colJ = matrix.columns.get(j);

  if (!colI || !colJ) return;

  // XOR operation: elements in both are removed, others are kept
  for (const row of colJ) {
    if (colI.has(row)) {
      colI.delete(row);
    } else {
      colI.add(row);
    }
  }
}

/**
 * Get the "low" index of a column
 * This is the largest row index with a non-zero entry
 * Returns -1 if the column is zero
 */
export function lowIndex(matrix: BoundaryMatrix, col: number): number {
  const column = matrix.columns.get(col);
  if (!column || column.size === 0) return -1;

  let maxRow = -1;
  for (const row of column) {
    if (row > maxRow) maxRow = row;
  }
  return maxRow;
}
