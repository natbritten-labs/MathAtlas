'use client';

import { useEffect, useState } from 'react';

/**
 * Run a long computation in chunks between frames, so the page stays responsive. `start` is the
 * initial state (memoise it: a new object restarts the run); `advance` does one chunk of work and
 * `running` says whether more is needed; `settled`, if given, is called with the final state
 * (keep it stable with useCallback). The run is cancelled when `start` changes or the demo
 * unmounts. Returns the latest state of the current run, or null before its first chunk.
 */
export function useChunkedRun<S>(start: S | null, advance: (s: S) => S, running: (s: S) => boolean, settled?: (s: S) => void): S | null {
  const [latest, setLatest] = useState<{ start: S; state: S } | null>(null);

  useEffect(() => {
    if (start === null) return;
    const first: S = start;
    let live = true;
    let state: S = first;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      if (!live) return;
      state = advance(state);
      setLatest({ start: first, state });
      if (running(state)) timer = setTimeout(step, 0);
      else settled?.(state);
    };
    timer = setTimeout(step, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [start, advance, running, settled]);

  return latest && latest.start === start ? latest.state : null;
}
