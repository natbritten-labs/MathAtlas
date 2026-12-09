'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { CONTINUOUS_EXAMPLES, compareSamples, evalScaled, expPolyFromODE, sampledRecurrence } from '@/lib/skolem/continuous';
import { formatComplex } from '@/lib/skolem/complex';
import { INK, disc, drawAxes, drawCurve, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { num } from '../shared/format';

/**
 * Sample a continuous solution f at t = nh. The samples u(n) = f(nh) satisfy a linear recurrence
 * whose roots are e^(λh). A sign change between samples proves a zero of f; two zeros between
 * samples, or a touch, leave no trace in the samples.
 */

const IDS = ['sine', 'damped', 'dominant', 'touch', 'two-frequencies'];
const T = 30;

export function SamplingDemo() {
  const [id, setId] = useState('sine');
  const [h, setH] = useState(1);
  const ex = CONTINUOUS_EXAMPLES.find((e) => e.id === id) ?? CONTINUOUS_EXAMPLES[0];
  const f = useMemo(() => expPolyFromODE(ex.coeffs, ex.init), [ex]);
  const cmp = useMemo(() => (f ? compareSamples(f, T, h) : null), [f, h]);
  const rec = useMemo(() => (f ? sampledRecurrence(f, h) : null), [f, h]);
  const line = useMemo<[number, number][]>(
    () => (f ? Array.from({ length: 1501 }, (_, i) => [(T * i) / 1500, evalScaled(f, (T * i) / 1500).g] as [number, number]) : []),
    [f]
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!f || !cmp) return;
      // The curve, from the same scaled function the samples use.
      let s = 0;
      for (const [, v] of line) if (Number.isFinite(v)) s = Math.max(s, Math.abs(v));
      s = s || 1;
      const plot = makePlot(width, height, [0, T], [-1.15 * s, 1.15 * s], { left: 52, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, niceTicks(0, T, 6), niceTicks(-s, s, 4), { xLabel: 't', fmtY: (v) => num(v, 2) });
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      drawCurve(ctx, plot, line, 'rgba(251, 191, 36, 0.35)', 1.4);
      for (const z of cmp.hidden) {
        ctx.strokeStyle = INK.open;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(z), plot.y(0), 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
      for (const z of cmp.zerosOfF) disc(ctx, plot.x(z), plot.y(0), 3, INK.zero);
      // Sample stems and dots.
      for (const [t, v] of cmp.samples) {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plot.x(t), plot.y(0));
        ctx.lineTo(plot.x(t), plot.y(v));
        ctx.stroke();
        disc(ctx, plot.x(t), plot.y(v), cmp.samples.length > 120 ? 2 : 3.5, INK.term);
      }
      // A green tick above each gap where the samples change sign.
      ctx.fillStyle = INK.proved;
      for (const n of cmp.signChanges) ctx.fillRect(plot.x(n * h), plot.top, Math.max(1, plot.x((n + 1) * h) - plot.x(n * h)), 4);
    },
    [f, cmp, h, line]
  );

  const missed = cmp ? cmp.hidden.length : 0;
  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="text-xs text-muted-foreground">
          <span className="font-mono text-foreground/90">{ex.formula}</span>, sampled at t = 0, {num(h, 2)}, {num(2 * h, 2)}, …
        </div>
        <canvas ref={ref} className="h-[250px] w-full rounded" role="img" aria-label="The continuous curve with its samples; zeros of f in rose, zeros the samples miss circled in violet" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={cmp ? cmp.zerosOfF.length : '–'} label={`zeros of f in [0, ${T}]`} tone="rose" />
          <DemoStat value={cmp ? cmp.signChanges.length : '–'} label="sign changes in the samples" tone="emerald" />
          <DemoStat value={missed} label="zeros the samples miss" tone="violet" />
          <DemoStat value={rec ? rec.coeffs.length : '–'} label="order of the sampled recurrence" />
        </div>
        {rec && (
          <div className="rounded-lg border bg-muted/30 p-3 font-mono text-xs leading-relaxed break-words">
            u(n + {rec.coeffs.length}) = {rec.coeffs.map((b, i) => `${i === 0 ? '' : b < 0 ? ' − ' : ' + '}${num(i === 0 ? b : Math.abs(b), 5)}·u(n${rec.coeffs.length - 1 - i ? ` + ${rec.coeffs.length - 1 - i}` : ''})`).join('')}
            <div className="mt-1 text-muted-foreground">
              roots e<sup>λh</sup>: {rec.roots.map((r) => `${formatComplex(r.z, 3)} (|·| = ${num(r.modulus, 3)})`).join(', ')}
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={IDS.map((i) => ({ value: i, label: CONTINUOUS_EXAMPLES.find((e) => e.id === i)?.label ?? i }))} value={id} onValueChange={setId} />
        <LabeledSlider label="sampling step h" min={0.1} max={3} step={0.05} value={h} displayValue={`h = ${h.toFixed(2)}`} onValueChange={setH} />
        <Legend>
          <Key colour={INK.term}>samples u(n) = f(nh)</Key>
          <Key colour={INK.zero}>zeros of f</Key>
          <Key colour={INK.proved}>a sign change between samples</Key>
          <Key colour={INK.open}>a zero with no sign change around it</Key>
        </Legend>
        <SamplingCallout id={id} h={h} missed={missed} changes={cmp?.signChanges.length ?? 0} zeros={cmp?.zerosOfF.length ?? 0} />
        <DemoNote>
          The samples satisfy the recurrence above exactly (up to rounding), with characteristic roots e<sup>λh</sup> for the roots λ of the differential equation. For
          sin t and h = 1 the recurrence is u(n + 2) = 2 cos 1 · u(n + 1) − u(n), and 2 cos 1 is transcendental (Lindemann–Weierstrass), so sampling does not turn
          the continuous problem into a Skolem problem over the integers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SamplingCallout({ id, h, missed, changes, zeros }: { id: string; h: number; missed: number; changes: number; zeros: number }) {
  if (id === 'touch') {
    return (
      <DemoCallout tone="violet">
        1 − cos t never goes negative, so the samples never change sign, whatever h is. Its zeros at multiples of 2π show up in the samples only if a sample lands
        exactly on one, which needs h to be a rational multiple of 2π.
      </DemoCallout>
    );
  }
  if (id === 'two-frequencies') {
    return (
      <DemoCallout tone="violet">
        The only zero is at t = 0, where a sample sits on it. After that f stays positive and so do the samples, which satisfy a recurrence of order 5 with all
        five roots on the unit circle. Whether that sampled sequence ever hits 0 exactly is a Skolem question about real, not integer, numbers.
      </DemoCallout>
    );
  }
  if (missed > 0) {
    return (
      <DemoCallout tone="violet">
        With h = {h.toFixed(2)} the samples change sign {changes} times, but f has {zeros} zeros: {missed} of them fall between two samples of the same sign. A
        discrete sequence can stay positive while the curve through it dips below zero and back.
      </DemoCallout>
    );
  }
  if (zeros === 0) {
    return (
      <DemoCallout>
        f has no sign-change zeros in [0, 30] here, and neither do its samples. Whether a sample is exactly 0 is the Skolem question for the sampled sequence.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Every zero of f in [0, 30] shows as a sign change between consecutive samples. That is guaranteed only when zeros are further apart than h; the samples
      themselves are almost never exactly 0.
    </DemoCallout>
  );
}
