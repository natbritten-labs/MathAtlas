'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { firstPriceBid, firstPriceBidNumeric } from '@/lib/auctions-and-market-design/auctions';
import { INK, SERIES, dollars } from '../shared/ink';
import { curve, dot, legend, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * Equilibrium bid functions β(v) of the first-price auction for values
 * distributed as F(v) = v^a, for several numbers of bidders. Curves are the
 * closed form v·a(n−1)/(a(n−1)+1); dots are the general formula
 * β(v) = v − ∫₀ᵛ F(x)ⁿ⁻¹dx / F(v)ⁿ⁻¹ integrated numerically. A small inset
 * shows the value distribution.
 */

const HEIGHT = 320;
const NS = [2, 3, 5, 10];

export function BidFunctions() {
  const [n, setN] = useState(3);
  const [a, setA] = useState(1);
  const [v, setV] = useState(0.8);

  const closed = firstPriceBid(v, n, a);
  const numeric = firstPriceBidNumeric(v, n, (x) => x ** a);
  const shade = v - closed;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Equilibrium bid for each value', { padLeft: 46, padBottom: 34 });
      const ax: Axes = { b, xlo: 0, xhi: 1, ylo: 0, yhi: 1 };
      yTicks(ctx, b, [0, 0.25, 0.5, 0.75, 1], 0, 1, (x) => dollars(x));
      xTicks(ctx, ax, [0, 0.25, 0.5, 0.75, 1], (x) => dollars(x));
      drawScreenText(ctx, 'your value →', b.x + b.w, b.y + b.h + 16, { color: INK.muted, align: 'right', font: TINY });
      curve(ctx, ax, (x) => x, { color: INK.muted, width: 1, dash: [3, 4] });
      drawScreenText(ctx, 'bid = value', b.x + b.w * 0.86, b.y + b.h * 0.1, { color: INK.muted, align: 'right', font: TINY });
      const ns = NS.includes(n) ? NS : [...NS, n].sort((x, y) => x - y);
      ns.forEach((k, i) => {
        const sel = k === n;
        const color = sel ? INK.you : SERIES[i % SERIES.length];
        curve(ctx, ax, (x) => firstPriceBid(x, k, a), { color, width: sel ? 3 : 1.25 });
        if (sel) for (let j = 1; j <= 10; j++) dot(ctx, ax, j / 10, firstPriceBidNumeric(j / 10, k, (x) => x ** a), INK.value, 3);
      });
      dot(ctx, ax, v, closed, INK.good, 6);
      legend(ctx, b.x + 8, b.y + 14, ns.map((k, i) => [k === n ? INK.you : SERIES[i % SERIES.length], `${k} bidders`] as [string, string]), b.w * 0.6);
      // inset: the value density f(v) = a v^(a−1)
      const iw = Math.min(150, b.w * 0.32);
      const ih = 70;
      const inset: Axes = { b: { x: b.x + b.w - iw - 6, y: b.y + b.h - ih - 8, w: iw, h: ih }, xlo: 0, xhi: 1, ylo: 0, yhi: Math.max(1.2, a * 1.05) };
      ctx.fillStyle = 'rgba(10,10,26,0.85)';
      ctx.fillRect(inset.b.x - 4, inset.b.y - 16, iw + 8, ih + 22);
      drawScreenText(ctx, 'how values are spread', inset.b.x, inset.b.y - 14, { color: INK.muted, font: TINY });
      curve(ctx, inset, (x) => a * Math.max(x, 1e-3) ** (a - 1), { color: INK.rival, width: 1.75 });
    },
    [n, a, v]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Equilibrium bid functions; with ${n} bidders a value of ${dollars(v)} bids ${dollars(closed)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={dollars(closed, 1)} label={`bid for a value of ${dollars(v)}`} tone="amber" />
          <DemoStat value={dollars(numeric, 1)} label="same bid by numerical integration" />
          <DemoStat value={dollars(shade, 1)} label="shaded off the value" tone="emerald" />
        </div>
        <DemoCallout>
          {n >= 8 ? (
            <>With {n} bidders the curves crowd up against the dashed diagonal: competition squeezes the shading to {dollars(shade, 1)}, and bids approach values.</>
          ) : a > 1.5 ? (
            <>High values are common now, so rivals are likely to be strong and you shade less: {dollars(shade, 1)} instead of the {dollars(v - firstPriceBid(v, n, 1), 1)} you would shade with uniform values.</>
          ) : a < 1 ? (
            <>Low values are common now, so rivals are probably weak and you can afford to shade more: {dollars(shade, 1)} off a value of {dollars(v)}.</>
          ) : (
            <>
              With {n} uniform bidders, bid {n - 1}/{n} of your value. The white dots, computed from the general integral, sit on the amber curve. Add
              bidders or change how values are spread.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Bidders" value={n} min={2} max={12} step={1} onValueChange={setN} />
          <LabeledSlider label="High values are common" value={a} displayValue={a === 1 ? 'uniform' : `F(v) = v^${a.toFixed(2)}`} min={0.25} max={4} step={0.25} onValueChange={setA} />
          <LabeledSlider label="Your value" value={v} displayValue={dollars(v)} min={0} max={1} step={0.01} onValueChange={setV} />
        </div>
        <DemoNote>
          β(v) is the expected highest rival value given that it is below v: you bid what you expect to have to beat. For F(v) = v<sup>a</sup> that is
          v·a(n−1)/(a(n−1)+1).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
