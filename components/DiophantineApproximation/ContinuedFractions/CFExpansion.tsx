'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { decimalString, precisionDigits } from '@/lib/diophantine/real';
import { numberCF, numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { CBRT2_CF, E_CF, LOG2_CF, PI_CF, ZETA3_CF } from '@/lib/diophantine/oeis-data';
import { NumberPicker, short } from '../shared/NumberPicker';
import { INK, drawAxes, makePlot, superscript, useCanvas } from '../shared/canvas';

/**
 * The continued fraction of a constant computed to d certain digits. A partial quotient is shown
 * only when both ends of the certified interval agree on it, so every term is guaranteed; the ones
 * the OEIS lists are compared term by term.
 */

const OPTIONS: readonly NumberId[] = ['pi', 'e', 'cbrt2', 'zeta3', 'log2', 'sqrt2', 'phi'];
const DIGITS = [50, 100, 200, 500, 1000, 2000] as const;
const OEIS: Partial<Record<NumberId, { id: string; terms: readonly number[] }>> = {
  pi: { id: 'A001203', terms: PI_CF },
  e: { id: 'A003417', terms: E_CF },
  cbrt2: { id: 'A002945', terms: CBRT2_CF },
  zeta3: { id: 'A013631', terms: ZETA3_CF },
  log2: { id: 'A016730', terms: LOG2_CF },
};
/** Lochs’s constant 6·log 2·log 10/π²: partial quotients per decimal digit, for almost every number. */
const LOCHS = (6 * Math.LN2 * Math.LN10) / Math.PI ** 2;
const SHOW = 48;

export function CFExpansion() {
  const [id, setId] = useState<NumberId>('pi');
  const [digits, setDigits] = useState<number>(200);
  const alpha = useMemo(() => numberValue(id, digits), [id, digits]);
  const terms = useMemo(() => numberCF(id, digits), [id, digits]);
  const oeis = OEIS[id];
  const overlap = oeis ? Math.min(oeis.terms.length, terms.length) : 0;
  const mismatch = oeis ? terms.slice(0, overlap).findIndex((t, i) => Number(t) !== oeis.terms[i]) : -1;
  let maxIdx = 1;
  for (let i = 1; i < terms.length; i++) if (terms[i] > terms[maxIdx]) maxIdx = i;
  const ratio = terms.length / digits;

  const ref = useCanvas(
    (ctx, width, height) => {
      const n = terms.length;
      const logs = terms.map((t, i) => (i === 0 ? 0 : Math.log10(Number(t))));
      const yMax = Math.max(1, Math.ceil(Math.max(...logs)));
      const plot = makePlot(width, height, [0, Math.max(10, n)], [0, yMax], { left: 44, right: 12, top: 12, bottom: 36 });
      const yt = Array.from({ length: yMax + 1 }, (_, k) => k);
      drawAxes(ctx, plot, niceIdx(n), yt, { xLabel: 'position n', fmtY: (v) => (v === 0 ? '1' : `10${v === 1 ? '' : superscript(v)}`) });
      const w = Math.max(1, plot.width / Math.max(10, n));
      for (let i = 1; i < n; i++) {
        const h = plot.y(0) - plot.y(logs[i]);
        const inOeis = oeis && i < overlap;
        ctx.fillStyle = i === maxIdx ? INK.semi : inOeis ? INK.data : INK.convergent;
        ctx.fillRect(plot.x(i) - w / 2, plot.y(logs[i]), Math.max(1, w * 0.8), Math.max(1, h));
      }
    },
    [terms, oeis, overlap, maxIdx]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="break-all font-mono text-xs text-muted-foreground">
          {NUMBERS[id].label} = {decimalString(alpha, 60)}… ({precisionDigits(alpha)} certain digits)
        </div>
        <div className="flex flex-wrap gap-1 font-mono text-xs" aria-label="partial quotients">
          {terms.slice(0, SHOW).map((t, i) => (
            <span
              key={i}
              className={`rounded px-1.5 py-0.5 ${i === maxIdx ? 'bg-amber-500/25 text-amber-700 dark:text-amber-200' : 'bg-teal-500/15 text-teal-700 dark:text-teal-200'}`}
            >
              {i === 0 ? `${short(t)};` : short(t)}
            </span>
          ))}
          {terms.length > SHOW && <span className="px-1 py-0.5 text-muted-foreground">… {terms.length - SHOW} more</span>}
        </div>
        <canvas ref={ref} className="h-[200px] w-full rounded" role="img" aria-label={`Sizes of the ${terms.length} certain partial quotients of ${NUMBERS[id].name}`} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={terms.length.toLocaleString('en-US')} label={`certain partial quotients from ${digits} digits`} />
          <DemoStat value={ratio.toFixed(3)} label={`terms per digit (Lochs: ${LOCHS.toFixed(3)})`} />
          <DemoStat value={`${short(terms[maxIdx] ?? BigInt(0))} at n = ${maxIdx}`} label="largest partial quotient" tone="amber" />
          <DemoStat value={oeis ? (mismatch < 0 ? `all ${overlap} match` : `differs at ${mismatch}`) : 'periodic'} label={oeis ? `against OEIS ${oeis.id}` : 'a quadratic irrational'} tone={oeis && mismatch < 0 ? 'orange' : undefined} />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <OptionGroup aria-label="digits of precision" value={digits} onValueChange={setDigits} options={DIGITS.map((d) => ({ value: d, label: `${d} digits` }))} />
        <Legend>
          <Key colour={INK.data}>terms checked against the OEIS</Key>
          <Key colour={INK.convergent}>further terms, computed here</Key>
          <Key colour={INK.semi}>the largest so far</Key>
        </Legend>
        <ExpansionCallout id={id} terms={terms} maxIdx={maxIdx} digits={digits} ratio={ratio} />
        <DemoNote>
          {NUMBERS[id].label} is computed in BigInt arithmetic as an interval known to contain it, and the expansion stops where the two ends of the interval
          disagree. Partial quotients from the OEIS (The On-Line Encyclopedia of Integer Sequences, oeis.org, CC BY-SA 4.0): π A001203, e A003417, ∛2
          A002945, ζ(3) A013631, log 2 A016730. Lochs’s constant is 6·log 2·log 10/π² ≈ 0.9702.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function niceIdx(n: number): number[] {
  const step = [10, 20, 50, 100, 200, 500, 1000].find((s) => n / s <= 6) ?? 1000;
  const out: number[] = [];
  for (let t = 0; t <= n; t += step) out.push(t);
  return out;
}


function ExpansionCallout({ id, terms, maxIdx, digits, ratio }: { id: NumberId; terms: bigint[]; maxIdx: number; digits: number; ratio: number }) {
  if (id === 'sqrt2' || id === 'phi') {
    return (
      <DemoCallout tone="teal">
        {NUMBERS[id].label} = [{id === 'phi' ? '1; 1, 1, 1, …' : '1; 2, 2, 2, …'}], periodic forever. Euler (1737) and Lagrange (1770) proved that a continued
        fraction is eventually periodic exactly when the number is a quadratic irrational. Small terms mean no unusually good fractions: {terms.length.toLocaleString('en-US')} terms from{' '}
        {digits} digits, {ratio.toFixed(2)} per digit, well above the typical 0.97.
      </DemoCallout>
    );
  }
  if (id === 'e') {
    return (
      <DemoCallout tone="teal">
        e = [2; 1, 2, 1, 1, 4, 1, 1, 6, …]: the pattern 1, 2k, 1 goes on forever (Euler, 1737). The growing terms make good fractions, so e needs fewer terms
        per digit: {ratio.toFixed(3)} here. Even so, the terms grow only linearly, which is why μ(e) = 2.
      </DemoCallout>
    );
  }
  if (id === 'pi') {
    return (
      <DemoCallout tone="teal">
        π’s fourth partial quotient is 292, the reason 355/113 is so good. No pattern is known in π’s terms; the largest among the first{' '}
        {terms.length.toLocaleString('en-US')} is {short(terms[maxIdx])}, at position {maxIdx}. The {ratio.toFixed(3)} terms per digit sits near Lochs’s 0.970,
        as for a typical number.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      No pattern is known for {NUMBERS[id].label}. Its largest partial quotient among the first {terms.length.toLocaleString('en-US')} is {short(terms[maxIdx])}, at
      position {maxIdx}, and it gives {ratio.toFixed(3)} terms per digit, close to the 0.970 of a typical number.
      {id === 'cbrt2' ? ' Whether the terms of ∛2, or of any algebraic number of degree 3 or more, are bounded is an open problem.' : ''}
    </DemoCallout>
  );
}
