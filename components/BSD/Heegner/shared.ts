'use client';

/**
 * Shared data for the three Heegner point demos: the curve 37a1, its period
 * lattice, and the coefficients a(n) of its newform (from point counts),
 * computed once and kept.
 */
import type { Complex } from '@/lib/langlands/modular';
import { getEntry } from '@/lib/bsd/catalogue';
import { lCoefficients } from '@/lib/bsd/formula';
import { MAX_TERMS, periodLattice, type Lattice } from '@/lib/bsd/heegner';
import { fixed, num } from '../LFunction/shared';

export const ENTRY = getEntry('37a1');
export const E = ENTRY.curve;
export const LATTICE: Lattice = periodLattice(E);
/** |ω₂| for the rectangular lattice of 37a1. */
export const W1 = LATTICE.omega1.re;
export const W2 = LATTICE.omega2.im;

let cached: Float64Array | null = null;

/** a(0 … MAX_TERMS) of the newform of level 37, from point counts (a few milliseconds, once). */
export function coefficients37(): Float64Array {
  if (!cached) cached = lCoefficients(E, MAX_TERMS);
  return cached;
}

/** a + bi with real minus signs, or "—". */
export function complexText(z: Complex, decimals = 6): string {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const re = fixed(z.re, decimals);
  const imAbs = fixed(Math.abs(z.im), decimals);
  return `${re} ${z.im < 0 && Number(imAbs) !== 0 ? '−' : '+'} ${imAbs}i`;
}

/** The discriminants offered in the demos, smallest |D| first (all satisfy the Heegner hypothesis for 37). */
export const DISCRIMINANTS = [-3, -4, -7, -11, -40, -47, -67, -71, -83, -95, -115, -139] as const;

export { fixed, num };
