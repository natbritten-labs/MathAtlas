'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { useInView } from './chart';

/**
 * Run a long computation in chunks of about `sliceMs` milliseconds between frames, pausing while
 * the demo is scrolled off screen and resuming where it stopped. `start` is the initial state
 * (memoise it: a new object restarts the run); `advance` does one small piece of work and `running`
 * says whether more is needed (keep both stable). Returns the latest state, which is `start` itself
 * until the first chunk has run.
 */
export function usePausableRun<S>(
  ref: RefObject<Element | null>,
  start: S,
  advance: (s: S) => S,
  running: (s: S) => boolean,
  sliceMs = 12,
): S {
  const visible = useInView(ref);
  const current = useRef<{ start: S; state: S } | null>(null);
  const [snapshot, setSnapshot] = useState<{ start: S; state: S } | null>(null);

  useEffect(() => {
    if (!current.current || current.current.start !== start) current.current = { start, state: start };
    if (!visible) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const cur = current.current;
      if (!live || !cur || cur.start !== start) return;
      let s = cur.state;
      const t0 = Date.now();
      let pieces = 0;
      while (running(s) && (pieces === 0 || Date.now() - t0 < sliceMs) && pieces < 10_000) {
        s = advance(s);
        pieces++;
      }
      current.current = { start, state: s };
      setSnapshot(current.current);
      if (running(s)) timer = setTimeout(step, 0);
    };
    timer = setTimeout(step, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [start, visible, advance, running, sliceMs]);

  return snapshot && snapshot.start === start ? snapshot.state : start;
}
