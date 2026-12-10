/**
 * Colourings across many knots and moduli at once. The number of n-colourings of a diagram is fixed
 * by the Smith normal form of its colouring matrix (see ./colourings.ts): with nonzero diagonal
 * entries d₁, …, d_r and `arcs` columns it is n^(arcs − r) · Π gcd(dᵢ, n). So one Smith form gives the
 * count for every n, and two knots with the same nontrivial Smith entries can never be told apart by
 * colourings of any modulus.
 */
import { arcsOf } from './arcs';
import { colouringMatrix, smithDiagonal } from './colourings';
import type { Diagram } from './diagram';
import { diagramOf, type KnotRecord } from './table';

export interface ColouringProfile {
  arcs: number;
  /** Nonzero Smith entries, as numbers (small for table knots). */
  diagonal: number[];
}

export function colouringProfile(d: Diagram): ColouringProfile {
  const arcs = arcsOf(d).count;
  if (arcs === 0) return { arcs: 1, diagonal: [] };
  return { arcs, diagonal: smithDiagonal(colouringMatrix(d)).map(Number) };
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Number of n-colourings, constant ones included. */
export function countFromProfile(p: ColouringProfile, n: number): number {
  let count = n ** (p.arcs - p.diagonal.length);
  for (const d of p.diagonal) count *= gcd(d, n);
  return count;
}

/** The entries greater than 1: what actually distinguishes knots (the "colouring invariant"). */
export const essential = (p: ColouringProfile) => p.diagonal.filter((d) => d > 1);

/**
 * Groups knots whose colouring counts agree for every n: same essential Smith entries. Returns the
 * groups in table order, largest first.
 */
export function colouringClasses(knots: readonly KnotRecord[]): KnotRecord[][] {
  const groups = new Map<string, KnotRecord[]>();
  for (const k of knots) {
    const key = essential(colouringProfile(diagramOf(k))).join(',');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(k);
  }
  return [...groups.values()].sort((a, b) => b.length - a.length);
}
