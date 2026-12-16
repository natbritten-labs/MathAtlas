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
import { ECON } from '@/components/shared/economicsPalette';
import { demandThrough, supplyThrough } from '@/lib/supply-and-demand/curves';
import {
  cobweb,
  cobwebChartBounds,
  cobwebFloorCycle,
  cobwebRegime,
  observedGapRatio,
} from '@/lib/supply-and-demand/markets';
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
 * farmers respond less strongly to price than buyers do, outwards when more,
 * until the price hits its $0 floor and the market locks into a two-year
 * cycle.
 */

const HEIGHT = 380;
const START_MAX = 9;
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
  // axes sized from the supply curve and the slider's highest starting price,
  // so every point this elasticity can reach is on the chart
  const { qMax: Q_MAX, pMax: P_MAX } = useMemo(() => cobwebChartBounds(D, S, START_MAX), [D, S]);
  const ratio = D.b / S.d;
  const visible = path.slice(0, shownSeasons);
  const last = visible[visible.length - 1];
  const regime = cobwebRegime(D, S, visible);
  const firstFloored = visible.findIndex((s) => s.floored);
  const observed = last && regime === 'floored' ? observedGapRatio(path, visible.length - 1, P0) : NaN;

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
          const x = view.sx(q);
          const y = view.sy(p);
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
        drawPoint(ctx, view, s.q, s.p, { color: latest ? ECON.price : 'rgba(253, 230, 138, 0.6)', r: latest ? 6 : 3 });
      });
      if (last) {
        // keep the label inside the chart when the point sits at the right edge
        const right = view.sx(last.q) + 60 > width;
        drawScreenText(ctx, `year ${visible.length}`, view.sx(last.q) + (right ? -8 : 8), view.sy(last.p) - (last.p === 0 ? 10 : 0), {
          color: ECON.price,
          font: SMALL_FONT,
          baseline: 'middle',
          align: right ? 'right' : 'left',
        });
      }
    },
    [D, S, visible, start, Q_MAX, P_MAX]
  );

  const { canvasRef: seriesRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, SEASONS + 1, P_MAX, { left: 44 });
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Year', yLabel: 'Price ($)', xStep: 2 });
      drawPriceLine(ctx, view, P0, { color: 'rgba(253, 230, 138, 0.45)', label: `equilibrium ${money(P0, 0)}` });
      const barW = (view.sx(1) - view.sx(0)) * 0.6;
      visible.forEach((s, i) => {
        const p = s.p;
        ctx.fillStyle = p >= P0 ? 'rgba(244, 63, 94, 0.55)' : 'rgba(52, 211, 153, 0.55)';
        const x = view.sx(i + 1) - barW / 2;
        ctx.fillRect(x, Math.min(view.sy(p), view.sy(P0)), barW, Math.abs(view.sy(p) - view.sy(P0)));
      });
      if (firstFloored >= 0) {
        drawScreenText(ctx, '$0 floor', view.sx(firstFloored + 1), view.sy(0) - 8, {
          color: ECON.price,
          font: SMALL_FONT,
          align: 'center',
          baseline: 'bottom',
        });
      }
    },
    [visible, firstFloored, P_MAX]
  );

  const verdict =
    regime === 'floored'
      ? flooredVerdict(firstFloored + 1, cobwebFloorCycle(D, S))
      : regime === 'box'
      ? 'Farmers respond exactly as strongly as buyers, so the web is a box: the price flips between the same two values for ever.'
      : regime === 'inward'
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
          {regime === 'floored' ? (
            <DemoStat value={Number.isFinite(observed) ? num(observed, 2) : '–'} label="gap multiplier last year (held by the $0 floor)" />
          ) : (
            <DemoStat value={num(ratio, 2)} label="gap multiplier per year" alarming={ratio > 1.03} />
          )}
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
          slopes, steepness of demand over steepness of supply; above 1 the cycle grows until something breaks it. Here
          that is the $0 floor on prices; in real markets storage, futures markets and smarter forecasts step in sooner.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function flooredVerdict(year: number, cycle: { plantedAtZero: number; high: number; locked: boolean }): string {
  const planting = cycle.plantedAtZero > 0.05 ? `only ${num(cycle.plantedAtZero, 1)} million bushels` : 'nothing';
  const start = `Prices can’t fall below $0. In year ${year} the glut was so big that the price hit that floor, and at $0 farmers plant ${planting}.`;
  return cycle.locked
    ? `${start} The swings stop growing: the market locks into a two-year boom and bust between $0 and ${money(cycle.high)}.`
    : `${start} From then on the swings no longer grow by the same factor each year.`;
}
