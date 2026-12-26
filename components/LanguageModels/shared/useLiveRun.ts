'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LiveRun, type LiveReport, type LiveSpec } from '@/lib/language-models/live';
import { readWeights } from '@/lib/language-models/weights';

export interface LiveState {
  status: 'idle' | 'starting' | 'running' | 'paused' | 'done' | 'error';
  error?: string;
  where: 'worker' | 'page';
  reports: LiveReport[];
  /** Held-out loss before the first step. */
  initialValid?: number;
  lastSample?: number[];
  /** Samples asked for with `requestSample`, by tag. */
  samples: Record<string, number[]>;
}

type Out = { type: 'report'; report: LiveReport } | { type: 'started'; valid: number } | { type: 'sample'; ids: number[]; tag: string } | { type: 'error'; error: string };

export type LiveRunHandle = ReturnType<typeof useLiveRun>;

/**
 * A live training run with its own worker (so several runs can race side by side). Without workers, the same run
 * goes on the page in short slices.
 */
export function useLiveRun() {
  const [state, setState] = useState<LiveState>({ status: 'idle', where: 'worker', reports: [], samples: {} });
  const worker = useRef<Worker | null>(null);
  const page = useRef<{ run: LiveRun | null; running: boolean; generation: number }>({ run: null, running: false, generation: 0 });

  const handle = useCallback((m: Out) => {
    setState((s) => {
      if (m.type === 'error') return { ...s, status: 'error', error: m.error };
      if (m.type === 'started') return { ...s, status: 'running', initialValid: m.valid };
      if (m.type === 'sample') return { ...s, samples: { ...s.samples, [m.tag]: m.ids } };
      const reports = s.reports.length > 4000 ? [...s.reports.filter((_, i) => i % 2 === 0), m.report] : [...s.reports, m.report];
      return { ...s, reports, lastSample: m.report.sample ?? s.lastSample, status: m.report.done ? 'done' : s.status === 'paused' ? 'paused' : 'running' };
    });
  }, []);

  useEffect(
    () => () => {
      worker.current?.terminate();
      page.current.running = false;
      page.current.generation++;
    },
    [],
  );

  const pageLoop = useCallback(
    (g: number) => {
      const p = page.current;
      if (!p.run || !p.running || g !== p.generation) return;
      const report = p.run.slice(30);
      handle({ type: 'report', report });
      if (report.done) p.running = false;
      else setTimeout(() => pageLoop(g), 16);
    },
    [handle],
  );

  const startOnPage = useCallback(
    async (spec: LiveSpec, from?: string) => {
      setState((s) => ({ ...s, where: 'page' }));
      const p = page.current;
      const g = ++p.generation;
      try {
        let weights: Float32Array | undefined;
        if (from) {
          const r = await fetch(from);
          if (!r.ok) throw new Error(`could not load the starting model (${r.status})`);
          weights = readWeights(await r.arrayBuffer()).model.data as Float32Array;
        }
        if (g !== p.generation) return;
        p.run = new LiveRun({ ...spec, weights: weights ?? spec.weights });
        p.running = true;
        handle({ type: 'started', valid: p.run.validLoss() });
        setTimeout(() => pageLoop(g), 0);
      } catch (e) {
        handle({ type: 'error', error: e instanceof Error ? e.message : String(e) });
      }
    },
    [handle, pageLoop],
  );

  const start = useCallback(
    (spec: LiveSpec, from?: string) => {
      setState((s) => ({ status: 'starting', where: s.where, reports: [], samples: {} }));
      worker.current?.terminate();
      worker.current = null;
      page.current.running = false;
      page.current.generation++;
      try {
        const w = new Worker(new URL('./train.worker.ts', import.meta.url), { type: 'module' });
        w.onmessage = (e: MessageEvent<Out>) => handle(e.data);
        w.onerror = (e) => {
          e.preventDefault?.();
          w.terminate();
          worker.current = null;
          void startOnPage(spec, from);
        };
        worker.current = w;
        w.postMessage({ type: 'start', spec, from });
        setState((s) => ({ ...s, where: 'worker' }));
      } catch {
        void startOnPage(spec, from);
      }
    },
    [handle, startOnPage],
  );

  const pause = useCallback(() => {
    worker.current?.postMessage({ type: 'pause' });
    page.current.running = false;
    setState((s) => (s.status === 'running' ? { ...s, status: 'paused' } : s));
  }, []);

  const resume = useCallback(() => {
    setState((s) => (s.status === 'paused' ? { ...s, status: 'running' } : s));
    if (worker.current) worker.current.postMessage({ type: 'resume' });
    else if (page.current.run && !page.current.running) {
      page.current.running = true;
      pageLoop(page.current.generation);
    }
  }, [pageLoop]);

  const setRate = useCallback((value: number) => {
    worker.current?.postMessage({ type: 'rate', value });
    page.current.run?.setLearningRate(value);
  }, []);

  const requestSample = useCallback(
    (prompt: number[], steps: number, seed: number, tag: string, temperature = 0.8) => {
      if (worker.current) worker.current.postMessage({ type: 'sample', prompt, steps, seed, tag, temperature });
      else if (page.current.run) handle({ type: 'sample', tag, ids: page.current.run.sample(prompt, steps, seed, temperature) });
    },
    [handle],
  );

  return { ...state, start, pause, resume, setRate, requestSample };
}

/**
 * Runs that look after themselves: they start the first time the demo is on screen, stop to wait for the reader at
 * `holdAt` steps, pause while the demo is off screen and go on when it comes back. A run the reader paused stays
 * paused.
 */
export function useSelfRunning(runs: readonly LiveRunHandle[], visible: boolean, start: (() => void) | null, holdAt = Infinity) {
  const begun = useRef(false);
  const held = useRef(false);
  const away = useRef(false);
  const going = runs.some((r) => r.status === 'running');
  const step = Math.min(...runs.map((r) => r.reports[r.reports.length - 1]?.step ?? 0));
  useEffect(() => {
    if (visible && start && !begun.current) {
      begun.current = true;
      start();
    }
  }, [visible, start]);
  useEffect(() => {
    if (going && !visible) {
      away.current = true;
      runs.forEach((r) => r.status === 'running' && r.pause());
    } else if (visible && away.current) {
      away.current = false;
      runs.forEach((r) => r.status === 'paused' && r.resume());
    } else if (going && step >= holdAt && !held.current) {
      held.current = true;
      runs.forEach((r) => r.pause());
    }
    // `runs` is a new array on every render; its state is covered by `going` and `step`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [going, visible, step, holdAt]);
}
