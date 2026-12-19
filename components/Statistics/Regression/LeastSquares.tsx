'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { fitLine, mean, median } from '@/lib/statistics/describe';
import { mulberry32, normal, uniform } from '@/lib/statistics/random';
import { bestLine, lineLoss, totalSquares, type Criterion, type Line } from '@/lib/statistics/regression';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useAnimationLoop, useCanvas, type Plot } from '../shared/canvas';
import { clamp, fixed, strokeLine, yInv } from './shared';

/**
 * A scatter of draggable points and a line the reader steers by two handles.
 * Every point's miss is drawn with the square built on it; the total area is
 * the number least squares makes as small as possible. Beside it, the same
 * total for every possible line, as a map over slope and intercept with the
 * current line as a dot.
 */

const MAIN_HEIGHT = 400;
const BOWL_HEIGHT = 300;
const RANGE: [number, number] = [0, 10];
const SLOPES: [number, number] = [-1.5, 2.5];
const INTERCEPTS: [number, number] = [-10, 16];
const GRID = 44;
const MIN_POINTS = 3;
const MAX_POINTS = 40;
const BOWL_MARGIN = { left: 46, right: 14, top: 26, bottom: 38 };

interface Pt {
  x: number;
  y: number;
}

const CRITERIA: Record<Criterion, { short: string; total: string; unit: string }> = {
  vertical: { short: 'Vertical squares', total: 'sum of squared vertical misses', unit: 'squares' },
  horizontal: { short: 'Horizontal squares', total: 'sum of squared horizontal misses', unit: 'squares' },
  absolute: { short: 'Vertical distances', total: 'sum of vertical distances', unit: 'distances' },
};

function makePoints(seed: number): Pt[] {
  const rng = mulberry32(seed);
  return Array.from({ length: 12 }, () => {
    const x = uniform(rng, 0.8, 9.2);
    const y = clamp(1.6 + 0.68 * x + normal(rng, 0, 1.3), 0.4, 9.6);
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  });
}

const START_LINE: Line = { slope: 0.3, intercept: 3.8 };

/** A square plot, so that a square in the data is a square on the screen. */
function squarePlot(width: number, height: number): Plot {
  const side = Math.max(60, Math.min(width - 56, height - 46));
  const left = Math.max(40, (width - side) / 2 + 12);
  return makePlot(width, height, RANGE, RANGE, { left, right: width - left - side, top: 10, bottom: height - 10 - side });
}

function bowlPlot(width: number, height: number): Plot {
  return makePlot(width, height, SLOPES, INTERCEPTS, BOWL_MARGIN);
}

