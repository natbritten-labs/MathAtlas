'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * A long calculation done on the page in short slices, so that everything goes on moving. `make` returns a
 * generator that yields its answer so far; `key` says when to start again. The old answer is kept until the new
 * calculation has something to show.
 */
export function useSliced<T>(make: () => Generator<T, void>, key: string, slice = 14): { value: T | null; busy: boolean } {
  const [state, setState] = useState<{ key: string; value: T; done: boolean } | null>(null);
  const latest = useRef(make);
  latest.current = make;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const run = latest.current();
    const step = () => {
      const until = performance.now() + slice;
      let newest: { value: T } | null = null;
      let done = false;
      while (!done && performance.now() < until) {
        const next = run.next();
        if (next.done) done = true;
        else newest = { value: next.value };
      }
      if (newest) {
        const { value } = newest;
        setState({ key, value, done });
      } else if (done) setState((s) => (s ? { ...s, key, done } : s));
      if (!done) timer = setTimeout(step, 4);
    };
    timer = setTimeout(step, 0);
    return () => clearTimeout(timer);
  }, [key, slice]);
  return { value: state?.value ?? null, busy: !(state?.key === key && state.done) };
}
