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
  drawArrow,
  drawPoint,
  drawScreenText,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  equilibrium,
  excessDemand,
  quantityDemanded,
  quantitySupplied,
  type LinearDemand,
  type LinearSupply,
} from '@/lib/economics/supply-and-demand/curves';
import {
  SMALL_FONT,
  clearChart,
  drawBracket,
  drawDemandCurve,
  drawMarketAxes,
  drawPriceLine,
  drawSupplyCurve,
  marketView,
  money,
  num,
  useCanvasDrag,
} from '../shared/marketChart';

/**
 * Walrasian price adjustment in a coffee market. Set any price and press
 * play: each round, a shortage lets sellers raise the price and a glut
 * forces them to cut it, by an amount proportional to the gap. The price
 * history on the right shares the price axis with the market chart.
 */

const HEIGHT = 380;
const Q_MAX = 22;
const P_MAX = 9;
const D: LinearDemand = { a: 8, b: 0.5 };
const S: LinearSupply = { c: 1, d: 0.2 };
const EQ = equilibrium(D, S);
const ROUND_SECONDS = 0.45;
const MAX_ROUNDS = 40;

export function PriceAdjustment() {
  const [price, setPrice] = useState(6.5);
  const [history, setHistory] = useState<number[]>([6.5]);
  const [running, setRunning] = useState(false);
  const [k, setK] = useState(0.08);
  const viewRef = useRef<PlotView | null>(null);
  const clockRef = useRef(0);

  const qd = quantityDemanded(D, price);
  const qs = quantitySupplied(S, price);
  const gap = qd - qs;
  const settled = Math.abs(gap) < 0.05;

  const step = () => {
    const next = clamp(price + k * excessDemand(D, S, price), 0, P_MAX);
    setPrice(next);
    setHistory((h) => (h.length > MAX_ROUNDS ? h : [...h, next]));
  };

  useAnimationFrame((dt) => {
    clockRef.current += dt;
    if (clockRef.current < ROUND_SECONDS) return;
    clockRef.current = 0;
    if (settled || history.length > MAX_ROUNDS) {
      setRunning(false);
      return;
    }
    step();
  }, running);

  const restart = (p: number) => {
    setPrice(p);
    setHistory([p]);
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Thousand cups per day', yLabel: 'Price per cup ($)' });
      drawDemandCurve(ctx, view, D);
      drawSupplyCurve(ctx, view, S);
      drawPriceLine(ctx, view, price, { label: money(price) });
      drawPoint(ctx, view, EQ.q, EQ.p, { color: ECON.equilibrium, r: 4, hollow: true });
      if (!settled) {
        const shortage = gap > 0;
        drawBracket(ctx, view, qs, qd, price, {
          color: shortage ? ECON.shortage : ECON.glut,
          label: `${shortage ? 'shortage' : 'surplus'} ${num(Math.abs(gap), 1)}k`,
        });
        drawPoint(ctx, view, qs, price, { color: ECON.supply, r: 5 });
        drawPoint(ctx, view, qd, price, { color: ECON.demand, r: 5 });
        // which way the price is pushed
        const x = view.wx(view.sx(0) + 18);
        const len = Math.min(1.2, Math.abs(gap) * 0.15 + 0.3);
        drawArrow(ctx, view, x, price, x, price + (shortage ? len : -len), { color: shortage ? ECON.shortage : ECON.glut, width: 3, head: 9 });
      } else {
        drawPoint(ctx, view, EQ.q, EQ.p, { color: ECON.equilibrium, r: 7 });
        drawScreenText(ctx, 'market clears', view.sx(EQ.q) + 10, view.sy(EQ.p) + 6, { color: ECON.equilibrium, font: SMALL_FONT });
      }
      if (!running) drawScreenText(ctx, 'drag the price line', width - 20, height - 54, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [price, settled, gap, running]
  );

  const { canvasRef: historyRef } = useCanvas(
    (ctx, width, height) => {
      const rounds = Math.max(12, history.length);
      const view = marketView(width, height, rounds, P_MAX, { left: 44 });
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Round', yLabel: 'Price ($)', xStep: rounds > 24 ? 10 : 5 });
      drawPriceLine(ctx, view, EQ.p, { color: 'rgba(253, 230, 138, 0.45)', label: `equilibrium ${money(EQ.p)}` });
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 2;
      ctx.beginPath();
      history.forEach((p, i) => (i ? ctx.lineTo(view.sx(i), view.sy(p)) : ctx.moveTo(view.sx(i), view.sy(p))));
      ctx.stroke();
      history.forEach((p, i) => drawPoint(ctx, view, i, p, { color: ECON.price, r: i === history.length - 1 ? 5 : 3 }));
    },
    [history]
  );

  const drag = useCanvasDrag((_px, py) => {
    const view = viewRef.current;
    if (!view) return false;
    setRunning(false);
    restart(Math.round(clamp(view.wy(py), 0.2, P_MAX - 0.2) * 20) / 20);
  });

  const overshoot = k * (1 / D.b + 1 / S.d) > 1;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-ns-resize"
          style={{ height: HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Coffee market at ${money(price)}: ${num(qd, 1)} thousand cups demanded, ${num(qs, 1)} supplied.`}
          {...drag}
        />
        <canvas
          ref={historyRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Price history over ${history.length - 1} rounds, approaching ${money(EQ.p)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(price)} label="price per cup" tone="amber" />
          <DemoStat value={num(qd, 1)} label="demanded (thousand cups)" tone="cyan" />
          <DemoStat value={num(qs, 1)} label="supplied (thousand cups)" tone="orange" />
          <DemoStat
            value={settled ? 'cleared' : `${num(Math.abs(gap), 1)}k`}
            label={settled ? 'market' : gap > 0 ? 'shortage' : 'surplus (glut)'}
            tone={settled ? 'amber' : gap > 0 ? 'rose' : 'emerald'}
          />
        </div>
        <DemoCallout>
          {settled ? (
            <>
              At {money(EQ.p)} every buyer who wants a cup at that price gets one and every café that wants to sell at that
              price can. Nobody has a reason to change the price: this is the <strong>equilibrium</strong>.
            </>
          ) : gap > 0 ? (
            <>
              At {money(price)} buyers want {num(gap, 1)} thousand more cups than cafés offer. Queues form and cafés sell out,
              so they can raise the price, which both brings out more supply and chokes off some demand.
            </>
          ) : (
            <>
              At {money(price)} cafés offer {num(-gap, 1)} thousand more cups than buyers want. Unsold coffee piles up, so sellers
              cut the price, which both tempts buyers and makes the dearest cups not worth brewing.
            </>
          )}
        </DemoCallout>
        <LabeledSlider
          label="How hard the price reacts to a gap"
          value={k}
          displayValue={`${num(k * 100, 0)}¢ per thousand cups`}
          min={0.02}
          max={0.26}
          step={0.01}
          onValueChange={setK}
          tone="amber"
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={settled && !running}>
            {running ? 'Pause' : 'Let the market adjust'}
          </ActionButton>
          <ActionButton onClick={step} disabled={running || settled}>
            One round
          </ActionButton>
          <ActionButton onClick={() => restart(1.5)}>Start at $1.50</ActionButton>
          <ActionButton onClick={() => restart(6.5)}>Start at $6.50</ActionButton>
        </div>
        <DemoNote>
          Each round the price changes by the reaction strength times the gap between quantity demanded and supplied.
          {overshoot
            ? ' At this strength sellers overreact: the price overshoots and zigzags in towards equilibrium.'
            : ' Turn the reaction up past about 15¢ and the price starts to overshoot.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
