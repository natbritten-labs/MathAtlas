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
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawLine,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  panZoomHandlers,
  pointerPos,
  useCanvas,
  type PlotBox,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange } from '@/lib/calculus/limits';
import { errorOrder, linearization, quadraticApproximation } from '@/lib/calculus/approximation';
import { useWheelZoom } from '@/hooks/useWheelZoom';

/**
 * The tangent line as the best straight-line guess. L(x) = f(a) + f′(a)(x − a)
 * hugs f near a; step out to a + Δx and the error E = f − L appears as a gap.
 * The log-log inset shows |E| against |Δx|: a line of slope 2, because the
 * error is quadratic, and E/Δx² settles on f″(a)/2. Three classic estimates
 * (√4.1, sin 0.1, 1.01¹⁰) set everything up in one click.
 */

const HEIGHT = 400;
const LOG_DX: [number, number] = [-4, 0.5];

interface Preset {
  label: string;
  value: string;
  a: number;
  dx: number;
  box: PlotBox;
}

const PRESETS: Preset[] = [
  { label: '√x', value: 'sqrt(x)', a: 4, dx: 0.1, box: { xMin: -0.5, xMax: 9, yMin: -0.5, yMax: 3.6 } },
  { label: 'sin x', value: 'sin(x)', a: 0, dx: 0.1, box: { xMin: -3.5, xMax: 3.5, yMin: -1.6, yMax: 1.6 } },
  { label: 'x¹⁰', value: 'x^10', a: 1, dx: 0.01, box: { xMin: 0.6, xMax: 1.3, yMin: -0.5, yMax: 3.5 } },
  { label: 'eˣ', value: 'e^x', a: 0, dx: 0.5, box: { xMin: -2.5, xMax: 2, yMin: -0.8, yMax: 5 } },
  { label: 'ln x', value: 'ln(x)', a: 1, dx: 0.8, box: { xMin: -0.2, xMax: 4, yMin: -2, yMax: 1.8 } },
  { label: 'cos x', value: 'cos(x)', a: 0.8, dx: 0.6, box: { xMin: -3, xMax: 4, yMin: -1.6, yMax: 1.6 } },
];

const ESTIMATES = [
  { label: '√4.1', preset: 0, exact: Math.sqrt(4.1), text: '√4.1 ≈ √4 + (1/(2√4))·0.1 = 2.025' },
  { label: 'sin(0.1)', preset: 1, exact: Math.sin(0.1), text: 'sin 0.1 ≈ sin 0 + cos 0 · 0.1 = 0.1' },
  { label: '(1.01)¹⁰', preset: 2, exact: 1.01 ** 10, text: '1.01¹⁰ ≈ 1 + 10 · 0.01 = 1.1' },
];

const fmt = (v: number, d = 5) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');
const sci = (v: number) => {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e4) return fmt(v, 4);
  const [m, e] = v.toExponential(2).split('e');
  return `${m.replace('-', '−')}×10${e.replace('+', '').replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`;
};

