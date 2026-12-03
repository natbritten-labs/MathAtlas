'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawLabel, drawPoint, drawScreenText, drawSegment, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { costsFromProduction } from '@/lib/economics/firms-and-markets/costs';
import { BAKERY, averageProduct, marginalProduct, totalProduct } from '@/lib/economics/firms-and-markets/production';
import { CHART_HEIGHT, PRODUCT, SMALL_FONT, econView, fillRect, money, num } from '../shared/chart';

/**
 * Costs are production seen in a mirror. Each baker costs the same daily
 * wage, so the loaves a baker adds cost wage ÷ marginal product apiece:
 * when marginal product rises, marginal cost falls, and when diminishing
 * returns set in, marginal cost climbs. Pick a baker on either chart and
 * the matching bar and cost step light up together.
 */

const MAX_WORKERS = 8;

export function WagesToCosts() {
  const [wage, setWage] = useState(94);
  const [selected, setSelected] = useState(4);
  const rows = costsFromProduction(BAKERY, wage, 0, MAX_WORKERS);
  const row = rows[selected - 1];
  const mp = marginalProduct(BAKERY, selected);

  const { canvasRef: productRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: MAX_WORKERS + 0.8, yMax: 28, xMin: -0.6 }, {
        xLabel: 'baker number', yLabel: 'loaves per day', xStep: 1, yStep: 5,
      });
      for (let L = 1; L <= MAX_WORKERS; L++) {
        fillRect(ctx, view, L - 0.35, 0, L + 0.35, marginalProduct(BAKERY, L), L === selected ? PRODUCT.marginal : PRODUCT.marginalSoft);
      }
      for (let L = 2; L <= MAX_WORKERS; L++) {
        drawSegment(ctx, view, L - 1, averageProduct(BAKERY, L - 1), L, averageProduct(BAKERY, L), { color: PRODUCT.average, width: 2 });
      }
      for (let L = 1; L <= MAX_WORKERS; L++) drawPoint(ctx, view, L, averageProduct(BAKERY, L), { color: PRODUCT.average, r: 3.5 });
      drawLabel(ctx, view, `+${num(mp)} loaves`, selected, mp, { color: PRODUCT.marginal, align: 'center', dx: 0, dy: -4 });
      drawScreenText(ctx, 'marginal product (bars)', 10, 8, { color: PRODUCT.marginal, font: SMALL_FONT });
      drawScreenText(ctx, 'average product (dots)', 10, 24, { color: PRODUCT.average, font: SMALL_FONT });
    },
    [selected]
  );

  const { canvasRef: costRef } = useCanvas(
    (ctx, width, height) => {
      const top = (wage / 5.5) * 1.2;
      const view = econView(ctx, width, height, { xMax: 140, yMax: top }, { xLabel: 'loaves per day q', yLabel: 'dollars per loaf' });
      // marginal cost: a step over the loaves each baker adds
      rows.forEach((r, i) => {
        const q0 = totalProduct(BAKERY, i);
        const active = i + 1 === selected;
        if (active) fillRect(ctx, view, q0, 0, r.output, r.marginalCost, 'rgba(45, 212, 191, 0.18)');
        drawSegment(ctx, view, q0, r.marginalCost, r.output, r.marginalCost, { color: ECON.marginalCost, width: active ? 4 : 2.25 });
        if (i > 0) drawSegment(ctx, view, q0, rows[i - 1].marginalCost, q0, r.marginalCost, { color: 'rgba(45, 212, 191, 0.35)', width: 1 });
      });
      rows.forEach((r, i) => {
        if (i > 0) drawSegment(ctx, view, rows[i - 1].output, rows[i - 1].averageVariableCost, r.output, r.averageVariableCost, { color: ECON.averageCost, width: 2 });
      });
      rows.forEach((r) => drawPoint(ctx, view, r.output, r.averageVariableCost, { color: ECON.averageCost, r: 3.5 }));
      drawLabel(ctx, view, money(row.marginalCost, true), (totalProduct(BAKERY, selected - 1) + row.output) / 2, row.marginalCost, {
        color: ECON.marginalCost, align: 'center', dx: 0, dy: -6,
      });
      drawScreenText(ctx, 'marginal cost = wage ÷ marginal product', 10, 8, { color: ECON.marginalCost, font: SMALL_FONT });
      drawScreenText(ctx, 'average variable cost = wage ÷ average product', 10, 24, { color: ECON.averageCost, font: SMALL_FONT });
    },
    [wage, selected]
  );

  const previousMp = selected > 1 ? marginalProduct(BAKERY, selected - 1) : 0;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={productRef}
          className="block w-full"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`Marginal product of each of ${MAX_WORKERS} bakers, with baker ${selected} highlighted.`}
        />
        <canvas
          ref={costRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`Marginal cost and average variable cost per loaf at a wage of ${money(wage)} a day.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(mp)} label={`loaves added by baker ${selected}`} tone="emerald" />
          <DemoStat value={money(row.marginalCost, true)} label="marginal cost of those loaves" tone="teal" />
          <DemoStat value={money(row.averageVariableCost, true)} label="average variable cost per loaf" tone="emerald" />
          <DemoStat value={num(row.output)} label={`loaves from ${selected} baker${selected > 1 ? 's' : ''}`} />
        </div>
        <DemoCallout>
          Baker {selected} costs {money(wage)} a day and adds {num(mp)} loaves, so each of those loaves costs {money(wage, true)} ÷{' '}
          {num(mp)} = <strong>{money(row.marginalCost, true)}</strong>.{' '}
          {mp > previousMp
            ? 'Marginal product is still rising, so marginal cost is falling.'
            : mp === previousMp
              ? 'This baker adds as much as the last, the top of the marginal product hill and the bottom of the marginal cost valley.'
              : 'Diminishing returns have set in: each baker adds fewer loaves, so each loaf costs more. The tallest bar on the left is the lowest step on the right.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Look at baker number" value={selected} min={1} max={MAX_WORKERS} step={1} onValueChange={setSelected} />
          <LabeledSlider label="Daily wage" value={wage} displayValue={money(wage)} min={40} max={200} step={1} onValueChange={setWage} tone="teal" />
        </div>
        <DemoNote>
          A higher wage stretches the cost curves upward but leaves their shape alone: the shape comes from the production
          function. The rent on the shop is a fixed cost, so it does not appear in marginal or average variable cost at all.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
