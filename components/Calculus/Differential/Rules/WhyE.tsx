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
import { formatNumber } from '@/lib/calculus/expr';
import { derivative } from '@/lib/calculus/numeric';
import { drawGaps, inPanel, stackPanels, type Panel } from '@/components/Calculus/Differential/Derivative/panels';

/**
 * Why e. The slope of aˣ is measured numerically and plotted beside it;
 * the ratio of the two is the same at every x, and equals the slope at 0,
 * which is ln a. One base makes that ratio exactly 1, so the function is its
 * own derivative: bisection on “slope at 0 = 1” homes in on e = 2.71828…
 */

const HEIGHT = 460;
const BOX_MAIN = { xMin: -3, xMax: 2, yMin: -0.6, yMax: 6 };
const BOX_RATIO = { xMin: -3, xMax: 2, yMin: 0, yMax: 1.8 };
const SAMPLE_XS = [-2.5, -1.5, -0.5, 0.5, 1.5];
const STEP_SECONDS = 0.32;
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const fmt = (v: number, d = 6) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');

/** slope of aˣ at 0, measured by a symmetric difference quotient */
const slopeAtZero = (a: number) => (a ** 1e-5 - a ** -1e-5) / 2e-5;

export function WhyE() {
  const [a, setA] = useState(2);
  const [x, setX] = useState(1);
  const [snap, setSnap] = useState<{ lo: number; hi: number; steps: number } | null>(null);
  const [snapping, setSnapping] = useState(false);
  const clockRef = useRef(0);
  const panelsRef = useRef<Panel[] | null>(null);
  const dragRef = useRef(false);

  const F = useMemo(() => (t: number) => a ** t, [a]);
  const dF = useMemo(() => (t: number) => derivative(F, t, 1e-4), [F]);
  const k = slopeAtZero(a);
  const fx = F(x);
  const dfx = dF(x);

  useAnimationFrame((dt) => {
    clockRef.current += dt;
    if (clockRef.current < STEP_SECONDS || !snap) return;
    clockRef.current = 0;
    const mid = (snap.lo + snap.hi) / 2;
    const next = slopeAtZero(mid) < 1 ? { lo: mid, hi: snap.hi, steps: snap.steps + 1 } : { lo: snap.lo, hi: mid, steps: snap.steps + 1 };
    setSnap(next);
    setA(mid);
    if (next.hi - next.lo < 1e-10 || next.steps >= 34) setSnapping(false);
  }, snapping);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const panels = stackPanels([BOX_MAIN, BOX_RATIO], [2.2, 1], width, height, 10);
      panelsRef.current = panels;
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);
      const near = Math.abs(k - 1) < 1e-3;

      inPanel(ctx, panels[0], () => {
        const v = panels[0].view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 'x', yLabel: 'y' });
        // the tangent at 0, slope ln a
        drawLine(ctx, v, 0, 1, k, { color: 'rgba(248, 250, 252, 0.55)', width: 1.25, dash: [6, 4] });
        drawFunction(ctx, v, F, { color: INK.f, width: 3 });
        drawFunction(ctx, v, dF, { color: INK.df, width: 2.25, dash: near ? [8, 6] : undefined });
        drawPoint(ctx, v, 0, 1, { color: INK.white, r: 4.5 });
        drawLabel(ctx, v, `slope at 0 = ${fmt(k, 5)}`, 0, 1, { color: INK.white, dx: 10, dy: 14, baseline: 'top' });
        // the cursor: heights of f and f′
        drawSegment(ctx, v, x, 0, x, Math.max(fx, dfx), { color: 'rgba(253, 230, 138, 0.35)', width: 1, dash: [3, 4] });
        drawPoint(ctx, v, x, fx, { color: INK.f, r: 6 });
        drawPoint(ctx, v, x, dfx, { color: INK.df, r: 5 });
        drawScreenText(ctx, `y = ${fmt(a, 6)}ˣ`, 10, 8, { color: INK.f, font: '13px ui-sans-serif, system-ui, sans-serif' });
        drawScreenText(ctx, near ? 'its slope: on top of it!' : 'its slope (measured)', 10, 26, {
          color: INK.df, font: '13px ui-sans-serif, system-ui, sans-serif',
        });
      });

      inPanel(ctx, panels[1], () => {
        const v = panels[1].view;
        clear(ctx, v);
        drawAxes(ctx, v, { xLabel: 'x', yLabel: 'slope ÷ height' });
        drawSegment(ctx, v, v.xMin, 1, v.xMax, 1, { color: 'rgba(52, 211, 153, 0.6)', width: 1, dash: [5, 4] });
        drawLabel(ctx, v, 'ratio 1: slope = height', v.xMax, 1, { align: 'right', dx: -6, dy: -4, color: INK.good, font: '11px ui-sans-serif, system-ui, sans-serif' });
        drawFunction(ctx, v, (t) => dF(t) / F(t), { color: INK.violet, width: 2.5 });
        for (const s of SAMPLE_XS) drawPoint(ctx, v, s, clamp(dF(s) / F(s), v.yMin, v.yMax), { color: INK.violet, r: 3.5 });
        drawPoint(ctx, v, x, clamp(dfx / fx, v.yMin, v.yMax), { color: INK.highlight, r: 5 });
        drawLabel(ctx, v, `= ${fmt(k, 5)} everywhere`, v.xMin, clamp(k, v.yMin, v.yMax), { dx: 8, dy: k > 1.4 ? 16 : -6, baseline: k > 1.4 ? 'top' : 'bottom', color: INK.violet });
      });
    },
    [F, dF, a, x, fx, dfx, k]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const panels = panelsRef.current;
    if (!dragRef.current || !panels) return;
    setX(clamp(panels[0].view.wx(pointerPos(e)[0]), BOX_MAIN.xMin, BOX_MAIN.xMax));
  };

  const startSnap = () => {
    // bracket e between the current base and the far end of the slider
    const lo = a < Math.E ? a : 1.2;
    const hi = a < Math.E ? 5 : a;
    setSnap({ lo, hi, steps: 0 });
    clockRef.current = 0;
    setSnapping(true);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`The graph of ${fmt(a, 4)} to the x with its measured slope, and below the ratio of slope to height, constant at ${fmt(k, 4)}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (dragRef.current = false)}
        onPointerCancel={() => (dragRef.current = false)}
      />
      <DemoControls>
        <LabeledSlider
          label="base a"
          value={a}
          min={1.2}
          max={5}
          step={0.001}
          onValueChange={(v) => {
            setSnapping(false);
            setSnap(null);
            setA(v);
          }}
          displayValue={fmt(a, 7)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(fx, 5)} label={`height aˣ at x = ${fmt(x, 3)}`} tone="cyan" />
          <DemoStat value={fmt(dfx, 5)} label="slope there" tone="rose" />
          <DemoStat value={fmt(dfx / fx, 6)} label="slope ÷ height" tone="violet" />
          <DemoStat value={fmt(Math.log(a), 6)} label="ln a" tone="emerald" />
        </div>
        <DemoCallout>
          {snap ? (
            <p>
              Bisection on “slope at 0 = 1”, step {snap.steps}: the base lies in [{fmt(snap.lo, 10)}, {fmt(snap.hi, 10)}].{' '}
              {snapping ? 'Halving…' : <>Done: a ≈ <strong>{fmt(a, 10)}</strong>, and e = {fmt(Math.E, 10)}.</>}
            </p>
          ) : (
            <p>
              For every base, (aˣ)′ = k·aˣ with the same k at every x: here k = <strong>{fmt(k, 6)}</strong>, which is ln a.
              {Math.abs(k - 1) < 1e-3
                ? ' The ratio is 1: the slope curve lies exactly on the function. That base is e.'
                : k < 1
                  ? ' The slope curve lies below the function. Raise a to lift it.'
                  : ' The slope curve lies above the function. Lower a to bring it down.'}
            </p>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={startSnap} disabled={snapping}>
            Snap to e by bisection
          </ActionButton>
          {[2, 3].map((b) => (
            <ActionButton
              key={b}
              onClick={() => {
                setSnapping(false);
                setSnap(null);
                setA(b);
              }}
            >
              a = {b}
            </ActionButton>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-[11px] tabular-nums sm:text-xs">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-3 font-normal">h</th>
                <th className="py-1 font-normal">(aʰ − 1)/h, the slope of aˣ at 0</th>
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2, 3, 4, 5, 6].map((p) => {
                const h = 10 ** -p;
                return (
                  <tr key={p} className="border-t border-border/50">
                    <td className="py-0.5 pr-3 text-muted-foreground">{p === 0 ? '1' : `10⁻${SUPS[p]}`}</td>
                    <td className="py-0.5">{((a ** h - 1) / h).toFixed(8)}</td>
                  </tr>
                );
              })}
              <tr className="border-t border-border/50">
                <td className="py-0.5 pr-3 text-muted-foreground">limit</td>
                <td className="py-0.5 font-semibold">ln a = {Math.log(a).toFixed(8)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <DemoNote>
          The pink curve is measured, not computed from a formula: a symmetric difference quotient with a Richardson step
          at every x. Drag on the plot to move the sample point; the ratio is the same wherever you put it, because
          aˣ⁺ʰ − aˣ = aˣ(aʰ − 1) factors out the height.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
