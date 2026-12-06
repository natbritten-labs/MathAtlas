'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { panel } from '@/components/EmergentEconomies/shared/sim';
import { sawtooth } from '@/lib/auctions-and-market-design/ads';
import { INK } from '../shared/ink';
import { axes, legend, line, niceTicks, xy } from '../Reserve/chart';

/**
 * Two advertisers in a generalised first-price auction for two slots, as on
 * Overture before 2002. Each in turn best-responds: outbid the other by a
 * tick for the top slot, or drop to the minimum bid and take the second.
 * The bids climb in a staircase, collapse and climb again.
 */

const CTR: [number, number] = [0.5, 0.3];
const FLOOR = 0.05;
const ROUNDS = 120;
const usd = (v: number) => `$${v.toFixed(2)}`;

export function Sawtooth() {
  const [v1, setV1] = useState(2);
  const [v2, setV2] = useState(1.6);
  const [tick, setTick] = useState(0.05);
  const paths = useMemo(() => sawtooth([v1, v2], CTR, ROUNDS, tick, FLOOR), [v1, v2, tick]);
  const cycles = useMemo(() => {
    let c = 0;
    for (let k = 1; k < paths[0].length; k++) if (paths[0][k] < paths[0][k - 1] - 1e-9 || paths[1][k] < paths[1][k - 1] - 1e-9) c++;
    return c;
  }, [paths]);
  // average price paid per round for the top slot (the higher bid)
  const avgTop = useMemo(() => {
    let s = 0;
    for (let k = 0; k < paths[0].length; k++) s += Math.max(paths[0][k], paths[1][k]);
    return s / paths[0].length;
  }, [paths]);
  const peak = Math.max(...paths[0], ...paths[1]);
  // the threshold where dropping to the second slot beats outbidding: v − α₂/α₁ (v − floor)
  const threshold = (v: number) => v - (CTR[1] / CTR[0]) * (v - FLOOR);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Bids per click, turn by turn', { padLeft: 40, padBottom: 28 });
      const yMax = Math.max(v1, v2) * 1.1;
      const p = xy({ x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 }, 0, ROUNDS, 0, yMax);
      axes(ctx, p, niceTicks(0, ROUNDS, width < 500 ? 4 : 6), niceTicks(0, yMax, 4), (v) => `${Math.round(v)}`, (v) => usd(v), { xLabel: 'turn' });
      legend(ctx, b.x, b.y, b.w, [
        [INK.you, `advertiser 1, value ${usd(v1)}`],
        [INK.rival, `advertiser 2, value ${usd(v2)}`],
      ]);
      line(ctx, p, paths[1].map((y, k) => [k, y] as [number, number]), INK.rival, { width: 1.75 });
      line(ctx, p, paths[0].map((y, k) => [k, y] as [number, number]), INK.you, { width: 1.75 });
    },
    [paths, v1, v2]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`Bids cycle ${cycles} times in ${ROUNDS} turns, peaking at ${usd(peak)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${cycles}`} label={`collapses in ${ROUNDS} turns`} tone="amber" />
          <DemoStat value={usd(peak)} label="highest bid reached" />
          <DemoStat value={usd(avgTop)} label="average top-slot price" />
        </div>
        <DemoCallout>
          {cycles === 0 ? (
            <>
              No cycle: one advertiser settles for the second slot at the minimum bid. With values this far apart there is nothing
              to fight over. Bring the values closer.
            </>
          ) : (
            <>
              The bids climb a staircase, one increment at a time, as each outbids the other for the top slot, until the price passes about{' '}
              {usd(Math.min(threshold(v1), threshold(v2)))}, where one would rather take the second slot at the minimum bid. She drops,
              and the other, now able to win the top slot cheaply, drops too. Then it starts again: {cycles} collapses in {ROUNDS}{' '}
              turns. No bids are ever stable, and the seller’s revenue swings with them.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Advertiser 1’s value per click" value={v1} displayValue={usd(v1)} min={0.5} max={3} step={0.05} onValueChange={setV1} />
          <LabeledSlider label="Advertiser 2’s value per click" value={v2} displayValue={usd(v2)} min={0.5} max={3} step={0.05} onValueChange={setV2} tone="cyan" />
          <LabeledSlider label="Bid increment" value={tick} displayValue={usd(tick)} min={0.01} max={0.25} step={0.01} onValueChange={setTick} />
        </div>
        <DemoNote>
          Generalised first price: each ad pays its own bid per click. Slot click rates 50% and 30%; minimum bid $0.05. On each turn
          one advertiser picks the better of outbidding the other by the increment or dropping to the minimum.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
