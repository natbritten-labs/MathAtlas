'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { CO2_ANNUAL } from '@/lib/linear-algebra/data/co2';
import { formatSci } from '@/lib/linear-algebra/orthogonality';
import { MAX_DEGREE, RAW, compareMethods, conditioningTable, polyFitSplit, scalingFor, type Method } from '@/lib/linear-algebra/fitting';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { ConditionChart, ErrorChart } from './FlexCharts';

/**
 * Demo 3, "How flexible?". Polynomials of degree 0 … 10 fitted by QR to the Mauna Loa CO₂ series up
 * to a cut-off year, drawn on to 20 years past the end of the data. Below: the error on the years
 * fitted and on the later years against degree, the condition numbers of A and AᵀA for raw and for
 * scaled years, and the same fit solved three ways.
 */

const YEARS = CO2_ANNUAL.map((r) => r[0]);
const PPM = CO2_ANNUAL.map((r) => r[1]);
const FIRST = YEARS[0];
const LAST = YEARS[YEARS.length - 1];
const HORIZON = LAST + 20;
const X_RANGE: [number, number] = [FIRST - 4, HORIZON + 1];
const Y_RANGE: [number, number] = [300, 500];
const MIN_CUTOFF = 1975;

const PRESETS = [
  { value: 1, label: 'Straight line' },
  { value: 2, label: 'Quadratic' },
  { value: 4, label: 'Degree 4' },
  { value: 10, label: 'Degree 10' },
];

/** A ppm value for display: plain up to 10⁴, scientific beyond (wild extrapolations are the point). */
const showPpm = (v: number) => (!Number.isFinite(v) ? '—' : Math.abs(v) < 1e4 ? fmt(v, 1) : formatSci(v));

function FitPlot({ degree, cutoff }: { degree: number; cutoff: number }) {
  const fit = useMemo(() => polyFitSplit(YEARS, PPM, degree, cutoff), [degree, cutoff]);
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, Y_RANGE, { left: 46, right: 12, top: 14, bottom: 36 });
      // The prediction region: everything after the cut-off is predicted, not fitted.
      ctx.save();
      ctx.fillStyle = 'rgba(129, 140, 248, 0.10)';
      ctx.fillRect(plot.x(cutoff + 0.5), plot.top, plot.x(X_RANGE[1]) - plot.x(cutoff + 0.5), plot.height);
      ctx.fillStyle = 'rgba(129, 140, 248, 0.08)';
      ctx.fillRect(plot.x(LAST + 0.5), plot.top, plot.x(X_RANGE[1]) - plot.x(LAST + 0.5), plot.height);
      ctx.restore();
      const xTicks = [1960, 1980, 2000, 2020, 2040];
      drawAxes(ctx, plot, xTicks, [300, 350, 400, 450, 500], { xLabel: 'year' });
      label(ctx, 'ppm', plot.left + 4, plot.top + 8, INK.dim);
      const xRight = plot.x(X_RANGE[1]);
      label(ctx, 'prediction', Math.min(xRight - 4, plot.x(cutoff + 0.5) + 6), plot.top + 10, INK.accent, plot.x(cutoff + 0.5) + 70 > xRight ? 'right' : 'left');
      if (cutoff < LAST) label(ctx, 'beyond the data', xRight - 4, plot.top + 26, INK.dim, 'right');
      // Data: filled where fitted, hollow where held back for testing.
      YEARS.forEach((year, i) => {
        const x = plot.x(year);
        const y = plot.y(PPM[i]);
        if (year <= cutoff) disc(ctx, x, y, 2.6, INK.data);
        else {
          ctx.save();
          ctx.strokeStyle = INK.data;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, 2.8, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
        }
      });
      if (!fit) return;
      // Far-off values are clamped before drawing: the canvas only needs them to leave the frame.
      const sample = (a: number, b: number): [number, number][] => {
        const pts: [number, number][] = [];
        for (let t = a; t <= b + 1e-9; t += 0.25) pts.push([t, Math.max(-1000, Math.min(1500, fit.predict(t)))]);
        return pts;
      };
      drawCurve(ctx, plot, sample(FIRST, cutoff), INK.projection, 2.5);
      drawCurve(ctx, plot, sample(cutoff, HORIZON), INK.projection, 2.5, [7, 5]);
    },
    [fit, cutoff],
  );
  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full sm:h-[360px]"
      aria-label="Annual mean CO₂ at Mauna Loa from 1959, with a polynomial fitted to the years up to the cut-off and continued, dashed, through the shaded prediction region."
    />
  );
}

const METHODS: { id: Method; label: string }[] = [
  { id: 'pseudoinverse', label: 'SVD (pseudoinverse)' },
  { id: 'qr', label: 'QR' },
  { id: 'normal', label: 'Normal equations' },
];

