'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoStat } from '@/components/shared/DemoControls';
import { fFormat, type Fraction } from '@/lib/linear-algebra/fraction';
import { describeRowOp, type RowOp } from '@/lib/linear-algebra/elimination';
import { describeBackStep, formatEquation, planElimination, solutionText } from '@/lib/linear-algebra/systems';
import { MatrixView } from '../shared/MatrixView';
import { BASIS, INK, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';

/**
 * Forward elimination and back-substitution on one augmented matrix [A | b], in exact fractions, one
 * step at a time: the matrix with its pivot ringed and changed row shaded, the same rows written as
 * equations, the operation in words, and at the end the solution, the contradiction or the
 * parametric form. Mount with a key on the system so a new one starts from step 0.
 */

/** Seconds per step when playing. */
const BEAT = 1.3;

const changedRow = (op: RowOp) => (op.kind === 'add' ? op.target : op.i);

function opReason(op: RowOp): string {
  if (op.kind === 'swap') return 'The pivot position holds 0, so swap in a row that has something there.';
  if (op.kind === 'add') return 'Subtract a multiple of the pivot row to clear the entry below the pivot.';
  return 'Scale the row.';
}

export function EliminationRun({ aug }: { aug: Fraction[][] }) {
  const n = aug.length;
  const plan = useMemo(
    () =>
      planElimination(
        aug.map((r) => r.slice(0, n)),
        aug.map((r) => r[n]),
      ),
    [aug, n],
  );
  const [k, setK] = useState(0);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  const forwardCount = plan.forward.length;
  const none = plan.contradictionRow !== null;
  const total = forwardCount + (none ? 1 : plan.back.length);

  useAnimationLoop((dt) => {
    clock.current += Math.min(dt, 0.1);
    if (clock.current < BEAT) return;
    clock.current = 0;
    if (k + 1 >= total) setRunning(false);
    setK(Math.min(total, k + 1));
  }, running && total > 0);

  const step = k >= 1 && k <= forwardCount ? plan.forward[k - 1] : null;
  const matrix = k === 0 ? plan.start : step ? step.matrix : plan.echelon;
  const backShown = k > forwardCount ? k - forwardCount : 0;
  const backSteps = none ? [] : plan.back.slice(0, backShown);
  const current = backSteps.length > 0 ? backSteps[backSteps.length - 1] : null;
  const showContradiction = none && k > forwardCount;
  const done = k >= total;
  const highlight = step ? changedRow(step.op) : current && current.row >= 0 ? current.row : showContradiction ? (plan.contradictionRow as number) : undefined;
  const rowColours = matrix.map((_, i) => (showContradiction && i === plan.contradictionRow ? INK.error : undefined));
  const columnColours = [...BASIS.slice(0, n), INK.image];
  const strings = matrix.map((r) => r.map(fFormat));
  const solution = solutionText(plan);
  const forwardDone = k >= forwardCount;

  return (
    <div className="space-y-3">
      <div className="text-xs text-muted-foreground">
        {k === 0 ? 'The system as given.' : k <= forwardCount ? `Forward elimination, step ${k} of ${forwardCount}.` : none ? 'Reading the last rows.' : `Back-substitution, step ${backShown} of ${plan.back.length}.`}
      </div>
      <div className="grid items-center gap-4 md:grid-cols-2">
        <MatrixView
          entries={strings}
          augmentAt={n}
          columnColours={columnColours}
          rowColours={rowColours}
          highlightRow={highlight}
          highlightCell={step ? step.pivot : undefined}
          size="lg"
          label="[A | b] ="
          ariaLabel={`The augmented matrix: ${strings.map((r) => r.join(', ')).join('; ')}`}
        />
        <ol className="space-y-1 font-mono text-sm" aria-label="The same rows written as equations">
          {matrix.map((row, i) => {
            const text = formatEquation(row.slice(0, n), row[n]);
            const contradiction = showContradiction && i === plan.contradictionRow;
            const trivial = row.every((x) => x.n === BigInt(0));
            return (
              <li
                key={i}
                className={`flex items-baseline gap-2 rounded px-2 py-0.5 ${highlight === i ? 'bg-indigo-500/20' : ''}`}
                style={contradiction ? { color: INK.error } : undefined}
              >
                <span className="w-7 shrink-0 font-sans text-xs text-muted-foreground">R{'₁₂₃'[i]}</span>
                <span className={contradiction ? '' : 'text-slate-100'}>{text}</span>
                {trivial && <span className="font-sans text-xs text-muted-foreground">(true for every point)</span>}
                {contradiction && <span className="font-sans text-xs">(never true)</span>}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="min-h-[4.5rem] space-y-1 rounded-md border border-slate-700 p-2 text-sm text-slate-200" aria-live="polite">
        {step ? (
          <>
            <div className="font-mono">{describeRowOp(step.op)}</div>
            <div className="text-xs text-muted-foreground">{opReason(step.op)}</div>
          </>
        ) : k === 0 ? (
          <div className="text-muted-foreground">
            {forwardCount === 0 ? 'Already in echelon form: nothing below the pivots to clear. ' : ''}Press Play or Step to eliminate.
          </div>
        ) : null}
        {backSteps.length > 0 && (
          <ol className="space-y-0.5 font-mono">
            {backSteps.map((s, i) => (
              <li key={i} className={i === backSteps.length - 1 ? 'text-slate-100' : 'text-slate-400'}>
                {describeBackStep(plan, s)}
              </li>
            ))}
          </ol>
        )}
        {showContradiction && (
          <div style={{ color: INK.error }}>
            Row {(plan.contradictionRow as number) + 1} now reads {formatEquation(matrix[plan.contradictionRow as number].slice(0, n), matrix[plan.contradictionRow as number][n])}, which
            no choice of the unknowns can make true.
          </div>
        )}
        {done && (
          <div className={`pt-1 ${none ? '' : 'text-emerald-300'}`} style={none ? { color: INK.error } : undefined}>
            <strong>{plan.verdict.headline}.</strong> {plan.verdict.geometry}
            {solution && <div className="mt-1 font-mono text-slate-100">{solution}</div>}
            {plan.verdict.kind === 'infinite' && (
              <div className="mt-1 text-xs text-muted-foreground">
                {plan.parameters.length === 1 ? 'One free unknown: the solutions form a line,' : `${plan.parameters.length} free unknowns: the solutions form a ${plan.parameters.length === 2 ? 'plane' : 'whole space'},`}{' '}
                one point for each value of {plan.parameters.join(' and ')}.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && k >= total) setK(0);
            clock.current = BEAT;
            setRunning(!running);
          }}
          onStep={() => setK((cur) => (cur >= total ? 0 : cur + 1))}
          onReset={() => {
            setRunning(false);
            setK(0);
          }}
        />
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <DemoStat value={`${k} / ${total}`} label="steps" />
          <DemoStat value={forwardDone ? String(plan.verdict.rank) : '…'} label="pivots (the rank)" />
          <DemoStat value={done ? plan.verdict.headline : '…'} label="verdict" alarming={done && none} />
        </div>
      </div>
    </div>
  );
}
