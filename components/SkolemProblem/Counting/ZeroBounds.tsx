'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO_RECORDS } from '@/lib/skolem/data';
import { type BoundId, ZERO_BOUNDS, amorosoViadaWorst, boundTower, describeDigits, iteratedLog10, towerLog10 } from '@/lib/skolem/zero-count';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';

/**
 * The general bounds on the number of zeros of a non-degenerate recurrence of order t, against the
 * most zeros anyone has found. The bounds are towers of exponentials, so the chart plots log₁₀
 * applied one, two or three times; every value is computed from the formulas without overflow.
 */

const ORDERS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const STYLE: Record<BoundId, { dash: number[]; width: number }> = {
  schmidt: { dash: [2, 4], width: 1.6 },
  ess: { dash: [8, 4], width: 1.6 },
  allen: { dash: [4, 3], width: 1.6 },
  'amoroso-viada': { dash: [], width: 2.4 },
};
const LEVEL_LABEL = { 1: 'log₁₀ N (about the number of digits)', 2: 'log₁₀ log₁₀ N', 3: 'log₁₀ log₁₀ log₁₀ N' } as const;

type Level = 1 | 2 | 3;

export function ZeroBounds() {
  const [level, setLevel] = useState<Level>(2);
  const [order, setOrder] = useState(3);
  const series = useMemo(
    () =>
      ZERO_BOUNDS.map((b) => ({
        bound: b,
        pts: ORDERS.map((t) => {
          const tower = boundTower(b.id, t);
          return [t, tower ? towerLog10(tower, level) : NaN] as [number, number];
        }),
      })),
    [level]
  );
  const records = ZERO_RECORDS.map((r) => ({ r, y: iteratedLog10(r.count, level) }));
  const finite = series.flatMap((s) => s.pts.map((p) => p[1])).filter((v) => Number.isFinite(v));
  const cap = level === 1 ? 2e5 : level === 2 ? 80 : 40;
  const yMax = Math.min(cap, Math.max(1, ...finite));
  const yMin = Math.min(0, ...records.map((x) => x.y).filter((v) => Number.isFinite(v)));

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1.6, 10.4], [yMin, yMax * 1.08], { left: 56, right: 70, top: 14, bottom: 36 });
      drawAxes(ctx, plot, ORDERS, niceTicks(yMin, yMax, 5), {
        xLabel: 'order t',
        fmtY: (v) => (Math.abs(v) >= 1e4 ? `${(v / 1000).toFixed(0)}k` : String(v)).replace('-', '−'),
      });
      drawCurve(ctx, plot, [[ORDERS[0], 0], [ORDERS[ORDERS.length - 1], 0]], INK.axis, 1);
      drawCurve(ctx, plot, [[order, yMin], [order, yMax * 1.08]], INK.dim, 1, [2, 4]);
      for (const s of series) {
        const st = STYLE[s.bound.id];
        const clipped = s.pts.map(([x, y]) => [x, Number.isFinite(y) || y === Infinity ? Math.min(y, yMax * 1.2) : NaN] as [number, number]);
        drawCurve(ctx, plot, clipped, INK.proved, st.width, st.dash);
        for (const [x, y] of s.pts) {
          if (y === Infinity || y > yMax * 1.08) {
            // Off the top: a small arrow.
            const px = plot.x(x);
            ctx.fillStyle = INK.proved;
            ctx.beginPath();
            ctx.moveTo(px - 4, plot.top + 8);
            ctx.lineTo(px + 4, plot.top + 8);
            ctx.lineTo(px, plot.top + 1);
            ctx.fill();
          } else if (Number.isFinite(y)) disc(ctx, plot.x(x), plot.y(y), 2.2, INK.proved);
        }
        const last = [...s.pts].reverse().find(([, y]) => Number.isFinite(y) && y <= yMax * 1.08);
        if (last) label(ctx, s.bound.author.split(',')[0].split(' and ')[0], plot.x(last[0]) + 6, plot.y(last[1]), INK.proved, 'left');
      }
      for (const { r, y } of records) {
        if (!Number.isFinite(y)) continue;
        disc(ctx, plot.x(r.order), plot.y(y), 4.2, INK.data);
      }
      if (level === 3) label(ctx, 'records: below the axis (log of a negative number)', plot.left + 6, plot.y(yMin) - 10, INK.data, 'left');
    },
    [series, records, level, yMax, yMin, order]
  );

  const record = ZERO_RECORDS.find((r) => r.order === order);
  const worst = amorosoViadaWorst(order);
  const av = boundTower('amoroso-viada', order, { simple: true })!;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Bounds on the number of zeros against the order, on an iterated log scale, with the known records" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={record ? record.count : 'unknown'} label={`most zeros known at order ${order}`} tone="orange" />
          <DemoStat value={record ? (record.maximal ? 'proved' : 'open') : '–'} label="is that the maximum?" tone={record?.maximal ? 'emerald' : 'violet'} />
          <DemoStat value={describeDigits(av)} label="digits in the best bound, simple case" tone="emerald" />
          <DemoStat value={describeDigits(worst.tower)} label={`digits in the best bound, general (k = ${worst.k}, a = ${worst.a})`} tone="emerald" />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="order t" min={2} max={10} value={order} onValueChange={setOrder} />
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">Vertical axis</span>
            <OptionGroup
              aria-label="How many logarithms"
              value={level}
              onValueChange={setLevel}
              options={[
                { value: 1, label: 'log₁₀' },
                { value: 2, label: 'log₁₀ log₁₀' },
                { value: 3, label: 'log₁₀ log₁₀ log₁₀' },
              ]}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] text-xs">
            <thead className="text-muted-foreground">
              <tr className="text-left">
                <th className="py-1 pr-2 font-normal">Bound at order {order}</th>
                <th className="py-1 pr-2 font-normal">Formula</th>
                <th className="py-1 font-normal">Decimal digits</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {ZERO_BOUNDS.map((b) => {
                const tw = boundTower(b.id, order);
                return (
                  <tr key={b.id} className="border-t border-border/50">
                    <td className="py-1 pr-2 font-sans">
                      {b.author} ({b.year})
                    </td>
                    <td className="py-1 pr-2">{b.formula}</td>
                    <td className="py-1">{tw ? describeDigits(tw) : `stated for t ≥ ${b.minOrder}`}</td>
                  </tr>
                );
              })}
              <tr className="border-t border-border/50 text-orange-500 dark:text-orange-400">
                <td className="py-1 pr-2 font-sans">Most zeros known</td>
                <td className="py-1 pr-2">{record ? record.count : '–'}</td>
                <td className="py-1">{record ? String(record.count).length : '–'}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.proved}>Amoroso–Viada (solid), Allen, Evertse–Schlickewei–Schmidt and Schmidt (dashed)</Key>
          <Key colour={INK.data}>most zeros known</Key>
        </Legend>
        <BoundsCallout level={level} order={order} />
        <DemoNote>
          The vertical axis is {LEVEL_LABEL[level]}. The bounds are held as iterated natural logarithms (ln ln ln N = 3t log t for Schmidt, for instance) and
          converted exactly, so nothing overflows. The Amoroso–Viada row in the table takes the worst pattern of k distinct roots of multiplicity at most a that
          fits order t (k + a − 1 ≤ t); the chart uses the simple case a = 1, k = t, the one Evertse, Schlickewei and Schmidt’s bound covers. Sources:{' '}
          {ZERO_BOUNDS.map((b) => b.citation).join('; ')}. Records: {ZERO_RECORDS.map((r) => `order ${r.order}, ${r.source}`).join('; ')}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BoundsCallout({ level, order }: { level: Level; order: number }) {
  if (level === 1) {
    return (
      <DemoCallout>
        Even the number of digits runs off the chart: at order {order} Schmidt’s 1999 bound has {describeDigits(boundTower('schmidt', order)!)} digits, and the
        best bound, Amoroso and Viada’s, still has {describeDigits(boundTower('amoroso-viada', order)!)}. The records, a handful of zeros, sit on the floor of the
        chart. Take another logarithm to see the bounds at all.
      </DemoCallout>
    );
  }
  if (level === 2) {
    return (
      <DemoCallout tone="emerald">
        Schmidt (1999) and Allen (2007) give triple exponentials in the order; Evertse, Schlickewei and Schmidt (2002, for simple sequences) and Amoroso and Viada
        (2011) double exponentials. All are proved, and all depend only on the order, never on the coefficients or starting values. The largest counts actually
        found are 6, 9 and 14.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      With three logarithms Schmidt’s bound grows like 3t·log₁₀t, and the records drop below zero. A bound that depends only on the order says how many zeros
      there can be. It says nothing about where they are, which is what deciding the Skolem problem would need.
    </DemoCallout>
  );
}
