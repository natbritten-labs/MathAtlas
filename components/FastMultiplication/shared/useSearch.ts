'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchRun, type SearchReport, type SearchStart } from './search';

/**
 * A flip search in a worker, paused while `active` is false. If the worker cannot start, the search runs on the
 * page between frames, in short slices, and `where` says so.
 */
export function useSearch(start: SearchStart, seed: number, active: boolean) {
  const worker = useRef<Worker | null>(null);
  const [where, setWhere] = useState<'worker' | 'page'>('worker');
  const [latest, setLatest] = useState<{ tag: string; report: SearchReport } | null>(null);
  const tag = `${start}-${seed}`;
  const local = useRef<SearchRun | null>(null);

  useEffect(() => {
    try {
      const w = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }: MessageEvent<{ tag: string; report: SearchReport }>) => setLatest(data);
      w.onerror = () => {
        w.terminate();
        worker.current = null;
        setWhere('page');
      };
      worker.current = w;
      return () => {
        w.terminate();
        worker.current = null;
      };
    } catch {
      setWhere('page');
    }
  }, []);

  useEffect(() => {
    if (where === 'worker') worker.current?.postMessage({ type: 'start', start, seed, tag: `${start}-${seed}` });
    else local.current = new SearchRun(start, seed);
  }, [start, seed, where]);

  useEffect(() => {
    if (where === 'worker') {
      worker.current?.postMessage({ type: active ? 'resume' : 'pause' });
      return;
    }
    if (!active) return;
    let timer = 0;
    const go = () => {
      if (local.current) setLatest({ tag: `${start}-${seed}`, report: local.current.slice(30) });
      timer = window.setTimeout(go, 60);
    };
    go();
    return () => window.clearTimeout(timer);
  }, [active, where, start, seed]);

  // Reports from an earlier run are ignored.
  return { report: latest?.tag === tag ? latest.report : null, where };
}
