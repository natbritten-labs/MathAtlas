'use client';

import { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ActionButton } from '@/components/shared/DemoControls';
import { drawFunction, drawLabel, drawPoint, drawSegment, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { econView, fillRect } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import {
  equilibriumPrice,
  fullInformationGains,
  gainsUpTo,
  nextPrice,
  tradedShare,
  unravelingPath,
} from '@/lib/economics/lemons-and-signals/lemons';
import { useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { MONEY, qualityColor } from '../shared/colors';
import { kdollars } from './carArt';

/**
 * The lot’s price dynamics as a staircase. The curve is next round’s price
 * as a function of this round’s, p ↦ premium · (lo + p)/2; the price walks
 * between the curve and the 45° line until it reaches a fixed point. A strip
 * along the bottom shows which qualities are still offered at each price.
 */

const HI = 10;
const HEIGHT = 420;
const STEPS = 14;

export function UnravelingStaircase() {
  const [premium, setPremium] = useState(1.5);
  const [lo, setLo] = useState(0);
  const progressRef = useRef(0);
  const [running, setRunning] = useState(true);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const m = { lo, hi: HI, premium };
  const path = unravelingPath(m, STEPS);
  const pStar = equilibriumPrice(m);
  const top = Math.max(15, Math.ceil(premium * (lo + HI) / 2 + 1.5));

  useEffect(() => {
    progressRef.current = 0;
    setRunning(true);
  }, [premium, lo]);

  useAnimationFrame((dt) => {
    progressRef.current = Math.min(STEPS, progressRef.current + dt * 1.6);
    if (progressRef.current >= STEPS) setRunning(false);
    redraw();
  }, running && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: top, yMax: top, yMin: -top * 0.16 }, { xLabel: 'price this round', yLabel: 'price next round' });
      // qualities strip under the axis: offered cars are bright, withdrawn ones dim
      const stripY0 = -top * 0.075;
      const stripY1 = -top * 0.13;
      const progress = progressRef.current;
      const k = Math.floor(progress);
      const current = path[Math.min(k, path.length - 1)];
      for (let i = 0; i < 80; i++) {
        const q0 = lo + (i / 80) * (HI - lo);
        const q1 = lo + ((i + 1) / 80) * (HI - lo);
        fillRect(ctx, view, q0, stripY0, q1, stripY1, qualityColor(q0 / HI, q0 <= current ? 0.95 : 0.15));
      }
      drawLabel(ctx, view, 'cars by quality', lo, stripY1, { color: ECON.muted, dy: 12, baseline: 'top', font: '10px ui-sans-serif, system-ui, sans-serif' });
      drawSegment(ctx, view, 0, 0, top, top, { color: 'rgba(226, 232, 240, 0.4)', dash: [5, 5] });
      drawLabel(ctx, view, 'price unchanged', top * 0.82, top * 0.82, { color: ECON.muted, dx: 8, dy: 8, baseline: 'top' });
      drawFunction(ctx, view, (p) => nextPrice(m, p), { color: MONEY, from: 0, to: top, width: 2.5 });
      drawLabel(ctx, view, 'buyers’ offer for the cars still on sale', top * 0.98, nextPrice(m, top) , { color: MONEY, align: 'right', dy: -10 });
      // the staircase so far, with the current leg drawn partway
      ctx.lineCap = 'round';
      for (let i = 0; i <= Math.min(k, STEPS - 1); i++) {
        const p = path[i];
        const q = path[i + 1];
        const f = i < k ? 1 : progress - k;
        const vert = Math.min(1, f * 2);
        const hor = Math.max(0, f * 2 - 1);
        drawSegment(ctx, view, p, p, p, p + (q - p) * vert, { color: '#f8fafc', width: 1.6 });
        if (hor > 0) drawSegment(ctx, view, p, q, p + (q - p) * hor, q, { color: '#f8fafc', width: 1.6 });
      }
      drawPoint(ctx, view, path[0], path[0], { color: '#f8fafc', r: 4 });
      drawLabel(ctx, view, 'start: the average car', path[0], path[0], { dx: 8, dy: -4 });
      drawPoint(ctx, view, pStar, pStar, { color: ECON.equilibrium, r: 6 });
      drawLabel(ctx, view, pStar < 0.05 ? 'collapse' : `settles at ${kdollars(pStar)}`, pStar, pStar, { color: ECON.equilibrium, dx: 10, dy: 18, baseline: 'top' });
    },
    [premium, lo]
  );

  const share = tradedShare(m, pStar);
  const gains = gainsUpTo(m, pStar);
  const full = fullInformationGains(m);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Staircase from a starting price of ${kdollars(path[0])} to ${kdollars(pStar)}; ${Math.round(share * 100)}% of cars trade.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={kdollars(pStar)} label="where the price settles" tone="amber" />
          <DemoStat value={`${Math.round(share * 100)}%`} label="of cars that still trade" alarming={share < 0.2} />
          <DemoStat value={`${Math.round((gains / full) * 100)}%`} label="of the possible gains from trade" />
        </div>
        <DemoCallout>
          {premium >= 2 || share >= 1 ? (
            <>Buyers value cars so much that even the average car is worth more than the best car to its owner. Nothing unravels.</>
          ) : lo === 0 ? (
            <>
              Each round the price is multiplied by {(premium / 2).toFixed(2)}, half the buyers’ multiple. Below 2× the staircase
              never stops until the price reaches zero: the market for used cars disappears completely.
            </>
          ) : (
            <>
              The curve crosses the 45° line at {kdollars(pStar)}, where the average car on offer is worth exactly the price to
              buyers. Cars from {kdollars(lo)} to {kdollars(pStar)} trade; the best {Math.round((1 - share) * 100)}% never come to market.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Buyer’s multiple" value={premium} displayValue={`${premium.toFixed(2)}×`} min={1.1} max={2.2} step={0.05} onValueChange={setPremium} />
          <LabeledSlider label="Worth of the worst car" value={lo} displayValue={kdollars(lo)} min={0} max={4} step={0.25} onValueChange={setLo} />
        </div>
        <ActionButton
          onClick={() => {
            progressRef.current = 0;
            setRunning(true);
          }}
        >
          Replay
        </ActionButton>
        <DemoNote>
          With qualities uniform from the worst car up to $10,000, the average car offered at price p is worth (worst + p)/2 to
          its seller, so buyers will pay the multiple times that. The fixed point is multiple × worst / (2 − multiple).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
