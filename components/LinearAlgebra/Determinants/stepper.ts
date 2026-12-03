'use client';

import { useRef, useState } from 'react';
import { useAnimationLoop } from '../shared/canvas';

/**
 * Play / Pause / Step / Reset over `total` steps, one step every `beat` seconds while playing.
 * Step k = 0 is the starting state and k = total the finished one. Mount the panel that uses it
 * with a key on its input, so new input starts again from 0.
 */
export function useStepper(total: number, beat: number) {
  const [k, setK] = useState(0);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < beat) return;
    clock.current = 0;
    if (k + 1 >= total) setRunning(false);
    setK(Math.min(total, k + 1));
  }, running && total > 0);

  return {
    k,
    running,
    toggle: () => {
      if (!running && k >= total) setK(0);
      clock.current = beat;
      setRunning(!running);
    },
    step: () => setK((cur) => (cur >= total ? 0 : cur + 1)),
    reset: () => {
      setRunning(false);
      setK(0);
    },
  };
}
