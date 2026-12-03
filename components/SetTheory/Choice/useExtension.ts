'use client';

import { useMemo, useRef, useState } from 'react';
import { blockedCandidates, greedyExtend, type CanAdd } from '@/lib/set-theory/choice';
import { useAnimationLoop } from '../shared/canvas';

/** Steps per second while playing. */
const RATE = 1.4;
/** Stands for "every step": the finished maximal object. */
const ALL = 1_000_000;

/**
 * "Extend until nothing more fits", step by step. The candidates 0, …, n − 1 are tried in `order`;
 * `step` additions are shown (the finished, maximal object on first paint). The reader can shuffle
 * the order, or tap an available candidate to add it next by hand. `canAdd` must be memoised.
 */
export function useExtension(n: number, canAdd: CanAdd, initialOrder: readonly number[]) {
  const [order, setOrder] = useState<number[]>(() => initialOrder.slice());
  const [step, setStep] = useState(ALL);
  const [running, setRunning] = useState(false);
  const carry = useRef(0);

  const extension = useMemo(() => greedyExtend(order, canAdd), [order, canAdd]);
  const total = extension.length;
  const shown = Math.min(step, total);
  const chosen = useMemo(() => extension.slice(0, shown), [extension, shown]);
  const blocked = useMemo(() => blockedCandidates(n, chosen, canAdd), [n, chosen, canAdd]);

  useAnimationLoop((dt) => {
    carry.current += Math.min(dt, 0.1) * RATE;
    if (carry.current < 1) return;
    carry.current -= 1;
    const next = Math.min(total, shown + 1);
    setStep(next);
    if (next >= total) setRunning(false);
  }, running);

  return {
    order,
    chosen,
    blocked,
    shown,
    total,
    done: shown >= total,
    running,
    /** The candidate added at the latest step, or null at the start. */
    latest: shown > 0 ? extension[shown - 1] : null,
    toggle: () => {
      carry.current = 0;
      if (shown >= total) setStep(0);
      setRunning((r) => !r);
    },
    stepOnce: () => {
      setRunning(false);
      setStep(shown >= total ? 1 : shown + 1);
    },
    reset: () => {
      setRunning(false);
      carry.current = 0;
      setStep(0);
    },
    /** Use a new order (after a shuffle or a change of structure) and show the finished result. */
    load: (next: readonly number[]) => {
      setRunning(false);
      setOrder(next.slice());
      setStep(ALL);
    },
    /** Add candidate i next, if it still fits: it moves to just after the chosen ones in the order. */
    addByHand: (i: number) => {
      if (chosen.includes(i) || blocked.includes(i) || i < 0 || i >= n) return;
      setRunning(false);
      setOrder([...chosen, i, ...order.filter((x) => x !== i && !chosen.includes(x))]);
      setStep(shown + 1);
    },
  };
}
