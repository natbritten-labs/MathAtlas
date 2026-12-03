/**
 * Simplex Operations
 *
 * Functions for creating, manipulating, and analyzing simplices.
 * A simplex is the n-dimensional generalization of a triangle.
 */

import type { Simplex } from '../types';

// ============================================================================
// Simplex Creation
// ============================================================================

/**
 * Create a simplex from vertex indices
 * Vertices are automatically sorted for consistent identification
 */
export function createSimplex(
  vertices: number[],
  filtrationValue?: number
): Simplex {
  const sorted = [...vertices].sort((a, b) => a - b);
  return {
    vertices: sorted,
    dimension: sorted.length - 1,
    id: simplexId(sorted),
    filtrationValue,
  };
}

/**
 * Generate a unique string identifier for a simplex
 * Assumes vertices are already sorted
 */
function simplexId(vertices: number[]): string {
  return vertices.join(',');
}

// ============================================================================
// Boundary Operations
// ============================================================================

/**
 * Compute the boundary of a simplex
 * The boundary of an n-simplex is the (n-1)-chain of its faces
 *
 * For a triangle [0,1,2]:
 *   ∂[0,1,2] = [1,2] - [0,2] + [0,1]
 *
 * Returns faces with their orientation signs
 */
export function simplexBoundary(
  simplex: Simplex
): Array<{ face: Simplex; sign: 1 | -1 }> {
  if (simplex.dimension === 0) {
    return []; // Vertices have empty boundary
  }

  const faces: Array<{ face: Simplex; sign: 1 | -1 }> = [];

  for (let i = 0; i < simplex.vertices.length; i++) {
    // Remove vertex i to get the i-th face
    const faceVertices = [
      ...simplex.vertices.slice(0, i),
      ...simplex.vertices.slice(i + 1),
    ];

    faces.push({
      face: createSimplex(faceVertices, simplex.filtrationValue),
      sign: i % 2 === 0 ? 1 : -1,
    });
  }

  return faces;
}

// ============================================================================
// Simplicial Complex Operations
// ============================================================================

/**
 * Sort simplices by filtration value, then by dimension
 */
export function sortSimplicesByFiltration(simplices: Simplex[]): Simplex[] {
  return [...simplices].sort((a, b) => {
    // First by filtration value
    const valA = a.filtrationValue ?? 0;
    const valB = b.filtrationValue ?? 0;
    if (valA !== valB) return valA - valB;

    // Then by dimension (lower dimension first)
    if (a.dimension !== b.dimension) return a.dimension - b.dimension;

    // Then by ID for consistency
    return a.id.localeCompare(b.id);
  });
}
