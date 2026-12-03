'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import { knapsackExact, knapsackScheme, randomKnapsack } from '@/lib/pnp/approximation';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { grouped, percent } from './shared';

/**
 * The knapsack approximation scheme, live. The slider sets ε; the scheme
 * rounds the values, solves the rounded instance exactly, and its table grows
 * as 1/ε. Left plot: value achieved against the guarantee. Right plot: table
 * size. Accuracy is bought with time.
 */

const ITEMS = 14;
const MAX_VALUE = 20_000;
/** ε = 2^(−slider/4), from 1 down to about 0.011. */
const SLIDER_MAX = 26;
const epsilonAt = (slider: number) => 2 ** (-slider / 4);

export function KnapsackPanel() {
  const [seed, setSeed] = useState(15);
  const [slider, setSlider] = useState(4);
  const epsilon = epsilonAt(slider);

  const { items, capacity } = useMemo(() => randomKnapsack(ITEMS, MAX_VALUE, mulberry32(seed)), [seed]);
  const exact = useMemo(() => knapsackExact(items, capacity), [items, capacity]);
  const sweep = useMemo(
    () => Array.from({ length: SLIDER_MAX + 1 }, (_, s) => knapsackScheme(items, capacity, epsilonAt(s))),
    [items, capacity],
  );
  const approx = sweep[slider];
  const chosen = new Set(approx.chosen);
  const best = new Set(exact.chosen);
  const largestCells = Math.max(...sweep.map((run) => run.cells), exact.cells);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const stacked = width < 560;
      const w = stacked ? width : width / 2;
      const h = stacked ? height / 2 : height;
      const margin = { left: 50, right: 14, top: 26, bottom: 38 };
      const xs = Array.from({ length: SLIDER_MAX + 1 }, (_, s) => s);
      const xTicks = [0, 8, 16, 24];
      const fmtX = (s: number) => (s === 0 ? '1' : `1/${2 ** (s / 4)}`);

      // Left: fraction of the optimum achieved.
      ctx.save();
      const quality = makePlot(w, h, [0, SLIDER_MAX], [0, 1.05], margin);
      drawAxes(ctx, quality, xTicks, [0, 0.25, 0.5, 0.75, 1], { xLabel: 'ε (smaller →)', fmtX, fmtY: (v) => `${Math.round(100 * v)}%` });
      drawCurve(ctx, quality, xs.map((s) => [s, 1 - epsilonAt(s)]), INK.open, 1.5, [5, 4]);
      drawCurve(ctx, quality, xs.map((s) => [s, sweep[s].value / exact.value]), INK.easy, 2);
      drawCurve(ctx, quality, [[0, 1], [SLIDER_MAX, 1]], INK.hard, 1.5);
      disc(ctx, quality.x(slider), quality.y(approx.value / exact.value), 5, INK.easy);
      label(ctx, 'value achieved ÷ optimum', quality.left, 12, INK.easy);
      label(ctx, 'guarantee 1 − ε', quality.left + quality.width, quality.y(1 - epsilonAt(6)) + 16, INK.open, 'right');
      ctx.restore();

      // Right (or below): table cells, on a log scale.
      ctx.save();
      ctx.translate(stacked ? 0 : w, stacked ? h : 0);
      const top = Math.ceil(Math.log10(largestCells));
      const cells = makePlot(w, h, [0, SLIDER_MAX], [1, top], margin);
      const yTicks = Array.from({ length: top }, (_, i) => i + 1);
      drawAxes(ctx, cells, xTicks, yTicks, { xLabel: 'ε (smaller →)', fmtX, fmtY: (v) => `10^${v}` });
      drawCurve(ctx, cells, xs.map((s) => [s, Math.log10(Math.max(10, sweep[s].cells))]), INK.witness, 2);
      drawCurve(ctx, cells, [[0, Math.log10(exact.cells)], [SLIDER_MAX, Math.log10(exact.cells)]], INK.hard, 1.5);
      disc(ctx, cells.x(slider), cells.y(Math.log10(Math.max(10, approx.cells))), 5, INK.witness);
      label(ctx, 'table cells filled', cells.left, 12, INK.witness);
      label(ctx, 'exact, no rounding', cells.left + cells.width - 4, cells.y(Math.log10(exact.cells)) - 9, INK.hard, 'right');
      ctx.restore();
    },
    [sweep, exact, slider, approx, largestCells],
  );

  return (
    <>
      <div className="border-t px-4 pb-1 pt-4">
        <h3 className="text-sm font-semibold text-foreground">Knapsack: buy accuracy with time</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Pack the most value into a bag of limited weight. Slide ε down and watch the answer close in on the optimum
          while the table grows.
        </p>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block h-[440px] w-full sm:h-[250px]"
          role="img"
          aria-label={`With ε = ${epsilon.toFixed(3)} the scheme achieves ${percent(approx.value / exact.value)} of the optimum using ${grouped(approx.cells)} table cells; the exact method uses ${grouped(exact.cells)}.`}
        />
        <div className="overflow-x-auto px-4 pb-4">
          <div className="flex min-w-[420px] items-end gap-1" role="img" aria-label="The items: bar height shows value, and the number beneath is the rounded value">
            {items.map((item, i) => (
              <div key={i} className="flex flex-col items-center" style={{ flex: '1 1 0' }}>
                <div
                  className="w-full rounded-t-sm"
                  style={{
                    height: 6 + 58 * Math.sqrt(item.value / MAX_VALUE),
                    background: chosen.has(i) ? INK.easy : 'rgba(148, 163, 184, 0.25)',
                    outline: best.has(i) ? `2px dashed ${INK.hard}` : undefined,
                    outlineOffset: -2,
                  }}
                />
                <span className="mt-0.5 font-mono text-[10px]" style={{ color: INK.dim }}>
                  {Math.floor(item.value / approx.unit)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="ε: how far below the optimum the answer may fall"
          value={slider}
          displayValue={`ε = ${epsilon >= 0.1 ? epsilon.toFixed(2) : epsilon.toFixed(3)}`}
          min={0}
          max={SLIDER_MAX}
          onValueChange={setSlider}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSeed(seed + 1)}>New instance</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(approx.value)} label={`value packed by the scheme (${percent(approx.value / exact.value)} of optimal)`} tone="cyan" />
          <DemoStat value={grouped(exact.value)} label="true optimum" tone="rose" />
          <DemoStat value={grouped(approx.cells)} label="table cells the scheme filled" tone="amber" />
          <DemoStat value={grouped(approx.unit)} label="rounding unit K: values are counted in multiples of this" tone="indigo" />
        </div>
        <DemoCallout tone="cyan">
          Promised: at least {percent(1 - epsilon)} of the optimum. Delivered: {percent(approx.value / exact.value)}.
          Halving ε roughly doubles the table. The promise holds for every instance, and the cost is polynomial in both the
          number of items and 1/ε, which is what “fully polynomial approximation scheme” means.
        </DemoCallout>
        <DemoNote>
          {ITEMS} items; bar height shows value (on a square-root scale, so that small items stay visible), weights are
          roughly proportional to value, and the number beneath is the rounded value the scheme works with: an item
          rounded to 0 is invisible to it. Sky: packed by the scheme. Dashed rose outline: in an optimal packing. The exact method is
          the same dynamic programme on unrounded values; its table grows with the size of the numbers themselves, which
          is exponential in their number of digits, so it is only affordable here because the values are below{' '}
          {grouped(MAX_VALUE)}. The scheme’s table has at most n³/ε cells whatever the values are.
        </DemoNote>
      </DemoControls>
    </>
  );
}
