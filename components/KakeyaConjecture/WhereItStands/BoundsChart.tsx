'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { BOUND_FAMILIES, type BoundKind, bestBound } from '@/lib/kakeya/status';
import { INK, disc, drawAxes, drawCurve, label, makePlot, superscript, useCanvas } from '../shared/canvas';
import { fixed } from '../shared/format';

/**
 * The best proved lower bounds for the dimension of Kakeya sets in ℝⁿ, n = 2 … 12, from the
 * formulas in lib/kakeya/status.ts, plotted as the gap below n.
 */

const COLOURS: Record<string, string> = {
  exact: INK.proved,
  'katz-zahl-4': INK.proved,
  wolff: INK.tube,
  'katz-tao-h': INK.area,
  'katz-tao-m': INK.needle,
  bourgain: INK.data,
};

const NMAX = 12;

export function BoundsChart() {
  const [n, setN] = useState(5);
  const [kind, setKind] = useState<BoundKind>('Hausdorff');
  const [view, setView] = useState<'value' | 'fraction'>('value');

  const ref = useCanvas(
    (ctx, width, height) => {
      const asFrac = view === 'fraction';
      const yv = (dim: number, k: number) => (asFrac ? dim / k : dim);
      const plot = makePlot(width, height, [1.5, NMAX + 0.5], asFrac ? [0.5, 1.02] : [1, NMAX + 0.5], { left: 44, right: 12, top: 14, bottom: 38 });
      const yt = asFrac ? [0.5, 0.6, 0.7, 0.8, 0.9, 1] : [2, 4, 6, 8, 10, 12];
      drawAxes(ctx, plot, [2, 4, 6, 8, 10, 12], yt, { xLabel: 'dimension n', fmtY: (v) => (asFrac ? `${Math.round(100 * v)}%` : String(v)) });
      // The conjecture: dimension n.
      drawCurve(
        ctx,
        plot,
        Array.from({ length: NMAX - 1 }, (_, i) => [i + 2, yv(i + 2, i + 2)] as [number, number]),
        INK.open,
        2,
        [6, 4]
      );
      for (const f of BOUND_FAMILIES) {
        if (kind === 'Hausdorff' && f.kind === 'Minkowski') continue;
        const pts: [number, number][] = [];
        for (let k = 2; k <= NMAX; k++) {
          const v = f.value(k);
          if (v !== null) pts.push([k, yv(v, k)]);
        }
        if (pts.length > 1) drawCurve(ctx, plot, pts, COLOURS[f.id], 1.5, f.kind === 'Minkowski' ? [4, 3] : []);
        for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), pts.length === 1 || f.id === 'exact' ? 4.5 : 2, COLOURS[f.id]);
      }
      // The best bound at each n.
      for (let k = 2; k <= NMAX; k++) {
        const b = bestBound(k, kind);
        if (!b) continue;
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = k === n ? 2.5 : 1;
        ctx.beginPath();
        ctx.arc(plot.x(k), plot.y(yv(b.value, k)), k === n ? 7 : 5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      const b = bestBound(n, kind);
      if (b) label(ctx, fixed(b.value, 3), plot.x(n), plot.y(yv(b.value, n)) + 18, INK.text, 'center');
    },
    [n, kind, view]
  );

  const best = bestBound(n, kind);

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[320px] w-full rounded"
          role="img"
          aria-label={`Best proved lower bounds for the ${kind} dimension of Kakeya sets in dimensions 2 to 12, against the conjectured value n`}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={best ? fixed(best.value, 3) : '–'} label={`best ${kind} bound plotted, n = ${n}`} />
          <DemoStat value={best ? `${fixed(n - best.value, 3)}` : '–'} label="gap to the conjecture" tone={best && n - best.value < 1e-9 ? 'emerald' : 'violet'} />
          <DemoStat value={best ? best.family.formulaText : '–'} label={best ? `${best.family.who}, ${best.family.year}` : ''} />
          <DemoStat value={best ? `${Math.round((100 * best.value) / n)}%` : '–'} label="of full dimension" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Dimension n" min={2} max={NMAX} value={n} onValueChange={(v) => setN(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Kind of dimension"
            options={[
              { value: 'Hausdorff', label: 'Hausdorff' },
              { value: 'Minkowski', label: 'Minkowski (box-counting)' },
            ]}
            value={kind}
            onValueChange={(v) => setKind(v as BoundKind)}
          />
          <OptionGroup
            aria-label="Scale"
            options={[
              { value: 'value', label: 'Dimension' },
              { value: 'fraction', label: 'Fraction of n' },
            ]}
            value={view}
            onValueChange={(v) => setView(v as 'value' | 'fraction')}
          />
        </div>
        <Legend>
          <Key colour={INK.open} dashed>
            conjecture: n
          </Key>
          <Key colour={INK.proved}>proved exactly (n = 2, 3) and Katz–Zahl (n = 4)</Key>
          <Key colour={INK.tube}>Wolff (n + 2)/2</Key>
          <Key colour={INK.area}>Katz–Tao 6n/11 + 5/11</Key>
          {kind === 'Minkowski' && (
            <>
              <Key colour={INK.needle} dashed>
                Katz–Tao (4n + 3)/7
              </Key>
              <Key colour={INK.data} dashed>
                Bourgain 13n/25 + 12/25
              </Key>
            </>
          )}
        </Legend>
        <BoundsCallout n={n} kind={kind} />
        <DemoNote>
          Each curve is the formula from its paper, evaluated at every n; the ringed point is the largest at each n. Hausdorff bounds also bound Minkowski dimension,
          which is never smaller, so the Minkowski view includes them. Later improvements in particular dimensions (Katz and Tao 2002, Hickman, Rogers and Zhang
          2019, Zahl 2021) are not plotted, so for n ≥ 5 the true records are somewhat higher than shown. The Lean proof of October 2026, not yet refereed, gives n in every dimension; it is not plotted, because the chart keeps to published papers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BoundsCallout({ n, kind }: { n: number; kind: BoundKind }) {
  const b = bestBound(n, kind);
  if (!b) return null;
  if (n <= 3)
    return (
      <DemoCallout tone="emerald">
        In ℝ{n === 2 ? '²' : '³'} the conjecture is proved: every Kakeya set has dimension {n} ({n === 2 ? 'Davies, 1971' : 'Wang and Zahl, 2025'}).
      </DemoCallout>
    );
  if (n === 4)
    return (
      <DemoCallout tone="violet">
        In ℝ⁴ the best refereed bound is 3.059 (Katz and Zahl), against the conjectured 4. OpenAI’s Lean proof of October 2026, re-run independently but not yet
        refereed, gives 4.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="violet">
      In ℝ{superscript(n)} the best plotted {kind} bound is {fixed(b.value, 3)}, from {b.family.who}’s {b.family.formulaText}: {Math.round((100 * b.value) / n)}% of the way to {n}.
      The formulas grow like a constant times n with a constant below 1 (from 1/2 for Wolff to 4/7 for Katz–Tao’s Minkowski bound), so the gap widens as n grows.
      The Lean proof of October 2026, re-run independently but not yet refereed, closes it in every dimension.
    </DemoCallout>
  );
}
