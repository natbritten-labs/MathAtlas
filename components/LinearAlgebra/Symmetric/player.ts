'use client';

import { useRef, useState } from 'react';
import { useAnimationLoop } from '../shared/canvas';

/**
 * Drives the three-stage animation of A = QΛQᵀ: `progress` runs from 0 (nothing done) through 1
 * (after Qᵀ), 2 (after Λ) to 3 (after Q: the whole of A). Play runs to the end, pausing briefly at
 * each stage; Step runs to the next stage and stops; Reset goes back to 0. The demo starts at 3, so
 * the finished picture shows before anything is pressed.
 */
const SPEED = 0.55; // stages per second
const HOLD = 0.6; // seconds of pause at each stage boundary while playing

export function useSpectralPlayer() {
  const [progress, setProgress] = useState(3);
  const [running, setRunning] = useState(false);
  const target = useRef(3);
  const hold = useRef(0);
  const current = useRef(3);

  useAnimationLoop((dt) => {
    if (hold.current > 0) {
      hold.current -= dt;
      return;
    }
    const p = current.current;
    const nextBoundary = Math.min(target.current, Math.floor(p + 1e-9) + 1);
    let next = p + dt * SPEED;
    if (next >= nextBoundary) {
      next = nextBoundary;
      if (next >= target.current) setRunning(false);
      else hold.current = HOLD;
    }
    current.current = next;
    setProgress(next);
  }, running);

  const restartIfDone = () => {
    if (current.current >= 3 - 1e-9) {
      current.current = 0;
      setProgress(0);
      hold.current = HOLD * 0.5;
    }
  };

  return {
    progress,
    running,
    toggle: () => {
      if (running) {
        setRunning(false);
        return;
      }
      restartIfDone();
      target.current = 3;
      setRunning(true);
    },
    step: () => {
      if (current.current >= 3 - 1e-9) {
        current.current = 0;
        setProgress(0);
        return;
      }
      target.current = Math.min(3, Math.floor(current.current + 1e-9) + 1);
      hold.current = 0;
      setRunning(true);
    },
    reset: () => {
      setRunning(false);
      current.current = 0;
      hold.current = 0;
      setProgress(0);
    },
    /** Jump straight to the finished map (used when the matrix stops being symmetric). */
    finish: () => {
      setRunning(false);
      current.current = 3;
      setProgress(3);
    },
  };
}
