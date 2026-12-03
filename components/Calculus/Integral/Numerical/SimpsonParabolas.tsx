'use client';

import React, { useMemo, useState } from 'react';
import {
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
  drawPoint,
  drawScreenText,
  makeView,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, parse } from '@/lib/calculus/expr';
import { integrate } from '@/lib/calculus/numeric';
import { parabolaThrough, quadrature, type QuadratureRule } from '@/lib/calculus/quadrature';
import { MathText } from '@/components/shared/MathText';

/**
 * Five ways to estimate an integral from n samples, drawn as the shapes they
 * really integrate: flat-topped rectangles (left, right, midpoint), straight
 * trapezoids, and Simpson’s parabolas, each arc passing through three
 * consecutive samples. The error against a high-accuracy value is live.
 */

const HEIGHT = 400;

const PRESETS = [
  { label: 'e^(−x²)', value: 'e^(-x^2)', a: -2, b: 2 },
  { label: 'sin x + 1.2', value: 'sin(x) + 1.2', a: 0, b: 6 },
  { label: 'x³ − 3x + 3', value: 'x^3 - 3x + 3', a: -2, b: 2 },
  { label: '√x', value: 'sqrt(x)', a: 0, b: 4 },
  { label: '1/(1 + x²)', value: '1/(1+x^2)', a: -3, b: 3 },
];

const RULES: { value: QuadratureRule; label: string }[] = [
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
  { value: 'midpoint', label: 'Midpoint' },
  { value: 'trapezoid', label: 'Trapezoid' },
  { value: 'simpson', label: 'Simpson' },
];

