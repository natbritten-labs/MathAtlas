'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { serve, type Ask, type Frame, type TunnelRunner } from '@/lib/cellular-automata/wind-tunnel';
import { useSimLoop } from '../shared/Kit';

/** Runs the tunnel in a worker, or in smaller portions on the page when no worker will start. One request is under way at a time. */
export function useTunnel(running: boolean, box: RefObject<Element | null>, onFrame: (f: Frame) => void) {
  const [where, setWhere] = useState<'worker' | 'page'>('worker');
  const worker = useRef<Worker | null>(null);
  const here = useRef<TunnelRunner | null>(null);
  const waiting = useRef(false);
  /** Everything needed to build the present tunnel again if the worker breaks down. */
  const story = useRef<Ask[]>([]);
  const draw = useRef(onFrame);
  draw.current = onFrame;
  useEffect(() => {
    let w: Worker | null = null;
    const fallBack = () => {
      w?.terminate();
      worker.current = null;
      waiting.current = false;
      here.current = null;
      for (const ask of story.current) here.current = serve(here.current, ask).runner;
      setWhere('page');
    };
    try {
      w = new Worker(new URL('./tunnel.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<Frame>) => {
        waiting.current = false;
        draw.current(e.data);
      };
      w.onerror = w.onmessageerror = fallBack;
      worker.current = w;
      waiting.current = false;
      for (const ask of story.current) w.postMessage(ask);
    } catch {
      fallBack();
    }
    return () => {
      w?.terminate();
      worker.current = null;
    };
  }, []);
  const send = useCallback((ask: Ask) => {
    if (ask.kind === 'start') story.current = [ask];
    else if (ask.kind !== 'run') story.current.push(ask);
    if (worker.current) worker.current.postMessage(ask);
    else here.current = serve(here.current, ask).runner;
  }, []);
  useSimLoop(
    () => {
      if (waiting.current || !story.current.length) return;
      if (worker.current) {
        waiting.current = true;
        worker.current.postMessage({ kind: 'run', steps: 14 } satisfies Ask);
      } else if (here.current) draw.current(here.current.run(8));
    },
    running,
    box,
  );
  return { send, where };
}
