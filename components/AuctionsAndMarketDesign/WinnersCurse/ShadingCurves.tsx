'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { breakEvenShade, expectedWinnerProfit, simulateWinnerProfit } from '@/lib/auctions-and-market-design/common-value';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, SERIES } from '../shared/ink';
import { curve, dot, legend, vMark, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * How far below your estimate must everyone bid for the winner to break
 * even? If all n bidders bid estimate − d, the winner's expected profit is
 * d − e(n−1)/(n+1) in a first-price auction and d − e(n−3)/(n+1) in a
 * second-price one. Lines are exact; dots are simulated auctions.
 */

const HEIGHT = 300;
const NS = [2, 4, 8, 16];
const usd = (x: number) => `${x < 0 ? '−' : ''}$${Math.abs(x).toFixed(2)}`;

export function ShadingCurves() {
  const [format, setFormat] = useState<'first' | 'second'>('first');
  const [n, setN] = useState(6);
  const [e, setE] = useState(10);
  const [sims, setSims] = useState<{ d: number; p: number }[]>([]);
  const [seed, setSeed] = useState(1);

  const even = breakEvenShade(format, n, e);
  const ns = NS.includes(n) ? NS : [...NS, n].sort((a, b) => a - b);
  const yr = { lo: -e * 1.05, hi: e * 1.05 };

  function simulate() {
    const rand = mulberry32(seed);
    setSeed((s) => s + 1);
    setSims(Array.from({ length: 11 }, (_, i) => {
      const d = (i / 10) * e;
      return { d, p: simulateWinnerProfit(rand, format, n, e, d, 3000) };
    }));
  }

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, `Winner’s average profit, ${format === 'first' ? 'first' : 'second'}-price auction`, { padLeft: 46, padBottom: 34 });
      const a: Axes = { b, xlo: 0, xhi: e, ylo: yr.lo, yhi: yr.hi };
      yTicks(ctx, b, [-e, -e / 2, 0, e / 2, e].map((v) => Math.round(v * 10) / 10), a.ylo, a.yhi, (v) => `${v < 0 ? '−' : ''}$${Math.abs(v)}`);
      xTicks(ctx, a, [0, e / 4, e / 2, (3 * e) / 4, e].map((v) => Math.round(v * 10) / 10), (v) => `$${v}`);
      drawScreenText(ctx, 'how far below their estimates everyone bids →', b.x + b.w, b.y + b.h + 16, { color: INK.muted, align: 'right', font: TINY });
      curve(ctx, a, () => 0, { color: INK.muted, width: 1 });
      ns.forEach((k, i) => {
        const sel = k === n;
        curve(ctx, a, (d) => expectedWinnerProfit(format, k, e, d), { color: sel ? INK.you : SERIES[i % SERIES.length], width: sel ? 3 : 1.25, dash: sel ? undefined : [4, 4] });
      });
      vMark(ctx, a, even, INK.good, `break even: $${even.toFixed(1)}`, { align: even > e * 0.7 ? 'right' : 'left' });
      for (const s of sims) dot(ctx, a, s.d, s.p, INK.value, 3.5);
      legend(ctx, b.x + 8, b.y + 14, ns.map((k, i) => [k === n ? INK.you : SERIES[i % SERIES.length], `${k} bidders`] as [string, string]), b.w - 16);
    },
    [format, n, e, sims]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`With ${n} bidders the winner breaks even when everyone shades by $${even.toFixed(1)}.`} />
      <DemoControls>
        <OptionGroup
          aria-label="Auction format"
          options={[
            { value: 'first', label: 'First price' },
            { value: 'second', label: 'Second price' },
          ]}
          value={format}
          onValueChange={(f) => {
            setFormat(f);
            setSims([]);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={usd(even)} label="shading to break even" tone="emerald" />
          <DemoStat value={usd(expectedWinnerProfit(format, n, e, 0))} label="winner’s profit with no shading" alarming={expectedWinnerProfit(format, n, e, 0) < 0} />
          <DemoStat value={sims.length ? usd(sims[0].p) : '—'} label="simulated, no shading" />
        </div>
        <DemoCallout>
          {format === 'second' && n <= 3 ? (
            <>
              With {n} bidders in a second-price auction the winner pays the second-highest estimate, which is {n === 3 ? 'right on average' : 'below the truth on average'}, so even naive
              bidding {n === 3 ? 'breaks even' : 'makes money'}. Add bidders.
            </>
          ) : (
            <>
              With {n} bidders who all bid their estimates, the winner loses ${(-expectedWinnerProfit(format, n, e, 0)).toFixed(2)} on average. To break even everyone must bid
              ${even.toFixed(2)} below their estimate, and the more bidders there are, the further the amber line has to travel. More competition means you should bid
              less, the opposite of a private-value auction.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={simulate}>
            Simulate 3,000 auctions per point
          </ActionButton>
          <ActionButton onClick={() => setSims([])}>Clear</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Bidders" value={n} min={2} max={20} step={1} onValueChange={(v) => { setN(v); setSims([]); }} />
          <LabeledSlider label="Estimate error, up to ±" value={e} displayValue={`$${e}`} min={1} max={30} step={1} onValueChange={(v) => { setE(v); setSims([]); }} />
        </div>
        <DemoNote>
          Estimates are the common value plus an error uniform on ±e. The expected k-th highest of n such errors is e(n + 1 − 2k)/(n + 1); the first-price winner pays
          the highest estimate minus the shading, the second-price winner the second-highest.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