const fmt = (v: number, d = 6) => (Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : '—');
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 1.23×10⁻⁴ */
function sci(v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  let e = Math.floor(Math.log10(Math.abs(v)));
  let m = v / 10 ** e;
  if (Math.abs(m) >= 9.995) {
    m /= 10;
    e += 1;
  }
  const exp = (e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map((d) => SUP[+d]).join('');
  return `${m.toFixed(2)}×10${exp}`.replace('-', '−');
}

export function SimpsonParabolas() {
  const [source, setSource] = useState('e^(-x^2)');
  const [a, setA] = useState(-2);
  const [b, setB] = useState(2);
  const [n, setN] = useState(4);
  const [rule, setRule] = useState<QuadratureRule>('simpson');

  const f = useMemo(() => compile1(parse(source)), [source]);
  const exact = useMemo(() => integrate(f, a, b, 1e-12), [f, a, b]);
  const m = rule === 'simpson' && n % 2 ? n + 1 : n;
  const estimate = quadrature(f, a, b, m, rule);
  const error = estimate - exact;
  const allErrors = RULES.map((r) => ({ ...r, err: quadrature(f, a, b, r.value === 'simpson' && n % 2 ? n + 1 : n, r.value) - exact }));

  const box = useMemo(() => {
    let lo = 0;
    let hi = 0;
    for (let i = 0; i <= 300; i++) {
      const y = f(a + ((b - a) * i) / 300);
      if (Number.isFinite(y)) {
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
    }
    lo = Math.max(lo, -20);
    hi = Math.min(hi, 20);
    const pad = Math.max(0.2, (hi - lo) * 0.15);
    const px = (b - a) * 0.08;
    return { xMin: a - px, xMax: b + px, yMin: lo - (lo < 0 ? pad : pad * 0.4), yMax: hi + pad };
  }, [f, a, b]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view: PlotView = makeView(box, width, height);
      clear(ctx, { width, height });
      drawAxes(ctx, view, { xLabel: 'x' });
      const h = (b - a) / m;
      const y0 = view.sy(0);
      const fillFor = (v: number, alt: boolean) =>
        v >= 0 ? (alt ? 'rgba(129, 140, 248, 0.42)' : 'rgba(129, 140, 248, 0.28)') : alt ? 'rgba(244, 63, 94, 0.38)' : 'rgba(244, 63, 94, 0.25)';
      const sy = (y: number) => clamp(view.sy(y), -height, 2 * height);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = INK.areaStrong;

      if (rule === 'simpson') {
        for (let k = 0; k < m / 2; k++) {
          const x0 = a + 2 * k * h;
          const x1 = x0 + h;
          const x2 = x1 + h;
          const p = parabolaThrough(x0, f(x0), x1, f(x1), x2, f(x2));
          const path = new Path2D();
          path.moveTo(view.sx(x0), y0);
          for (let i = 0; i <= 40; i++) {
            const x = x0 + ((x2 - x0) * i) / 40;
            path.lineTo(view.sx(x), sy(p(x)));
          }
          path.lineTo(view.sx(x2), y0);
          path.closePath();
          ctx.fillStyle = fillFor(p(x1), k % 2 === 1);
          ctx.fill(path);
          ctx.stroke(path);
          // the arc itself, extended a little to show it is a whole parabola
          ctx.save();
          ctx.strokeStyle = INK.violet;
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const x = x0 - h * 0.35 + ((x2 - x0 + h * 0.7) * i) / 40;
            if (i) ctx.lineTo(view.sx(x), sy(p(x)));
            else ctx.moveTo(view.sx(x), sy(p(x)));
          }
          ctx.stroke();
          ctx.restore();
        }
      } else {
        for (let i = 0; i < m; i++) {
          const x0 = a + i * h;
          const x1 = x0 + h;
          const path = new Path2D();
          path.moveTo(view.sx(x0), y0);
          let mid: number;
          if (rule === 'trapezoid') {
            path.lineTo(view.sx(x0), sy(f(x0)));
            path.lineTo(view.sx(x1), sy(f(x1)));
            mid = (f(x0) + f(x1)) / 2;
          } else {
            const xs = rule === 'left' ? x0 : rule === 'right' ? x1 : (x0 + x1) / 2;
            mid = f(xs);
            path.lineTo(view.sx(x0), sy(mid));
            path.lineTo(view.sx(x1), sy(mid));
          }
          path.lineTo(view.sx(x1), y0);
          path.closePath();
          ctx.fillStyle = fillFor(mid, i % 2 === 1);
          ctx.fill(path);
          ctx.stroke(path);
        }
      }
      drawFunction(ctx, view, f, { color: INK.f, width: 2.4 });
      // the samples the rule uses
      for (let i = 0; i <= m; i++) {
        const xs: number[] = [];
        if (rule === 'midpoint') {
          if (i < m) xs.push(a + (i + 0.5) * h);
        } else if ((rule === 'left' && i < m) || (rule === 'right' && i > 0) || rule === 'trapezoid' || rule === 'simpson') {
          xs.push(a + i * h);
        }
        for (const x of xs) {
          const y = f(x);
          if (Number.isFinite(y)) drawPoint(ctx, view, x, y, { color: INK.white, r: 3.5 });
        }
      }
      drawScreenText(ctx, rule === 'simpson' ? 'dashed: the parabola through each three samples' : '', 10, 8, { color: INK.violet });
    },
    [f, a, b, m, rule, box]
  );

  const verdict = (() => {
    if (!Number.isFinite(error)) return 'The function is not finite at some sample, so the rule cannot be applied here.';
    const best = [...allErrors].sort((p, q) => Math.abs(p.err) - Math.abs(q.err))[0];
    return `With n = ${n}, the most accurate rule here is ${best.label.toLowerCase()} (error ${sci(Math.abs(best.err))}).`;
  })();

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`The ${rule} rule with ${m} panels applied to ${source} on [${a}, ${b}]`}
        className="block w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <FunctionInput
          value={source}
          onChange={(src) => {
            setSource(src);
            const p = PRESETS.find((q) => q.value === src);
            if (p) {
              setA(p.a);
              setB(p.b);
            }
          }}
          presets={PRESETS}
        />
        <OptionGroup aria-label="Rule" value={rule} onValueChange={setRule} options={RULES} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(estimate)} label={`${RULES.find((r) => r.value === rule)!.label} estimate`} />
          <DemoStat value={fmt(exact)} label="true value (adaptive, 10⁻¹² tolerance)" />
          <DemoStat value={sci(error)} label="error = estimate − true" alarming={Math.abs(error) > 0.05 * Math.max(1e-9, Math.abs(exact))} />
          <DemoStat value={rule === 'midpoint' || rule === 'left' || rule === 'right' ? m : m + 1} label="function evaluations" />
        </div>
        <DemoCallout>
          <div><MathText>{verdict}</MathText></div>
          <div className="mt-1 grid grid-cols-2 gap-x-4 font-mono text-xs sm:grid-cols-5">
            {allErrors.map((r) => (
              <span key={r.value} className={r.value === rule ? 'text-foreground' : 'text-muted-foreground'}>
                {r.label}: {sci(Math.abs(r.err))}
              </span>
            ))}
          </div>
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Panels n" value={n} min={1} max={40} onValueChange={setN} displayValue={rule === 'simpson' && n % 2 ? `${n} → ${n + 1}` : n} />
          <LabeledSlider label="a" value={a} min={-5} max={5} step={0.1} onValueChange={(v) => setA(Math.min(v, b - 0.2))} displayValue={a.toFixed(1)} />
          <LabeledSlider label="b" value={b} min={-5} max={5} step={0.1} onValueChange={(v) => setB(Math.max(v, a + 0.2))} displayValue={b.toFixed(1)} />
        </div>
        <DemoNote>
          Simpson’s rule needs an even number of panels (they are used in pairs), so an odd n is rounded up. Pink
          marks area below the axis, which counts as negative. The polynomial preset is a cubic, which Simpson
          integrates exactly: its parabolas miss the curve, but the misses cancel.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
