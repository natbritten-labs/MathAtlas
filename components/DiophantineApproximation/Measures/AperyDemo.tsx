'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { aperyForms, aperyMeasure, aperyRows } from '@/lib/diophantine/measures';
import { APERY_B } from '@/lib/diophantine/oeis-data';
import { short } from '../shared/NumberPicker';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, superscript, useCanvas } from '../shared/canvas';

/**
 * Apéry’s proof that ζ(3) is irrational, run live. Two sequences from one recurrence give fractions
 * aₙ/bₙ → ζ(3); multiplying by 2dₙ³ makes the coefficients integers, and the integer combination
 * 2dₙ³bₙ·ζ(3) − 2dₙ³aₙ still tends to 0 without ever reaching it. If ζ(3) were P/Q, that
 * combination would be a nonzero multiple of 1/Q: the slider for Q shows where that breaks.
 */

const N_MAX = 150;
/** The teal combination reaches about 10⁻⁴¹ by n = 150, so every Q up to 10⁴⁰ is crossed on the chart. */
const Q_MAX_LOG = 40;

export function AperyDemo() {
  const [n, setN] = useState(30);
  const [logQ, setLogQ] = useState(20);
  const ALL = useMemo(() => aperyForms(N_MAX), []);
  const row = ALL[n - 1];
  const exact = useMemo(() => aperyRows(n)[n], [n]);
  const crossing = ALL.find((f) => f.log10Form < -logQ);
  const oeisOk = n < APERY_B.length ? exact.b === BigInt(APERY_B[n]) : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const yMin = Math.floor(Math.min(...ALL.map((f) => f.log10Gap)) / 50) * 50;
      const yMaxRaw = Math.max(...ALL.map((f) => f.log10Clear));
      const yMax = Math.ceil(yMaxRaw / 50) * 50;
      const plot = makePlot(width, height, [0, N_MAX], [yMin, yMax], { left: 48, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, N_MAX, 5), niceTicks(yMin, yMax, 5), {
        xLabel: 'n',
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      // the hypothetical 1/Q floor
      ctx.save();
      ctx.strokeStyle = INK.bound;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(-logQ));
      ctx.lineTo(plot.left + plot.width, plot.y(-logQ));
      ctx.stroke();
      ctx.restore();
      label(ctx, `1/Q = 10${superscript(-logQ)}`, plot.left + plot.width - 6, plot.y(-logQ) - 9, INK.bound, 'right');
      drawCurve(ctx, plot, ALL.map((f) => [f.n, f.log10Clear] as [number, number]), INK.muted, 2);
      drawCurve(ctx, plot, ALL.map((f) => [f.n, f.log10Gap] as [number, number]), INK.data, 2);
      drawCurve(ctx, plot, ALL.map((f) => [f.n, f.log10Form] as [number, number]), INK.convergent, 2.5);
      disc(ctx, plot.x(n), plot.y(row.log10Form), 5, INK.target);
      if (crossing) disc(ctx, plot.x(crossing.n), plot.y(crossing.log10Form), 4, INK.bound);
    },
    [ALL, n, logQ, row]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Apéry's sequences on a logarithmic scale" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={compact(exact.b)} label={`b${sub(n)}, an integer of ${exact.b.toString().length} digits`} />
          <DemoStat value={`10${superscript(Math.round(row.log10Gap))}`} label={`|b${sub(n)}ζ(3) − a${sub(n)}|`} tone="orange" />
          <DemoStat value={`10${superscript(Math.round(row.log10Clear))}`} label={`2d${sub(n)}³, clears the denominators`} />
          <DemoStat value={`10^${row.log10Form.toFixed(1)}`} label="the integer combination" tone="teal" />
          <DemoStat
            value={oeisOk === null ? '—' : oeisOk ? 'matches' : 'differs'}
            label={n < APERY_B.length ? `b${sub(n)} vs OEIS A005259` : 'OEIS list bundled to n = 19'}
            tone={oeisOk ? 'emerald' : undefined}
            alarming={oeisOk === false}
          />
          <DemoStat value={aperyMeasure().toFixed(3)} label="the measure it gives: μ(ζ(3)) ≤" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="n" min={1} max={N_MAX} value={n} onValueChange={(v) => setN(Math.round(v))} />
        <LabeledSlider
          label="suppose ζ(3) = P/Q with Q up to 10^k"
          min={2}
          max={Q_MAX_LOG}
          value={logQ}
          displayValue={`k = ${logQ}`}
          onValueChange={(v) => setLogQ(Math.round(v))}
          tone="rose"
        />
        <Legend>
          <Key colour={INK.data}>|bₙζ(3) − aₙ|</Key>
          <Key colour={INK.muted}>2dₙ³</Key>
          <Key colour={INK.convergent}>2dₙ³bₙ·ζ(3) − 2dₙ³aₙ</Key>
          <Key colour={INK.bound} dashed>
            the floor 1/Q
          </Key>
        </Legend>
        <DemoCallout tone={crossing ? 'rose' : undefined}>
          {crossing ? (
            <>
              If ζ(3) were a fraction P/Q with Q ≤ 10{superscript(logQ)}, then 2dₙ³bₙ·P/Q − 2dₙ³aₙ would be a whole number divided by Q, and not zero, so at least
              1/Q. At n = {crossing.n} the teal combination is 10<sup>{crossing.log10Form.toFixed(1)}</sup>, below that floor: contradiction. Push Q as high as you
              like and the curve still crosses, because it falls at a steady slope for ever.
            </>
          ) : (
            <>No crossing below n = {N_MAX} for this Q; the line would still be crossed further on.</>
          )}
        </DemoCallout>
        <DemoNote>
          bₙ and aₙ satisfy n³uₙ = (34n³ − 51n² + 27n − 5)uₙ₋₁ − (n − 1)³uₙ₋₂ with b₀ = 1, b₁ = 5, a₀ = 0, a₁ = 6 (Apéry, 1978), computed here in exact
          rational arithmetic; dₙ = lcm(1, …, n), and ζ(3) to {Math.ceil(3 * N_MAX + 40)} digits. The orange curve falls like (1 + √2)<sup>−4n</sup> and the grey
          one rises like e<sup>3n</sup>, so the teal one falls. Apéry numbers from OEIS A005259 (oeis.org, CC BY-SA 4.0).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
function sub(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUB[Number(d)])
    .join('');
}

/** Short integers in full; long ones as d.dd × 10ᵏ, so the stat fits its narrow column. */
function compact(b: bigint): string {
  const digits = b.toString();
  if (digits.length <= 10) return short(b);
  return `${digits[0]}.${digits.slice(1, 3)} × 10${superscript(digits.length - 1)}`;
}
