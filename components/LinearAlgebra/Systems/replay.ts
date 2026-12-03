'use client';

import { useMemo, useState } from 'react';
import type { Matrix } from '@/lib/linear-algebra/dense';
import { fFormat, fToNumber } from '@/lib/linear-algebra/fraction';
import { describeRowOp, rref, type EliminationStep, type FMatrix } from '@/lib/linear-algebra/elimination';
import { interpolateRowOp } from '@/lib/linear-algebra/systems';
import { useAnimationLoop } from '../shared/canvas';

/**
 * Replaying Gauss–Jordan elimination on [A | b] as a smooth animation, for the row and column
 * pictures. The position runs continuously from 0 to the number of steps; between two whole numbers
 * the matrix is part-way through that row operation (`interpolateRowOp`), so a line or plane being
 * changed turns smoothly about the solution. A new system resets the replay to the start.
 */

/** Steps per second. */
const SPEED = 0.7;

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export interface Replay {
  /** The augmented matrix at the current moment, in floating point. */
  matrix: Matrix;
  /** Whole steps completed. */
  done: number;
  total: number;
  running: boolean;
  /** True once the replay has left the start (the original system is no longer what is drawn). */
  active: boolean;
  /** The step being animated, or the last one finished; null at the start. */
  step: EliminationStep | null;
  /** That step in words. */
  description: string | null;
  toggle: () => void;
  stepOnce: () => void;
  reset: () => void;
}

export function useReplay(start: FMatrix, columnLimit: number): Replay {
  const key = start.map((r) => r.map(fFormat).join(',')).join(';');
  const steps = useMemo(() => rref(start, { columnLimit }).steps, [start, columnLimit]);
  const total = steps.length;
  const [pos, setPos] = useState(0);
  const [target, setTarget] = useState(0);
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    // A different system: start again (adjusting state during render, as React recommends).
    setSeen(key);
    setPos(0);
    setTarget(0);
  }
  // On the render that notices a new system, the old position must not index the new steps.
  const at = seen !== key ? 0 : Math.min(pos, total);
  const running = at < target;

  useAnimationLoop((dt) => {
    setPos((p) => Math.min(target, p + Math.min(dt, 0.1) * SPEED));
  }, running);

  const whole = Math.min(total, Math.floor(at + 1e-9));
  const frac = whole >= total ? 0 : at - whole;
  const before = whole === 0 ? start : steps[Math.min(whole, total) - 1].matrix;
  const matrix = whole >= total || frac < 1e-9 ? before.map((r) => r.map(fToNumber)) : interpolateRowOp(before, steps[whole].op, ease(frac));
  const current = frac > 1e-9 && whole < total ? steps[whole] : whole > 0 ? steps[whole - 1] : null;

  return {
    matrix,
    done: whole,
    total,
    running,
    active: at > 0,
    step: current,
    description: current ? describeRowOp(current.op) : null,
    toggle: () => {
      if (running) setTarget(at);
      else if (at >= total) {
        setPos(0);
        setTarget(total);
      } else setTarget(total);
    },
    stepOnce: () => {
      if (at >= total) {
        setPos(0);
        setTarget(0);
      } else setTarget(Math.min(total, Math.floor(at + 1e-9) + 1));
    },
    reset: () => {
      setPos(0);
      setTarget(0);
    },
  };
}
