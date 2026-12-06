'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { panel } from '@/components/EmergentEconomies/shared/sim';
import { coreViolations, vcg, type PackageBid } from '@/lib/auctions-and-market-design/vcg';
import { INK } from '../shared/ink';
import { axes, dot, legend, line, ticks, vMarker, xy } from '../Reserve/chart';

/**
 * Three ways the Vickrey–Clarke–Groves mechanism misbehaves when items are
 * complements, each with a slider. Every point on the curves is a fresh VCG
 * computation.
 */

type Story = 'zero' | 'entry' | 'shill';

const STORIES: { value: Story; label: string }[] = [
  { value: 'zero', label: 'Revenue can vanish' },
  { value: 'entry', label: 'More bidders, less money' },
  { value: 'shill', label: 'Fake bidders pay' },
];

const A = 1;
const B = 2;
const HONEST_VALUE = 3;

const CONFIG: Record<Story, { label: string; max: number; start: number; bids: (x: number) => PackageBid[] }> = {
  zero: {
    label: 'Bidder 1’s bid for the package A + B',
    max: 6,
    start: 2,
    bids: (x) => [
      { bidder: 0, items: A | B, amount: x },
      { bidder: 1, items: A, amount: 2 },
      { bidder: 2, items: B, amount: 2 },
    ],
  },
  entry: {
    label: 'The newcomer’s bid for B',
    max: 3,
    start: 0,
    bids: (x) => [
      { bidder: 0, items: A | B, amount: 2 },
      { bidder: 1, items: A, amount: 2 },
      { bidder: 2, items: B, amount: x },
    ],
  },
  shill: {
    label: 'Each fake identity’s bid (one on A, one on B)',
    max: 5,
    start: 0,
    bids: (x) => [
      { bidder: 0, items: A | B, amount: 4 },
      { bidder: 1, items: A, amount: x },
      { bidder: 2, items: B, amount: x },
    ],
  },
};

function evaluate(story: Story, x: number) {
  const bids = CONFIG[story].bids(x);
  const r = vcg(bids);
  const block = coreViolations(bids, r)[0];
  const winners = r.allocation.winning.filter((i) => i >= 0).map((i) => bids[i].bidder);
  const shillPays = (r.payments.get(1) ?? 0) + (r.payments.get(2) ?? 0);
  const shillWins = winners.includes(1) && winners.includes(2);
  return {
    revenue: r.revenue,
    core: r.revenue + (block?.shortfall ?? 0),
    winners,
    shillProfit: shillWins ? HONEST_VALUE - shillPays : 0,
  };
}

