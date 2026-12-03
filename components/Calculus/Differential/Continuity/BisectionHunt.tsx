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
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotBox,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, formatNumber, parse, type Expr } from '@/lib/calculus/expr';
import { bisection, findRoots } from '@/lib/calculus/numeric';
import { autoRange } from '@/lib/calculus/limits';

/**
 * The intermediate value theorem as an algorithm. If f is continuous and
 * changes sign between a and b, it has a root in between; check the
 * midpoint, keep the half where the sign still changes, repeat. Each step
 * halves the bracket, about 0.3 decimal digits a time. Drag a and b, step
 * or run, and watch the view zoom in after the root.
 */

const HEIGHT = 400;
const MAX_STEPS = 40;

const PRESETS = [
  { label: 'x³ − x − 1', value: 'x^3 - x - 1', a: 0, b: 2 },
  { label: 'cos x − x', value: 'cos(x) - x', a: -1, b: 2 },
  { label: 'eˣ − 3', value: 'e^x - 3', a: 0, b: 2 },
  { label: '1/x', value: '1/x', a: -1, b: 1 },
  { label: 'x² − 2', value: 'x^2 - 2', a: -2, b: 2 },
];

const fmt = (v: number, d = 6) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : v > 0 ? '+∞' : v < 0 ? '−∞' : 'undefined');
const sign = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '0');

function lerpBox(p: PlotBox, q: PlotBox, t: number): PlotBox {
  // interpolate centre linearly and size geometrically, so zooms feel even
  const mix = (u: number, v: number) => u + (v - u) * t;
  const gmix = (u: number, v: number) => u * (v / u) ** t;
  const cx = mix((p.xMin + p.xMax) / 2, (q.xMin + q.xMax) / 2);
  const cy = mix((p.yMin + p.yMax) / 2, (q.yMin + q.yMax) / 2);
  const w = gmix(p.xMax - p.xMin, q.xMax - q.xMin);
  const h = gmix(p.yMax - p.yMin, q.yMax - q.yMin);
  return { xMin: cx - w / 2, xMax: cx + w / 2, yMin: cy - h / 2, yMax: cy + h / 2 };
}