export function Linearization() {
  const [source, setSource] = useState(PRESETS[0].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].value));
  const [a, setA] = useState(PRESETS[0].a);
  const [dx, setDx] = useState(PRESETS[0].dx);
  const [box, setBox] = useState<PlotBox>(PRESETS[0].box);
  const [quad, setQuad] = useState(false);
  const [estimate, setEstimate] = useState<number | null>(0);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<'a' | 'x' | null>(null);

  const m = useMemo(() => {
    const d1 = diff(expr);
    const d2 = diff(d1);
    return { f: compile1(expr), df: compile1(d1), ddf: compile1(d2) };
  }, [expr]);

  const fa = m.f(a);
  const dfa = m.df(a);
  const ddfa = m.ddf(a);
  const L = linearization(fa, dfa, a);
  const Q = quadraticApproximation(fa, dfa, ddfa, a);
  const x = a + dx;
  const fx = m.f(x);
  const E = fx - L(x);
  const EQ = fx - Q(x);
  const ratio = E / (dx * dx);
  const order = useMemo(() => errorOrder(m.f, fa, dfa, a, 1e-3, 3e-2), [m, fa, dfa, a]);

  const pan = useMemo(
    () =>
      panZoomHandlers(() => viewRef.current, setBox, {
        isFree: (px, py) => {
          const v = viewRef.current;
          if (!v) return true;
          return Math.hypot(px - v.sx(a), py - v.sy(fa)) > 16 && Math.hypot(px - v.sx(x), py - v.sy(fx)) > 16;
        },
      }),
    [a, fa, x, fx]
  );

  // ---- main plot
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView(box, width, height);
      viewRef.current = v;
      clear(ctx, v);
      drawAxes(ctx, v, { xLabel: 'x' });
      drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
      if (quad) drawFunction(ctx, v, Q, { color: INK.ddf, width: 1.75, dash: [7, 5] });
      if (Number.isFinite(fa) && Number.isFinite(dfa)) drawLine(ctx, v, a, fa, dfa, { color: INK.df, width: 2 });
      // Δx bracket on the axis and the error gap
      const yBase = Math.max(v.yMin + (v.yMax - v.yMin) * 0.04, Math.min(0, v.yMax));
      drawSegment(ctx, v, a, yBase, x, yBase, { color: INK.highlight, width: 2 });
      drawLabel(ctx, v, 'Δx', (a + x) / 2, yBase, { color: INK.highlight, align: 'center', dx: 0, dy: -4 });
      drawSegment(ctx, v, x, fx, x, v.yMin, { color: 'rgba(226, 232, 240, 0.2)', width: 1, dash: [3, 4] });
      if (Number.isFinite(fx)) {
        drawSegment(ctx, v, x, L(x), x, fx, { color: INK.bad, width: 3 });
        drawLabel(ctx, v, `E = ${sci(E)}`, x, (fx + L(x)) / 2, { color: '#fda4af', dx: 8, dy: 0, baseline: 'middle' });
        drawPoint(ctx, v, x, L(x), { color: INK.df, r: 4.5 });
        drawPoint(ctx, v, x, fx, { color: INK.white, r: 6 });
      }
      ctx.save();
      ctx.shadowColor = INK.df;
      ctx.shadowBlur = 12;
      drawPoint(ctx, v, a, fa, { color: INK.df, r: 7 });
      ctx.restore();
      drawLabel(ctx, v, 'a', a, fa, { color: INK.df, dx: -10, dy: -8, align: 'right', font: 'italic 14px ui-serif, Georgia, serif' });
      drawScreenText(ctx, `f(x) = ${toText(expr)}`, 10, 8, { color: INK.f });
      drawScreenText(ctx, `L(x) = ${fmt(fa, 4)} + ${fmt(dfa, 4)}(x − ${fmt(a, 3)})`, 10, 26, { color: INK.df });
      if (quad) drawScreenText(ctx, `Q(x) = L(x) + ${fmt(ddfa / 2, 4)}(x − ${fmt(a, 3)})²`, 10, 44, { color: INK.ddf });
      drawScreenText(ctx, 'wheel to zoom · drag empty space to pan', width - 10, height - 18, {
        color: INK.muted, align: 'right', font: '10px ui-sans-serif, system-ui, sans-serif',
      });
    },
    [box, m, a, fa, dfa, ddfa, x, fx, E, quad, expr]
  );

  // ---- log-log error plot
  const curves = useMemo(() => {
    const n = 120;
    const lin: [number, number][] = [];
    const qd: [number, number][] = [];
    const sign = dx < 0 ? -1 : 1;
    for (let i = 0; i <= n; i++) {
      const lx = LOG_DX[0] + ((LOG_DX[1] - LOG_DX[0]) * i) / n;
      const h = sign * 10 ** lx;
      const y = m.f(a + h);
      const e1 = Math.abs(y - fa - dfa * h);
      const e2 = Math.abs(y - fa - dfa * h - (ddfa * h * h) / 2);
      lin.push([lx, e1 > 0 ? Math.log10(e1) : NaN]);
      qd.push([lx, e2 > 0 ? Math.log10(e2) : NaN]);
    }
    return { lin, qd };
  }, [m, a, fa, dfa, ddfa, dx]);

  useWheelZoom(canvasRef, pan.onWheelZoom);

  const { canvasRef: logRef } = useCanvas(
    (ctx, width, height) => {
      const ys = curves.lin.map((p) => p[1]).filter(Number.isFinite);
      const yHi = ys.length ? Math.ceil(Math.max(...ys)) + 0.5 : 1;
      const v = makeView({ xMin: LOG_DX[0] - 0.2, xMax: LOG_DX[1] + 0.1, yMin: Math.max(-16, yHi - 13), yMax: yHi }, width, height);
      clear(ctx, v);
      drawAxes(ctx, v, { xStep: 1, yStep: 2, labels: false });
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let k = Math.ceil(v.xMin); k <= v.xMax; k++) ctx.fillText(`10${k < 0 ? '⁻' : ''}${'⁰¹²³⁴⁵⁶⁷⁸⁹'[Math.abs(k)]}`, v.sx(k), height - 4);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let k = Math.ceil(v.yMin / 2) * 2; k <= v.yMax; k += 2)
        ctx.fillText(`10${k < 0 ? '⁻' : ''}${String(Math.abs(k)).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`, 4, v.sy(k));
      const stroke = (pts: [number, number][], color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let open = false;
        for (const [px, py] of pts) {
          if (!Number.isFinite(py) || py < v.yMin - 1) {
            open = false;
            continue;
          }
          if (open) ctx.lineTo(v.sx(px), v.sy(py));
          else ctx.moveTo(v.sx(px), v.sy(py));
          open = true;
        }
        ctx.stroke();
      };
      // reference slope-2 line through a point of the curve
      const mid = curves.lin[60];
      if (Number.isFinite(mid[1])) {
        drawLine(ctx, v, mid[0], mid[1] - 0.6, 2, { color: 'rgba(226, 232, 240, 0.35)', width: 1, dash: [4, 4] });
        drawLabel(ctx, v, 'slope 2', mid[0] - 1.2, mid[1] - 0.6 - 2.4, { color: INK.muted, dx: 6, dy: 0, baseline: 'middle' });
      }
      stroke(curves.lin, INK.bad);
      if (quad) stroke(curves.qd, INK.ddf);
      const lx = Math.log10(Math.abs(dx));
      if (lx >= LOG_DX[0] && Math.abs(E) > 0) {
        ctx.save();
        ctx.shadowColor = INK.bad;
        ctx.shadowBlur = 10;
        drawPoint(ctx, v, lx, Math.log10(Math.abs(E)), { color: INK.white, r: 5 });
        ctx.restore();
      }
      drawScreenText(ctx, '|E| against |Δx|, log-log', 10, 8, { color: '#fda4af' });
      if (quad) drawScreenText(ctx, '|f − Q|: slope 3', 10, 26, { color: INK.ddf });
    },
    [curves, dx, E, quad]
  );

  const choose = (src: string, e: Expr) => {
    setSource(src);
    setExpr(e);
    const p = PRESETS.find((q) => q.value === src);
    if (p) {
      setA(p.a);
      setDx(p.dx);
      setBox(p.box);
    } else {
      const f = compile1(e);
      const [y0, y1] = autoRange(f, -4, 4);
      setBox({ xMin: -4, xMax: 4, yMin: y0, yMax: y1 });
      setA(0.5);
      setDx(0.5);
    }
    setEstimate(null);
  };

  const pickEstimate = (i: number) => {
    const est = ESTIMATES[i];
    const p = PRESETS[est.preset];
    choose(p.value, parse(p.value));
    setEstimate(i);
  };

  const drag = (px: number) => {
    const v = viewRef.current;
    if (!v || !dragRef.current) return;
    const wx = v.wx(px);
    setEstimate(null);
    if (dragRef.current === 'a') setA(wx);
    else setDx(Math.abs(wx - a) < 1e-9 ? 1e-9 : wx - a);
  };

  const est = estimate !== null ? ESTIMATES[estimate] : null;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair"
          style={{ height: HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Graph of f(x) = ${toText(expr)} with its tangent line at a = ${fmt(a, 3)} and the error at x = ${fmt(x, 4)}.`}
          onPointerDown={(e) => {
            const v = viewRef.current;
            if (!v) return;
            const [px, py] = pointerPos(e);
            if (Math.hypot(px - v.sx(a), py - v.sy(fa)) <= 16) dragRef.current = 'a';
            else if (Math.hypot(px - v.sx(x), py - v.sy(fx)) <= 16) dragRef.current = 'x';
            if (dragRef.current) {
              e.currentTarget.setPointerCapture(e.pointerId);
              return;
            }
            pan.onPointerDown(e);
          }}
          onPointerMove={(e) => {
            if (dragRef.current) drag(pointerPos(e)[0]);
            else pan.onPointerMove(e);
          }}
          onPointerUp={() => {
            dragRef.current = null;
            pan.onPointerUp();
          }}
          onPointerCancel={() => {
            dragRef.current = null;
            pan.onPointerUp();
          }}
        />
        <canvas
          ref={logRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Log-log plot of the size of the tangent-line error against the size of the step: a straight line of slope 2."
        />
      </div>
      <DemoControls>
        <FunctionInput value={source} presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))} onChange={choose} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Estimate with a tangent line:</span>
          {ESTIMATES.map((e, i) => (
            <ActionButton key={e.label} primary={estimate === i} onClick={() => pickEstimate(i)}>
              {e.label}
            </ActionButton>
          ))}
          <ToggleButton pressed={quad} onPressedChange={setQuad} tone="amber">
            Quadratic approximation
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(fx, 7)} label={`true f(${fmt(x, 4)})`} tone="cyan" />
          <DemoStat value={fmt(L(x), 7)} label="tangent-line estimate L(x)" tone="rose" />
          <DemoStat value={sci(E)} label="error E = f − L" alarming />
          <DemoStat value={fmt(ratio, 4)} label={`E/Δx², heading for f″(a)/2 = ${fmt(ddfa / 2, 4)}`} tone="amber" />
        </div>
        <DemoCallout>
          {est ? (
            <>
              {est.text}. The true value is {fmt(est.exact, 9)}, so the tangent line is off by {sci(Math.abs(est.exact - L(x)))}
              {quad ? `; adding the quadratic term brings it to ${sci(Math.abs(est.exact - Q(x)))}` : ''}.
            </>
          ) : (
            <>
              Halve Δx and the error drops about fourfold: on the right the error curve has slope{' '}
              <strong>{fmt(order, 3)}</strong>
              {Math.abs(order - 2) < 0.15 ? ', so E behaves like (f″(a)/2)·Δx².' : Math.abs(order - 3) < 0.2
                ? '. Here f″(a) = 0, the quadratic term vanishes and the error is cubic: the tangent fits even better.'
                : '.'}
              {quad && Number.isFinite(EQ) ? ` The quadratic Q misses by only ${sci(EQ)}.` : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Drag the pink point to move a, and the white point to change Δx. The log-log curve is computed for Δx with the
          same sign as yours; for steps below about 10⁻⁷ rounding error in floating point would take over, so the plot stops
          at 10⁻⁴.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
