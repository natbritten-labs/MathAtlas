'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { answers, ColoringSolver, type ColoringProblem, type SolverReport } from '@/lib/coloring-plane/solver';

export interface SolverRun {
  /** What was asked, so that a page can tell an old answer from a new question. */
  key: string;
  report: SolverReport | null;
  where: 'worker' | 'page';
  stopped: boolean;
  failed: boolean;
}

/**
 * Ask the clause-learning solver a question. It works in a background worker when the browser allows one, and in
 * short slices on the page otherwise. A coloring that comes back is checked again here before it is shown.
 */
export function useSolver() {
  const [run, setRun] = useState<SolverRun | null>(null);
  const cancel = useRef<() => void>(() => {});
  useEffect(() => () => cancel.current(), []);

  const start = useCallback((key: string, problem: ColoringProblem, maxConflicts: number) => {
    cancel.current();
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let worker: Worker | null = null;
    cancel.current = () => {
      live = false;
      clearTimeout(timer);
      worker?.terminate();
    };
    const show = (report: SolverReport, where: SolverRun['where']) => {
      if (!live) return;
      const wrong = report.status === 'colorable' && !(report.colors && answers(problem, report.colors));
      setRun({ key, report: wrong ? null : report, where, stopped: false, failed: wrong });
      if (report.status !== 'running') worker?.terminate();
    };
    const here = () => {
      if (!live) return;
      setRun({ key, report: null, where: 'page', stopped: false, failed: false });
      let solver: ColoringSolver | null = null;
      const slice = () => {
        try {
          solver ??= new ColoringSolver(problem, { maxConflicts });
          const report = solver.run(60);
          show(report, 'page');
          if (report.status === 'running') timer = setTimeout(slice, 0);
        } catch {
          setRun({ key, report: null, where: 'page', stopped: false, failed: true });
        }
      };
      timer = setTimeout(slice, 0);
    };
    if (typeof Worker === 'undefined') return here();
    try {
      worker = new Worker(new URL('./coloring.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<SolverReport>) => show(e.data, 'worker');
      // The worker could not start, broke down or sent something unreadable: ask again on the page.
      worker.onerror = worker.onmessageerror = () => {
        worker?.terminate();
        here();
      };
      setRun({ key, report: null, where: 'worker', stopped: false, failed: false });
      worker.postMessage({ problem, maxConflicts });
    } catch {
      here();
    }
  }, []);

  const stop = useCallback(() => {
    cancel.current();
    setRun((r) => (r && !finished(r) ? { ...r, stopped: true } : r));
  }, []);
  const clear = useCallback(() => {
    cancel.current();
    setRun(null);
  }, []);
  return { run, start, stop, clear };
}

export const finished = (r: SolverRun): boolean => r.stopped || r.failed || (!!r.report && r.report.status !== 'running');
