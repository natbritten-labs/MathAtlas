'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { train, type Progress, type TrainingJob } from '@/lib/game-theory/training';

/** Train in a worker, or a slice at a time on the page where workers are missing. A new job replaces the old one. */
export function useTraining(): { progress: Progress | null; running: boolean; start: (job: TrainingJob) => void; stop: () => void } {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [running, setRunning] = useState(false);
  const cancel = useRef<() => void>(() => {});
  const stop = useCallback(() => {
    cancel.current();
    cancel.current = () => {};
    setRunning(false);
  }, []);
  useEffect(() => () => cancel.current(), []);

  const start = useCallback((job: TrainingJob) => {
    cancel.current();
    setProgress(null);
    setRunning(true);
    const show = (p: Progress) => {
      setProgress(p);
      if (p.done) setRunning(false);
    };
    const onPage = () => {
      const steps = train(job);
      let timer: ReturnType<typeof setTimeout>;
      const go = () => {
        const next = steps.next();
        if (next.done) return;
        show(next.value);
        timer = setTimeout(go, 0);
      };
      timer = setTimeout(go, 0);
      cancel.current = () => clearTimeout(timer);
    };
    if (typeof Worker === 'undefined') { onPage(); return; }
    try {
      const worker = new Worker(new URL('./poker.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<Progress>) => { show(e.data); if (e.data.done) worker.terminate(); };
      worker.onerror = () => { worker.terminate(); onPage(); };
      cancel.current = () => worker.terminate();
      worker.postMessage(job);
    } catch {
      onPage();
    }
  }, []);

  return { progress, running, start, stop };
}
