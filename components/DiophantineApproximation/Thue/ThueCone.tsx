'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { FORMS, formRoots, MAX_SMALL_RANGE, smallValues, thueConstant } from '@/lib/diophantine/thue';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * Why Thue equations are about approximation. Every small value |F(x, y)| ≤ M puts x/y within
 * C·M/y^d of a root θ: on a log–log plot the points sit under a line of slope −d. Thue proved
 * that exponents above d/2 + 1 occur only finitely often, so for large y the points must stop.
 */

export function ThueCone() {
  const [formId, setFormId] = useState(FORMS[0].id);
  const [logM, setLogM] = useState(1);
  const form = FORMS.find((f) => f.id === formId)!;
  const M = Math.round(10 ** logM);
  const d = form.coeffs.length - 1;
  const query = useDeferredValue({ coeffs: form.coeffs, M });
  const vals = useMemo(() => smallValues(query.coeffs, MAX_SMALL_RANGE, query.M), [query]);
  const C = useMemo(() => Math.max(...formRoots(form.coeffs).map((t) => Math.min(1e6, thueConstant(form.coeffs, t)))), [form]);
  const far = vals.filter((v) => v.y >= 2);
  const best = far.reduce<{ e: number; x: number; y: number } | null>((b, v) => {
    const e = -v.log10Dist / v.log10y;
    return !b || e > b.e ? { e, x: v.x, y: v.y } : b;
  }, null);
  const top = Math.log10(C * M);
  // The line is an estimate that is only sharp for large y; a few small-y pairs poke above it.
  const above = vals.filter((v) => v.log10Dist > top - d * v.log10y);
  const maxYAbove = above.reduce((a, v) => Math.max(a, v.y), 0);
  const xMax = Math.log10(MAX_SMALL_RANGE);
  const yMin = -9;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, xMax], [yMin, 1], { left: 44, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2], [-8, -6, -4, -2, 0], {
        xLabel: 'log₁₀ y',
        fmtX: (v) => String(v),
        fmtY: (v) => String(v),
      });
      drawCurve(ctx, plot, [[0, top], [xMax, top - d * xMax]], INK.bound, 2);
      drawCurve(ctx, plot, [[0, top], [xMax, top - (d / 2 + 1) * xMax]], INK.ineffective, 1.5, [6, 4]);
      for (const v of vals) {
        const one = Math.abs(v.value) === 1;
        disc(ctx, plot.x(v.log10y), plot.y(Math.min(1, Math.max(yMin, v.log10Dist))), one ? 4 : 2.8, one ? INK.convergent : INK.target);
      }
      label(ctx, `slope −${d}: C·M/y^${d}`, plot.x(xMax) - 4, plot.y(top - d * xMax) - 12, INK.bound, 'right');
      label(ctx, `slope −${d / 2 + 1}: Thue`, plot.x(xMax) - 4, plot.y(top - (d / 2 + 1) * xMax) - 12, INK.ineffective, 'right');
    },
    [vals, top, d, xMax]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas
          ref={ref}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label="How close x over y comes to a root, against y, for every small value of the form, under a line of slope minus d"
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={vals.length} label={`(x, y) with 0 < |F| ≤ ${M}, y ≤ ${MAX_SMALL_RANGE}`} />
          <DemoStat value={far.length ? Math.max(...far.map((v) => v.y)) : '–'} label="largest y among them" />
          <DemoStat value={best ? best.e.toFixed(2) : '–'} label={best ? `best exponent, at ${best.x}/${best.y}` : 'best exponent'} />
          <DemoStat value={(d / 2 + 1).toFixed(1)} label="Thue’s exponent d/2 + 1" tone="violet" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="binary form" value={formId} onValueChange={setFormId} options={FORMS.map((f) => ({ value: f.id, label: f.label }))} />
        <LabeledSlider label="M: allow |F(x, y)| up to" min={0} max={3} step={0.01} value={logM} displayValue={M} onValueChange={setLogM} />
        <Legend>
          <Key colour={INK.convergent}>F(x, y) = ±1</Key>
          <Key colour={INK.target}>other small values</Key>
          <Key colour={INK.bound}>the line C·M/y<sup>d</sup></Key>
          <Key colour={INK.ineffective} dashed>
            slope −(d/2 + 1)
          </Key>
        </Legend>
        <ConeCallout count={vals.length} above={above.length} maxYAbove={maxYAbove} best={best} d={d} M={M} />
        <DemoNote>
          Vertical: log₁₀ |θ − x/y| for the nearest real root θ of F(t, 1). From F(x, y) = a₀∏(x − θᵢy), |θ − x/y| ≤ C·|F(x, y)|/y<sup>d</sup> with C = 1/(|a₀|∏|θ − θᵢ|)
          over the other roots, up to a factor close to 1. Every coprime (x, y) with 1 ≤ y ≤ {MAX_SMALL_RANGE} is tested.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ConeCallout({
  count,
  above,
  maxYAbove,
  best,
  d,
  M,
}: {
  count: number;
  above: number;
  maxYAbove: number;
  best: { e: number; x: number; y: number } | null;
  d: number;
  M: number;
}) {
  if (!best) return <DemoCallout>No small values with y ≥ 2 yet. Raise M.</DemoCallout>;
  const placement =
    above === 0
      ? 'they all sit under the rose line'
      : `all but ${above} sit under the rose line (the exceptions have y ≤ ${maxYAbove}, where the estimate is rough)`;
  return (
    <DemoCallout>
      {count} pair{count === 1 ? ' gives' : 's give'} |F(x, y)| ≤ {M}, and {placement}: each is a fraction x/y within about {`${M}/y^${d}`} of a root, an exponent near{' '}
      {d} once y is large. The best, {best.x}/{best.y}, reaches exponent {best.e.toFixed(2)}; with y this small the exponent is a rough guide. Thue proved in 1909
      that exponents above {d / 2 + 1} (the violet line’s slope) happen only finitely often, so for any fixed M the points must eventually stop. His proof is
      ineffective: it says the cloud ends but not where.
    </DemoCallout>
  );
}
