'use client';

import { useMemo } from 'react';
import { numberCF, numberValue, type NumberId } from '@/lib/diophantine/numbers';
import { MAX_ROTH_HORIZON, rothSolutions, ROTH_MU_MIN } from '@/lib/diophantine/roth';

/** Digits of α needed to judge convergents out to 10^100: about 2·100 + 8, with room to spare. */
export const ROTH_DIGITS = 2 * MAX_ROTH_HORIZON + 60;

/** The algebraic numbers offered in the Roth demos. */
export const ROTH_NUMBERS: readonly NumberId[] = ['cbrt2', 'cbrt3', 'plastic', 'root4of2', 'sqrt2'];

/**
 * Every reduced p/q with q ≤ 10^100 whose exponent beats 2.05, for one number, computed once:
 * the demos then filter by μ and horizon without searching again. The brute-force part is a
 * million double-precision steps, a few milliseconds.
 */
export function useRothSearch(id: NumberId) {
  return useMemo(() => rothSolutions(numberValue(id, ROTH_DIGITS), numberCF(id, ROTH_DIGITS), ROTH_MU_MIN, MAX_ROTH_HORIZON), [id]);
}
