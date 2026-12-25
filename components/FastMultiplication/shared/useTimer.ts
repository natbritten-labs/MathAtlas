'use client';

import { useEffect, useRef, useState } from 'react';
import { runJob, type Job, type Timing } from './timing';

/**
 * Run timing jobs one at a time in a worker, so the page stays responsive. If the worker cannot start, jobs run
 * on the page's own thread instead, between frames, and `where` says so.
 */
export function useTimer() {
  const worker = useRef<Worker | null>(null);
  const waiting = useRef(new Map<number, { job: Job; resolve: (t: Timing) => void }>());
  const next = useRef(1);
  const [where, setWhere] = useState<'worker' | 'page'>('worker');

  useEffect(() => {
    let w: Worker | null = null;
    try {
      w = new Worker(new URL('./timing.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }: MessageEvent<{ id: number; timing: Timing }>) => {
        waiting.current.get(data.id)?.resolve(data.timing);
        waiting.current.delete(data.id);
      };
      w.onerror = () => {
        w?.terminate();
        worker.current = null;
        setWhere('page');
        // Finish anything the worker was holding here instead.
        for (const { job, resolve } of waiting.current.values()) setTimeout(() => resolve(runJob(job)), 16);
        waiting.current.clear();
      };
      worker.current = w;
    } catch {
      setWhere('page');
    }
    const pending = waiting.current;
    return () => {
      w?.terminate();
      worker.current = null;
      pending.clear();
    };
  }, []);

  const time = (job: Job): Promise<Timing> =>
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

  return { time, where };
}
