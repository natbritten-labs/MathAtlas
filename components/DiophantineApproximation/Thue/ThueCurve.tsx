'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { curvePoints, FORMS, formRoots, searchThue } from '@/lib/diophantine/thue';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';

/**
 * The curve F(x, y) = m and its integer points. Far from the origin the curve hugs the lines
 * x = θy, θ a real root of F(t, 1), so an integer point far out is a fraction x/y very close to θ.
 */

const MAX_Y = 5000;

export function ThueCurve() {
  const [formId, setFormId] = useState(FORMS[0].id);
  const [m, setM] = useState(1);
  const [logY, setLogY] = useState(2.5);
  const form = FORMS.find((f) => f.id === formId)!;
  const Y = Math.round(10 ** logY);
  const query = useDeferredValue({ coeffs: form.coeffs, m, Y });
  const sols = useMemo(() => (query.m === 0 ? [] : searchThue(query.coeffs, query.m, query.Y)), [query]);
  const roots = useMemo(() => formRoots(form.coeffs), [form]);
  const far = sols.reduce((best, s) => (Math.abs(s[1]) > Math.abs(best[1]) ? s : best), [0, 0] as [number, number]);
  const R = Math.max(4, Math.min(1e6, 1.25 * Math.max(...sols.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y))), 3)));
  const curve = useMemo(() => (m === 0 ? [] : curvePoints(form.coeffs, m, R, 700)), [form, m, R]);
  const published = m === 1 && form.knownOne ? form.knownOne.length : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const aspect = width / height;
      const plot = makePlot(width, height, [-R * aspect, R * aspect], [-R, R], { left: 40, right: 12, top: 12, bottom: 36 });
      const ticks = niceTicks(-R, R, 4);
      drawAxes(ctx, plot, niceTicks(-R * aspect, R * aspect, 6), ticks, { xLabel: 'x', fmtX: fmt, fmtY: fmt });
      for (const t of roots) drawCurve(ctx, plot, [[-t * R * 2, -R * 2], [t * R * 2, R * 2]], INK.bound, 1.2, [5, 4]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      for (const [x, y] of curve) disc(ctx, plot.x(x), plot.y(y), 1, INK.target);
      ctx.restore();
      const byDistance = [...sols].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
      sols.forEach(([x, y]) => disc(ctx, plot.x(x), plot.y(y), 4.5, INK.convergent));
      byDistance.slice(0, 4).forEach(([x, y], i) => {
        const px = plot.x(x);
        const left = px > plot.left + plot.width / 2;
        label(ctx, `(${x}, ${y})`, px + (left ? -8 : 8), plot.y(y) + (i % 2 ? 12 : -12), INK.convergent, left ? 'right' : 'left');
      });
    },
    [curve, sols, roots, R]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[320px] w-full rounded" role="img" aria-label={`The curve ${form.label} = ${m} with its integer points`} />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={sols.length} label={`integer solutions with |y| ≤ ${Y.toLocaleString('en-US')}`} />
          <DemoStat value={sols.length ? `(${far[0]}, ${far[1]})` : '–'} label="the farthest out" />
          <DemoStat value={roots.length} label="real asymptotes x = θy" />
          {published !== null && <DemoStat value={published} label="solutions of F = 1 in the literature" tone="orange" />}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="binary form" value={formId} onValueChange={setFormId} options={FORMS.map((f) => ({ value: f.id, label: f.label }))} />
        <LabeledSlider label="m, the right-hand side" min={-60} max={60} step={1} value={m} onValueChange={setM} />
        <LabeledSlider
          label="search |y| up to"
          min={1}
          max={Math.log10(MAX_Y)}
          step={0.01}
          value={logY}
          displayValue={Y.toLocaleString('en-US')}
          onValueChange={setLogY}
        />
        <Legend>
          <Key colour={INK.target}>the real curve F(x, y) = m</Key>
          <Key colour={INK.bound} dashed>
            asymptotes x = θy
          </Key>
          <Key colour={INK.convergent}>integer solutions</Key>
        </Legend>
        <CurveCallout m={m} count={sols.length} far={far} Y={Y} published={published} label={form.label} />
        <DemoNote>
          For each y the real roots in x are found numerically, and the integers next to them are checked exactly in BigInt. {form.source}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function fmt(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e4) return `${(v / 1000).toFixed(0)}k`;
  return String(Math.round(v * 100) / 100);
}

function CurveCallout({
  m,
  count,
  far,
  Y,
  published,
  label,
}: {
  m: number;
  count: number;
  far: [number, number];
  Y: number;
  published: number | null;
  label: string;
}) {
  if (m === 0) {
    return <DemoCallout>With m = 0 the only solution is (0, 0): the form has no rational roots, so F(x, y) = 0 forces x = y = 0. Pick another m.</DemoCallout>;
  }
  if (count === 0) {
    return (
      <DemoCallout>
        {label} = {m} has no solutions with |y| ≤ {Y.toLocaleString('en-US')}. Some m are never reached at all, often for a reason modulo a small number
        {label === 'x³ − 2y³' ? ': cubes are 0 or ±1 modulo 9, so x³ − 2y³ is never 4 or 5 more than a multiple of 9.' : '.'}
      </DemoCallout>
    );
  }
  const [x, y] = far;
  return (
    <DemoCallout tone="emerald">
      {count} solution{count === 1 ? '' : 's'}, the farthest at ({x}, {y}). Out there the curve is nearly the dashed line, so x/y = {y ? (x / y).toFixed(8) : '–'} is a
      very good approximation to a root.{' '}
      {published !== null
        ? count === published
          ? 'This matches the published list exactly.'
          : 'Widen the search to recover the published list.'
        : 'Thue proved the list is finite for every m, but his proof does not say how far to search.'}
    </DemoCallout>
  );
}
