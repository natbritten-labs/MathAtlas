'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { INK, SERIES, disc, drawAxes, label, makePlot, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { pca, type PCA } from '@/lib/linear-algebra/svd-apps';
import { IRIS_DATA, IRIS_MEASUREMENTS, IRIS_SPECIES, IRIS_SPECIES_INDEX } from '@/lib/linear-algebra/data/iris';

/**
 * Principal components of real flowers: Fisher's iris data (150 flowers, four measurements). Pick
 * two measurements to see their scatter with its principal axes drawn through the centre, or
 * project all four measurements onto the first two principal components. The scree chart and the
 * loadings always describe PCA on all four; standardising (dividing each column by its standard
 * deviation) shows how much the answer depends on the units.
 */

type Mode = 'pair' | 'pca';

const SPECIES_COLOURS = [SERIES[0], SERIES[1], SERIES[2]];
const SHORT = ['sepal length', 'sepal width', 'petal length', 'petal width'];
const pct = (x: number, digits = 1) => `${fmt(100 * x, digits)}%`;

/** Ticks at a round step covering [lo, hi]. */
function ticks(lo: number, hi: number, target = 6): number[] {
  const span = Math.max(1e-9, hi - lo);
  const raw = span / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((f) => f * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Math.round(t / step) * step);
  return out;
}

/** A plot with equal scales on both axes (so right angles look right), covering the given ranges. */
function equalPlot(width: number, height: number, xr: [number, number], yr: [number, number]) {
  const margin = { left: 48, right: 14, top: 14, bottom: 40 };
  const w = Math.max(1, width - margin.left - margin.right);
  const h = Math.max(1, height - margin.top - margin.bottom);
  const sx = (xr[1] - xr[0]) / w;
  const sy = (yr[1] - yr[0]) / h;
  const s = Math.max(sx, sy, 1e-9);
  const cx = (xr[0] + xr[1]) / 2;
  const cy = (yr[0] + yr[1]) / 2;
  const x: [number, number] = [cx - (s * w) / 2, cx + (s * w) / 2];
  const y: [number, number] = [cy - (s * h) / 2, cy + (s * h) / 2];
  return { plot: makePlot(width, height, x, y, margin), x, y };
}

function rangeOf(values: number[], pad = 0.08): [number, number] {
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const p = (hi - lo) * pad;
  return [lo - p, hi + p];
}

interface ScatterProps {
  mode: Mode;
  xIndex: number;
  yIndex: number;
  standardise: boolean;
  pair: PCA;
  all: PCA;
  showFit: boolean;
}

function Scatter({ mode, xIndex, yIndex, standardise, pair, all, showFit }: ScatterProps) {
  const ref = useCanvas(
    (ctx, width, height) => {
      // the points in the picture's own coordinates
      const pts: [number, number][] =
        mode === 'pca'
          ? all.scores.map((r) => [r[0], r[1]])
          : IRIS_DATA.map((row) => [(row[xIndex] - (standardise ? pair.mean[0] : 0)) / pair.scale[0], (row[yIndex] - (standardise ? pair.mean[1] : 0)) / pair.scale[1]]);
      const { plot, x, y } = equalPlot(width, height, rangeOf(pts.map((p) => p[0])), rangeOf(pts.map((p) => p[1])));
      const unit = standardise ? ' (standard deviations)' : ' (cm)';
      const xLabel = mode === 'pca' ? `PC_1 score${unit}` : `${IRIS_MEASUREMENTS[xIndex]}${unit}`;
      const yLabel = mode === 'pca' ? `PC_2${unit}` : `${IRIS_MEASUREMENTS[yIndex]}${standardise ? ' (sd)' : ' (cm)'}`;
      drawAxes(ctx, plot, ticks(x[0], x[1]), ticks(y[0], y[1], 5), { xLabel, yLabel, fmtX: (v) => fmt(v, 1), fmtY: (v) => fmt(v, 1) });
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      const centre: [number, number] = mode === 'pca' ? [0, 0] : standardise ? [0, 0] : [pair.mean[0], pair.mean[1]];
      const dirs = mode === 'pca' ? [[1, 0], [0, 1]] : [0, 1].map((c) => [pair.components[0][c], pair.components[1][c]]);
      const sds = (mode === 'pca' ? all.variances : pair.variances).map((v) => Math.sqrt(Math.max(0, v)));
      // distances from each point to the line of closest fit (PC1), Pearson's picture
      if (showFit) {
        const [dx, dy] = dirs[0];
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
        ctx.lineWidth = 1;
        for (const [px, py] of pts) {
          const t = (px - centre[0]) * dx + (py - centre[1]) * dy;
          const fx = centre[0] + t * dx;
          const fy = centre[1] + t * dy;
          ctx.beginPath();
          ctx.moveTo(plot.x(px), plot.y(py));
          ctx.lineTo(plot.x(fx), plot.y(fy));
          ctx.stroke();
        }
      }
      // the points, coloured by species (which PCA never sees)
      pts.forEach(([px, py], i) => {
        ctx.globalAlpha = 0.85;
        disc(ctx, plot.x(px), plot.y(py), 3.2, SPECIES_COLOURS[IRIS_SPECIES_INDEX[i]]);
      });
      ctx.globalAlpha = 1;
      // principal axes through the centre: PC1 long and solid, PC2 dashed, each ±2 standard deviations
      const reach = Math.hypot(x[1] - x[0], y[1] - y[0]);
      dirs.forEach(([dx, dy], c) => {
        // PC1 as a whole line when showing the fit, then the ±2 sd arrows
        if (c === 0 && showFit) {
          ctx.strokeStyle = INK.projection;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(plot.x(centre[0] - reach * dx), plot.y(centre[1] - reach * dy));
          ctx.lineTo(plot.x(centre[0] + reach * dx), plot.y(centre[1] + reach * dy));
          ctx.stroke();
        }
        const len = 2 * sds[c];
        if (len < 1e-9) return;
        ctx.strokeStyle = INK.eigen;
        ctx.lineWidth = c === 0 ? 3 : 2;
        ctx.setLineDash(c === 0 ? [] : [6, 4]);
        ctx.beginPath();
        ctx.moveTo(plot.x(centre[0] - len * dx), plot.y(centre[1] - len * dy));
        ctx.lineTo(plot.x(centre[0] + len * dx), plot.y(centre[1] + len * dy));
        ctx.stroke();
        ctx.setLineDash([]);
      });
      ctx.restore();
      disc(ctx, plot.x(centre[0]), plot.y(centre[1]), 4, INK.text);
      dirs.forEach(([dx, dy], c) => {
        const len = 2 * sds[c];
        if (len < 1e-9) return;
        label(ctx, c === 0 ? 'PC_1' : 'PC_2', plot.x(centre[0] + len * dx) + 6, plot.y(centre[1] + len * dy) - 8, INK.eigen);
      });
    },
    [mode, xIndex, yIndex, standardise, pair, all, showFit],
  );
  return (
    <canvas
      ref={ref}
      className="h-[380px] w-full bg-[#0a0a1a]"
      aria-label={
        mode === 'pca'
          ? 'All 150 flowers projected onto the first two principal components, coloured by species'
          : `Scatter of ${SHORT[yIndex]} against ${SHORT[xIndex]} for 150 flowers, with the principal axes drawn through the centre`
      }
    />
  );
}

