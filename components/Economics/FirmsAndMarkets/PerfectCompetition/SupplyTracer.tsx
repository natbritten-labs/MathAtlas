'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import {
  clamp,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  drawSegment,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { BAKERY_COST, averageVariableCost, marginalCost, outputWhereMarginalCostIs } from '@/lib/economics/firms-and-markets/costs';
import { firmSupply, keyPrices, priceTakerChoice } from '@/lib/economics/firms-and-markets/competition';
import { CHART_HEIGHT, SMALL_FONT, econView, fillRect, money, num, useCanvasDrag } from '../shared/chart';

/**
 * Where a firm's supply curve comes from. Each price gives one best output,
 * and those (output, price) pairs are the supply curve. Sweep the price
 * from low to high: nothing is produced below the shutdown price, then
 * output jumps to the bottom of the AVC curve and climbs along marginal
 * cost. Between the shutdown and break-even prices the bakery is losing
 * money but less than it would by closing, which the bars compare.
 */

const Q_MAX = 12;
const P_MAX = 130;
const AVC_COLOR = '#86efac';

export function SupplyTracer() {
  const [price, setPrice] = useState(18);
  const [traced, setTraced] = useState<number[]>([18]);
  const [sweeping, setSweeping] = useState(false);
  const firmView = useRef<PlotView | null>(null);

  const k = BAKERY_COST;
  const { shutdown, breakEven, shutdownQ } = keyPrices(k);
  const choice = priceTakerChoice(k, price);
  // what producing at P = MC would earn even when shut down is better
  const qIfOpen = outputWhereMarginalCostIs(k, price) ?? 0;
  const profitIfOpen = price * qIfOpen - (k.fixed + qIfOpen * averageVariableCost(k, qIfOpen));

  const record = (p: number) => {
    setPrice(p);
    setTraced((t) => (t.includes(p) ? t : [...t, p]));
  };

  useAnimationFrame((dt) => {
    const next = Math.min(125, price + dt * 22);
    record(Math.round(next * 2) / 2);
    if (next >= 125) setSweeping(false);
  }, sweeping);

  const { canvasRef: firmRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: P_MAX }, { xLabel: 'trays q', yLabel: 'dollars per tray' });
      firmView.current = view;
      // variable-cost rectangle: revenue covers it when P ≥ AVC
      if (qIfOpen > 0) {
        const avc = averageVariableCost(k, qIfOpen);
        fillRect(ctx, view, 0, 0, qIfOpen, Math.min(price, avc), 'rgba(134, 239, 172, 0.12)');
        if (price < avc) fillRect(ctx, view, 0, price, qIfOpen, avc, ECON.loss);
      }
      drawFunction(ctx, view, (x) => averageVariableCost(k, x), { from: 0, to: Q_MAX, color: AVC_COLOR, width: 2.25 });
      drawFunction(ctx, view, (x) => marginalCost(k, x), { from: 0, to: Q_MAX, color: ECON.marginalCost, width: 2.5 });
      drawSegment(ctx, view, 0, price, Q_MAX, price, { color: ECON.price, width: 2.25 });
      drawLabel(ctx, view, `P = ${money(price)}`, Q_MAX, price, { color: ECON.price, align: 'right', dx: -4, dy: -6 });
      drawSegment(ctx, view, 0, shutdown, Q_MAX, shutdown, { color: 'rgba(134, 239, 172, 0.4)', width: 1, dash: [4, 4] });
      drawLabel(ctx, view, `shutdown price ${money(shutdown)}`, 0, shutdown, { color: AVC_COLOR, dx: 30, dy: 12, baseline: 'top', font: SMALL_FONT });
      if (!choice.shutDown) drawPoint(ctx, view, choice.quantity, price, { color: ECON.text, r: 6 });
      else if (qIfOpen > 0) drawPoint(ctx, view, qIfOpen, price, { color: ECON.deadweightLossLine, r: 5, hollow: true });
      drawScreenText(ctx, 'MC', 10, 8, { color: ECON.marginalCost, font: SMALL_FONT });
      drawScreenText(ctx, 'AVC', 34, 8, { color: AVC_COLOR, font: SMALL_FONT });
      drawScreenText(ctx, 'drag up and down to set the price', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [price, choice, qIfOpen]
  );

  const { canvasRef: supplyRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: P_MAX }, { xLabel: 'trays supplied q', yLabel: 'price' });
      // the full curve, faintly, once enough has been traced to see the shape
      if (traced.length > 30) {
        drawSegment(ctx, view, 0, 0, 0, shutdown, { color: 'rgba(45, 212, 191, 0.35)', width: 5 });
        const pts: [number, number][] = [];
        for (let p = shutdown; p <= P_MAX; p += 0.5) pts.push([firmSupply(k, p), p]);
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.35)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
        ctx.stroke();
        drawSegment(ctx, view, 0, shutdown, shutdownQ, shutdown, { color: 'rgba(226, 232, 240, 0.35)', width: 1, dash: [3, 4] });
        drawLabel(ctx, view, 'the jump at the shutdown price', shutdownQ, shutdown, { color: ECON.muted, dx: 8, dy: 4, baseline: 'top', font: SMALL_FONT });
      }
      for (const p of traced) drawPoint(ctx, view, firmSupply(k, p), p, { color: ECON.marginalCost, r: 3, ring: false });
      drawPoint(ctx, view, choice.quantity, price, { color: ECON.text, r: 6 });
      drawSegment(ctx, view, 0, breakEven, Q_MAX, breakEven, { color: 'rgba(52, 211, 153, 0.35)', width: 1, dash: [4, 4] });
      drawLabel(ctx, view, `break-even ${money(breakEven)}`, Q_MAX, breakEven, { color: ECON.averageCost, align: 'right', dx: -4, dy: -4, font: SMALL_FONT });
      drawScreenText(ctx, `${traced.length} prices tried`, 10, 8, { color: ECON.marginalCost, font: SMALL_FONT });
    },
    [traced, price, choice]
  );

  const drag = useCanvasDrag((_px, py) => {
    if (!firmView.current) return;
    setSweeping(false);
    record(Math.round(clamp(firmView.current.wy(py), 5, 125)));
  });

  let message: React.ReactNode;
  if (choice.shutDown) {
    message = qIfOpen > 0
      ? <>If the bakery opened it would make {num(qIfOpen, 2)} trays and lose {money(-profitIfOpen)}: more than the {money(k.fixed)} rent it owes anyway. Revenue does not cover the wages and flour (the rose strip), so it stays closed and supplies nothing.</>
      : <>The price is below even the lowest point of marginal cost. Nothing is worth baking: supply is zero.</>;
  } else if (price < breakEven) {
    message = <>Open at a loss: the bakery loses {money(-choice.profit)} by baking {num(choice.quantity, 2)} trays, against {money(k.fixed)} by closing. Revenue covers all the variable costs and {money(price * choice.quantity - (choice.cost - k.fixed))} of the rent.</>;
  } else {
    message = <>Above the break-even price the bakery makes a profit. Every higher price moves it further up its marginal cost curve: that rising stretch of MC is its supply curve.</>;
  }

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={firmRef}
          className="block w-full cursor-ns-resize"
          style={{ height: CHART_HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Marginal and average variable cost with the price at ${money(price)}.`}
          {...drag}
        />
        <canvas
          ref={supplyRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`The firm's supply curve, traced at ${traced.length} prices.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(choice.quantity, 2)} label="trays supplied" tone="teal" />
          <DemoStat value={qIfOpen > 0 ? money(profitIfOpen) : '—'} label="profit if it bakes (P = MC)" alarming={profitIfOpen < -k.fixed} />
          <DemoStat value={money(-k.fixed)} label="profit if it closes" />
          <DemoStat value={choice.shutDown ? 'close' : 'bake'} label="better choice" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider
          label="Market price"
          value={price}
          displayValue={money(price, price % 1 !== 0)}
          min={5}
          max={125}
          step={0.5}
          tone="amber"
          onValueChange={(p) => {
            setSweeping(false);
            record(p);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setTraced([5]);
              setPrice(5);
              setSweeping(true);
            }}
          >
            Sweep the price from $5 to $125
          </ActionButton>
          <ActionButton onClick={() => setTraced([price])}>Clear the trace</ActionButton>
        </div>
        <DemoNote>
          The rule: shut down if price is below average variable cost. The rent is a sunk cost in the short run, so it should
          not affect whether to open today. In the long run, when the lease is up, a firm leaves if the price stays below
          average total cost.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
