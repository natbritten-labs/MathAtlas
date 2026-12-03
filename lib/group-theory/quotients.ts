/**
 * Quotient group construction and collapse animation data
 */

import {
  compose,
  permEqual,
  isNormalSubgroup,
  type Permutation,
} from '@/lib/galois/groups';
import { computeLeftCosets } from './subgroups';

interface QuotientGroupData {
  cosets: number[][];
  cosetLabels: string[];
  table: number[][];
  centroids: { x: number; y: number }[];
}

/**
 * Build the quotient group G/N given a normal subgroup N
 * Returns coset structure and multiplication table on cosets
 */
export function quotientGroup(
  G: Permutation[],
  N: Permutation[],
  nodePositions?: { x: number; y: number }[],
): QuotientGroupData | null {
  if (!isNormalSubgroup(G, N)) return null;

  const cosets = computeLeftCosets(G, N);
  const cosetOf = new Map<number, number>();
  cosets.forEach((coset, ci) => {
    for (const idx of coset) {
      cosetOf.set(idx, ci);
    }
  });

  // Build quotient table
  const table: number[][] = [];
  for (let i = 0; i < cosets.length; i++) {
    const row: number[] = [];
    for (let j = 0; j < cosets.length; j++) {
      // Multiply representatives
      const rep_i = cosets[i][0];
      const rep_j = cosets[j][0];
      const product = compose(G[rep_i], G[rep_j]);
      const prodIdx = G.findIndex(g => permEqual(g, product));
      row.push(cosetOf.get(prodIdx) ?? 0);
    }
    table.push(row);
  }

  // Compute centroids for collapse animation
  const centroids = cosets.map(coset => {
    if (!nodePositions) return { x: 0, y: 0 };
    const cx = coset.reduce((s, i) => s + (nodePositions[i]?.x ?? 0), 0) / coset.length;
    const cy = coset.reduce((s, i) => s + (nodePositions[i]?.y ?? 0), 0) / coset.length;
    return { x: cx, y: cy };
  });

  const cosetLabels = cosets.map((_, i) =>
    i === 0 ? 'N' : `g${i}N`
  );

  return { cosets, cosetLabels, table, centroids };
}

/**
 * Compute collapse animation positions
 * Maps each element index to its target centroid position
 */
export function collapseMap(
  cosets: number[][],
  centroids: { x: number; y: number }[],
): Map<number, { x: number; y: number }> {
  const map = new Map<number, { x: number; y: number }>();
  cosets.forEach((coset, ci) => {
    for (const idx of coset) {
      map.set(idx, centroids[ci]);
    }
  });
  return map;
}
