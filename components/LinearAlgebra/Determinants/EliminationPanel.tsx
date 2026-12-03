'use client';

import React, { useMemo } from 'react';
import { fFormat, type Fraction } from '@/lib/linear-algebra/fraction';
import { describeRowOp, type RowOp } from '@/lib/linear-algebra/elimination';
import type { DeterminantTrace } from '@/lib/linear-algebra/determinants';
import { MatrixView } from '../shared/MatrixView';
import { INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { useStepper } from './stepper';

/**
 * Elimination, one row operation per step, in exact fractions. Adding a multiple of one row to
 * another leaves det unchanged; a swap flips its sign. At the end the matrix is upper triangular and
 * det = (−1)^swaps × the product of the pivots on its diagonal.
 */

const BEAT = 1.2;
const changedRow = (op: RowOp) => (op.kind === 'add' ? op.target : op.i);
const wrap = (f: Fraction) => (f.n < BigInt(0) || f.d !== BigInt(1) ? `(${fFormat(f)})` : fFormat(f));

export function EliminationPanel({ trace }: { trace: DeterminantTrace }) {
  const total = trace.steps.length;
  const { k, running, toggle, step: next, reset } = useStepper(total, BEAT);
  const step = k > 0 ? trace.steps[k - 1] : null;
  const matrix = step ? step.matrix : trace.start;
  const done = k >= total;
  const sign = step ? step.sign : 1;
  const swapsSoFar = trace.steps.slice(0, k).filter((s) => s.op.kind === 'swap').length;

  // Pivots found so far: every column up to the one this step works on (all of them once finished).
  const known = done ? trace.pivots : step ? trace.pivots.slice(0, step.pivot[1] + 1) : [];
  const entries = useMemo(() => matrix.map((r) => r.map(fFormat)), [matrix]);

  return (
    <div className="space-y-3 rounded-lg border border-slate-700 p-3" style={{ background: INK.background }}>
      <div className="text-xs text-muted-foreground">
        Clear everything below each pivot, choosing the largest entry in the column as the pivot. Step {k} of {total}.
      </div>
      <MatrixView
        entries={entries}
        highlightRow={step ? changedRow(step.op) : undefined}
        highlightCell={step ? step.pivot : done && trace.emptyColumn !== null ? [trace.emptyColumn, trace.emptyColumn] : undefined}
        size="lg"
        ariaLabel={`The matrix after ${k} row operations: ${entries.map((r) => r.join(', ')).join('; ')}`}
      />
      <div className="min-h-[3.5rem] space-y-1 text-sm text-slate-200" aria-live="polite">
        {step ? (
          <div>
            <span className="font-mono">{describeRowOp(step.op)}</span>
            <span className="text-muted-foreground">
              {step.op.kind === 'swap' ? ': a swap flips the sign of det.' : ': adding a multiple of another row leaves det unchanged.'}
            </span>
          </div>
        ) : (
          <div className="text-muted-foreground">
            {total === 0 ? 'Nothing to clear: the matrix is already upper triangular.' : 'Press Play or Step to start eliminating.'}
          </div>
        )}
        <div className="font-mono text-xs text-slate-300">
          Sign so far: <span style={{ color: sign < 0 ? INK.flipped : INK.text }}>{sign < 0 ? '−1' : '+1'}</span> ({swapsSoFar} swap{swapsSoFar === 1 ? '' : 's'})
          {known.length > 0 && (
            <>
              {' '}
              · pivots: <span style={{ color: INK.area }}>{known.map(fFormat).join(', ')}</span>
            </>
          )}
        </div>
        {done && trace.emptyColumn === null && (
          <div className="font-mono text-emerald-300">
            det A = {trace.swaps.length % 2 === 1 ? '−' : '+'}
            {trace.pivots.map(wrap).join('·')} = {fFormat(trace.det)}
          </div>
        )}
        {done && trace.emptyColumn !== null && (
          <div className="text-rose-300">
            Column {trace.emptyColumn + 1} has no non-zero entry on or below the diagonal, so there is no pivot for it: the columns are dependent and det A = 0.
          </div>
        )}
      </div>
      <SimButtons running={running} onToggle={toggle} onStep={next} onReset={reset} />
    </div>
  );
}
