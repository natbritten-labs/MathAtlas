'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { useInView } from '@/components/CollatzConjecture/shared/chart';

/**
 * Drive a mutable search in time slices between frames while `active`, pausing while the element
 * is off screen. `tick` does one chunk of work (and usually sets state); it returns false when
 * there is nothing more to do. Used by the searches in the undecidability, busy beaver,
 * Kolmogorov and beyond-Turing lessons.
 */
export function useChunkLoop(ref: RefObject<Element | null>, active: boolean, tick: () => boolean, sliceMs = 14): void {
  const visible = useInView(ref);
  const tickRef = useRef(tick);
  useEffect(() => {
    tickRef.current = tick;
  });
  useEffect(() => {
    if (!active || !visible) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const run = () => {
      if (!live) return;
      const t0 = Date.now();
      let more = true;
      while (more && live && Date.now() - t0 < sliceMs) more = tickRef.current();
      if (more && live) timer = setTimeout(run, 0);
    };
    timer = setTimeout(run, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [active, visible, sliceMs]);
}
