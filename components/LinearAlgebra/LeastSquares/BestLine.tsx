'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { CO2_ANNUAL } from '@/lib/linear-algebra/data/co2';
import { fitLine, lineErrors, lineThrough, type Line } from '@/lib/linear-algebra/fitting';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * Demo 1, "The best line". Points and a line the reader positions by its two handles. Each vertical
 * residual is drawn in red, and its square is drawn as an actual square, so the quantity being
 * minimised is a visible area. "Find the best" glides the line to the least-squares fit, after which
 * it stays locked to the fit while points are dragged, so an outlier's pull is seen live.
 *
 * The CO₂ option plots the Mauna Loa annual means in board units of one decade across and 20 ppm up,
 * so the squares are true squares on screen; the readouts convert back to years and ppm.
 */

type DatasetId = 'eight' | 'outlier' | 'co2';

const SMALL_VIEW = { xMin: -0.4, xMax: 10.4, yMin: -1.2, yMax: 8.2 };
const CO2_VIEW = { xMin: -0.5, xMax: 7.5, yMin: -0.5, yMax: 7.2 };

/** Board units for the CO₂ option: x = decades since 1955, y = (ppm − 300) / 20. */
const CO2_X0 = 1955;
const CO2_XS = 10;
const CO2_Y0 = 300;
const CO2_YS = 20;

const EIGHT: P[] = [
  { x: 1, y: 1.4 },
  { x: 2, y: 2.4 },
  { x: 3, y: 2.2 },
  { x: 4, y: 3.6 },
  { x: 5, y: 3.4 },
  { x: 6, y: 4.8 },
  { x: 7, y: 4.6 },
  { x: 8, y: 5.9 },
];
const WITH_OUTLIER: P[] = EIGHT.map((p, i) => (i === 6 ? { x: 7, y: 0.4 } : p));
const CO2_POINTS: P[] = CO2_ANNUAL.map(([year, ppm]) => ({ x: (year - CO2_X0) / CO2_XS, y: (ppm - CO2_Y0) / CO2_YS }));

const START_LINE: Record<'small' | 'co2', { L: P; R: P }> = {
  small: { L: { x: 1.5, y: 3.2 }, R: { x: 9, y: 4.2 } },
  co2: { L: { x: 1, y: 1.6 }, R: { x: 6.2, y: 4.6 } },
};

const DATASETS: { id: DatasetId; label: string }[] = [
  { id: 'eight', label: 'Eight points' },
  { id: 'outlier', label: 'With an outlier' },
  { id: 'co2', label: 'CO₂ at Mauna Loa' },
];

const isCo2 = (d: DatasetId) => d === 'co2';
const pointsFor = (d: DatasetId) => (d === 'co2' ? CO2_POINTS : d === 'outlier' ? WITH_OUTLIER : EIGHT);

function initialFor(d: DatasetId): Record<string, P> {
  const out: Record<string, P> = {};
  pointsFor(d).forEach((p, i) => (out[`p${i}`] = { ...p }));
  const line = START_LINE[isCo2(d) ? 'co2' : 'small'];
  out.L = { ...line.L };
  out.R = { ...line.R };
  return out;
}

const dataIds = (pts: Record<string, P>) => Object.keys(pts).filter((k) => k.startsWith('p'));
const snap = (x: number, step: number) => Math.round(x / step) * step;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const ANIMATION_SECONDS = 0.9;

