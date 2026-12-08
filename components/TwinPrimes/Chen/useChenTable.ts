'use client';

import { useMemo } from 'react';
import { logCheckpoints } from '@/lib/twin-primes/twin-scan';
import { chenCounts, omegaDistribution, omegaOfShiftedPrimes } from '@/lib/twin-primes/chen';
import { useOmegaTable } from '../Parity/useOmegaTable';

export const CHEN_MAX = 10_000_000;

/** Counts of primes, twins and Chen primes up to CHEN_MAX, once the Ω table is built. */
export function useChenTable() {
  const table = useOmegaTable(CHEN_MAX + 2);
  const omega = table.omega;
  const snapshots = useMemo(() => (omega ? chenCounts(omega, logCheckpoints(CHEN_MAX, 10)) : null), [omega]);
  return { ...table, snapshots, shifted: (x: number) => (omega ? omegaOfShiftedPrimes(omega, x) : null), all: (x: number) => (omega ? omegaDistribution(omega, x) : null) };
}
