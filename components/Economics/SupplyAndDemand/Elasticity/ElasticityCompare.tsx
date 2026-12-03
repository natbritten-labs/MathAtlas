'use client';

import React, { useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { drawArrow, drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { constantElasticityQuantity } from '@/lib/economics/supply-and-demand/curves';
import { arcElasticity, classifyElasticity, percentChange } from '@/lib/economics/supply-and-demand/elasticity';
import {
  BOLD_FONT,
  SMALL_FONT,
  clearChart,
  clipToPlot,
  drawGuides,
  drawMarketAxes,
  fillPolygon,
  marketView,
  num,
  percent,
} from '../shared/marketChart';

/**
 * Same price change, different goods. Each curve has constant elasticity
 * and passes through today's price and quantity (both indexed to 100), so the
 * only difference between them is how strongly buyers respond. The arc
 * elasticity between the two points is computed with the midpoint method.
 */

const HEIGHT = 400;
const Q_MAX = 250;
const P_MAX = 140;

const GOODS = [
  { id: 'salt', label: 'Table salt', e: 0.1, why: 'Few substitutes and a tiny share of anyone’s budget: people buy about the same amount whatever it costs.' },
  { id: 'gas-short', label: 'Gasoline, first year', e: 0.25, why: 'In the short run people still have the same car and the same commute, so they keep filling up.' },
  { id: 'cigarettes', label: 'Cigarettes', e: 0.4, why: 'Addiction makes demand inelastic, though young smokers respond more strongly than older ones.' },
  { id: 'gas-long', label: 'Gasoline, after years', e: 0.7, why: 'Given time, people buy smaller cars, move closer to work or take the train: demand becomes more elastic.' },
  { id: 'soda', label: 'Soft drinks', e: 0.8, why: 'Plenty of other drinks to switch to; this is why soda taxes cut consumption noticeably.' },
  { id: 'air', label: 'Leisure air travel', e: 1.5, why: 'Holidays can be postponed, shortened or taken closer to home, so leisure travellers are price-sensitive (business travellers much less so).' },
  { id: 'brand', label: 'One brand of cereal', e: 3, why: 'A single brand among many close substitutes: raise its price and shoppers reach for the box next to it.' },
] as const;

type GoodId = (typeof GOODS)[number]['id'];

export function ElasticityCompare() {
  const [goodId, setGoodId] = useState<GoodId>('gas-short');
  const [change, setChange] = useState(10);
  const good = GOODS.find((g) => g.id === goodId)!;
  const p1 = 100 * (1 + change / 100);
  const q1 = constantElasticityQuantity(100, good.e, p1 / 100);
  const arc = change === 0 ? -good.e : arcElasticity(100, 100, q1, p1);
  const revenueChange = (p1 * q1) / 10000 - 1;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Quantity (today = 100)', yLabel: 'Price (today = 100)', yPrefix: '' });
      // revenue rectangles: today dashed, after the change filled
      fillPolygon(ctx, view, [[0, 0], [q1, 0], [q1, p1], [0, p1]], ECON.revenue);
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(view.sx(0), view.sy(100), view.sx(100) - view.sx(0), view.sy(0) - view.sy(100));
      ctx.restore();
      const restore = clipToPlot(ctx, view);
      for (const g of GOODS) {
        const selected = g.id === good.id;
        ctx.strokeStyle = ECON.demand;
        ctx.globalAlpha = selected ? 1 : 0.22;
        ctx.lineWidth = selected ? 3 : 1.5;
        ctx.beginPath();
        for (let k = 0; k <= 160; k++) {
          const p = 30 + (110 * k) / 160;
          const q = constantElasticityQuantity(100, g.e, p / 100);
          if (k) ctx.lineTo(view.sx(q), view.sy(p));
          else ctx.moveTo(view.sx(q), view.sy(p));
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      restore();
      const labelP = 132;
      drawScreenText(ctx, good.label, Math.min(view.sx(constantElasticityQuantity(100, good.e, labelP / 100)) + 8, width - 150), view.sy(labelP), {
        color: ECON.demand, font: BOLD_FONT, baseline: 'middle',
      });
      drawGuides(ctx, view, q1, p1);
      drawPoint(ctx, view, 100, 100, { color: ECON.muted, r: 5, hollow: true });
      if (change !== 0) drawArrow(ctx, view, 100, 100, Math.min(q1, Q_MAX), p1, { color: ECON.price, width: 2, head: 9 });
      drawPoint(ctx, view, Math.min(q1, Q_MAX), p1, { color: ECON.demand, r: 7 });
      drawScreenText(ctx, 'revenue: dashed today, violet after', width - 20, view.sy(P_MAX) + 4, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [good, p1, q1]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Demand for ${good.label}, elasticity ${good.e}. A ${change}% price change moves quantity by ${num(percentChange(100, q1) * 100, 1)}%.`}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Good"
          value={goodId}
          onValueChange={setGoodId}
          options={GOODS.map((g) => ({ value: g.id, label: g.label }))}
        />
        <LabeledSlider
          label="Change in price"
          value={change}
          displayValue={`${change > 0 ? '+' : ''}${change}%`}
          min={-25}
          max={25}
          step={1}
          onValueChange={setChange}
          tone="amber"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${change > 0 ? '+' : ''}${change}%`} label="price" tone="amber" />
          <DemoStat value={percent(percentChange(100, q1), 1)} label="quantity demanded" tone="cyan" />
          <DemoStat value={num(arc, 2)} label="arc elasticity (midpoints)" />
          <DemoStat
            value={percent(revenueChange, 1)}
            label="spending on the good"
            tone={revenueChange >= 0 ? 'emerald' : 'rose'}
          />
        </div>
        <DemoCallout>
          <strong>
            {good.label}: {classifyElasticity(good.e)} (about {good.e}).
          </strong>{' '}
          {good.why}{' '}
          {change !== 0 &&
            (good.e < 1
              ? `So a ${change > 0 ? 'rise' : 'cut'} in price ${change > 0 ? 'raises' : 'lowers'} total spending.`
              : `So a ${change > 0 ? 'rise' : 'cut'} in price ${change > 0 ? 'lowers' : 'raises'} total spending.`)}
        </DemoCallout>
        <DemoNote>
          The elasticities are rough, round values in the range economists typically estimate; real studies vary with
          place, period and method. Faint curves are the other goods, all through the same starting point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
