'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import {
  breakEven,
  convergenceSpeed,
  goldenRuleSaving,
  halfLife,
  steadyStateC,
  steadyStateK,
  steadyStateY,
  stepK,
  type SolowParams,
} from '@/lib/economic-growth/solow';
import { ECON, PART, TINY_FONT, dot, drawScreenText, frame, legend, line, num } from '../shared/chart';
import { legendSpace } from '../Compounding/legendSpace';
import { MathText } from '@/components/shared/MathText';

/**
 * The Solow diagram, live. Investment s·k^α (orange) against break-even
 * investment (n + g + δ)·k (sky blue). Drag the white dot to set capital per
 * effective worker and let it go: it slides to the steady state where the
 * curves cross. Output k^α is drawn in white for reference.
 */

const HEIGHT = 380;
const G = 0.02;
const INVEST = PART.capital;
const BREAK = '#38bdf8';

export function PhaseDiagram() {
  const [s, setS] = useState(0.25);
  const [alpha, setAlpha] = useState(0.33);
  const [n, setN] = useState(1);
  const [delta, setDelta] = useState(5);
  const p: SolowParams = { s, alpha, n: n / 100, delta: delta / 100, g: G };
  const kStar = steadyStateK(p);
  const kMax = Math.max(1, kStar * 2.2);
  const [k, setK] = useState(() => steadyStateK(p) * 0.3);
  const [running, setRunning] = useState(true);
  const [t, setT] = useState(0);
  const dragging = useRef(false);
  const pRef = useRef(p);
  pRef.current = p;

  useAnimationFrame((dt) => {
    if (dragging.current) return;
    const years = dt * 12;
    setK((kk) => {
      let x = kk;
      const steps = Math.max(1, Math.ceil(years / 0.5));
      for (let i = 0; i < steps; i++) x = stepK(pRef.current, x, years / steps);
      return x;
    });
    setT((tt) => tt + years);
  }, running);

  const kShown = Math.min(Math.max(k, 0), kMax);
  const yMax = Math.max(Math.pow(kMax, alpha) * 1.05, 0.2);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 0,
        xMax: kMax,
        yMin: 0,
        yMax,
        xFormat: (v) => num(v, kMax > 10 ? 0 : 1),
        yFormat: (v) => num(v, yMax > 5 ? 0 : 1),
        xLabel: 'capital per effective worker, k',
        yLabel: 'per effective worker',
        pad: [legendSpace(ctx, ['output k^α', 'investment s·k^α', 'break-even (n + g + δ)·k'], 44 + 4, width - 10), 14, 34, 44],
      });
      const xs = Array.from({ length: 240 }, (_, i) => (i / 239) * kMax);
      line(ctx, f, xs.map((x) => [x, Math.pow(x, alpha)]), ECON.text, { width: 1.2, alpha: 0.55 });
      line(ctx, f, xs.map((x) => [x, s * Math.pow(x, alpha)]), INVEST, { width: 2.4 });
      line(ctx, f, xs.map((x) => [x, breakEven(p) * x]), BREAK, { width: 2.4 });
      // gap between investment and break-even at the current k
      const inv = s * Math.pow(kShown, alpha);
      const be = breakEven(p) * kShown;
      ctx.strokeStyle = inv > be ? '#34d399' : '#f43f5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(f.X(kShown), f.Y(inv));
      ctx.lineTo(f.X(kShown), f.Y(be));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(f.X(kStar), f.bottom);
      ctx.lineTo(f.X(kStar), f.Y(Math.pow(kStar, alpha)));
      ctx.stroke();
      ctx.setLineDash([]);
      dot(ctx, f.X(kStar), f.Y(s * Math.pow(kStar, alpha)), 4.5, ECON.price, ECON.background);
      drawScreenText(ctx, 'k*', f.X(kStar) + 4, f.Y(Math.pow(kStar, alpha)) - 4, { color: ECON.price, baseline: 'bottom', font: TINY_FONT });
      dot(ctx, f.X(kShown), f.bottom, 7, ECON.text, ECON.background);
      drawScreenText(ctx, 'drag', f.X(kShown), f.bottom - 22, { color: ECON.muted, align: 'center', font: TINY_FONT });
      legend(ctx, [
        { label: 'output k^α', color: ECON.text },
        { label: 'investment s·k^α', color: INVEST },
        { label: 'break-even (n + g + δ)·k', color: BREAK },
      ], f.left + 4, 6, width - 10);
    },
    [s, alpha, n, delta, kShown, kMax, yMax]
  );

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const frac = (px - 44) / (w - 44 - 14);
    setK(Math.max(0.001, Math.min(1, Math.max(0, frac))) * kMax);
    setT(0);
  };

  const gr = goldenRuleSaving(p);
  const gap = (k - kStar) / kStar;
  const growthNow = k > 0 ? (s * Math.pow(k, alpha) - breakEven(p) * k) / k : 0;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Solow diagram: steady state k* = ${num(kStar, 2)}; current k = ${num(k, 2)}.`}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && setFromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(kStar, 2)} label="steady state k*" tone="amber" />
          <DemoStat value={num(steadyStateY(p), 2)} label="output per eff. worker y*" />
          <DemoStat value={num(steadyStateC(p), 3)} label="consumption c* = (1 − s)y*" tone="emerald" />
          <DemoStat value={`${halfLife(convergenceSpeed(p)).toFixed(0)} yr`} label="half-life of a gap" />
        </div>
        <DemoCallout>
          {Math.abs(gap) > 0.02 ? (
            <>
              Capital is {Math.abs(gap * 100).toFixed(0)}% {gap < 0 ? 'below' : 'above'} its steady state. {gap < 0 ? 'Investment (orange) exceeds' : 'Investment falls short of'} what
              is needed to equip new workers and replace worn-out machines (blue), so k is {gap < 0 ? 'rising' : 'falling'} by {(Math.abs(growthNow) * 100).toFixed(1)}% a year.
              {gap < 0 ? ' The further below, the faster it grows: this is the source of convergence.' : ''} {t > 1 ? `(${t.toFixed(0)} years since release.)` : ''}
            </>
          ) : (
            <>
              At the steady state investment exactly covers break-even, so k stops changing and output per worker grows only with technology, at{' '}
              {(G * 100).toFixed(0)}% a year. Saving {(s * 100).toFixed(0)}% {Math.abs(s - gr) < 0.02 ? 'is the golden rule: no other saving rate gives more consumption in the steady state.' : s > gr ? `is above the golden rule of ${(gr * 100).toFixed(0)}% (s = α): saving less would raise consumption now and forever.` : `is below the golden rule of ${(gr * 100).toFixed(0)}% (s = α): saving more would eventually raise consumption, at the cost of less today.`}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Saving rate s" value={s} displayValue={`${(s * 100).toFixed(0)}%`} min={0.02} max={0.8} step={0.01} onValueChange={setS} tone="orange" />
          <LabeledSlider label="Capital share α" value={alpha} displayValue={alpha.toFixed(2)} min={0.1} max={0.8} step={0.01} onValueChange={setAlpha} />
          <LabeledSlider label="Population growth n" value={n} displayValue={`${n.toFixed(1)}%`} min={-1} max={4} step={0.1} onValueChange={setN} />
          <LabeledSlider label="Depreciation δ" value={delta} displayValue={`${delta.toFixed(0)}%`} min={1} max={15} step={1} onValueChange={setDelta} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Run'}</ActionButton>
          <ActionButton onClick={() => { setK(kStar * 0.25); setT(0); }}>Start poor (k = ¼ k*)</ActionButton>
          <ActionButton onClick={() => { setK(kStar * 1.8); setT(0); }}>Start rich (k = 1.8 k*)</ActionButton>
          <ActionButton onClick={() => setS(Math.round(gr * 100) / 100)}>Golden-rule saving</ActionButton>
        </div>
        <DemoNote>
          <MathText>{'k′ = s·k^α − (n + g + δ)·k'}</MathText>, integrated with a fourth-order Runge–Kutta step; one second is about twelve years. Technology grows at g = 2% a year.
          <MathText>{'k* = (s / (n + g + δ))^(1/(1−α))'}</MathText>; the half-life of a gap near k* is ln 2 / [(1 − α)(n + g + δ)].
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
