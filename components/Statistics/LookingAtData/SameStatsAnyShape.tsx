'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { correlation, fitLine, mean, variance } from '@/lib/statistics/describe';
import {
  CLOUD_STAT_KEYS,
  SHAPES,
  START_STATS,
  ShapeAnnealer,
  fitShape,
  hundredths,
  resampleStroke,
  startingCloud,
  type Point,
  type Segment,
  type ShapeId,
} from '@/lib/statistics/exploring';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count, fixed } from './shared';

/**
 * Anscombe's quartet, then a live version of the Datasaurus idea: a cloud of
 * points is nudged towards a shape of the reader's choosing, and a nudge is
 * kept only if the means, standard deviations and correlation, cut off after
 * two decimal places, are what they were at the start.
 */

// --- Anscombe's quartet -----------------------------------------------------

const QUARTET = ANSCOMBE.map((set) => {
  const fit = fitLine(set.x, set.y);
  return {
    name: set.name,
    x: set.x,
    y: set.y,
    fit,
    rows: [
      fixed(mean(set.x), 2),
      fixed(mean(set.y), 2),
      fixed(variance(set.x), 2),
      fixed(variance(set.y), 2),
      fixed(correlation(set.x, set.y), 3),
      `y = ${fixed(fit.intercept, 2)} + ${fixed(fit.slope, 3)}x`,
    ],
  };
});

const QUARTET_ROWS = ['mean of x', 'mean of y', 'variance of x', 'variance of y', 'correlation', 'fitted line'];