/** Draw the squared residual of each point as a square beside its residual segment. */
function drawSquares(b: Board, xs: number[], ys: number[], line: Line, faint: boolean) {
  const { visible } = b;
  xs.forEach((x, i) => {
    const onLine = line.intercept + line.slope * x;
    const r = ys[i] - onLine;
    const side = Math.abs(r);
    if (side < 1e-9) return;
    // Squares open to the right unless that would leave the picture.
    const dir = x + side <= visible.xMax || x - side < visible.xMin ? 1 : -1;
    const lo = Math.min(onLine, ys[i]);
    const hi = Math.max(onLine, ys[i]);
    b.polygon(
      [
        { x, y: lo },
        { x: x + dir * side, y: lo },
        { x: x + dir * side, y: hi },
        { x, y: hi },
      ],
      { fill: faint ? 'rgba(248, 113, 113, 0.07)' : INK.errorSoft, colour: faint ? 'none' : 'rgba(248, 113, 113, 0.55)', width: 1 },
    );
  });
  xs.forEach((x, i) => {
    const onLine = line.intercept + line.slope * x;
    b.segment({ x, y: onLine }, { x, y: ys[i] }, { colour: INK.error, width: faint ? 1.2 : 2 });
  });
}

/** Tick labels in years and ppm for the CO₂ option. */
function drawCo2Axes(b: Board) {
  for (let year = 1960; year <= 2020; year += 10) {
    const x = (year - CO2_X0) / CO2_XS;
    b.segment({ x, y: 0 }, { x, y: -0.12 }, { colour: INK.axis, width: 1 });
    b.text({ x, y: 0 }, String(year), { colour: INK.dim, align: 'center', dy: 16 });
  }
  for (let ppm = 320; ppm <= 420; ppm += 20) {
    const y = (ppm - CO2_Y0) / CO2_YS;
    b.text({ x: 0, y }, String(ppm), { colour: INK.dim, align: 'right', dx: -6 });
  }
  b.text({ x: 0, y: 6.85 }, 'CO₂, ppm', { colour: INK.dim, dx: 4 });
}

