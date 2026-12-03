'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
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
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange, derivativeLimits, describeLimit, fillRemovable } from '@/lib/calculus/limits';
import { MathText } from '@/components/shared/MathText';

/**
 * From secant to tangent. P sits on the curve at x = a and Q at x = a + h.
 * The slope of the line through them is the difference quotient
 * [f(a + h) − f(a)]/h; shrink h from either side and watch it settle on the
 * slope of the tangent, f′(a). At the corner of |x| the two sides settle on
 * different numbers, and the derivative does not exist.
 */

const HEIGHT = 420;
const X_RANGE: [number, number] = [-3, 3];
const TABLE_STEPS = [1, 1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6];

const PRESETS = [
  { label: 'x²', value: 'x^2', a: 1 },
  { label: 'x³ − 2x', value: 'x^3 - 2x', a: -0.5 },
  { label: 'sin x', value: 'sin(x)', a: 0.8 },
  { label: 'eˣ', value: 'e^x', a: 0.5 },
  { label: '√x', value: 'sqrt(x)', a: 1 },
  { label: '|x|', value: '|x|', a: 0 },
];

const fmt = (v: number, digits = 4) => (Number.isFinite(v) ? formatNumber(v, digits).replace('-', '−') : '—');

/** Ten significant digits, with the part that already agrees with `exact` picked out. */
function Digits({ value, exact }: { value: number; exact: number | null }) {
  if (!Number.isFinite(value)) return <span className="text-muted-foreground">undefined</span>;
  const s = value.toPrecision(10).replace('-', '−');
  if (exact === null) return <span>{s}</span>;
  const e = exact.toPrecision(10).replace('-', '−');
  let k = 0;
  while (k < s.length && s[k] === e[k]) k++;
  // only count it as agreement once a digit matches
  if (!/[1-9]/.test(s.slice(0, k))) k = 0;
  return (
    <span>
      <span className="font-semibold text-foreground">{s.slice(0, k)}</span>
      <span className="text-muted-foreground">{s.slice(k)}</span>
    </span>
  );
}