function Quartet() {
  const ref = useCanvas((ctx, w, h) => {
    const cols = h < 320 ? 4 : 2;
    const rows = 4 / cols;
    const cw = w / cols;
    const ch = h / rows;
    QUARTET.forEach((set, k) => {
      const ox = (k % cols) * cw;
      const oy = Math.floor(k / cols) * ch;
      ctx.save();
      ctx.translate(ox, oy);
      const plot = makePlot(cw, ch, [2, 21], [2, 14], { left: 30, right: 10, top: 26, bottom: 26 });
      drawAxes(ctx, plot, [5, 10, 15, 20], [4, 8, 12]);
      drawCurve(
        ctx,
        plot,
        [
          [2, set.fit.intercept + 2 * set.fit.slope],
          [21, set.fit.intercept + 21 * set.fit.slope],
        ],
        INK.estimate,
        2,
      );
      for (let i = 0; i < set.x.length; i++) disc(ctx, plot.x(set.x[i]), plot.y(set.y[i]), 4, INK.data);
      label(ctx, `Dataset ${set.name}`, plot.left + 2, 13, INK.text);
      ctx.restore();
    });
  }, []);

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        className="block h-[420px] w-full sm:h-[250px]"
        aria-label="Anscombe’s quartet: four scatter plots of eleven points each, with the same fitted line drawn through four completely different patterns"
      />
      <DemoControls>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
            <thead className="font-sans text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-1.5 text-left font-medium">Anscombe’s quartet (1973)</th>
                {QUARTET.map((set) => (
                  <th key={set.name} className="px-3 py-1.5 font-medium">
                    {set.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {QUARTET_ROWS.map((row, r) => (
                <tr key={row} className="border-b last:border-b-0">
                  <td className="px-3 py-1 text-left font-sans text-muted-foreground">{row}</td>
                  {QUARTET.map((set) => (
                    <td key={set.name} className="px-3 py-1">
                      {set.rows[r]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoNote>
          These are exactly the forty-four pairs Anscombe published, which he constructed to make his point; they
          are not measurements of anything. Teal: the eleven points of each dataset. Amber: the least-squares line. The table is computed
          from the points, and the four columns agree to two or three significant figures. Only the first picture is
          what the numbers suggest: a straight trend with scatter. The second is a curve, the third a perfect line
          with one bad point, the fourth a single point holding up the whole fit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

// --- the shape-shifter --------------------------------------------------------

const N = 120;
const HEIGHT = 440;
const AUTO_STOP = 400000;
const STROKE_POINTS = 48;

type Target = ShapeId | 'custom';
type Speed = 'slow' | 'fast' | 'max';

const SHAPE_OPTIONS: { value: ShapeId; label: string }[] = [
  { value: 'circle', label: 'Circle' },
  { value: 'x', label: 'X' },
  { value: 'star', label: 'Star' },
  { value: 'lines', label: 'Two lines' },
  { value: 'smiley', label: 'Smiley' },
];

const STAT_NAMES: Record<(typeof CLOUD_STAT_KEYS)[number], string> = {
  meanX: 'mean of x',
  meanY: 'mean of y',
  sdX: 'standard deviation of x',
  sdY: 'standard deviation of y',
  r: 'correlation',
};

/** The square drawing area for data in [0, 100] × [0, 100], y upwards. */
function square(w: number, h: number) {
  const size = Math.max(1, Math.min(w, h) - 24);
  const left = (w - size) / 2;
  const top = (h - size) / 2;
  return {
    size,
    left,
    top,
    px: (x: number) => left + (x / 100) * size,
    py: (y: number) => top + size - (y / 100) * size,
    x: (px: number) => ((px - left) / size) * 100,
    y: (py: number) => ((top + size - py) / size) * 100,
  };
}

/** A statistic split into the part that is locked (two decimal places, cut off) and the next digit. */
function splitDigits(v: number): { locked: string; loose: string } {
  const thousandths = Math.trunc(Math.abs(v) * 1000 + 1e-7);
  const whole = Math.floor(thousandths / 1000);
  const rest = String(thousandths % 1000).padStart(3, '0');
  return { locked: `${v < 0 ? '−' : ''}${whole}.${rest.slice(0, 2)}`, loose: rest[2] };
}

function freshAnnealer(seed: number, segments: readonly Segment[] = []): ShapeAnnealer {
  const cloud = startingCloud(N, seed);
  return new ShapeAnnealer(cloud.x, cloud.y, segments, seed + 1000);
}

function ShapeShifter() {
  const [seed, setSeed] = useState(3);
  const [epoch, setEpoch] = useState(0);
  const [target, setTarget] = useState<Target>('circle');
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [drawing, setDrawing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('slow');
  const [showTarget, setShowTarget] = useState(true);
  const [, setTick] = useState(0);
  const [frame, setFrame] = useState(0);

  const live = useRef<Point[] | null>(null);
  const lastTick = useRef(0);

  // epoch changes on Reset, which starts again from the same cloud
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const annealer = useMemo(() => freshAnnealer(seed), [seed, epoch]);

  const segments = useMemo(() => {
    const lines = target === 'custom' ? strokes : SHAPES[target];
    return fitShape(lines, START_STATS.meanX, START_STATS.meanY, START_STATS.sdX);
  }, [target, strokes]);

  useEffect(() => {
    annealer.setTarget(segments);
    setFrame((f) => f + 1);
    setTick((t) => t + 1);
  }, [annealer, segments]);

  useChunkedLoop(
    (budgetMs) => {
      const now = performance.now();
      if (speed === 'slow') annealer.step(90);
      else if (speed === 'fast') annealer.step(900);
      else while (performance.now() - now < budgetMs) annealer.step(300);
      setFrame((f) => f + 1);
      if (now - lastTick.current > 120) {
        lastTick.current = now;
        setTick((t) => t + 1);
      }
      return annealer.sinceTarget < AUTO_STOP;
    },
    playing && segments.length > 0,
    { budgetMs: 9, onDone: () => setPlaying(false) },
  );

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      const sq = square(w, h);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let t = 0; t <= 100; t += 20) {
        ctx.beginPath();
        ctx.moveTo(sq.px(t), sq.top);
        ctx.lineTo(sq.px(t), sq.top + sq.size);
        ctx.moveTo(sq.left, sq.py(t));
        ctx.lineTo(sq.left + sq.size, sq.py(t));
        ctx.stroke();
      }
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(sq.left, sq.top, sq.size, sq.size);

      if (drawing) {
        // a guide to the size a drawing ends up
        ctx.strokeStyle = INK.muted;
        ctx.setLineDash([2, 6]);
        ctx.beginPath();
        ctx.arc(sq.px(START_STATS.meanX), sq.py(START_STATS.meanY), (START_STATS.sdX * Math.SQRT2 * sq.size) / 100, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = INK.dim;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        for (const stroke of [...strokes, ...(live.current ? [live.current] : [])]) {
          ctx.beginPath();
          stroke.forEach(([x, y], i) => (i ? ctx.lineTo(sq.px(x), sq.py(y)) : ctx.moveTo(sq.px(x), sq.py(y))));
          ctx.stroke();
        }
        if (!strokes.length && !live.current) {
          label(ctx, 'Draw here with a finger or the mouse', sq.left + sq.size / 2, sq.top + 18, INK.text, 'center');
        }
      }

      if (showTarget && segments.length) {
        ctx.strokeStyle = INK.truth;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segments) {
          ctx.moveTo(sq.px(x0), sq.py(y0));
          ctx.lineTo(sq.px(x1), sq.py(y1));
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // what the statistics describe: the fitted line, and a cross one standard deviation long each way
      const s = annealer.stats();
      const slope = (s.r * s.sdY) / s.sdX;
      ctx.save();
      ctx.beginPath();
      ctx.rect(sq.left, sq.top, sq.size, sq.size);
      ctx.clip();
      ctx.strokeStyle = INK.estimate;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sq.px(0), sq.py(s.meanY - slope * s.meanX));
      ctx.lineTo(sq.px(100), sq.py(s.meanY + slope * (100 - s.meanX)));
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sq.px(s.meanX - s.sdX), sq.py(s.meanY));
      ctx.lineTo(sq.px(s.meanX + s.sdX), sq.py(s.meanY));
      ctx.moveTo(sq.px(s.meanX), sq.py(s.meanY - s.sdY));
      ctx.lineTo(sq.px(s.meanX), sq.py(s.meanY + s.sdY));
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = INK.data;
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < annealer.n; i++) {
        ctx.beginPath();
        ctx.arc(sq.px(annealer.x[i]), sq.py(annealer.y[i]), 3.2, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    [frame, annealer, segments, showTarget, drawing, strokes],
  );

  // --- drawing a target by hand ----------------------------------------------

  const dataPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const [px, py] = pointerPos(e);
    const sq = square(e.currentTarget.clientWidth, HEIGHT);
    return [Math.min(100, Math.max(0, sq.x(px))), Math.min(100, Math.max(0, sq.y(py)))];
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    live.current = [dataPoint(e)];
    setFrame((f) => f + 1);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !live.current) return;
    const p = dataPoint(e);
    const last = live.current[live.current.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.6) return;
    live.current.push(p);
    setFrame((f) => f + 1);
  };
  const onUp = () => {
    const stroke = live.current;
    live.current = null;
    if (!drawing || !stroke || stroke.length < 3) {
      setFrame((f) => f + 1);
      return;
    }
    setStrokes((prev) => [...prev.slice(-5), resampleStroke(stroke, STROKE_POINTS)]);
    setTarget('custom');
    setPlaying(true);
  };

  const reset = () => {
    setPlaying(false);
    setEpoch((e) => e + 1);
  };

  const stats = annealer.stats();
  const holding = CLOUD_STAT_KEYS.every((k, i) => hundredths(stats[k]) === annealer.locked[i]);
  const startDistance = useMemo(() => freshAnnealer(seed, segments).meanDistance(), [seed, segments]);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className={`block w-full ${drawing ? 'cursor-crosshair touch-none' : ''}`}
        style={{ height: HEIGHT }}
        aria-label="A scatter of 120 points being moved towards a target shape while its means, standard deviations and correlation stay the same to two decimal places"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying(!playing)} disabled={segments.length === 0}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset to the cloud</ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setSeed((s) => s + 1);
            }}
          >
            New cloud
          </ActionButton>
          <OptionGroup<Speed>
            aria-label="Speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'slow', label: 'Slow' },
              { value: 'fast', label: 'Fast' },
              { value: 'max', label: 'Flat out' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Target shape</span>
          <OptionGroup<Target>
            aria-label="Target shape"
            value={target}
            onValueChange={(v) => {
              setTarget(v);
              if (v !== 'custom') setDrawing(false);
            }}
            options={[...SHAPE_OPTIONS, { value: 'custom' as const, label: 'Your drawing', disabled: strokes.length === 0 }]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton
            pressed={drawing}
            onPressedChange={(on) => {
              setDrawing(on);
              if (on) {
                setStrokes([]);
                setPlaying(false);
              }
            }}
          >
            Draw your own
          </ToggleButton>
          {drawing && (
            <ActionButton
              onClick={() => {
                setStrokes([]);
                setPlaying(false);
              }}
              disabled={strokes.length === 0}
            >
              Clear drawing
            </ActionButton>
          )}
          <ToggleButton pressed={showTarget} onPressedChange={setShowTarget}>
            Show the target outline
          </ToggleButton>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full whitespace-nowrap text-right font-mono text-sm tabular-nums">
            <thead className="font-sans text-xs text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-1.5 text-left font-medium">Statistic of the 120 points</th>
                <th className="px-3 py-1.5 font-medium">at the start</th>
                <th className="px-3 py-1.5 font-medium">now</th>
              </tr>
            </thead>
            <tbody>
              {CLOUD_STAT_KEYS.map((k) => {
                const before = splitDigits(START_STATS[k]);
                const now = splitDigits(stats[k]);
                return (
                  <tr key={k} className="border-b last:border-b-0">
                    <td className="px-3 py-1 text-left font-sans text-xs text-muted-foreground">{STAT_NAMES[k]}</td>
                    <td className="px-3 py-1">
                      {before.locked}
                      <span className="text-muted-foreground/60">{before.loose}</span>
                    </td>
                    <td className="px-3 py-1">
                      <span className="font-bold text-amber-400">{now.locked}</span>
                      <span className="text-muted-foreground/60">{now.loose}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(annealer.iterations)} label="nudges tried" />
          <DemoStat value={count(annealer.accepted)} label="nudges kept" />
          <DemoStat
            value={segments.length ? fixed(annealer.meanDistance(), 2) : '–'}
            label={`average distance to the shape (${segments.length ? fixed(startDistance, 2) : '–'} for the cloud)`}
          />
        </div>

        <DemoCallout tone={holding ? 'emerald' : 'rose'}>
          {drawing && strokes.length === 0 ? (
            <>
              Draw any shape on the canvas, in one stroke or several. It is centred on the cloud and resized to about
              the dotted ring, without being stretched, so that the points can reach it; then the search starts.
            </>
          ) : annealer.iterations === 0 ? (
            <>
              A shapeless cloud of 120 points. Press Play: the points will crawl onto the dashed shape, and the five
              numbers in the table will not change in their first two decimal places. Only the grey third decimal
              moves.
            </>
          ) : (
            <>
              After {count(annealer.iterations)} nudges the points are on average {fixed(annealer.meanDistance(), 2)}{' '}
              units from the shape, down from {fixed(startDistance, 2)}. Every one of the five statistics still reads
              the same to two decimal places, and the amber line and cross, which are drawn from those statistics,
              have not moved. Choose another shape and the same points will walk there.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Teal: the 120 points. Dashed white: the target shape. Amber: the two things the summary statistics describe,
          a cross centred on the means with arms one standard deviation long, and the least-squares line. Each nudge
          moves one point a short random distance. It is kept if the point ends up closer to the shape (occasionally
          also if it does not, which stops the search getting stuck), and only if all five statistics, cut off after
          two decimal places, are unchanged. This is a simplified version of the published method, written for this
          page, and the starting cloud is simulated.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

export function SameStatsAnyShape() {
  return (
    <div className="space-y-4">
      <Quartet />
      <ShapeShifter />
    </div>
  );
}
