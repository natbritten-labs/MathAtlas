'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { startJob, type JobInput, type JobName, type JobOutput } from './jobs';

export interface JobState<K extends JobName> {
  /** What was asked, so that a page can tell an old answer from a new question. */
  key: string;
  value: JobOutput<K> | null;
  status: 'running' | 'done' | 'stopped' | 'failed';
  where: 'worker' | 'page';
}

/** Run a job in a background worker, or in slices on the page when no worker will start. A new job replaces the old one. */
export function useJob<K extends JobName>(name: K) {
  const [state, setState] = useState<JobState<K> | null>(null);
  const cancel = useRef<() => void>(() => {});
  useEffect(() => () => cancel.current(), []);

  const start = useCallback((key: string, input: JobInput<K>) => {
    cancel.current();
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let worker: Worker | null = null;
    cancel.current = () => {
      live = false;
      clearTimeout(timer);
      worker?.terminate();
    };
    const tell = (change: Partial<JobState<K>>) => live && setState((s) => ({ key, value: null, status: 'running', where: 'worker', ...(s?.key === key ? s : {}), ...change }));
    const here = () => {
      if (!live) return;
      setState({ key, value: null, status: 'running', where: 'page' });
      const job = startJob(name, input);
      const slice = () => {
        try {
          const r = job.next();
          if (r.done) return tell({ status: 'done' });
          tell({ value: structuredClone(r.value) });
          timer = setTimeout(slice, 0);
        } catch {
          tell({ status: 'failed' });
        }
      };
      timer = setTimeout(slice, 0);
    };
    setState({ key, value: null, status: 'running', where: 'worker' });
    if (typeof Worker === 'undefined') return here();
    try {
      worker = new Worker(new URL('./logic.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<{ value?: JobOutput<K>; done?: boolean }>) => {
        if (e.data.done) {
          tell({ status: 'done' });
          worker?.terminate();
        } else tell({ value: e.data.value });
      };
      // The worker could not start or broke down: do the work on the page instead.
      worker.onerror = worker.onmessageerror = () => {
        worker?.terminate();
        here();
      };
      worker.postMessage({ name, input });
    } catch {
      here();
    }
  }, [name]);

  const stop = useCallback(() => {
    cancel.current();
    setState((s) => (s?.status === 'running' ? { ...s, status: 'stopped' } : s));
  }, []);
  return { state, start, stop };
}
