'use client';

import { useEffect, useRef, useState } from 'react';
import { useAnimationLoop } from '../shared/canvas';

/**
 * Step through `count` objects one at a time: Next, Previous, and Play, which advances every
 * `interval` seconds and stops at the last object. The index goes back to 0 whenever `count` (or
 * `resetKey`) changes, so a new size starts from the first object (or, with `startAtEnd`, shows the
 * finished picture first; Play then starts again from the beginning).
 */
export function useStepper(count: number, interval = 0.7, resetKey: unknown = count, startAtEnd = false) {
  const [index, setIndex] = useState(startAtEnd ? Math.max(0, count - 1) : 0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);

  useEffect(() => {
    setIndex(startAtEnd ? Math.max(0, count - 1) : 0);
    setPlaying(false);
    clock.current = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new size or key restarts the walk
  }, [resetKey]);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < interval) return;
    clock.current = 0;
    setIndex((i) => {
      if (i + 1 >= count) {
        setPlaying(false);
        return i;
      }
      return i + 1;
    });
  }, playing);

  const safe = count > 0 ? Math.min(index, count - 1) : 0;
  return {
    index: safe,
    setIndex: (i: number) => setIndex(Math.max(0, Math.min(count - 1, i))),
    playing,
    toggle: () => {
      if (!playing && safe >= count - 1) setIndex(0);
      clock.current = 0;
      setPlaying((p) => !p);
    },
    next: () => setIndex(Math.min(count - 1, safe + 1)),
    prev: () => setIndex(Math.max(0, safe - 1)),
    reset: () => {
      setPlaying(false);
      setIndex(0);
    },
  };
}
