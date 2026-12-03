'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawLine,
  drawPoint,
  drawScreenText,
  drawSegment,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange, fillRemovable } from '@/lib/calculus/limits';
import { nonDifferentiablePoints, type Kink } from '@/lib/calculus/graphShape';
import { drawGaps, inPanel, stackPanels, withZero, type Panel } from './panels';

/**
 * Tracing the derivative. A point sweeps along y = f(x) carrying its tangent
 * line; the tangent’s slope is plotted underneath at the same x, and the dots
 * it leaves behind draw the graph of f′. Corners, cusps and vertical tangents,
 * where no slope exists, show up as gaps in the lower graph.
 */

const HEIGHT = 460;
const BUCKETS = 480;
const SWEEP_SECONDS = 7;

const PRESETS: { label: string; value: string; range: [number, number] }[] = [
  { label: 'x³ − 3x', value: 'x^3 - 3x', range: [-2.5, 2.5] },
  { label: 'sin x', value: 'sin(x)', range: [-2 * Math.PI, 2 * Math.PI] },
  { label: 'eˣ', value: 'e^x', range: [-3, 2] },
  { label: 'ln x', value: 'ln(x)', range: [-0.5, 5] },
  { label: '|x|', value: '|x|', range: [-3, 3] },
  { label: 'x^(2/3)', value: 'x^(2/3)', range: [-3, 3] },
  { label: 'bumpy', value: '(x^4 - 5x^2 + 4)/4 + x/2', range: [-2.6, 2.6] },
  { label: 'tan x', value: 'tan(x)', range: [-Math.PI, Math.PI] },
];
const CUSTOM_RANGE: [number, number] = [-4, 4];

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : v > 0 ? '+∞' : v < 0 ? '−∞' : '—');

