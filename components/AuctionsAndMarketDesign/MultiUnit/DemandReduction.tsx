'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { panel } from '@/components/EmergentEconomies/shared/sim';
import { drawRivalSets, exactLargeSurplus, expectedLargeSurplus } from '@/lib/auctions-and-market-design/multi-unit';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { axes, dot, legend, line, niceTicks, vMarker, xy } from '../Reserve/chart';

/**
 * Demand reduction. Two units are for sale. You want both and each is worth
 * the same to you; rivals want one each, with values uniform on $0–$100,
 * and bid them. You bid your value on the first unit; the slider is your
 * bid on the second. The amber curve is your expected surplus under a
 * uniform price, the violet curve under Vickrey pricing, both integrated
 * exactly over the two highest rival values; a 3,000-draw simulation checks
 * the point you have chosen.
 */

const DRAWS = drawRivalSets(mulberry32(2024), 3000, 6);
const POINTS = 41;

export function DemandReduction() {
  const [value, setValue] = useState(0.7);
  const [m, setM] = useState(3);
  const [second, setSecond] = useState(0.7);
  const x = Math.min(second, value);

  const curves = useMemo(() => {
    const uni: [number, number][] = [];
    const vic: [number, number][] = [];
    for (let i = 0; i < POINTS; i++) {
      const b = (value * i) / (POINTS - 1);
      uni.push([b, exactLargeSurplus('uniform', value, b, m, 40)]);
      vic.push([b, exactLargeSurplus('vickrey', value, b, m, 40)]);
    }
    return { uni, vic };
  }, [value, m]);

  const bestUni = curves.uni.reduce((a, c) => (c[1] > a[1] ? c : a));
  const truthUni = curves.uni[POINTS - 1][1];
  const hereUni = useMemo(() => exactLargeSurplus('uniform', value, x, m, 120), [value, x, m]);
  const hereVic = useMemo(() => exactLargeSurplus('vickrey', value, x, m, 120), [value, x, m]);
  const simulatedHere = expectedLargeSurplus('uniform', value, x, m, DRAWS);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Your expected surplus against your bid on the second unit', { padLeft: 46, padBottom: 32 });
      const yMax = Math.max(0.1, ...curves.uni.map((c) => c[1]), ...curves.vic.map((c) => c[1])) * 1.15;
      const p = xy({ x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 }, 0, value, 0, yMax);
      axes(ctx, p, niceTicks(0, value, width < 500 ? 3 : 5), niceTicks(0, yMax, 4), (v) => dollars(v), (v) => dollars(v), { xLabel: 'bid on unit 2' });
      legend(ctx, b.x, b.y, b.w, [
        [INK.you, 'uniform price'],
        [INK.seller, 'Vickrey pricing'],
      ]);
      line(ctx, p, curves.vic, INK.seller, { width: 2 });
      line(ctx, p, curves.uni, INK.you, { width: 2.5 });
      vMarker(ctx, p, bestUni[0], INK.good, 'best under uniform', bestUni[0] > value * 0.6 ? 'right' : 'left');
      dot(ctx, p.sx(x), p.sy(hereUni), 5, INK.you, INK.background);
      dot(ctx, p.sx(x), p.sy(hereVic), 5, INK.seller, INK.background);
    },
    [curves, x, hereUni, hereVic, bestUni, value]
  );

  const shading = value - bestUni[0];
  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 320 }} role="img" aria-label={`Expected surplus ${dollars(hereUni, 1)} under uniform pricing and ${dollars(hereVic, 1)} under Vickrey at a second-unit bid of ${dollars(x)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={dollars(hereUni, 1)} label="your surplus, uniform price" tone="amber" />
          <DemoStat value={dollars(simulatedHere, 1)} label="same, simulated on 3,000 draws" />
          <DemoStat value={dollars(hereVic, 1)} label="your surplus, Vickrey" tone="violet" />
        </div>
        <DemoCallout>
          {Math.abs(x - value) < 0.005 ? (
            <>
              Bidding your full value on both units earns {dollars(truthUni, 1)} under a uniform price. Slide your second bid down:
              the amber curve rises, because whenever your second bid is the highest losing bid, it sets the price on the unit you
              win.
            </>
          ) : x < 0.005 ? (
            <>
              Bidding nothing on the second unit means you only ever win one, but you always pay a rival’s price for it. Under a
              uniform price that earns {dollars(hereUni, 1)}{hereUni > truthUni ? `, more than the ${dollars(truthUni, 1)} from bidding honestly` : ''}.
              Under Vickrey pricing it only loses you the second unit.
            </>
          ) : (
            <>
              The best second bid under a uniform price is about {dollars(bestUni[0])}, shading {dollars(shading)} below your value.
              The violet Vickrey curve peaks at your full value: there, what you pay never depends on your own bids. Add rivals and
              the incentive to shade shrinks, because your bid is less often the one that sets the price.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Your bid on the second unit" value={x} displayValue={dollars(x)} min={0} max={value} step={0.01} onValueChange={setSecond} />
          <LabeledSlider label="What each unit is worth to you" value={value} displayValue={dollars(value)} min={0.2} max={1} step={0.01} onValueChange={(v) => { setValue(v); setSecond(v); }} />
          <LabeledSlider label="Rivals, each wanting one unit" value={m} min={1} max={6} step={1} onValueChange={setM} />
        </div>
        <DemoNote>
          Two units for sale. Each curve integrates over the joint density of the two highest rival values; the middle figure checks
          your chosen point against 3,000 seeded draws of rival values, so it can differ by a little simulation noise.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
