'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { runJob, type Job, type Timing } from './timing';

interface Waiting {
  job: Job;
  resolve: (t: Timing | null) => void;
}

/**
 * Run timing jobs one at a time in a worker, so the page stays responsive. `cancel` stops the running job at once by
 * ending the worker; its promise, and any other waiting, resolve to null. If the worker cannot start, jobs run on the
 * page's own thread instead, between frames, and `where` says so.
 */
export function useTimer() {
  const worker = useRef<Worker | null>(null);
  const waiting = useRef(new Map<number, Waiting>());
  const next = useRef(1);
  const [where, setWhere] = useState<'worker' | 'page'>('worker');

  const start = useCallback(() => {
    try {
      const w = new Worker(new URL('./timing.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }: MessageEvent<{ id: number; timing: Timing }>) => {
        waiting.current.get(data.id)?.resolve(data.timing);
        waiting.current.delete(data.id);
      };
      w.onerror = () => {
        w.terminate();
        if (worker.current !== w) return;
        worker.current = null;
        setWhere('page');
        // Finish anything the worker was holding here instead.
        const held = [...waiting.current.values()];
        waiting.current.clear();
        for (const { job, resolve } of held) setTimeout(() => resolve(runJob(job)), 16);
      };
      worker.current = w;
    } catch {
      setWhere('page');
    }
  }, []);

  const drop = useCallback(() => {
    worker.current?.terminate();
    worker.current = null;
    const held = [...waiting.current.values()];
    waiting.current.clear();
    for (const { resolve } of held) resolve(null);
  }, []);

  useEffect(() => {
    start();
    return drop;
  }, [start, drop]);

  const cancel = useCallback(() => {
    if (!waiting.current.size) return;
    drop();
    start();
  }, [start, drop]);

  const time = (job: Job): Promise<Timing | null> =>
    new Promise((resolve) => {
      const w = worker.current;
      if (!w) {
        setTimeout(() => resolve(runJob(job)), 16);
        return;
      }
      const id = next.current++;
      waiting.current.set(id, { job, resolve });
      w.postMessage({ id, job });
    });

  return { time, cancel, where };
}
