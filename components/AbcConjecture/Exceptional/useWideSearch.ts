'use client';

import { useEffect, useRef, useState } from 'react';
import { LAMBDA_MAX } from '@/lib/abc/exceptional';
import { buildRadTables, createHitSearch, MAX_SEARCH_N, runHitSearchFor, type Hit, type HitSearch } from '@/lib/abc/hits';
import { useChunkedLoop } from '../shared/canvas';

/**
 * Every triple with c ≤ N and rad(abc) < c^LAMBDA_MAX, found in slices of about 12 ms per frame.
 * One search at λ_max answers N_λ(x) for every λ ≤ λ_max and x ≤ N. Finished searches are kept
 * for the page, so the demos of a lesson share them.
 */
const finished = new Map<number, Hit[]>();

export function useWideSearch(initialN: number) {
  const [N, setN] = useState(() => clamp(initialN));
  const [triples, setTriples] = useState<Hit[]>(() => finished.get(clamp(initialN)) ?? []);
  const [reached, setReached] = useState(0);
  const [running, setRunning] = useState(false);
  const searchRef = useRef<HitSearch | null>(null);

  useEffect(() => {
    const cached = finished.get(N);
    if (cached) {
      setTriples(cached);
      setReached(N);
      setRunning(false);
      return;
    }
    searchRef.current = createHitSearch(N, LAMBDA_MAX, buildRadTables(N));
    setTriples([]);
    setReached(0);
    setRunning(true);
  }, [N]);

  useChunkedLoop(
    (budget) => {
      const s = searchRef.current;
      if (!s) return false;
      const more = runHitSearchFor(s, budget, N);
      setReached(Math.min(N, s.nextC - 1));
      if (!more) {
        finished.set(N, s.hits);
        setTriples(s.hits);
        setRunning(false);
      }
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const done = !running && reached >= N;
  return { N, setN: (n: number) => setN(clamp(n)), triples, reached, running, done };
}

function clamp(n: number): number {
  return Math.max(1000, Math.min(MAX_SEARCH_N, Math.floor(Number.isFinite(n) ? n : 1000)));
}
