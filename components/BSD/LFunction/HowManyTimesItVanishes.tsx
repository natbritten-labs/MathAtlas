'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { getEntry } from '@/lib/bsd/catalogue';
import { lDataOf } from '@/lib/bsd/formula';
import { firstNonZero, taylorAtOne } from '@/lib/bsd/l-series';
import { lValue } from '@/lib/langlands/lfunction';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fixed, num, powerOfTen, useAfterMount } from './shared';

/**
 * How many times it vanishes: L(E, s) near s = 1 for the curves of smallest conductor with ranks
 * 0 to 4, at three vertical magnifications, beside the Taylor coefficients c₀ … c₄ at s = 1. The
 * coefficients below 10⁻¹⁰ are greyed; the first one above is the leading coefficient, and its
 * index, the order of vanishing, is compared with the rank found from points.
 */

const CURVES = ['11a1', '37a1', '389a1', '5077a1', '234446a1'] as const;
type CurveId = (typeof CURVES)[number];
const K_MAX = 4;
const TOLERANCE = 1e-10;
const S_LO = 0.6;
const S_HI = 1.4;
const SAMPLES = 161;
const S_GRID = Array.from({ length: SAMPLES }, (_, i) => S_LO + ((S_HI - S_LO) * i) / (SAMPLES - 1));

type Zoom = 1 | 30 | 1000;
const ZOOM: Record<Zoom, { lo: number; hi: number; ticks: number[]; digits: number }> = {
  1: { lo: -0.25, hi: 0.45, ticks: [-0.2, 0, 0.2, 0.4], digits: 1 },
  30: { lo: -0.012, hi: 0.012, ticks: [-0.01, 0, 0.01], digits: 2 },
  1000: { lo: -0.00035, hi: 0.00035, ticks: [-0.0003, 0, 0.0003], digits: 4 },
};

interface CurveData {
  coefficients: number[];
  order: number;
  values: number[];
}

function compute(): Record<CurveId, CurveData> {
  const out = {} as Record<CurveId, CurveData>;
  for (const id of CURVES) {
    const data = lDataOf(getEntry(id));
    const coefficients = taylorAtOne(data, K_MAX);
    out[id] = { coefficients, order: firstNonZero(coefficients, TOLERANCE), values: S_GRID.map((s) => lValue(data, s)) };
  }
  return out;
}

