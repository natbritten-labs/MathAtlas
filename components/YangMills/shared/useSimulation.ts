'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';
import { useInView } from '@/components/CollatzConjecture/shared/chart';

export interface Simulation<S> {
  /** The live state, changed in place by `step`; read it while rendering. */
  sim: S;
  /** True when `step` has reported that nothing is left to do. */
  finished: boolean;
  restart: () => void;
}

/**
 * Own a simulation that is changed in place, and run it in slices of about `slice` milliseconds
 * between frames. A new `key` (or `restart`) builds a fresh one with `make`. The run pauses while
 * the demo is off screen, and the component re-renders about every `every` milliseconds. `step` does
 * one small piece of work and returns false when there is no more.
 */
export function useSimulation<S>(
  ref: RefObject<Element | null>,
  key: string,
  make: () => S,
  step: (sim: S) => boolean,
  { running = true, slice = 12, every = 150 }: { running?: boolean; slice?: number; every?: number } = {},
): Simulation<S> {
  const visible = useInView(ref);
  const [epoch, setEpoch] = useState(0);
  const [held, setHeld] = useState(() => ({ key, epoch, sim: make(), finished: false }));
  const [, redraw] = useState(0);
  let current = held;
  if (held.key !== key || held.epoch !== epoch) {
    current = { key, epoch, sim: make(), finished: false };
    setHeld(current);
  }

  useEffect(() => {
    if (!running || !visible || held.finished) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    let shown = Date.now();
    const work = () => {
      if (!live) return;
      const t0 = Date.now();
      let more = true;
      let pieces = 0;
      while (more && (pieces === 0 || Date.now() - t0 < slice) && pieces < 20_000) {
        more = step(held.sim);
        pieces++;
      }
      if (!more) {
        setHeld((h) => (h === held ? { ...h, finished: true } : h));
        return;
      }
      if (Date.now() - shown >= every) {
        shown = Date.now();
        redraw((n) => n + 1);
      }
      timer = setTimeout(work, 4);
    };
    timer = setTimeout(work, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [held, running, visible, step, slice, every]);

  const restart = useCallback(() => setEpoch((e) => e + 1), []);
  return { sim: current.sim, finished: current.finished, restart };
}
