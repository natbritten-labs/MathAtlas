'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Collect samples a batch at a time, yielding to the browser between batches.
 *
 * Every demo in these lessons wants thousands of spectra, and diagonalising
 * thousands of matrices in one synchronous call would freeze the tab for
 * several seconds. So work is handed out in small batches on timeouts: the page
 * stays responsive, the histogram fills in visibly, and unmounting mid-run
 * cancels cleanly instead of writing to a dead component.
 */
export function useAccumulator<T>(batch: (index: number) => T[]) {
  const [samples, setSamples] = useState<T[]>([]);
  const [running, setRunning] = useState(false);
  const cancelled = useRef(false);
  const alive = useRef(true);
  const batchRef = useRef(batch);
  batchRef.current = batch;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      cancelled.current = true;
    };
  }, []);

  const stop = useCallback(() => {
    cancelled.current = true;
    setRunning(false);
  }, []);

  // Batch indices keep counting up across runs: consumers seed their RNGs from
  // the index, so restarting at 0 on every click would append exact duplicates
  // of the first run's samples instead of new ones.
  const nextIndex = useRef(0);

  const reset = useCallback(() => {
    cancelled.current = true;
    setRunning(false);
    setSamples([]);
    nextIndex.current = 0;
  }, []);

  /** Run `batches` batches, appending each one as it lands. */
  const run = useCallback((batches: number, fresh = false) => {
    cancelled.current = false;
    setRunning(true);
    if (fresh) {
      setSamples([]);
      nextIndex.current = 0;
    }
    const first = nextIndex.current;
    const last = first + batches;
    const step = () => {
      if (cancelled.current || !alive.current) {
        setRunning(false);
        return;
      }
      const index = nextIndex.current;
      const produced = batchRef.current(index);
      setSamples((prev) => (index === first && fresh ? produced : [...prev, ...produced]));
      nextIndex.current = index + 1;
      if (nextIndex.current >= last) {
        setRunning(false);
        return;
      }
      window.setTimeout(step, 0);
    };
    window.setTimeout(step, 0);
  }, []);

  return { samples, running, run, stop, reset };
}
