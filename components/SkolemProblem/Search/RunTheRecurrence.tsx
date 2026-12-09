'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO, digitCount, formatBig, log10Abs } from '@/lib/skolem/bigint';
import { isZeroSequence, makeRecurrence, terms, zerosOf } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { plural } from '../shared/format';

/**
 * Run a recurrence of your choosing in exact arithmetic and watch for zeros. The terms are drawn on
 * a signed logarithmic scale, sign(u)·log₁₀(1 + |u|), so that both small and enormous terms fit and a
 * zero sits exactly on the axis.
 */

const PRESETS = ['fibonacci', 'berstel', 'tribonacci', 'alternating', 'bavencoffe-4', 'lucas'];
const MAX_DIGITS = 2000;

/** sign(u)·log₁₀(1 + |u|), for integers of any size. */
function signedLog(v: bigint): number {
  if (v === ZERO) return 0;
  const l = log10Abs(v);
  const mag = l < 15 ? Math.log10(1 + 10 ** l) : l;
  return v < ZERO ? -mag : mag;
}

export function RunTheRecurrence() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('berstel'));
  const [count, setCount] = useState(60);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const run = useMemo(() => terms(rec, count, MAX_DIGITS), [rec, count]);
  const values = run.values;
  const zeros = useMemo(() => zerosOf(values), [values]);
  const allZero = isZeroSequence(rec);
  const last = values[values.length - 1] ?? ZERO;
  const ys = useMemo(() => values.map(signedLog), [values]);
  const yMax = Math.max(1, ...ys.map(Math.abs));

  const ref = useCanvas(
    (ctx, width, height) => {
      const n = values.length;
      const plot = makePlot(width, height, [-0.5, Math.max(1, count) - 0.5], [-yMax * 1.08, yMax * 1.08], { left: 46, right: 12, top: 12, bottom: 36 });
      const yt = intTicks(-yMax, yMax, 6).filter((t) => Number.isInteger(t));
      drawAxes(ctx, plot, intTicks(0, count - 1, 8), yt, {
        xLabel: 'n',
        fmtY: (v) => (v === 0 ? '0' : `${v < 0 ? '−' : ''}10${String(Math.abs(v)).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`),
      });
      drawCurve(ctx, plot, [[-0.5, 0], [count - 0.5, 0]], INK.axis, 1);
      const r = n > 200 ? 1.4 : n > 100 ? 2 : 2.8;
      for (let i = 0; i < n; i++) {
        const x = plot.x(i);
        if (values[i] === ZERO) continue;
        ctx.strokeStyle = INK.termSoft;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, plot.y(0));
        ctx.lineTo(x, plot.y(ys[i]));
        ctx.stroke();
        disc(ctx, x, plot.y(ys[i]), r, INK.term);
      }
      for (const z of zeros) disc(ctx, plot.x(z), plot.y(0), r + 2.2, INK.zero);
      if (zeros.length && zeros.length <= 12) {
        zeros.forEach((z, i) => label(ctx, String(z), plot.x(z), plot.y(0) + (i % 2 ? 14 : -14), INK.zero, 'center'));
      }
    },
    [values, ys, zeros, count, yMax]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label={`The first ${values.length} terms of the recurrence on a signed logarithmic scale, with ${zeros.length} zeros marked`}
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={values.length} label="terms computed exactly" />
          <DemoStat value={zeros.length} label="zeros found" tone="rose" />
          <DemoStat value={zeros.length ? zeros[zeros.length - 1] : '–'} label="last zero found" tone="rose" />
          <DemoStat value={digitCount(last)} label={`digits in u(${values.length - 1})`} />
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} />
        <LabeledSlider label="terms to compute" min={10} max={400} step={10} value={count} onValueChange={setCount} />
        <div className="overflow-x-auto">
          <p className="font-mono text-xs text-muted-foreground">
            {values.slice(0, 14).map((v, i) => (
              <span key={i} className={v === ZERO ? 'text-rose-500 dark:text-rose-400' : undefined}>
                {formatBig(v, 12)}
                {i < Math.min(13, values.length - 1) ? ', ' : values.length > 14 ? ', …' : ''}
              </span>
            ))}
          </p>
        </div>
        <Legend>
          <Key colour={INK.term}>u(n), on a signed log scale</Key>
          <Key colour={INK.zero}>zeros: u(n) = 0</Key>
        </Legend>
        <RunCallout allZero={allZero} zeros={zeros} computed={values.length} truncated={run.truncated} />
        <DemoNote>
          Every term is computed exactly with JavaScript’s BigInt, so a zero shown here is a true zero. The vertical scale is sign(u)·log₁₀(1 + |u|). Runs stop
          once a term passes {MAX_DIGITS.toLocaleString('en-US')} digits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RunCallout({ allZero, zeros, computed, truncated }: { allZero: boolean; zeros: number[]; computed: number; truncated: boolean }) {
  if (allZero) {
    return <DemoCallout tone="violet">All the starting values are zero, so every term is zero. Give the sequence at least one nonzero starting value.</DemoCallout>;
  }
  const cut = truncated ? ` The terms grew past ${MAX_DIGITS.toLocaleString('en-US')} digits, so the run stopped at ${computed}.` : '';
  if (zeros.length === 0) {
    return (
      <DemoCallout tone="emerald">
        No zeros among the first {computed} terms.{cut} That settles nothing about term {computed} or any later one: the terms keep changing sign and size,
        and a run of any length cannot rule out a zero further on.
      </DemoCallout>
    );
  }
  const lastZero = zeros[zeros.length - 1];
  const quiet = computed - 1 - lastZero;
  if (quiet > 3 * Math.max(10, lastZero)) {
    return (
      <DemoCallout tone="violet">
        {plural(zeros.length, 'zero')}, the last at n = {lastZero}, and then nothing for {quiet} terms.{cut} It looks finished. Proving that it is finished is
        the Skolem problem, and for a recurrence of order 5 or more nobody knows how to do it in general.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      {plural(zeros.length, 'zero')} so far, at n = {zeros.slice(0, 10).join(', ')}
      {zeros.length > 10 ? ', …' : ''}.{cut} Run more terms and see whether more appear.
    </DemoCallout>
  );
}
