'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, yTicks, type Box } from '@/components/EmergentEconomies/shared/sim';
import { asymmetricMisallocation, asymmetricTopBid, expectedRevenues, strongBid, strongInverse, weakBid } from '@/lib/auctions-and-market-design/revenue';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { curve, dot, legend, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * The first-price equilibrium with a strong bidder (values on [0, ω]) and a
 * weak one (values on [0, 1]). Left: both bid functions against value; at
 * any value the weak bidder bids more. Right: random pairs of values, each
 * coloured by who wins the first-price auction; in the rose region the
 * weak bidder wins although the strong one values the item more.
 */

const HEIGHT = 320;
const STRONG = '#f472b6';
const WEAK = '#22d3ee';

export function AsymmetricBids() {
  const [omega, setOmega] = useState(2);
  const [count, setCount] = useState(400);
  const [seed, setSeed] = useState(4);

  const pairs = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: count }, () => [rand() * omega, rand()] as [number, number]);
  }, [seed, count, omega]);
  const lost = pairs.filter(([vs, vw]) => weakBid(vw, omega) > strongBid(vs, omega) && vs > vw).length;
  const exactMis = asymmetricMisallocation(omega);
  const rev = expectedRevenues({ scenario: 'asymmetric', n: 2, rho: 1, omega });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const stacked = width < 600;
      const w = stacked ? width - 16 : (width - 24) / 2;
      const h = stacked ? (height - 24) / 2 : height - 16;
      // left: bid functions
      const lb = panel(ctx, { x: 8, y: 8, w, h }, 'Equilibrium bids', { padLeft: 40, padBottom: 18 });
      const top = asymmetricTopBid(omega);
      const la: Axes = { b: lb, xlo: 0, xhi: omega, ylo: 0, yhi: Math.max(0.55, top * 1.15) };
      yTicks(ctx, lb, [0, 0.25, 0.5].filter((v) => v <= la.yhi), 0, la.yhi, (v) => dollars(v));
      xTicks(ctx, la, Array.from({ length: Math.floor(omega) + 1 }, (_, i) => i), (v) => dollars(v));
      curve(ctx, la, (v) => v / 2, { color: INK.muted, width: 1, dash: [3, 4] });
      curve(ctx, la, (v) => strongBid(v, omega), { color: STRONG, width: 2.5 });
      curve(ctx, la, (v) => weakBid(v, omega), { color: WEAK, width: 2.5, to: 1 });
      legend(ctx, lb.x + 6, lb.y + 2, [
        [STRONG, 'strong bidder'],
        [WEAK, 'weak bidder'],
        [INK.muted, 'symmetric: half of value'],
      ], lb.w - 12);
      // right: value pairs
      const rbox: Box = stacked ? { x: 8, y: 16 + h, w, h } : { x: 16 + w, y: 8, w, h };
      const rb = panel(ctx, rbox, 'Who wins the first-price auction', { padLeft: 40, padBottom: 18 });
      const ra: Axes = { b: rb, xlo: 0, xhi: omega, ylo: 0, yhi: 1 };
      yTicks(ctx, rb, [0, 0.5, 1], 0, 1, (v) => dollars(v));
      xTicks(ctx, ra, Array.from({ length: Math.floor(omega) + 1 }, (_, i) => i), (v) => dollars(v));
      drawScreenText(ctx, 'strong value →', rb.x + rb.w, rb.y + rb.h - 12, { color: INK.muted, align: 'right', font: TINY });
      drawScreenText(ctx, '↑ weak value', rb.x + 3, rb.y + 2, { color: INK.muted, font: TINY });
      // misallocation region: v_w < v_s < φ_s(b_w(v_w))
      ctx.save();
      ctx.beginPath();
      ctx.rect(rb.x, rb.y, rb.w, rb.h);
      ctx.clip();
      ctx.beginPath();
      const steps = 80;
      const X = (vs: number) => rb.x + (vs / omega) * rb.w;
      const Y = (vw: number) => rb.y + rb.h - vw * rb.h;
      for (let i = 0; i <= steps; i++) {
        const vw = i / steps;
        const p = [X(vw), Y(vw)] as const;
        if (i === 0) ctx.moveTo(...p);
        else ctx.lineTo(...p);
      }
      for (let i = steps; i >= 0; i--) {
        const vw = i / steps;
        ctx.lineTo(X(Math.min(omega, strongInverse(weakBid(vw, omega), omega))), Y(vw));
      }
      ctx.closePath();
      ctx.fillStyle = INK.badSoft;
      ctx.fill();
      ctx.restore();
      for (const [vs, vw] of pairs) {
        const weakWins = weakBid(vw, omega) > strongBid(vs, omega);
        dot(ctx, ra, vs, vw, weakWins && vs > vw ? INK.bad : weakWins ? WEAK : STRONG, 2.2);
      }
      // the efficient boundary v_w = v_s
      curve(ctx, ra, (x) => x, { color: INK.value, width: 1, dash: [3, 4], to: 1 });
    },
    [omega, pairs]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Asymmetric first-price auction: the weak bidder wins with the lower value ${Math.round(exactMis * 100)}% of the time.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${lost} of ${count}`} label="pairs won by the lower value" alarming={lost > 0} />
          <DemoStat value={`${(exactMis * 100).toFixed(1)}%`} label="exact chance of that" />
          <DemoStat value={dollars(rev.first, 1)} label="first price, expected revenue" tone="orange" />
          <DemoStat value={dollars(rev.second, 1)} label="second price, expected revenue" tone="violet" />
        </div>
        <DemoCallout>
          {omega < 1.05 ? (
            <>With equal bidders both bid half their value, the rose region vanishes, and the item always goes to the higher value.</>
          ) : (
            <>
              At a value of $50 the weak bidder bids {dollars(weakBid(0.5, omega), 1)}, the strong one only {dollars(strongBid(0.5, omega), 1)}. The weak bidder
              has to compete hard to win at all; the strong one knows she usually wins and shades more. So {(exactMis * 100).toFixed(1)}% of auctions go to the
              bidder who values the item less, the rose dots. A second-price auction never makes that mistake.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>
            New pairs
          </ActionButton>
          <LabeledSlider className="min-w-44 flex-1" label="Pairs" value={count} min={100} max={2000} step={100} onValueChange={setCount} />
        </div>
        <LabeledSlider label="Strong bidder’s top value ω (weak bidder’s is $100)" value={omega} displayValue={dollars(omega)} min={1} max={4} step={0.1} onValueChange={setOmega} />
        <DemoNote>
          Inverse bid functions φ<sub>strong</sub>(b) = 2b/(1 − kb²) and φ<sub>weak</sub>(b) = 2b/(1 + kb²) with k = 1 − 1/ω²; both bidders’ highest bid is ω/(1 + ω). The rose region
          is v<sub>weak</sub> &lt; v<sub>strong</sub> &lt; φ<sub>strong</sub>(β<sub>weak</sub>(v<sub>weak</sub>)).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
