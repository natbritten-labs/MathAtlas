'use client';

import React, { useRef, useState } from 'react';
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
  clamp,
  drawAxes,
  drawFunction,
  drawLine,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { bestBundle } from '@/lib/economics/consumer-choice/choice';
import { mrs, utility, type Preference } from '@/lib/economics/consumer-choice/utility';
import {
  CHOSEN,
  drawBudgetLine,
  drawGoodsAxes,
  drawHandle,
  drawIndifference,
  fmt,
  glowPoint,
  goodsView,
  inQuadrant,
  money,
  shadeBudgetSet,
} from '../shared/chart';

/**
 * Slide a bundle along the budget line for coffee and books. Above, the
 * indifference curve through it and its tangent; below, utility along the
 * line against cups of coffee. The utility graph peaks exactly where the
 * indifference curve touches the line, MRS = px / py.
 */

const TOP = 340;
const BOTTOM = 190;
const X_MAX = 30;
const Y_MAX = 15;

export function SlideAlongTheLine() {
  const [a, setA] = useState(0.4);
  const [income, setIncome] = useState(60);
  const [px, setPx] = useState(3);
  const [py, setPy] = useState(6);
  const [share, setShare] = useState(0.85);
  const [climbing, setClimbing] = useState(false);
  const topView = useRef<PlotView | null>(null);
  const bottomView = useRef<PlotView | null>(null);
  const dragging = useRef(false);

  const pref: Preference = { kind: 'cobb-douglas', a };
  const budget = { px, py, income };
  const xEnd = income / px;
  const x = clamp(share, 0.005, 0.995) * xEnd;
  const y = (income - px * x) / py;
  const u = utility(pref, x, y);
  const m = mrs(pref, x, y);
  const ratio = px / py;
  const best = bestBundle(pref, budget);
  const atBest = Math.abs(x - best.x) < xEnd * 0.01;
  const along = (t: number) => (t <= 0 || t >= xEnd ? NaN : utility(pref, t, (income - px * t) / py));

  useAnimationFrame((dt) => {
    const target = best.x / xEnd;
    const next = Math.abs(target - share) < 0.0015 ? target : share + (target - share) * (1 - Math.exp(-dt * 4));
    setShare(next);
    if (next === target) setClimbing(false);
  }, climbing);

  const { canvasRef: topRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, X_MAX, Y_MAX);
      topView.current = view;
      drawGoodsAxes(ctx, view, 'coffee (cups)', 'books');
      inQuadrant(ctx, view, () => {
        shadeBudgetSet(ctx, view, budget, 'rgba(192, 132, 252, 0.08)');
        drawIndifference(ctx, view, pref, best.utility, { color: 'rgba(253, 230, 138, 0.35)', width: 1.25, dash: [5, 5] });
        drawBudgetLine(ctx, view, budget);
        drawIndifference(ctx, view, pref, u, { width: 2.75 });
        drawLine(ctx, view, x, y, -m, { color: 'rgba(240, 171, 252, 0.6)', width: 1.25, dash: [6, 5] });
      });
      if (atBest) glowPoint(ctx, view, x, y, CHOSEN, 7);
      else drawHandle(ctx, view.sx(x), view.sy(y), ECON.text, dragging.current);
      drawScreenText(ctx, `MRS ${fmt(m, 2)}  vs  price ratio ${fmt(ratio, 2)}`, width - 10, 10, {
        color: atBest ? CHOSEN : ECON.text,
        align: 'right',
      });
      drawScreenText(ctx, 'drag along the line', width - 10, 28, { color: ECON.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [a, income, px, py, share]
  );

  const { canvasRef: bottomRef } = useCanvas(
    (ctx, width, height) => {
      const top = best.utility * 1.2;
      const view = makeView({ xMin: -X_MAX * 0.07, xMax: X_MAX, yMin: -top * 0.12, yMax: top }, width, height);
      bottomView.current = view;
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: 'coffee (cups), moving along the line', yLabel: 'utility' });
      drawFunction(ctx, view, along, { color: ECON.indifference, width: 2.5, from: 0, to: xEnd });
      drawSegment(ctx, view, best.x, 0, best.x, best.utility, { color: 'rgba(253, 230, 138, 0.45)', dash: [4, 4], width: 1 });
      glowPoint(ctx, view, best.x, best.utility, CHOSEN, 5);
      drawSegment(ctx, view, x, 0, x, u, { color: 'rgba(226, 232, 240, 0.4)', dash: [3, 4], width: 1 });
      drawHandle(ctx, view.sx(x), view.sy(u), ECON.text, dragging.current);
    },
    [a, income, px, py, share]
  );

  const drag = (view: PlotView | null, mx: number) => {
    if (!view) return;
    setClimbing(false);
    setShare(clamp(view.wx(mx) / xEnd, 0.005, 0.995));
  };

  const handlers = (viewRef: React.RefObject<PlotView | null>) => ({
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag(viewRef.current, pointerPos(e)[0]);
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => dragging.current && drag(viewRef.current, pointerPos(e)[0]),
    onPointerUp: () => (dragging.current = false),
    onPointerCancel: () => (dragging.current = false),
  });

  const advice = atBest
    ? `This is the best affordable bundle. The indifference curve just touches the budget line, so the rate at which you are willing to swap books for coffee (${fmt(m, 2)}) equals the rate the shop charges (${fmt(ratio, 2)}).`
    : m > ratio
      ? `MRS ${fmt(m, 2)} > ${fmt(ratio, 2)}: one more cup is worth ${fmt(m, 2)} books to you but costs only ${fmt(ratio, 2)} books. Swap some books for coffee and you climb to a higher curve. Move right.`
      : `MRS ${fmt(m, 2)} < ${fmt(ratio, 2)}: the last cup is worth only ${fmt(m, 2)} books to you but costs ${fmt(ratio, 2)}. Give up a cup, buy books with the money, and you are better off. Move left.`;

  return (
    <DemoFrame>
      <canvas
        ref={topRef}
        className="block w-full cursor-ew-resize"
        style={{ height: TOP, touchAction: 'none' }}
        role="img"
        aria-label={`Budget line for coffee and books with the bundle ${fmt(x, 1)} cups and ${fmt(y, 1)} books on it. The best bundle is ${fmt(best.x, 1)} cups and ${fmt(best.y, 1)} books.`}
        {...handlers(topView)}
      />
      <canvas
        ref={bottomRef}
        className="block w-full cursor-ew-resize border-t"
        style={{ height: BOTTOM, touchAction: 'none' }}
        role="img"
        aria-label={`Utility along the budget line, peaking at ${fmt(best.x, 1)} cups of coffee.`}
        {...handlers(bottomView)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(x, 1)}, ${fmt(y, 1)}`} label="cups, books" />
          <DemoStat value={fmt(u, 2)} label="utility" tone="fuchsia" />
          <DemoStat value={fmt(m, 2)} label="MRS (books per cup, to you)" tone="fuchsia" />
          <DemoStat value={fmt(ratio, 2)} label="px / py (books per cup, at the till)" tone="violet" />
        </div>
        <DemoCallout tone={atBest ? 'amber' : undefined}>{advice}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Position along the line" value={share} displayValue={`${fmt(x, 1)} cups`} min={0.005} max={0.995} step={0.001} onValueChange={(v) => { setClimbing(false); setShare(v); }} />
          <LabeledSlider label="Share of spending you'd like on coffee, a" value={a} displayValue={`${Math.round(a * 100)}%`} min={0.1} max={0.9} step={0.01} tone="fuchsia" onValueChange={setA} />
          <LabeledSlider label="Income" value={income} displayValue={money(income, 0)} min={30} max={75} step={1} onValueChange={setIncome} />
          <div className="grid grid-cols-2 gap-3">
            <LabeledSlider label="Coffee" value={px} displayValue={money(px)} min={2.5} max={6} step={0.1} onValueChange={setPx} />
            <LabeledSlider label="Book" value={py} displayValue={money(py)} min={5} max={10} step={0.1} onValueChange={setPy} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setClimbing(true)}>
            Climb to the top
          </ActionButton>
        </div>
        <DemoNote>
          The tastes are Cobb-Douglas, U = x<sup>a</sup>y<sup>1−a</sup>, so the best bundle spends exactly the share a of
          income on coffee: {fmt(best.x, 2)} cups is {money(px * best.x)}, which is {Math.round(a * 100)}% of{' '}
          {money(income, 0)}. The faint gold curve is the highest indifference curve the budget can reach.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
