'use client';

import { useEffect, useRef, useState } from 'react';
import { useStill } from './kit';

/**
 * Follows a list of numbers smoothly: when the targets change, the returned values glide to them.
 * A list of another length, or a reader who asked for less motion, gets the new values at once.
 */
export function useTween(target: readonly number[], seconds = 0.45): readonly number[] {
  const still = useStill();
  const key = target.join();
  const [shown, setShown] = useState<readonly number[]>(target);
  const now = useRef<readonly number[]>(target);
  const goal = useRef(target);
  goal.current = target;
  useEffect(() => {
    const from = now.current;
    const to = goal.current;
    const put = (v: readonly number[]) => {
      now.current = v;
      setShown(v);
    };
    if (still || from.length !== to.length) {
      put(to);
      return;
    }
    if (from.every((v, i) => v === to[i])) return;
    let id = 0;
    let begin = -1;
    const tick = (t: number) => {
      if (begin < 0) begin = t;
      const u = Math.min(1, (t - begin) / (1000 * seconds));
      const k = u * u * (3 - 2 * u);
      put(u === 1 ? to : from.map((v, i) => v + (to[i] - v) * k));
      if (u < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [key, still, seconds]);
  return shown.length === target.length ? shown : target;
}
