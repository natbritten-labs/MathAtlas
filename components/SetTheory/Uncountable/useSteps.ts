'use client';

import { useRef, useState } from 'react';
import { useAnimationLoop } from '../shared/canvas';

/**
 * Play / Pause / Step / Reset for a construction of `max` steps that is shown finished on first paint
 * (step `max`) but replays from 0: Play at the end, and Reset, go back to the start.
 */
export function useSteps(max: number, perSecond: number) {
  const [step, setStep] = useState(max);
  const [running, setRunning] = useState(false);
  const carry = useRef(0);

  useAnimationLoop((dt) => {
    carry.current += Math.min(dt, 0.1) * perSecond;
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
    toggle: () => {
      if (step >= max) {
        setStep(0);
        carry.current = 0;
      }
      setRunning((r) => !r);
    },
    stepOnce: () => setStep((s) => (s >= max ? 1 : s + 1)),
    reset: () => {
      setRunning(false);
      carry.current = 0;
      setStep(0);
    },
    finish: () => {
      setRunning(false);
      setStep(max);
    },
  };
}