export function VcgFailures() {
  const [story, setStory] = useState<Story>('zero');
  const [x, setX] = useState(CONFIG.zero.start);
  const cfg = CONFIG[story];
  const curve = useMemo(() => Array.from({ length: 121 }, (_, i) => (cfg.max * i) / 120).map((v) => ({ v, ...evaluate(story, v) })), [story, cfg.max]);
  const here = evaluate(story, x);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Computed by VCG at every point', { padLeft: 40, padBottom: 30 });
      const yMax = 6;
      const yMin = story === 'shill' ? -6 : 0;
      const p = xy({ x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 }, 0, cfg.max, yMin, yMax);
      axes(ctx, p, ticks(0, cfg.max, cfg.max), ticks(yMin, yMax, story === 'shill' ? 4 : 3), (v) => `$${v}m`, (v) => `$${v}m`, { xLabel: cfg.label.toLowerCase() });
      const items: [string, string][] = [[INK.seller, 'seller’s VCG revenue']];
      if (story !== 'shill') items.push([INK.price, 'least revenue in the core']);
      else items.push([INK.you, 'the cheat’s profit']);
      legend(ctx, b.x, b.y, b.w, items);
      if (story === 'shill') {
        ctx.strokeStyle = INK.muted;
        ctx.beginPath();
        ctx.moveTo(p.box.x, p.sy(0));
        ctx.lineTo(p.box.x + p.box.w, p.sy(0));
        ctx.stroke();
        line(ctx, p, curve.map((c) => [c.v, c.shillProfit] as [number, number]), INK.you, { width: 2.5 });
      } else {
        line(ctx, p, curve.map((c) => [c.v, c.core] as [number, number]), INK.price, { width: 1.5, dash: [6, 4] });
      }
      line(ctx, p, curve.map((c) => [c.v, c.revenue] as [number, number]), INK.seller, { width: 2.5 });
      vMarker(ctx, p, x, INK.value);
      dot(ctx, p.sx(x), p.sy(here.revenue), 5, INK.seller, INK.background);
      if (story === 'shill') dot(ctx, p.sx(x), p.sy(here.shillProfit), 5, INK.you, INK.background);
    },
    [curve, x, here, story, cfg]
  );

  let text;
  if (story === 'zero') {
    text =
      x <= 2 ? (
        <>
          Bidders 2 and 3 bid $2m each, for A and for B, and win. Each pays what the others lose because of her. Without bidder
          2, the best the rest could do is still $2m (bidder 3 alone at least matches the ${x.toFixed(1)}m package bid), and bidder 3 gets
          that $2m anyway, so bidder 2 pays nothing; likewise bidder 3. Revenue: ${here.revenue.toFixed(1)}m, though bidder 1
          offered ${x.toFixed(1)}m for the same items.
        </>
      ) : !here.winners.includes(0) ? (
        <>
          Revenue is ${here.revenue.toFixed(1)}m, below the ${x.toFixed(1)}m bidder 1 offered for both items. The seller could take
          bidder 1’s offer instead: VCG prices are outside the core.
        </>
      ) : (
        <>Now bidder 1’s package bid is worth more than the two single bids, so she wins and pays $4m, what bidders 2 and 3 offered together.</>
      );
  } else if (story === 'entry') {
    text = (
      <>
        Without the newcomer, bidder 2 wins A and pays $2m, matching the package bid. A newcomer bidding ${x.toFixed(1)}m on B
        {x > 0 ? ` lets them both win, and revenue falls to $${here.revenue.toFixed(1)}m` : ' changes nothing yet'}. Adding a bidder
        should never reduce what a seller earns; under VCG it can.
      </>
    );
  } else {
    text =
      here.shillProfit > 0 ? (
        <>
          The cheat values A + B at ${HONEST_VALUE}m, so bidding honestly she loses to the $4m package bid. Splitting into two fake
          bidders who each bid ${x.toFixed(1)}m, she wins both items, pays ${(HONEST_VALUE - here.shillProfit).toFixed(1)}m in total
          and keeps ${here.shillProfit.toFixed(1)}m. The seller gets ${here.revenue.toFixed(1)}m.
        </>
      ) : here.winners.includes(1) ? (
        <>
          The two fake identities win, but at ${x.toFixed(1)}m each the cheat pays more than the items are worth to her together.
          Push the bids higher.
        </>
      ) : (
        <>The package bid of $4m still wins. Raise the fake identities’ bids until their total beats it.</>
      );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`VCG revenue $${here.revenue.toFixed(1)} million.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`$${here.revenue.toFixed(1)}m`} label="VCG revenue" tone="violet" alarming={here.revenue === 0} />
          <DemoStat value={here.winners.map((w) => w + 1).join(' and ') || 'none'} label="winning bidders" />
          <DemoStat
            value={story === 'shill' ? `$${here.shillProfit.toFixed(1)}m` : `$${here.core.toFixed(1)}m`}
            label={story === 'shill' ? 'the cheat’s profit' : 'least revenue no losing group would undercut'}
            tone="amber"
          />
        </div>
        <DemoCallout>{text}</DemoCallout>
        <OptionGroup
          options={STORIES}
          value={story}
          onValueChange={(s) => {
            setStory(s);
            setX(CONFIG[s].start);
          }}
          aria-label="Which failure"
        />
        <LabeledSlider label={cfg.label} value={x} displayValue={`$${x.toFixed(1)}m`} min={0} max={cfg.max} step={0.05} onValueChange={setX} />
        <DemoNote>
          Bidder 1 bids for both items A and B; bidders 2 and 3 for one each. The dashed gold line is the smallest revenue at which no
          coalition of bidders would offer the seller more: the edge of the core.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
