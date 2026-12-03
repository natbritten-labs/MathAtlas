'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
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
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { compile1, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { lhopitalStages } from '@/lib/calculus/approximation';
import { MathText } from '@/components/shared/MathText';

/**
 * L’Hôpital’s rule up close. Two functions f and g both vanish at a, so f/g
 * is 0/0 there. Zoom in on (a, 0): both graphs straighten into their tangent
 * lines, and the ratio of two straight lines through the same point is the
 * ratio of their slopes, f′(a)/g′(a). The parametric curve (g(x), f(x))
 * passes through the origin with exactly that slope. When the slopes are both
 * 0 too, the curves look like parabolas instead and the rule is applied again.
 */

const HEIGHT = 380;

interface Preset {
  label: string;
  f: string;
  g: string;
  a: number;
  w: number;
}

const PRESETS: Preset[] = [
  { label: 'sin x / x', f: 'sin(x)', g: 'x', a: 0, w: 3 },
  { label: '(eˣ − 1)/x', f: 'e^x - 1', g: 'x', a: 0, w: 2 },
  { label: '(1 − cos x)/x²', f: '1 - cos(x)', g: 'x^2', a: 0, w: 3 },
  { label: 'ln x / (x − 1)', f: 'ln(x)', g: 'x - 1', a: 1, w: 0.9 },
  { label: '(x³ − 8)/(x − 2)', f: 'x^3 - 8', g: 'x - 2', a: 2, w: 1.5 },
];

const fmt = (v: number, d = 5) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : v > 0 ? '∞' : v < 0 ? '−∞' : '—');
const primes = (k: number) => (k === 0 ? '' : k === 1 ? '′' : k === 2 ? '″' : k === 3 ? '‴' : `⁽${k}⁾`);
const factorial = (k: number): number => (k <= 1 ? 1 : k * factorial(k - 1));

