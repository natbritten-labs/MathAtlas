'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { ANSCOMBE } from '@/lib/statistics/datasets';
import { mean } from '@/lib/statistics/describe';
import { mulberry32, normal, uniform } from '@/lib/statistics/random';
import { diagnostics, lineBands, lineWithout, theilSen, totalSquares, type Band } from '@/lib/statistics/regression';
import { INK, SERIES, disc, drawAxes, label, makePlot, pointerPos, useCanvas, type Plot } from '../shared/canvas';
import { clamp, fixed, niceTicks, strokeLine, yInv } from './shared';

/**
 * One rose point the reader drags through a cloud. The fit with it (solid)
 * and without it (dashed) show how much that single point decides; its
 * leverage, studentised residual and Cook's distance are live, and a residual
 * plot underneath shows what the line leaves behind.
 */

const MAIN_HEIGHT = 380;
const RESIDUAL_HEIGHT = 210;
const X_RANGE: [number, number] = [0, 22];
const Y_RANGE: [number, number] = [0, 16];
const MARGIN = { left: 46, right: 16, top: 14, bottom: 38 };
const ROBUST = SERIES[4];

interface Pt {
  x: number;
  y: number;
}

type PresetId = 'cloud' | 'fan' | 'I' | 'II' | 'III' | 'IV';

interface Preset {
  label: string;
  others: Pt[];
  special: Pt;
  real: boolean;
}

function simulated(seed: number, fan: boolean, special: Pt): Preset {
  const rng = mulberry32(seed);
  const others = Array.from({ length: fan ? 24 : 14 }, () => {
    const x = uniform(rng, 4, 15);
    const noise = fan ? 0.22 * (x - 2.5) : 0.9;
    return { x: Math.round(x * 10) / 10, y: Math.round(clamp(3 + 0.5 * x + normal(rng, 0, noise), 0.5, 15.5) * 10) / 10 };
  });
  return { label: fan ? 'A fan' : 'A cloud', others, special, real: false };
}

/** One of Anscombe's sets, with its most influential point as the one to drag. */
function anscombe(k: number): Preset {
  const set = ANSCOMBE[k];
  const cook = diagnostics(set.x, set.y).cook;
  const at = cook.indexOf(Math.max(...cook));
  const all = set.x.map((x, i) => ({ x, y: set.y[i] }));
  return { label: `Anscombe ${set.name}`, others: all.filter((_, i) => i !== at), special: all[at], real: true };
}

const PRESETS: Record<PresetId, Preset> = {
  cloud: simulated(12, false, { x: 19, y: 5 }),
  fan: simulated(5, true, { x: 9, y: 7.5 }),
  I: anscombe(0),
  II: anscombe(1),
  III: anscombe(2),
  IV: anscombe(3),
};
const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

function mainPlot(width: number, height: number): Plot {
  return makePlot(width, height, X_RANGE, Y_RANGE, MARGIN);
}

function bubble(cook: number): number {
  return 4 + 9 * Math.sqrt(Math.min(2, Number.isFinite(cook) ? cook : 2));
}

