'use client';

import { useMemo, useRef, useState, type RefObject } from 'react';
import { useLoop } from './Kit';

/** Milliseconds of simulation per animation frame, leaving most of the frame for the page. */
const SLICE = 7;

/**
 * Run a simulation a slice at a time while its demo is on screen. `step` does a small amount of work on the
 * tally in place and is called until `done`. Changing `key` starts again with a fresh tally.
 */
export function useSimulation<T>(ref: RefObject<Element | null>, key: string, init: () => T, step: (tally: T) => void, done: (tally: T) => boolean): T {
  const start = useRef(init);
  start.current = init;
  // The key stands for everything init depends on.
  const box = useMemo(() => ({ key, tally: start.current() }), [key]);
  const [, draw] = useState(0);
  const wait = useRef(0);
  const finished = done(box.tally);
  useLoop(ref, !finished, (dt) => {
    const until = performance.now() + SLICE;
    do step(box.tally);
    while (!done(box.tally) && performance.now() < until);
    // Redraw about ten times a second.
    wait.current += dt;
    if (wait.current > 0.1 || done(box.tally)) {
      wait.current = 0;
      draw((n) => n + 1);
    }
  });
  return box.tally;
}
