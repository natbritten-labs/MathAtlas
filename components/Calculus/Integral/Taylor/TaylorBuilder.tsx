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
  shadeArea,
  useAnimationFrame,
  useCanvas,
  type PlotBox,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, parse, type Expr } from '@/lib/calculus/expr';
import { TREE_CAP, jet, taylorCoefficients, taylorEval } from '@/lib/calculus/taylor';
import { MathText } from '@/components/shared/MathText';

/**
 * A Taylor polynomial builder. Type any f, drag the centre a, and add terms
 * one at a time: Pₙ(x) = ∑ f⁽ᵏ⁾(a)/k!·(x − a)ᵏ hugs f ever more tightly near
 * a. The band between f and Pₙ is shaded, and a strip underneath plots
 * log₁₀|f − Pₙ| so the reader sees the error fall by orders of magnitude
 * inside the interval of convergence and explode outside it. Coefficients
 * come from exact symbolic derivatives while their formulas stay small, and
 * from power-series arithmetic after that. The flat function e^(−1/x²) is a
 * preset: every derivative at 0 vanishes, so every Pₙ is 0.
 */

const HEIGHT = 470;
const N_MAX = 30;
const STRIP = 0.3; // fraction of the canvas for the error strip
const LOG_MIN = -16;
const LOG_MAX = 2;

interface Preset {
  id: string;
  label: string;
  src: string;
  box: PlotBox;
  a: number;
  probe: number;
}

const PRESETS: Preset[] = [
  { id: 'sin', label: 'sin x', src: 'sin(x)', box: { xMin: -9, xMax: 9, yMin: -2.6, yMax: 2.6 }, a: 0, probe: 4 },
  { id: 'cos', label: 'cos x', src: 'cos(x)', box: { xMin: -9, xMax: 9, yMin: -2.6, yMax: 2.6 }, a: 0, probe: 4 },
  { id: 'exp', label: 'eˣ', src: 'e^x', box: { xMin: -5, xMax: 4, yMin: -2, yMax: 12 }, a: 0, probe: 2 },
  { id: 'ln', label: 'ln(1 + x)', src: 'ln(1 + x)', box: { xMin: -1.6, xMax: 3.4, yMin: -3.5, yMax: 2.5 }, a: 0, probe: 0.8 },
  { id: 'geo', label: '1/(1 − x)', src: '1/(1 - x)', box: { xMin: -2.5, xMax: 2.5, yMin: -3, yMax: 6 }, a: 0, probe: -0.6 },
  { id: 'sqrt', label: '√(1 + x)', src: 'sqrt(1 + x)', box: { xMin: -1.5, xMax: 4, yMin: -1, yMax: 3.5 }, a: 0, probe: 0.6 },
  { id: 'atan', label: 'arctan x', src: 'arctan(x)', box: { xMin: -3, xMax: 3, yMin: -2.2, yMax: 2.2 }, a: 0, probe: 0.7 },
  { id: 'flat', label: 'e^(−1/x²)', src: 'e^(-1/x^2)', box: { xMin: -3, xMax: 3, yMin: -0.6, yMax: 1.4 }, a: 0, probe: 1 },
  { id: 'tan', label: 'tan x', src: 'tan(x)', box: { xMin: -3.6, xMax: 3.6, yMin: -4, yMax: 4 }, a: 0, probe: 1 },
];

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sub = (n: number) => String(n).split('').map((d) => SUB[+d]).join('');
const sup = (n: number) => String(n).split('').map((d) => SUP[+d]).join('');

function fmt(v: number, digits = 6): string {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? '—' : '∞';
  if (v !== 0 && (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e6)) return v.toExponential(2).replace('-', '−');
  return Number(v.toPrecision(digits)).toString().replace('-', '−');
}

/** A coefficient as a small fraction when it is one (1/6, 17/315, 1/7!), else a decimal. */
function coefText(c: number): string {
  const s = Math.abs(c);
  // continued fraction convergents p/q of s
  let [h0, h1, k0, k1] = [0, 1, 1, 0];
  let x = s;
  for (let i = 0; i < 40; i++) {
    const t = Math.floor(x);
    [h0, h1] = [h1, t * h1 + h0];
    [k0, k1] = [k1, t * k1 + k0];
    if (k1 > 1e9 || h1 > 1e5) break;
    if (Math.abs(h1 / k1 - s) <= 1e-12 * s) {
      if (k1 === 1) return String(h1);
      let f = 1;
      for (let k = 2; k <= 13; k++) {
        f *= k;
        if (f === k1 && k >= 4) return `${h1}/${k}!`;
      }
      return `${h1}/${k1}`;
    }
    if (x === t) break;
    x = 1 / (x - t);
  }
  return fmt(s, 4);
}

