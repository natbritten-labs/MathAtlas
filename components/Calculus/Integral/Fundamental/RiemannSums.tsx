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
  OptionGroup,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange } from '@/lib/calculus/limits';
import { integrate, riemannSum } from '@/lib/calculus/numeric';
import { riemannPieces } from '@/lib/calculus/accumulation';
import { withZero } from '@/components/Calculus/Differential/Derivative/panels';

/**
 * Riemann sums. Chop [a, b] into n strips, stand a rectangle on each (its
 * height sampled at the left end, the right end, the middle, or the highest
 * or lowest point), and add up height × width, counting rectangles below the
 * axis as negative. As n grows every rule closes in on the same number, the
 * integral. The small plot tracks the sum against n on a log scale.
 */

const HEIGHT = 400;
const N_MAX = 500;
const LOG_MAX = Math.log10(N_MAX);

type Rule = 'left' | 'right' | 'midpoint' | 'trapezoid' | 'upper' | 'lower';

const RULES: { value: Rule; label: string }[] = [
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
  { value: 'midpoint', label: 'Midpoint' },
  { value: 'trapezoid', label: 'Trapezoid' },
  { value: 'upper', label: 'Upper' },
  { value: 'lower', label: 'Lower' },
];

interface Preset {
  label: string;
  value: string;
  range: [number, number];
  a: number;
  b: number;
}

const PRESETS: Preset[] = [
  { label: 'x²', value: 'x^2', range: [-0.5, 2.5], a: 0, b: 2 },
  { label: 'sin x', value: 'sin(x)', range: [-0.5, 7], a: 0, b: 5 },
  { label: '√x', value: 'sqrt(x)', range: [-0.3, 4.5], a: 0, b: 4 },
  { label: 'e^(−x²)', value: 'e^(-x^2)', range: [-3, 3], a: -2, b: 2 },
  { label: 'x³ − 3x', value: 'x^3 - 3x', range: [-2.4, 2.4], a: -1.5, b: 2 },
  { label: '1/x', value: '1/x', range: [-0.3, 5], a: 1, b: 4 },
];

const fmt = (v: number, d = 6) => (Number.isFinite(v) ? formatNumber(Math.abs(v) < 1e-12 ? 0 : v, d).replace('-', '−') : '—');

