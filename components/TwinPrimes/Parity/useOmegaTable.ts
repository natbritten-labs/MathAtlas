'use client';

import { useEffect, useRef, useState } from 'react';
import { createOmegaTable, omegaProgress, stepOmegaTable, type OmegaTable } from '@/lib/twin-primes/omega';
import { useChunkedLoop } from '../shared/canvas';

/** One table is shared by every demo on a page: it is rebuilt only when a larger N is asked for. */
let shared: OmegaTable | null = null;

/**
 * The Ω table up to N (Ω(n) = number of prime factors with multiplicity), built in slices of
 * about 12 ms per frame. `omega` is null until the table is complete.
 */
export function useOmegaTable(N: number) {
  const tableRef = useRef<OmegaTable | null>(null);
  const [state, setState] = useState<{ omega: Uint8Array | null; progress: number; building: boolean }>({
    omega: null,
    progress: 0,
    building: false,
  });

  useEffect(() => {
    if (shared && shared.done && shared.N >= N) {
      tableRef.current = shared;
      setState({ omega: shared.omega, progress: 1, building: false });
      return;
    }
    if (!shared || shared.N < N) shared = createOmegaTable(N);
    tableRef.current = shared;
    setState({ omega: null, progress: omegaProgress(shared), building: true });
  }, [N]);

  useChunkedLoop(
    (budget) => {
      const t = tableRef.current;
      if (!t) return false;
      const more = stepOmegaTable(t, budget);
      setState({ omega: more ? null : t.omega, progress: omegaProgress(t), building: more });
      return more;
    },
    state.building,
    { budgetMs: 12 }
  );

  return state;
}
