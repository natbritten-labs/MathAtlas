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
  makeView,
  pointerPos,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange } from '@/lib/calculus/limits';
import { nonDifferentiablePoints } from '@/lib/calculus/graphShape';
import { findRoots } from '@/lib/calculus/numeric';
import { meanValuePoints } from '@/lib/calculus/optimization1d';
import { MathText } from '@/components/shared/MathText';

/**
 * The mean value theorem. The secant line joins (a, f(a)) to (b, f(b)); its
 * slope is the average rate of change. Somewhere strictly between a and b a
 * tangent line runs parallel to it: f′(c) equals the average. Every such c is
 * found (zeros of f′ − m) and its tangent drawn. Level the endpoints and it
 * becomes Rolle’s theorem; put a corner inside and the promise can fail.
 */

const HEIGHT = 420;

interface Preset {
  label: string;
  value: string;
  range: [number, number];
  a: number;
  b: number;
  trip?: boolean;
}

const PRESETS: Preset[] = [
  { label: 'toll road trip', value: '60x + 12sin(3x)', range: [0, 2.6], a: 0.25, b: 2.2, trip: true },
  { label: 'x³ − 3x', value: 'x^3 - 3x', range: [-2.5, 2.5], a: -2, b: 1.6 },
  { label: 'sin x', value: 'sin(x)', range: [-1, 7.5], a: 0.4, b: 5.4 },
  { label: 'wiggly', value: '(x^4 - 5x^2)/4 + x/2', range: [-2.7, 2.7], a: -2.4, b: 2.3 },
  { label: '|x| (no c!)', value: '|x|', range: [-2, 3], a: -1, b: 2 },
  { label: '√x', value: 'sqrt(x)', range: [-0.3, 4.5], a: 0, b: 4 },
];

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(Math.abs(v) < 1e-12 ? 0 : v, d).replace('-', '−') : '—');