/** Explained variance of the four-measurement PCA, with the running total. */
function Scree({ all }: { all: PCA }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.4, 4.6], [0, 1], { left: 44, right: 12, top: 22, bottom: 34 });
      drawAxes(ctx, plot, [1, 2, 3, 4], [0, 0.25, 0.5, 0.75, 1], { fmtX: (v) => `PC_${v}`, fmtY: (v) => `${v * 100}%` });
      const bw = Math.min(46, plot.width / 6);
      let run = 0;
      const cum: [number, number][] = [];
      all.ratios.forEach((r, i) => {
        run += r;
        cum.push([plot.x(i + 1), plot.y(run)]);
        ctx.fillStyle = i === 0 ? INK.eigen : 'rgba(250, 204, 21, 0.45)';
        ctx.fillRect(plot.x(i + 1) - bw / 2, plot.y(r), bw, plot.y(0) - plot.y(r));
        label(ctx, pct(r), plot.x(i + 1), plot.y(r) - 9, INK.text, 'center');
      });
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      cum.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
      cum.forEach(([px, py]) => disc(ctx, px, py, 3, INK.accent));
      label(ctx, 'share of the variance, all four measurements', plot.left, 11, INK.text);
    },
    [all],
  );
  return <canvas ref={ref} className="h-[220px] w-full rounded-md bg-[#0a0a1a]" aria-label="Scree chart: the share of the variance along each principal component, with the running total" />;
}

