'use client';

import React from 'react';
import { DemoCallout, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fromColumns, matMul, norm, transpose, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { formatSci, orthogonalityLoss, type GramSchmidtStage } from '@/lib/linear-algebra/orthogonality';
import { BASIS, INK } from '../shared/canvas';
import { MatrixView } from '../shared/MatrixView';
import { Key, Legend, SimButtons } from '../shared/ui';
import { show } from '../Rank/space3d';
import { picture, stageLine, stageStory } from './gsPicture';

/** Rounding-level values are shown as ≈ 0 here; the third demo is where their size matters. */
const lossText = (x: number) => (x < 1e-14 ? '≈ 0' : formatSci(x));

/**
 * The numbers beside a Gram–Schmidt picture: Play / Pause / Step / Reset, the running list of stages
 * (the current one highlighted), the story of the current stage, Q so far and QᵀQ.
 */
export function GsReadout({
  vectors,
  stages,
  k,
  running,
  onToggle,
  onStep,
  onReset,
  note,
}: {
  vectors: Vec[];
  stages: GramSchmidtStage[];
  k: number;
  running: boolean;
  onToggle: () => void;
  onStep: () => void;
  onReset: () => void;
  note: React.ReactNode;
}) {
  const shown = Math.min(k, stages.length);
  const pic = picture(stages, shown, vectors[0].length);
  const lines = stages.slice(0, shown).map((s) => stageLine(s, stages));
  const Q: Matrix | null = pic.qs.length > 0 ? fromColumns(pic.qs) : null;
  const QtQ = Q ? (matMul(transpose(Q), Q) as Matrix) : null;
  const story = stageStory(pic.current, stages, vectors);
  const dependent = pic.current?.kind === 'dependent';

  return (
    <>
      <SimButtons running={running} onToggle={onToggle} onStep={onStep} onReset={onReset}>
        <span className="text-sm text-muted-foreground">
          Stage {shown} of {stages.length}
        </span>
      </SimButtons>
      <DemoCallout tone={dependent ? 'amber' : undefined}>{story}</DemoCallout>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <ol className="min-h-[3rem] space-y-0.5 rounded-lg border border-slate-700/60 bg-slate-900/50 p-3 font-mono text-xs text-slate-300" aria-label="The stages so far" aria-live="polite">
          {lines.length === 0 && <li className="text-slate-500">The stages will be listed here.</li>}
          {lines.map((line, i) => (
            <li key={i} className={i === lines.length - 1 ? 'rounded bg-indigo-500/20 px-1 text-slate-100' : 'px-1'}>
              {line}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-start gap-4">
          {Q && <MatrixView label="Q so far =" entries={Q} columnColours={BASIS} digits={2} size="sm" />}
          {QtQ && <MatrixView label="QᵀQ =" entries={QtQ} digits={2} size="sm" />}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <DemoStat label="orthonormal vectors so far" value={pic.qs.length} />
        <DemoStat label="‖QᵀQ − I‖" value={Q ? lossText(orthogonalityLoss(Q)) : '—'} />
        <DemoStat label="length of the current remainder" value={pic.remainder ? show(norm(pic.remainder)) : '—'} />
      </div>
      <Legend>
        <Key colour={INK.vector}>the input being worked on</Key>
        <Key colour={INK.projection}>its shadows on the q’s found so far</Key>
        <Key colour={INK.error}>the remainder: what is new</Key>
        <Key colour={INK.e1}>q₁</Key>
        <Key colour={INK.e2}>q₂</Key>
        {vectors[0].length === 3 && <Key colour={INK.e3}>q₃</Key>}
      </Legend>
      <DemoNote>{note}</DemoNote>
    </>
  );
}
