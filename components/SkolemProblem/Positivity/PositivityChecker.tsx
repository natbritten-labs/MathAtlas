'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO, log10Abs } from '@/lib/skolem/bigint';
import { type PositivityReport, analysePositivity } from '@/lib/skolem/positivity';
import { makeRecurrence, terms } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { grouped, num } from '../shared/format';

/**
 * Is u(n) ≥ 0 for every n? The checker in lib/skolem/positivity.ts decides when one positive real
 * root dominates (a computed threshold plus an exact check below it) and when no dominant root is
 * positive (Bell and Gerhold), and says so when it meets the hard case of a tie.
 */

const PRESETS = ['fibonacci', 'tribonacci', 'berstel', 'order-five-wall'];
const EXTRA: { label: string; spec: RecurrenceSpec; note: string }[] = [
  { label: '3ⁿ − 3·2ⁿ⁺¹ + 9', spec: { coeffs: [6, -11, 6], init: [4, 0, -6] }, note: 'Dips below zero at n = 2, 3, 4, then 3ⁿ takes over for good' },
  { label: '2·3ⁿ − 3·2ⁿ + 2', spec: { coeffs: [6, -11, 6], init: [1, 2, 8] }, note: 'Positive from the start' },
  { label: '(1 − n/2)·2ⁿ', spec: { coeffs: [4, -4], init: [1, 1] }, note: 'A double root with a negative leading coefficient' },
  { label: '5ⁿ + Re (3 + 4i)ⁿ', spec: { coeffs: [11, -55, 125], init: [2, 8, 18] }, note: 'Positive, but the dominant roots 5 and 3 ± 4i tie in modulus' },
];

function signedLog(v: bigint): number {
  if (v === ZERO) return 0;
  const l = log10Abs(v);
  const mag = l < 15 ? Math.log10(1 + 10 ** l) : l;
  return v < ZERO ? -mag : mag;
}

