'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { clamp, drawArrow, drawLabel, drawPoint, drawScreenText, makeView, useAnimationFrame, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FKV, equilibria, migrate, wageGap } from '@/lib/economics/economic-geography/core-periphery';
import { REGION, SMALL_FONT, TINY_FONT, withAlpha } from '../shared/map';

/**
 * The engine of the model in one curve: the real-wage gap between West and
 * East, ω₁ − ω₂, for every share λ of industry in the West. Where the curve
 * is above zero, workers move West (λ rises); below, they move East. So the
 * long-run equilibria are where it crosses zero, stable where it crosses
 * downward. Drop a ball anywhere on the axis and watch it roll; slide the
 * transport cost and watch the curve twist through its three shapes.
 */

const HEIGHT = 380;
const GHOSTS = [2.1, 1.7, 1.5];
const SAMPLES = 120;
const Y_MAX = 0.1;

function curve(T: number): [number, number][] {
  return Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const l = i / SAMPLES;
    return [l, wageGap({ ...FKV, T }, l)] as [number, number];
  });
}

export function WageGapCurve() {
  const [T, setT] = useState(1.7);
  const [ball, setBall] = useState(0.62);
  const [rolling, setRolling] = useState(true);
  const [ghosts, setGhosts] = useState(true);
  const viewRef = useRef<PlotView | null>(null);

  const p = useMemo(() => ({ ...FKV, T }), [T]);
  const pts = useMemo(() => curve(T), [T]);
  const ghostCurves = useMemo(() => GHOSTS.map(curve), []);
  const eqs = useMemo(() => equilibria(p), [p]);
  const gap = wageGap(p, ball);

  useAnimationFrame((dt) => {
    const next = migrate(p, ball, dt * 2.5);
    if (Math.abs(next - ball) < 1e-6) setRolling(false);
    setBall(next);
  }, rolling);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -0.08, xMax: 1.04, yMin: -Y_MAX * 1.12, yMax: Y_MAX * 1.12 }, width, height);
      viewRef.current = view;
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      // tint: above the axis workers head West, below they head East
      ctx.fillStyle = withAlpha(REGION[0], 0.06);
      ctx.fillRect(view.sx(0), 0, view.sx(1) - view.sx(0), view.sy(0));
      ctx.fillStyle = withAlpha(REGION[1], 0.06);
      ctx.fillRect(view.sx(0), view.sy(0), view.sx(1) - view.sx(0), height - view.sy(0));
      drawScreenText(ctx, 'West pays more: workers move West →', view.sx(1) - 4, 8, { color: REGION[0], align: 'right', font: TINY_FONT });
      drawScreenText(ctx, '← East pays more: workers move East', view.sx(0) + 4, height - 18, { color: REGION[1], font: TINY_FONT });
      // grid and axes
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      for (let x = 0.25; x <= 1; x += 0.25) {
        ctx.beginPath();
        ctx.moveTo(view.sx(x), view.sy(-Y_MAX));
        ctx.lineTo(view.sx(x), view.sy(Y_MAX));
        ctx.stroke();
        drawScreenText(ctx, `${Math.round(x * 100)}%`, view.sx(x), view.sy(0) + 5, { color: ECON.muted, align: 'center', font: TINY_FONT });
      }
      for (const y of [-0.05, 0.05]) drawScreenText(ctx, y > 0 ? '+0.05' : '−0.05', view.sx(0) - 4, view.sy(y), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.beginPath();
      ctx.moveTo(view.sx(0), view.sy(0));
      ctx.lineTo(view.sx(1), view.sy(0));
      ctx.moveTo(view.sx(0), view.sy(-Y_MAX));
      ctx.lineTo(view.sx(0), view.sy(Y_MAX));
      ctx.stroke();
      const line = (q: [number, number][], color: string, w: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        q.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(clamp(y, -Y_MAX * 1.1, Y_MAX * 1.1))) : ctx.moveTo(view.sx(x), view.sy(y))));
        ctx.stroke();
      };
      if (ghosts) {
        ghostCurves.forEach((q, i) => {
          line(q, 'rgba(148, 163, 184, 0.3)', 1.25);
          const [x, y] = q[Math.round(SAMPLES * 0.9)];
          drawLabel(ctx, view, `T = ${GHOSTS[i]}`, x, y, { color: ECON.muted, dx: 4, dy: i === 1 ? 14 : -4, font: TINY_FONT });
        });
      }
      line(pts, ECON.price, 2.75);
      // flow arrows along the axis
      for (let x = 0.05; x < 1; x += 0.1) {
        const g = wageGap(p, x);
        if (Math.abs(g) < 0.0015) continue;
        const d = g > 0 ? 0.035 : -0.035;
        drawArrow(ctx, view, x - d / 2, 0, x + d / 2, 0, { color: g > 0 ? REGION[0] : REGION[1], width: 2, head: 7 });
      }
      for (const e of eqs) {
        drawPoint(ctx, view, e.lambda, 0, { color: e.stable ? ECON.equilibrium : ECON.muted, r: 6, hollow: !e.stable });
      }
      // the ball
      ctx.save();
      ctx.shadowColor = '#f8fafc';
      ctx.shadowBlur = 12;
      drawPoint(ctx, view, ball, 0, { color: '#f8fafc', r: 7 });
      ctx.restore();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.4)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(view.sx(ball), view.sy(0));
      ctx.lineTo(view.sx(ball), view.sy(clamp(gap, -Y_MAX, Y_MAX)));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'real-wage gap, West minus East', view.sx(0) + 6, 8, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'West’s share of industry λ', view.sx(1), view.sy(0) + 18, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, 'click the axis to drop the ball', width - 8, height - 18, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [pts, eqs, ball, ghosts, gap]
  );

  const stable = eqs.filter((e) => e.stable);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Real-wage gap against West's share of industry at transport cost ${T.toFixed(2)}. Stable equilibria at ${stable.map((e) => `${Math.round(e.lambda * 100)}%`).join(', ')}.`}
        onPointerDown={(e) => {
          const v = viewRef.current;
          if (!v) return;
          const r = e.currentTarget.getBoundingClientRect();
          setBall(clamp(v.wx(e.clientX - r.left), 0.001, 0.999));
          setRolling(true);
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${Math.round(ball * 100)}%`} label="West’s share (the ball)" tone="teal" />
          <DemoStat value={(gap >= 0 ? '+' : '−') + Math.abs(gap).toFixed(4)} label="real-wage gap there" tone="amber" />
          <DemoStat value={eqs.length} label="equilibria" />
          <DemoStat value={stable.length} label="of them stable" tone="emerald" />
        </div>
        <DemoCallout>
          {stable.length === 1 && stable[0].lambda === 0.5 ? (
            <>One stable outcome: the even split. Wherever you drop the ball, the gap pushes it back to the middle. With shipping this dear, a region that gains industry floods its own small market.</>
          ) : stable.some((e) => e.lambda === 0.5) ? (
            <>
              Five equilibria, three stable. The curve wiggles: near the middle it slopes down (the even split holds), but further out
              it turns up, past two unstable tipping points (hollow), toward the cores. Where you end up depends on where you start.
            </>
          ) : (
            <>The curve slopes up through the middle: the more industry the West has, the more it pays. The even split is a knife-edge, and the ball always runs off to one end or the other, to a full core–periphery split.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-4">
          <LabeledSlider className="min-w-60 flex-1" label="Transport cost T" value={T} displayValue={T.toFixed(2)} min={1.2} max={2.4} step={0.01} tone="amber" onValueChange={(v) => { setT(v); setRolling(true); }} />
          <ToggleButton pressed={ghosts} onPressedChange={setGhosts}>
            Fujita–Krugman–Venables curves
          </ToggleButton>
        </div>
        <DemoNote>
          Filled dots are stable equilibria, hollow ones unstable. The grey curves are the three cases drawn in Fujita, Krugman
          and Venables’s The Spatial Economy (1999): T = 2.1, 1.7 and 1.5, with σ = 5 and μ = 0.4 as here. The ends count as
          equilibria when nobody in the empty region would earn more.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