function MethodTable({ degree, cutoff }: { degree: number; cutoff: number }) {
  const rows = useMemo(() => {
    const idx = YEARS.map((y, i) => (y <= cutoff ? i : -1)).filter((i) => i >= 0);
    const x = idx.map((i) => YEARS[i]);
    const y = idx.map((i) => PPM[i]);
    if (x.length < degree + 1) return null;
    const rmse = (s: number | null) => (s === null ? null : Math.sqrt(s / x.length));
    const raw = compareMethods(x, y, degree, RAW);
    const scaled = compareMethods(x, y, degree, scalingFor(x));
    return [
      { name: 'raw years (x = 1959, …)', values: METHODS.map((m) => rmse(raw[m.id])) },
      { name: 'scaled years (−1 to 1)', values: METHODS.map((m) => rmse(scaled[m.id])) },
    ];
  }, [degree, cutoff]);
  if (!rows) return null;
  const best = Math.min(...rows.flatMap((r) => r.values.filter((v): v is number => v !== null)));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-xs">
        <caption className="pb-1 text-left text-xs text-muted-foreground">
          RMS error of the degree-{degree} fit on the years up to {cutoff}, solved three ways (ppm; “fails” means the method found the matrix singular)
        </caption>
        <thead className="text-muted-foreground">
          <tr>
            <th className="py-1 pr-3 font-normal">A built on</th>
            {METHODS.map((m) => (
              <th key={m.id} className="py-1 pr-3 font-normal">
                {m.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {rows.map((r) => (
            <tr key={r.name} className="border-t border-border/60">
              <td className="py-1 pr-3 font-sans text-muted-foreground">{r.name}</td>
              {r.values.map((v, j) => (
                <td key={j} className="py-1 pr-3" style={{ color: v === null ? INK.error : v > best * (1 + 1e-6) ? INK.e2 : INK.projection }}>
                  {v === null ? 'fails' : fmt(v, 4)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HowFlexible() {
  const [degree, setDegree] = useState(2);
  const [cutoff, setCutoff] = useState(2000);
  const fits = useMemo(() => Array.from({ length: MAX_DEGREE + 1 }, (_, d) => polyFitSplit(YEARS, PPM, d, cutoff)), [cutoff]);
  const table = useMemo(() => conditioningTable(YEARS.filter((y) => y <= cutoff)), [cutoff]);
  const fit = fits[degree];
  const row = table[degree];
  const ceiling = (v: number) => (v < 1e16 ? formatSci(v) : '≥ 10¹⁶');

  let story: string;
  if (!fit) story = 'Too few years to fit a polynomial of this degree.';
  else if (degree === 0) story = 'Degree 0 is a flat line at the average: it ignores the rise completely. It underfits.';
  else if (degree === 1)
    story =
      'A straight line catches the rise but not the bend: the record curves upwards, because the yearly increase has itself grown, so the line sits above the middle years and below both ends, and its continuation falls behind.';
  else if (degree <= 3)
    story =
      fit.testRmse === null || fit.testRmse < 5
        ? 'A gentle curve follows the data closely, and its continuation stays near the later years. Adding more degrees barely lowers the error on the years fitted.'
        : `A gentle curve follows the years fitted closely, but with so short a record the bend is poorly pinned down, and the continuation misses the later years by ${fmt(fit.testRmse, 1)} ppm on average. Move the cut-off later.`;
  else
    story =
      'Each extra degree lowers the error on the years fitted a little, but the curve starts to bend to follow year-to-year noise, and beyond the cut-off it swings away wildly. That is overfitting: the model is flexible enough to fit noise, and noise does not continue.';

  return (
    <DemoFrame>
      <FitPlot degree={degree} cutoff={cutoff} />
      <DemoControls>
        <OptionGroup aria-label="Choose a degree" options={PRESETS} value={degree} onValueChange={setDegree} />
        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          <LabeledSlider label="degree of the polynomial" value={degree} min={0} max={MAX_DEGREE} step={1} onValueChange={setDegree} displayValue={String(degree)} />
          <LabeledSlider label="fit the years up to" value={cutoff} min={MIN_CUTOFF} max={LAST} step={1} onValueChange={setCutoff} displayValue={String(cutoff)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label={`RMS error on ${fit?.trainCount ?? 0} years fitted, ppm`} value={fit ? fmt(fit.trainRmse, 2) : '—'} tone="emerald" />
          <DemoStat
            label={fit && fit.testCount > 0 ? `RMS error on ${fit.testCount} later years, ppm` : 'error on later years (none left)'}
            value={fit && fit.testRmse !== null ? showPpm(fit.testRmse) : '—'}
            tone="rose"
          />
          <DemoStat label="R² on the years fitted" value={fit && fit.r2 !== null ? fmt(fit.r2, 4) : '—'} />
          <DemoStat label={`the curve in ${HORIZON}, ppm`} value={fit ? showPpm(fit.predict(HORIZON)) : '—'} />
          <DemoStat label="cond(A), raw years" value={ceiling(row.rawA)} />
          <DemoStat label="cond(AᵀA), raw years" value={ceiling(row.rawNormal)} alarming={!(row.rawNormal < 1e16)} />
          <DemoStat label="cond(A), scaled years" value={ceiling(row.scaledA)} />
          <DemoStat label="cond(AᵀA), scaled years" value={ceiling(row.scaledNormal)} />
        </div>
        <DemoCallout tone={degree >= 4 ? 'amber' : undefined}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.data}>data fitted (hollow: held back)</Key>
          <Key colour={INK.projection}>the fitted polynomial</Key>
          <Key colour={INK.projection} dashed>
            its continuation
          </Key>
        </Legend>
        <div className="grid gap-6 md:grid-cols-2">
          <ErrorChart fits={fits} degree={degree} />
          <ConditionChart table={table} degree={degree} />
        </div>
        <MethodTable degree={degree} cutoff={cutoff} />
        <DemoNote>
          Data: NOAA Global Monitoring Laboratory, annual mean CO₂ at Mauna Loa, 1959–{LAST}. Fits use QR on years centred and scaled to run from −1 to 1. Continuing a
          curve fitted to past data is not a climate forecast: real projections model the physics and the emissions. A condition number past 10¹⁶ cannot be measured
          in 16-digit arithmetic and is shown as “≥ 10¹⁶”.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
