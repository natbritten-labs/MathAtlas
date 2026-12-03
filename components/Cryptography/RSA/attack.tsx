'use client';

import React, { useState } from 'react';
import { INK, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';

/**
 * The step-by-step frame shared by the five attacks in "Textbook Breaks": a list of steps that
 * appear one at a time with Play / Pause / Step / Reset. Each attack starts playing when its tab
 * opens; the first paint shows only step 1 (what Eve sees), on the server and the client alike.
 */

export function useStepper(total: number, secondsPerStep = 1.1, autoplay = true) {
  const [revealed, setRevealed] = useState(1);
  const [running, setRunning] = useState(autoplay);
  const [clock, setClock] = useState(0);
  useAnimationLoop((dt) => {
    const t = clock + dt;
    if (t < secondsPerStep) {
      setClock(t);
      return;
    }
    setClock(0);
    const next = Math.min(total, revealed + 1);
    setRevealed(next);
    if (next >= total) setRunning(false);
  }, running);
  return {
    revealed,
    running,
    done: revealed >= total,
    toggle: () => {
      if (!running && revealed >= total) {
        setRevealed(1);
        setClock(0);
      }
      setRunning((r) => !r);
    },
    step: () => {
      setRunning(false);
      setRevealed((r) => (r >= total ? 1 : r + 1));
    },
    reset: () => {
      setRunning(false);
      setClock(0);
      setRevealed(1);
    },
    /** Start again from step 1 and play (after the inputs change). */
    restart: () => {
      setClock(0);
      setRevealed(1);
      setRunning(true);
    },
  };
}

export type Stepper = ReturnType<typeof useStepper>;

export interface AttackStep {
  title: React.ReactNode;
  body: React.ReactNode;
  /** Colour of the step's border once shown (red for what Eve recovers). */
  colour?: string;
}

/** The steps so far, numbered, the newest outlined. */
export function StepList({ steps, revealed }: { steps: AttackStep[]; revealed: number }) {
  return (
    <ol className="space-y-2">
      {steps.map((s, i) => {
        const shown = i < revealed;
        const newest = i === revealed - 1;
        return (
          <li
            key={i}
            className="min-w-0 rounded-lg border p-2.5 transition-opacity duration-300"
            style={{
              borderColor: shown ? (s.colour ?? 'rgba(148, 163, 184, 0.45)') : 'rgba(148, 163, 184, 0.15)',
              borderWidth: newest ? 2 : 1,
              opacity: shown ? 1 : 0.3,
              background: 'rgba(15, 23, 42, 0.6)',
            }}
          >
            <div className="mb-1 flex items-baseline gap-2 text-xs font-semibold" style={{ color: shown ? (s.colour ?? INK.text) : INK.dim }}>
              <span className="font-mono text-slate-500">{i + 1}</span>
              <span>{s.title}</span>
            </div>
            {shown && <div className="space-y-1 text-xs text-slate-200">{s.body}</div>}
          </li>
        );
      })}
    </ol>
  );
}

export function StepButtons({ stepper }: { stepper: Stepper }) {
  return <SimButtons running={stepper.running} onToggle={stepper.toggle} onStep={stepper.step} onReset={stepper.reset} />;
}

/** The recovered secret beside the true one, shown only at the end as a check. */
export function Reveal({ recovered, truth, same }: { recovered: React.ReactNode; truth: React.ReactNode; same: boolean }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="min-w-0 rounded-md border p-2" style={{ borderColor: 'rgba(248, 113, 113, 0.5)' }}>
        <div className="text-[11px] text-slate-400">Eve recovered</div>
        <div className="break-all text-sm" style={{ color: INK.attack }}>
          {recovered}
        </div>
      </div>
      <div className="min-w-0 rounded-md border border-slate-600 p-2">
        <div className="text-[11px] text-slate-400">The true secret (revealed only now, as a check)</div>
        <div className="break-all text-sm text-slate-200">{truth}</div>
        <div className="mt-1 text-[11px]" style={{ color: same ? INK.attack : INK.public }}>
          {same ? 'Identical: the attack worked.' : 'Different: the attack did not recover it.'}
        </div>
      </div>
    </div>
  );
}
