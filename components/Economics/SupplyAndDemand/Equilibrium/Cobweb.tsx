'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { demandThrough, supplyThrough } from '@/lib/economics/supply-and-demand/curves';
import { cobweb } from '@/lib/economics/supply-and-demand/markets';
import {
  SMALL_FONT,
  clearChart,
  drawDemandCurve,
  drawMarketAxes,
  drawPriceLine,
  drawSupplyCurve,
  marketView,
  money,
  num,
} from '../shared/marketChart';

/**
 * The cobweb: a farm market with a lag. Farmers plant this spring for the
 * price they saw last autumn; the harvest must then sell for whatever buyers
 * will pay, and that price guides next spring's planting. Traced on the
 * chart, quantity and price spiral around the equilibrium, inwards when
 * farmers respond less strongly to price than buyers do, outwards when more.
 */

const HEIGHT = 380;
const Q_MAX = 12;
const P_MAX = 12;
const Q0 = 6;
const P0 = 6;
const DEMAND_ELASTICITY = 1;
const SEASONS = 14;
const SEASON_SECONDS = 0.8;

export function Cobweb() {
  const [supplyE, setSupplyE] = useState(0.6);
  const [start, setStart] = useState(9);
  const [shownSeasons, setShownSeasons] = useState(0);
  const [running, setRunning] = useState(false);
  const clockRef = useRef(0);

  const D = useMemo(() => demandThrough(Q0, P0, DEMAND_ELASTICITY), []);
  const S = useMemo(() => supplyThrough(Q0, P0, supplyE), [supplyE]);
  const path = useMemo(() => cobweb(D, S, start, SEASONS), [D, S, start]);
  const ratio = D.b / S.d;
  const visible = path.slice(0, shownSeasons);
  const last = visible[visible.length - 1];

  useAnimationFrame((dt) => {
    clockRef.current += dt;
    if (clockRef.current < SEASON_SECONDS) return;
    clockRef.current = 0;
    if (shownSeasons >= SEASONS) setRunning(false);
    else setShownSeasons((n) => n + 1);
  }, running);

  const reset = () => {
    setShownSeasons(0);
    setRunning(false);
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Harvest (million bushels)', yLabel: 'Price per bushel ($)' });
      drawDemandCurve(ctx, view, D);
      drawSupplyCurve(ctx, view, S, { label: 'S (planting)' });
      drawPoint(ctx, view, Q0, P0, { color: ECON.equilibrium, r: 4, hollow: true });
      drawPriceLine(ctx, view, start, { color: 'rgba(253, 230, 138, 0.4)', label: 'last year’s price', to: Math.min(Q_MAX, path[0].q + 2) });
      // the web: up to the supply curve at last year's price, then down to the demand curve
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let first = true;
      for (const s of visible) {
        const pts: [number, number][] = [
          [s.q, s.expectedPrice],
          [s.q, s.p],
        ];
        for (const [q, p] of pts) {
          const x = view.sx(Math.min(q, Q_MAX));
          const y = view.sy(Math.min(p, P_MAX));
          if (first) {
            ctx.moveTo(view.sx(0), y);
            ctx.lineTo(x, y);
            first = false;
          } else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      visible.forEach((s, i) => {
        const latest = i === visible.length - 1;
        drawPoint(ctx, view, Math.min(s.q, Q_MAX), Math.min(s.p, P_MAX), { color: latest ? ECON.price : 'rgba(253, 230, 138, 0.6)', r: latest ? 6 : 3 });
      });
      if (last) drawScreenText(ctx, `year ${visible.length}`, view.sx(Math.min(last.q, Q_MAX)) + 8, view.sy(Math.min(last.p, P_MAX)), { color: ECON.price, font: SMALL_FONT, baseline: 'middle' });
    },
    [D, S, visible, start]
  );

  const { canvasRef: seriesRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, SEASONS + 1, P_MAX, { left: 44 });
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Year', yLabel: 'Price ($)', xStep: 2 });
      drawPriceLine(ctx, view, P0, { color: 'rgba(253, 230, 138, 0.45)', label: `equilibrium ${money(P0, 0)}` });
      const barW = (view.sx(1) - view.sx(0)) * 0.6;
      visible.forEach((s, i) => {
        const p = Math.min(s.p, P_MAX);
        ctx.fillStyle = p >= P0 ? 'rgba(244, 63, 94, 0.55)' : 'rgba(52, 211, 153, 0.55)';
        const x = view.sx(i + 1) - barW / 2;
        ctx.fillRect(x, Math.min(view.sy(p), view.sy(P0)), barW, Math.abs(view.sy(p) - view.sy(P0)));
      });
    },
    [visible]
  );

  const verdict =
    Math.abs(ratio - 1) < 0.03
      ? 'Farmers respond exactly as strongly as buyers, so the web is a box: the price flips between the same two values for ever.'
      : ratio < 1
        ? `Each year’s gap from equilibrium is ${num(ratio, 2)} times the last, with the sign flipped. The web spirals in and the market settles.`
        : `Each year’s gap from equilibrium is ${num(ratio, 2)} times the last, with the sign flipped. Farmers overreact and the web spirals outwards: boom, bust, bigger boom.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Cobweb diagram of a farm market over ${visible.length} years, with supply elasticity ${num(supplyE, 2)} against demand elasticity 1.`}
        />
        <canvas
          ref={seriesRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Bars showing each year's price above or below the equilibrium price."
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={visible.length} label="years so far" />
          <DemoStat value={last ? num(last.q, 1) : '–'} label="harvest (million bushels)" tone="orange" />
          <DemoStat value={last ? money(last.p) : '–'} label="price that sells it" tone="amber" />
          <DemoStat value={num(ratio, 2)} label="gap multiplier per year" alarming={ratio > 1.03} />
        </div>
        <DemoCallout>{verdict}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="How strongly farmers respond to price (supply elasticity)"
            aria-label="Supply elasticity"
            value={supplyE}
            displayValue={num(supplyE, 2)}
            min={0.3}
            max={1.6}
            step={0.05}
            onValueChange={(v) => {
              setSupplyE(v);
              reset();
            }}
            tone="orange"
          />
          <LabeledSlider
            label="Last year’s price"
            value={start}
            displayValue={money(start)}
            min={3}
            max={9}
            step={0.25}
            onValueChange={(v) => {
              setStart(v);
              reset();
            }}
            tone="amber"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={shownSeasons >= SEASONS}>
            {running ? 'Pause' : shownSeasons ? 'Continue' : 'Plant and harvest'}
          </ActionButton>
          <ActionButton onClick={() => setShownSeasons((n) => Math.min(SEASONS, n + 1))} disabled={running || shownSeasons >= SEASONS}>
            One year
          </ActionButton>
          <ActionButton onClick={reset} disabled={shownSeasons === 0}>
            Start over
          </ActionButton>
        </div>
        <DemoNote>
          Demand has elasticity 1 at the equilibrium of 6 million bushels at $6. The multiplier is the ratio of the
          slopes, steepness of demand over steepness of supply; above 1 the cycle grows until something (storage,
          futures markets, smarter forecasts) breaks it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
