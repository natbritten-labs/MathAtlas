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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clamp, drawLabel, drawScreenText, pointerPos, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { affordability, cost, type Affordability } from '@/lib/economics/consumer-choice/budget';
import { BAD, GOOD, drawBudgetLine, drawGoodsAxes, goodsView, inQuadrant, money, shadeBudgetSet } from '../shared/chart';

/**
 * Click to put whole-number bundles of coffee and books in the basket. Each
 * is priced at the till: affordable with change left over, spending the
 * budget exactly, or over budget. The dot grid counts every affordable
 * whole-number bundle.
 */

const HEIGHT = 380;
const X_MAX = 24;
const Y_MAX = 12;

const COLORS: Record<Affordability, string> = { inside: GOOD, on: ECON.budget, outside: BAD };
const VERDICT: Record<Affordability, string> = { inside: 'affordable, money left over', on: 'spends the budget exactly', outside: 'over budget' };

interface Item {
  x: number;
  y: number;
}

export function FillTheBasket() {
  const [income, setIncome] = useState(60);
  const [px, setPx] = useState(3);
  const [py, setPy] = useState(6);
  const [cups, setCups] = useState(8);
  const [books, setBooks] = useState(4);
  const [basket, setBasket] = useState<Item[]>([{ x: 4, y: 3 }, { x: 10, y: 5 }, { x: 16, y: 6 }]);
  const [grid, setGrid] = useState(false);
  const viewRef = useRef<PlotView | null>(null);

  const budget = { px, py, income };
  const status = affordability(budget, cups, books, 1e-9);
  const price = cost(budget, cups, books);

  let affordableCount = 0;
  let exactCount = 0;
  for (let x = 0; x <= Math.floor(income / px); x++)
    for (let y = 0; y <= Math.floor((income - px * x) / py + 1e-9); y++) {
      affordableCount++;
      if (Math.abs(px * x + py * y - income) < 1e-9) exactCount++;
    }

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, X_MAX, Y_MAX);
      viewRef.current = view;
      drawGoodsAxes(ctx, view, 'coffee (cups)', 'books');
      inQuadrant(ctx, view, () => {
        shadeBudgetSet(ctx, view, budget, 'rgba(52, 211, 153, 0.10)');
        drawBudgetLine(ctx, view, budget);
      });
      if (grid) {
        for (let x = 0; x <= X_MAX; x++)
          for (let y = 0; y <= Y_MAX; y++) {
            const s = affordability(budget, x, y, 1e-9);
            ctx.beginPath();
            ctx.arc(view.sx(x), view.sy(y), s === 'outside' ? 1.5 : 2.5, 0, 2 * Math.PI);
            ctx.fillStyle = s === 'outside' ? 'rgba(148, 163, 184, 0.25)' : COLORS[s];
            ctx.fill();
          }
      }
      for (const item of basket) {
        const s = affordability(budget, item.x, item.y, 1e-9);
        ctx.beginPath();
        ctx.arc(view.sx(item.x), view.sy(item.y), 6, 0, 2 * Math.PI);
        ctx.fillStyle = COLORS[s];
        ctx.fill();
        ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        drawLabel(ctx, view, money(cost(budget, item.x, item.y), 0), item.x, item.y, { color: COLORS[s], dx: 8, dy: -6, font: '11px ui-sans-serif, system-ui, sans-serif' });
      }
      // the cursor bundle, with its cost broken down
      const cx = view.sx(cups);
      const cy = view.sy(books);
      ctx.strokeStyle = COLORS[status];
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, view.sy(0));
      ctx.lineTo(cx, cy);
      ctx.lineTo(view.sx(0), cy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, 2 * Math.PI);
      ctx.strokeStyle = COLORS[status];
      ctx.lineWidth = 2.5;
      ctx.stroke();
      drawScreenText(ctx, `${cups} cups × ${money(px)} + ${books} books × ${money(py)} = ${money(price)}`, width - 10, 10, { color: COLORS[status], align: 'right' });
      drawScreenText(ctx, VERDICT[status], width - 10, 28, { color: COLORS[status], align: 'right' });
      drawScreenText(ctx, 'click to add a bundle to the basket', width - 10, height - 36, { color: ECON.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [income, px, py, cups, books, basket, grid]
  );

  const add = (x: number, y: number) => setBasket((b) => [...b.filter((i) => i.x !== x || i.y !== y), { x, y }].slice(-12));

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Coffee and books chart with a budget of ${money(income, 0)}. The selected bundle of ${cups} cups and ${books} books costs ${money(price)}: ${VERDICT[status]}.`}
        onPointerDown={(e) => {
          const view = viewRef.current;
          if (!view) return;
          const [mx, my] = pointerPos(e);
          const x = clamp(Math.round(view.wx(mx)), 0, X_MAX);
          const y = clamp(Math.round(view.wy(my)), 0, Y_MAX);
          setCups(x);
          setBooks(y);
          add(x, y);
        }}
        onPointerMove={(e) => {
          const view = viewRef.current;
          if (!view || e.pointerType !== 'mouse') return;
          const [mx, my] = pointerPos(e);
          setCups(clamp(Math.round(view.wx(mx)), 0, X_MAX));
          setBooks(clamp(Math.round(view.wy(my)), 0, Y_MAX));
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(price)} label={`${cups} cups and ${books} books cost`} />
          <DemoStat
            value={money(Math.abs(income - price))}
            label={price <= income ? 'left over' : 'short by'}
            alarming={price > income}
          />
          <DemoStat value={affordableCount} label="affordable whole-number bundles" />
          <DemoStat value={exactCount} label="of them spend every cent" />
        </div>
        <DemoCallout>
          A <em>bundle</em> is a list of quantities, here cups of coffee and books. It is affordable when its cost is at
          most your income. The <em>budget set</em> is every affordable bundle; its outer edge, the{' '}
          <em>budget line</em>, is the bundles that cost exactly {money(income, 0)}.
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Cups of coffee" value={cups} min={0} max={X_MAX} step={1} onValueChange={setCups} />
          <LabeledSlider label="Books" value={books} min={0} max={Y_MAX} step={1} onValueChange={setBooks} />
          <LabeledSlider label="Income per month" value={income} displayValue={money(income, 0)} min={12} max={120} step={1} onValueChange={setIncome} />
          <div className="grid grid-cols-2 gap-3">
            <LabeledSlider label="Coffee" value={px} displayValue={money(px)} min={1} max={6} step={0.5} onValueChange={setPx} />
            <LabeledSlider label="Book" value={py} displayValue={money(py)} min={2} max={12} step={0.5} onValueChange={setPy} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => add(cups, books)}>
            Add to basket
          </ActionButton>
          <ActionButton onClick={() => setBasket([])}>Empty the basket</ActionButton>
          <ToggleButton pressed={grid} onPressedChange={setGrid}>
            Show every whole-number bundle
          </ToggleButton>
        </div>
        <DemoNote>
          Green bundles leave change, purple ones land exactly on the line, red ones cost too much. Change a price or your
          income and the basket is re-priced: the same bundle can move from affordable to out of reach without you
          changing anything.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
