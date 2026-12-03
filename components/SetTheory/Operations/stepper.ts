'use client';

import { useRef, useState } from 'react';
import { useAnimationLoop } from '../shared/canvas';

/**
 * Play / Pause / Step / Reset over `total` steps, one step every `beat` seconds while playing.
 * Step 0 is the starting state and step `total` the finished one. Mount the panel that uses it with a
 * key on its input, so new input starts again. With `startFinished`, it opens on the last step
 * (Play then runs it again from the start).
 */
export function useStepper(total: number, beat: number, startFinished = false) {
  const [k, setK] = useState(startFinished ? total : 0);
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
    k: Math.min(k, total),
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
