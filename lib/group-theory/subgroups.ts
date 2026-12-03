/**
 * Subgroup, coset, and Lagrange theorem utilities
 */

import {
  compose,
  permEqual,
  isNormalSubgroup,
  type Permutation,
} from '@/lib/galois/groups';
import type { CosetPartition } from './types';

const COSET_COLORS = [
  '#0d9488', '#f59e0b', '#ef4444', '#8b5cf6',
  '#3b82f6', '#ec4899', '#10b981', '#f97316',
  '#06b6d4', '#84cc16', '#a855f7', '#14b8a6',
];

/**
 * Compute left cosets of subgroup H in group G
 * Returns array of cosets, each being an array of element indices in G
 */
export function computeLeftCosets(G: Permutation[], H: Permutation[]): number[][] {
  const assigned = new Set<number>();
  const cosets: number[][] = [];

  for (let i = 0; i < G.length; i++) {
    if (assigned.has(i)) continue;
    const coset: number[] = [];
    for (const h of H) {
      const product = compose(G[i], h);
      const idx = G.findIndex(g => permEqual(g, product));
      if (idx >= 0 && !assigned.has(idx)) {
        coset.push(idx);
        assigned.add(idx);
      }
    }
    cosets.push(coset);
  }

  return cosets;
}

/**
 * Compute right cosets of subgroup H in group G
 */
export function computeRightCosets(G: Permutation[], H: Permutation[]): number[][] {
  const assigned = new Set<number>();
  const cosets: number[][] = [];

  for (let i = 0; i < G.length; i++) {
    if (assigned.has(i)) continue;
    const coset: number[] = [];
    for (const h of H) {
      const product = compose(h, G[i]);
      const idx = G.findIndex(g => permEqual(g, product));
      if (idx >= 0 && !assigned.has(idx)) {
        coset.push(idx);
        assigned.add(idx);
      }
    }
    cosets.push(coset);
  }

  return cosets;
}

/**
 * Build a complete coset partition with coloring info
 */
export function cosetPartitionColoring(
  G: Permutation[],
  H: Permutation[],
): CosetPartition {
  const hIndices = H.map(h => G.findIndex(g => permEqual(g, h)));
  const cosets = computeLeftCosets(G, H);
  const normal = isNormalSubgroup(G, H);

  return {
    subgroupIndices: hIndices,
    cosets,
    colors: cosets.map((_, i) => COSET_COLORS[i % COSET_COLORS.length]),
    isNormal: normal,
  };
}

/**
 * Verify Lagrange's theorem: |H| divides |G|
 */
export function lagrangeCheck(groupOrder: number, subgroupOrder: number): {
  divides: boolean;
  index: number;
  groupOrder: number;
  subgroupOrder: number;
} {
  return {
    divides: groupOrder % subgroupOrder === 0,
    index: Math.floor(groupOrder / subgroupOrder),
    groupOrder,
    subgroupOrder,
  };
}
