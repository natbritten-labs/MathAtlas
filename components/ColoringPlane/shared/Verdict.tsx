'use client';

import React from 'react';
import { DemoStat } from '@/components/shared/DemoControls';
import { finished, type SolverRun } from './useSolver';
import { whole } from './Kit';

const WORDS = { running: 'working…', colorable: 'colorable', impossible: 'impossible', 'gave-up': 'gave up' } as const;

/** The solver's answer in one word, how hard it was, and where it ran. */
export function Verdict({ run }: { run: SolverRun | null }) {
  const word = !run ? 'not asked' : run.failed ? 'failed' : run.stopped ? 'stopped' : run.report ? WORDS[run.report.status] : WORDS.running;
  return (
    <div className="grid grid-cols-2 gap-3" aria-live="polite">
      <DemoStat value={word} label={run && finished(run) ? 'the solver’s answer' : 'the solver'} />
      <DemoStat value={whole(run?.report?.conflicts ?? 0)} label={`dead ends met${run ? `, ${run.where === 'worker' ? 'in the background' : 'on this page, without a background worker'}` : ''}`} />
    </div>
  );
}