export function RiemannSums() {
  const [source, setSource] = useState(PRESETS[0].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].value));
  const [range, setRange] = useState<[number, number]>(PRESETS[0].range);
  const [a, setA] = useState(PRESETS[0].a);
  const [b, setB] = useState(PRESETS[0].b);
  const [logN, setLogN] = useState(Math.log10(4));
  const [rule, setRule] = useState<Rule>('left');
  const [refining, setRefining] = useState(false);
  const clockRef = useRef(0);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<'a' | 'b' | null>(null);

  const n = Math.max(1, Math.round(10 ** logN));
  const m = useMemo(() => {
    const f = compile1(expr);
    const [y0, y1] = withZero(autoRange(f, range[0], range[1]));
    return { f, box: { xMin: range[0], xMax: range[1], yMin: y0, yMax: y1 } };
  }, [expr, range]);

  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const sign = a <= b ? 1 : -1;
  const exact = useMemo(() => integrate(m.f, a, b, 1e-11), [m, a, b]);
  const pieces = useMemo(() => (hi > lo ? riemannPieces(m.f, lo, hi, n, rule) : []), [m, lo, hi, n, rule]);
  const sum = hi > lo ? sign * riemannSum(m.f, lo, hi, n, rule) : 0;
  const error = sum - exact;

  // the sum against n, on a log grid
  const history = useMemo(() => {
    if (!(hi > lo)) return [];
    const out: [number, number][] = [];
    let prev = 0;
    for (let i = 0; i <= 70; i++) {
      const k = Math.max(1, Math.round(10 ** ((LOG_MAX * i) / 70)));
      if (k === prev) continue;
      prev = k;
      out.push([k, sign * riemannSum(m.f, lo, hi, k, rule)]);
    }
    return out;
  }, [m, lo, hi, rule, sign]);

  useAnimationFrame((dt) => {
    clockRef.current += dt;
    if (clockRef.current < 0.7) return;
    clockRef.current = 0;
    const next = Math.min(N_MAX, n * 2);
    setLogN(Math.log10(next));
    if (next >= N_MAX || n * 2 > N_MAX) setRefining(false);
  }, refining);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView(m.box, width, height);
      viewRef.current = v;
      clear(ctx, v);
      drawAxes(ctx, v, { xLabel: 'x', piTicks: source === 'sin(x)' });
      const zero = v.sy(0);
      const outline = n <= 120;
      for (const p of pieces) {
        const x0 = v.sx(p.x0);
        const x1 = v.sx(p.x1);
        const y0 = clamp(v.sy(Number.isFinite(p.y0) ? p.y0 : 0), -10, height + 10);
        const y1 = clamp(v.sy(Number.isFinite(p.y1) ? p.y1 : 0), -10, height + 10);
        const positive = (p.y0 + p.y1) / 2 >= 0;
        ctx.fillStyle = positive ? 'rgba(129, 140, 248, 0.42)' : 'rgba(244, 63, 94, 0.36)';
        ctx.beginPath();
        ctx.moveTo(x0, zero);
        ctx.lineTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1, zero);
        ctx.closePath();
        ctx.fill();
        if (outline) {
          ctx.strokeStyle = positive ? 'rgba(165, 180, 252, 0.9)' : 'rgba(251, 113, 133, 0.9)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
      // sample points for the point-sampled rules
      if (n <= 60 && (rule === 'left' || rule === 'right' || rule === 'midpoint'))
        for (const p of pieces) {
          const sx = rule === 'left' ? p.x0 : rule === 'right' ? p.x1 : (p.x0 + p.x1) / 2;
          drawPoint(ctx, v, sx, p.y0, { color: INK.white, r: n <= 20 ? 3.5 : 2.5 });
        }
      for (const [x, name] of [
        [a, 'a'],
        [b, 'b'],
      ] as const) {
        drawSegment(ctx, v, x, v.yMin, x, v.yMax, { color: 'rgba(253, 230, 138, 0.35)', width: 1 });
        ctx.save();
        ctx.shadowColor = INK.highlight;
        ctx.shadowBlur = 10;
        drawPoint(ctx, v, x, 0, { color: INK.highlight, r: 6.5 });
        ctx.restore();
        drawLabel(ctx, v, name, x, 0, { color: INK.highlight, dx: 6, dy: 8, baseline: 'top', font: 'italic 14px ui-serif, Georgia, serif' });
      }
      drawScreenText(ctx, `f(x) = ${toText(expr)}`, 10, 8, { color: INK.f });
      drawScreenText(ctx, `${n} ${rule} ${rule === 'trapezoid' ? 'trapezoids' : 'rectangles'}: ${fmt(sum, 7)}`, 10, 26, { color: INK.areaStrong });
    },
    [m, pieces, a, b, n, rule, sum, expr, source]
  );

  const { canvasRef: convRef } = useCanvas(
    (ctx, width, height) => {
      const ys = history.map((h) => h[1]).filter(Number.isFinite);
      if (!ys.length) {
        clear(ctx, { width, height });
        return;
      }
      let lo2 = Math.min(exact, ...ys);
      let hi2 = Math.max(exact, ...ys);
      const pad = (hi2 - lo2) * 0.12 || Math.abs(exact) * 0.1 || 1;
      lo2 -= pad;
      hi2 += pad;
      const v = makeView({ xMin: -0.15, xMax: LOG_MAX + 0.1, yMin: lo2, yMax: hi2 }, width, height);
      clear(ctx, v);
      drawAxes(ctx, v, { xStep: 1, labels: false });
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (const k of [1, 10, 100]) ctx.fillText(`n = ${k}`, v.sx(Math.log10(k)), height - 4);
      drawSegment(ctx, v, v.xMin, exact, v.xMax, exact, { color: INK.good, width: 1.5, dash: [6, 4] });
      drawLabel(ctx, v, `∫ = ${fmt(exact, 6)}`, LOG_MAX, exact, { color: INK.good, align: 'right', dx: -4, dy: -4 });
      ctx.strokeStyle = INK.areaStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      history.forEach(([k, s], i) => {
        const px = v.sx(Math.log10(k));
        const py = v.sy(s);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      });
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = INK.areaStrong;
      ctx.shadowBlur = 10;
      drawPoint(ctx, v, Math.log10(n), sum, { color: INK.white, r: 5 });
      ctx.restore();
      drawScreenText(ctx, 'the sum as n grows', 10, 8, { color: INK.areaStrong });
    },
    [history, exact, n, sum]
  );

  const choose = (src: string, e: Expr) => {
    setSource(src);
    setExpr(e);
    const p = PRESETS.find((q) => q.value === src);
    if (p) {
      setRange(p.range);
      setA(p.a);
      setB(p.b);
    } else {
      setRange([-4, 4]);
      setA(-2);
      setB(2);
    }
  };

  const drag = (px: number) => {
    const v = viewRef.current;
    if (!v || !dragRef.current) return;
    const x = clamp(v.wx(px), range[0], range[1]);
    if (dragRef.current === 'a') setA(x);
    else setB(x);
  };

  const pole = pieces.some((p) => !Number.isFinite(p.y0) || !Number.isFinite(p.y1)) || !Number.isFinite(exact);

  return (
    <DemoFrame embedId="riemann-sums">
      <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-ew-resize"
          style={{ height: HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Graph of f(x) = ${toText(expr)} on [${fmt(lo, 3)}, ${fmt(hi, 3)}] with ${n} ${rule} Riemann rectangles; area above the axis in indigo, below in rose.`}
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
        <canvas
          ref={convRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`The ${rule} sum plotted against the number of rectangles on a log scale, approaching the integral ${fmt(exact, 5)}.`}
        />
      </div>
      <DemoControls>
        <FunctionInput value={source} presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))} onChange={choose} />
        <OptionGroup aria-label="Sampling rule" value={rule} onValueChange={setRule} options={RULES} />
        <LabeledSlider
          label="Number of pieces n"
          value={logN}
          displayValue={n}
          min={0}
          max={LOG_MAX}
          step={0.005}
          tone="indigo"
          onValueChange={(v) => {
            setRefining(false);
            setLogN(v);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(sum, 8)} label={`${rule} sum, n = ${n}`} tone="indigo" />
          <DemoStat value={fmt(exact, 8)} label="integral (adaptive Simpson)" tone="emerald" />
          <DemoStat value={fmt(error, 3)} label="error = sum − integral" alarming={Math.abs(error) > 0.05 * (1 + Math.abs(exact))} />
        </div>
        <DemoCallout>
          {pole ? (
            <>f is not finite somewhere on [a, b], so these sums do not converge to an ordinary integral. Move a and b.</>
          ) : rule === 'midpoint' || rule === 'trapezoid' ? (
            <>
              The {rule} rule’s error shrinks like 1/n²: double n and the error falls about fourfold. Midpoint errors are
              typically about half the trapezoid errors and of the opposite sign.
            </>
          ) : rule === 'upper' || rule === 'lower' ? (
            <>
              {rule === 'upper' ? 'Upper sums sit above' : 'Lower sums sit below'} the integral for every n. Squeezing the
              upper and lower sums together is how Riemann defined the integral.
            </>
          ) : (
            <>
              Left and right sums have errors that shrink like 1/n: double n and the error roughly halves. Each extra
              rectangle fixes less of the gap than the one before.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setLogN(0);
              clockRef.current = 0.3;
              setRefining(true);
            }}
          >
            Refine: double n
          </ActionButton>
        </div>
        <DemoNote>
          Drag a and b along the axis (b may pass a: then the integral changes sign). Upper and lower sums take the largest
          and smallest of 17 samples in each strip, which is exact for monotone pieces and very close otherwise.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
