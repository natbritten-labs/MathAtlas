'use client';

import { useRef, useState } from 'react';
import { useAnimationLoop } from '../shared/canvas';

/**
 * Play / Pause / Step / Reset for a construction of `max` numbered steps. It opens at `initial`
 * (so the first paint already shows something) and Reset goes back to 0. Playing adds `perSecond`
 * steps a second and stops at the end; Play at the end starts again from 0.
 */
export function useSteps(max: number, initial: number, perSecond = 1.5) {
  const [step, setStep] = useState(initial);
  const [running, setRunning] = useState(false);
  const carry = useRef(0);

  useAnimationLoop((dt) => {
    carry.current += dt * perSecond;
    if (carry.current < 1) return;
    carry.current -= 1;
    const next = Math.min(max, step + 1);
    setStep(next);
    if (next >= max) setRunning(false);
  }, running);

  return {
    step,
    running,
    toggle: () => {
      if (!running && step >= max) setStep(0);
      carry.current = 0;
      setRunning((r) => !r);
    },
    stepOnce: () => setStep((s) => Math.min(max, s + 1)),
    reset: () => {
      setRunning(false);
      carry.current = 0;
      setStep(0);
    },
  };
}