export function PositivityChecker() {
  const [spec, setSpec] = useState<RecurrenceSpec>(EXTRA[0].spec);
  const [count, setCount] = useState(40);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const report = useMemo(() => analysePositivity(rec), [rec]);
  const values = useMemo(() => terms(rec, count, 2000).values, [rec, count]);
  const ys = useMemo(() => values.map(signedLog), [values]);
  const yMax = Math.max(1, ...ys.map(Math.abs));

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.5, count - 0.5], [-yMax * 1.1, yMax * 1.1], { left: 46, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, intTicks(0, count - 1, 8), intTicks(-yMax, yMax, 6), {
        xLabel: 'n',
        fmtY: (v) => (v === 0 ? '0' : `${v < 0 ? '−' : ''}10^${Math.abs(v)}`),
      });
      ctx.fillStyle = INK.zeroSoft;
      ctx.fillRect(plot.left, plot.y(0), plot.width, plot.y(-yMax * 1.1) - plot.y(0));
      drawCurve(ctx, plot, [[-0.5, 0], [count - 0.5, 0]], INK.axis, 1);
      const th = report.threshold;
      if (th !== null && th < count) {
        ctx.fillStyle = INK.provedSoft;
        ctx.fillRect(plot.x(th - 0.5), plot.top, plot.x(count - 0.5) - plot.x(th - 0.5), plot.height);
        label(ctx, `positive from n = ${th} on (proved)`, plot.x(th - 0.5) + 4, plot.top + 10, INK.proved, 'left');
      }
      const r = count > 120 ? 1.6 : 2.6;
      ys.forEach((y, i) => {
        const x = plot.x(i);
        const neg = values[i] < ZERO;
        ctx.strokeStyle = neg ? INK.zeroSoft : INK.termSoft;
        ctx.beginPath();
        ctx.moveTo(x, plot.y(0));
        ctx.lineTo(x, plot.y(y));
        ctx.stroke();
        disc(ctx, x, plot.y(y), neg ? r + 1 : r, neg ? INK.zero : INK.term);
      });
      if (report.firstNegative !== null && report.firstNegative < count) {
        const n = report.firstNegative;
        label(ctx, `first negative: n = ${n}`, plot.x(n), plot.y(ys[n]) + 14, INK.zero, n > count * 0.7 ? 'right' : 'left');
      }
    },
    [ys, values, count, yMax, report]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas ref={ref} className="h-[290px] w-full rounded" role="img" aria-label="The terms on a signed log scale, negative terms highlighted, and the proved region of positivity" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={verdictWord(report)} label="u(n) ≥ 0 for every n?" tone={report.status === 'positive' ? 'emerald' : report.status === 'not-positive' ? 'rose' : 'violet'} />
          <DemoStat value={report.firstNegative ?? '–'} label="first negative term (exact)" tone="rose" />
          <DemoStat value={report.threshold ?? '–'} label="positive beyond n =" tone="emerald" />
          <DemoStat value={report.dominantModulus === null ? '–' : num(report.dominantModulus, 4)} label="largest root modulus" tone="cyan" />
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">More:</span>
          {EXTRA.map((e) => (
            <ActionButton key={e.label} onClick={() => setSpec(e.spec)} title={e.note}>
              {e.label}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="terms shown" min={10} max={200} step={10} value={count} onValueChange={setCount} />
        <Legend>
          <Key colour={INK.term}>u(n) ≥ 0</Key>
          <Key colour={INK.zero}>u(n) &lt; 0</Key>
          <Key colour={INK.proved}>proved positive from here on</Key>
        </Legend>
        <CheckerCallout report={report} />
        <DemoNote>
          The checker first finds the minimal recurrence (Berlekamp–Massey, exact), splits a degenerate sequence into the subsequences u(Ln + r), and computes the
          closed form. With one positive dominant root ρ it bounds the rest by Σ|Pᵢ(n)|·|λᵢ|ⁿ and finds the first N beyond which ρⁿ’s term wins by a factor of 2
          (floating point, with that margin); terms below N are checked exactly. With no positive dominant root, Bell and Gerhold (Israel J. Math. 157, 2007)
          guarantee infinitely many negative terms.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function verdictWord(r: PositivityReport): string {
  switch (r.status) {
    case 'positive':
      return 'yes';
    case 'not-positive':
      return 'no';
    case 'ultimately-positive':
      return 'eventually';
    default:
      return 'undecided';
  }
}

function CheckerCallout({ report: r }: { report: PositivityReport }) {
  if (r.case === 'zero') return <DemoCallout tone="violet">Every term is zero, so the sequence is non-negative, trivially. Give it a nonzero starting value.</DemoCallout>;
  if (r.case === 'eventually-zero') {
    return r.status === 'not-positive' ? (
      <DemoCallout tone="rose">
        Every term from u({r.threshold}) on is zero, so only the first {r.threshold} matter, and u({r.firstNegative}) is negative: the sequence is not
        positive.
      </DemoCallout>
    ) : (
      <DemoCallout tone="emerald">
        Every term from u({r.threshold}) on is zero, and none of the first {r.threshold} is negative, so u(n) ≥ 0 for all n, proved.
      </DemoCallout>
    );
  }
  if (r.case === 'tie' && r.firstNegative !== null) {
    return (
      <DemoCallout tone="rose">
        A positive root shares the largest modulus with complex roots, the hard case for a general proof, but none is needed here: u({r.firstNegative}) is negative,
        an exact witness, so the sequence is not positive.
      </DemoCallout>
    );
  }
  if (r.case === 'tie') {
    return (
      <DemoCallout tone="violet">
        A positive root shares the largest modulus with complex roots, so the dominant part is ρⁿ times something like c + 2|c₁|·cos(nθ + φ), which can come close to
        zero. No negative term appears in the first {grouped(r.checkedTo)}, but this checker cannot decide. Ouaknine and Worrell (SODA 2014) settle such cases up to
        order 5 with Baker’s theorem on linear forms in logarithms.
      </DemoCallout>
    );
  }
  if (r.case === 'no-positive-dominant') {
    return (
      <DemoCallout tone="rose">
        No dominant root is a positive real number, so by Bell and Gerhold’s theorem the sequence is negative infinitely often.
        {r.firstNegative !== null ? ` The first negative term is u(${r.firstNegative}).` : ' The exact search has not reached the first one yet.'}
      </DemoCallout>
    );
  }
  if (r.case === 'degenerate') {
    return (
      <DemoCallout tone={r.status === 'positive' ? 'emerald' : r.status === 'not-positive' ? 'rose' : 'violet'}>
        Degenerate: two roots differ by a root of unity, so the checker splits u into the {r.period} subsequences u({r.period}n + r) and checks each.{' '}
        {r.status === 'positive'
          ? 'Every one is proved non-negative.'
          : r.status === 'not-positive'
            ? r.firstNegative !== null
              ? `u(${r.firstNegative}) is negative.`
              : 'One of them is eventually negative.'
            : 'At least one piece is out of reach of this checker.'}
      </DemoCallout>
    );
  }
  if (r.status === 'positive') {
    return (
      <DemoCallout tone="emerald">
        One positive real root dominates, so the sequence is positive from n = {r.threshold} on, and the exact check of every earlier term finds nothing negative:
        u(n) ≥ 0 for all n, proved.
      </DemoCallout>
    );
  }
  if (r.status === 'not-positive') {
    return (
      <DemoCallout tone="rose">
        {r.firstNegative !== null ? `u(${r.firstNegative}) is negative, so the sequence is not positive. ` : ''}
        {r.threshold !== null
          ? `It is positive from n = ${r.threshold} on, so it is ultimately positive: the negative terms are a finite list, all below the threshold.`
          : 'The dominant term has a negative coefficient, so the sequence is eventually negative.'}
      </DemoCallout>
    );
  }
  if (r.status === 'ultimately-positive') {
    return <DemoCallout tone="violet">Positive from n = {r.threshold} on, proved, but that threshold is too far out to check every earlier term here.</DemoCallout>;
  }
  return <DemoCallout tone="violet">The threshold could not be computed for this sequence: its two largest root moduli are too close.</DemoCallout>;
}
