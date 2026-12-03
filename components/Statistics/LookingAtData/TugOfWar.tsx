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
import { SUMMARIES, TRIM, boxPlot, influenceCurve, type SummaryId } from '@/lib/statistics/exploring';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  type Plot,
} from '../shared/canvas';
import { count, fixed, niceTicks } from './shared';

/**
 * Draggable points on a beam. The mean is the point where the beam balances,
 * so one far-away point drags it without limit; the median and the trimmed
 * mean only care about the order of the points. Underneath, a box plot and
 * the "influence curve" of each statistic: its value as a function of where
 * the highlighted point is put.
 */

const BEAM_HEIGHT = 262;
const LOWER_HEIGHT = 330;
const LO = 0;
const HI = 100;
const MARGIN_X = { left: 48, right: 30 };
const BEAM_Y = 128;
const RADIUS = 7;
const MIN_POINTS = 3;
const MAX_POINTS = 30;
const MAX_TILT = (7 * Math.PI) / 180;

/** Classical statistics in amber, quartile-based ones in fuchsia, trimmed and MAD in blue. */
const COLOUR = { classical: INK.estimate, quartile: '#e879f9', robust: '#60a5fa' };

type PresetId = 'symmetric' | 'skewed' | 'bar';
type Support = 'mean' | 'median';
type Family = 'centre' | 'spread';

const PRESETS: Record<PresetId, { label: string; points: number[]; selected: number }> = {
  symmetric: {
    label: 'Symmetric',
    points: [22, 30, 35, 39, 43, 46, 48, 50, 52, 54, 57, 61, 65, 70, 78],
    selected: 14,
  },
  skewed: {
    label: 'Skewed',
    points: [8, 10, 12, 13, 15, 17, 19, 22, 25, 29, 34, 41, 50, 63, 82],
    selected: 14,
  },
  bar: {
    label: 'A billionaire walks into the bar',
    points: [24, 27, 29, 31, 33, 35, 37, 38, 40, 42, 45, 48, 52, 57, 1000000],
    selected: 14,
  },
};

const CURVES: Record<Family, { id: SummaryId; name: string; colour: string }[]> = {
  centre: [
    { id: 'mean', name: 'mean', colour: COLOUR.classical },
    { id: 'median', name: 'median', colour: COLOUR.quartile },
    { id: 'trimmed', name: 'trimmed mean', colour: COLOUR.robust },
  ],
  spread: [
    { id: 'sd', name: 'standard deviation', colour: COLOUR.classical },
    { id: 'iqr', name: 'interquartile range', colour: COLOUR.quartile },
    { id: 'mad', name: 'MAD', colour: COLOUR.robust },
  ],
};

function xPlot(width: number, height: number): Plot {
  return makePlot(width, height, [LO, HI], [0, 1], { ...MARGIN_X, top: 0, bottom: 0 });
}

interface Placed {
  index: number;
  px: number;
  py: number;
  off: boolean;
}

/** Where each point is drawn on the level beam: stacked where they would overlap, pinned at the edge if off the scale. */
function place(points: readonly number[], plot: Plot): Placed[] {
  const order = points.map((_, i) => i).sort((a, b) => points[a] - points[b]);
  const lastAtLevel: number[] = [];
  return order.map((index) => {
    const off = points[index] > HI;
    const px = off ? plot.left + plot.width + 16 : plot.x(points[index]);
    let level = 0;
    while (level < lastAtLevel.length && px - lastAtLevel[level] < 2 * RADIUS - 1) level++;
    lastAtLevel[level] = px;
    return { index, px, py: BEAM_Y - RADIUS - 2 - level * (2 * RADIUS - 1), off };
  });
}

function big(v: number): string {
  return Math.abs(v) >= 1000 ? count(v) : fixed(v, 1);
}

