'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { buildRadTables, createHitSearch, MAX_SEARCH_N, runHitSearchFor, type Hit, type HitSearch, type RadTables } from '@/lib/abc/hits';
import { useChunkedLoop } from '../shared/canvas';

/** Rad tables are shared between demos on a page: build once for the largest N asked for. */
let sharedTables: RadTables | null = null;
function tablesFor(N: number): RadTables {
  if (!sharedTables || sharedTables.N < N) sharedTables = buildRadTables(N);
  return sharedTables;
}

export interface HitSearchState {
  hits: Hit[];
  /** Every c up to this has been examined. */
  reached: number;
  N: number;
  running: boolean;
  done: boolean;
  checked: number;
}

/**
 * Run the hit search up to N in slices of about 12 ms per frame, so the page stays responsive.
 * `start(N)` restarts from scratch; `autoStart` runs it once after mount.
 */
export function useHitSearch(initialN: number, autoStart = true) {
  const searchRef = useRef<HitSearch | null>(null);
  const [state, setState] = useState<HitSearchState>({ hits: [], reached: 0, N: initialN, running: false, done: false, checked: 0 });

  const start = useCallback((N: number) => {
    const n = Math.max(10, Math.min(MAX_SEARCH_N, Math.floor(N)));
    searchRef.current = createHitSearch(n, 1, tablesFor(n));
    setState({ hits: [], reached: 0, N: n, running: true, done: false, checked: 0 });
  }, []);

  const stop = useCallback(() => setState((s) => ({ ...s, running: false })), []);

  useEffect(() => {
    if (autoStart) start(initialN);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useChunkedLoop(
    (budget) => {
      const s = searchRef.current;
      if (!s) return false;
      const more = runHitSearchFor(s, budget, state.N);
      setState((prev) => ({ ...prev, hits: s.hits.slice(), reached: Math.min(prev.N, s.nextC - 1), done: !more, running: more, checked: s.checked }));
      return more;
    },
    state.running,
    { budgetMs: 12 }
  );

  return { ...state, start, stop };
}
