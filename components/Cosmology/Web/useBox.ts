'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { makeGrower, sizeAt, STEPS, type BoxPlan, type Frame, type GrowOrder, type Grown } from '@/lib/cosmology/web';
import { useRunning, useSimLoop } from '../shared/kit';

/** Steps between two pictures while the boxes hurry to a moment, a few pictures each second on a phone. */
const STRIDE = 3;

/**
 * Boxes of matter that grow from the first ripples to today. All the work is done in a worker, one
 * short order at a time, so that the page stays free; the page only draws what comes back. `key`
 * names the recipe, and a new one grows as far as the old one had.
 */
export function useBox(plans: () => BoxPlan[], key: string, ref: RefObject<Element | null>, pace = 14) {
  const [playing, setPlaying] = useState(false);
  const [goal, setGoal] = useState(STEPS);
  const [near, setNear] = useState(false);
  const [moves] = useRunning();
  /** The boxes on show. */
  const [shown, setShown] = useState<{ frames: Frame[]; step: number; version: number }>({ frames: [], step: 0, version: 0 });
  /** Recipe and step of the boxes in the worker, which may be ahead of the picture. */
  const [held, setHeld] = useState({ key: '', step: 0 });
  /** The order that is out, if any. */
  const out = useRef<{ id: number; key: string; to: number; show: boolean } | null>(null);
  const ids = useRef(0);
  const debt = useRef(0);
  const again = useRef(false);
  const latest = useRef(plans);
  latest.current = plans;
  const hand = useRef<((order: GrowOrder) => void) | null>(null);
  const stopHand = useRef<() => void>(() => {});

  const take = useCallback((g: Grown) => {
    const o = out.current;
    if (!o || o.id !== g.id) return;
    out.current = null;
    setHeld({ key: o.key, step: g.step });
    if (o.show) setShown((s) => ({ frames: g.frames, step: g.step, version: s.version + 1 }));
  }, []);
  const send = useCallback((order: GrowOrder) => {
    if (!hand.current) {
      const here = () => {
        const grow = makeGrower();
        let timer: ReturnType<typeof setTimeout> | undefined;
        hand.current = (o) => { timer = setTimeout(() => take(grow(o)), 0); };
        stopHand.current = () => clearTimeout(timer);
      };
      if (typeof Worker === 'undefined') here();
      else {
        try {
          const w = new Worker(new URL('./grow.worker.ts', import.meta.url), { type: 'module' });
          w.onmessage = (e: MessageEvent<Grown>) => take(e.data);
          w.onerror = () => {
            w.terminate();
            here();
            // Whatever the worker held is lost: start again.
            out.current = null;
            setHeld((h) => ({ key: '', step: h.step }));
          };
          hand.current = (o) => w.postMessage(o);
          stopHand.current = () => w.terminate();
        } catch {
          here();
        }
      }
    }
    hand.current!(order);
  }, [take]);
  useEffect(() => () => {
    stopHand.current();
    hand.current = null;
    out.current = null;
  }, []);
  const ask = (to: number, fresh: boolean, show: boolean) => {
    out.current = { id: ++ids.current, key, to, show };
    send({ id: ids.current, to, plans: fresh ? latest.current() : undefined });
  };

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  const stale = held.key !== key || held.step > goal;
  const hurrying = near && !playing && (stale || held.step < goal);
  // Hurry to the wanted moment, one order after another. The first time every picture is shown; after
  // that the old one stays until the new one is ready, unless the same boxes simply go on.
  useEffect(() => {
    if (!hurrying || out.current) return;
    const to = Math.min(goal, stale ? 1 : held.step + STRIDE);
    const goesOn = !stale && shown.step === held.step;
    ask(to, stale, to === goal || (moves && (shown.version === 0 || goesOn)));
    // `ask` reads the recipe that `key` names.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hurrying, held, goal, stale, moves, shown]);

  useSimLoop((dt) => {
    debt.current = Math.min(2, debt.current + dt * pace);
    if (debt.current < 1 || out.current) return;
    debt.current--;
    if (again.current || held.key !== key) {
      again.current = false;
      ask(0, true, true);
    } else if (held.step >= STEPS) stop();
    else ask(held.step + 1, false, true);
  }, playing, ref);
  const stop = () => {
    // A step that is on its way still counts.
    setGoal(Math.max(1, out.current?.to ?? held.step));
    setPlaying(false);
  };
  const play = (fresh: boolean) => {
    again.current = fresh;
    setPlaying(true);
  };
  return {
    boxes: shown.frames,
    version: shown.version,
    a: sizeAt(shown.step),
    playing,
    ready: shown.version > 0,
    /** Share of the way to the wanted moment while the boxes hurry there, else null. */
    progress: hurrying ? (stale ? 0 : held.step / goal) : null,
    toggle: () => (playing ? stop() : play(held.step >= STEPS)),
    replay: () => play(true),
    finish: () => {
      setPlaying(false);
      setGoal(STEPS);
    },
  };
}