export function BisectionHunt() {
  const [source, setSource] = useState('x^3 - x - 1');
  const [expr, setExpr] = useState<Expr>(() => parse('x^3 - x - 1'));
  const [a, setA] = useState(0);
  const [b, setB] = useState(2);
  const [k, setK] = useState(0);
  const [kView, setKView] = useState(0);
  const [running, setRunning] = useState(false);
  const [follow, setFollow] = useState(true);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<'a' | 'b' | null>(null);
  const clockRef = useRef(0);

  const f = useMemo(() => compile1(expr), [expr]);
  const base = useMemo<PlotBox>(() => {
    const [yMin, yMax] = autoRange(f, -3, 3);
    return { xMin: -3, xMax: 3, yMin, yMax };
  }, [f]);

  const fa = f(a);
  const fb = f(b);
  const signChange = Number.isFinite(fa) && Number.isFinite(fb) && fa * fb < 0;
  const endpointRoot = fa === 0 ? a : fb === 0 ? b : null;

  const { intervals } = useMemo(() => (signChange ? bisection(f, a, b, MAX_STEPS) : { intervals: [[a, b]] as [number, number][] }), [f, a, b, signChange]);
  const kMax = intervals.length - 1;
  const [ak, bk] = intervals[Math.min(k, kMax)];
  const mid = (ak + bk) / 2;

  // a quick scan for poles or breaks in [a, b]
  const broken = useMemo(() => {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const n = 600;
    let prev = f(lo);
    const steps: number[] = [];
    for (let i = 1; i <= n; i++) {
      const y = f(lo + ((hi - lo) * i) / n);
      if (!Number.isFinite(y)) return true;
      steps.push(Math.abs(y - prev));
      prev = y;
    }
    steps.sort((p, q) => p - q);
    return steps[n - 1] > 40 * (steps[Math.floor(n / 2)] + 1e-9) && steps[n - 1] > 0.5;
  }, [f, a, b]);

  const roots = useMemo(() => (signChange ? [] : findRoots(f, Math.min(a, b), Math.max(a, b), 800)), [f, a, b, signChange]);

  const boxFor = (j: number): PlotBox => {
    if (j <= 0 || !follow) return base;
    const [p, q] = intervals[Math.min(j, kMax)];
    const w = Math.max(q - p, 1e-12);
    const c = (p + q) / 2;
    const ends = [f(p), f(q)].filter(Number.isFinite).map(Math.abs);
    const ymag = (ends.length ? Math.max(...ends, 1e-12) : 1) * 1.8;
    return { xMin: c - 2 * w, xMax: c + 2 * w, yMin: -ymag, yMax: ymag };
  };
  const j0 = Math.floor(kView);
  const box = lerpBox(boxFor(j0), boxFor(j0 + 1), kView - j0);

  useAnimationFrame((dt) => {
    if (running) {
      clockRef.current += dt;
      if (clockRef.current > 0.7) {
        clockRef.current = 0;
        if (k >= kMax) setRunning(false);
        else setK(k + 1);
      }
    }
    if (kView !== k) {
      const next = kView + Math.sign(k - kView) * dt * 2.5;
      setKView(Math.sign(k - next) !== Math.sign(k - kView) ? k : next);
    }
  }, running || kView !== k);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView(box, width, height);
      viewRef.current = view;
      clear(ctx, view);
      // the current bracket
      ctx.fillStyle = 'rgba(167, 139, 250, 0.16)';
      ctx.fillRect(view.sx(ak), 0, view.sx(bk) - view.sx(ak), height);
      const tiny = box.xMax - box.xMin < 1e-3;
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y', labels: !tiny });
      drawFunction(ctx, view, f, { samples: 1200 });
      // history: nested bars along the bottom, one per step
      const shown = Math.min(k, kMax);
      for (let j = 0; j <= shown; j++) {
        const [p, q] = intervals[j];
        const y = height - 8 - (shown - j) * 4;
        if (y < height * 0.6) break;
        ctx.strokeStyle = j === shown ? INK.violet : `rgba(167, 139, 250, ${0.25 + (0.5 * j) / (shown + 1)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(clamp(view.sx(p), -10, width + 10), y);
        ctx.lineTo(clamp(view.sx(q), -10, width + 10), y);
        ctx.stroke();
      }
      for (const [x, name] of [[ak, k ? `a${sub(shown)}` : 'a'], [bk, k ? `b${sub(shown)}` : 'b']] as const) {
        const y = f(x);
        drawSegment(ctx, view, x, view.yMin, x, view.yMax, { color: 'rgba(167, 139, 250, 0.7)', width: 1.25, dash: [4, 4] });
        if (Number.isFinite(y)) drawPoint(ctx, view, x, y, { color: y > 0 ? INK.good : y < 0 ? INK.bad : INK.white, r: 6 });
        drawLabel(ctx, view, name, x, view.yMax, { color: INK.violet, align: 'center', dx: 0, dy: 16 });
      }
      if (signChange && k < kMax) {
        const ym = f(mid);
        drawSegment(ctx, view, mid, 0, mid, Number.isFinite(ym) ? ym : 0, { color: INK.highlight, width: 1, dash: [2, 3] });
        drawPoint(ctx, view, mid, 0, { color: INK.highlight, r: 3.5 });
      }
      if (!signChange) for (const r of roots) drawPoint(ctx, view, r, 0, { color: INK.highlight, r: 4.5, hollow: true });
      if (tiny) drawScreenText(ctx, `window width ${fmt(box.xMax - box.xMin, 2)}`, 10, 8, { color: INK.highlight });
      drawScreenText(ctx, 'green: f > 0   red: f < 0', width - 10, 8, { align: 'right', color: INK.muted, font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [box, f, ak, bk, k, kMax, intervals, signChange, mid, roots]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px] = pointerPos(e);
    const da = Math.abs(px - view.sx(ak));
    const db = Math.abs(px - view.sx(bk));
    if (Math.min(da, db) > 24) return;
    dragRef.current = da <= db ? 'a' : 'b';
    // dragging restarts the hunt from the whole view
    setRunning(false);
    setK(0);
    setKView(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !dragRef.current) return;
    const x = Math.round(clamp(view.wx(pointerPos(e)[0]), view.xMin, view.xMax) * 100) / 100;
    if (dragRef.current === 'a') setA(Math.min(x, b - 0.01));
    else setB(Math.max(x, a + 0.01));
  };

  const width = bk - ak;
  const digits = Math.max(0, Math.floor(-Math.log10(width / 2)));
  const fm = f((ak + bk) / 2);
  const poleSuspected = signChange && k >= 8 && Math.abs(fm) > 10 * Math.max(Math.abs(fa), Math.abs(fb));

  let callout: React.ReactNode;
  if (endpointRoot !== null) callout = <>f is exactly 0 at the endpoint x = {fmt(endpointRoot)}: nothing to hunt.</>;
  else if (!Number.isFinite(fa) || !Number.isFinite(fb)) callout = <>f is undefined at an endpoint. Drag a and b somewhere f has values.</>;
  else if (!signChange)
    callout = (
      <>
        f(a) = {fmt(fa, 4)} and f(b) = {fmt(fb, 4)} have the same sign, so the intermediate value theorem promises
        nothing.{' '}
        {roots.length
          ? `Yet f has ${roots.length} root${roots.length > 1 ? 's' : ''} in [a, b] (circled): the theorem is silent, not negative. An even number of crossings leaves the signs at the ends matching.`
          : 'Here f has no root in [a, b] at all.'}{' '}
        Drag an endpoint until the signs differ.
      </>
    );
  else if (poleSuspected)
    callout = (
      <>
        The bracket is closing in on x ≈ {fmt(mid, 6)}, but f there is {fmt(fm, 4)}, not 0. The sign changes by jumping
        through infinity, not by passing through zero. f is not continuous on [a, b], so the theorem does not apply,
        and bisection has found a pole instead of a root.
      </>
    );
  else
    callout = (
      <>
        {k === 0
          ? `f(a) < 0 < f(b) or the other way round, and ${broken ? 'f looks discontinuous here, so watch out' : 'f is continuous'}: the intermediate value theorem guarantees a root in between. Step to start the hunt.`
          : `After ${k} step${k > 1 ? 's' : ''} the root lies in an interval of width ${fmt(width, 3)}, so the midpoint ${fmt(mid, 10)} is within ${fmt(width / 2, 2)} of it: about ${digits} correct decimal place${digits === 1 ? '' : 's'}.`}{' '}
        Each halving adds log₁₀ 2 ≈ 0.301 digits, so ten steps buy about three, since 2¹⁰ ≈ 1000.
      </>
    );

  const rows = intervals.slice(0, Math.min(k, kMax) + 1);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Graph of f with the bracket from ${fmt(ak)} to ${fmt(bk)} shaded; drag the dashed lines to move a and b`}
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
            if (preset) {
              setA(preset.a);
              setB(preset.b);
            }
            setK(0);
            setKView(0);
            setRunning(false);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(a, 4)}, ${fmt(b, 4)}`} label="a, b (drag the dashed lines)" />
          <DemoStat value={`${sign(fa)} / ${sign(fb)}`} label="signs of f(a), f(b)" alarming={!signChange} />
          <DemoStat value={Math.min(k, kMax)} label="halvings" />
          <DemoStat value={fmt(width, 3)} label="bracket width" tone="violet" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!signChange || k >= kMax} onClick={() => setK(k + 1)}>
            Step
          </ActionButton>
          <ActionButton
            disabled={!signChange}
            onClick={() => {
              if (running) setRunning(false);
              else {
                if (k >= kMax) {
                  setK(0);
                  setKView(0);
                }
                clockRef.current = 0;
                setRunning(true);
              }
            }}
          >
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setK(0);
              setKView(0);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={follow} onPressedChange={setFollow}>
            Zoom to follow
          </ToggleButton>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        {rows.length > 1 && (
          <div className="max-h-56 overflow-auto">
            <table className="w-full font-mono text-[11px] tabular-nums sm:text-xs">
              <thead className="sticky top-0 bg-card">
                <tr className="text-left text-muted-foreground">
                  <th className="py-1 pr-2 font-normal">n</th>
                  <th className="py-1 pr-2 font-normal">aₙ</th>
                  <th className="py-1 pr-2 font-normal">bₙ</th>
                  <th className="py-1 pr-2 font-normal">width</th>
                  <th className="py-1 font-normal">digits</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([p, q], j) => (
                  <tr key={j} className="border-t border-border/50">
                    <td className="py-0.5 pr-2 text-muted-foreground">{j}</td>
                    <td className="py-0.5 pr-2">{p.toPrecision(12).replace('-', '−')}</td>
                    <td className="py-0.5 pr-2">{q.toPrecision(12).replace('-', '−')}</td>
                    <td className="py-0.5 pr-2">{(q - p).toExponential(2)}</td>
                    <td className="py-0.5">{Math.log10(Math.abs(b - a) / (q - p)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <DemoNote>
          The last column is log₁₀ of how many times the bracket has shrunk: digits gained, rising by 0.301 a row. The
          circles mark roots found by scanning when the endpoint signs agree. After about 40 halvings a bracket of
          width 2 is down to 2 × 10⁻¹², near the limit of double-precision arithmetic.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function sub(n: number): string {
  return String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]);
}