export function TugOfWar() {
  const [points, setPoints] = useState<number[]>(PRESETS.skewed.points);
  const [selected, setSelected] = useState(PRESETS.skewed.selected);
  const [support, setSupport] = useState<Support>('mean');
  const [family, setFamily] = useState<Family>('centre');
  const [tilt, setTilt] = useState(0);

  const drag = useRef<{ index: number; startX: number; moved: boolean; fresh: boolean } | null>(null);

  const stats = useMemo(() => {
    const out = {} as Record<SummaryId, number>;
    (Object.keys(SUMMARIES) as SummaryId[]).forEach((k) => (out[k] = SUMMARIES[k](points)));
    return out;
  }, [points]);
  const box = useMemo(() => boxPlot(points), [points]);
  const sel = Math.min(selected, points.length - 1);

  // Resting on the median, the beam tips towards the mean: the turning force is n × (mean − median).
  const targetTilt =
    support === 'mean' ? 0 : Math.max(-MAX_TILT, Math.min(MAX_TILT, ((stats.mean - stats.median) * 0.7 * Math.PI) / 180));
  useAnimationLoop((dt) => {
    setTilt((t) => {
      const next = t + (targetTilt - t) * Math.min(1, dt * 7);
      return Math.abs(targetTilt - next) < 0.0005 ? targetTilt : next;
    });
  }, tilt !== targetTilt);

  const supportValue = stats[support];
  const supportOff = supportValue > HI;

  const beamRef = useCanvas(
    (ctx, w, h) => {
      const plot = xPlot(w, h);
      const right = plot.left + plot.width;
      const clampX = (v: number) => (v > HI ? right + 16 : v < LO ? plot.left : plot.x(v));
      const fulcrumX = clampX(supportValue);

      // the three centres, as flags above the beam
      const flags = [
        { v: stats.mean, name: 'mean', colour: COLOUR.classical, y: 16 },
        { v: stats.median, name: 'median', colour: COLOUR.quartile, y: 34 },
        { v: stats.trimmed, name: `${Math.round(TRIM * 100)}% trimmed mean`, colour: COLOUR.robust, y: 52 },
      ];
      for (const f of flags) {
        const px = clampX(f.v);
        ctx.strokeStyle = f.colour;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(px, f.y + 6);
        ctx.lineTo(px, BEAM_Y + 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        const rightSide = px > plot.left + plot.width * 0.62;
        const text = `${f.name} ${big(f.v)}${f.v > HI ? ' »' : ''}`;
        label(ctx, text, px + (rightSide ? -6 : 6), f.y, f.colour, rightSide ? 'right' : 'left');
        disc(ctx, px, f.y, 3, f.colour);
      }

      // the beam and the points, tilted about the support
      const placed = place(points, plot);
      ctx.save();
      ctx.translate(fulcrumX, BEAM_Y);
      ctx.rotate(tilt);
      ctx.translate(-fulcrumX, -BEAM_Y);
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(plot.left - 14, BEAM_Y);
      ctx.lineTo(right + 26, BEAM_Y);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = INK.axis;
      for (let t = LO; t <= HI; t += 10) {
        ctx.beginPath();
        ctx.moveTo(plot.x(t), BEAM_Y + 2);
        ctx.lineTo(plot.x(t), BEAM_Y + 7);
        ctx.stroke();
      }
      const flagged = new Set(box.outliers);
      for (const p of placed) {
        const isSel = p.index === sel;
        disc(ctx, p.px, p.py, RADIUS, isSel ? INK.data : 'rgba(45, 212, 191, 0.55)');
        ctx.lineWidth = isSel ? 2.5 : 1.5;
        ctx.strokeStyle = isSel ? INK.truth : flagged.has(p.index) ? INK.bad : INK.data;
        ctx.beginPath();
        ctx.arc(p.px, p.py, RADIUS, 0, 2 * Math.PI);
        ctx.stroke();
        if (p.off) label(ctx, `${count(points[p.index])} »`, p.px - RADIUS - 6, p.py - 1, INK.data, 'right');
      }
      ctx.restore();

      // the support
      const supportColour = support === 'mean' ? COLOUR.classical : COLOUR.quartile;
      ctx.fillStyle = supportColour;
      ctx.beginPath();
      ctx.moveTo(fulcrumX, BEAM_Y + 3);
      ctx.lineTo(fulcrumX - 13, BEAM_Y + 27);
      ctx.lineTo(fulcrumX + 13, BEAM_Y + 27);
      ctx.closePath();
      ctx.fill();
      const verdict =
        support === 'mean'
          ? 'balances at the mean'
          : Math.abs(stats.mean - stats.median) < 0.05
            ? 'balances: the mean is here too'
            : `tips to the ${stats.mean > stats.median ? 'right' : 'left'}`;
      const verdictRight = fulcrumX > plot.left + plot.width * 0.62;
      label(ctx, verdict, fulcrumX + (verdictRight ? -18 : 18), BEAM_Y + 22, supportColour, verdictRight ? 'right' : 'left');

      // the three spreads, as brackets
      const bracket = (a: number, b: number, y: number, colour: string, text: string, dash: number[] = []) => {
        const x0 = clampX(a);
        const x1 = clampX(b);
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(x0, y - 5);
        ctx.lineTo(x0, y + 5);
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.moveTo(x1, y - 5);
        ctx.lineTo(x1, y + 5);
        ctx.stroke();
        ctx.setLineDash([]);
        const roomRight = right + 24 - x1;
        if (roomRight > 150) label(ctx, text, x1 + 8, y, colour);
        else label(ctx, text, Math.max(plot.left, x0), y - 12, colour);
      };
      bracket(stats.mean - stats.sd, stats.mean + stats.sd, 186, COLOUR.classical, `mean ± sd: sd = ${big(stats.sd)}`);
      bracket(box.q1, box.q3, 216, COLOUR.quartile, `middle half: IQR = ${big(stats.iqr)}`);
      bracket(stats.median - stats.mad, stats.median + stats.mad, 246, COLOUR.robust, `median ± MAD: MAD = ${big(stats.mad)}`, [5, 3]);
    },
    [points, stats, box, sel, tilt, support, supportValue],
  );

  // --- the box plot and the influence curves --------------------------------

  const curves = useMemo(() => {
    const positions = Array.from({ length: 201 }, (_, i) => LO + ((HI - LO) * i) / 200);
    return CURVES[family].map((c) => ({ ...c, pts: influenceCurve(points, sel, positions, c.id) }));
  }, [points, sel, family]);

  const lowerRef = useCanvas(
    (ctx, w, h) => {
      const xp = xPlot(w, h);
      const right = xp.left + xp.width;
      const clampX = (v: number) => (v > HI ? right + 16 : v < LO ? xp.left - 10 : xp.x(v));

      // box plot
      const by = 40;
      const half = 14;
      label(ctx, 'box plot', xp.left, 12, INK.dim);
      ctx.strokeStyle = INK.data;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(clampX(box.whiskerLow), by);
      ctx.lineTo(clampX(box.q1), by);
      ctx.moveTo(clampX(box.q3), by);
      ctx.lineTo(clampX(box.whiskerHigh), by);
      ctx.moveTo(clampX(box.whiskerLow), by - 7);
      ctx.lineTo(clampX(box.whiskerLow), by + 7);
      ctx.moveTo(clampX(box.whiskerHigh), by - 7);
      ctx.lineTo(clampX(box.whiskerHigh), by + 7);
      ctx.stroke();
      ctx.fillStyle = INK.dataSoft;
      ctx.fillRect(clampX(box.q1), by - half, clampX(box.q3) - clampX(box.q1), 2 * half);
      ctx.strokeRect(clampX(box.q1), by - half, clampX(box.q3) - clampX(box.q1), 2 * half);
      ctx.strokeStyle = COLOUR.quartile;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(clampX(box.median), by - half);
      ctx.lineTo(clampX(box.median), by + half);
      ctx.stroke();
      // fences
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      for (const f of [box.lowerFence, box.upperFence]) {
        if (f < LO || f > HI) continue;
        ctx.beginPath();
        ctx.moveTo(xp.x(f), by - half - 6);
        ctx.lineTo(xp.x(f), by + half + 6);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const i of box.outliers) {
        const px = clampX(points[i]);
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, by, 5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      const flaggedText =
        box.outliers.length === 0
          ? 'no point lies beyond the fences'
          : `${box.outliers.length} point${box.outliers.length === 1 ? '' : 's'} beyond 1.5 × IQR`;
      label(ctx, flaggedText, right, 12, box.outliers.length ? INK.bad : INK.dim, 'right');

      // influence curves
      const visible = curves.map((c) => {
        const ys = c.pts.map((p) => p[1]);
        return { ...c, lo: Math.min(...ys), hi: Math.max(...ys) };
      });
      const shown = visible.filter((c) => c.hi < 400);
      let yLo = Math.min(...shown.map((c) => c.lo));
      let yHi = Math.max(...shown.map((c) => c.hi));
      if (!shown.length) [yLo, yHi] = [0, 100];
      const pad = Math.max(1, (yHi - yLo) * 0.12);
      yLo = family === 'spread' ? Math.max(0, yLo - pad) : yLo - pad;
      yHi += pad;
      const plot = makePlot(w, h, [LO, HI], [yLo, yHi], { ...MARGIN_X, top: 96, bottom: 42 });
      drawAxes(ctx, plot, niceTicks(LO, HI, w < 480 ? 5 : 10), niceTicks(yLo, yHi, 4), {
        xLabel: 'where the highlighted point is put',
        yLabel: family === 'centre' ? 'the centre' : 'the spread',
        fmtY: (v) => String(Math.round(v * 10) / 10),
      });
      label(ctx, 'influence of the highlighted point', xp.left, 82, INK.dim);
      const here = Math.min(HI, Math.max(LO, points[sel]));
      ctx.strokeStyle = INK.data;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(here), plot.top);
      ctx.lineTo(plot.x(here), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      let ly = plot.top + 12;
      for (const c of visible) {
        if (c.hi < 400) {
          drawCurve(ctx, plot, c.pts, c.colour, 2.2);
          if (points[sel] <= HI) disc(ctx, plot.x(here), plot.y(SUMMARIES[c.id](points)), 4, c.colour);
          label(ctx, c.name, plot.left + 8, ly, c.colour);
        } else {
          label(ctx, `${c.name}: about ${count(c.lo)}, far off this chart`, plot.left + 8, ly, c.colour);
        }
        ly += 16;
      }
    },
    [points, box, curves, sel, family],
  );

  // --- pointer handling -----------------------------------------------------

  const locate = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [rawX, rawY] = pointerPos(e);
    const plot = xPlot(e.currentTarget.clientWidth, BEAM_HEIGHT);
    const fulcrumX = supportOff ? plot.left + plot.width + 16 : plot.x(Math.max(LO, supportValue));
    // undo the tilt of the beam
    const dx = rawX - fulcrumX;
    const dy = rawY - BEAM_Y;
    const px = fulcrumX + dx * Math.cos(tilt) + dy * Math.sin(tilt);
    const py = BEAM_Y - dx * Math.sin(tilt) + dy * Math.cos(tilt);
    return { plot, px, py };
  };

  const valueAt = (plot: Plot, px: number) => Math.round(Math.min(HI, Math.max(LO, plot.xInv(px))) * 10) / 10;

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { plot, px, py } = locate(e);
    let best: Placed | null = null;
    let bestD = 18;
    for (const p of place(points, plot)) {
      const d = Math.hypot(p.px - px, p.py - py);
      if (d < bestD) {
        best = p;
        bestD = d;
      }
    }
    if (best) {
      drag.current = { index: best.index, startX: px, moved: false, fresh: false };
      setSelected(best.index);
    } else if (py > 60 && py < BEAM_Y + 14 && px >= plot.left - 8 && px <= plot.left + plot.width + 8 && points.length < MAX_POINTS) {
      const next = [...points, valueAt(plot, px)];
      drag.current = { index: next.length - 1, startX: px, moved: false, fresh: true };
      setPoints(next);
      setSelected(next.length - 1);
    } else {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const { plot, px } = locate(e);
    if (!d.moved && Math.abs(px - d.startX) < 4) return;
    d.moved = true;
    const v = valueAt(plot, px);
    setPoints((prev) => (prev[d.index] === v ? prev : prev.map((p, i) => (i === d.index ? v : p))));
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || d.fresh || points.length <= MIN_POINTS) return;
    // a tap on a point, without dragging, removes it
    setPoints(points.filter((_, i) => i !== d.index));
    setSelected(Math.max(0, Math.min(d.index, points.length - 2)));
  };

  const applyPreset = (id: PresetId) => {
    setPoints(PRESETS[id].points);
    setSelected(PRESETS[id].selected);
  };

  const preset = (Object.keys(PRESETS) as PresetId[]).find(
    (id) => PRESETS[id].points.length === points.length && PRESETS[id].points.every((p, i) => p === points[i]),
  );
  const n = points.length;
  const farOff = points.some((p) => p > HI);

  return (
    <DemoFrame>
      <canvas
        ref={beamRef}
        className="block w-full cursor-grab touch-none active:cursor-grabbing"
        style={{ height: BEAM_HEIGHT }}
        aria-label="Draggable data points on a beam that balances at their mean, with markers for the mean, the median and the trimmed mean, and brackets for the standard deviation, the interquartile range and the median absolute deviation"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
      />
      <canvas
        ref={lowerRef}
        className="block w-full border-t border-white/5"
        style={{ height: LOWER_HEIGHT }}
        aria-label="A box plot of the same points, and a chart of how each statistic would change as the highlighted point is moved along the line"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Data</span>
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <ActionButton key={id} primary={preset === id} onClick={() => applyPreset(id)}>
              {PRESETS[id].label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Rest the beam on</span>
            <OptionGroup<Support>
              aria-label="Where the beam is supported"
              value={support}
              onValueChange={setSupport}
              options={[
                { value: 'mean', label: 'the mean', tone: 'amber' },
                { value: 'median', label: 'the median', tone: 'fuchsia' },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Influence on</span>
            <OptionGroup<Family>
              aria-label="Which statistics the influence chart shows"
              value={family}
              onValueChange={setFamily}
              options={[
                { value: 'centre', label: 'the centre' },
                { value: 'spread', label: 'the spread' },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <DemoStat value={big(stats.mean)} label="mean" tone="amber" />
          <DemoStat value={big(stats.median)} label="median" tone="fuchsia" />
          <DemoStat value={big(stats.trimmed)} label={`${Math.round(TRIM * 100)}% trimmed mean`} tone="blue" />
          <DemoStat value={big(stats.sd)} label="standard deviation" tone="amber" />
          <DemoStat value={big(stats.iqr)} label="interquartile range" tone="fuchsia" />
          <DemoStat value={big(stats.mad)} label="MAD" tone="blue" />
        </div>

        <DemoCallout tone={farOff ? 'rose' : 'amber'}>
          {farOff ? (
            <>
              Read the numbers as incomes in thousands a year. One person here earns a billion, and everyone else
              earns less than a hundred thousand. The mean income in the bar is now {big(stats.mean)} thousand, which describes nobody in the
              room; the standard deviation is {big(stats.sd)}. The median, {big(stats.median)}, is still a typical
              drinker. Drag the far point back onto the scale to bring the mean home.
            </>
          ) : (
            <>
              There are {n} points, so each unit you drag the highlighted point moves the mean by exactly 1/{n} ≈{' '}
              {fixed(1 / n, 3)}, however far it goes: a straight line in the chart. The median only notices which side
              of the middle the point is on, so its curve is flat except where the point passes through the middle of
              the data.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Teal discs: the data. Drag one to move it; the one with the white ring is the highlighted point. Tap an
          empty spot just above the beam to add a point, and tap a point without dragging to remove it. Amber: the
          mean and the standard deviation. Fuchsia: the median and the quartiles. Blue: the mean of what is left after
          dropping the lowest and highest {Math.round(TRIM * 100)}% of the points, and the MAD, the median distance
          from the median, multiplied by 1.4826 so that it is comparable with a standard deviation. Rose rings: points
          beyond the box plot’s fences, 1.5 × IQR outside the quartiles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
