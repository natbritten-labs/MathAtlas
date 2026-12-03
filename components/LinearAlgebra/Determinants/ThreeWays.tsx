'use client';

import React, { useMemo, useState } from 'react';
import { freshSeed } from '@/lib/crypto/random';
import { fmt } from '@/lib/linear-algebra/dense';
import { fFormat, fToNumber } from '@/lib/linear-algebra/fraction';
import { toFractions } from '@/lib/linear-algebra/elimination';
import {
  cofactorDet,
  cofactorMultiplications,
  determinantTrace,
  eliminationOperations,
  factorial,
  formatCount,
  leibnizDet,
  randomIntegerMatrix,
} from '@/lib/linear-algebra/determinants';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MatrixView } from '../shared/MatrixView';
import { CofactorPanel } from './CofactorPanel';
import { CountChart } from './CountChart';
import { EliminationPanel } from './EliminationPanel';
import { LeibnizPanel } from './LeibnizPanel';

/**
 * Three ways to compute one determinant, on a seeded random integer matrix of size 2 to 7:
 * elimination (pivots multiply to det, swaps flip the sign; exact fractions), cofactor expansion (a
 * tree of minors) and the Leibniz sum over permutations. All three are always computed and must
 * agree; the chart below shows why only one of them is used in practice.
 */

type Method = 'elimination' | 'cofactor' | 'leibniz';

/** The fixed seed for the first paint, so server and client draw the same matrix. */
const DEFAULT_SEED = 152;

export function ThreeWays() {
  const [n, setN] = useState(3);
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [method, setMethod] = useState<Method>('elimination');

  const matrix = useMemo(() => randomIntegerMatrix(seed + n, n), [seed, n]);
  const trace = useMemo(() => determinantTrace(toFractions(matrix)), [matrix]);
  const cofactor = useMemo(() => cofactorDet(matrix), [matrix]);
  const leibniz = useMemo(() => leibnizDet(matrix), [matrix]);

  const byElimination = fToNumber(trace.det);
  const agree = cofactor.value === byElimination && leibniz === byElimination;
  const key = `${seed}-${n}`;

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: '#0a0a1a' }}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixView label="A =" entries={matrix} digits={0} size="lg" />
          <div className="space-y-1 font-mono text-sm">
            <div className="text-slate-300">
              elimination: <span className="text-slate-100">{fFormat(trace.det)}</span>
            </div>
            <div className="text-slate-300">
              cofactor expansion: <span className="text-slate-100">{fmt(cofactor.value, 0)}</span>
            </div>
            <div className="text-slate-300">
              Leibniz formula: <span className="text-slate-100">{leibniz === null ? '—' : fmt(leibniz, 0)}</span>
            </div>
            <div className={agree ? 'text-emerald-300' : 'text-rose-300'} aria-live="polite">
              {agree ? `✓ All three agree: det A = ${fFormat(trace.det)}` : 'The methods disagree (this should never happen).'}
            </div>
          </div>
        </div>
        {method === 'elimination' && <EliminationPanel key={key} trace={trace} />}
        {method === 'cofactor' && <CofactorPanel key={key} matrix={matrix} />}
        {method === 'leibniz' && <LeibnizPanel key={key} matrix={matrix} />}
        <CountChart n={n} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Size n:</span>
          <OptionGroup<number>
            aria-label="Matrix size"
            options={[2, 3, 4, 5, 6, 7].map((k) => ({ value: k, label: `${k} × ${k}` }))}
            value={n}
            onValueChange={setN}
          />
          <ActionButton onClick={() => setSeed(freshSeed())}>New random matrix</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Method:</span>
          <OptionGroup<Method>
            aria-label="Method to step through"
            options={[
              { value: 'elimination', label: 'Elimination' },
              { value: 'cofactor', label: 'Cofactor expansion' },
              { value: 'leibniz', label: 'Leibniz formula' },
            ]}
            value={method}
            onValueChange={setMethod}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="det A" value={fFormat(trace.det)} />
          <DemoStat label={`Leibniz terms, ${n}!`} value={formatCount(factorial(n))} />
          <DemoStat label="Cofactor multiplications" value={formatCount(cofactorMultiplications(n))} />
          <DemoStat label="Elimination operations" value={formatCount(eliminationOperations(n))} />
        </div>
        {trace.det.n === BigInt(0) && (
          <DemoCallout tone="rose">This matrix happens to have det A = 0: its columns are dependent, so it has no inverse. Try another.</DemoCallout>
        )}
        <DemoNote>
          Entries are whole numbers from −4 to 4. Elimination works in exact fractions and picks the largest entry in each column as its pivot, as computer
          libraries do. In the chart, the vertical scale is logarithmic: each gridline is a thousand times the one below. At n = 20 the Leibniz formula has{' '}
          {formatCount(factorial(20))} terms; elimination needs {formatCount(eliminationOperations(20))} operations.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
