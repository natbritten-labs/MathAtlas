'use client';

import React, { useMemo, useState } from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { polar, regularPolygon, vec } from '@/lib/geometry/core';
import { ARCHIMEDES_LOWER, ARCHIMEDES_UPPER, archimedes, polygonBounds, sharedDecimals } from '@/lib/geometry/circles';
import { makeBoard } from '../shared/board';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Trap π between the perimeters of regular polygons inside and outside a
 * circle of diameter 1, and double the sides as Archimedes did.
 */

const R = 0.5;
const ORIGIN = vec(0, 0);
const N_MIN = 3;
const N_MAX = 200;
/** Archimedes' sequence of polygons, and one more doubling. */
const CHAIN = archimedes(5); // n = 6, 12, 24, 48, 96, 192
const INNER = INK.result;
const OUTER = INK.tangent;

/** π cut off after the decimals two bounds share. */
const certain = (decimals: number) => (decimals === 0 ? '3' : String(Math.PI).slice(0, 2 + decimals));

function nextInChain(n: number): number | null {
  const next = CHAIN.find((row) => row.n > n);
  return next ? next.n : null;
}

export function PolygonsPanel() {
  const [n, setN] = useState(6);
  /** How many rows of Archimedes' table have been reached by doubling. */
  const [rows, setRows] = useState(1);
  const [magnify, setMagnify] = useState(false);

  const bounds = polygonBounds(n)!;
  const gap = bounds.upper - bounds.lower;
  const twice = polygonBounds(2 * n)!;
  const shared = sharedDecimals(bounds.lower, bounds.upper);
  const next = nextInChain(n);

  const double = () => {
    if (next === null) return;
    setN(next);
    const index = CHAIN.findIndex((row) => row.n === next);
    setRows((old) => Math.max(old, index + 1));
  };
  const reset = () => {
    setN(6);
    setRows(1);
  };

  const figureRef = useCanvas(
    (ctx, width, height) => {
      const half = Math.PI / n;
      const inner = regularPolygon(n, ORIGIN, R);
      const outer = regularPolygon(n, ORIGIN, R / Math.cos(half));
      let view = { xMin: -0.95, xMax: 0.95, yMin: -0.62, yMax: 1.06 };
      let zoom = 1;
      if (magnify) {
        // Centre on the middle of one side, where the outer polygon touches the circle.
        const sag = R * (1 - Math.cos(half));
        const centre = polar(R - sag / 2, Math.PI / 2 + half);
        const span = Math.max(sag * 3, 1e-6);
        view = { xMin: centre.x - span, xMax: centre.x + span, yMin: centre.y - span, yMax: centre.y + span };
        zoom = 1.68 / (2 * span);
      }
      const b = makeBoard(ctx, width, height, view);
      b.polygon(outer, { fill: 'rgba(251, 191, 36, 0.07)', colour: OUTER, width: magnify ? 2.5 : 1.75 });
      b.polygon(inner, { fill: 'rgba(52, 211, 153, 0.1)', colour: INNER, width: magnify ? 2.5 : 1.75 });
      b.circle(ORIGIN, R, { colour: INK.measured, width: magnify ? 2.5 : 2 });
      if (!magnify) {
        b.point(ORIGIN, INK.text, 2.5);
        b.segment(vec(-R, 0), vec(R, 0), { colour: INK.construct, width: 1, dash: [4, 4] });
        b.text(vec(0, 0), 'diameter 1', { colour: INK.muted, align: 'center', dy: 14 });
      } else {
        label(ctx, `magnified ×${zoom < 100 ? fixed(zoom, 0) : Math.round(zoom).toLocaleString('en-GB')}`, 10, 18, INK.muted);
        // At very high n the three lines are nearly straight and almost touch; say which is which.
        const tip = polar(R, Math.PI / 2 + Math.PI / n);
        b.text(tip, 'circle', { colour: INK.measured, dx: 10, dy: -6 });
      }
    },
    [n, magnify],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [Math.log2(N_MIN), Math.log2(N_MAX)], [-4, 1], { left: 48, right: 14, top: 14, bottom: 34 });
      const ticks = [3, 6, 12, 24, 48, 96, 192];
      drawAxes(ctx, plot, ticks.map(Math.log2), [-4, -3, -2, -1, 0, 1], {
        xLabel: 'number of sides n (doubling each step)',
        fmtX: (v) => String(Math.round(2 ** v)),
        fmtY: (v) => (v === 0 ? '1' : v === 1 ? '10' : `10^${v < 0 ? '−' : ''}${Math.abs(v)}`),
      });
      const pts: [number, number][] = [];
      for (let k = N_MIN; k <= N_MAX; k++) {
        const g = polygonBounds(k)!;
        pts.push([Math.log2(k), Math.log10(g.upper - g.lower)]);
      }
      drawCurve(ctx, plot, pts, INK.exact, 2);
      for (const row of CHAIN.slice(0, rows)) {
        const x = plot.x(Math.log2(row.n));
        const y = plot.y(Math.log10(row.upper - row.lower));
        ctx.fillStyle = INK.text;
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      const cx = plot.x(Math.log2(n));
      const cy = plot.y(Math.log10(gap));
      ctx.strokeStyle = INK.accent;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, plot.top);
      ctx.lineTo(cx, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = INK.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, `gap at n = ${n}`, cx + 8, Math.max(plot.top + 12, cy - 10), INK.accent);
    },
    [n, rows, gap],
  );

  const table = useMemo(() => CHAIN.slice(0, rows), [rows]);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={figureRef}
          className="h-[300px] w-full sm:h-[360px]"
          role="img"
          aria-label={`A circle of diameter 1 between a regular ${n}-sided polygon inside it, perimeter ${fixed(bounds.lower, 6)}, and one outside it, perimeter ${fixed(bounds.upper, 6)}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Number of sides n"
          value={n}
          displayValue={String(n)}
          min={N_MIN}
          max={N_MAX}
          step={1}
          onValueChange={(v) => setN(Math.round(v))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={double} disabled={next === null}>
            {next === null ? 'Double (done)' : n < 6 ? 'Start at hexagons' : CHAIN.some((row) => row.n === n) ? `Double: ${n} → ${next}` : `Jump to ${next} sides`}
          </ActionButton>
          <ActionButton onClick={reset}>Back to hexagons</ActionButton>
          <ToggleButton pressed={magnify} onPressedChange={setMagnify}>
            Magnify one side
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label="inside perimeter" value={fixed(bounds.lower, 6)} tone="emerald" />
          <DemoStat label="π, the circumference" value={fixed(Math.PI, 6)} tone="teal" />
          <DemoStat label="outside perimeter" value={fixed(bounds.upper, 6)} tone="amber" />
          <DemoStat label="gap" value={gap < 1e-3 ? gap.toExponential(2).replace('e-', ' × 10^−') : fixed(gap, 6)} />
          <DemoStat label="decimals of π now certain" value={`${certain(shared)} (${shared})`} tone="blue" />
        </div>
      </DemoControls>
      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={chartRef}
          className="h-[220px] w-full sm:h-[240px]"
          role="img"
          aria-label={`The gap between the two perimeters against the number of sides, on logarithmic scales. At n = ${n} it is ${fixed(gap, 6)}; doubling n divides it by about four.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label={`gap at n = ${n} ÷ gap at n = ${2 * n}`} value={fixed(gap / (twice.upper - twice.lower), 3)} tone="teal" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[440px] text-left font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">n</th>
                <th className="py-1 pr-3 font-medium">inside (lower)</th>
                <th className="py-1 pr-3 font-medium">outside (upper)</th>
                <th className="py-1 pr-3 font-medium">gap</th>
                <th className="py-1 font-medium">certain</th>
              </tr>
            </thead>
            <tbody>
              {table.map((row) => (
                <tr key={row.n} className={row.n === n ? 'text-module' : undefined}>
                  <td className="py-0.5 pr-3">{row.n}</td>
                  <td className="py-0.5 pr-3">{fixed(row.lower, 6)}</td>
                  <td className="py-0.5 pr-3">{fixed(row.upper, 6)}</td>
                  <td className="py-0.5 pr-3">{fixed(row.upper - row.lower, 6)}</td>
                  <td className="py-0.5">{certain(sharedDecimals(row.lower, row.upper))}</td>
                </tr>
              ))}
              {rows >= 5 && (
                <tr className="text-muted-foreground">
                  <td className="py-0.5 pr-3">96, Archimedes</td>
                  <td className="py-0.5 pr-3">{fixed(ARCHIMEDES_LOWER, 6)}</td>
                  <td className="py-0.5 pr-3">{fixed(ARCHIMEDES_UPPER, 6)}</td>
                  <td className="py-0.5 pr-3">{fixed(ARCHIMEDES_UPPER - ARCHIMEDES_LOWER, 6)}</td>
                  <td className="py-0.5">3.14</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {rows < 5 && <DemoNote>Press Double to fill the table row by row, as Archimedes did, from hexagons to 96-gons.</DemoNote>}
        {rows >= 5 && (
          <DemoCallout tone="teal">
            At 96 sides Archimedes wrote 3 10/71 &lt; π &lt; 3 1/7, that is {fixed(ARCHIMEDES_LOWER, 6)} &lt; π &lt;{' '}
            {fixed(ARCHIMEDES_UPPER, 6)}. The computed bounds are a little tighter, because he had to round every square
            root by hand, always in the safe direction, so that his bounds stayed true.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INNER}>inside polygon (perimeter below π)</Key>
          <Key colour={INK.measured}>circle, circumference π</Key>
          <Key colour={OUTER}>outside polygon, its sides tangent to the circle (above π)</Key>
          <Key colour={INK.exact}>gap for every n</Key>
        </Legend>
        <DemoNote>
          The circle has diameter 1, so its circumference is π. Perimeters are measured from the polygons’ corners; the
          table is filled by Archimedes’ doubling rule from the hexagons and agrees with them to every digit shown.
          “Certain” lists the decimals the two bounds share, which must therefore be π’s.
        </DemoNote>
      </DemoControls>
    </>
  );
}
