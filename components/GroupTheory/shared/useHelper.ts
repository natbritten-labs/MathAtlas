'use client';

import { useCallback, useEffect, useRef } from 'react';
import { adoptGroups, isListed } from '@/lib/group-theory/catalogue';
import { perform, type Given, type Result, type TaskName } from '@/lib/group-theory/tasks';

interface Job {
  kind: TaskName;
  given: Given<TaskName>;
  done: (result: never) => void;
}
/** Long enough for the page to show that it is working before it stops to work. */
const PAUSE = 40;

/**
 * Hands long work to a worker, so that the page goes on moving. Where a worker cannot be had, the
 * page does the work itself after a moment. A new request of a kind replaces an unfinished one of
 * the same kind if `replace` is set. Requests that are dropped are never answered.
 */
export function useHelper() {
  const worker = useRef<Worker | null>(null);
  const broken = useRef(typeof Worker === 'undefined');
  const jobs = useRef(new Map<number, Job>());
  const last = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const stop = useCallback(() => {
    worker.current?.terminate();
    worker.current = null;
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);
  useEffect(() => () => {
    stop();
    jobs.current.clear();
  }, [stop]);

  return useCallback(<K extends TaskName>(kind: K, given: Given<K>, { replace = false } = {}): Promise<Result<K>> => new Promise((done) => {
    const finish = (id: number, result: unknown) => {
      const job = jobs.current.get(id);
      jobs.current.delete(id);
      job?.done(result as never);
    };
    const here = (id: number) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        const job = jobs.current.get(id);
        if (job) finish(id, perform(job.kind, job.given));
      }, PAUSE);
      timers.current.add(timer);
    };
    const send = (id: number) => {
      const job = jobs.current.get(id)!;
      if (broken.current) return here(id);
      try {
        if (!worker.current) {
          const w = new Worker(new URL('./group.worker.ts', import.meta.url), { type: 'module' });
          w.onmessage = (e: MessageEvent<{ id: number; result: unknown }>) => finish(e.data.id, e.data.result);
          w.onerror = () => {
            broken.current = true;
            stop();
            [...jobs.current.keys()].forEach(here);
          };
          worker.current = w;
        }
        worker.current.postMessage({ id, kind: job.kind, given: job.given });
      } catch {
        broken.current = true;
        here(id);
      }
    };
    if (replace && [...jobs.current.values()].some((j) => j.kind === kind)) {
      stop();
      for (const [id, j] of jobs.current) if (j.kind === kind) jobs.current.delete(id);
      [...jobs.current.keys()].forEach(send);
    }
    const id = ++last.current;
    jobs.current.set(id, { kind, given, done: done as Job['done'] });
    send(id);
  }), [stop]);
}

/** Orders whose lists take less than a frame or so to work out. */
const QUICK = 23;
/** Makes sure that the groups of an order are listed, so that `groupsOfOrder` answers at once. The callback runs straight away if they are. */
export function useGroupList() {
  const ask = useHelper();
  return useCallback((n: number, then: () => void) => {
    if (n <= QUICK || isListed(n)) return then();
    void ask('order', n).then(({ groups, names }) => {
      adoptGroups(n, groups, names);
      then();
    });
  }, [ask]);
}
