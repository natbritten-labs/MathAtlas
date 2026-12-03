/**
 * Vietoris-Rips Complex Construction
 *
 * The Vietoris-Rips complex is built by connecting points within
 * distance ε and filling in all cliques as simplices.
 */

import type { PointCloud, Simplex, SimplicialComplex } from '../types';
import { distance } from '../point-cloud/generators';
import { createSimplex } from './simplex';
import { MAX_DIMENSION } from '../constants';

// ============================================================================
// Main Vietoris-Rips Construction
// ============================================================================

/**
 * Build a Vietoris-Rips complex from a point cloud
 *
 * @param cloud - The input point cloud
 * @param epsilon - The distance threshold
 * @param maxDim - Maximum dimension of simplices to compute (default: 2)
 * @returns The Vietoris-Rips complex at scale ε
 */
export function buildVietorisRips(
  cloud: PointCloud,
  epsilon: number,
  maxDim: number = MAX_DIMENSION
): SimplicialComplex {
  const n = cloud.points.length;
  const simplices: Simplex[] = [];
  const simplexSet = new Set<string>();

  // Step 1: Add all vertices (0-simplices)
  for (let i = 0; i < n; i++) {
    const vertex = createSimplex([i], 0);
    simplices.push(vertex);
    simplexSet.add(vertex.id);
  }

  // Step 2: Compute adjacency matrix (which pairs are within ε)
  const adjacent: boolean[][] = Array(n)
    .fill(null)
    .map(() => Array(n).fill(false));

  for (let i = 0; i < n; i++) {
    adjacent[i][i] = true;
    for (let j = i + 1; j < n; j++) {
      const d = distance(cloud.points[i], cloud.points[j]);
      if (d <= epsilon) {
        adjacent[i][j] = true;
        adjacent[j][i] = true;

        // Add edge (1-simplex)
        const edge = createSimplex([i, j], d);
        simplices.push(edge);
        simplexSet.add(edge.id);
      }
    }
  }

  // Step 3: Find higher-dimensional simplices using clique enumeration
  if (maxDim >= 2) {
    // For each dimension from 2 to maxDim
    for (let dim = 2; dim <= maxDim; dim++) {
      // Get all (dim-1)-simplices
      const lowerSimplices = simplices.filter((s) => s.dimension === dim - 1);

      for (const simplex of lowerSimplices) {
        // Try to extend this simplex by one vertex
        const vertices = simplex.vertices;
        const maxVertex = vertices[vertices.length - 1];

        // Only consider vertices with index > max to avoid duplicates
        for (let v = maxVertex + 1; v < n; v++) {
          // Check if v is adjacent to all vertices in the simplex
          const allAdjacent = vertices.every((u) => adjacent[u][v]);

          if (allAdjacent) {
            // Find the maximum edge length for filtration value
            let maxEdgeLength = simplex.filtrationValue || 0;
            for (const u of vertices) {
              const d = distance(cloud.points[u], cloud.points[v]);
              maxEdgeLength = Math.max(maxEdgeLength, d);
            }

            const newSimplex = createSimplex(
              [...vertices, v],
              maxEdgeLength
            );

            if (!simplexSet.has(newSimplex.id)) {
              simplices.push(newSimplex);
              simplexSet.add(newSimplex.id);
            }
          }
        }
      }
    }
  }

  return {
    simplices,
    maxDimension: Math.min(maxDim, simplices.reduce((max, s) => Math.max(max, s.dimension), 0)),
    numVertices: n,
  };
}
