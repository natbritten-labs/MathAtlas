'use client';

import { useRef, useState } from 'react';
import { useAnimationLoop } from '../shared/canvas';

/**
 * Play / Pause / Step / Reset for a construction that advances one numbered step at a time, from
 * `start` up to `max`. Playing adds `perSecond` steps a second and stops at the end.
 */
export function useWalk(max: number, start: number, perSecond = 4) {
  const [step, setStep] = useState(start);
  const [running, setRunning] = useState(false);
  const carry = useRef(0);

  useAnimationLoop((dt) => {
    carry.current += dt * perSecond;
    if (carry.current < 1) return;
    const add = Math.floor(carry.current);
    carry.current -= add;
    const next = Math.min(max, step + add);
    setStep(next);
    if (next >= max) setRunning(false);
  }, running);

  return {
    step,
    running,
    done: step >= max,
    toggle: () => {
      if (step >= max) {
        setStep(start);
        carry.current = 0;
      }
      setRunning((r) => !r);
    },
    stepOnce: () => setStep((s) => Math.min(max, s + 1)),
    reset: () => {
      setRunning(false);
      carry.current = 0;
      setStep(start);
    },
    setStep: (s: number) => setStep(Math.max(0, Math.min(max, s))),
  };
}