export function SecantToTangent() {
  const [source, setSource] = useState('x^2');
  const [expr, setExpr] = useState<Expr>(() => parse('x^2'));
  const [a, setA] = useState(1);
  const [h, setH] = useState(1);
  const [showTangent, setShowTangent] = useState(true);
  const [animating, setAnimating] = useState(false);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<'P' | 'Q' | null>(null);
  const phaseRef = useRef<1 | -1>(1);

  const { f, box, dText, dExact } = useMemo(() => {
    const raw = compile1(expr);
    const filled = fillRemovable(raw);
    const [yMin, yMax] = autoRange(filled, X_RANGE[0], X_RANGE[1]);
    const d = diff(expr);
    return {
      f: filled,
      box: { xMin: X_RANGE[0], xMax: X_RANGE[1], yMin, yMax },
      dText: toText(d),
      dExact: compile1(d),
    };
  }, [expr]);

  const fa = f(a);
  const q = (f(a + h) - fa) / h;
  const limits = useMemo(() => derivativeLimits(f, a), [f, a]);
  // trust the symbolic value when the two-sided limit agrees with it
  const exact = useMemo(() => {
    if (limits.value === null) return null;
    const s = dExact(a);
    return Number.isFinite(s) && Math.abs(s - limits.value) < 1e-4 * (1 + Math.abs(s)) ? s : limits.value;
  }, [limits, dExact, a]);

  useAnimationFrame((dt) => {
    let next = h * Math.exp(-1.1 * dt);
    if (Math.abs(next) < 2e-4) {
      if (phaseRef.current === 1) {
        phaseRef.current = -1;
        next = -1;
      } else {
        setAnimating(false);
        next = Math.sign(h) * 1e-4;
      }
    }
    setH(next);
  }, animating);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView(box, width, height);
      viewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      drawFunction(ctx, view, f);
      const fq = f(a + h);
      if (!Number.isFinite(fa)) return;
      if (showTangent && exact !== null) drawLine(ctx, view, a, fa, exact, { color: INK.df, width: 2 });
      if (Number.isFinite(fq)) {
        // rise-over-run triangle
        ctx.fillStyle = 'rgba(167, 139, 250, 0.12)';
        ctx.beginPath();
        ctx.moveTo(view.sx(a), view.sy(fa));
        ctx.lineTo(view.sx(a + h), view.sy(fa));
        ctx.lineTo(view.sx(a + h), view.sy(fq));
        ctx.closePath();
        ctx.fill();
        drawLine(ctx, view, a, fa, q, { color: INK.violet, width: 1.75 });
        drawSegment(ctx, view, a, fa, a + h, fa, { color: INK.white, width: 1.5, dash: [4, 3] });
        drawSegment(ctx, view, a + h, fa, a + h, fq, { color: INK.highlight, width: 1.5, dash: [4, 3] });
        const runPx = Math.abs(view.sx(a + h) - view.sx(a));
        const risePx = Math.abs(view.sy(fq) - view.sy(fa));
        if (runPx > 30) {
          drawLabel(ctx, view, `Δx = ${fmt(h, 3)}`, a + h / 2, fa, {
            align: 'center', dx: 0, dy: fq >= fa ? 6 : -6, baseline: fq >= fa ? 'top' : 'bottom', color: INK.white,
          });
        }
        if (risePx > 18) {
          drawLabel(ctx, view, `Δy = ${fmt(fq - fa, 3)}`, a + h, (fa + fq) / 2, {
            align: h > 0 ? 'left' : 'right', dx: h > 0 ? 6 : -6, dy: 0, baseline: 'middle', color: INK.highlight,
          });
        }
        drawPoint(ctx, view, a + h, fq, { color: INK.violet, r: 6 });
        drawLabel(ctx, view, 'Q', a + h, fq, { color: INK.violet, dx: 8, dy: -8 });
      }
      drawPoint(ctx, view, a, fa, { color: INK.white, r: 6 });
      drawLabel(ctx, view, 'P', a, fa, { dx: -16, dy: -8 });
      // legend
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      const legend: [string, string][] = [
        ['y = f(x)', INK.f],
        [`secant, slope ${fmt(q, 5)}`, INK.violet],
      ];
      if (showTangent && exact !== null) legend.push([`tangent, slope ${fmt(exact, 5)}`, INK.df]);
      legend.forEach(([text, color], i) => {
        ctx.fillStyle = color;
        ctx.fillText(text, width - 10, 8 + i * 17);
      });
    },
    [f, box, a, h, showTangent, exact]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    const dP = Math.hypot(px - view.sx(a), py - view.sy(fa));
    const fq = f(a + h);
    const dQ = Number.isFinite(fq) ? Math.hypot(px - view.sx(a + h), py - view.sy(fq)) : Infinity;
    dragRef.current = dQ < 22 && dQ < dP ? 'Q' : 'P';
    setAnimating(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !dragRef.current) return;
    const x = clamp(view.wx(pointerPos(e)[0]), view.xMin, view.xMax);
    if (dragRef.current === 'P') setA(Math.round(x * 100) / 100);
    else {
      const next = x - a;
      setH(Math.abs(next) < 1e-3 ? (next < 0 ? -1e-3 : 1e-3) : next);
    }
  };

  const left = limits.left;
  const right = limits.right;
  let callout: React.ReactNode;
  if (!Number.isFinite(fa)) {
    callout = <>f is not defined at x = {fmt(a)}, so there is no point P to draw a tangent through. Move P.</>;
  } else if (limits.value !== null) {
    const err = q - (exact ?? limits.value);
    callout = (
      <>
        The secant slope {fmt(q, 6)} misses f′({fmt(a)}) = {fmt(exact ?? limits.value, 6)} by {fmt(err, 3)}. Halve h and
        the miss roughly halves: for a smooth curve the error of the one-sided quotient is proportional to h.
      </>
    );
  } else if (left.kind === 'finite' && right.kind === 'finite') {
    callout = (
      <>
        From the right the quotients approach {fmt(right.value)}; from the left they approach {fmt(left.value)}. The
        one-sided limits disagree, so the limit of the difference quotient, f′({fmt(a)}), does not exist. The graph
        has a corner there.
      </>
    );
  } else if (right.kind === 'infinite' || left.kind === 'infinite') {
    callout = (
      <>
        The quotients grow without bound (right: {describeLimit(right, fmt)}, left: {describeLimit(left, fmt)}). The
        tangent is vertical, and f′({fmt(a)}) does not exist as a number.
      </>
    );
  } else {
    callout = (
      <>
        Right-hand quotients: {describeLimit(right, fmt)}; left-hand: {describeLimit(left, fmt)}. Without a common
        limit there is no derivative at x = {fmt(a)}.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-grab touch-none active:cursor-grabbing"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="Graph of f with a point P, a second point Q, the secant line through them and the tangent line at P"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
      />
      <DemoControls>
        <FunctionInput
          value={source}
          presets={PRESETS}
          onChange={(src, e) => {
            setSource(src);
            setExpr(e);
            const preset = PRESETS.find((p) => p.value === src);
            if (preset) setA(preset.a);
            setH(1);
            setAnimating(false);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(a, 3)} label="a (drag P)" />
          <DemoStat value={fmt(h, 3)} label="h (drag Q)" />
          <DemoStat value={fmt(q, 6)} label="secant slope Δy/Δx" />
          <DemoStat
            value={exact !== null ? fmt(exact, 6) : 'none'}
            label="f′(a), the tangent slope"
            alarming={exact === null}
          />
        </div>
        <p className="font-mono text-sm text-muted-foreground">
          f′(x) = <span className="text-foreground"><MathText>{dText}</MathText></span>
        </p>
        <LabeledSlider
          label="h"
          value={h}
          displayValue={fmt(h, 3)}
          min={-2}
          max={2}
          step={0.001}
          onValueChange={(v) => {
            setAnimating(false);
            setH(Math.abs(v) < 1e-3 ? (v < 0 ? -1e-3 : 1e-3) : v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (animating) setAnimating(false);
              else {
                phaseRef.current = 1;
                setH(1);
                setAnimating(true);
              }
            }}
          >
            {animating ? 'Stop' : 'Animate h → 0 from both sides'}
          </ActionButton>
          <ToggleButton pressed={showTangent} onPressedChange={setShowTangent} tone="rose">
            Show the tangent
          </ToggleButton>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-[11px] tabular-nums sm:text-xs">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-2 font-normal">h</th>
                <th className="py-1 pr-2 font-normal">[f(a + h) − f(a)]/h</th>
                <th className="py-1 font-normal">[f(a − h) − f(a)]/(−h)</th>
              </tr>
            </thead>
            <tbody>
              {TABLE_STEPS.map((step, k) => (
                <tr key={step} className="border-t border-border/50">
                  <td className="py-0.5 pr-2 text-muted-foreground">{k < 4 ? String(step) : `10⁻${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]}`}</td>
                  <td className="py-0.5 pr-2">
                    <Digits value={(f(a + step) - fa) / step} exact={exact} />
                  </td>
                  <td className="py-0.5">
                    <Digits value={(f(a - step) - fa) / -step} exact={exact} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoNote>
          Drag P along the curve and Q towards it, or type your own function. Bold digits already agree with f′(a),
          which comes from differentiating the formula symbolically. Each tenfold cut in h buys about one more correct
          digit; push h much below 10⁻⁸ and rounding error in f(a + h) − f(a) starts to eat the digits again.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
