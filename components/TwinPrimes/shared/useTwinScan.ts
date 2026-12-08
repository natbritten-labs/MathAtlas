'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createTwinScan, runTwinScanFor, twinScanProgress, type TwinScan } from '@/lib/twin-primes/twin-scan';
import { useChunkedLoop } from './canvas';

export interface TwinScanState {
  /** The scan object; read its snapshots, gapCounts and maximalGaps. Replaced on restart. */
  scan: TwinScan | null;
  /** Bumped after every slice, so memos that read the scan recompute. */
  version: number;
  running: boolean;
  done: boolean;
  progress: number;
}

/**
 * Run a twin scan over the given checkpoints in slices of about 12 ms per frame, so the page
 * stays responsive up to 10^8. `start(checkpoints)` restarts from scratch; with `autoStart`
 * the initial checkpoints run once after mount.
 */
export function useTwinScan(initial: readonly number[], autoStart = true) {
  const scanRef = useRef<TwinScan | null>(null);
  const [state, setState] = useState<TwinScanState>({ scan: null, version: 0, running: false, done: false, progress: 0 });

  const start = useCallback((checkpoints: readonly number[]) => {
    scanRef.current = createTwinScan(checkpoints);
    setState((s) => ({ scan: scanRef.current, version: s.version + 1, running: true, done: false, progress: 0 }));
  }, []);

  const stop = useCallback(() => setState((s) => ({ ...s, running: false })), []);

  useEffect(() => {
    if (autoStart) start(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useChunkedLoop(
    (budget) => {
      const s = scanRef.current;
      if (!s) return false;
      const more = runTwinScanFor(s, budget);
      setState((prev) => ({ ...prev, version: prev.version + 1, running: more, done: !more, progress: twinScanProgress(s) }));
      return more;
    },
    state.running,
    { budgetMs: 12 }
  );

  return { ...state, start, stop };
}