export function BestLine() {
  const [dataset, setDataset] = useState<DatasetId>('eight');
  const [showBest, setShowBest] = useState(false);
  const [locked, setLocked] = useState(false);
  const [animating, setAnimating] = useState(false);
  const anim = useRef<{ t: number; from: { L: P; R: P }; to: { L: P; R: P } } | null>(null);
  const co2 = isCo2(dataset);
  const view = co2 ? CO2_VIEW : SMALL_VIEW;

  const { ref, points, setPoints, bind } = useBoard<string>({
    view,
    initial: initialFor('eight'),
    draggable: (id) => !animating && (id === 'L' || id === 'R' ? true : !co2),
    constrain: (id, p, all) => {
      const v = view;
      if (id === 'L' || id === 'R') {
        setLocked(false);
        const other = all[id === 'L' ? 'R' : 'L'];
        let x = clamp(snap(p.x, 0.05), v.xMin + 0.1, v.xMax - 0.1);
        // Keep the two handles apart, so they always define a line that is not vertical.
        if (Math.abs(x - other.x) < 0.5) x = other.x + (x >= other.x ? 0.5 : -0.5);
        return { x, y: clamp(snap(p.y, 0.05), v.yMin + 0.1, v.yMax - 0.1) };
      }
      return { x: clamp(snap(p.x, 0.1), 0, 10), y: clamp(snap(p.y, 0.1), -1, 8) };
    },
    draw: (b, pts) => {
      const ids = dataIds(pts);
      const xs = ids.map((k) => pts[k].x);
      const ys = ids.map((k) => pts[k].y);
      const yours = lineThrough(pts.L, pts.R);
      const best = fitLine(xs, ys);
      b.grid(1);
      if (co2) drawCo2Axes(b);
      else b.axes(1);
      if (yours) drawSquares(b, xs, ys, yours, co2);
      if (best && showBest) {
        b.line({ x: 0, y: best.intercept }, { x: 1, y: best.intercept + best.slope }, { colour: INK.projection, width: 1.5, dash: [7, 5] });
      }
      if (yours) {
        const isBest = best !== null && Math.abs(lineErrors(xs, ys, yours).sse - best.sse) <= 1e-6 * Math.max(1, best.sse);
        b.line(pts.L, pts.R, { colour: isBest ? INK.projection : INK.accent, width: 2.5 });
      }
      ids.forEach((k) => (co2 ? b.point(pts[k], INK.data, 2.6) : b.handle(pts[k], undefined, INK.data)));
      b.handle(pts.L, undefined, INK.handle);
      b.handle(pts.R, undefined, INK.handle);
    },
    deps: [dataset, showBest, co2, animating],
  });

  const ids = useMemo(() => dataIds(points), [points]);
  const xs = useMemo(() => ids.map((k) => points[k].x), [ids, points]);
  const ys = useMemo(() => ids.map((k) => points[k].y), [ids, points]);
  const best = useMemo(() => fitLine(xs, ys), [xs, ys]);
  const yours = lineThrough(points.L, points.R);
  const yourSse = yours ? lineErrors(xs, ys, yours).sse : null;

  const targetFor = (line: Line, pts: Record<string, P>) => ({
    L: { x: pts.L.x, y: line.intercept + line.slope * pts.L.x },
    R: { x: pts.R.x, y: line.intercept + line.slope * pts.R.x },
  });

  // While locked, the line follows the least-squares fit as points are dragged.
  useEffect(() => {
    if (!locked || animating || !best) return;
    const to = targetFor(best, points);
    if (Math.abs(to.L.y - points.L.y) + Math.abs(to.R.y - points.R.y) > 1e-12) setPoints((old) => ({ ...old, ...to }));
  }, [locked, animating, best, points, setPoints]);

  useAnimationLoop((dt) => {
    const a = anim.current;
    if (!a) return;
    a.t = Math.min(1, a.t + dt / ANIMATION_SECONDS);
    const k = ease(a.t);
    const mix = (p: P, q: P) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
    setPoints((old) => ({ ...old, L: mix(a.from.L, a.to.L), R: mix(a.from.R, a.to.R) }));
    if (a.t >= 1) {
      anim.current = null;
      setAnimating(false);
      setLocked(true);
    }
  }, animating);

  const findBest = () => {
    if (!best) return;
    anim.current = { t: 0, from: { L: points.L, R: points.R }, to: targetFor(best, points) };
    setAnimating(true);
  };

  const choose = (d: DatasetId) => {
    anim.current = null;
    setAnimating(false);
    setLocked(false);
    setDataset(d);
    setPoints(initialFor(d));
  };

  const reset = () => choose(dataset);

  // Readouts, in the units of the data.
  const ySc = co2 ? CO2_YS : 1;
  const slopeShown = (line: Line) => (co2 ? (line.slope * CO2_YS) / CO2_XS : line.slope);
  /** For CO₂, the line's value in 1959 (an intercept at year 0 would be meaningless). */
  const interceptShown = (line: Line) =>
    co2 ? CO2_Y0 + CO2_YS * (line.intercept + (line.slope * (1959 - CO2_X0)) / CO2_XS) : line.intercept;
  const sseShown = (s: number) => s * ySc * ySc;
  const digits = co2 ? 1 : 2;

  const isBest = best !== null && yourSse !== null && Math.abs(yourSse - best.sse) <= 1e-6 * Math.max(1, best.sse);
  const ratio = best && yourSse !== null && yourSse > 0 ? best.sse / yourSse : 1;

  let story: string;
  if (!best) story = 'There are no points to fit.';
  else if (!best.unique)
    story =
      'Every point has the same x, so the columns 1 and x of A are parallel. Every line through the middle of the points ties for the smallest total area: the best line is not unique.';
  else if (best.sse < 1e-12) story = 'The points lie exactly on a line, so the best line passes through all of them and the total area is zero.';
  else if (isBest)
    story = locked
      ? co2
        ? 'This is the least-squares line. The CO₂ points bend upwards, so a straight line runs above them in the middle years and below them at both ends: a straight line is the wrong shape here.'
        : 'This is the least-squares line: no other line has a smaller total red area. It stays locked to the fit now, so drag a point far from the others and watch how hard it pulls.'
      : 'This is the least-squares line: no other line has a smaller total red area.'
  else
    story = `Your line’s squares add up to ${fmt(sseShown(yourSse ?? 0), digits)}, ${fmt(1 / ratio, 2)} times the smallest possible total. Drag the indigo handles to shrink the red area, or press Find the best.`;

  const unitsSse = co2 ? ' ppm²' : '';

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none outline-none sm:h-[420px]"
        aria-label="Data points, a line positioned by two indigo handles, the vertical residual from each point to the line in red and its square drawn as a red square. Drag the handles to move the line, or drag a point."
      />
      <DemoControls>
        <OptionGroup aria-label="Choose the data" options={DATASETS.map((d) => ({ value: d.id, label: d.label }))} value={dataset} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={findBest} disabled={animating || !best || isBest}>
            Find the best
          </ActionButton>
          <ToggleButton pressed={showBest} onPressedChange={setShowBest}>
            Show the best line
          </ToggleButton>
          <ToggleButton pressed={locked} onPressedChange={setLocked} disabled={animating || !best}>
            Lock to the best fit
          </ToggleButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label={co2 ? 'your slope, ppm per year' : 'your slope'} value={yours ? fmt(slopeShown(yours), co2 ? 3 : 2) : '—'} />
          <DemoStat label={co2 ? 'your line in 1959, ppm' : 'your intercept'} value={yours ? fmt(interceptShown(yours), digits) : '—'} />
          <DemoStat label={`your total area (SSE)${unitsSse}`} value={yourSse === null ? '—' : fmt(sseShown(yourSse), digits)} tone="rose" />
          <DemoStat label={`smallest possible SSE${unitsSse}`} value={best ? fmt(sseShown(best.sse), digits) : '—'} tone="emerald" />
          <DemoStat label={co2 ? 'best slope, ppm per year' : 'best slope'} value={best ? fmt(slopeShown(best), co2 ? 3 : 2) : '—'} tone="emerald" />
          <DemoStat label={co2 ? 'best line in 1959, ppm' : 'best intercept'} value={best ? fmt(interceptShown(best), digits) : '—'} tone="emerald" />
          <DemoStat label="R² of the best line" value={best && best.r2 !== null ? fmt(best.r2, 4) : '—'} tone="emerald" />
          <DemoStat label="points" value={String(xs.length)} />
        </div>
        <div className="space-y-1" aria-hidden>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <span className="w-24 shrink-0">your total area</span>
            <div className="h-2.5 flex-1 rounded bg-slate-800">
              <div className="h-2.5 rounded" style={{ width: '100%', background: INK.error, opacity: 0.8 }} />
            </div>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <span className="w-24 shrink-0">smallest possible</span>
            <div className="h-2.5 flex-1 rounded bg-slate-800">
              <div className="h-2.5 rounded" style={{ width: `${clamp(ratio, 0, 1) * 100}%`, background: INK.projection }} />
            </div>
          </div>
        </div>
        <DemoCallout tone={best && !best.unique ? 'amber' : undefined}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.accent}>your line</Key>
          <Key colour={INK.error}>residuals and their squares</Key>
          <Key colour={INK.projection}>the least-squares line</Key>
          <Key colour={INK.data}>data</Key>
        </Legend>
        <DemoNote>
          Drag the indigo handles to move the line{co2 ? '' : ', and drag any point'}. Each residual is measured straight up or down, from the line to the point, and
          its square is drawn as a real square, so “least squares” means the smallest total red area.{' '}
          {co2
            ? 'CO₂ data: NOAA Global Monitoring Laboratory, annual means at Mauna Loa, 1959–2025. Here one square across is a decade and one square up is 20 ppm.'
            : 'With the canvas focused, the arrow keys move the last handle you dragged, and Space picks the next one.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
