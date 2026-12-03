'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawFunction, drawLabel, drawPoint, drawScreenText, drawSegment, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  OLIGOPOLY_EXAMPLE,
  bertrandBestResponse,
  cournotEquilibrium,
  marketPrice,
} from '@/lib/economics/firms-and-markets/oligopoly';
import { CHART_HEIGHT, FIRM, SMALL_FONT, econView, fillPolygon, fillRect, money, num } from '../shared/chart';

/**
 * How many rivals does it take? Competing on quantity (Cournot), each new
 * firm expands total output and the price slides from the monopoly level
 * toward marginal cost, but only reaches it in the limit. Competing on price
 * with identical products (Bertrand), two firms are already enough: each
 * undercuts the other until the price hits cost. Start a price war and
 * watch it happen.
 */

const N_MAX = 20;
const TICK = 2;
const WAR_STEP = 0.35;

type Mode = 'cournot' | 'bertrand';

export function NumberOfFirms() {
  const [mode, setMode] = useState<Mode>('cournot');
  const [n, setN] = useState(2);
  const [war, setWar] = useState<number[]>([]);
  const [fighting, setFighting] = useState(false);
  const clock = useRef(0);

  const m = OLIGOPOLY_EXAMPLE;
  const monopolyPrice = (m.a + m.c) / 2;
  const cournot = cournotEquilibrium(m, n);
  const warPrice = war.length ? war[war.length - 1] : monopolyPrice;
  const price = mode === 'cournot' ? cournot.price : warPrice;
  const quantity = (m.a - price) / m.b;
  const markup = price - m.c;
  const dwl = 0.5 * ((m.a - m.c) / m.b - quantity) * markup;

  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current < WAR_STEP) return;
    clock.current = 0;
    const last = war.length ? war[war.length - 1] : monopolyPrice;
    const next = bertrandBestResponse(m, last, TICK);
    if (next === last) {
      setFighting(false);
      return;
    }
    setWar((w) => [...w, next]);
  }, fighting);

  const { canvasRef: marketRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: 100, yMax: 110 }, { xLabel: 'market quantity Q', yLabel: 'price' });
      // deadweight loss triangle between demand and MC beyond Q
      if (markup > 0.3) fillPolygon(ctx, view, [[quantity, price], [(m.a - m.c) / m.b, m.c], [quantity, m.c]], ECON.deadweightLoss);
      fillRect(ctx, view, 0, m.c, quantity, price, ECON.producerSurplus);
      drawFunction(ctx, view, (x) => marketPrice(m, x), { from: 0, to: 100, color: ECON.demand, width: 2.5 });
      drawSegment(ctx, view, 0, m.c, 100, m.c, { color: ECON.marginalCost, width: 2.25 });
      drawLabel(ctx, view, 'marginal cost', 100, m.c, { color: ECON.marginalCost, align: 'right', dx: -4, dy: 12, baseline: 'top', font: SMALL_FONT });
      if (mode === 'cournot') {
        for (let k = 1; k <= N_MAX; k++) {
          const e = cournotEquilibrium(m, k);
          drawPoint(ctx, view, e.total, e.price, { color: 'rgba(253, 230, 138, 0.35)', r: 2.5, ring: false });
        }
      }
      drawSegment(ctx, view, 0, price, quantity, price, { color: ECON.price, width: 1.5, dash: [4, 4] });
      drawPoint(ctx, view, quantity, price, { color: ECON.equilibrium, r: 6 });
      drawLabel(ctx, view, money(price, true), 0, price, { color: ECON.price, dx: 30, dy: -4, font: SMALL_FONT });
      drawScreenText(ctx, 'orange: profit above cost   rose: lost trades', 10, 8, { color: ECON.muted, font: SMALL_FONT });
    },
    [mode, n, price, quantity, markup]
  );

  const { canvasRef: sideRef } = useCanvas(
    (ctx, width, height) => {
      if (mode === 'cournot') {
        const view = econView(ctx, width, height, { xMax: N_MAX + 0.8, yMax: 70, xMin: -0.8 }, { xLabel: 'number of firms n', yLabel: 'price', xStep: 2 });
        for (let k = 1; k <= N_MAX; k++) {
          const e = cournotEquilibrium(m, k);
          fillRect(ctx, view, k - 0.35, 0, k + 0.35, e.price, k === n ? ECON.price : 'rgba(253, 230, 138, 0.3)');
        }
        drawSegment(ctx, view, 0, m.c, view.xMax, m.c, { color: ECON.marginalCost, width: 2, dash: [5, 4] });
        drawLabel(ctx, view, `price = (100 + 20n) / (n + 1)`, N_MAX, 64, { color: ECON.price, align: 'right', dx: 0, dy: 0, font: SMALL_FONT });
        drawLabel(ctx, view, money(cournot.price, true), n, cournot.price, { color: ECON.price, align: 'center', dx: 0, dy: -6, font: SMALL_FONT });
      } else {
        const rounds = Math.max(12, war.length + 1);
        const view = econView(ctx, width, height, { xMax: rounds, yMax: 70 }, { xLabel: 'round of the price war', yLabel: 'price' });
        drawSegment(ctx, view, 0, m.c, view.xMax, m.c, { color: ECON.marginalCost, width: 2, dash: [5, 4] });
        const prices = [monopolyPrice, ...war];
        prices.forEach((p, i) => {
          const firm = i % 2;
          fillRect(ctx, view, i + 0.15, 0, i + 0.85, p, firm === 0 ? FIRM[0] : FIRM[1]);
        });
        drawScreenText(ctx, 'firm 1', 10, 8, { color: FIRM[0], font: SMALL_FONT });
        drawScreenText(ctx, 'firm 2', 56, 8, { color: FIRM[1], font: SMALL_FONT });
        drawScreenText(ctx, `each new low price wins every customer`, 10, 24, { color: ECON.muted, font: SMALL_FONT });
      }
    },
    [mode, n, war, cournot]
  );

  let message: React.ReactNode;
  if (mode === 'cournot') {
    message =
      n === 1
        ? <>One firm is a monopoly: it sells {num(cournot.total)} units at {money(cournot.price)}, a markup of {money(markup)} over cost.</>
        : <>With {n} firms each producing {num(cournot.perFirm, 3)}, total output is {num(cournot.total, 3)} and the price is {money(cournot.price, true)}. Each firm ignores the price cut it imposes on its rivals when it expands, so together they produce more than a monopolist would. The markup shrinks like 1/(n + 1): {money(markup, true)} now.</>;
  } else {
    message =
      war.length === 0
        ? <>Both firms sell an identical product and buyers go to whoever is cheaper. Start at the monopoly price, {money(monopolyPrice)}, and let each firm undercut.</>
        : warPrice > m.c
          ? <>Undercutting to {money(warPrice)} steals the whole market, so the rival undercuts back.</>
          : <>The war ends at marginal cost, {money(m.c)}: undercutting further would mean selling at a loss. Two firms, zero profit, and the same price and output as perfect competition. This is the Bertrand paradox.</>;
  }

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={marketRef}
          className="block w-full"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`Market demand and marginal cost with price ${money(price, true)} and quantity ${num(quantity)}.`}
        />
        <canvas
          ref={sideRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={mode === 'cournot' ? 'Bar chart of the Cournot price for 1 to 20 firms.' : 'Prices in successive rounds of a price war.'}
        />
      </div>
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="How firms compete"
          value={mode}
          onValueChange={(v) => {
            setMode(v);
            setFighting(false);
          }}
          options={[
            { value: 'cournot', label: 'Compete on quantity (Cournot)' },
            { value: 'bertrand', label: 'Compete on price (Bertrand)' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(price, true)} label="market price" tone="amber" />
          <DemoStat value={money(markup, true)} label="markup over marginal cost" tone="orange" />
          <DemoStat value={num(quantity, 3)} label="total output" />
          <DemoStat value={money(dwl)} label="deadweight loss" tone="rose" alarming={dwl > 1} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        {mode === 'cournot' ? (
          <LabeledSlider label="Number of firms" value={n} min={1} max={N_MAX} step={1} onValueChange={setN} />
        ) : (
          <div className="flex flex-wrap gap-2">
            <ActionButton
              primary
              disabled={fighting}
              onClick={() => {
                setWar([]);
                clock.current = 0;
                setFighting(true);
              }}
            >
              {war.length ? 'Start the price war again' : 'Start the price war'}
            </ActionButton>
          </div>
        )}
        <DemoNote>
          Same market throughout: demand P = 100 − Q and a marginal cost of $20 for every firm. Prices in the price war move in
          steps of ${TICK}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
