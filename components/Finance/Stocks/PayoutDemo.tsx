'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { payoutChoice } from '@/lib/finance/stocks';
import { Plot } from '../shared/Plot';
import { ControlGrid, StatRow } from '../shared/controls';
import { fmt, money, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const VALUE = 1000;
const SHARES = 100;

/** Ten shares of a small company before and after it hands out cash, as a dividend or a buyback. */
export function PayoutDemo() {
  const [cash, setCash] = useState(200);
  const [premium, setPremium] = useState(0);
  const [owner, setOwner] = useState<'keep' | 'sell'>('keep');
  const held = 10;
  const { before, dividend, buyback } = payoutChoice(VALUE, cash, SHARES, premium);
  const start = held * before;
  const divCash = held * dividend.perShare;
  const divShares = held * dividend.price;
  // The seller sells the same share of the holding that the company buys of itself.
  const sold = owner === 'sell' ? held * (buyback.bought / SHARES) : 0;
  const buyCash = sold * buyback.paid;
  const buyShares = (held - sold) * buyback.price;
  const columns = [
    { name: 'Before', cash: 0, shares: start },
    { name: 'Dividend', cash: divCash, shares: divShares },
    { name: 'Buyback', cash: buyCash, shares: buyShares },
  ];
  const top = Math.max(...columns.map((c) => c.cash + c.shares)) * 1.25;

  return (
    <DemoFrame>
      <Plot
        label={columns.map((c) => `${c.name}: ${money(c.shares, 2)} in shares and ${money(c.cash, 2)} in cash`).join('. ')}
        x={[-0.6, 2.6]}
        y={[0, top]}
        height={290}
        xTicks={[0, 1, 2]}
        fx={(v) => columns[v]?.name ?? ''}
        yLabel="What you have: ten shares, and cash received"
        fy={(v) => money(v)}
        readout={false}
        bars={columns.flatMap((c, i) => [
          { x0: i - 0.3, x1: i + 0.3, y0: 0, y1: c.shares, color: 'rgba(192, 132, 252, 0.75)' },
          { x0: i - 0.3, x1: i + 0.3, y0: c.shares, y1: c.shares + c.cash, color: FIN.cash },
        ])}
        lines={[
          { pts: [], color: FIN.stock, label: 'shares' },
          { pts: [], color: FIN.cash, label: 'cash' },
        ]}
      >
        {({ sx, sy }) => (
          <g fontSize={12} fill={FIN.text} textAnchor="middle">
            {columns.map((c, i) => (
              <text key={c.name} x={sx(i)} y={sy(c.shares + c.cash) - 6}>
                {money(c.shares + c.cash, 2)}
              </text>
            ))}
          </g>
        )}
      </Plot>
      <DemoControls>
        <StatRow>
          <DemoStat value={money(before, 2)} label="share price before" />
          <DemoStat value={money(dividend.price, 2)} label="after the dividend" tone="amber" />
          <DemoStat value={money(buyback.price, 2)} label="after the buyback" tone="amber" />
          <DemoStat value={fmt(buyback.shares, 1)} label={`shares left of ${SHARES}`} />
        </StatRow>
        <DemoCallout>
          {cash === 0 ? (
            <>Nothing is paid out, so nothing changes. Raise the cash.</>
          ) : Math.abs(premium) < 1e-9 ? (
            <>
              All three columns are worth {money(start, 2)}. The dividend moves {money(divCash, 2)} from your shares to your pocket and the share price drops by exactly {money(dividend.perShare, 2)}. A buyback at a fair price leaves the share price alone:
              the company is worth less, and is split among fewer shares.
            </>
          ) : (
            <>
              The company pays {money(buyback.paid, 2)} for shares worth {money(before, 2)}, so value passes {premium > 0 ? 'from those who keep their shares to those who sell' : 'from those who sell to those who keep their shares'}.{' '}
              {owner === 'keep' ? 'You kept yours' : 'You sold your part and kept the rest'}: {money(buyShares + buyCash, 2)} against {money(start, 2)} before.
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="In the buyback"
          value={owner}
          onValueChange={setOwner}
          options={[
            { value: 'keep', label: 'Keep all ten shares' },
            { value: 'sell', label: 'Sell your part to the company' },
          ]}
        />
        <ControlGrid columns={2}>
          <LabeledSlider label="Cash the company hands out" value={cash} displayValue={money(cash)} min={0} max={500} step={25} onValueChange={setCash} tone="emerald" />
          <LabeledSlider label="Buyback price against fair value" value={premium} displayValue={`${premium > 0 ? '+' : ''}${pct(premium, 0)}`} min={-0.4} max={0.4} step={0.05} onValueChange={(v) => setPremium(+v.toFixed(2))} tone="orange" />
        </ControlGrid>
        <DemoNote>
          A company worth {money(VALUE)} in total, cash included, with {SHARES} shares. No taxes or fees. In practice dividends and gains are often taxed differently, and that can matter more than anything shown here.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
