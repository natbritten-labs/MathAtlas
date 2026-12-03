'use client';

import { useEffect, useState } from 'react';
import { type TauJob, createTauJob } from '@/lib/langlands/hecke';

/**
 * Ramanujan's τ(n) for n ≤ TAU_MAX, multiplied out from the product
 * q ∏ (1 − qⁿ)²⁴ in exact whole numbers. The work is done once per page, in
 * slices of a few milliseconds, and shared by every demo that asks for it.
 */
export const TAU_MAX = 3600;

let job: TauJob | null = null;
let table: bigint[] | null = null;

export function useTau(): { tau: bigint[] | null; progress: number } {
  const [state, setState] = useState<{ tau: bigint[] | null; progress: number }>({
    tau: table,
    progress: table ? 1 : 0,
  });

  useEffect(() => {
    if (table) {
      setState({ tau: table, progress: 1 });
      return;
    }
    let id = 0;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      if (!table) {
        if (!job) job = createTauJob(TAU_MAX);
        if (job.step(8)) table = job.result();
      }
      if (table) {
        setState({ tau: table, progress: 1 });
        return;
      }
      setState({ tau: null, progress: job ? job.progress() : 0 });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, []);

  return state;
}

/** "2³ × 3 × 5²" from a factorisation. */
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function sup(e: number): string {
  return String(e)
    .split('')
    .map((c) => SUPERSCRIPT[Number(c)])
    .join('');
}

export function formatFactorisation(factors: ReadonlyArray<readonly [number, number]>): string {
  if (factors.length === 0) return '1';
  return factors.map(([p, r]) => (r === 1 ? String(p) : `${p}${sup(r)}`)).join(' × ');
}

export const SKY = 'text-sky-400';
export const EMERALD = 'text-emerald-400';
export const ROSE = 'text-rose-400';
