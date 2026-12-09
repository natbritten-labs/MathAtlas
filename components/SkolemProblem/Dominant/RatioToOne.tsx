'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { formatBig } from '@/lib/skolem/bigint';
import { exampleById } from '@/lib/skolem/data';
import { DOMINANT_EXAMPLES, analyseDominant, dominantValue, ratioToDominant, relativeSizes, restOverDominant } from '@/lib/skolem/dominant';
import { formatComplex } from '@/lib/skolem/complex';
import { makeRecurrence, terms } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { num } from '../shared/format';

/**
 * u(n)/D(n) → 1: the gap |u(n)/D(n) − 1| on a log scale, and each smaller root’s part relative to
 * the dominant one, falling like (|λᵢ|/|λ|)ⁿ.
 */

const N_MAX = 300;

const CHOICES: { id: string; label: string; coeffs: readonly number[]; init: readonly number[] }[] = [
  ...['fibonacci', 'tribonacci'].map((id) => {
    const e = exampleById(id);
    return { id, label: e.label, coeffs: e.coeffs, init: e.init };
  }),
  ...DOMINANT_EXAMPLES.map((e) => ({ id: e.id, label: e.label, coeffs: e.coeffs, init: e.init })),
];

export function RatioToOne() {
  const [id, setId] = useState('five-zeros');
  const [n, setN] = useState(30);
  const choice = CHOICES.find((c) => c.id === id) ?? CHOICES[0];
  const rec = useMemo(() => makeRecurrence(choice.coeffs, choice.init), [choice]);
  const a = useMemo(() => analyseDominant(rec), [rec]);
  const exact = useMemo(() => terms(rec, N_MAX + 1, 4000).values, [rec]);
  const gap = useMemo(() => Array.from({ length: N_MAX + 1 }, (_, k) => restOverDominant(a, k)), [a]);
  const parts = useMemo(() => Array.from({ length: N_MAX + 1 }, (_, k) => relativeSizes(a, k)), [a]);
  const un = exact[n];
  const ratio = un !== undefined ? ratioToDominant(a, n, un) : NaN;
  const d = dominantValue(a, n);
  const gapN = gap[n];
  const tenfold = a.rho > 0 && a.rho < 1 ? Math.log(0.1) / Math.log(a.rho) : Infinity;

  const ref = useCanvas(
    (ctx, width, height) => {
      const lo = -18;
      const plot = makePlot(width, height, [0, N_MAX], [lo, 3], { left: 46, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, N_MAX, 6), [-15, -10, -5, 0], { xLabel: 'n', fmtY: (v) => (v === 0 ? '1' : `10^${v}`) });
      // Each smaller root's share.
      const k = parts[0]?.length ?? 0;
      for (let i = 0; i < k; i++) {
        drawCurve(
          ctx,
          plot,
          parts.map((row, m) => [m, Math.max(lo, row[i])] as [number, number]),
          INK.muted,
          1.5,
          [5, 4]
        );
      }
      drawCurve(
        ctx,
        plot,
        gap.map((g, m) => [m, Math.max(lo, Math.log10(Math.abs(g)))] as [number, number]),
        INK.term,
        2.5
      );
      // The exact terms agree wherever double precision can see the gap.
      for (let m = 0; m <= N_MAX; m += 1) {
        const e = exact[m];
        if (e === undefined) break;
        const r = ratioToDominant(a, m, e) - 1;
        if (Math.abs(r) > 1e-11 && Number.isFinite(r) && m % 3 === 0) disc(ctx, plot.x(m), plot.y(Math.log10(Math.abs(r))), 2.2, INK.term);
      }
      ctx.strokeStyle = INK.dominant;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(n), plot.top);
      ctx.lineTo(plot.x(n), plot.top + plot.height);
      ctx.stroke();
      if (Number.isFinite(gapN)) disc(ctx, plot.x(n), plot.y(Math.max(lo, Math.log10(Math.abs(gapN)))), 5, INK.dominant);
      label(ctx, `n = ${n}`, plot.x(n) + (n > N_MAX * 0.8 ? -6 : 6), plot.top + 10, INK.dominant, n > N_MAX * 0.8 ? 'right' : 'left');
    },
    [gap, parts, exact, a, n, gapN]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[260px] w-full rounded"
          role="img"
          aria-label="On a log scale against n, the gap between u(n) divided by its dominant part and 1, and the share of each smaller root, all shrinking geometrically"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={un !== undefined ? formatBig(un, 16) : '–'} label={`u(${n}), exact`} tone="amber" />
          <DemoStat value={Number.isFinite(d.log10) ? `${d.sign < 0 ? '−' : ''}${num(10 ** d.log10, 6)}` : '–'} label={`D(${n}), the dominant part`} tone="cyan" />
          <DemoStat value={Number.isFinite(ratio) ? ratio.toFixed(12) : '–'} label="u(n)/D(n)" tone="amber" />
          <DemoStat value={Number.isFinite(gapN) ? num(gapN, 3) : '–'} label="u(n)/D(n) − 1 = R(n)/D(n)" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Sequence</span>
          <OptionGroup aria-label="Sequence" options={CHOICES.map((c) => ({ value: c.id, label: c.label }))} value={id} onValueChange={setId} />
        </div>
        <LabeledSlider label="n" min={0} max={N_MAX} step={1} value={n} onValueChange={setN} tone="cyan" />
        <Legend>
          <Key colour={INK.term}>|u(n)/D(n) − 1|: closed form (line) and exact terms (dots)</Key>
          <Key colour={INK.muted} dashed>
            each smaller root’s part ÷ the dominant part
          </Key>
          <Key colour={INK.dominant}>the chosen n</Key>
        </Legend>
        <RatioCallout
          n={n}
          gap={gapN}
          rho={a.rho}
          tenfold={tenfold}
          lambda={a.dominant[0] ? formatComplex(a.dominant[0].root.z, 4) : '–'}
          degree={a.degree}
        />
        <DemoNote>
          D(n) = P(n)λⁿ is the part of the dominant root λ and R(n) = u(n) − D(n) the rest. The line is R(n)/D(n) from the closed form with every root scaled by
          |λ|, so nothing overflows; the dots compute u(n)/D(n) − 1 from the exact term, and stop once the gap drops below the 16 digits of double precision.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RatioCallout({ n, gap, rho, tenfold, lambda, degree }: { n: number; gap: number; rho: number; tenfold: number; lambda: string; degree: number }) {
  const big = Math.abs(gap) >= 1;
  if (big) {
    return (
      <DemoCallout>
        At n = {n} the rest is still as large as the dominant part (|R/D| = {num(Math.abs(gap), 3)}), so they can cancel: early zeros live here. Move n to the right
        and watch the gap fall.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="cyan">
      At n = {n}, u(n) agrees with the dominant part {lambda === '–' ? '' : `of λ = ${lambda} `}to within {num(Math.abs(gap) * 100, 3)}%. The gap shrinks by a factor
      of about {num(rho, 3)} per step{degree > 0 ? ', and a little faster still, since the repeated dominant root brings a factor of n into D(n)' : ''}, a factor of ten every{' '}
      {Number.isFinite(tenfold) ? num(tenfold, 2) : '–'} steps. Once it is below 1 for good, u(n) cannot vanish: the rest is too small to cancel the dominant
      part. Making that moment explicit, with a bound on the rest, gives the threshold N.
    </DemoCallout>
  );
}
