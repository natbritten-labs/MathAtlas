'use client';

import React, { useRef, useState } from 'react';
import { fFormat } from '@/lib/linear-algebra/fraction';
import { describeRowOp, type RowOp } from '@/lib/linear-algebra/elimination';
import { describeRelation, type InverseResult } from '@/lib/linear-algebra/composition';
import { MatrixView } from '../shared/MatrixView';
import { INK, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';

/**
 * Gauss–Jordan on [A | I], one row operation per step, in exact fractions. When the left half has
 * become I the right half is A⁻¹; when a column has no pivot, the left half keeps a zero row and
 * there is no inverse. Mounted with a key on A, so a new matrix starts again from [A | I].
 */

/** Seconds per row operation when playing. */
const BEAT = 1.1;

const changedRow = (op: RowOp) => (op.kind === 'add' ? op.target : op.i);

export function EliminationSteps({ result }: { result: InverseResult }) {
  const [k, setK] = useState(0);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const total = result.kind === 'not-square' ? 0 : result.steps.length;

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < BEAT) return;
    clock.current = 0;
    if (k + 1 >= total) setRunning(false);
    setK(Math.min(total, k + 1));
  }, running && total > 0);

  if (result.kind === 'not-square') return null;
  const n = result.start.length;
  const step = k > 0 ? result.steps[k - 1] : null;
  const matrix = step ? step.matrix : result.start;
  const done = k >= total;

  return (
    <div className="space-y-3 rounded-lg border border-slate-700 p-3" style={{ background: INK.background }}>
      <div className="text-xs text-muted-foreground">
        Gauss–Jordan on [A | I]: row operations that turn the left half into I turn the right half into A⁻¹. Step {k} of {total}.
      </div>
      <MatrixView
        entries={matrix.map((r) => r.map(fFormat))}
        augmentAt={n}
        highlightRow={step ? changedRow(step.op) : undefined}
        highlightCell={step ? step.pivot : undefined}
        size="lg"
        ariaLabel={`The augmented matrix after ${k} row operations: ${matrix.map((r) => r.map(fFormat).join(', ')).join('; ')}`}
      />
      <div className="min-h-[2.75rem] font-mono text-sm text-slate-200" aria-live="polite">
        {step ? (
          <div>{describeRowOp(step.op)}</div>
        ) : total === 0 ? (
          <div className="font-sans text-muted-foreground">
            {result.kind === 'invertible' ? 'A is already I: no steps needed, and A⁻¹ = I.' : 'Every entry of A is 0: there is no pivot to start from.'}
          </div>
        ) : (
          <div className="font-sans text-muted-foreground">Press Play or Step to row-reduce.</div>
        )}
        {done && (
          <div className={`mt-1 font-sans ${result.kind === 'invertible' ? 'text-emerald-300' : 'text-rose-300'}`}>
            {result.kind === 'invertible'
              ? 'The left half is I, so the right half is A⁻¹.'
              : `Only ${result.rank} pivot${result.rank === 1 ? '' : 's'} for ${n} columns: the left half keeps a zero row, and no row operation can turn it into I. The columns are dependent: ${describeRelation(result.relation)}.`}
          </div>
        )}
      </div>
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
    </div>
  );
}
