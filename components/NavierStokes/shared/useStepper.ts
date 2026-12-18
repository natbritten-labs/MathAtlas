'use client';

import { useState, type RefObject } from 'react';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';

/**
 * Run `advance` repeatedly on each animation frame, for at most `budgetMs` of work per frame, while
 * `running` is true and the element is on screen, then re-render once. `advance` returns false
 * when there is nothing left to do this frame. Returns a counter that changes every frame that did
 * work, to use as a render key. `onFrame` is told the seconds since the last frame before any work is
 * done, for demos that limit how much simulated time passes per second.
 */
export function useStepper(ref: RefObject<Element | null>, running: boolean, advance: () => boolean, budgetMs = 10, onFrame?: (dt: number) => void): number {
  const [tick, setTick] = useState(0);
  useLoop(ref, running, (dt) => {
    onFrame?.(dt);
    const t0 = performance.now();
    let did = false;
    let guard = 0;
    while (performance.now() - t0 < budgetMs && guard < 10_000) {
      guard++;
      if (!advance()) break;
      did = true;
    }
    if (did) setTick((k) => (k + 1) % 1_000_000);
  });
  return tick;
}

/** A grid size for the 2D solver: 64 on narrow screens, 128 on wide ones (fixed at first render). */
export function defaultGrid(): number {
  if (typeof window === 'undefined') return 64;
  return window.innerWidth < 640 ? 64 : 128;
}
