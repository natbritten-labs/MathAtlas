'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { digitCount, formatBig } from '@/lib/skolem/bigint';
import { companion, makeRecurrence, matPow, matVec, terms } from '@/lib/skolem/recurrence';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { grouped } from '../shared/format';

/**
 * u(n) as the first entry of Mⁿ·v, where M is the companion matrix and v the starting values. Powers
 * by repeated squaring take about 2·log₂ n matrix products instead of n steps.
 */

const PRESETS = ['fibonacci', 'berstel', 'tribonacci', 'bavencoffe-4'];
const MAX_N = 20000;

/** Matrix products used by square-and-multiply for exponent n. */
function productsFor(n: number): number {
  if (n <= 1) return 0;
  const bits = n.toString(2);
  return bits.length - 1 + (bits.split('1').length - 2);
}

function MatrixView({ m, highlightRow, digits }: { m: bigint[][]; highlightRow?: number; digits: number }) {
  return (
    <div className="max-w-full overflow-x-auto">
    <div className="inline-grid gap-x-3 gap-y-1 rounded border border-border/60 px-2 py-1 font-mono text-xs" style={{ gridTemplateColumns: `repeat(${m.length}, minmax(0, auto))` }}>
      {m.flatMap((row, i) =>
        row.map((x, j) => (
          <span key={`${i}-${j}`} className={i === highlightRow ? 'text-amber-600 dark:text-amber-400' : 'text-foreground/80'}>
            {formatBig(x, digits)}
          </span>
        ))
      )}
    </div>
    </div>
  );
}

export function CompanionPowers() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('fibonacci'));
  const [logN, setLogN] = useState(1);
  const n = Math.min(MAX_N, Math.round(10 ** logN));
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const M = useMemo(() => companion(rec.coeffs), [rec]);
  const Mn = useMemo(() => matPow(M, n), [M, n]);
  const state = useMemo(() => matVec(Mn, rec.init as bigint[]), [Mn, rec]);
  const products = productsFor(n);
  const check = useMemo(() => (n <= 2000 ? terms(rec, n + 1, 1e6).values[n] : null), [rec, n]);

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-muted-foreground">M =</span>
          <MatrixView m={M} digits={6} />
          <span className="text-muted-foreground">M{n === 1 ? '' : <sup>{grouped(n)}</sup>} =</span>
          <MatrixView m={Mn} highlightRow={0} digits={8} />
        </div>
        <p className="font-mono text-xs break-all">
          <span className="text-muted-foreground">
            (u({grouped(n)}), …, u({grouped(n + spec.coeffs.length - 1)})) = M<sup>{grouped(n)}</sup>·(u(0), …, u({spec.coeffs.length - 1})), so u({grouped(n)}) ={' '}
          </span>
          <span className="text-amber-600 dark:text-amber-400">{formatBig(state[0], 40)}</span>
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(n)} label="steps of the recurrence replaced" />
          <DemoStat value={products} label="matrix products used" tone="emerald" />
          <DemoStat value={grouped(digitCount(state[0]))} label={`digits in u(${grouped(n)})`} />
          <DemoStat value={check === null ? 'skipped' : check === state[0] ? 'agrees' : 'differs'} label="check against stepping" tone={check === null || check === state[0] ? 'emerald' : 'rose'} />
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} orders={[1, 2, 3, 4]} />
        <LabeledSlider label="power n" min={0} max={Math.log10(MAX_N)} step={0.01} value={logN} displayValue={grouped(n)} onValueChange={setLogN} />
        <PowersCallout n={n} products={products} digits={digitCount(state[0])} />
        <DemoNote>
          M shifts the state vector (u(n), …, u(n + k − 1)) one step along; its last row holds the coefficients. The highlighted top row of Mⁿ, times the starting
          values, is u(n). Exponents go up to {grouped(MAX_N)}; the check steps through the recurrence directly for n up to 2,000.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function PowersCallout({ n, products, digits }: { n: number; products: number; digits: number }) {
  if (n < 8) {
    return <DemoCallout>For small n, Mⁿ is easy to read: each power shifts the window of terms along by one. Drag the power up.</DemoCallout>;
  }
  return (
    <DemoCallout tone="emerald">
      u({grouped(n)}) came from {products} matrix products, by squaring M again and again and multiplying together the squares that n’s binary digits select. The
      answer has {grouped(digits)} digits. So computing any one term is cheap; what nobody can do is check all of them, which is what deciding the Skolem
      problem would need.
    </DemoCallout>
  );
}