export function HowManyTimesItVanishes() {
  const [selected, setSelected] = useState<CurveId>('389a1');
  const [zoom, setZoom] = useState<Zoom>(30);
  const all = useAfterMount(compute, 'all');
  const entry = getEntry(selected);
  const mine = all?.[selected];
  const rankFromPoints = entry.generators.length;
  const largestBelow = mine ? Math.max(0, ...mine.coefficients.slice(0, mine.order).map(Math.abs)) : 0;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Curve"
            options={CURVES.map((c, i) => ({ value: c, label: <span style={{ color: SERIES[i] }}>{`rank ${getEntry(c).rank}: ${c}`}</span> }))}
            value={selected}
            onValueChange={setSelected}
          />
          <OptionGroup
            aria-label="Vertical magnification"
            options={[
              { value: 1 as Zoom, label: 'full height' },
              { value: 30 as Zoom, label: 'zoom ×30' },
              { value: 1000 as Zoom, label: 'zoom ×1000' },
            ]}
            value={zoom}
            onValueChange={setZoom}
          />
        </div>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[1.1fr_1fr]">
        <VanishingPlot all={all} selected={selected} zoom={zoom} />
        <CoefficientTable all={all} selected={selected} onSelect={setSelected} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={rankFromPoints} label={`rank from points: ${rankFromPoints === 0 ? 'no generators' : `${rankFromPoints} independent generator${rankFromPoints > 1 ? 's' : ''}`}`} tone="emerald" />
          <DemoStat value={mine ? mine.order : '…'} label="order of vanishing at s = 1 (first coefficient above 10⁻¹⁰)" tone="fuchsia" />
          <DemoStat
            value={mine && mine.order <= K_MAX ? num(mine.coefficients[mine.order], 9) : '…'}
            label={mine ? `leading coefficient c${'₀₁₂₃₄'[Math.min(4, mine.order)]} = L⁽ʳ⁾(E, 1)/r!` : 'leading coefficient'}
            tone="fuchsia"
          />
          <DemoStat value={mine ? (mine.order === 0 ? 'none' : `< ${powerOfTen(Math.ceil(Math.log10(Math.max(largestBelow, 1e-300))))}`) : '…'} label="size of the coefficients before it" />
        </div>
        {mine && (
          <DemoCallout tone={mine.order === rankFromPoints ? 'fuchsia' : 'rose'}>
            {mine.order === rankFromPoints
              ? `Two routes, one number: ${selected} has ${rankFromPoints === 0 ? 'no points of infinite order' : `${rankFromPoints} independent rational point${rankFromPoints > 1 ? 's' : ''} of infinite order`}, and L(E, s) vanishes to order ${mine.order} at s = 1. `
              : 'The two routes give different numbers here, which would need checking. '}
            {rankFromPoints === 0
              ? `L(E, 1) itself is not zero, so the leading coefficient is the value ${num(mine.coefficients[0], 9)}.`
              : `Near s = 1, L(E, s) ≈ ${num(mine.coefficients[mine.order], 5)} · (s − 1)${'⁰¹²³⁴'[Math.min(4, mine.order)]}${mine.order > 1 ? `, so L⁽${'⁰¹²³⁴'[Math.min(4, mine.order)]}⁾(E, 1) = ${[1, 1, 2, 6, 24][Math.min(4, mine.order)]} × ${num(mine.coefficients[mine.order], 5)}` : ''}.`}{' '}
            This leading coefficient is the left side of the formula in{' '}
            <Link href="/birch-swinnerton-dyer/the-full-formula" className="underline underline-offset-2">
              The Full Formula
            </Link>
            .
          </DemoCallout>
        )}
        <Legend>
          {CURVES.map((c, i) => (
            <Key key={c} colour={SERIES[i]}>
              {c}
            </Key>
          ))}
          <Key colour={INK.measured} dashed>
            the leading term c<sub>r</sub>(s − 1)<sup>r</sup>
          </Key>
        </Legend>
        <DemoNote>
          The Taylor coefficients c<sub>k</sub> = L<sup>(k)</sup>(E, 1)/k! come from differentiating the modular integral under the integral sign and multiplying by the
          exact series of the gamma factor. A coefficient counts as zero when it is below 10⁻¹⁰: that is a numerical judgement, not a proof.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function VanishingPlot({ all, selected, zoom }: { all: Record<CurveId, CurveData> | null; selected: CurveId; zoom: Zoom }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const z = ZOOM[zoom];
      const plot = makePlot(width, height, [S_LO, S_HI], [z.lo, z.hi], { left: 58, right: 12, top: 18, bottom: 38 });
      drawAxes(ctx, plot, [0.6, 0.8, 1, 1.2, 1.4], z.ticks, { xLabel: 's (real)', fmtY: (v) => fixed(v, z.digits) });
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.moveTo(plot.x(1), plot.top);
      ctx.lineTo(plot.x(1), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      if (!all) {
        label(ctx, 'computing L(E, s) for five curves…', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.analytic, 'center');
        return;
      }
      const span = z.hi - z.lo;
      const clamp = (v: number) => Math.max(z.lo - span, Math.min(z.hi + span, v));
      const order = [...CURVES.filter((c) => c !== selected), selected];
      for (const c of order) {
        const i = CURVES.indexOf(c);
        const d = all[c];
        drawCurve(ctx, plot, S_GRID.map((s, j) => [s, clamp(d.values[j])] as [number, number]), SERIES[i], c === selected ? 3 : 1.4);
      }
      const mine = all[selected];
      if (mine.order <= K_MAX) {
        const c = mine.coefficients[mine.order];
        const r = mine.order;
        drawCurve(ctx, plot, S_GRID.map((s) => [s, clamp(c * Math.pow(s - 1, r))] as [number, number]), INK.measured, 1.5, [5, 4]);
      }
      label(ctx, `${selected}: vanishes to order ${mine.order} at s = 1`, plot.left + 6, plot.top + 10, SERIES[CURVES.indexOf(selected)]);
      label(ctx, zoom === 1 ? 'full height' : `vertical scale ×${zoom}`, plot.left + plot.width - 6, plot.top + plot.height - 10, INK.dim, 'right');
    },
    [all, selected, zoom],
  );
  return (
    <canvas
      ref={ref}
      className="h-[340px] w-full rounded-lg"
      aria-label="L of E at s for s from 0.6 to 1.4 for curves of rank 0 to 4; the higher the rank, the flatter the curve at s equals 1."
    />
  );
}

