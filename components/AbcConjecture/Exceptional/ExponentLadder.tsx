'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { bestExponent, EXPONENT_BOUNDS, LAMBDA_MAX, localExponent } from '@/lib/abc/exceptional';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { useWideSearch } from './useWideSearch';

/**
 * The proved exponents θ(λ) in N_λ(X) ≪ X^(θ+ε), as functions of λ, at a chosen date, with the
 * growth exponent the live data shows.
 */

const COLOURS: Record<string, string> = {
  debruijn: INK.conjecture,
  blt: '#38bdf8',
  bernert: '#fbbf24',
  li: '#fb923c',
  merged: INK.proved,
};

const DATES = [
  { value: '2024-01-01', label: 'before Oct 2024' },
  { value: '2024-12-31', label: 'end of 2024' },
  { value: '2025-12-31', label: 'end of 2025' },
  { value: '2026-12-08', label: 'today' },
] as const;

const L0 = 0.8;
const L1 = 1.15;

export function ExponentLadder() {
  const search = useWideSearch(100_000);
  const [lambda, setLambda] = useState(0.95);
  const [date, setDate] = useState<string>('2026-12-08');
  const active = EXPONENT_BOUNDS.filter((b) => b.date === 'classical' || b.date <= date);

  const bestAt = (l: number) => {
    let best: { exponent: number; id: string } | null = null;
    for (const b of active) {
      const e = b.exponent(l);
      if (e !== null && (best === null || e < best.exponent - 1e-12)) best = { exponent: e, id: b.id };
    }
    return best;
  };
  const here = bestAt(lambda);
  const today = bestExponent(lambda);

  // Growth exponents read from the data over the last decade, on a grid of λ.
  const empirical = useMemo(() => {
    if (!search.done) return [] as [number, number][];
    const out: [number, number][] = [];
    for (let l = L0; l <= Math.min(L1, LAMBDA_MAX) + 1e-9; l += 0.025) {
      const e = localExponent(search.triples, search.N, l);
      if (e !== null) out.push([l, e]);
    }
    return out;
  }, [search.done, search.triples, search.N]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [L0, L1], [0, 0.85], { left: 46, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0.8, 0.9, 1, 1.1], [0, 0.2, 0.4, 0.6, 0.8], { xLabel: 'λ: count triples with rad(abc) < c^λ', yLabel: undefined, fmtX: (v) => v.toFixed(1), fmtY: (v) => v.toFixed(1) });
      // λ = 1 marks the hits.
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.x(1), plot.top);
      ctx.lineTo(plot.x(1), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      label(ctx, 'hits', plot.x(1) + 4, plot.top + 10, INK.dim);
      for (const b of active) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 140; i++) {
          const l = L0 + ((L1 - L0) * i) / 140;
          const e = b.exponent(l);
          if (e !== null && e <= 0.85) pts.push([l, e]);
          else if (pts.length) break;
        }
        if (pts.length > 1) {
          ctx.save();
          if (b.id === 'debruijn') ctx.setLineDash([6, 4]);
          drawCurve(ctx, plot, pts, COLOURS[b.id], b.id === 'merged' ? 2.6 : 1.8);
          ctx.restore();
        }
      }
      for (const [l, e] of empirical) disc(ctx, plot.x(l), plot.y(Math.max(0, Math.min(0.85, e))), 3, INK.c);
      // The chosen λ.
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plot.x(lambda), plot.top);
      ctx.lineTo(plot.x(lambda), plot.top + plot.height);
      ctx.stroke();
      if (here) disc(ctx, plot.x(lambda), plot.y(here.exponent), 5, COLOURS[here.id]);
    },
    [active.length, empirical, lambda, here?.exponent, here?.id]
  );

  const name = (id: string) => EXPONENT_BOUNDS.find((b) => b.id === id)!;
  const dataHere = empirical.reduce<[number, number] | null>((best, p) => (best === null || Math.abs(p[0] - lambda) < Math.abs(best[0] - lambda) ? p : best), null);

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <LabeledSlider label="λ" value={lambda} min={L0} max={L1} step={0.005} displayValue={lambda.toFixed(3)} onValueChange={(v) => setLambda(Math.max(L0, Math.min(L1, v)))} />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Theorems known by</span>
          <OptionGroup aria-label="Date" options={DATES} value={date} onValueChange={setDate} />
        </div>
      </DemoControls>
      <div className="p-4">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Proved exponents for the exceptional set as functions of lambda" />
      </div>
      <DemoControls>
        <Legend>
          {EXPONENT_BOUNDS.map((b) => (
            <Key key={b.id} colour={COLOURS[b.id]} dashed={b.id === 'debruijn'}>
              {b.label} {b.date === 'classical' ? '' : `(${b.date.slice(0, 7)})`}
            </Key>
          ))}
          <Key colour={INK.c}>growth exponent in the live data (c ≤ 10⁵)</Key>
        </Legend>
        <DemoCallout tone="teal">
          {here
            ? `By ${DATES.find((d) => d.value === date)!.label}, the best bound at λ = ${lambda.toFixed(3)} is X^(${here.exponent.toFixed(3)} + ε), from ${name(here.id).label} (${name(here.id).source}).`
            : `By ${DATES.find((d) => d.value === date)!.label} no theorem gives a bound at λ = ${lambda.toFixed(3)}.`}{' '}
          {here && here.id === 'debruijn'
            ? date === '2026-12-08'
              ? 'Here the classical exponent 2λ/3 is still the best: the new bounds only beat it for λ above 9/11 ≈ 0.82, and 0.6 only beats it above 0.9.'
              : 'No result known by then beats the classical exponent at this λ.'
            : ''}
          {date < '2026-12-08' && today && here && today.exponent < here.exponent - 1e-9
            ? ` Today it is ${today.exponent.toFixed(3)}.`
            : ''}
          {dataHere ? ` The triples up to 10⁵ grow with exponent about ${dataHere[1].toFixed(2)} at this λ, far below every proved line.` : ''}
        </DemoCallout>
        <DemoNote>
          Exponents: classical 2λ/3; Browning–Lichtman–Teräväinen 33/50 for λ &lt; 1 (arXiv 2410.12234 v1, October 2024); Bernert (23λ + 3)/40 (arXiv 2506.13364, June
          2025); Li 56/85 for λ &lt; 1 (arXiv 2507.02885, June 2025); the merged paper (arXiv 2410.12234 v2, May 2026) proves (23λ + 3)/40 for λ ≤ 2 and 0.6 for λ &lt; 1.
          Every bound carries an extra ε in the exponent and an unknown constant.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
