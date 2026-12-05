'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY } from '@/components/EmergentEconomies/shared/sim';
import { coreViolations, itemsLabel, payAsBidRevenue, vcg, type PackageBid } from '@/lib/auctions-and-market-design/vcg';
import { fillLabel } from '../Reserve/chart';
import { INK, SERIES } from '../shared/ink';

/**
 * A VCG calculator. Five bidders each make one package bid on items A, B
 * and C. The calculator finds the allocation with the greatest total value,
 * then charges each winner the value the others lose because she is there.
 */

const ITEMS = ['A', 'B', 'C'];

interface Row {
  items: number;
  amount: number;
}

const START: Row[] = [
  { items: 0b111, amount: 9 },
  { items: 0b001, amount: 4 },
  { items: 0b010, amount: 3 },
  { items: 0b100, amount: 3 },
  { items: 0b011, amount: 6 },
];

const fmt = (v: number) => `$${v.toFixed(1)}m`;

export function VcgCalculator() {
  const [rows, setRows] = useState<Row[]>(START);
  const bids: PackageBid[] = useMemo(() => rows.map((r, i) => ({ bidder: i, items: r.items, amount: r.amount })), [rows]);
  const result = useMemo(() => vcg(bids), [bids]);
  const blocks = useMemo(() => coreViolations(bids, result), [bids, result]);
  const winners = new Set(result.allocation.winning.filter((i) => i >= 0).map((i) => bids[i].bidder));

  function update(i: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // items, coloured by who wins them
      const boxW = Math.min(90, (width - 40) / 3);
      const x0 = (width - 3 * boxW - 20) / 2;
      ITEMS.forEach((name, k) => {
        const winner = rows.findIndex((r, i) => winners.has(i) && r.items & (1 << k));
        const x = x0 + k * (boxW + 10);
        ctx.fillStyle = winner >= 0 ? SERIES[winner] : 'rgba(148, 163, 184, 0.15)';
        ctx.beginPath();
        ctx.roundRect(x, 12, boxW, 46, 8);
        ctx.fill();
        const color = winner >= 0 ? INK.background : INK.muted;
        fillLabel(ctx, name, x + boxW / 2, 24, { color, baseline: 'top', font: 'bold 16px ui-sans-serif, system-ui, sans-serif' });
        fillLabel(ctx, winner >= 0 ? `bidder ${winner + 1}` : 'unsold', x + boxW / 2, 44, { color, baseline: 'top', font: TINY });
      });
      // bids against payments
      const top = 74;
      const rowH = (height - top - 8) / rows.length;
      const maxV = Math.max(10, ...rows.map((r) => r.amount));
      const labelW = 104;
      const barW = width - labelW - 20;
      rows.forEach((r, i) => {
        const y = top + i * rowH;
        const won = winners.has(i);
        drawScreenText(ctx, `${i + 1}: ${itemsLabel(r.items)}`, 10, y + rowH / 2, { color: SERIES[i], baseline: 'middle', font: FONT });
        drawScreenText(ctx, won ? 'wins' : 'loses', 62, y + rowH / 2, { color: won ? INK.good : INK.muted, baseline: 'middle', font: TINY });
        const w = (r.amount / maxV) * barW;
        ctx.strokeStyle = SERIES[i];
        ctx.lineWidth = 1.5;
        ctx.strokeRect(labelW, y + rowH * 0.2, Math.max(1, w), rowH * 0.6);
        if (won) {
          const pay = result.payments.get(i) ?? 0;
          ctx.fillStyle = SERIES[i];
          ctx.globalAlpha = 0.85;
          ctx.fillRect(labelW, y + rowH * 0.2, (pay / maxV) * barW, rowH * 0.6);
          ctx.globalAlpha = 1;
          const tx = labelW + Math.max(w, (pay / maxV) * barW) + 6;
          const text = `bids ${fmt(r.amount)}, pays ${fmt(pay)}`;
          ctx.font = TINY;
          const fits = tx + ctx.measureText(text).width < width - 4;
          if (fits) drawScreenText(ctx, text, tx, y + rowH / 2, { color: INK.text, baseline: 'middle', font: TINY });
          else fillLabel(ctx, text, width - 6, y + rowH / 2, { color: INK.background, align: 'right', font: TINY });
        } else {
          drawScreenText(ctx, fmt(r.amount), labelW + w + 6, y + rowH / 2, { color: INK.muted, baseline: 'middle', font: TINY });
        }
      });
    },
    [rows, result]
  );

  const zero = result.revenue < 1e-9 && result.allocation.welfare > 0;
  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 290 }} role="img" aria-label={`Total value ${fmt(result.allocation.welfare)}, VCG revenue ${fmt(result.revenue)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(result.allocation.welfare)} label="total value of winning bids" tone="emerald" />
          <DemoStat value={fmt(result.revenue)} label="VCG revenue" tone="amber" alarming={zero} />
          <DemoStat value={fmt(payAsBidRevenue(bids))} label="if winners paid their bids" />
        </div>
        <DemoCallout>
          {zero ? (
            <>
              Every winner pays nothing: removing any one of them, the others could not do better. The seller collects $0 although{' '}
              {blocks.length > 0 ? `bidder ${blocks[0].coalition.map((b) => b + 1).join(' and ')} offered ${fmt(blocks[0].shortfall)} more than that.` : 'the bids are worth plenty.'}
            </>
          ) : blocks.length > 0 ? (
            <>
              VCG prices are outside the core: losing bidder{blocks[0].coalition.length > 1 ? 's' : ''}{' '}
              {blocks[0].coalition.map((b) => b + 1).join(', ')} would pay the seller {fmt(blocks[0].shortfall)} more than the
              winners do. Each winner’s price is the value the others lose because of her, which can be far below what a rival
              offered for the same items.
            </>
          ) : (
            <>
              Each winner pays the harm she does to the rest: the best total the others could reach without her, minus what they get
              with her. These prices are in the core: no group of losers would offer the seller more. Change a package or a bid.
            </>
          )}
        </DemoCallout>
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <span className="w-16 text-xs font-medium" style={{ color: SERIES[i] }}>
                Bidder {i + 1}
              </span>
              {ITEMS.map((name, k) => (
                <ToggleButton
                  key={name}
                  pressed={(r.items & (1 << k)) !== 0}
                  onPressedChange={(on) => {
                    const next = on ? r.items | (1 << k) : r.items & ~(1 << k);
                    if (next !== 0) update(i, { items: next });
                  }}
                  aria-label={`Bidder ${i + 1} wants item ${name}`}
                >
                  {name}
                </ToggleButton>
              ))}
              <RangeInput
                className="min-w-32 flex-1"
                min={0}
                max={12}
                step={0.5}
                value={r.amount}
                onChange={(e) => update(i, { amount: parseFloat(e.target.value) })}
                aria-label={`Bidder ${i + 1}’s bid`}
              />
              <span className="w-14 text-right font-mono text-xs tabular-nums">{fmt(r.amount)}</span>
            </div>
          ))}
        </div>
        <ActionButton onClick={() => setRows(START)}>Reset bids</ActionButton>
        <DemoNote>
          Winner determination searches every combination of non-overlapping bids. A winner’s VCG payment is (best total without
          her) − (total of the other winners). Filled bars are payments, outlines are bids. A coalition blocks if its members’ bids
          could give the seller more than the VCG revenue plus what those members keep.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
