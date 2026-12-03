/**
 * Filtration Construction and Management
 *
 * A filtration is a nested sequence of simplicial complexes
 * indexed by a parameter (typically distance/radius).
 */

import type { PointCloud, Filtration } from '../types';
import { distance } from '../point-cloud/generators';
import { sortSimplicesByFiltration } from './simplex';
import { buildVietorisRips } from './vietoris-rips';
import { MAX_DIMENSION, FILTRATION_RANGE_MULTIPLIER } from '../constants';

// ============================================================================
// Filtration Construction
// ============================================================================

/**
 * Build a complete filtration from a point cloud using Vietoris-Rips
 *
 * This computes all simplices and their birth times, then orders them
 * to form a valid filtration.
 */
export function buildFiltration(
  cloud: PointCloud,
  maxEpsilon?: number,
  maxDim: number = MAX_DIMENSION
): Filtration {
  const n = cloud.points.length;

  // Compute all pairwise distances
  const distances: number[][] = Array(n)
    .fill(null)
    .map(() => Array(n).fill(0));

  let maxDist = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = distance(cloud.points[i], cloud.points[j]);
      distances[i][j] = d;
      distances[j][i] = d;
      maxDist = Math.max(maxDist, d);
    }
  }

  const effectiveMaxEpsilon = maxEpsilon ?? maxDist * FILTRATION_RANGE_MULTIPLIER;

  // Build the full complex at maxEpsilon
  const fullComplex = buildVietorisRips(cloud, effectiveMaxEpsilon, maxDim);

  // Assign filtration values to each simplex
  const values = new Map<string, number>();

  for (const simplex of fullComplex.simplices) {
    if (simplex.dimension === 0) {
      // Vertices appear at t = 0
      values.set(simplex.id, 0);
    } else if (simplex.dimension === 1) {
      // Edges appear at the distance between their endpoints
      const [i, j] = simplex.vertices;
      values.set(simplex.id, distances[i][j]);
    } else {
      // Higher simplices appear at max edge length
      let maxEdge = 0;
      for (let a = 0; a < simplex.vertices.length; a++) {
        for (let b = a + 1; b < simplex.vertices.length; b++) {
          maxEdge = Math.max(
            maxEdge,
            distances[simplex.vertices[a]][simplex.vertices[b]]
          );
        }
      }
      values.set(simplex.id, maxEdge);
    }
  }

  // Update simplices with filtration values
  const simplicesWithValues = fullComplex.simplices.map((s) => ({
    ...s,
    filtrationValue: values.get(s.id) ?? 0,
  }));

  // Sort simplices by filtration value
  const sorted = sortSimplicesByFiltration(simplicesWithValues);
  const sequence = sorted.map((s) => s.id);

  return {
    complex: {
      ...fullComplex,
      simplices: sorted,
    },
    values,
    sequence,
    maxValue: effectiveMaxEpsilon,
  };
}
