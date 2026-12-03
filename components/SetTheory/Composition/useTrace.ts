'use client';

import { useCallback, useRef, useState } from 'react';
import { useAnimationLoop } from '../shared/canvas';

export interface TraceState {
  /** Which item is being traced (an input, or −1 for "all at once"). */
  item: number;
  /** How far along: 0, 1, …, phases − 1. */
  phase: number;
  running: boolean;
}

/**
 * A short step-by-step highlight: each queued item passes through `phases` phases of `seconds` each,
 * then the next item starts. When the queue runs out the last item stays lit at its final phase until
 * `clear` is called. Only phase changes re-render; the clock lives in a ref.
 */
export function useTrace(phases: number, seconds = 0.6) {
  const [state, setState] = useState<TraceState | null>(null);
  const clock = useRef(0);
  const queue = useRef<number[]>([]);

  useAnimationLoop((dt) => {
    clock.current += Math.min(dt, 0.1);
    if (clock.current < seconds) return;
    clock.current = 0;
    setState((s) => {
      if (!s || !s.running) return s;
      if (s.phase + 1 < phases) return { ...s, phase: s.phase + 1 };
      const next = queue.current.shift();
      if (next !== undefined) return { item: next, phase: 0, running: true };
      return { ...s, running: false };
    });
  }, !!state?.running);

  const start = useCallback((items: readonly number[]) => {
    if (!items.length) return;
    queue.current = items.slice(1);
    clock.current = 0;
    setState({ item: items[0], phase: 0, running: true });
  }, []);

  const clear = useCallback(() => {
    queue.current = [];
    setState(null);
  }, []);

  return { trace: state, start, clear };
}