/** Where to put the two handles so that both sit on the visible part of the line. */
function handlesFor(line: Line): [number, number] {
  let lo = 0.6;
  let hi = 9.4;
  if (Math.abs(line.slope) > 1e-6) {
    const a = (0.6 - line.intercept) / line.slope;
    const b = (9.4 - line.intercept) / line.slope;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  if (!(hi - lo > 0.8)) return [1.5, 8.5];
  return [lo + 0.12 * (hi - lo), hi - 0.12 * (hi - lo)];
}

type Drag =
  | { kind: 'handle'; which: 0 | 1 }
  | { kind: 'point'; index: number; startX: number; startY: number; moved: boolean; fresh: boolean };

export function LeastSquares() {
  const [seed, setSeed] = useState(4);
  const [points, setPoints] = useState<Pt[]>(() => makePoints(4));
  const [line, setLine] = useState<Line>(START_LINE);
  const [handles, setHandles] = useState<[number, number]>(() => handlesFor(START_LINE));
  const [criterion, setCriterion] = useState<Criterion>('vertical');
  const [revealed, setRevealed] = useState(false);
  const [animating, setAnimating] = useState(false);

  const drag = useRef<Drag | null>(null);
  const anim = useRef<{ from: Line; to: Line; t: number } | null>(null);

  const xs = useMemo(() => points.map((p) => p.x), [points]);
  const ys = useMemo(() => points.map((p) => p.y), [points]);
  const fit = useMemo(() => fitLine(xs, ys), [xs, ys]);
  const target = useMemo(() => bestLine(xs, ys, criterion), [xs, ys, criterion]);
  const targetOk = Number.isFinite(target.slope) && Number.isFinite(target.intercept);

  const loss = lineLoss(xs, ys, line, criterion);
  const least = targetOk ? lineLoss(xs, ys, target, criterion) : NaN;
  /** The total for the best line that ignores the other variable: flat at ȳ, upright at x̄, or flat at the median. */
  const reference = useMemo(() => {
    if (criterion === 'horizontal') return totalSquares(xs);
    if (criterion === 'vertical') return totalSquares(ys);
    const m = median(ys);
    return ys.reduce((a, y) => a + Math.abs(y - m), 0);
  }, [xs, ys, criterion]);

  const shownHandles = animating ? handlesFor(line) : handles;

  useAnimationLoop((dt) => {
    const a = anim.current;
    if (!a) {
      setAnimating(false);
      return;
    }
    a.t = Math.min(1, a.t + dt / 0.9);
    const e = a.t * a.t * (3 - 2 * a.t);
    const next = {
      slope: a.from.slope + (a.to.slope - a.from.slope) * e,
      intercept: a.from.intercept + (a.to.intercept - a.from.intercept) * e,
    };
    setLine(next);
    if (a.t >= 1) {
      anim.current = null;
      setHandles(handlesFor(a.to));
      setAnimating(false);
    }
  }, animating);

  const moveTo = (to: Line) => {
    anim.current = { from: line, to, t: 0 };
    setAnimating(true);
  };

  const stopAnimation = () => {
    if (!anim.current) return;
    anim.current = null;
    setHandles(handlesFor(line));
    setAnimating(false);
  };

  // --- the scatter ----------------------------------------------------------

  const mainRef = useCanvas(
    (ctx, w, h) => {
      const plot = squarePlot(w, h);
      const scale = plot.width / (RANGE[1] - RANGE[0]);
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], [0, 2, 4, 6, 8, 10], { xLabel: 'x', yLabel: 'y' });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();

      // the totals, to the same scale, in the bottom right corner
      const right = plot.left + plot.width;
      const bottom = plot.top + plot.height;
      if (criterion === 'absolute') {
        const bar = (value: number, y: number, colour: string, fill: string | null) => {
          const len = Math.min(plot.width - 8, value * scale);
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fillRect(right - 4 - len, y - 4, len, 8);
          }
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1.5;
          ctx.setLineDash(fill ? [] : [5, 4]);
          ctx.strokeRect(right - 4 - len, y - 4, len, 8);
          ctx.setLineDash([]);
        };
        bar(reference, bottom - 12, INK.muted, null);
        if (Number.isFinite(loss)) bar(loss, bottom - 26, INK.estimate, INK.estimateSoft);
      } else {
        const square = (value: number, colour: string, fill: string | null) => {
          const side = Math.min(plot.width - 8, Math.sqrt(value) * scale);
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fillRect(right - 4 - side, bottom - 4 - side, side, side);
          }
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1.5;
          ctx.setLineDash(fill ? [] : [5, 4]);
          ctx.strokeRect(right - 4 - side, bottom - 4 - side, side, side);
          ctx.setLineDash([]);
        };
        if (Number.isFinite(loss)) square(loss, INK.estimate, 'rgba(251, 191, 36, 0.13)');
        square(reference, INK.muted, null);
      }

      // each point's miss, and the square built on it
      const usable = criterion !== 'horizontal' || Math.abs(line.slope) > 1e-6;
      if (usable) {
        for (const p of points) {
          const px = plot.x(p.x);
          const py = plot.y(p.y);
          ctx.strokeStyle = INK.estimate;
          ctx.lineWidth = 1.5;
          if (criterion === 'horizontal') {
            const lx = plot.x((p.y - line.intercept) / line.slope);
            const side = lx - px;
            const up = py - Math.abs(side) < plot.top + 2 ? 1 : -1;
            ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
            ctx.fillRect(px, py, side, up * Math.abs(side));
            ctx.globalAlpha = 0.45;
            ctx.strokeRect(px, py, side, up * Math.abs(side));
            ctx.globalAlpha = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(lx, py);
            ctx.stroke();
          } else {
            const ly = plot.y(line.intercept + line.slope * p.x);
            const side = ly - py;
            if (criterion === 'vertical') {
              const dir = px + Math.abs(side) > right - 2 ? -1 : 1;
              ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
              ctx.fillRect(px, py, dir * Math.abs(side), side);
              ctx.globalAlpha = 0.45;
              ctx.strokeRect(px, py, dir * Math.abs(side), side);
              ctx.globalAlpha = 1;
            }
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px, ly);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      // the line and its handles
      strokeLine(ctx, plot, line, RANGE, INK.estimate, 2.5);
      for (const hx of shownHandles) {
        const px = plot.x(hx);
        const py = plot.y(line.intercept + line.slope * hx);
        disc(ctx, px, py, 9, INK.background);
        disc(ctx, px, py, 7, INK.estimate);
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // the centre of the cloud
      const cx = plot.x(mean(xs));
      const cy = plot.y(mean(ys));
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy);
      ctx.lineTo(cx + 6, cy);
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx, cy + 6);
      ctx.stroke();

      for (const p of points) {
        disc(ctx, plot.x(p.x), plot.y(p.y), 6, INK.background);
        disc(ctx, plot.x(p.x), plot.y(p.y), 5, INK.data);
      }

      const tag = criterion === 'absolute' ? 'total distance' : 'total area';
      label(ctx, `${tag} ${Number.isFinite(loss) ? fixed(loss, 1) : '∞'}`, right - 8, plot.top + 12, INK.estimate, 'right');
    },
    [points, line, criterion, loss, reference, shownHandles[0], shownHandles[1], xs, ys],
  );

  // --- the bowl -------------------------------------------------------------

  const surface = useMemo(() => {
    const values = new Float64Array(GRID * GRID);
    let lo = Infinity;
    let hi = 0;
    for (let j = 0; j < GRID; j++) {
      const intercept = INTERCEPTS[0] + ((j + 0.5) / GRID) * (INTERCEPTS[1] - INTERCEPTS[0]);
      for (let i = 0; i < GRID; i++) {
        const slope = SLOPES[0] + ((i + 0.5) / GRID) * (SLOPES[1] - SLOPES[0]);
        const v = lineLoss(xs, ys, { slope, intercept }, criterion);
        values[j * GRID + i] = v;
        if (Number.isFinite(v)) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
    }
    return { values, lo, hi };
  }, [xs, ys, criterion]);

  const bowlRef = useCanvas(
    (ctx, w, h) => {
      const plot = bowlPlot(w, h);
      const cw = plot.width / GRID;
      const ch = plot.height / GRID;
      const span = Math.max(1e-9, surface.hi - surface.lo);
      const BANDS = 14;
      for (let j = 0; j < GRID; j++) {
        for (let i = 0; i < GRID; i++) {
          const v = surface.values[j * GRID + i];
          const u = Number.isFinite(v) ? Math.pow(Math.min(1, (v - surface.lo) / span), 0.3) : 1;
          const band = Math.min(BANDS - 1, Math.floor(u * BANDS));
          const depth = 1 - band / (BANDS - 1);
          const alpha = 0.06 + 0.8 * Math.pow(depth, 1.4) - (band % 2 ? 0.05 : 0);
          ctx.fillStyle = `rgba(129, 140, 248, ${Math.max(0.03, alpha).toFixed(3)})`;
          ctx.fillRect(plot.left + i * cw, plot.top + plot.height - (j + 1) * ch, cw + 0.6, ch + 0.6);
        }
      }
      drawAxes(ctx, plot, [-1, 0, 1, 2], [-10, -5, 0, 5, 10, 15], { xLabel: 'slope', yLabel: 'intercept' });
      label(ctx, `${CRITERIA[criterion].total}, for every line`, plot.left, 12, INK.dim);

      const px = clamp(plot.x(line.slope), plot.left, plot.left + plot.width);
      const py = clamp(plot.y(line.intercept), plot.top, plot.top + plot.height);
      const off = px !== plot.x(line.slope) || py !== plot.y(line.intercept);
      disc(ctx, px, py, 8, INK.background);
      disc(ctx, px, py, 6, INK.estimate);
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, 2 * Math.PI);
      ctx.stroke();
      const leftSide = px > plot.left + plot.width * 0.6;
      label(ctx, off ? 'your line (off the map)' : 'your line', px + (leftSide ? -13 : 13), py, INK.estimate, leftSide ? 'right' : 'left');
    },
    [surface, line, criterion],
  );

  // --- pointer handling -----------------------------------------------------

  const toData = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const plot = squarePlot(e.currentTarget.clientWidth, MAIN_HEIGHT);
    return { plot, px, py, x: plot.xInv(px), y: yInv(plot, py, RANGE) };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    stopAnimation();
    const { plot, px, py, x, y } = toData(e);
    const hs = animating ? handlesFor(line) : handles;
    let grabbed: Drag | null = null;
    for (const which of [0, 1] as const) {
      const d = Math.hypot(plot.x(hs[which]) - px, plot.y(line.intercept + line.slope * hs[which]) - py);
      if (d < 20 && !grabbed) grabbed = { kind: 'handle', which };
    }
    if (!grabbed) {
      let bestD = 16;
      for (let index = 0; index < points.length; index++) {
        const d = Math.hypot(plot.x(points[index].x) - px, plot.y(points[index].y) - py);
        if (d < bestD) {
          bestD = d;
          grabbed = { kind: 'point', index, startX: px, startY: py, moved: false, fresh: false };
        }
      }
    }
    if (!grabbed) {
      const inside = x >= RANGE[0] && x <= RANGE[1] && y >= RANGE[0] && y <= RANGE[1];
      if (!inside || points.length >= MAX_POINTS) return;
      const next = [...points, { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }];
      setPoints(next);
      grabbed = { kind: 'point', index: next.length - 1, startX: px, startY: py, moved: false, fresh: true };
    }
    drag.current = grabbed;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const { px, py, x, y } = toData(e);
    const cx = clamp(x, RANGE[0], RANGE[1]);
    const cy = clamp(y, RANGE[0], RANGE[1]);
    if (d.kind === 'handle') {
      const otherX = handles[1 - d.which];
      const otherY = line.intercept + line.slope * otherX;
      // keep the handles apart, so the line cannot stand upright
      const hx = d.which === 0 ? Math.min(cx, otherX - 1) : Math.max(cx, otherX + 1);
      const slope = (cy - otherY) / (hx - otherX);
      setLine({ slope, intercept: otherY - slope * otherX });
      setHandles(d.which === 0 ? [hx, otherX] : [otherX, hx]);
      return;
    }
    if (!d.moved && Math.hypot(px - d.startX, py - d.startY) < 4) return;
    d.moved = true;
    const moved = { x: Math.round(cx * 100) / 100, y: Math.round(cy * 100) / 100 };
    setPoints((prev) => prev.map((p, i) => (i === d.index ? moved : p)));
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.kind !== 'point' || d.moved || d.fresh || points.length <= MIN_POINTS) return;
    // a tap on a point, without dragging, removes it
    setPoints(points.filter((_, i) => i !== d.index));
  };

  const onBowl = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointerdown') {
      stopAnimation();
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
      return;
    }
    const [px, py] = pointerPos(e);
    const plot = bowlPlot(e.currentTarget.clientWidth, BOWL_HEIGHT);
    const next = {
      slope: clamp(plot.xInv(px), SLOPES[0], SLOPES[1]),
      intercept: clamp(yInv(plot, py, INTERCEPTS), INTERCEPTS[0], INTERCEPTS[1]),
    };
    setLine(next);
    setHandles(handlesFor(next));
  };

  // --- actions --------------------------------------------------------------

  const snap = () => {
    if (!targetOk) return;
    setRevealed(true);
    moveTo(target);
  };

  const flat = () => moveTo({ slope: 0, intercept: criterion === 'absolute' ? median(ys) : mean(ys) });

  const newPoints = () => {
    stopAnimation();
    setSeed(seed + 1);
    setPoints(makePoints(seed + 1));
    setLine(START_LINE);
    setHandles(handlesFor(START_LINE));
    setRevealed(false);
  };

  const addOutlier = () => {
    if (points.length >= MAX_POINTS) return;
    setPoints([...points, { x: 9.3, y: 0.7 }]);
  };

  const pickCriterion = (c: Criterion) => {
    stopAnimation();
    setCriterion(c);
    setRevealed(false);
  };

  const removed = 1 - loss / reference;
  const atBottom = revealed && Number.isFinite(least) && loss - least < 0.005 * Math.max(1, least);
  const lossText = Number.isFinite(loss) ? fixed(loss, 2) : '∞';

  return (
    <DemoFrame>
      <div className="flex flex-col lg:flex-row">
        <canvas
          ref={mainRef}
          className="block w-full min-w-0 cursor-grab touch-none active:cursor-grabbing lg:flex-1"
          style={{ height: MAIN_HEIGHT }}
          aria-label="A scatter plot of draggable points with a line through them. From each point a segment runs to the line, with a square built on it; a larger square in the corner shows the total area"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => (drag.current = null)}
        />
        <canvas
          ref={bowlRef}
          className="block w-full cursor-crosshair touch-pinch-zoom border-t border-white/5 lg:w-[340px] lg:border-l lg:border-t-0"
          style={{ height: BOWL_HEIGHT }}
          aria-label="A map of the total for every possible line, by slope and intercept, with a dot for the current line. The map is a single valley with one lowest point"
          onPointerDown={onBowl}
          onPointerMove={onBowl}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Make small the</span>
          <OptionGroup<Criterion>
            aria-label="What the line should make small"
            value={criterion}
            onValueChange={pickCriterion}
            options={(Object.keys(CRITERIA) as Criterion[]).map((c) => ({ value: c, label: CRITERIA[c].short }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={snap} disabled={!targetOk || animating}>
            {criterion === 'absolute' ? 'Snap to least distance' : 'Snap to least squares'}
          </ActionButton>
          <ActionButton onClick={flat} disabled={animating || criterion === 'horizontal'}>
            Flat line at the {criterion === 'absolute' ? 'median' : 'mean'} of y
          </ActionButton>
          <ActionButton onClick={addOutlier} disabled={points.length >= MAX_POINTS}>
            Add an outlier
          </ActionButton>
          <ActionButton onClick={newPoints}>New points</ActionButton>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <DemoStat value={lossText} label={CRITERIA[criterion].total} tone="amber" />
          <DemoStat
            value={revealed ? fixed(least, 2) : '?'}
            label={revealed ? 'the smallest any line can reach' : 'the smallest possible: press Snap'}
            tone="emerald"
          />
          <DemoStat value={fixed(line.slope, 3)} label="slope of your line" tone="amber" />
          <DemoStat value={fixed(line.intercept, 2)} label="intercept of your line" tone="amber" />
          <DemoStat value={fixed(fit.r, 3)} label="correlation r of the points" tone="teal" />
          <DemoStat value={fixed(fit.rSquared, 3)} label="r²" tone="teal" />
        </div>

        <DemoCallout tone={atBottom ? 'emerald' : 'amber'}>
          {criterion === 'vertical' ? (
            <>
              Around the flat line at ȳ the squares total {fixed(reference, 1)} (the dashed square). Around your line
              they total {lossText}.{' '}
              {removed >= 0
                ? `Your line removes ${fixed(100 * removed, 0)}% of them.`
                : 'That is more than the flat line leaves, so your line is doing worse than ignoring x altogether.'}{' '}
              {revealed
                ? `The least-squares line removes ${fixed(100 * fit.rSquared, 0)}%, and that fraction is r² = ${fixed(fit.rSquared, 3)}: the share of the variance of y that the line accounts for. No line can do better.`
                : 'Steer the dot to the bottom of the valley on the map, then press Snap to see how close you came.'}
            </>
          ) : criterion === 'horizontal' ? (
            <>
              Now each miss is measured sideways, as it would be if you were predicting x from y. The squares total{' '}
              {lossText}, against {fixed(reference, 1)} for an upright line at x̄ (the dashed square). The best line
              for this purpose is steeper than the one for predicting y from x
              {revealed ? `: slope ${fixed(target.slope, 3)} against ${fixed(fit.slope, 3)}` : ''}. Both pass through
              the cross at (x̄, ȳ), and they coincide only when the points lie exactly on a line.
            </>
          ) : (
            <>
              Now each miss counts in proportion to its length, not its square: the distances total {lossText},
              against {fixed(reference, 1)} for a flat line at the median of y (the dashed bar). A point twice as far
              off pulls only twice as hard, where a square would make it pull four times as hard. Add an outlier and
              compare how far this line and the least-squares line each move.
              {revealed ? ` Here the least-distance slope is ${fixed(target.slope, 3)}; least squares gives ${fixed(fit.slope, 3)}.` : ''}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Teal discs: the data. Drag one to move it, tap an empty spot to add a point, tap a point without dragging
          to remove it. Amber: your line, its two handles, each point’s miss and the square built on it; the filled
          amber square in the corner has the total area, drawn to the same scale. The white cross is the centre of the
          cloud, (x̄, ȳ). On the map, each position is one line and brighter means a smaller total; drag the dot there
          to steer by slope and intercept directly (with a mouse; on a touch screen, tap).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