function polynomialText(c: Float64Array, a: number, n: number): string {
  const base = Math.abs(a) < 1e-12 ? 'x' : `(x ${a > 0 ? '−' : '+'} ${fmt(Math.abs(a), 3)})`;
  const scale = Math.max(1e-300, ...Array.from(c.slice(0, n + 1)).map((v) => (Number.isFinite(v) ? Math.abs(v) : 0)));
  const parts: string[] = [];
  let shown = 0;
  let more = false;
  for (let k = 0; k <= n; k++) {
    const v = c[k];
    if (!Number.isFinite(v)) return 'undefined at the centre';
    if (Math.abs(v) <= 1e-13 * scale || v === 0) continue;
    if (shown === 8) {
      more = true;
      break;
    }
    const mag = coefText(v);
    const power = k === 0 ? '' : k === 1 ? base : `${base}${sup(k)}`;
    const body = k === 0 ? mag : mag === '1' ? power : `${mag}·${power}`;
    parts.push(`${shown === 0 ? (v < 0 ? '−' : '') : v < 0 ? ' − ' : ' + '}${body}`);
    shown++;
  }
  if (!parts.length) return '0';
  return parts.join('') + (more ? ' + …' : '');
}

export function TaylorBuilder() {
  const [src, setSrc] = useState(PRESETS[0].src);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].src));
  const [box, setBox] = useState<PlotBox>(PRESETS[0].box);
  const [a, setA] = useState(0);
  const [n, setN] = useState(3);
  const [probe, setProbe] = useState(PRESETS[0].probe);
  const [playing, setPlaying] = useState(false);
  const timer = useRef(0);

  const f = useMemo(() => compile1(expr), [expr]);
  const taylor = useMemo(() => taylorCoefficients(expr, a, N_MAX), [expr, a]);
  const c = taylor.c;
  const defined = Number.isFinite(c[0]) && Array.from(c.slice(0, n + 1)).every(Number.isFinite);
  const P = (x: number) => taylorEval(c, a, n, x);
  const Pprev = (x: number) => taylorEval(c, a, n - 1, x);
  const presetId = PRESETS.find((p) => p.src === src)?.id ?? null;

  // Lagrange: |f − Pₙ| ≤ max|f⁽ⁿ⁺¹⁾(t)|/(n + 1)! · |x − a|ⁿ⁺¹ over t between a and x (sampled)
  const lagrange = useMemo(() => {
    if (!defined || probe === a) return NaN;
    let M = 0;
    const samples = 40;
    for (let i = 0; i <= samples; i++) {
      const t = a + ((probe - a) * i) / samples;
      const J = jet(expr, t, n + 1);
      const v = Math.abs(J[n + 1]);
      if (Number.isNaN(v)) continue;
      M = Math.max(M, v);
    }
    return M * Math.abs(probe - a) ** (n + 1);
  }, [expr, a, n, probe, defined]);

  const fp = f(probe);
  const pp = P(probe);
  const err = Math.abs(fp - pp);
  const errEarlier = Math.abs(fp - taylorEval(c, a, Math.max(0, n - 4), probe));

  useAnimationFrame((dt) => {
    timer.current += dt;
    if (timer.current < 0.45) return;
    timer.current = 0;
    setN((v) => {
      if (v >= N_MAX) {
        setPlaying(false);
        return v;
      }
      return v + 1;
    });
  }, playing);

  const viewRef = useRef<PlotView | null>(null);
  const drag = useRef<'a' | 'probe' | null>(null);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const topH = Math.round(height * (1 - STRIP));
      const view = makeView(box, width, topH);
      viewRef.current = view;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, topH);
      ctx.clip();
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y', piTicks: presetId === 'sin' || presetId === 'cos', xStep: (presetId === 'sin' || presetId === 'cos') && width < 560 ? Math.PI : undefined });
      if (defined) {
        // the error band between f and Pₙ
        shadeArea(ctx, view, f, box.xMin, box.xMax, { base: P, positive: 'rgba(244, 63, 94, 0.11)', negative: 'rgba(244, 63, 94, 0.11)', n: 500 });
      }
      drawSegment(ctx, view, a, box.yMin, a, box.yMax, { color: 'rgba(129, 140, 248, 0.45)', dash: [4, 4], width: 1 });
      drawFunction(ctx, view, f, { color: INK.f, width: 2.6 });
      if (defined) {
        if (n > 0) drawFunction(ctx, view, Pprev, { color: 'rgba(129, 140, 248, 0.28)', width: 1.4 });
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawFunction(ctx, view, P, { color: 'rgba(129, 140, 248, 0.25)', width: 6 });
        ctx.restore();
        drawFunction(ctx, view, P, { color: INK.areaStrong, width: 2.4 });
      }
      // probe
      if (Number.isFinite(fp) && Number.isFinite(pp)) {
        drawSegment(ctx, view, probe, clamp(fp, box.yMin - 1, box.yMax + 1), probe, clamp(pp, box.yMin - 1, box.yMax + 1), { color: INK.bad, width: 2.5 });
      }
      drawSegment(ctx, view, probe, box.yMin, probe, box.yMax, { color: 'rgba(248, 250, 252, 0.18)', width: 1 });
      if (Number.isFinite(fp)) drawPoint(ctx, view, probe, fp, { color: INK.f, r: 5 });
      if (Number.isFinite(pp) && pp > box.yMin && pp < box.yMax) drawPoint(ctx, view, probe, pp, { color: INK.areaStrong, r: 5 });
      // centre
      const fa = f(a);
      if (Number.isFinite(fa)) drawPoint(ctx, view, a, fa, { color: INK.white, r: 5.5 });
      ctx.restore();

      // handles on the x-axis
      const axisY = clamp(view.sy(0), 12, topH - 12);
      ctx.save();
      ctx.translate(view.sx(a), axisY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = INK.areaStrong;
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 1.5;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.restore();
      drawScreenText(ctx, 'a', view.sx(a) + 9, axisY + 4, { color: INK.areaStrong, font: 'italic 13px ui-serif, Georgia, serif' });
      ctx.beginPath();
      ctx.arc(view.sx(probe), axisY, 5, 0, 2 * Math.PI);
      ctx.fillStyle = INK.white;
      ctx.fill();
      drawScreenText(ctx, 'x', view.sx(probe) + 8, axisY + 4, { color: INK.white, font: 'italic 13px ui-serif, Georgia, serif' });

      // legend
      drawScreenText(ctx, 'f(x)', 10, 8, { color: INK.f });
      drawScreenText(ctx, `P${sub(n)}(x)`, 10, 26, { color: INK.areaStrong });
      drawScreenText(ctx, '|f − Pₙ|', 10, 44, { color: '#fb7185' });
      if (!defined) drawLabel(ctx, view, 'f has no Taylor series at this centre', a, box.yMax, { color: INK.bad, dy: 20, align: 'center', baseline: 'top' });

      // ---- error strip: log₁₀|f − Pₙ|
      ctx.save();
      ctx.translate(0, topH);
      const sh = height - topH;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, 0, width, sh);
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, 0.5);
      ctx.lineTo(width, 0.5);
      ctx.stroke();
      const strip = makeView({ xMin: box.xMin, xMax: box.xMax, yMin: LOG_MIN - 1, yMax: LOG_MAX + 1 }, width, sh);
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      for (const e of [0, -4, -8, -12, -16]) {
        const y = strip.sy(e);
        ctx.strokeStyle = e === 0 ? INK.gridStrong : INK.grid;
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
        ctx.stroke();
        ctx.fillStyle = INK.muted;
        ctx.fillText(e === 0 ? '1' : `10⁻${String(-e).split('').map((d) => SUP[+d]).join('')}`, width - 6, y - 7);
      }
      if (defined) {
        const logErr = (x: number) => {
          const d = Math.abs(f(x) - P(x));
          if (!Number.isFinite(d)) return NaN;
          return clamp(Math.log10(Math.max(d, 1e-17)), LOG_MIN - 0.9, LOG_MAX + 0.9);
        };
        drawFunction(ctx, strip, logErr, { color: '#fb7185', width: 1.8, samples: 700 });
      }
      drawSegment(ctx, strip, a, strip.yMin, a, strip.yMax, { color: 'rgba(129, 140, 248, 0.45)', dash: [4, 4], width: 1 });
      drawSegment(ctx, strip, probe, strip.yMin, probe, strip.yMax, { color: 'rgba(248, 250, 252, 0.25)', width: 1 });
      drawScreenText(ctx, 'error |f(x) − Pₙ(x)|, log scale', 10, sh - 18, { color: '#fb7185', font: '11px ui-sans-serif, system-ui, sans-serif' });
      ctx.restore();
    },
    [f, c, a, n, probe, box, defined, presetId]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px] = pointerPos(e);
    const da = Math.abs(px - view.sx(a));
    const dp = Math.abs(px - view.sx(probe));
    drag.current = da < 18 && da <= dp ? 'a' : 'probe';
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !drag.current) return;
    const [px] = pointerPos(e);
    const x = Number(clamp(view.wx(px), box.xMin, box.xMax).toFixed(3));
    if (drag.current === 'a') setA(x);
    else setProbe(x);
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const flatAtZero = presetId === 'flat' && Math.abs(a) < 1e-9;
  const callout = (() => {
    if (!defined) return `f or one of its derivatives is undefined at a = ${fmt(a, 4)}, so there is no Taylor series about this centre. Drag a somewhere else.`;
    if (flatAtZero)
      return 'Every derivative of e^(−1/x²) at 0 is exactly 0, so every Taylor polynomial is the zero function. The series converges everywhere, to 0, but f is positive at every x ≠ 0: a smooth function need not equal its Taylor series.';
    const growing = n >= 4 && err > errEarlier * 1.5 && err > 1e-9;
    const shrinking = n >= 4 && err < errEarlier / 1.5;
    const head = `At x = ${fmt(probe, 4)}, P${sub(n)} is off by ${fmt(err, 3)}.`;
    if (growing) return `${head} Adding terms is making it worse: x is outside the interval where the series converges.`;
    if (shrinking) return `${head} Each new term shrinks the error, the hallmark of a point inside the interval of convergence.`;
    return `${head} Drag a and x, or press Add terms to watch the polynomial wrap itself around f.`;
  })();

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`The graph of f and its degree ${n} Taylor polynomial about ${fmt(a, 3)}, with the error shaded and plotted on a log scale underneath`}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      <DemoControls>
        <FunctionInput
          value={src}
          onChange={(s, e) => {
            setSrc(s);
            setExpr(e);
            const p = PRESETS.find((q) => q.src === s);
            if (p) {
              setBox(p.box);
              setA(p.a);
              setProbe(p.probe);
            }
          }}
          presets={PRESETS.map((p) => ({ label: p.label, value: p.src }))}
        />
        <div className="overflow-x-auto rounded-md bg-muted/40 px-3 py-2 font-mono text-sm" aria-live="polite">
          <span className="text-indigo-400">P{sub(n)}(x)</span> = {defined ? polynomialText(c, a, n) : '—'}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(pp)} label={`P${sub(n)}(x) at x = ${fmt(probe, 3)}`} />
          <DemoStat value={fmt(fp)} label="f(x)" />
          <DemoStat value={defined ? fmt(err, 3) : '—'} label="error |f(x) − Pₙ(x)|" alarming={defined && err > 1} />
          <DemoStat value={flatAtZero ? '—' : fmt(lagrange, 3)} label="Lagrange bound max|f⁽ⁿ⁺¹⁾|·|x − a|ⁿ⁺¹/(n + 1)!" />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="degree n" value={n} min={0} max={N_MAX} step={1} onValueChange={(v) => { setPlaying(false); setN(v); }} />
          <LabeledSlider label="centre a" value={a} min={box.xMin} max={box.xMax} step={0.01} onValueChange={setA} displayValue={fmt(a, 3)} />
          <LabeledSlider label="probe x" value={probe} min={box.xMin} max={box.xMax} step={0.01} onValueChange={setProbe} displayValue={fmt(probe, 3)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && n >= N_MAX) setN(0);
              timer.current = 0;
              setPlaying((v) => !v);
            }}
          >
            {playing ? 'Pause' : 'Add terms'}
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setN(0); }}>Back to degree 0</ActionButton>
        </div>
        <DemoNote>
          Drag the diamond to move the centre a and anywhere else to move the probe x.{' '}
          {taylor.symbolic > 0 && `Coefficients of order 0 to ${taylor.symbolic - 1} are exact symbolic derivatives f⁽ᵏ⁾(a)/k!. `}
          {taylor.symbolic <= N_MAX
            ? `Beyond that the derivative’s formula grew past ${TREE_CAP.toLocaleString('en-US')} nodes or stopped evaluating cleanly, so orders ${taylor.symbolic} to ${N_MAX} come from Taylor-mode arithmetic: the formula is evaluated on truncated power series instead of numbers, which is exact up to rounding (no finite differences).`
            : 'All 31 coefficients came from symbolic derivatives.'}{' '}
          {taylor.limit && 'At this centre the formula itself is 0/0-like, so the coefficients are the common limit of the expansions just to either side. '}
          The Lagrange bound samples f⁽ⁿ⁺¹⁾ at 41 points between a and x, so it is a close estimate of the bound, not a certified one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
