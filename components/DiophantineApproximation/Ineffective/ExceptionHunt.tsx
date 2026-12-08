'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { convergentExponents, countExponentSolutions, evertseLargeCount } from '@/lib/diophantine/approx';
import { NUMBERS, numberCF, numberValue, type NumberId } from '@/lib/diophantine/numbers';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { NumberPicker } from '../shared/NumberPicker';
import { sci, tenTo } from './format';

/**
 * Hunt for the exceptions to Roth’s theorem: every p/q with |α − p/q| < q^(−2−δ) out to a horizon
 * 10^H. The count of exceptions is bounded (Evertse), the horizon can be pushed as far as the
 * precision allows, and nothing says when the list is complete.
 */

const OPTIONS: readonly NumberId[] = ['cbrt2', 'cbrt3', 'root4of2', 'plastic'];
/** Digits of α: enough to judge convergents out to 10^400. */
const DIGITS = 1000;
const Y_MAX = 3.6;

export function ExceptionHunt() {
  const [id, setId] = useState<NumberId>('cbrt2');
  const [delta, setDelta] = useState(0.1);
  const [horizon, setHorizon] = useState(40);
  const info = NUMBERS[id];
  const alpha = numberValue(id, DIGITS);
  const terms = numberCF(id, DIGITS);
  const all = useMemo(() => convergentExponents(alpha, terms), [alpha, terms]);
  const result = useMemo(() => countExponentSolutions(alpha, terms, 2 + delta, horizon), [alpha, terms, delta, horizon]);
  const sols = result.solutions;
  const largest = sols.length ? sols[sols.length - 1] : null;
  const evertse = evertseLargeCount(info.degree ?? 2, delta);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, horizon], [2, Y_MAX], { left: 44, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, horizon, 5), [2, 2.5, 3, 3.5], {
        xLabel: 'log₁₀ q',
        fmtY: (v) => v.toFixed(1),
      });
      // Every convergent, faintly: the exponent each one achieves.
      for (const c of all) {
        if (c.log10q > horizon) break;
        disc(ctx, plot.x(c.log10q), plot.y(Math.min(Y_MAX, c.exponent)), 1.6, INK.muted);
      }
      drawCurve(ctx, plot, [[0, 2 + delta], [horizon, 2 + delta]], INK.bound, 1.5, [6, 4]);
      label(ctx, `2 + δ = ${(2 + delta).toFixed(2)}`, plot.left + plot.width - 4, plot.y(2 + delta) - 9, INK.bound, 'right');
      for (const s of sols) disc(ctx, plot.x(s.log10q), plot.y(Math.min(Y_MAX, s.exponent)), 4, INK.convergent);
      if (largest) {
        const x = plot.x(largest.log10q);
        const right = x < plot.left + plot.width * 0.6;
        label(ctx, `last found: q ≈ ${tenTo(largest.log10q, 1)}`, x + (right ? 8 : -8), plot.y(Math.min(Y_MAX, largest.exponent)) - 12, INK.convergent, right ? 'left' : 'right');
      }
    },
    [all, sols, largest, delta, horizon]
  );

  const quietSpan = largest ? horizon - largest.log10q : horizon;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas
          ref={ref}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label={`Exponents of the fractions approximating ${info.label}, with the exceptions to Roth's theorem above the line 2 + δ`}
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={sols.length} label={`exceptions found, q ≤ ${tenTo(horizon)}`} />
          <DemoStat value={largest ? tenTo(largest.log10q, 1) : '–'} label="largest exception found" />
          <DemoStat value={sci(evertse)} label="Evertse’s cap on the count of large ones" tone="emerald" />
          <DemoStat value="none" label="known bound on their size" tone="violet" />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="δ, how far past 2 the exponent must go" min={0.1} max={1} step={0.01} value={delta} displayValue={delta.toFixed(2)} onValueChange={setDelta} />
        <LabeledSlider label="horizon: search q up to 10^H" min={2} max={400} step={1} value={horizon} displayValue={tenTo(horizon)} onValueChange={setHorizon} />
        <Legend>
          <Key colour={INK.convergent}>exceptions: exponent above 2 + δ</Key>
          <Key colour={INK.muted}>other convergents</Key>
          <Key colour={INK.bound} dashed>
            Roth’s line 2 + δ
          </Key>
        </Legend>
        <HuntCallout
          label={info.label}
          count={sols.length}
          quietSpan={quietSpan}
          horizon={horizon}
          complete={result.complete}
          largestLog={largest?.log10q ?? null}
          evertse={evertse}
        />
        <DemoNote>
          Below q₀ = 2<sup>1/δ</sup> every denominator is tried; above it only convergents can qualify (Legendre), so the search runs through the continued fraction of{' '}
          {info.label}, computed to {DIGITS} certified digits. Evertse’s bound (arXiv:1008.2268, 2010) counts solutions with max(|p|, q) at least the height of{' '}
          {info.label}, measuring the exponent in max(|p|, q).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function HuntCallout({
  label,
  count,
  quietSpan,
  horizon,
  complete,
  largestLog,
  evertse,
}: {
  label: string;
  count: number;
  quietSpan: number;
  horizon: number;
  complete: boolean;
  largestLog: number | null;
  evertse: number;
}) {
  if (!complete) {
    return <DemoCallout>The search ran out of certified digits before {tenTo(horizon)}; the count shown covers what could be checked.</DemoCallout>;
  }
  if (largestLog === null) {
    return (
      <DemoCallout tone="emerald">
        No fraction with q ≤ {tenTo(horizon)} beats the exponent here. Roth’s theorem allows finitely many; this search found none, but it cannot say that none
        exist further out.
      </DemoCallout>
    );
  }
  if (quietSpan > 100) {
    return (
      <DemoCallout tone="violet">
        {count} exception{count === 1 ? '' : 's'}, the last near {tenTo(largestLog, 1)}, and then nothing for {Math.round(quietSpan)} orders of magnitude. It is
        very tempting to call the list complete. Roth’s theorem and Evertse’s count (at most {sci(evertse)} large ones) both allow one more at 10<sup>10⁶</sup>, or at
        any size at all: nothing in either result says where the last exception is.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      {count} fraction{count === 1 ? '' : 's'} with q ≤ {tenTo(horizon)} approximate {label} better than q<sup>−2−δ</sup>. Push the horizon out: the count soon stops
      growing, and the question becomes whether it has stopped for good.
    </DemoCallout>
  );
}
