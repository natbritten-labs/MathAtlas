'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { CONTINUOUS_EXAMPLES, type ExpPoly, expPolyFromODE, findZeros } from '@/lib/skolem/continuous';
import { formatComplex } from '@/lib/skolem/complex';
import { INK, disc, drawAxes, drawCurve, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { num } from '../shared/format';
import { OdeEditor, formatOde, type OdeSpec } from './OdeEditor';

/**
 * The continuous Skolem problem. A linear ODE with integer coefficients and integer initial values
 * has an exponential-polynomial solution f; plot it on [0, T], locate the zeros where it changes
 * sign, and flag the places where it comes close to 0 without changing sign.
 */

export function ContinuousZeros() {
  const [spec, setSpec] = useState<OdeSpec>(() => {
    const e = CONTINUOUS_EXAMPLES[0];
    return { coeffs: [...e.coeffs], init: [...e.init] };
  });
  const [T, setT] = useState(30);
  const preset = CONTINUOUS_EXAMPLES.find((e) => e.coeffs.join() === spec.coeffs.join() && e.init.join() === spec.init.join());
  const f = useMemo(() => expPolyFromODE(spec.coeffs, spec.init), [spec]);
  const report = useMemo(() => {
    if (!f) return null;
    const freq = Math.max(1, ...f.terms.map((t) => Math.abs(t.root.z.im)));
    return findZeros(f, T, { n: Math.max(2000, Math.min(40000, Math.ceil(T * freq * 40))) });
  }, [f, T]);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!report) return;
      const s = report.scale > 0 ? report.scale : 1;
      const plot = makePlot(width, height, [0, T], [-1.1 * s, 1.1 * s], { left: 52, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, niceTicks(0, T, 6), niceTicks(-s, s, 4), { xLabel: 't', fmtY: (v) => num(v, 2) });
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      // Thin the samples for drawing.
      const stride = Math.max(1, Math.floor(report.samples.length / (plot.width * 2)));
      const pts = report.samples.filter((_, i) => i % stride === 0);
      drawCurve(ctx, plot, pts, INK.term, 1.6);
      for (const t of report.nearTouches) {
        ctx.strokeStyle = INK.open;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(t.t), plot.y(0), 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
      for (const z of report.zeros) disc(ctx, plot.x(z), plot.y(0), 4, INK.zero);
    },
    [report, T]
  );

  const sigma = f?.sigma ?? 0;
  const closest = report?.nearTouches.reduce<number | null>((m, t) => (m === null || t.relative < m ? t.relative : m), null) ?? null;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
          <span className="font-mono text-foreground/90">{formatOde(spec.coeffs)}</span>
          <span className="text-muted-foreground">{preset ? preset.formula : 'your equation'}</span>
        </div>
        <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label="The solution f(t) with its zeros in rose and near touches circled in violet" />
        <p className="text-xs text-muted-foreground">
          {Math.abs(sigma) > 1e-12
            ? `Drawn as f(t)·e^(−${num(sigma, 3)}t), which has the same zeros, so that growth or decay does not hide them.`
            : 'Drawn as f(t).'}{' '}
          Roots: {f ? f.terms.map((t) => formatComplex(t.root.z, 3) + (t.root.multiplicity > 1 ? ` (×${t.root.multiplicity})` : '')).join(', ') : '–'}
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={report ? report.zeros.length : '–'} label={`sign-change zeros in [0, ${T}]`} tone="rose" />
          <DemoStat value={report ? report.nearTouches.length : '–'} label="near touches" tone="violet" />
          <DemoStat value={closest === null ? '–' : num(closest, 2)} label="closest approach, relative" tone="violet" />
          <DemoStat value={report?.zeros.length ? num(report.zeros[report.zeros.length - 1], 4) : '–'} label="last zero found" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Examples:</span>
          <OptionGroup
            aria-label="Example"
            options={CONTINUOUS_EXAMPLES.map((e) => ({ value: e.id, label: e.label }))}
            value={preset?.id ?? ''}
            onValueChange={(v) => {
              const e = CONTINUOUS_EXAMPLES.find((x) => x.id === v);
              if (e) setSpec({ coeffs: [...e.coeffs], init: [...e.init] });
            }}
          />
        </div>
        <OdeEditor value={spec} onChange={setSpec} />
        <LabeledSlider label="time horizon T" min={5} max={300} step={5} value={T} onValueChange={setT} />
        <Legend>
          <Key colour={INK.term}>f(t)</Key>
          <Key colour={INK.zero}>zero: f changes sign</Key>
          <Key colour={INK.open}>near touch: f comes close to 0 without changing sign</Key>
        </Legend>
        <ContinuousCallout id={preset?.id ?? null} f={f} zeros={report?.zeros.length ?? 0} touches={report?.nearTouches.length ?? 0} T={T} />
        <DemoNote>
          Sampled at up to 40,000 points; each sign change is narrowed by bisection, and each minimum of |f| that comes within 0.2% of the largest value drawn,
          without a sign change, is flagged. Floating-point arithmetic cannot tell a double zero from a miss by 10⁻¹⁶. Chonev, Ouaknine and Worrell (ICALP 2016)
          decide the bounded problem exactly, assuming Schanuel’s conjecture, which has had a Lean proof since December 2026 (not yet refereed).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ContinuousCallout({ id, f, zeros, touches, T }: { id: string | null; f: ExpPoly | null; zeros: number; touches: number; T: number }) {
  if (!f) return <DemoCallout>This equation could not be solved numerically; try other values.</DemoCallout>;
  if (f.zero) return <DemoCallout tone="violet">Every initial value is zero, so f is identically zero.</DemoCallout>;
  switch (id) {
    case 'touch':
      return (
        <DemoCallout tone="violet">
          1 − cos t touches 0 at every multiple of 2π and never goes below. Sampling sees no sign change, only a dip; the zeros are real, but numerically they are
          indistinguishable from near misses. This tangential case is the hard one.
        </DemoCallout>
      );
    case 'two-frequencies':
      return (
        <DemoCallout tone="violet">
          {touches
            ? `${touches} near ${touches === 1 ? 'miss' : 'misses'} out to t = ${T}, each where t is close to a multiple of 2π and √2·t is too. `
            : `Push T past 75 to find the first near misses. `}
          A zero would need both cosines to equal 1 at once, so √2 would be rational: there is none after t = 0. But the misses come arbitrarily close. In
          unbounded time, telling such a function from one that does touch 0 is exactly what is not known how to do in general.
        </DemoCallout>
      );
    case 'dominant':
      return (
        <DemoCallout tone="emerald">
          The real root 1 dominates the pair ±i, so eᵗ eventually outgrows 2 cos t and there are no zeros after the first. A dominant real root settles the
          continuous problem just as it settles the discrete one.
        </DemoCallout>
      );
    case 'sine':
    case 'damped':
      return (
        <DemoCallout>
          {zeros} zeros in [0, {T}], all clean sign changes. The dominant roots are a complex pair with nothing to break the tie, so the zeros go on for ever:
          for equations of order at most 8, whether there are infinitely many zeros is decidable unconditionally (Chonev, Ouaknine and Worrell, J. ACM 2023).
        </DemoCallout>
      );
    default:
      return (
        <DemoCallout>
          {zeros ? `${zeros} sign-change zero${zeros === 1 ? '' : 's'} in [0, ${T}]` : `No sign change in [0, ${T}]`}
          {touches ? ` and ${touches} near ${touches === 1 ? 'touch' : 'touches'}, which sampling cannot settle.` : '.'} A sign change proves a zero; the absence of
          one proves nothing about a touch.
        </DemoCallout>
      );
  }
}