/** The loadings: how much of each measurement goes into PC1 and PC2 (a signed bar per entry). */
function Loadings({ all }: { all: PCA }) {
  return (
    <div className="rounded-md bg-[#0a0a1a] p-3 text-xs text-slate-300" aria-label="Loadings of the first two principal components">
      <div className="mb-2 text-slate-200">Loadings: the unit vectors v₁ and v₂</div>
      <div className="grid grid-cols-[minmax(84px,auto)_1fr_1fr] items-center gap-x-3 gap-y-1.5">
        <span />
        <span className="text-center">PC1</span>
        <span className="text-center">PC2</span>
        {IRIS_MEASUREMENTS.map((name, j) => (
          <React.Fragment key={name}>
            <span>{name}</span>
            {[0, 1].map((c) => {
              const v = all.components[j]?.[c] ?? 0;
              const w = Math.min(50, Math.abs(v) * 50);
              return (
                <div key={c} className="relative h-5 rounded bg-slate-800/60" aria-label={`${name}, PC${c + 1}: ${fmt(v, 3)}`}>
                  <div className="absolute inset-y-0 left-1/2 w-px bg-slate-500" />
                  <div
                    className="absolute inset-y-0.5 rounded-sm"
                    style={{ left: v >= 0 ? '50%' : `${50 - w}%`, width: `${w}%`, background: v >= 0 ? INK.positive : INK.negative, opacity: 0.8 }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center font-mono tabular-nums text-slate-100">{fmt(v, 2)}</span>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

export function FlowerComponents() {
  const [mode, setMode] = useState<Mode>('pair');
  const [xIndex, setX] = useState(2);
  const [yIndex, setY] = useState(3);
  const [standardise, setStandardise] = useState(false);
  const [showFit, setShowFit] = useState(false);

  const all = useMemo(() => pca(IRIS_DATA, standardise), [standardise]);
  const pair = useMemo(() => pca(IRIS_DATA.map((r) => [r[xIndex], r[yIndex]]), standardise), [xIndex, yIndex, standardise]);
  const shown = mode === 'pca' ? all : pair;
  const same = mode === 'pair' && xIndex === yIndex;

  // the measurement that dominates PC1
  const pc1 = all.components.map((r) => r[0]);
  let top = 0;
  pc1.forEach((v, j) => {
    if (Math.abs(v) > Math.abs(pc1[top])) top = j;
  });

  const note = same
    ? 'The same measurement on both axes: every point lies on one line, so PC₁ carries 100% of the variance and PC₂ none.'
    : mode === 'pca'
      ? `PCA never saw the species, yet setosa (sky) sits apart along PC₁ and the other two only partly overlap. Two numbers per flower keep ${pct(all.ratios[0] + all.ratios[1])} of the variance of all four.`
      : standardise
        ? 'Standardised, each measurement has standard deviation 1. For any two standardised measurements the principal axes are the diagonals at 45°: only the correlation decides which one wins.'
        : null;

  const unitsNote = standardise
    ? `Standardised: PC₁ explains ${pct(all.ratios[0])}, and its loadings are more even, because no measurement is bigger just by being measured in larger numbers.`
    : `In centimetres: PC₁ explains ${pct(all.ratios[0])} and is mostly ${SHORT[top]} (loading ${fmt(pc1[top], 2)}), the measurement that varies most.`;

  return (
    <DemoFrame>
      <Scatter mode={mode} xIndex={xIndex} yIndex={yIndex} standardise={standardise} pair={pair} all={all} showFit={showFit && mode === 'pair'} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="What to plot"
            options={[
              { value: 'pair', label: 'Two measurements' },
              { value: 'pca', label: 'All four, on PC₁ and PC₂' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
          <ToggleButton pressed={standardise} onPressedChange={setStandardise}>
            Standardise each measurement
          </ToggleButton>
          {mode === 'pair' && (
            <ToggleButton pressed={showFit} onPressedChange={setShowFit}>
              Show distances to the PC₁ line
            </ToggleButton>
          )}
        </div>
        {mode === 'pair' && (
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Across:</span>
              <OptionGroup aria-label="Measurement across" options={SHORT.map((s, j) => ({ value: j, label: s }))} value={xIndex} onValueChange={setX} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Up:</span>
              <OptionGroup aria-label="Measurement up" options={SHORT.map((s, j) => ({ value: j, label: s }))} value={yIndex} onValueChange={setY} />
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label={mode === 'pca' ? 'PC₁ explains (all four)' : 'PC₁ explains (these two)'} value={pct(shown.ratios[0] ?? 0)} />
          <DemoStat label={mode === 'pca' ? 'PC₂ explains (all four)' : 'PC₂ explains (these two)'} value={pct(shown.ratios[1] ?? 0)} />
          {mode === 'pca' ? (
            <DemoStat label={`largest entry of v₁: ${SHORT[top]}`} value={fmt(pc1[top], 3)} />
          ) : (
            <DemoStat label="PC₁ direction v₁" value={`(${fmt(shown.components[0][0], 2)}, ${fmt(shown.components[1][0], 2)})`} />
          )}
          <DemoStat label="spread along PC₁ (standard deviation)" value={fmt(Math.sqrt(shown.variances[0] ?? 0), 3)} />
        </div>
        {note && <DemoCallout>{note}</DemoCallout>}
        <div className="grid gap-3 md:grid-cols-2">
          <Scree all={all} />
          <Loadings all={all} />
        </div>
        <DemoCallout tone="amber">{unitsNote}</DemoCallout>
        <Legend>
          {IRIS_SPECIES.map((s, i) => (
            <Key key={s} colour={SPECIES_COLOURS[i]}>
              <em>Iris {s}</em>
            </Key>
          ))}
          <Key colour={INK.eigen}>principal axes (±2 standard deviations)</Key>
          {mode === 'pair' && showFit && <Key colour={INK.error}>distance to the PC₁ line</Key>}
        </Legend>
        <DemoNote>
          Both axes use the same scale, so the principal axes meet at a right angle. The scree chart and loadings always describe PCA on all four measurements (signs
          chosen so each direction’s largest entry is positive); the PC₁ line is the line of closest fit, the one that makes the sum of squared red distances
          smallest. Data: Fisher’s iris measurements (Anderson; Fisher 1936). See also{' '}
          <Link href="/machine-learning/pca" className="text-primary underline underline-offset-2">
            Machine Learning: PCA
          </Link>
          .
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