export function LeverageAndInfluence() {
  const [presetId, setPresetId] = useState<PresetId>('cloud');
  const [special, setSpecial] = useState<Pt>(PRESETS.cloud.special);
  const [showMean, setShowMean] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [showRobust, setShowRobust] = useState(false);

  const preset = PRESETS[presetId];
  const xs = useMemo(() => [...preset.others.map((p) => p.x), special.x], [preset, special.x]);
  const ys = useMemo(() => [...preset.others.map((p) => p.y), special.y], [preset, special.y]);
  const last = xs.length - 1;
  const n = xs.length;

  const valid = totalSquares(xs) > 1e-9;
  const diag = useMemo(() => (valid ? diagnostics(xs, ys) : null), [xs, ys, valid]);
  const without = useMemo(() => lineWithout(xs, ys, last), [xs, ys, last]);
  const robust = useMemo(() => theilSen(xs, ys), [xs, ys]);
  const bands = useMemo(() => {
    if (!valid) return null;
    const at = lineBands(xs, ys);
    const out: { x: number; band: Band }[] = [];
    for (let i = 0; i <= 66; i++) {
      const x = X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / 66;
      out.push({ x, band: at(x) });
    }
    return out;
  }, [xs, ys, valid]);

  const mainRef = useCanvas(
    (ctx, w, h) => {
      const plot = mainPlot(w, h);
      drawAxes(ctx, plot, [0, 5, 10, 15, 20], [0, 4, 8, 12, 16], { xLabel: 'x', yLabel: 'y' });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();

      const ribbon = (lo: (b: Band) => number, hi: (b: Band) => number, fill: string, edge: string, dash: number[]) => {
        if (!bands) return;
        ctx.beginPath();
        bands.forEach((p, i) => (i ? ctx.lineTo(plot.x(p.x), plot.y(hi(p.band))) : ctx.moveTo(plot.x(p.x), plot.y(hi(p.band)))));
        for (let i = bands.length - 1; i >= 0; i--) ctx.lineTo(plot.x(bands[i].x), plot.y(lo(bands[i].band)));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1;
        ctx.setLineDash(dash);
        ctx.stroke();
        ctx.setLineDash([]);
      };
      if (showNew) ribbon((b) => b.newLow, (b) => b.newHigh, 'rgba(251, 191, 36, 0.07)', 'rgba(251, 191, 36, 0.55)', [4, 4]);
      if (showMean) ribbon((b) => b.meanLow, (b) => b.meanHigh, 'rgba(251, 191, 36, 0.2)', 'rgba(251, 191, 36, 0.5)', []);

      // the mean of x: where leverage is least
      const mx = plot.x(mean(xs));
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(mx, plot.top);
      ctx.lineTo(mx, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      label(ctx, 'x̄', mx + 5, plot.top + plot.height - 10, INK.dim);

      if (without) strokeLine(ctx, plot, without, X_RANGE, INK.data, 2, [7, 5]);
      if (showRobust) strokeLine(ctx, plot, robust, X_RANGE, ROBUST, 2);
      if (diag) strokeLine(ctx, plot, { slope: diag.fit.slope, intercept: diag.fit.intercept }, X_RANGE, INK.estimate, 2.5);

      for (let i = 0; i < n; i++) {
        const isSpecial = i === last;
        const px = plot.x(xs[i]);
        const py = plot.y(ys[i]);
        const r = diag ? bubble(diag.cook[i]) : 5;
        ctx.fillStyle = isSpecial ? INK.badSoft : INK.dataSoft;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = isSpecial ? INK.bad : INK.data;
        ctx.lineWidth = isSpecial ? 2 : 1;
        ctx.stroke();
        disc(ctx, px, py, isSpecial ? 5 : 3, isSpecial ? INK.bad : INK.data);
      }

      let ly = plot.top + 12;
      const key = (text: string, colour: string) => {
        label(ctx, text, plot.left + 8, ly, colour);
        ly += 16;
      };
      key('fit to every point', INK.estimate);
      key(without ? 'fit without the rose point' : 'without the rose point: no line', INK.data);
      if (showRobust) key('robust line (Theil–Sen)', ROBUST);
    },
    [xs, ys, diag, without, robust, bands, showMean, showNew, showRobust],
  );

  const residualRef = useCanvas(
    (ctx, w, h) => {
      if (!diag) {
        label(ctx, 'Every point has the same x: there is no fitted line, so no residuals.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const fitted = xs.map((x) => diag.fit.intercept + diag.fit.slope * x);
      let lo = Math.min(...fitted);
      let hi = Math.max(...fitted);
      const pad = Math.max(0.5, (hi - lo) * 0.08);
      lo -= pad;
      hi += pad;
      const top = Math.max(1, ...diag.fit.residuals.map(Math.abs)) * 1.25;
      const plot = makePlot(w, h, [lo, hi], [-top, top], { ...MARGIN, top: 26 });
      drawAxes(ctx, plot, niceTicks(lo, hi, w < 480 ? 5 : 8), niceTicks(-top, top, 4), {
        xLabel: 'fitted value',
        yLabel: 'residual',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, 1),
      });
      label(ctx, 'what the line leaves behind: residual against fitted value', plot.left, 12, INK.dim);
      ctx.strokeStyle = INK.estimate;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const px = plot.x(fitted[i]);
        const py = plot.y(diag.fit.residuals[i]);
        const colour = i === last ? INK.bad : INK.data;
        ctx.strokeStyle = colour;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, plot.y(0));
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.globalAlpha = 1;
        disc(ctx, px, py, i === last ? 5.5 : 4, colour);
      }
    },
    [xs, diag],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const [px, py] = pointerPos(e);
    const plot = mainPlot(e.currentTarget.clientWidth, MAIN_HEIGHT);
    setSpecial({
      x: Math.round(clamp(plot.xInv(px), 0.5, 21.5) * 10) / 10,
      y: Math.round(clamp(yInv(plot, py, Y_RANGE), 0.5, 15.5) * 10) / 10,
    });
  };

  const pick = (id: PresetId) => {
    setPresetId(id);
    setSpecial(PRESETS[id].special);
  };

  const h = diag ? diag.leverage[last] : NaN;
  const t = diag ? diag.studentised[last] : NaN;
  const cook = diag ? diag.cook[last] : NaN;
  const highLeverage = h > 4 / n;
  const moved = special.x !== preset.special.x || special.y !== preset.special.y;
  const slope = diag ? diag.fit.slope : NaN;

  let verdict: React.ReactNode;
  let tone: 'rose' | 'amber' | 'teal' = 'teal';
  if (!diag) {
    tone = 'rose';
    verdict = <>Every point now has the same x. A slope is a change in y per change in x, and x never changes, so there is no line to fit.</>;
  } else if (!without) {
    tone = 'rose';
    verdict = (
      <>
        Without the rose point every x is the same, and no line can be fitted at all. Its leverage is {fixed(h, 2)},
        the largest possible: the line must pass through it wherever you drag it, so its residual is always zero. The
        slope of {fixed(slope, 3)} and the correlation of {fixed(diag.fit.r, 3)} are the work of this one point.
      </>
    );
  } else if (cook > 0.5) {
    tone = 'rose';
    verdict = (
      <>
        This point is deciding the answer. With it the slope is {fixed(slope, 3)}; without it, {fixed(without.slope, 3)}.
        {highLeverage
          ? ` It sits far from x̄, so it has leverage (h = ${fixed(h, 2)}), and it is out of line with the rest, so it uses it.`
          : ` Its leverage is modest (h = ${fixed(h, 2)}), but it is so far out of line that it still drags the fit.`}{' '}
        Cook’s distance is {fixed(cook, 2)}.
      </>
    );
  } else if (highLeverage) {
    tone = 'amber';
    verdict = (
      <>
        High leverage (h = {fixed(h, 2)}, against an average of {fixed(2 / n, 2)}), but the point is in line with the
        others, so the two fits nearly agree: slope {fixed(slope, 3)} with it, {fixed(without.slope, 3)} without. It
        has the power to move the line and is not using it. Drag it up or down from here and watch the line follow.
      </>
    );
  } else if (Math.abs(t) > 2.5) {
    tone = 'amber';
    verdict = (
      <>
        An outlier with little leverage. Near x̄ the point can push the whole line up or down a little, but it cannot
        tilt it: slope {fixed(slope, 3)} with it, {fixed(without.slope, 3)} without. Its studentised residual of{' '}
        {fixed(t, 1)} says it is far from where the other points would predict. Now drag it out to one side.
      </>
    );
  } else {
    verdict = (
      <>
        An ordinary point: leverage {fixed(h, 2)}, residual {fixed(t, 1)} standard errors, and the line is almost the
        same with or without it (slope {fixed(slope, 3)} against {fixed(without.slope, 3)}). Drag it far to the left
        or right, then up and down.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas
        ref={mainRef}
        className="block w-full cursor-grab touch-none active:cursor-grabbing"
        style={{ height: MAIN_HEIGHT }}
        aria-label="A scatter plot with one draggable rose point, the least-squares line fitted to every point, a dashed line fitted without the rose point, and optional bands around the line"
        onPointerDown={onPointer}
        onPointerMove={onPointer}
      />
      <canvas
        ref={residualRef}
        className="block w-full border-t border-white/5"
        style={{ height: RESIDUAL_HEIGHT }}
        aria-label="A residual plot: each point’s residual from the fitted line against its fitted value"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Data</span>
          <OptionGroup<PresetId>
            aria-label="Which dataset to show"
            value={presetId}
            onValueChange={pick}
            options={PRESET_IDS.map((id) => ({ value: id, label: PRESETS[id].label }))}
          />
          <ActionButton onClick={() => setSpecial(preset.special)} disabled={!moved}>
            Put the point back
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showMean} onPressedChange={setShowMean} tone="amber">
            95% confidence band for the line
          </ToggleButton>
          <ToggleButton pressed={showNew} onPressedChange={setShowNew} tone="amber">
            95% prediction band for a new point
          </ToggleButton>
          <ToggleButton pressed={showRobust} onPressedChange={setShowRobust}>
            Robust line
          </ToggleButton>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <DemoStat value={fixed(slope, 3)} label="slope with the point" tone="amber" />
          <DemoStat value={without ? fixed(without.slope, 3) : 'none'} label="slope without it" tone="teal" />
          <DemoStat value={fixed(h, 3)} label={`leverage h (average ${fixed(2 / n, 2)})`} tone="rose" />
          <DemoStat value={Number.isNaN(t) ? '—' : fixed(t, 2)} label="studentised residual" tone="rose" />
          <DemoStat value={cook === Infinity ? '∞' : fixed(cook, 2)} label="Cook’s distance" tone="rose" />
          <DemoStat value={diag ? fixed(diag.fit.r, 3) : '—'} label="correlation r" tone="amber" />
        </div>

        <DemoCallout tone={tone}>{verdict}</DemoCallout>

        <DemoNote>
          {preset.real
            ? 'Real data: one of the four sets Frank Anscombe published in 1973, until you move the rose point.'
            : 'Simulated data.'}{' '}
          Drag anywhere on the chart to move the rose point. Solid amber: the least-squares line through every point.
          Dashed teal: the line through the teal points alone. The halo round each point grows with its Cook’s
          distance. The darker band is the 95% confidence band for the height of the true line; the paler, dashed one
          is the 95% prediction band for a new observation. Both assume a straight-line model with evenly scattered
          errors, which the residual plot lets you check.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
