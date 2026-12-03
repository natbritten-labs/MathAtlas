'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import {
  clamp,
  drawArrow,
  drawLabel,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  OLIGOPOLY_EXAMPLE,
  cournotDuopoly,
  cournotPath,
  firmProfit,
  marketPrice,
  monopolyQuantity,
} from '@/lib/economics/firms-and-markets/oligopoly';
import { FIRM, SMALL_FONT, money, num, useCanvasDrag } from '../shared/chart';

/**
 * Cournot's duopoly: two firms choose how much to produce, and the price is
 * whatever clears the market for their combined output. Each firm's best
 * response line says how much it should make given its rival's output.
 * Click anywhere to pick a starting point and run the adjustment: the
 * firms take turns best-responding, and the zig-zag closes in on the one
 * point where both are on their lines at once — the Cournot equilibrium.
 */

const HEIGHT = 420;
const MAX_Q = 90;
const STEPS = 16;
/** seconds per best-response move */
const MOVE = 0.55;

export function CournotDuopoly() {
  const [c1, setC1] = useState(20);
  const [c2, setC2] = useState(20);
  const [start, setStart] = useState<[number, number]>([70, 8]);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const viewRef = useRef<PlotView | null>(null);

  const m = OLIGOPOLY_EXAMPLE;
  const path = useMemo(() => cournotPath(m, start, STEPS, c1, c2), [m, start, c1, c2]);
  const eq = cournotDuopoly(m, c1, c2);
  const index = Math.min(STEPS, Math.floor(progress));
  const frac = progress - index;
  const from = path[index];
  const to = path[Math.min(STEPS, index + 1)];
  const point: [number, number] = [from[0] + (to[0] - from[0]) * frac, from[1] + (to[1] - from[1]) * frac];
  const price = marketPrice(m, point[0] + point[1]);
  const pi1 = firmProfit(m, point[0], point[1], c1);
  const pi2 = firmProfit(m, point[1], point[0], c2);

  useAnimationFrame((dt) => {
    const next = progress + dt / MOVE;
    if (next >= STEPS) {
      setProgress(STEPS);
      setRunning(false);
    } else setProgress(next);
  }, running);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      // equal scales on both axes, with margins for the tick labels
      const view = makeView({ xMin: -12, xMax: MAX_Q + 4, yMin: -9, yMax: MAX_Q + 6 }, width, height, { equal: true });
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      viewRef.current = view;
      quantityAxes(ctx, view);
      // collusion and competition benchmarks: q₁ + q₂ = monopoly output, and = competitive output
      const qm = monopolyQuantity(m);
      drawSegment(ctx, view, qm, 0, 0, qm, { color: 'rgba(244, 114, 182, 0.4)', width: 1.25, dash: [6, 4] });
      drawLabel(ctx, view, 'joint monopoly output', qm * 0.62, qm * 0.38, { color: ECON.marginalRevenue, dx: 6, dy: -2, font: SMALL_FONT });
      const qc = (m.a - m.c) / m.b;
      drawSegment(ctx, view, qc, 0, 0, qc, { color: 'rgba(45, 212, 191, 0.35)', width: 1.25, dash: [6, 4] });
      drawLabel(ctx, view, 'price = cost', qc * 0.82, qc * 0.18, { color: ECON.marginalCost, dx: 6, dy: -2, font: SMALL_FONT });
      // best responses: firm 1 picks q₁ given q₂, so its line runs from (½(a − c₁), 0) to (0, a − c₁)
      drawSegment(ctx, view, Math.max(0, (m.a - c1) / 2), 0, 0, m.a - c1, { color: FIRM[0], width: 2.75 });
      drawSegment(ctx, view, 0, Math.max(0, (m.a - c2) / 2), m.a - c2, 0, { color: FIRM[1], width: 2.75 });
      drawLabel(ctx, view, 'firm 1’s best response', 2, Math.min(MAX_Q - 4, m.a - c1 - 6), { color: FIRM[0], dx: 6, dy: 0, baseline: 'middle', font: SMALL_FONT });
      drawLabel(ctx, view, 'firm 2’s best response', Math.min(MAX_Q - 4, m.a - c2 - 4), 2, { color: FIRM[1], align: 'right', dx: 0, dy: -10, font: SMALL_FONT });
      // the adjustment path so far
      for (let i = 0; i < index; i++) drawArrow(ctx, view, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], { color: 'rgba(253, 230, 138, 0.7)', width: 1.5, head: 7 });
      if (progress < STEPS) drawSegment(ctx, view, from[0], from[1], point[0], point[1], { color: ECON.price, width: 2 });
      drawPoint(ctx, view, start[0], start[1], { color: ECON.muted, r: 4, hollow: true });
      ctx.save();
      ctx.shadowColor = ECON.equilibrium;
      ctx.shadowBlur = 12;
      drawPoint(ctx, view, eq[0], eq[1], { color: ECON.equilibrium, r: 6, hollow: true });
      ctx.restore();
      drawLabel(ctx, view, 'Cournot equilibrium', eq[0], eq[1], { color: ECON.equilibrium, dx: 10, dy: -8, font: SMALL_FONT });
      drawPoint(ctx, view, point[0], point[1], { color: ECON.text, r: 6 });
      drawScreenText(ctx, 'click to choose a starting point', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [c1, c2, start, progress, path, eq]
  );

  const drag = useCanvasDrag((px, py) => {
    const v = viewRef.current;
    if (!v) return;
    setRunning(false);
    setProgress(0);
    setStart([clamp(v.wx(px), 0, MAX_Q), clamp(v.wy(py), 0, MAX_Q)]);
  });

  const mover = index % 2 === 0 ? 1 : 2;
  const done = progress >= STEPS;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Best-response lines for two firms. Current outputs ${num(point[0])} and ${num(point[1])}; equilibrium at ${num(eq[0])} and ${num(eq[1])}.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={num(point[0])} label="firm 1 output q₁" tone="indigo" />
          <DemoStat value={num(point[1])} label="firm 2 output q₂" tone="fuchsia" />
          <DemoStat value={money(price, true)} label="market price" tone="amber" />
          <DemoStat value={money(pi1)} label="firm 1 profit" tone="indigo" />
          <DemoStat value={money(pi2)} label="firm 2 profit" tone="fuchsia" />
        </div>
        <DemoCallout>
          {done || Math.hypot(point[0] - eq[0], point[1] - eq[1]) < 0.3 ? (
            <>
              Both firms are on their best-response lines: firm 1 makes {num(eq[0])} and firm 2 makes {num(eq[1])}, and neither
              can do better by changing alone. That is a Nash equilibrium. Total output {num(eq[0] + eq[1])} is more than a
              monopolist would make ({num(monopolyQuantity(m))}) but less than competition would ({num((m.a - m.c) / m.b)}).
            </>
          ) : progress === 0 ? (
            <>Starting from firm 1 at {num(start[0])} and firm 2 at {num(start[1])}. Run the adjustment and the firms will take turns choosing their best output against the other’s current output.</>
          ) : (
            <>Firm {mover} is adjusting: it moves {mover === 1 ? 'sideways' : 'up or down'} to its own best-response line. Each move halves the distance to the equilibrium.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Firm 1’s marginal cost" value={c1} displayValue={money(c1)} min={0} max={60} step={1} tone="indigo" onValueChange={(v) => { setC1(v); setProgress(0); setRunning(false); }} />
          <LabeledSlider label="Firm 2’s marginal cost" value={c2} displayValue={money(c2)} min={0} max={60} step={1} tone="fuchsia" onValueChange={(v) => { setC2(v); setProgress(0); setRunning(false); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (done) setProgress(0);
              setRunning((r) => !r);
            }}
          >
            {running ? 'Pause' : done ? 'Run again' : 'Run the adjustment'}
          </ActionButton>
          <ActionButton disabled={done} onClick={() => { setRunning(false); setProgress(Math.min(STEPS, index + 1)); }}>
            One move
          </ActionButton>
          <ActionButton onClick={() => { setStart([0, 0]); setProgress(0); setRunning(false); }}>Start from nothing</ActionButton>
        </div>
        <DemoNote>
          Market demand is P = 100 − (q₁ + q₂). Firm i’s best response is qᵢ = (100 − cᵢ − q<sub>rival</sub>)/2: half of the market its
          rival leaves unserved at its own cost. Lower one firm’s cost and its line shifts out, so it ends up with the bigger share.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** Grid, axes and labels for the q₁–q₂ plane. */
function quantityAxes(ctx: CanvasRenderingContext2D, view: PlotView) {
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let v = 10; v <= MAX_Q; v += 10) {
    ctx.moveTo(view.sx(v), view.sy(0));
    ctx.lineTo(view.sx(v), view.sy(MAX_Q));
    ctx.moveTo(view.sx(0), view.sy(v));
    ctx.lineTo(view.sx(MAX_Q), view.sy(v));
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.beginPath();
  ctx.moveTo(view.sx(0), view.sy(0));
  ctx.lineTo(view.sx(MAX_Q), view.sy(0));
  ctx.moveTo(view.sx(0), view.sy(0));
  ctx.lineTo(view.sx(0), view.sy(MAX_Q));
  ctx.stroke();
  for (let v = 20; v <= MAX_Q; v += 20) {
    drawScreenText(ctx, String(v), view.sx(v), view.sy(0) + 4, { color: ECON.muted, align: 'center', font: '10px ui-sans-serif, system-ui, sans-serif' });
    drawScreenText(ctx, String(v), view.sx(0) - 4, view.sy(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: '10px ui-sans-serif, system-ui, sans-serif' });
  }
  drawScreenText(ctx, 'firm 1’s output q₁', view.sx(MAX_Q), view.sy(0) - 16, { color: FIRM[0], align: 'right', font: 'italic 12px ui-serif, Georgia, serif' });
  drawScreenText(ctx, 'firm 2’s output q₂', view.sx(0) + 6, view.sy(MAX_Q) - 18, { color: FIRM[1], font: 'italic 12px ui-serif, Georgia, serif' });
}
