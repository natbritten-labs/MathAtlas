'use client';

import { useCallback, useRef, useState, type RefObject } from 'react';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';

/**
 * Step-through state for a recorded run of `total` steps. The position resets to 0 whenever
 * `runKey` changes (pass the memoised run itself). Playing advances `speed` steps per second,
 * pausing while the demo is off screen, and stops at the end.
 */
export function useStepper(ref: RefObject<Element | null>, total: number, runKey: unknown, initialSpeed = 4) {
  const [state, setState] = useState<{ key: unknown; step: number; playing: boolean }>({ key: runKey, step: 0, playing: false });
  const [speed, setSpeed] = useState(initialSpeed);
  const fresh = state.key === runKey;
  const step = fresh ? Math.min(state.step, total) : 0;
  const playing = fresh && state.playing && step < total;
  const carry = useRef(0);

  const setStep = useCallback(
    (next: number | ((s: number) => number)) =>
      setState((s) => {
        const cur = s.key === runKey ? s.step : 0;
        const v = typeof next === 'function' ? next(cur) : next;
        return { key: runKey, step: Math.max(0, Math.min(total, Math.round(v))), playing: s.key === runKey ? s.playing : false };
      }),
    [runKey, total],
  );
  const setPlaying = useCallback(
    (p: boolean) => setState((s) => ({ key: runKey, step: s.key === runKey ? Math.min(s.step, total) : 0, playing: p })),
    [runKey, total],
  );

  useLoop(ref, playing, (dt) => {
    carry.current += dt * speed;
    const whole = Math.floor(carry.current);
    if (whole < 1) return;
    carry.current -= whole;
    setState((s) => {
      if (s.key !== runKey) return s;
      const next = Math.min(total, s.step + whole);
      return { ...s, step: next, playing: next < total };
    });
  });

  return { step, setStep, playing, setPlaying, speed, setSpeed, total, finished: step >= total };
}

export type Stepper = ReturnType<typeof useStepper>;
