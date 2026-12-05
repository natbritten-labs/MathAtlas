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
import { clamp, drawLabel, drawScreenText, pointerPos, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { affordableArea, intercepts } from '@/lib/economics/consumer-choice/budget';
import {
  drawBudgetLine,
  drawGoodsAxes,
  drawHandle,
  fmt,
  goodsView,
  inQuadrant,
  money,
  screenDistance,
  shadeBudgetSet,
} from '../shared/chart';

/**
 * The budget line px·x + py·y = I for coffee and books. Drag either end:
 * with income held fixed, moving the coffee end changes the price of coffee
 * (the line pivots about the books end), and vice versa. Grab the middle of
 * the line to slide it parallel, which changes income at fixed prices.
 */

const HEIGHT = 400;
const X_MAX = 40;
const Y_MAX = 20;

type Handle = 'x' | 'y' | 'line' | null;

export function DragTheBudgetLine() {
  const [income, setIncome] = useState(60);
  const [px, setPx] = useState(3);
  const [py, setPy] = useState(6);
  const [drag, setDrag] = useState<Handle>(null);
  const [hover, setHover] = useState<Handle>(null);
  const viewRef = useRef<PlotView | null>(null);
  const grabRef = useRef({ income: 0, px: 0, py: 0, startX: 0, startY: 0 });

  const budget = { px, py, income };
  const ends = intercepts(budget);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, X_MAX, Y_MAX);
      viewRef.current = view;
      drawGoodsAxes(ctx, view, 'coffee (cups)', 'books');
      inQuadrant(ctx, view, () => {
        shadeBudgetSet(ctx, view, budget);
        drawBudgetLine(ctx, view, budget, { width: drag === 'line' || hover === 'line' ? 3.5 : 2.5 });
      });
      // a rise-over-run triangle showing the slope: one more cup costs px/py books
      const x0 = Math.min(ends.x * 0.3, X_MAX * 0.3);
      const y0 = (income - px * x0) / py;
      // a whole number of cups, so the drawing matches its label
      const run = Math.max(1, Math.floor(Math.min(4, ends.x * 0.25)));
      const drop = (px / py) * run;
      if (y0 - drop > 0 && y0 < Y_MAX) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(view.sx(x0), view.sy(y0));
        ctx.lineTo(view.sx(x0), view.sy(y0 - drop));
        ctx.lineTo(view.sx(x0 + run), view.sy(y0 - drop));
        ctx.stroke();
        ctx.setLineDash([]);
        drawLabel(ctx, view, `−${fmt(drop, 2)} books`, x0, y0 - drop / 2, { dx: -6, dy: 0, align: 'right', baseline: 'middle', color: ECON.muted });
        drawLabel(ctx, view, `+${run} cup${run === 1 ? '' : 's'}`, x0 + run / 2, y0 - drop, { dx: 0, dy: 4, align: 'center', baseline: 'top', color: ECON.muted });
      }
      // handles on the axes
      const hx = Math.min(ends.x, X_MAX);
      const hy = Math.min(ends.y, Y_MAX);
      drawHandle(ctx, view.sx(hx), view.sy(0), ECON.budget, drag === 'x' || hover === 'x');
      drawHandle(ctx, view.sx(0), view.sy(hy), ECON.budget, drag === 'y' || hover === 'y');
      drawLabel(ctx, view, `${fmt(ends.x, 1)} cups`, hx, 0, { dx: 0, dy: -14, align: 'center', color: ECON.budget });
      drawLabel(ctx, view, `${fmt(ends.y, 1)} books`, 0, hy, { dx: 14, dy: 0, baseline: 'middle', color: ECON.budget });
      drawScreenText(ctx, `${money(px)} × cups + ${money(py)} × books = ${money(income, 0)}`, width - 10, 10, { color: ECON.budget, align: 'right' });
      drawScreenText(ctx, 'drag either end, or the line itself', width - 10, 28, { color: ECON.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [income, px, py, drag, hover]
  );

  const hitTest = (mx: number, my: number): Handle => {
    const view = viewRef.current;
    if (!view) return null;
    if (screenDistance(view, mx, my, Math.min(ends.x, X_MAX), 0) < 16) return 'x';
    if (screenDistance(view, mx, my, 0, Math.min(ends.y, Y_MAX)) < 16) return 'y';
    // distance to the line in screen space
    const ax = view.sx(0);
    const ay = view.sy(ends.y);
    const bx = view.sx(ends.x);
    const by = view.sy(0);
    const t = clamp(((mx - ax) * (bx - ax) + (my - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
    if (Math.hypot(ax + t * (bx - ax) - mx, ay + t * (by - ay) - my) < 12) return 'line';
    return null;
  };

  const onMove = (mx: number, my: number) => {
    const view = viewRef.current;
    if (!view) return;
    const wx = view.wx(mx);
    const wy = view.wy(my);
    if (drag === 'x') setPx(clamp(Math.round((income / clamp(wx, 1, X_MAX)) * 20) / 20, 1, 12));
    else if (drag === 'y') setPy(clamp(Math.round((income / clamp(wy, 0.5, Y_MAX)) * 20) / 20, 2, 20));
    else if (drag === 'line') {
      // keep the grabbed point under the pointer: income = px·x + py·y at the pointer
      const g = grabRef.current;
      const shift = (px * (wx - g.startX) + py * (wy - g.startY));
      setIncome(clamp(Math.round(g.income + shift), 10, 150));
    } else setHover(hitTest(mx, my));
  };

  const area = affordableArea(budget);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT, touchAction: 'none', cursor: drag || hover ? 'grab' : 'default' }}
        role="img"
        aria-label={`Budget line for coffee at ${money(px)} a cup and books at ${money(py)} each with ${money(income, 0)} to spend. It meets the coffee axis at ${fmt(ends.x, 1)} cups and the books axis at ${fmt(ends.y, 1)} books.`}
        onPointerDown={(e) => {
          const [mx, my] = pointerPos(e);
          const h = hitTest(mx, my);
          if (!h || !viewRef.current) return;
          grabRef.current = { income, px, py, startX: viewRef.current.wx(mx), startY: viewRef.current.wy(my) };
          setDrag(h);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => onMove(...pointerPos(e))}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
        onPointerLeave={() => !drag && setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(ends.x, 1)}`} label="most coffee you can buy (cups)" />
          <DemoStat value={`${fmt(ends.y, 1)}`} label="most books you can buy" />
          <DemoStat value={fmt(px / py, 2)} label="books given up per extra cup" />
          <DemoStat value={fmt(area, 0)} label="area of the affordable set" />
        </div>
        <DemoCallout>
          The slope of the line is <strong>−px / py = −{fmt(px / py, 2)}</strong>. Every extra cup of coffee costs{' '}
          {money(px)}, which is {fmt(px / py, 2)} of a {money(py)} book: that is the <em>opportunity cost</em> of a cup,
          and only the ratio of prices sets it. Income decides how far out the line sits, not how steep it is.
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Income per month" value={income} displayValue={money(income, 0)} min={10} max={150} step={1} onValueChange={setIncome} />
          <LabeledSlider label="Price of coffee" value={px} displayValue={money(px)} min={1} max={12} step={0.05} onValueChange={setPx} />
          <LabeledSlider label="Price of a book" value={py} displayValue={money(py)} min={2} max={20} step={0.05} onValueChange={setPy} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setIncome(60);
              setPx(3);
              setPy(6);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          Dragging the coffee end changes the price of coffee and leaves income and the book price alone, so the books end
          stays put. The affordable set is the shaded triangle; its area, I² / (2·px·py), is one crude measure of how much
          choice the budget leaves you.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
