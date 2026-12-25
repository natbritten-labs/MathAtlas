'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { Edge } from '@/lib/graph-theory/graph';
import { ForceLayout } from '@/lib/graph-theory/layout';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import type { FromLayout, ToLayout } from './layout.worker';
import type { Net } from './netPainter';

/**
 * A live force layout for a network, in a worker, or on this thread if the worker fails. Call `tick` before
 * each picture: it asks for the next positions, and says whether any have come in since the last call.
 */
export function useLayout(net: Net, edges: readonly Edge[], seed: number) {
  const hold = useRef<{ v: number; x: number; y: number } | null>(null);
  const warm = useRef(0);
  const state = useRef<{ ask: () => void; busy: boolean; heat: number; ms: number; fresh: boolean }>({ ask: () => {}, busy: false, heat: 1, ms: 0, fresh: true });

  useEffect(() => {
    let worker: Worker | null = null;
    let over = false;
    const s = state.current;
    s.heat = 1;
    s.busy = false;
    const here = () => {
      const l = new ForceLayout(net.n, edges, makeRandom(seed), net.x.some((v) => v) ? { x: net.x, y: net.y } : undefined, 24);
      s.ask = () => {
        const t = performance.now();
        l.heat = Math.max(l.heat, warm.current);
        warm.current = 0;
        l.held.clear();
        const h = hold.current;
        if (h) {
          l.held.add(h.v);
          l.x[h.v] = h.x;
          l.y[h.v] = h.y;
        }
        l.step();
        net.x.set(l.x);
        net.y.set(l.y);
        s.heat = l.heat;
        s.fresh = true;
        s.ms = performance.now() - t;
      };
      s.busy = false;
    };
    try {
      worker = new Worker(new URL('./layout.worker.ts', import.meta.url), { type: 'module' });
      worker.onerror = () => {
        worker?.terminate();
        if (!over) here();
      };
      worker.onmessage = ({ data }: MessageEvent<FromLayout>) => {
        if (over) return;
        net.x.set(data.x);
        net.y.set(data.y);
        const h = hold.current;
        if (h) [net.x[h.v], net.y[h.v]] = [h.x, h.y];
        s.heat = data.heat;
        s.fresh = true;
        s.ms = data.ms;
        s.busy = false;
      };
      worker.postMessage({ kind: 'start', n: net.n, edges: [...edges], seed } satisfies ToLayout);
      s.ask = () => {
        if (s.busy) return;
        s.busy = true;
        worker?.postMessage({ kind: 'step', hold: hold.current, warm: warm.current } satisfies ToLayout);
        warm.current = 0;
      };
    } catch {
      here();
    }
    return () => {
      over = true;
      worker?.terminate();
      s.ask = () => {};
    };
  }, [net, edges, seed]);

  const tick = useCallback(() => {
    const s = state.current;
    if (s.heat > 0.02 || hold.current || warm.current) s.ask();
    const { fresh, ms } = s;
    s.fresh = false;
    return { fresh, ms };
  }, []);
  const grab = useCallback((v: number, to: { x: number; y: number } | null) => {
    hold.current = to && { v, ...to };
    warm.current = Math.max(warm.current, 0.35);
    if (to) [net.x[v], net.y[v]] = [to.x, to.y];
    state.current.fresh = true;
  }, [net]);
  const stir = useCallback((heat = 0.7) => void (warm.current = heat), []);
  return { tick, grab, stir };
}
