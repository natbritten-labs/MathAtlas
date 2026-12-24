import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Works through a list of slow sums one at a time once the demo is on screen, so the page stays
 * responsive and the reader sees the answers arrive. Results are kept for as long as the page is open.
 */
export function useProgress<T>(cache: T[], count: number, compute: (i: number) => T, ref: RefObject<Element | null>): number {
  const [done, setDone] = useState(cache.length);
  const work = useRef(compute);
  work.current = compute;
  useEffect(() => {
    const el = ref.current;
    if (!el || cache.length >= count) return;
    let timer = 0;
    let seen = false;
    const next = () => {
      if (!seen || cache.length >= count) return;
      cache.push(work.current(cache.length));
      setDone(cache.length);
      timer = window.setTimeout(next, 16);
    };
    const io = new IntersectionObserver(([e]) => {
      window.clearTimeout(timer);
      seen = e.isIntersecting;
      if (seen) timer = window.setTimeout(next, 16);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      seen = false;
    };
  }, [cache, count, ref]);
  return done;
}
