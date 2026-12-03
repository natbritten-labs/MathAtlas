'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawLabel, drawPoint, drawScreenText, drawSegment, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  LAKESIDE,
  salopFreeEntry,
  salopOptimum,
  salopPrice,
  salopProfit,
  salopTravelCost,
  type CircularCity,
} from '@/lib/economics/firms-and-markets/monopolistic-competition';
import { CHART_HEIGHT, SMALL_FONT, econView, fillRect, money, num } from '../shared/chart';

/**
 * Salop's circular city: customers live evenly around a lake and walk to
 * the coffee shop that is cheapest once the walk is counted. With more
 * shops, the walk is shorter and the price lower (each shop has less room
 * to mark up), but each shop sells to fewer people. Free entry stops when
 * profit hits zero — and that is twice as many shops as would minimise the
 * total of rent plus walking.
 */

const N_MAX = 20;
const CUSTOMER_DOTS = 160;
const SHADES = ['rgba(56, 189, 248, 0.85)', 'rgba(167, 139, 250, 0.85)', 'rgba(52, 211, 153, 0.85)'];

export function SalopCircle() {
  const [shops, setShops] = useState(3);
  const [travel, setTravel] = useState(LAKESIDE.travelCost);
  const [opening, setOpening] = useState(false);
  const clock = useRef(0);

  const city: CircularCity = { ...LAKESIDE, travelCost: travel };
  const price = salopPrice(city, shops);
  const profit = salopProfit(city, shops);
  const free = salopFreeEntry(city);
  const optimum = salopOptimum(city);
  const freeN = Math.floor(free + 1e-9);
  const social = (n: number) => n * city.fixedCost + city.customers * salopTravelCost(city, n);

  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current < 0.6) return;
    clock.current = 0;
    if (shops < N_MAX && salopProfit(city, shops + 1) >= -1e-9) setShops(shops + 1);
    else setOpening(false);
  }, opening);

  const { canvasRef: lakeRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2 + 6;
      const R = Math.min(width, height) * 0.36;
      // the lake
      ctx.beginPath();
      ctx.arc(cx, cy, R - 14, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fill();
      drawScreenText(ctx, 'lake', cx, cy, { color: 'rgba(56, 189, 248, 0.45)', align: 'center', baseline: 'middle', font: 'italic 13px ui-serif, Georgia, serif' });
      // the shore path
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
      const angle = (s: number) => -Math.PI / 2 + 2 * Math.PI * s;
      // customers, coloured by the shop they walk to (shops at s = i/n)
      for (let j = 0; j < CUSTOMER_DOTS; j++) {
        const s = (j + 0.5) / CUSTOMER_DOTS;
        const nearest = Math.round(s * shops) % shops;
        const a = angle(s);
        ctx.beginPath();
        ctx.arc(cx + (R + 9) * Math.cos(a), cy + (R + 9) * Math.sin(a), 2.4, 0, 2 * Math.PI);
        // neighbouring areas alternate shades; an odd ring needs a third for the last area
        ctx.fillStyle = SHADES[shops > 1 && shops % 2 === 1 && nearest === shops - 1 ? 2 : nearest % 2];
        ctx.fill();
      }
      // boundaries between market areas, halfway between shops
      for (let i = 0; i < shops && shops > 1; i++) {
        const a = angle((i + 0.5) / shops);
        ctx.beginPath();
        ctx.moveTo(cx + (R - 6) * Math.cos(a), cy + (R - 6) * Math.sin(a));
        ctx.lineTo(cx + (R + 18) * Math.cos(a), cy + (R + 18) * Math.sin(a));
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.stroke();
      }
      // shops
      for (let i = 0; i < shops; i++) {
        const a = angle(i / shops);
        const x = cx + R * Math.cos(a);
        const y = cy + R * Math.sin(a);
        ctx.fillStyle = ECON.price;
        ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(x - 6, y - 6, 12, 12);
        ctx.strokeRect(x - 6, y - 6, 12, 12);
        if (shops <= 12) {
          drawScreenText(ctx, money(price, true), cx + (R - 30) * Math.cos(a), cy + (R - 30) * Math.sin(a), {
            color: ECON.price, align: 'center', baseline: 'middle', font: SMALL_FONT,
          });
        }
      }
      drawScreenText(ctx, `${shops} coffee shop${shops > 1 ? 's' : ''} round the lake`, 10, 8, { color: ECON.text });
      drawScreenText(ctx, 'dots: customers, shaded by the shop they choose', 10, 26, { color: ECON.muted, font: SMALL_FONT });
    },
    [shops, price]
  );

  const { canvasRef: chartRef } = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(2400, social(1) * 0.55);
      const view = econView(ctx, width, height, { xMax: N_MAX + 0.8, yMax: top, yMin: -top * 0.25, xMin: -0.8 }, {
        xLabel: 'number of shops', yLabel: 'dollars per day', xStep: 2,
      });
      for (let n = 1; n <= N_MAX; n++) {
        const p = salopProfit(city, n);
        fillRect(ctx, view, n - 0.32, 0, n + 0.32, p, n === shops ? (p >= 0 ? ECON.averageCost : ECON.deadweightLossLine) : p >= 0 ? ECON.profit : ECON.loss);
      }
      // total cost to everyone: rent for every shop plus everyone's walking
      ctx.strokeStyle = ECON.revenueLine;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      for (let n = 1; n <= N_MAX; n += 0.1) {
        const x = view.sx(n);
        const y = view.sy(social(n));
        if (n === 1) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      drawPoint(ctx, view, optimum, social(optimum), { color: ECON.revenueLine, r: 5, hollow: true });
      drawLabel(ctx, view, `best for society ≈ ${num(optimum, 1)}`, optimum, social(optimum), { color: ECON.revenueLine, align: 'center', dx: 0, dy: -10, font: SMALL_FONT });
      drawSegment(ctx, view, free, view.yMin, free, view.yMax, { color: 'rgba(52, 211, 153, 0.5)', width: 1.25, dash: [5, 4] });
      drawLabel(ctx, view, `free entry ≈ ${num(free, 1)}`, free, view.yMin, { color: ECON.averageCost, dx: 4, dy: -4, font: SMALL_FONT });
      drawScreenText(ctx, 'bars: profit per shop', 10, 8, { color: ECON.averageCost, font: SMALL_FONT });
      drawScreenText(ctx, 'line: rent plus walking, for everyone', 10, 24, { color: ECON.revenueLine, font: SMALL_FONT });
    },
    [shops, travel]
  );

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={lakeRef}
          className="block w-full"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`${shops} coffee shops evenly spaced around a lake, each charging ${money(price, true)}.`}
        />
        <canvas
          ref={chartRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`Profit per shop and total social cost against the number of shops; free entry gives about ${num(free, 1)} shops, the social optimum about ${num(optimum, 1)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(price, true)} label="price per cup" tone="amber" />
          <DemoStat value={Math.round(city.customers / shops)} label="customers per shop each day" />
          <DemoStat value={money(profit)} label="profit per shop" tone="emerald" alarming={profit < 0} />
          <DemoStat value={money(salopTravelCost(city, shops), true)} label="average cost of the walk" tone="violet" />
        </div>
        <DemoCallout>
          {profit > 0 ? (
            <>Each shop charges {money(price, true)}, a markup of {money(price - city.marginalCost, true)} over the {money(city.marginalCost, true)} cost of a cup, and earns {money(profit)} a day after rent. That profit invites another shop to squeeze in between.</>
          ) : shops === freeN ? (
            <>Free entry stops here, at {shops} shops: one more and every shop would lose money. But total rent plus walking would be lowest with about {num(optimum, 1)} shops. Each newcomer counts the customers it steals as its own gain, though for society they are just a shorter walk, so the market ends up with too many shops.</>
          ) : (
            <>With {shops} shops, each loses {money(-profit)} a day: the walk is short and the markup thin, but there are not enough customers to cover everyone’s rent. Some will close.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Coffee shops" value={shops} min={1} max={N_MAX} step={1} onValueChange={(v) => { setOpening(false); setShops(v); }} />
          <LabeledSlider label="Cost of walking once round the lake" value={travel} displayValue={money(travel)} min={5} max={60} step={1} tone="violet" onValueChange={setTravel} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={opening} onClick={() => { clock.current = 0; setOpening(true); }}>
            Let shops open
          </ActionButton>
          <ActionButton onClick={() => { setOpening(false); setShops(Math.max(1, Math.round(optimum))); }}>Jump to the social optimum</ActionButton>
        </div>
        <DemoNote>
          {city.customers} customers each buy one cup a day; a shop pays {money(city.fixedCost)} a day in rent and {money(city.marginalCost, true)}{' '}
          per cup. With n shops the equilibrium price is cost + (walking cost)/n, and free entry gives n = √(walking cost × customers ÷ rent).
          Higher walking costs mean more market power, higher prices and, eventually, more shops.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
