'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { FORMULA_BOUNDS, bestFormulaAt, overtakesAt } from '@/lib/kakeya/bound-formulas';
import { R3_BOUNDS, bestR3HausdorffBound } from '@/lib/kakeya/history';
import { FONT, INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { fixed } from '../shared/format';

/**
 * The record lower bound for the dimension of Kakeya sets in ℝ³, year by year, from history.ts; and
 * the four bounds that are formulas in n, evaluated in every dimension to see which is best where.
 */

const FORMULA_COLOURS = [INK.area, INK.proved, INK.tube, INK.accent];

/** Side of the marker and vertical offset for each year's label on the records chart. */
function labelPlace(year: number, sticky: boolean): ['left' | 'right', number] {
  if (year === 1983) return ['right', 12]; // Drury, below the line, clear of the 1999 stack
  if (year === 1991) return ['right', 12]; // Bourgain
  if (year === 1995) return ['left', -12]; // Wolff: to the left, clear of Katz–Łaba–Tao
  if (year === 2000) return ['right', -14]; // Katz–Łaba–Tao, above the record line
  if (year === 2019) return ['left', 14]; // Katz–Zahl, below it
  return ['left', sticky ? 12 : -12]; // Wang–Zahl
}
const YEARS: [number, number] = [1966, 2028];

export function DimensionRecords() {
  const [n, setN] = useState(3);
  const best = bestFormulaAt(n);
  const [drury, wolff, bourgain, katzTao] = FORMULA_BOUNDS;
  const ktOver = overtakesAt(katzTao, wolff);
  const bOver = overtakesAt(bourgain, wolff);

  const refYears = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, YEARS, [1.9, 3.1], { left: 40, right: 12, top: 14, bottom: 34 });
      drawAxes(ctx, plot, [1970, 1980, 1990, 2000, 2010, 2020], [2, 2.25, 2.5, 2.75, 3], { xLabel: 'year', fmtY: (v) => (v === 2.5 ? '5/2' : String(v)) });
      const steps: [number, number][] = [];
      for (let y = 1983; y <= 2027; y += 0.25) {
        const b = bestR3HausdorffBound(Math.floor(y));
        steps.push([y, b.value + (b.plusEpsilon ? 0.025 : 0)]);
      }
      drawCurve(ctx, plot, steps, INK.proved, 2);
      ctx.save();
      // Results from the same year sit a few pixels apart, so their labels go in a stack to the right,
      // in the order of their values, joined to their markers by short leaders.
      const counts = new Map<number, number>();
      for (const b of R3_BOUNDS) counts.set(b.year, (counts.get(b.year) ?? 0) + 1);
      const stacked: { y: number; x: number; text: string; colour: string }[] = [];
      for (const b of R3_BOUNDS) {
        if (b.who.includes('plane')) continue;
        const v = b.value + (b.plusEpsilon ? 0.025 : 0);
        const x = plot.x(b.year);
        const y = plot.y(v);
        const sticky = b.who.includes('sticky');
        const colour = sticky ? INK.open : b.kind === 'Minkowski' ? INK.data : INK.proved;
        if (b.kind === 'Minkowski' || sticky) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
          ctx.stroke();
        } else disc(ctx, x, y, 4.5, colour);
        const name = b.who.replace(' (sticky sets)', ', sticky').replace('Katz, Łaba and Tao', 'Katz–Łaba–Tao').replace(' and ', '–');
        const text = `${name}${b.plusEpsilon ? ' (+c)' : ''}`;
        if ((counts.get(b.year) ?? 0) > 2) {
          stacked.push({ y, x, text, colour });
          continue;
        }
        // Where each label goes, chosen so that the cluster near 5/2 stays readable at phone width.
        const [side, dy] = labelPlace(b.year, sticky);
        label(ctx, text, x + (side === 'left' ? -8 : 8), y + dy, colour, side === 'left' ? 'right' : 'left');
      }
      stacked.sort((p, q) => q.y - p.y);
      const gap = 14;
      const mid = stacked.reduce((t, p) => t + p.y, 0) / Math.max(1, stacked.length);
      ctx.font = FONT;
      const widest = Math.max(0, ...stacked.map((p) => ctx.measureText(p.text).width));
      // To the right if the stack fits, otherwise to the left of the markers.
      const toRight = stacked.length > 0 && stacked[0].x + 30 + widest < width - 4;
      const sgn = toRight ? 1 : -1;
      stacked.forEach((p, i) => {
        const ly = mid + ((stacked.length - 1) / 2 - i) * gap;
        ctx.strokeStyle = p.colour;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x + sgn * 6, p.y);
        ctx.lineTo(p.x + sgn * 26, ly);
        ctx.stroke();
        ctx.globalAlpha = 1;
        label(ctx, p.text, p.x + sgn * 30, ly, p.colour, toRight ? 'left' : 'right');
      });
      ctx.restore();
    },
    []
  );

  const refN = useCanvas(
    (ctx, width, height) => {
      const nMax = 30;
      const plot = makePlot(width, height, [2, nMax], [1, Math.max(...FORMULA_BOUNDS.map((b) => b.f(nMax))) + 0.5], { left: 40, right: 12, top: 14, bottom: 34 });
      drawAxes(ctx, plot, niceTicks(2, nMax, 7), niceTicks(1, 18, 6), { xLabel: 'dimension n' });
      FORMULA_BOUNDS.forEach((b, i) => {
        const pts: [number, number][] = [];
        for (let x = 2; x <= nMax; x += 0.25) pts.push([x, b.f(x)]);
        drawCurve(ctx, plot, pts, FORMULA_COLOURS[i], best?.bound === b ? 3 : 1.5);
      });
      drawCurve(ctx, plot, [[2, 2], [nMax, nMax]], INK.dim, 1, [4, 4]);
      label(ctx, 'n (conjectured)', plot.x(nMax) - 4, plot.y(nMax) + 12, INK.dim, 'right');
      ctx.strokeStyle = INK.dim;
      ctx.beginPath();
      ctx.moveTo(plot.x(n), plot.top);
      ctx.lineTo(plot.x(n), plot.y(1));
      ctx.stroke();
      if (best) disc(ctx, plot.x(n), plot.y(best.value), 5, FORMULA_COLOURS[FORMULA_BOUNDS.indexOf(best.bound)]);
    },
    [n, best]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={refYears}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label="Lower bounds for the dimension of Kakeya sets in R3 by year, from Drury's 2 in 1983 to Wang and Zahl's 3 in 2025, with the Hausdorff record as an emerald step line"
        />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
          <canvas
            ref={refN}
            className="h-[240px] w-full rounded"
            role="img"
            aria-label="The four formula bounds plotted against the dimension n, with the best one at the chosen n highlighted"
          />
          <div className="grid grid-cols-2 content-start gap-3">
            {FORMULA_BOUNDS.map((b) => (
              <DemoStat
                key={b.who + b.year}
                value={fixed(b.f(n), 3)}
                label={`${b.who} ${b.year}: ${b.formulaText}`}
                tone={best?.bound === b ? 'fuchsia' : undefined}
              />
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Dimension n" min={2} max={30} value={n} onValueChange={setN} />
        <Legend>
          <Key colour={INK.proved}>Hausdorff dimension record in ℝ³</Key>
          <Key colour={INK.data}>Minkowski bound (hollow)</Key>
          <Key colour={INK.open}>sticky sets only</Key>
          {FORMULA_BOUNDS.map((b, i) => (
            <Key key={b.who + b.year} colour={FORMULA_COLOURS[i]}>
              <span>{b.who} {b.formulaText}</span>
            </Key>
          ))}
        </Legend>
        <DemoCallout tone={n >= (ktOver ?? 99) ? 'fuchsia' : undefined}>
          {best ? (
            <>
              In ℝ<sup>{n}</sup> the best of these four formulas is {best.bound.who}&rsquo;s {best.bound.formulaText} = {fixed(best.value, 3)}, against the
              conjectured {n}. {n === 2 ? 'In the plane Wolff’s formula already gives the full dimension 2, which Davies proved in 1971.' : ''}
              {n === 3 ? `In ℝ³ Wolff’s 5/2 stood as the record from 1995; the small-constant improvements of Katz–Łaba–Tao (2000) and Katz–Zahl (2019) are drawn just above it, and Wang and Zahl reached 3 in 2025.` : ''}
              {ktOver && n < ktOver && n > 3 ? ` Katz and Tao’s ${katzTao.formulaText} overtakes Wolff at n = ${ktOver}.` : ''}
              {ktOver && n >= ktOver ? ` Katz and Tao’s arithmetic beats the hairbrush from n = ${ktOver} on; Bourgain’s 1999 formula would beat Wolff only from n = ${bOver ?? '–'}, and Katz and Tao’s is larger in every dimension.` : ''}{' '}
              Drury&rsquo;s bush bound {drury.formulaText} is never the best once Wolff&rsquo;s {wolff.formulaText} is available.
            </>
          ) : (
            '–'
          )}
        </DemoCallout>
        <DemoNote>
          Dates and values come from the original papers, as cited in Zahl&rsquo;s survey (arXiv:2512.09397, December 2025). Bourgain&rsquo;s 1999 and Katz and Tao&rsquo;s
          1999 formulas bound the Minkowski dimension; later improvements for large n (Katz and Tao 2002, and work using polynomial partitioning) are not formulas of
          this simple kind and are left off. Bounds written &ldquo;+c&rdquo; exceed 5/2 by an absolute constant too small to draw, so they are lifted slightly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
