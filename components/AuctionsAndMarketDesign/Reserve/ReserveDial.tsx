'use client';

import { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { panel } from '@/components/EmergentEconomies/shared/sim';
import {
  distribution,
  expectedWelfare,
  optimalReserve,
  revenueWithReserve,
  sampleReserveAuction,
  unsoldChance,
  type ValueDistribution,
} from '@/lib/auctions-and-market-design/optimal';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { axes, dot, legend, line, niceTicks, ticks, vMarker, xy } from './chart';

/**
 * A seller's dial: the reserve price of a second-price auction. The amber
 * curve is expected revenue as the reserve moves, computed by integrating
 * the winner's virtual value; the violet dashed curve is the total value
 * created. Simulated auctions check the curve at the chosen reserve.
 */

const DISTS: { value: ValueDistribution; label: string }[] = [
  { value: 'uniform', label: 'Uniform values' },
  { value: 'exponential', label: 'Mostly low values' },
  { value: 'high', label: 'Mostly high values' },
];

const GRID = 60;

export function ReserveDial() {
  const [kind, setKind] = useState<ValueDistribution>('uniform');
  const [n, setN] = useState(2);
  const [reserve, setReserve] = useState(0);
  const [sim, setSim] = useState<{ r: number; revenue: number; unsold: number; count: number; key: string } | null>(null);
  const [seed, setSeed] = useState(1);

  const d = useMemo(() => distribution(kind), [kind]);
  const rStar = useMemo(() => optimalReserve(d), [d]);
  const curves = useMemo(() => {
    const rev: [number, number][] = [];
    const wel: [number, number][] = [];
    for (let i = 0; i <= GRID; i++) {
      const r = i / GRID;
      rev.push([r, revenueWithReserve(d, n, r)]);
      wel.push([r, expectedWelfare(d, n, r)]);
    }
    return { rev, wel };
  }, [d, n]);

  const revenue = revenueWithReserve(d, n, reserve);
  const best = revenueWithReserve(d, n, rStar);
  const noReserve = revenueWithReserve(d, n, 0);
  const welfare = expectedWelfare(d, n, reserve);
  const fullWelfare = expectedWelfare(d, n, 0);
  const unsold = unsoldChance(d, n, reserve);
  const key = `${kind}-${n}-${reserve}`;
  const simHere = sim && sim.key === key ? sim : null;

  function simulate() {
    const rand = mulberry32(seed * 7919 + n);
    const count = 2000;
    let total = 0;
    let none = 0;
    for (let t = 0; t < count; t++) {
      const a = sampleReserveAuction(rand, d, n, reserve);
      total += a.price;
      if (a.winner < 0) none++;
    }
    setSim({ r: reserve, revenue: total / count, unsold: none / count, count, key });
    setSeed((s) => s + 1);
  }

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Expected outcome as the reserve price moves', { padLeft: 46, padBottom: 32 });
      const yMax = Math.max(0.2, Math.ceil((fullWelfare + 0.05) * 10) / 10);
      const p = xy({ x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 }, 0, 1, 0, yMax);
      axes(ctx, p, ticks(0, 1, width < 500 ? 4 : 10), niceTicks(0, yMax, 4), (v) => dollars(v), (v) => dollars(v), { xLabel: 'reserve price' });
      legend(ctx, b.x, b.y, b.w, [
        [INK.you, 'seller’s expected revenue'],
        [INK.seller, 'value created (winner’s value)'],
      ]);
      line(ctx, p, curves.wel, INK.seller, { width: 1.75, dash: [6, 4] });
      line(ctx, p, curves.rev, INK.you, { width: 2.5, fill: INK.youSoft });
      vMarker(ctx, p, rStar, INK.good, `best reserve ${dollars(rStar)}`, rStar > 0.7 ? 'right' : 'left');
      // the reader's reserve
      const px = p.sx(reserve);
      ctx.strokeStyle = INK.price;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, p.box.y + p.box.h);
      ctx.lineTo(px, p.sy(revenue));
      ctx.stroke();
      dot(ctx, px, p.sy(revenue), 5, INK.you, INK.background);
      if (simHere) {
        dot(ctx, px, p.sy(simHere.revenue), 4, INK.value);
        drawScreenText(ctx, `simulated ${dollars(simHere.revenue, 1)}`, px + (reserve > 0.6 ? -8 : 8), p.sy(simHere.revenue) + 6, {
          color: INK.value,
          align: reserve > 0.6 ? 'right' : 'left',
          font: '10px ui-sans-serif, system-ui, sans-serif',
        });
      }
    },
    [curves, reserve, rStar, revenue, simHere, fullWelfare]
  );

  const gain = noReserve > 0 ? revenue / noReserve - 1 : 0;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: 340 }}
        role="img"
        aria-label={`Expected revenue ${dollars(revenue, 1)} at a reserve of ${dollars(reserve)}; the best reserve is ${dollars(rStar)}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollars(revenue, 1)} label="expected revenue" tone="amber" />
          <DemoStat value={`${(unsold * 100).toFixed(0)}%`} label="chance it goes unsold" alarming={unsold > 0.5} />
          <DemoStat value={dollars(fullWelfare - welfare, 1)} label="value destroyed per auction" />
          <DemoStat value={dollars(best, 1)} label="revenue at the best reserve" tone="emerald" />
        </div>
        <DemoCallout>
          {reserve === 0 ? (
            <>
              With no reserve the item always sells and earns {dollars(noReserve, 1)} on average. Drag the reserve up and watch
              the amber curve: it rises before it falls.
            </>
          ) : Math.abs(reserve - rStar) < 0.03 ? (
            <>
              This is Myerson’s reserve, where the virtual value v − (1 − F)/f crosses zero. It earns {dollars(best, 1)},{' '}
              {(gain * 100).toFixed(0)}% more than no reserve, and it is the same {dollars(rStar)} whatever the number of bidders: try
              changing it.
            </>
          ) : reserve < rStar ? (
            <>
              Raising the reserve to {dollars(reserve)} earns {(gain * 100).toFixed(1)}% more than none. The item now goes unsold{' '}
              {(unsold * 100).toFixed(0)}% of the time, but when only one bidder clears the reserve she pays it instead of a lower
              second bid.
            </>
          ) : (
            <>
              Too high: at {dollars(reserve)} the item goes unsold {(unsold * 100).toFixed(0)}% of the time and revenue has fallen
              to {dollars(revenue, 1)}. Every unsold auction destroys value too, which is why the violet curve falls from the start.
            </>
          )}
          {simHere && (
            <>
              {' '}
              {simHere.count.toLocaleString('en-US')} simulated auctions earned {dollars(simHere.revenue, 1)} and left{' '}
              {(simHere.unsold * 100).toFixed(1)}% unsold.
            </>
          )}
        </DemoCallout>
        <OptionGroup options={DISTS} value={kind} onValueChange={setKind} aria-label="Distribution of bidders’ values" />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Reserve price" value={reserve} displayValue={dollars(reserve)} min={0} max={1} step={0.01} onValueChange={setReserve} />
          <LabeledSlider label="Number of bidders" value={n} min={1} max={8} step={1} onValueChange={setN} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={simulate}>
            Run 2,000 auctions
          </ActionButton>
          <ActionButton onClick={() => setReserve(Math.round(rStar * 100) / 100)}>Set the best reserve</ActionButton>
        </div>
        <DemoNote>
          Second-price auction with a reserve: the highest bidder wins if her value clears the reserve and pays the larger of the
          reserve and the second-highest value. Expected revenue is n ∫ φ(v) F(v)ⁿ⁻¹ f(v) dv over values above the reserve.
          “Mostly low values” is an exponential distribution with rate 4 (mean $25 before it is cut off at $100); “mostly high” has F(v) = v².
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
