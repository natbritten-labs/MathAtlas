'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { bestResponse, eosEquilibriumBids, gsp, profitOf, vcgPositionPayments } from '@/lib/auctions-and-market-design/ads';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, SERIES } from '../shared/ink';
import { legend } from '../Reserve/chart';

/**
 * Five advertisers, three slots, equal quality. Compare truthful bids in
 * GSP with the Edelman–Ostrovsky–Schwarz equilibrium bids, and both with
 * VCG prices. For each bid profile, every advertiser's best deviation is
 * computed: in equilibrium nobody gains.
 */

const CTR = [0.3, 0.2, 0.1];
type Profile = 'truthful' | 'eos';
const PROFILES: { value: Profile; label: string }[] = [
  { value: 'truthful', label: 'Everyone bids their value' },
  { value: 'eos', label: 'Envy-free equilibrium bids' },
];
const usd = (v: number) => `$${v.toFixed(2)}`;

export function EnvyFree() {
  const [seed, setSeed] = useState(1);
  const [profile, setProfile] = useState<Profile>('eos');
  const values = useMemo(() => {
    const rand = mulberry32(seed * 31 + 7);
    return Array.from({ length: 5 }, () => Math.round((1 + 9 * rand()) * 10) / 10).sort((a, b) => b - a);
  }, [seed]);
  const ones = values.map(() => 1);
  const bids = useMemo(() => (profile === 'eos' ? eosEquilibriumBids(values, CTR) : values.slice()), [profile, values]);
  const result = gsp(bids, ones, CTR);
  const revenue = result.order.reduce((s, i) => s + result.clicks[i] * result.pricePerClick[i], 0);
  const vcgPay = vcgPositionPayments(values, CTR);
  const vcgRevenue = vcgPay.reduce((a, b) => a + b, 0);
  const gains = useMemo(
    () =>
      values.map((v, i) => {
        const here = profitOf(gsp(bids, ones, CTR), i, v);
        return Math.max(0, bestResponse('gsp', bids, ones, CTR, i, v, 11, 1100).profit - here);
      }),
    [bids, values] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const maxGain = Math.max(...gains);
  const tempted = gains.findIndex((g) => g === maxGain);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Per click: value (outline), bid (filled), price paid (gold)', { padLeft: 36, padBottom: 30 });
      const end = legend(ctx, b.x, b.y, b.w, [
        [INK.value, 'value'],
        [INK.you, 'bid'],
        [INK.price, 'GSP price'],
        [INK.seller, 'VCG price'],
      ]);
      const top = end + 4;
      const h = b.y + b.h - top;
      const slot = b.w / values.length;
      const sy = (v: number) => top + h - (v / 10) * h;
      for (const t of [0, 5, 10]) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(b.x, sy(t));
        ctx.lineTo(b.x + b.w, sy(t));
        ctx.stroke();
        drawScreenText(ctx, `$${t}`, b.x - 4, sy(t), { color: INK.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      values.forEach((v, i) => {
        const cx = b.x + slot * (i + 0.5);
        const w = Math.min(34, slot * 0.6);
        ctx.strokeStyle = INK.value;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - w / 2, sy(v), w, sy(0) - sy(v));
        ctx.fillStyle = INK.you;
        ctx.globalAlpha = 0.7;
        ctx.fillRect(cx - w / 2 + 4, sy(bids[i]), w - 8, sy(0) - sy(bids[i]));
        ctx.globalAlpha = 1;
        const k = result.order.indexOf(i);
        if (k >= 0) {
          for (const [price, color] of [
            [result.pricePerClick[i], INK.price],
            [vcgPay[i] / CTR[k], INK.seller],
          ] as const) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(cx - w / 2 - 4, sy(price));
            ctx.lineTo(cx + w / 2 + 4, sy(price));
            ctx.stroke();
          }
        }
        drawScreenText(ctx, k >= 0 ? `slot ${k + 1}` : 'no slot', cx, sy(0) + 4, { color: SERIES[i], align: 'center', font: TINY });
        if (gains[i] > 1e-3) drawScreenText(ctx, `+${usd(gains[i])}`, cx, sy(0) + 16, { color: INK.bad, align: 'center', font: TINY });
      });
    },
    [values, bids, result, vcgPay, gains]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`GSP revenue ${usd(revenue)} per search, VCG revenue ${usd(vcgRevenue)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={usd(revenue)} label="GSP revenue per search" tone="amber" />
          <DemoStat value={usd(vcgRevenue)} label="VCG revenue per search" tone="violet" />
          <DemoStat value={usd(maxGain)} label="largest gain from deviating" alarming={maxGain > 1e-3} />
        </div>
        <DemoCallout>
          {profile === 'truthful' && maxGain <= 1e-3 ? (
            <>
              With these values truthful bidding happens to leave nobody wanting to deviate. Press New advertisers: usually someone
              does.
            </>
          ) : profile === 'truthful' ? (
            <>
              With truthful bids GSP collects {usd(revenue)} per search, more than VCG’s {usd(vcgRevenue)}, but it is not an
              equilibrium: advertiser {tempted + 1} could gain {usd(maxGain)} per search by changing her bid (red figures). Switch to
              the equilibrium bids.
            </>
          ) : (
            <>
              In the envy-free equilibrium everyone bids below value except the top advertiser and those without a slot, nobody can
              gain by deviating{maxGain > 1e-3 ? ` (beyond ${usd(maxGain)} from the bid grid)` : ''}, and each GSP price equals the
              VCG price: revenue {usd(revenue)} against VCG’s {usd(vcgRevenue)}. Edelman, Ostrovsky and Schwarz proved it always
              works out this way.
            </>
          )}
        </DemoCallout>
        <OptionGroup options={PROFILES} value={profile} onValueChange={setProfile} aria-label="Bid profile" />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New advertisers</ActionButton>
        <DemoNote>
          Three slots with click rates 30%, 20% and 10%; values per click between $1 and $10. Equilibrium bids follow EOS (2007):
          the advertiser in slot k bids b = (α<sub>k</sub>/α<sub>k−1</sub>) b<sub>next</sub> + (1 − α<sub>k</sub>/α<sub>k−1</sub>) v. Best deviations are searched over 1,101 bids.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
