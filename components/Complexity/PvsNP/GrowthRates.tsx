'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  COST_FUNCTIONS,
  DAY,
  HOUR,
  UNIVERSE,
  YEAR,
  formatCount,
  formatDuration,
  largestSolvable,
} from '@/lib/complexity/growth';
import {
  FONT,
  INK,
  MONO,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  superscript,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';

/**
 * The Garey–Johnson table, live: for each cost function, the largest input
 * size that fits a time budget on a machine doing 10⁹ steps a second. Speed
 * the machine up and the polynomial bars multiply while the exponential ones
 * barely move.
 */

const BASE_RATE = 1e9;
const LOG_MIN = -3; // 1 ms
const LOG_MAX = Math.log10(UNIVERSE);
const BAR_HEIGHT = 300;
const CHART_HEIGHT = 250;
const N_AXIS_MAX = 34; // log₁₀ n on the bar axis

type Speedup = 1 | 1000 | 1000000;

const PRESETS: [string, number][] = [
  ['1 ms', 1e-3],
  ['1 second', 1],
  ['1 hour', HOUR],
  ['1 day', DAY],
  ['1 year', YEAR],
  ['age of universe', UNIVERSE],
];

function colourOf(id: string): string {
  if (id === 'ppsz') return INK.warm;
  if (id === 'exp2') return INK.brute;
  if (id === 'fact') return INK.no;
  return INK.cool;
}

/** A growth factor: 31.6, 1000, 1.0 × 10⁶. */
function fmtRatio(r: number): string {
  return r < 1000 ? r.toPrecision(3) : formatCount(r);
}

function budgetName(seconds: number): string {
  for (const [name, s] of PRESETS) if (Math.abs(Math.log10(seconds / s)) < 0.01) return name;
  return formatDuration(seconds);
}

export function GrowthRates() {
  const [logSeconds, setLogSeconds] = useState(Math.log10(DAY));
  const [speedup, setSpeedup] = useState<Speedup>(1);
  const seconds = 10 ** logSeconds;
  const log2Budget = Math.log2(seconds) + Math.log2(BASE_RATE * speedup);
  const log2Base = Math.log2(seconds) + Math.log2(BASE_RATE);

  const targets = useMemo(() => COST_FUNCTIONS.map((c) => largestSolvable(c.log2, log2Budget)), [log2Budget]);
  const baseline = useMemo(() => COST_FUNCTIONS.map((c) => largestSolvable(c.log2, log2Base)), [log2Base]);

  // animated bar lengths, in log₁₀ n
  const disp = useRef<number[] | null>(null);
  const [animating, setAnimating] = useState(false);
  const [, setTick] = useState(0);
  const goal = targets.map((t) => Math.log10(Math.max(1, t)));
  if (disp.current === null) disp.current = goal.slice();

  useEffect(() => setAnimating(true), [log2Budget]);

  useAnimationLoop((dt) => {
    const d = disp.current!;
    let moving = false;
    for (let k = 0; k < d.length; k++) {
      const delta = goal[k] - d[k];
      if (Math.abs(delta) < 1e-3) d[k] = goal[k];
      else {
        d[k] += delta * Math.min(1, dt * 5);
        moving = true;
      }
    }
    setTick((t) => t + 1);
    if (!moving) setAnimating(false);
  }, animating);

  const barsRef = useCanvas(
    (ctx, width, height) => {
      const narrow = width < 520;
      const left = narrow ? 58 : 72;
      const right = narrow ? 14 : 24;
      const top = 14;
      const bottom = 30;
      const w = width - left - right;
      const rows = COST_FUNCTIONS.length;
      const rowH = (height - top - bottom) / rows;
      const x = (lg: number) => left + (lg / N_AXIS_MAX) * w;

      // grid
      ctx.font = FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let k = 0; k <= N_AXIS_MAX; k += narrow ? 10 : 5) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(x(k), top);
        ctx.lineTo(x(k), height - bottom);
        ctx.stroke();
        ctx.fillStyle = INK.dim;
        ctx.fillText(k === 0 ? '1' : `10${superscript(k)}`, x(k), height - bottom + 6);
      }
      label(ctx, 'largest n solvable within the budget (log scale)', left + w, height - 8, INK.dim, 'right');

      const d = disp.current!;
      COST_FUNCTIONS.forEach((c, k) => {
        const y = top + k * rowH + rowH / 2;
        const bh = Math.min(18, rowH * 0.55);
        const colour = colourOf(c.id);
        label(ctx, c.label, left - 10, y, colour, 'right', '13px ui-sans-serif, system-ui, sans-serif');
        // ghost of the ×1 machine
        if (speedup !== 1) {
          const gx = x(Math.log10(Math.max(1, baseline[k])));
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
          ctx.setLineDash([3, 3]);
          ctx.strokeRect(left, y - bh / 2, gx - left, bh);
          ctx.setLineDash([]);
        }
        const bx = x(d[k]);
        ctx.fillStyle = colour;
        ctx.globalAlpha = c.polynomial ? 0.85 : 0.9;
        ctx.fillRect(left, y - bh / 2, Math.max(2, bx - left), bh);
        ctx.globalAlpha = 1;
        const shown = formatCount(10 ** d[k]);
        const value = animating ? shown : formatCount(targets[k]);
        let gain = '';
        if (speedup !== 1 && !animating) {
          gain = c.polynomial
            ? `  ×${fmtRatio(targets[k] / Math.max(1, baseline[k]))}`
            : `  +${(targets[k] - baseline[k]).toLocaleString('en-US')}`;
        }
        const text = `${value}${gain}`;
        ctx.font = MONO;
        const tw = ctx.measureText(text).width + 12;
        if (bx + tw <= left + w) {
          label(ctx, text, bx + 6, y, INK.text, 'left', MONO);
        } else {
          // no room to the right: write it on the bar in dark ink
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = INK.background;
          ctx.fillText(text, bx - 6, y);
        }
      });
      // divider between polynomial and exponential rows
      const split = COST_FUNCTIONS.findIndex((c) => !c.polynomial);
      const yS = top + split * rowH;
      ctx.strokeStyle = INK.accentSoft;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(8, yS);
      ctx.lineTo(width - 8, yS);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'polynomial ↑', width - right, yS - 9, INK.cool, 'right');
      label(ctx, 'exponential ↓', width - right, yS + 9, INK.warm, 'right');
    },
    [targets, baseline, speedup, animating, disp.current?.join(',')]
  );

  const log10Budget = log2Budget * Math.LOG10E * Math.LN2;
  const Y_MAX = 45;
  const X_MAX = 100;

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, X_MAX], [0, Y_MAX], { left: 52, right: 16, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 20, 40, 60, 80, 100], [0, 10, 20, 30, 40], {
        xLabel: 'input size n',
        yLabel: 'steps (log scale)',
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      // budget line
      drawCurve(ctx, plot, [[1, log10Budget], [X_MAX, log10Budget]], INK.accent, 1.5, [6, 4]);
      label(ctx, `budget: ${formatCount(10 ** log10Budget)} steps`, plot.left + 8, plot.y(log10Budget) - 11, INK.accent);
      COST_FUNCTIONS.forEach((c, k) => {
        const pts: [number, number][] = [];
        for (let nn = 1; nn <= X_MAX; nn += 0.5) {
          const v = c.log2(nn) * Math.LOG10E * Math.LN2;
          pts.push([nn, Number.isFinite(v) ? Math.min(v, Y_MAX + 5) : 0]);
        }
        const colour = colourOf(c.id);
        drawCurve(ctx, plot, pts, colour, c.polynomial ? 1.5 : 2);
        const nMax = targets[k];
        if (nMax <= X_MAX) {
          const yv = c.log2(nMax) * Math.LOG10E * Math.LN2;
          disc(ctx, plot.x(nMax), plot.y(Math.max(0, yv)), 4.5, colour);
          label(ctx, `${c.label}: ${nMax}`, plot.x(nMax) + 7, plot.y(Math.max(0, yv)) + 10, colour);
        }
      });
      // label polynomial curves at the right edge
      const polys = COST_FUNCTIONS.filter((c) => c.polynomial && c.id !== 'nlogn');
      for (const c of polys) {
        const v = c.log2(X_MAX) * Math.LOG10E * Math.LN2;
        if (v <= Y_MAX) label(ctx, c.label, plot.left + plot.width - 4, plot.y(v) - 8, colourOf(c.id), 'right');
      }
    },
    [log10Budget, targets]
  );

  const onChart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [, py] = pointerPos(e);
    const h = e.currentTarget.clientHeight;
    const top = 14;
    const plotH = h - 14 - 38;
    const v = ((top + plotH - py) / plotH) * Y_MAX;
    const ls = v - Math.log10(BASE_RATE * speedup);
    setLogSeconds(Math.min(LOG_MAX, Math.max(LOG_MIN, ls)));
  };

  const id = (s: string) => COST_FUNCTIONS.findIndex((c) => c.id === s);
  const n2 = targets[id('n2')];
  const e2 = targets[id('exp2')];
  const n2base = baseline[id('n2')];
  const e2base = baseline[id('exp2')];
  const speedName = speedup === 1 ? '10⁹ steps a second' : speedup === 1000 ? '10¹² steps a second' : '10¹⁵ steps a second';

  return (
    <DemoFrame>
      <canvas
        ref={barsRef}
        className="block w-full"
        style={{ height: BAR_HEIGHT }}
        aria-label="Largest input size solvable within the time budget for each cost function, log scale"
      />
      <canvas
        ref={chartRef}
        className="block w-full cursor-ns-resize touch-none border-t border-border"
        style={{ height: CHART_HEIGHT }}
        aria-label="Cost curves on a log scale with the budget line; drag up or down to change the budget"
        onPointerDown={onChart}
        onPointerMove={(e) => e.buttons && onChart(e)}
      />
      <DemoControls>
        <LabeledSlider
          label="Time budget (log scale)"
          value={logSeconds}
          min={LOG_MIN}
          max={LOG_MAX}
          step={0.01}
          onValueChange={setLogSeconds}
          displayValue={budgetName(seconds)}
        />
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map(([name, s]) => (
            <ActionButton key={name} onClick={() => setLogSeconds(Math.log10(s))}>
              {name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Faster machine</span>
          <OptionGroup<Speedup>
            aria-label="Machine speed-up"
            value={speedup}
            onValueChange={setSpeedup}
            options={[
              { value: 1, label: '×1 (10⁹ steps/s)' },
              { value: 1000, label: '×1000' },
              { value: 1000000, label: '×10⁶' },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatCount(10 ** log10Budget)} label="steps in the budget" />
          <DemoStat value={formatCount(n2)} label="largest n for n²" tone="cyan" />
          <DemoStat value={formatCount(e2)} label="largest n for 2ⁿ" />
          <DemoStat
            value={speedup === 1 ? '—' : `×${fmtRatio(n2 / n2base)} vs +${e2 - e2base}`}
            label="speed-up gain: n² vs 2ⁿ"
            tone="amber"
          />
        </div>
        <DemoCallout>
          In {budgetName(seconds)} at {speedName}, an n² algorithm handles inputs of size {formatCount(n2)} but a
          2ⁿ algorithm only {e2.toLocaleString('en-US')}.{' '}
          {speedup === 1
            ? 'Now pick a faster machine: watch which bars move.'
            : `The ${speedup === 1000 ? 'thousandfold' : 'millionfold'} speed-up multiplied the n² reach by ${fmtRatio(n2 / n2base)} (that is √${speedup === 1000 ? '1000' : '10⁶'}) but added only ${e2 - e2base} to the 2ⁿ reach (log₂ ${speedup === 1000 ? '1000 ≈ 10' : '10⁶ ≈ 20'}).`}
        </DemoCallout>
        <DemoNote>
          One step per unit of cost, 10⁹ steps a second before any speed-up. Blue bars are polynomial; amber
          (1.307ⁿ, about the best known worst-case bound for 3-SAT, from PPSZ), white (2ⁿ, brute force) and rose
          (n!) are exponential or worse. Dashed outlines show the ×1 machine. Drag the lower chart up or down to move
          the budget line; dots mark where each curve crosses it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