export function DerivativeTracer() {
  const [source, setSource] = useState(PRESETS[0].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].value));
  const [range, setRange] = useState<[number, number]>(PRESETS[0].range);
  const [x, setX] = useState(PRESETS[0].range[0]);
  const [playing, setPlaying] = useState(true);
  const [showExact, setShowExact] = useState(false);
  const trailRef = useRef<Float64Array>(new Float64Array(BUCKETS).fill(NaN));
  const panelsRef = useRef<Panel[] | null>(null);
  const draggingRef = useRef(false);

  const m = useMemo(() => {
    const [xMin, xMax] = range;
    const raw = compile1(expr);
    const f = fillRemovable(raw);
    const dExpr = diff(expr);
    const dRaw = compile1(dExpr);
    const kinks = nonDifferentiablePoints(expr, xMin, xMax);
    const isKink = (t: number) => kinks.some((k) => Math.abs(k.x - t) < 1e-9);
    // f′ exists only where f does
    const df = (t: number) => (Number.isFinite(raw(t)) && !isKink(t) ? dRaw(t) : NaN);
    const [fy0, fy1] = autoRange(f, xMin, xMax);
    const [dy0, dy1] = withZero(autoRange(df, xMin, xMax));
    return {
      f,
      df,
      kinks,
      dText: toText(dExpr),
      fBox: { xMin, xMax, yMin: fy0, yMax: fy1 },
      dBox: { xMin, xMax, yMin: dy0, yMax: dy1 },
    };
  }, [expr, range]);

  const bucketX = (b: number) => range[0] + ((b + 0.5) * (range[1] - range[0])) / BUCKETS;
  const bucketOf = (t: number) => Math.floor(((t - range[0]) / (range[1] - range[0])) * BUCKETS);

  /** Record the slope at every bucket between the old and new positions, so fast moves leave no holes. */
  const moveTo = (next: number, from: number) => {
    const trail = trailRef.current;
    const b0 = clamp(bucketOf(Math.min(from, next)), 0, BUCKETS - 1);
    const b1 = clamp(bucketOf(Math.max(from, next)), 0, BUCKETS - 1);
    for (let b = b0; b <= b1; b++) trail[b] = m.df(bucketX(b));
    setX(next);
  };

  const resetTrail = () => trailRef.current.fill(NaN);

  useAnimationFrame((dt) => {
    const speed = (range[1] - range[0]) / SWEEP_SECONDS;
    let next = x + speed * dt;
    if (next > range[1]) {
      resetTrail();
      next = range[0];
      setX(next);
      return;
    }
    moveTo(next, x);
  }, playing);

  const nearKink: Kink | undefined = m.kinks.find((k) => Math.abs(k.x - x) < (range[1] - range[0]) * 0.006);
  const fx = m.f(x);
  const slope = nearKink ? NaN : m.df(x);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const panels = stackPanels([m.fBox, m.dBox], [1.15, 1], width, height, 10);
      panelsRef.current = panels;
      const [top, bottom] = panels;
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);

      // ---- f with its tangent
      inPanel(ctx, top, () => {
        const v = top.view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 'x', yLabel: 'y = f(x)', piTicks: source === 'sin(x)' || source === 'tan(x)' });
        drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
        for (const k of m.kinks) drawPoint(ctx, v, k.x, k.y, { color: INK.violet, r: 7, hollow: true });
        drawSegment(ctx, v, x, v.yMin, x, v.yMax, { color: 'rgba(253, 230, 138, 0.25)', width: 1, dash: [4, 4] });
        if (Number.isFinite(fx)) {
          if (Number.isFinite(slope)) {
            drawLine(ctx, v, x, fx, slope, { color: INK.df, width: 2 });
            // a unit run triangle makes the slope visible
            const run = (v.xMax - v.xMin) * 0.08;
            ctx.fillStyle = 'rgba(244, 114, 182, 0.14)';
            ctx.beginPath();
            ctx.moveTo(v.sx(x), v.sy(fx));
            ctx.lineTo(v.sx(x + run), v.sy(fx));
            ctx.lineTo(v.sx(x + run), v.sy(fx + slope * run));
            ctx.closePath();
            ctx.fill();
          }
          ctx.save();
          ctx.shadowColor = INK.white;
          ctx.shadowBlur = 12;
          drawPoint(ctx, v, x, fx, { color: INK.white, r: 6 });
          ctx.restore();
        }
        drawScreenText(ctx, `f(x) = ${toText(expr)}`, 10, 8, { color: INK.f });
      });

      // ---- the slope graph being built
      inPanel(ctx, bottom, () => {
        const v = bottom.view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 'x', yLabel: 'slope', piTicks: source === 'sin(x)' || source === 'tan(x)' });
        if (showExact) drawFunction(ctx, v, m.df, { color: 'rgba(244, 114, 182, 0.55)', width: 1.25, dash: [5, 4] });
        // gaps where f′ does not exist
        for (const k of m.kinks) {
          drawSegment(ctx, v, k.x, v.yMin, k.x, v.yMax, { color: 'rgba(167, 139, 250, 0.55)', width: 1, dash: [3, 4] });
          if (k.left !== null) drawPoint(ctx, v, k.x, k.left, { color: INK.violet, r: 5, hollow: true });
          if (k.right !== null) drawPoint(ctx, v, k.x, k.right, { color: INK.violet, r: 5, hollow: true });
          drawLabel(ctx, v, `${k.kind}: no f′`, k.x, v.yMax, { color: INK.violet, dx: 6, dy: 18, baseline: 'top' });
        }
        // the trail: glowing polyline, broken at gaps and big jumps
        const trail = trailRef.current;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.shadowColor = INK.df;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = INK.df;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        let open = false;
        let prevPy = 0;
        for (let b = 0; b < BUCKETS; b++) {
          const s = trail[b];
          if (!Number.isFinite(s)) {
            open = false;
            continue;
          }
          const bx = bucketX(b);
          const px = v.sx(bx);
          const py = clamp(v.sy(s), -50, v.height + 50);
          const crossesKink = b > 0 && m.kinks.some((k) => k.x > bucketX(b - 1) && k.x <= bx);
          if (open && !crossesKink && Math.abs(py - prevPy) < v.height * 0.4) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
          open = true;
          prevPy = py;
        }
        ctx.stroke();
        ctx.restore();
        if (Number.isFinite(slope)) {
          ctx.save();
          ctx.shadowColor = INK.df;
          ctx.shadowBlur = 14;
          drawPoint(ctx, v, x, clamp(slope, v.yMin, v.yMax), { color: INK.df, r: 6 });
          ctx.restore();
        }
        drawScreenText(ctx, showExact ? `f′(x) = ${m.dText}` : 'slope of the tangent, plotted at the same x', 10, 8, {
          color: INK.df,
        });
      });

      // a guide joining the point to its slope dot across both panels
      if (Number.isFinite(fx) && Number.isFinite(slope)) {
        const px = top.view.sx(x);
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, clamp(top.view.sy(fx), 0, top.height));
        ctx.lineTo(px, bottom.top + clamp(bottom.view.sy(slope), 0, bottom.height));
        ctx.stroke();
        ctx.setLineDash([]);
      }
    },
    [m, x, slope, fx, showExact, expr, source]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    setPlaying(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const panels = panelsRef.current;
    if (!draggingRef.current || !panels) return;
    const next = clamp(panels[0].view.wx(pointerPos(e)[0]), range[0], range[1]);
    moveTo(next, x);
  };

  const choose = (src: string, e: Expr) => {
    setSource(src);
    setExpr(e);
    const preset = PRESETS.find((p) => p.value === src);
    const r = preset ? preset.range : CUSTOM_RANGE;
    setRange(r);
    resetTrail();
    setX(r[0]);
    setPlaying(true);
  };

  let story: React.ReactNode;
  if (nearKink) {
    story =
      nearKink.kind === 'corner' ? (
        <>
          A corner at x = {fmt(nearKink.x)}: slopes from the left settle on {fmt(nearKink.left ?? NaN)}, from the right on{' '}
          {fmt(nearKink.right ?? NaN)}. No single tangent fits, so f′({fmt(nearKink.x)}) does not exist and the lower graph
          has a gap.
        </>
      ) : (
        <>
          A {nearKink.kind} at x = {fmt(nearKink.x)}: the tangent turns vertical, its slope runs off to infinity, and f′ has
          no value there.
        </>
      );
  } else if (!Number.isFinite(fx)) {
    story = <>f is not defined at x = {fmt(x)}, so there is no point to put a tangent on.</>;
  } else if (Number.isFinite(slope)) {
    story = (
      <>
        At x = {fmt(x)} the tangent has slope <strong>{fmt(slope)}</strong>, so the lower graph passes through ({fmt(x)},{' '}
        {fmt(slope)}).{' '}
        {Math.abs(slope) < 0.02
          ? 'The tangent is level: f′ crosses zero exactly where f has a peak, a valley or a flat spot.'
          : slope > 0
            ? 'f is climbing here, so f′ is above the axis.'
            : 'f is falling here, so f′ is below the axis.'}
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Upper panel: the graph of f(x) = ${toText(expr)} with a moving tangent line. Lower panel: the tangent's slope plotted against x, building the graph of f′.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (draggingRef.current = false)}
        onPointerCancel={() => (draggingRef.current = false)}
      />
      <DemoControls>
        <FunctionInput
          value={source}
          presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))}
          onChange={choose}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(x, 3)} label="x" />
          <DemoStat value={fmt(fx)} label="f(x)" tone="cyan" />
          <DemoStat value={nearKink ? 'none' : fmt(slope)} label="slope of the tangent, f′(x)" tone="rose" />
        </div>
        {story && <DemoCallout>{story}</DemoCallout>}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Sweep'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              resetTrail();
              setX(range[0]);
              setPlaying(true);
            }}
          >
            Trace again
          </ActionButton>
          <ToggleButton pressed={showExact} onPressedChange={setShowExact} tone="rose">
            Show the exact f′
          </ToggleButton>
        </div>
        <DemoNote>
          Drag anywhere on the plot to move the point by hand. The exact f′ is found by symbolic differentiation of your
          formula; violet rings mark points where f is defined but has no derivative, found by comparing the slopes from
          each side.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
