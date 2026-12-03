/**
 * Persistent Homology Computation
 *
 * The main algorithm for computing persistent homology via
 * matrix reduction over Z/2Z coefficients.
 *
 * This implements the standard persistence algorithm that
 * reduces the boundary matrix to extract birth-death pairs.
 */

import type {
  Filtration,
  PersistencePair,
  PersistenceResult,
  ReductionStep,
  BoundaryMatrix,
} from '../types';
import {
  buildBoundaryMatrix,
  lowIndex,
  addColumns,
} from './boundary-matrix';

// ============================================================================
// Main Persistent Homology Algorithm
// ============================================================================

/**
 * Compute persistent homology of a filtration
 *
 * @param filtration - The input filtration
 * @param recordSteps - If true, record each step for visualization
 * @returns Persistence pairs and optional reduction steps
 */
export function computePersistentHomology(
  filtration: Filtration,
  recordSteps: boolean = false
): {
  result: PersistenceResult;
  steps: ReductionStep[];
} {
  // Build the boundary matrix
  const matrix = buildBoundaryMatrix(filtration);
  const n = matrix.cols;

  // Track pivots: pivots[low] = column index with that low
  const pivots = new Map<number, number>();

  // Record reduction steps for visualization
  const steps: ReductionStep[] = [];

  // Process each column from left to right
  for (let col = 0; col < n; col++) {
    let low = lowIndex(matrix, col);

    // Reduce column until it's either zero or has unique pivot
    while (low !== -1 && pivots.has(low)) {
      const pivotCol = pivots.get(low)!;

      if (recordSteps) {
        steps.push({
          column: col,
          operation: 'reduce',
          addedColumn: pivotCol,
          pivots: new Map(pivots),
          description: `Add column ${pivotCol} to column ${col} (both have low=${low})`,
        });
      }

      // Add the pivot column to current column (mod 2)
      addColumns(matrix, col, pivotCol);
      low = lowIndex(matrix, col);
    }

    if (low !== -1) {
      // Column has a unique pivot
      pivots.set(low, col);

      if (recordSteps) {
        steps.push({
          column: col,
          operation: 'pivot',
          pivots: new Map(pivots),
          description: `Column ${col} becomes pivot for row ${low}`,
        });
      }
    } else {
      // Column is zero
      if (recordSteps) {
        steps.push({
          column: col,
          operation: 'zero',
          pivots: new Map(pivots),
          description: `Column ${col} reduced to zero`,
        });
      }
    }
  }

  // Extract persistence pairs from the reduced matrix
  const pairs = extractPersistencePairs(matrix, filtration, pivots);

  // Compute Betti numbers at the end of filtration
  const bettiNumbers = computeFinalBettiNumbers(filtration, pairs);

  // Count essential features
  const essentialCounts = countEssentialFeatures(pairs, filtration);

  return {
    result: {
      pairs,
      bettiNumbers,
      maxFiltration: filtration.maxValue,
      essentialCounts,
    },
    steps,
  };
}

// ============================================================================
// Persistence Pair Extraction
// ============================================================================

/**
 * Extract birth-death pairs from the reduced matrix
 */
function extractPersistencePairs(
  matrix: BoundaryMatrix,
  filtration: Filtration,
  pivots: Map<number, number>
): PersistencePair[] {
  const pairs: PersistencePair[] = [];
  const simplices = filtration.complex.simplices;
  const paired = new Set<number>();

  // Columns with non-zero low values are "negative" (destroyers)
  // Their pivot row is "positive" (creator)
  for (const [low, col] of pivots) {
    // low is the birth simplex, col is the death simplex
    const birthSimplex = simplices[low];
    const deathSimplex = simplices[col];

    // The dimension of the feature is the dimension of the birth simplex
    const dimension = birthSimplex.dimension;

    const birth = birthSimplex.filtrationValue ?? 0;
    const death = deathSimplex.filtrationValue ?? 0;

    pairs.push({
      birth,
      death,
      dimension,
      birthSimplex: birthSimplex.id,
      deathSimplex: deathSimplex.id,
      persistence: death - birth,
    });

    paired.add(low);
    paired.add(col);
  }

  // Unpaired columns with zero low are essential features
  // (they persist to infinity)
  for (let col = 0; col < matrix.cols; col++) {
    if (paired.has(col)) continue;

    const low = lowIndex(matrix, col);
    if (low === -1) {
      // This column is zero - check if it's a cycle creator
      const simplex = simplices[col];
      const dimension = simplex.dimension;

      // For vertices (dim 0), they create H_0 features
      // For higher-dim simplices with zero columns, they create cycles
      if (!isPivotRow(col, pivots)) {
        const birth = simplex.filtrationValue ?? 0;

        pairs.push({
          birth,
          death: Infinity,
          dimension,
          birthSimplex: simplex.id,
          deathSimplex: null,
          persistence: Infinity,
        });
      }
    }
  }

  // Sort by dimension, then by birth time
  pairs.sort((a, b) => {
    if (a.dimension !== b.dimension) return a.dimension - b.dimension;
    return a.birth - b.birth;
  });

  return pairs;
}

/**
 * Check if a column index is used as a pivot row
 */
function isPivotRow(col: number, pivots: Map<number, number>): boolean {
  return pivots.has(col);
}

// ============================================================================
// Betti Number Computation
// ============================================================================

/**
 * Compute Betti numbers at the end of the filtration
 */
function computeFinalBettiNumbers(
  filtration: Filtration,
  pairs: PersistencePair[]
): number[] {
  const maxDim = filtration.complex.maxDimension;
  const betti: number[] = Array(maxDim + 1).fill(0);

  // Count features that are alive at the end
  for (const pair of pairs) {
    if (pair.death === Infinity || pair.death >= filtration.maxValue) {
      if (pair.dimension <= maxDim) {
        betti[pair.dimension]++;
      }
    }
  }

  return betti;
}

/**
 * Count essential features per dimension
 */
function countEssentialFeatures(
  pairs: PersistencePair[],
  filtration: Filtration
): number[] {
  const maxDim = filtration.complex.maxDimension;
  const counts: number[] = Array(maxDim + 1).fill(0);

  for (const pair of pairs) {
    if (pair.death === Infinity) {
      if (pair.dimension <= maxDim) {
        counts[pair.dimension]++;
      }
    }
  }

  return counts;
}
