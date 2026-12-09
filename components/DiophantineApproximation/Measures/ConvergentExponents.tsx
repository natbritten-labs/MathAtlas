'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { convergentExponents } from '@/lib/diophantine/approx';
import { NUMBERS, numberCF, numberValue, type NumberId } from '@/lib/diophantine/numbers';
import { CBRT2_CF, E_CF, LOG2_CF, PI_CF, ZETA3_CF } from '@/lib/diophantine/oeis-data';
import { NumberPicker } from '../shared/NumberPicker';
import { INK, disc, drawAxes, label, makePlot, niceTicks, superscript, useCanvas } from '../shared/canvas';

/**
 * The exponent each convergent achieves, −log|α − pₙ/qₙ| / log qₙ, for a number computed to 1200
 * certain digits. The irrationality exponent is the limsup of these, so the tail is what matters:
 * the slider discards the convergents below 10^k and reports the largest exponent left.
 */

const DIGITS = 1200;
const OPTIONS: readonly NumberId[] = ['e', 'pi', 'log2', 'zeta3', 'sqrt2', 'cbrt2'];
const OEIS: Partial<Record<NumberId, { id: string; terms: readonly number[] }>> = {
  pi: { id: 'A001203', terms: PI_CF },
  e: { id: 'A003417', terms: E_CF },
  cbrt2: { id: 'A002945', terms: CBRT2_CF },
  zeta3: { id: 'A013631', terms: ZETA3_CF },
  log2: { id: 'A016730', terms: LOG2_CF },
};
const Y_MAX = 3.4;

export function ConvergentExponents() {
  const [id, setId] = useState<NumberId>('e');
  const [k, setK] = useState(20);
  const data = useMemo(() => {
    const value = numberValue(id, DIGITS);
    const terms = numberCF(id, DIGITS);
    return { terms, exps: convergentExponents(value, terms) };
  }, [id]);
  const xMax = data.exps.length ? data.exps[data.exps.length - 1].log10q : 10;
  const kk = Math.min(k, Math.floor(xMax) - 1);
  const tail = data.exps.filter((e) => e.log10q >= kk);
  const tailMax = tail.reduce((m, e) => Math.max(m, e.exponent), 0);
  const oeis = OEIS[id];
  const agree = oeis ? oeis.terms.every((t, i) => i >= data.terms.length || Number(data.terms[i]) === t) : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, xMax], [1.9, Y_MAX], { left: 44, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, xMax, 5), [2, 2.5, 3], {
        xLabel: 'log₁₀ q',
        fmtX: (v) => String(v),
        fmtY: (v) => v.toFixed(1),
      });
      // Exponent 2: Dirichlet guarantees infinitely many points at or above it.
      ctx.save();
      ctx.strokeStyle = INK.bound;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(2));
      ctx.lineTo(plot.left + plot.width, plot.y(2));
      ctx.stroke();
      ctx.restore();
      // the discarded region
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(plot.left, plot.top, plot.x(kk) - plot.left, plot.height);
      for (const e of data.exps) {
        const y = Math.min(e.exponent, Y_MAX - 0.02);
        disc(ctx, plot.x(e.log10q), plot.y(y), e.log10q >= kk ? 2.6 : 1.8, e.log10q >= kk ? INK.convergent : INK.muted);
        if (e.exponent > Y_MAX) label(ctx, `${e.exponent.toFixed(2)}↑`, plot.x(e.log10q) + 4, plot.y(Y_MAX) + 10, INK.convergent);
      }
      label(ctx, `tail max ${tailMax.toFixed(3)}`, plot.left + plot.width - 4, plot.top + 10, INK.target, 'right');
    },
    [data, kk, tailMax, xMax]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="Exponent achieved by each convergent" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={data.terms.length} label={`certain partial quotients of ${NUMBERS[id].label}`} />
          <DemoStat value={data.exps.length} label="convergents judged" />
          <DemoStat value={tailMax ? tailMax.toFixed(4) : '—'} label={`largest exponent with q ≥ 10${superscript(kk)}`} tone="teal" />
          <DemoStat
            value={agree === null ? '—' : agree ? 'agree' : 'differ'}
            label={oeis ? `first ${oeis.terms.length} terms vs OEIS ${oeis.id}` : 'no OEIS list bundled'}
            tone={agree ? 'emerald' : undefined}
            alarming={agree === false}
          />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="ignore convergents below q = 10^k" min={0} max={200} value={k} displayValue={`k = ${kk}`} onValueChange={(v) => setK(Math.round(v))} />
        <Legend>
          <Key colour={INK.convergent}>exponent of a convergent pₙ/qₙ</Key>
          <Key colour={INK.bound} dashed>
            exponent 2
          </Key>
        </Legend>
        <ExponentCallout id={id} tailMax={tailMax} k={kk} />
        <DemoNote>
          Each value is −log|α − pₙ/qₙ| / log qₙ, computed in exact integer arithmetic from {DIGITS} certain digits; a convergent is judged only while
          the digits suffice. Continued fractions checked against the OEIS (The On-Line Encyclopedia of Integer Sequences, oeis.org, CC BY-SA 4.0).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ExponentCallout({ id, tailMax, k }: { id: NumberId; tailMax: number; k: number }) {
  if (id === 'e') {
    return (
      <DemoCallout tone="teal">
        e = [2; 1, 2, 1, 1, 4, 1, 1, 6, …]: the large terms grow only linearly, so the exponents creep down towards 2. With q ≥ 10{superscript(k)} the largest is{' '}
        {tailMax.toFixed(4)}. That pattern is proved for every term, which is why μ(e) = 2 is a theorem and not just a picture.
      </DemoCallout>
    );
  }
  if (id === 'pi') {
    return (
      <DemoCallout>
        The tall point is 355/113, riding on the partial quotient 292. With q ≥ 10{superscript(k)} the largest exponent is {tailMax.toFixed(4)}, close to 2, but no
        finite list of terms can prove that μ(π) = 2: one enormous partial quotient further out would change the answer. The best bound in a refereed journal is 7.103; the 2026 result μ(π) = 2, checked in Lean, rests on a proof, not on digits.
      </DemoCallout>
    );
  }
  if (id === 'sqrt2' || id === 'cbrt2') {
    return (
      <DemoCallout tone="emerald">
        {NUMBERS[id].label} is algebraic, so Roth’s theorem proves μ = 2. The points crowd onto the dashed line as q grows: tail maximum {tailMax.toFixed(4)}.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      With q ≥ 10{superscript(k)} the largest exponent is {tailMax.toFixed(4)}. The data look like μ = 2, as for almost every number, but the proved bound for{' '}
      {NUMBERS[id].label} is {id === 'log2' ? '3.5746' : '5.5139'}.
    </DemoCallout>
  );
}