function CoefficientTable({ all, selected, onSelect }: { all: Record<CurveId, CurveData> | null; selected: CurveId; onSelect: (c: CurveId) => void }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[520px] text-xs tabular-nums">
        <caption className="mb-1 text-left text-xs text-muted-foreground">
          Taylor coefficients c<sub>k</sub> = L<sup>(k)</sup>(E, 1)/k! at s = 1 (select a row)
        </caption>
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="px-1.5 py-1 font-normal">curve</th>
            <th className="px-1.5 py-1 text-center font-normal">rank from points</th>
            {Array.from({ length: K_MAX + 1 }, (_, k) => (
              <th key={k} className="px-1.5 py-1 text-right font-normal">
                <MathText>{`c_${k}`}</MathText>
              </th>
            ))}
            <th className="px-1.5 py-1 text-center font-normal">order of vanishing</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {CURVES.map((c, i) => {
            const d = all?.[c];
            const isSelected = c === selected;
            return (
              <tr
                key={c}
                onClick={() => onSelect(c)}
                className={`cursor-pointer ${isSelected ? 'bg-primary/10' : 'hover:bg-muted/40'}`}
                aria-selected={isSelected}
              >
                <td className="px-1.5 py-1">
                  <button type="button" className="font-mono" style={{ color: SERIES[i] }} onClick={() => onSelect(c)}>
                    {c}
                  </button>
                </td>
                <td className="px-1.5 py-1 text-center" style={{ color: INK.generator }}>
                  {getEntry(c).generators.length}
                </td>
                {Array.from({ length: K_MAX + 1 }, (_, k) => {
                  if (!d) {
                    return (
                      <td key={k} className="px-1.5 py-1 text-right text-muted-foreground">
                        …
                      </td>
                    );
                  }
                  const v = d.coefficients[k];
                  const zero = Math.abs(v) <= TOLERANCE;
                  const leading = k === d.order;
                  return (
                    <td
                      key={k}
                      className={`px-1.5 py-1 text-right ${leading ? 'font-bold' : ''}`}
                      style={{ color: zero ? 'rgba(148, 163, 184, 0.45)' : leading ? INK.analytic : INK.measured, background: leading ? INK.analyticSoft : undefined }}
                      title={zero ? `computed ${num(v, 2)}: below 10⁻¹⁰, counted as 0` : undefined}
                    >
                      {zero ? '0' : num(v, leading ? 6 : 4)}
                    </td>
                  );
                })}
                <td className="px-1.5 py-1 text-center" style={{ color: INK.analytic }}>
                  {d ? d.order : '…'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted-foreground">
        Grey zeros were computed as numbers smaller than 10⁻¹⁰ (rounding error is about 10⁻¹⁵). Highlighted: the first coefficient that is not zero. Its index is the order of
        vanishing.
      </p>
    </div>
  );
}
