'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { allocationCount, randomPackageBids, searchNodes } from '@/lib/auctions-and-market-design/vcg';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';
import { axes, dot, legend, line, xy } from '../Reserve/chart';

/**
 * How hard is it to decide who wins? For random package bids the search
 * runs live for 1 to 7 bidders. Amber dots: partial allocations the exact
 * search actually visited. Violet line: the number of ways to hand the
 * items out, (bidders + 1)^items, which a naive search would try.
 */

const MAX_B = 7;

function compact(x: number): string {
  if (x >= 1e12) return x.toExponential(0).replace('e+', '×10^');
  if (x >= 1e9) return `${(x / 1e9).toFixed(1)} billion`;
  if (x >= 1e6) return `${(x / 1e6).toFixed(1)} million`;
  return Math.round(x).toLocaleString('en-US');
}

export function WinnerDetermination() {
  const [items, setItems] = useState(6);
  const [bidders, setBidders] = useState(5);
  const [perBidder, setPerBidder] = useState(3);
  const [seed, setSeed] = useState(1);

  const runs = useMemo(
    () =>
      Array.from({ length: MAX_B }, (_, i) => {
        const n = i + 1;
        const bids = randomPackageBids(mulberry32(seed * 1000 + n * 17 + items), n, items, perBidder);
        const t0 = performance.now();
        const s = searchNodes(bids);
        return { n, ...s, ms: performance.now() - t0, all: allocationCount(n, items) };
      }),
    [items, perBidder, seed]
  );
  const cur = runs[bidders - 1];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Allocations to consider, log scale', { padLeft: 48, padBottom: 30 });
      const top = Math.max(6, Math.ceil(Math.log10(Math.max(...runs.map((r) => r.all)))));
      const p = xy({ x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 }, 0.5, MAX_B + 0.5, 0, top);
      const ys = Array.from({ length: Math.min(6, top) + 1 }, (_, i) => Math.round((top * i) / Math.min(6, top)));
      axes(ctx, p, Array.from({ length: MAX_B }, (_, i) => i + 1), ys, (v) => `${v}`, (v) => `10^${v}`, { xLabel: 'bidders' });
      legend(ctx, b.x, b.y, b.w, [
        [INK.seller, `ways to hand out ${items} items`],
        [INK.you, 'nodes the exact search visited'],
      ]);
      line(ctx, p, runs.map((r) => [r.n, Math.log10(r.all)] as [number, number]), INK.seller, { width: 2 });
      runs.forEach((r) => {
        const y = Math.log10(Math.max(1, r.nodes));
        dot(ctx, p.sx(r.n), p.sy(y), r.n === bidders ? 6 : 4, INK.you, r.n === bidders ? INK.value : undefined);
      });
      drawScreenText(ctx, `${compact(cur.nodes)} nodes`, p.sx(bidders) + (bidders > 5 ? -8 : 8), p.sy(Math.log10(Math.max(1, cur.nodes))) + 6, {
        color: INK.you,
        align: bidders > 5 ? 'right' : 'left',
        font: TINY,
      });
    },
    [runs, bidders, items, cur]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`With ${bidders} bidders and ${items} items the search visited ${compact(cur.nodes)} partial allocations.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={compact(cur.nodes)} label="partial allocations searched" tone="amber" />
          <DemoStat value={compact(cur.all)} label="ways to hand out the items" tone="violet" />
          <DemoStat value={`$${cur.welfare.toFixed(1)}m`} label="best total value found" tone="emerald" />
        </div>
        <DemoCallout>
          With {bidders} bidder{bidders > 1 ? 's' : ''} making {perBidder} package bid{perBidder > 1 ? 's' : ''} each on {items} items,
          the exact search checked {compact(cur.nodes)} partial allocations in {cur.ms < 1 ? 'under a millisecond' : `${cur.ms.toFixed(0)} ms`}.
          It only has to try each bidder’s bids, so it grows like ({perBidder} + 1) to the power of the number of bidders, while the
          violet count of all possible allocations grows like (bidders + 1)<sup>{items}</sup>. Real auctions allow every bidder
          thousands of packages, and no known algorithm escapes exponential growth in the worst case: the problem is NP-hard.
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Items for sale" value={items} min={2} max={12} step={1} onValueChange={setItems} />
          <LabeledSlider label="Bidders (highlighted)" value={bidders} min={1} max={MAX_B} step={1} onValueChange={setBidders} />
          <LabeledSlider label="Package bids per bidder" value={perBidder} min={1} max={4} step={1} onValueChange={setPerBidder} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New random bids</ActionButton>
        <DemoNote>
          Each bidder bids on random packages of up to three items with values that grow faster than their size. The search is the
          same depth-first search the VCG calculator uses, run here for real in your browser.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