export function MeanValueTheorem() {
  const [source, setSource] = useState(PRESETS[0].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].value));
  const [range, setRange] = useState<[number, number]>(PRESETS[0].range);
  const [a, setA] = useState(PRESETS[0].a);
  const [b, setB] = useState(PRESETS[0].b);
  const [trip, setTrip] = useState(true);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<'a' | 'b' | null>(null);

  const m = useMemo(() => {
    const f = compile1(expr);
    const dExpr = diff(expr);
    const df = compile1(dExpr);
    const [y0, y1] = autoRange(f, range[0], range[1]);
    return { f, df, dText: toText(dExpr), box: { xMin: range[0], xMax: range[1], yMin: y0, yMax: y1 } };
  }, [expr, range]);

  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const fa = m.f(lo);
  const fb = m.f(hi);
  const result = useMemo(() => (hi - lo > 1e-6 ? meanValuePoints(m.f, m.df, lo, hi) : { slope: NaN, points: [] }), [m, lo, hi]);
  const slope = result.slope;
  const kinks = useMemo(
    () => nonDifferentiablePoints(expr, lo, hi).filter((k) => k.x > lo + 1e-9 && k.x < hi - 1e-9),
    [expr, lo, hi]
  );
  const brokenAt = useMemo(() => {
    // a gap or pole in [a, b] breaks continuity
    for (let i = 0; i <= 400; i++) {
      const x = lo + ((hi - lo) * i) / 400;
      if (!Number.isFinite(m.f(x))) return x;
    }
    return null;
  }, [m, lo, hi]);
  const rolle = Number.isFinite(slope) && Math.abs(fb - fa) < 1e-6 * (1 + Math.abs(fa));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView(m.box, width, height);
      viewRef.current = v;
      clear(ctx, v);
      drawAxes(ctx, v, { xLabel: trip ? 't (hours)' : 'x' });
      // the interval
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.fillRect(v.sx(lo), 0, v.sx(hi) - v.sx(lo), height);
      drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
      if (Number.isFinite(fa) && Number.isFinite(fb)) {
        drawLine(ctx, v, lo, fa, slope, { color: 'rgba(253, 230, 138, 0.35)', width: 1, dash: [6, 6] });
        drawSegment(ctx, v, lo, fa, hi, fb, { color: INK.highlight, width: 2.25 });
      }
      for (const k of kinks) drawPoint(ctx, v, k.x, k.y, { color: INK.violet, r: 7, hollow: true });
      // tangents parallel to the secant
      for (const c of result.points) {
        const fc = m.f(c);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawLine(ctx, v, c, fc, slope, { color: INK.df, width: 2 });
        ctx.restore();
        drawSegment(ctx, v, c, fc, c, v.yMin, { color: 'rgba(244, 114, 182, 0.4)', width: 1, dash: [3, 4] });
        ctx.save();
        ctx.shadowColor = INK.df;
        ctx.shadowBlur = 12;
        drawPoint(ctx, v, c, fc, { color: INK.df, r: 5.5 });
        ctx.restore();
        drawLabel(ctx, v, 'c', c, v.yMin, { color: INK.df, dx: 4, dy: -4, font: 'italic 13px ui-serif, Georgia, serif' });
      }
      // endpoint handles
      for (const [x, y, name] of [
        [lo, fa, 'a'],
        [hi, fb, 'b'],
      ] as const) {
        drawSegment(ctx, v, x, v.yMin, x, v.yMax, { color: 'rgba(253, 230, 138, 0.25)', width: 1 });
        if (Number.isFinite(y)) {
          ctx.save();
          ctx.shadowColor = INK.highlight;
          ctx.shadowBlur = 12;
          drawPoint(ctx, v, x, y, { color: INK.highlight, r: 7 });
          ctx.restore();
        }
        drawLabel(ctx, v, name, x, v.yMin, { color: INK.highlight, dx: 5, dy: -4, font: 'italic 14px ui-serif, Georgia, serif' });
      }
      drawScreenText(ctx, trip ? `distance in km: f(t) = ${toText(expr).replace(/(?<![a-z])x(?![a-z])/g, 't')}` : `f(x) = ${toText(expr)}`, 10, 8, { color: INK.f });
      drawScreenText(ctx, `secant slope ${fmt(slope)}`, 10, 26, { color: INK.highlight });
      if (result.points.length) drawScreenText(ctx, `tangent slope at each c: ${fmt(slope)}`, 10, 44, { color: INK.df });
    },
    [m, lo, hi, fa, fb, slope, result, kinks, trip, expr]
  );

  const choose = (src: string, e: Expr) => {
    setSource(src);
    setExpr(e);
    const p = PRESETS.find((q) => q.value === src);
    if (p) {
      setRange(p.range);
      setA(p.a);
      setB(p.b);
      setTrip(!!p.trip);
    } else {
      setRange([-4, 4]);
      setA(-2);
      setB(2);
      setTrip(false);
    }
  };

  /** Move b to the nearest x beyond a where f(x) = f(a), if there is one. */
  const levelEnds = () => {
    const g = (x: number) => m.f(x) - m.f(lo);
    const span = range[1] - range[0];
    const roots = findRoots(g, lo + span * 0.02, range[1], 600);
    const back = findRoots(g, range[0], lo - span * 0.02, 600);
    if (roots.length) setB(roots[0]);
    else if (back.length) setB(back[back.length - 1]);
  };

  const drag = (px: number) => {
    const v = viewRef.current;
    if (!v || !dragRef.current) return;
    const x = clamp(v.wx(px), range[0], range[1]);
    if (dragRef.current === 'a') setA(x);
    else setB(x);
  };

  let story: React.ReactNode;
  if (hi - lo < 1e-6) story = <>Pull the endpoints apart to make an interval.</>;
  else if (brokenAt !== null)
    story = (
      <>
        f is not defined at x ≈ {fmt(brokenAt, 3)}, so it is not continuous on [a, b] and the theorem makes no promise.
      </>
    );
  else if (kinks.length && result.points.length === 0)
    story = (
      <>
        <strong>No c exists.</strong> The secant slope is {fmt(slope)}, but f′ only takes the values on either side of the{' '}
        {kinks[0].kind} at x = {fmt(kinks[0].x)} and jumps straight past {fmt(slope)}. f is continuous but not
        differentiable on (a, b), so the hypothesis fails, and so does the conclusion.
      </>
    );
  else if (trip)
    story = (
      <>
        Between t = {fmt(lo, 3)} h and t = {fmt(hi, 3)} h the car covered {fmt(fb - fa)} km: an average of{' '}
        <strong>{fmt(slope)} km/h</strong>. The speedometer must have read exactly that at{' '}
        {result.points.length === 1 ? 'the moment' : `each of the ${result.points.length} moments`} t ={' '}
        {result.points.map((c) => fmt(c, 4)).join(', ')} h. If the average beats the limit, a toll road can issue a
        ticket without ever seeing the car speed.
      </>
    );
  else if (rolle)
    story = (
      <>
        <strong>Rolle’s theorem:</strong> f(a) = f(b), so the secant is level, and f′(c) = 0 at{' '}
        {result.points.map((c) => fmt(c, 4)).join(', ')}: somewhere in between, f turns around.
      </>
    );
  else
    story = (
      <>
        Average slope over [{fmt(lo, 3)}, {fmt(hi, 3)}] is {fmt(slope)}.{' '}
        {result.points.length === 0
          ? 'No interior point has that slope.'
          : `${result.points.length === 1 ? 'One point has' : `${result.points.length} points have`} exactly that slope: c = ${result.points.map((c) => fmt(c, 4)).join(', ')}.`}
        {kinks.length > 0 && ' (There is a corner inside, so the theorem did not promise this; it happened anyway.)'}
      </>
    );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Graph of f(x) = ${toText(expr)} with the secant from x = ${fmt(lo, 3)} to x = ${fmt(hi, 3)} and ${result.points.length} parallel tangent lines.`}
        onPointerDown={(e) => {
          const v = viewRef.current;
          if (!v) return;
          const [px] = pointerPos(e);
          dragRef.current = Math.abs(px - v.sx(a)) <= Math.abs(px - v.sx(b)) ? 'a' : 'b';
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(px);
        }}
        onPointerMove={(e) => drag(pointerPos(e)[0])}
        onPointerUp={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
      />
      <DemoControls>
        <FunctionInput value={source} presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))} onChange={choose} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`[${fmt(lo, 3)}, ${fmt(hi, 3)}]`} label="interval [a, b]" tone="amber" />
          <DemoStat value={fmt(slope)} label={trip ? 'average speed, km/h' : 'secant slope (f(b) − f(a))/(b − a)'} tone="amber" />
          <DemoStat value={result.points.length ? result.points.map((c) => fmt(c, 3)).join(', ') : 'none'} label="c with f′(c) = secant slope" tone="rose" alarming={!result.points.length && hi - lo > 1e-6} />
          <DemoStat value={result.points.length ? fmt(m.df(result.points[0])) : '—'} label={trip ? 'speedometer at c, km/h' : 'f′(c)'} tone="rose" />
        </div>
        <DemoCallout tone={kinks.length && !result.points.length ? 'rose' : undefined}>{story}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={levelEnds}>Level the ends (Rolle)</ActionButton>
          <ToggleButton pressed={trip} onPressedChange={setTrip}>
            Read as a car trip
          </ToggleButton>
        </div>
        <DemoNote>
          Drag near either endpoint to move it. The points c are the zeros of f′(x) − m with f′(x) = <MathText>{m.dText}</MathText> found
          symbolically; violet rings mark corners or cusps where f′ does not exist.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
