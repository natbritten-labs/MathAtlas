'use client';

import { useRef, useState, type RefObject } from 'react';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';

/**
 * Run `step` repeatedly while `running`, for about `budgetMs` milliseconds of each animation
 * frame, pausing while the demo is off screen. `step` returns false when training should stop
 * (a cap reached, say); then `onStop` is called. The returned number changes every frame that did
 * work, so the demo re-renders with the latest model.
 */
export function useTrainer(ref: RefObject<Element | null>, running: boolean, step: () => boolean, onStop: () => void, budgetMs = 10): number {
  const [frame, setFrame] = useState(0);
  const stepRef = useRef(step);
  stepRef.current = step;
  const stopRef = useRef(onStop);
  stopRef.current = onStop;
  useLoop(ref, running, () => {
    const t0 = performance.now();
    let more = true;
    let n = 0;
    do {
      more = stepRef.current();
      n++;
    } while (more && performance.now() - t0 < budgetMs && n < 10000);
    setFrame((f) => f + 1);
    if (!more) stopRef.current();
  });
  return frame;
}