export function LHopital() {
  const [preset, setPreset] = useState(PRESETS[0]);
  const [fSrc, setFSrc] = useState(PRESETS[0].f);
  const [gSrc, setGSrc] = useState(PRESETS[0].g);
  const [fExpr, setFExpr] = useState<Expr>(() => parse(PRESETS[0].f));
  const [gExpr, setGExpr] = useState<Expr>(() => parse(PRESETS[0].g));
  const [zoom, setZoom] = useState(0.3);

  const a = preset.a;
  const m = useMemo(() => {
    const stages = lhopitalStages(fExpr, gExpr, a);
    const last = stages[stages.length - 1];
    const k = last.order;
    const zeroZero = stages.length > 1;
    const limit = last.numAt / last.denAt;
    return {
      f: compile1(fExpr),
      g: compile1(gExpr),
      fk: compile1(last.num),
      gk: compile1(last.den),
      stages,
      k,
      cf: last.numAt,
      cg: last.denAt,
      zeroZero,
      limit,
    };
  }, [fExpr, gExpr, a]);

  const w = preset.w * 10 ** -zoom;
  const xs = a + w / 2;
  const fx = m.f(xs);
  const gx = m.g(xs);
  const ratio = fx / gx;
  const stageRatio = m.fk(xs) / m.gk(xs);
  // vertical scale: the size of the k-th order terms at the edge of the window
  const Y = m.zeroZero
    ? (Math.max(Math.abs(m.cf), Math.abs(m.cg), 1e-12) * w ** m.k) / factorial(m.k) * 1.35
    : Math.max(Math.abs(m.f(a)), Math.abs(m.g(a)), 1) * 1.6;

  const { canvasRef: graphRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView({ xMin: a - w, xMax: a + w, yMin: -Y, yMax: Y }, width, height);
      clear(ctx, v);
      drawAxes(ctx, v, { xLabel: 'x', labels: true });
      if (m.zeroZero) {
        // the k-th order models c·(x − a)^k / k!
        const model = (c: number) => (x: number) => (c * (x - a) ** m.k) / factorial(m.k);
        drawFunction(ctx, v, model(m.cf), { color: 'rgba(56, 189, 248, 0.6)', width: 1.25, dash: [6, 5] });
        drawFunction(ctx, v, model(m.cg), { color: 'rgba(52, 211, 153, 0.6)', width: 1.25, dash: [6, 5] });
      }
      drawFunction(ctx, v, m.g, { color: INK.good, width: 2.5 });
      drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
      drawSegment(ctx, v, xs, 0, xs, fx, { color: 'rgba(56, 189, 248, 0.7)', width: 3 });
      drawSegment(ctx, v, xs + (v.xMax - v.xMin) * 0.006, 0, xs + (v.xMax - v.xMin) * 0.006, gx, { color: 'rgba(52, 211, 153, 0.7)', width: 3 });
      drawPoint(ctx, v, xs, fx, { color: INK.f, r: 4.5 });
      drawPoint(ctx, v, xs, gx, { color: INK.good, r: 4.5 });
      drawPoint(ctx, v, a, 0, { color: INK.white, r: 5, hollow: true });
      drawLabel(ctx, v, 'a', a, 0, { dx: -4, dy: 6, align: 'right', baseline: 'top', font: 'italic 13px ui-serif, Georgia, serif' });
      drawScreenText(ctx, `f(x) = ${toText(fExpr)}`, 10, 8, { color: INK.f });
      drawScreenText(ctx, `g(x) = ${toText(gExpr)}`, 10, 26, { color: INK.good });
      drawScreenText(ctx, `window ±${fmt(w, 3)}`, width - 10, 8, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
      if (m.zeroZero)
        drawScreenText(ctx, m.k === 1 ? 'dashed: tangent lines' : `dashed: ${m.k === 2 ? 'parabolas' : 'order-' + m.k + ' terms'} c(x − a)${m.k === 2 ? '²' : m.k === 3 ? '³' : '^' + m.k}/${m.k}!`, width - 10, 26, {
          color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif',
        });
    },
    [m, a, w, Y, xs, fx, gx, fExpr, gExpr]
  );

  const { canvasRef: paramRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView({ xMin: -Y, xMax: Y, yMin: -Y, yMax: Y }, width, height, { equal: true });
      clear(ctx, v);
      drawAxes(ctx, v, { xLabel: 'g', yLabel: 'f', labels: false });
      if (Number.isFinite(m.limit)) drawLine(ctx, v, 0, 0, m.limit, { color: 'rgba(253, 230, 138, 0.55)', width: 1.5, dash: [6, 5] });
      // the curve (g(x), f(x)) for x across the window
      ctx.save();
      ctx.strokeStyle = INK.violet;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let open = false;
      for (let i = 0; i <= 400; i++) {
        const x = a - w + (2 * w * i) / 400;
        const px = v.sx(m.g(x));
        const py = v.sy(m.f(x));
        if (!Number.isFinite(px) || !Number.isFinite(py) || Math.abs(px) > 4 * width || Math.abs(py) > 4 * height) {
          open = false;
          continue;
        }
        if (open) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
        open = true;
      }
      ctx.stroke();
      ctx.restore();
      if (Number.isFinite(fx) && Number.isFinite(gx)) {
        drawSegment(ctx, v, 0, 0, gx, fx, { color: INK.white, width: 1.5 });
        drawPoint(ctx, v, gx, fx, { color: INK.white, r: 5 });
        drawLabel(ctx, v, `slope f/g = ${fmt(ratio, 4)}`, gx, fx, { dx: 8, dy: 0, baseline: 'middle' });
      }
      drawPoint(ctx, v, 0, 0, { color: INK.highlight, r: 4 });
      drawScreenText(ctx, 'the curve (g(x), f(x))', 10, 8, { color: INK.violet });
      if (Number.isFinite(m.limit)) drawScreenText(ctx, `slope at the origin: ${fmt(m.limit, 5)}`, 10, 26, { color: INK.highlight });
    },
    [m, a, w, Y, fx, gx, ratio]
  );

  const choose = (p: Preset) => {
    setPreset(p);
    setFSrc(p.f);
    setGSrc(p.g);
    setFExpr(parse(p.f));
    setGExpr(parse(p.g));
    setZoom(0.3);
  };

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={graphRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Graphs of f(x) = ${toText(fExpr)} and g(x) = ${toText(gExpr)} near x = ${a}, zoomed to a window of half-width ${fmt(w, 3)}.`}
        />
        <canvas
          ref={paramRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The parametric curve with coordinates g of x and f of x, passing through the origin; its slope there is the limit of f over g."
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => choose(p)}
              className={
                'rounded-full border px-2.5 py-0.5 font-mono text-xs transition-colors ' +
                (p === preset && fSrc === p.f && gSrc === p.g ? 'border-primary bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-muted')
              }
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FunctionInput label="f(x) =" value={fSrc} onChange={(s, e) => { setFSrc(s); setFExpr(e); }} />
          <FunctionInput label="g(x) =" value={gSrc} onChange={(s, e) => { setGSrc(s); setGExpr(e); }} />
        </div>
        <LabeledSlider
          label="Zoom in on x = a"
          value={zoom}
          displayValue={`×${fmt(10 ** zoom, 3)}`}
          min={0}
          max={4}
          step={0.01}
          onValueChange={setZoom}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(xs, 6)} label="x = a + (window)/2" />
          <DemoStat value={fmt(ratio, 7)} label="f(x)/g(x)" />
          <DemoStat value={fmt(stageRatio, 7)} label={`f${primes(m.k)}(x)/g${primes(m.k)}(x)`} tone="rose" />
          <DemoStat value={fmt(m.limit, 7)} label="the limit" tone="amber" />
        </div>
        <DemoCallout>
          {!m.zeroZero ? (
            <>
              This is not a 0/0 form: f(a) = {fmt(m.stages[0].numAt)} and g(a) = {fmt(m.stages[0].denAt)}, so the limit is
              simply f(a)/g(a) = {fmt(m.limit)}. L’Hôpital’s rule does not apply, and using it here would give a wrong answer.
            </>
          ) : (
            <>
              {m.stages.map((s, i) => (
                <span key={i} className="block font-mono text-xs">
                  {i === 0 ? 'f/g' : `round ${i}: f${primes(i)}/g${primes(i)}`} = (<MathText>{toText(s.num)}</MathText>) / (<MathText>{toText(s.den)}</MathText>) → {fmt(s.numAt)} / {fmt(s.denAt)}
                </span>
              ))}
              <span className="mt-1 block">
                {m.k === 1
                  ? `Zoomed in, both curves are straight lines through (${fmt(a)}, 0), and their heights at any x have ratio f′(a)/g′(a) = ${fmt(m.limit)}.`
                  : `The first derivatives vanish too, so both curves are flat at a and look like parabolas; their ratio is the ratio of the second derivatives, ${fmt(m.limit)}.`}
              </span>
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The rule differentiates f and g separately (not the quotient f/g). The vertical scale grows with the zoom like
          (window)<sup>k</sup>, where k is the number of rounds needed, so the shapes stay visible. Type your own f and g; the point a
          comes from the last preset you chose.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
