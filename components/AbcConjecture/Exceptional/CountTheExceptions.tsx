'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { bestExponent, countExceptional, EXPONENT_BOUNDS, localExponent, radicalExponent } from '@/lib/abc/exceptional';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { useWideSearch } from './useWideSearch';

/**
 * N_λ(x), the number of coprime triples with c ≤ x and rad(abc) < c^λ, counted live for every
 * x up to X, on log–log axes, with lines of the slopes the theorems allow.
 */

const SIZES = [
  { value: 10_000, label: '10⁴' },
  { value: 100_000, label: '10⁵' },
  { value: 1_000_000, label: '10⁶' },
] as const;

const BOUND_NAMES: Record<string, string> = Object.fromEntries(EXPONENT_BOUNDS.map((b) => [b.id, b.label]));

export function CountTheExceptions() {
  const search = useWideSearch(100_000);
  const [epsilon, setEpsilon] = useState(0.05);
  const lambda = 1 - epsilon;

  // Exponent of each triple, sorted by c, for fast cumulative counts.
  const points = useMemo(
    () => search.triples.map((t) => ({ c: t.c, rad: t.rad, e: radicalExponent(t) })).sort((u, v) => u.c - v.c),
    [search.triples]
  );
  const X = search.N;
  const count = useMemo(() => (search.done ? countExceptional(points, X, lambda) : 0), [points, X, lambda, search.done]);
  const slope = search.done ? localExponent(points, X, lambda) : null;
  const best = bestExponent(lambda);
  const classical = (2 * lambda) / 3;

  const ref = useCanvas(
    (ctx, width, height) => {
      const lx0 = 2;
      const lx1 = Math.log10(X);
      const plot = makePlot(width, height, [lx0, lx1], [0, 4], { left: 46, right: 14, top: 12, bottom: 38 });
      const xt: number[] = [];
      for (let k = lx0; k <= lx1 + 1e-9; k++) xt.push(k);
      drawAxes(ctx, plot, xt, [0, 1, 2, 3, 4], { xLabel: 'X (log scale)', fmtX: (v) => `10^${v}`, fmtY: (v) => (v === 0 ? '1' : `10^${v}`) });
      if (!search.done) {
        label(ctx, `searching… c ≤ ${grouped(search.reached)}`, plot.left + 10, plot.top + 14, INK.dim);
        return;
      }
      // Cumulative step curve of N_λ(x).
      const pts: [number, number][] = [];
      let n = 0;
      for (const p of points) {
        if (p.e >= lambda) continue;
        n++;
        if (p.c >= 100) pts.push([Math.log10(p.c), Math.log10(n)]);
      }
      if (pts.length) pts.push([lx1, pts[pts.length - 1][1]]);
      drawCurve(ctx, plot, pts, INK.c, 2.2);
      // Slope lines through the final point: classical and best proved (constants unknown, so only the slope means anything).
      if (count > 0) {
        const y1 = Math.log10(count);
        const line = (theta: number, colour: string, dash: number[]) => {
          ctx.save();
          ctx.setLineDash(dash);
          drawCurve(ctx, plot, [[lx0, y1 - theta * (lx1 - lx0)], [lx1, y1]], colour, 1.6);
          ctx.restore();
        };
        line(classical, INK.conjecture, [6, 4]);
        if (best) line(best.exponent, INK.proved, [2, 3]);
      }
    },
    [points, lambda, X, search.done, search.reached, count]
  );

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <LabeledSlider
          label="ε, counting rad(abc) < c^λ"
          value={epsilon}
          min={-0.15}
          max={0.3}
          step={0.01}
          displayValue={`${epsilon.toFixed(2)}, λ = ${lambda.toFixed(2)}`}
          onValueChange={(v) => setEpsilon(Math.max(-0.15, Math.min(0.3, v)))}
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Search every triple with c up to</span>
          <OptionGroup aria-label="Search size" options={SIZES} value={X} onValueChange={(v) => search.setN(v)} />
        </div>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Count of triples with rad(abc) below c to the lambda, against X, on log scales" />
        <div className="grid grid-cols-2 gap-3 self-start">
          <DemoStat value={search.done ? grouped(count) : '…'} label={`triples with c ≤ ${grouped(X)} and rad(abc) < c^${lambda.toFixed(2)}`} />
          <DemoStat value={slope === null ? '—' : slope.toFixed(2)} label="growth exponent of the count over the last decade" />
          <DemoStat value={best ? best.exponent.toFixed(3) : '—'} label={best ? `best proved exponent (${BOUND_NAMES[best.id]})` : 'no theorem applies'} tone="teal" />
          <DemoStat value={classical.toFixed(3)} label="classical exponent 2λ/3" />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.c}><span>N<sub>λ</sub>(x), counted live</span></Key>
          <Key colour={INK.conjecture} dashed>
            slope 2λ/3 (classical)
          </Key>
          <Key colour={INK.proved} dashed>
            slope of the best proved bound
          </Key>
        </Legend>
        <CountCallout done={search.done} lambda={lambda} count={count} X={X} slope={slope} best={best?.exponent ?? null} />
        <DemoNote>
          One search finds every coprime triple with c ≤ X and rad(abc) &lt; c<sup>1.15</sup>, so every smaller λ is answered at once. The theorems bound the count by a
          constant times X<sup>θ+ε</sup> with unknown constants, so the dashed lines show only slopes, drawn through the last point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CountCallout({ done, lambda, count, X, slope, best }: { done: boolean; lambda: number; count: number; X: number; slope: number | null; best: number | null }) {
  if (!done) return <DemoCallout>Searching every triple up to {grouped(X)}…</DemoCallout>;
  if (lambda > 1) {
    return (
      <DemoCallout tone="amber">
        With λ = {lambda.toFixed(2)} the condition is weaker than a hit: rad(abc) may exceed c a little. Here the count is meant to grow for ever, and Mazur asked
        whether like X<sup>λ − 1</sup>; Kane proved that order for λ ≥ 2. The data shows growth exponent {slope === null ? 'not yet readable' : slope.toFixed(2)}.
      </DemoCallout>
    );
  }
  if (lambda === 1 || Math.abs(lambda - 1) < 1e-9) {
    return (
      <DemoCallout tone="violet">
        At ε = 0 these are just the hits: {grouped(count)} up to {grouped(X)}, growing with exponent about {slope === null ? '—' : slope.toFixed(2)}. Hits never run
        out (see Infinitely Many Hits), and Bernert’s 2025 bound X<sup>0.65+ε</sup> applies to them too. The conjecture concerns ε &gt; 0: move the slider right.
      </DemoCallout>
    );
  }
  if (count === 0) {
    return (
      <DemoCallout tone="emerald">
        No triple up to {grouped(X)} has rad(abc) &lt; c<sup>{lambda.toFixed(2)}</sup>. The best quality known anywhere is 1.6299, which means rad(abc) = c<sup>0.614</sup>, so for
        λ below 0.614 not a single example is known at any size.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {grouped(count)} triples up to {grouped(X)} have rad(abc) &lt; c<sup>{lambda.toFixed(2)}</sup>{slope === null ? <>, too few to read a growth rate yet.</> : <>, and over the last decade the count grew like X<sup>{slope.toFixed(2)}</sup>.</>} The conjecture says this count stops growing altogether. The best theorem allows growth like X<sup>{best === null ? '?' : best.toFixed(3)}</sup>, and the trivial count X<sup>{((2 * lambda) / 3).toFixed(3)}</sup>: the proved slopes sit well above what the data shows.
    </DemoCallout>
  );
}
