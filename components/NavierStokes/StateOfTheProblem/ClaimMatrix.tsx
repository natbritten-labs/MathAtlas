'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { CLAY_STATEMENTS, clayVerdict, type ResultShape } from '@/lib/navier-stokes/status';

/**
 * Describe a result and see which Clay statement it would settle. Real results and claims can be
 * loaded as starting points.
 */

const PRESETS: { id: string; label: string; shape: ResultShape; note: string }[] = [
  {
    id: 'openai',
    label: 'OpenAI, September 2026',
    shape: { equation: 'navier-stokes', where: 'space', start: 'smooth', force: 'smooth', outcome: 'one flow breaks down' },
    note: 'A Lean proof, re-checked independently, not yet refereed. It covers the periodic version too.',
  },
  {
    id: 'ab',
    label: 'Alpöge–Buckmaster, November 2026',
    shape: { equation: 'navier-stokes', where: 'space', start: 'smooth', force: 'none', outcome: 'one flow breaks down' },
    note: 'A claim, not refereed. The periodic version is claimed too.',
  },
  {
    id: 'abc',
    label: 'Albritton–Brué–Colombo, 2022',
    shape: { equation: 'navier-stokes', where: 'space', start: 'smooth', force: 'singular', outcome: 'two solutions from one start' },
    note: 'A refereed theorem. The fluid starts from rest.',
  },
  {
    id: 'elgindi',
    label: 'Elgindi, 2021',
    shape: { equation: 'euler', where: 'space', start: 'rough', force: 'none', outcome: 'one flow breaks down' },
    note: 'A refereed theorem.',
  },
  {
    id: 'chen-hou',
    label: 'Chen–Hou, 2022',
    shape: { equation: 'euler', where: 'wall', start: 'smooth', force: 'none', outcome: 'one flow breaks down' },
    note: 'A computer-assisted proof, partly refereed.',
  },
];

const SAME = (a: ResultShape, b: ResultShape) => (Object.keys(a) as (keyof ResultShape)[]).every((k) => a[k] === b[k]);

export function ClaimMatrix() {
  const [shape, setShape] = useState<ResultShape>(PRESETS[0].shape);
  const set = <K extends keyof ResultShape>(key: K, value: ResultShape[K]) => setShape((s) => ({ ...s, [key]: value }));
  const verdict = clayVerdict(shape);
  const match = PRESETS.find((p) => SAME(p.shape, shape));

  const row = <K extends keyof ResultShape>(key: K, title: string, options: { value: ResultShape[K] & string; label: string }[]) => (
    <div>
      <p className="mb-1.5 text-sm text-muted-foreground">{title}</p>
      <OptionGroup aria-label={title} options={options} value={shape[key] as ResultShape[K] & string} onValueChange={(v) => set(key, v)} />
    </div>
  );

  return (
    <DemoFrame>
      <div className="grid grid-cols-4 gap-2 p-4" aria-label="The four Clay statements">
        {CLAY_STATEMENTS.map((s) => {
          const state = verdict.settles === s.id ? 'settled' : verdict.refutes === s.id ? 'refuted' : 'open';
          const look = state === 'settled' ? 'border-emerald-500 bg-emerald-500/10' : state === 'refuted' ? 'border-rose-500 bg-rose-500/10' : 'border-border';
          return (
            <div key={s.id} className={`rounded-lg border p-2 text-center ${look}`}>
              <div className="font-mono text-2xl font-semibold">{s.id}</div>
              <div className="mt-1 text-xs text-muted-foreground">{s.kind === 'breakdown' ? 'breakdown' : 'smooth'}</div>
              <div className="text-xs text-muted-foreground">{s.domain === 'ℝ³' ? 'all space' : 'periodic'}</div>
              <div className={`mt-1 text-xs font-semibold ${state === 'settled' ? 'text-emerald-500' : state === 'refuted' ? 'text-rose-500' : 'text-muted-foreground'}`}>
                {state === 'settled' ? 'would hold' : state === 'refuted' ? 'would fail' : 'untouched'}
              </div>
            </div>
          );
        })}
      </div>
      <DemoControls>
        <div>
          <p className="mb-1.5 text-sm text-muted-foreground">Start from a real result or claim</p>
          <OptionGroup
            aria-label="Real results and claims"
            options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            value={match?.id ?? ''}
            onValueChange={(id) => setShape(PRESETS.find((p) => p.id === id)!.shape)}
          />
        </div>
        {row('outcome', 'What it shows', [
          { value: 'one flow breaks down', label: 'One flow breaks down' },
          { value: 'every flow stays smooth', label: 'Every flow stays smooth' },
          { value: 'two solutions from one start', label: 'Two solutions, one start' },
        ])}
        {row('equation', 'Equation', [
          { value: 'navier-stokes', label: 'Navier–Stokes' },
          { value: 'euler', label: 'Euler (no viscosity)' },
        ])}
        {row('where', 'Where the fluid is', [
          { value: 'space', label: 'All of space' },
          { value: 'torus', label: 'Periodic box' },
          { value: 'wall', label: 'Beside a wall' },
        ])}
        {row('start', 'Starting velocity', [
          { value: 'smooth', label: 'Smooth' },
          { value: 'rough', label: 'Rough' },
        ])}
        {row('force', 'Outside force', [
          { value: 'none', label: 'None' },
          { value: 'smooth', label: 'Smooth' },
          { value: 'singular', label: 'Singular' },
        ])}
        <DemoCallout>
          {`${verdict.settles ? `A correct proof of this would settle statement (${verdict.settles})${verdict.refutes ? ` and show that (${verdict.refutes}) is false` : ''}.` : 'This would not settle any of the four statements.'} ${verdict.reason}${match ? ` ${match.label}: ${match.note}` : ''}`}
        </DemoCallout>
        <DemoNote>The coloured boxes show what follows if the result described is correct. They do not say that it is.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
