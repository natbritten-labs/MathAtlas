'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { expectedGains, FIRST_BEST, SECOND_BEST, trades, vcgTrade, type TradeMechanism } from '@/lib/auctions-and-market-design/mechanism';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';

/**
 * Bilateral trade with private values. Each dot is a seller (cost on the
 * x axis) meeting a buyer (value on the y axis). Above the diagonal, trade
 * would create value. Each mechanism trades in its own region; the dots it
 * misses are lost gains. The efficient mechanism (VCG) trades on the whole
 * triangle but pays out more than it takes in.
 */

type Mode = TradeMechanism | 'vcg';
const HEIGHT = 360;
const LABEL: Record<Mode, string> = {
  'first-best': 'Trade whenever v > c',
  vcg: 'VCG',
  'posted-price': 'Posted price',
  'double-auction': 'Double auction',
};

export function BilateralTrade() {
  const [mode, setMode] = useState<Mode>('double-auction');
  const [price, setPrice] = useState(0.5);
  const [count, setCount] = useState(0);
  const [seed, setSeed] = useState(1);

  const points = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: count }, () => [rand(), rand()] as [number, number]);
  }, [count, seed]);

  const mech: TradeMechanism = mode === 'vcg' ? 'first-best' : mode;
  const doesTrade = (c: number, v: number) => trades(mech, c, v, price);

  const sim = useMemo(() => {
    let gains = 0;
    let lost = 0;
    let deficit = 0;
    for (const [c, v] of points) {
      if (doesTrade(c, v)) gains += v - c;
      else if (v > c) lost += v - c;
      if (mode === 'vcg') deficit += vcgTrade(v, c).deficit;
    }
    const n = Math.max(1, points.length);
    return { gains: gains / n, lost: lost / n, deficit: deficit / n };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, mode, price]);

  const exact = expectedGains(mech, price);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // round joins keep the text halo from growing spikes on small digits
      ctx.lineJoin = 'round';
      const narrow = width < 560;
      const sqBox = narrow ? { x: 8, y: 8, w: width - 16, h: height * 0.62 } : { x: 8, y: 8, w: width * 0.56, h: height - 16 };
      const barBox = narrow ? { x: 8, y: 16 + height * 0.62, w: width - 16, h: height * 0.38 - 24 } : { x: 16 + width * 0.56, y: 8, w: width * 0.44 - 24, h: height - 16 };
      const sq = panel(ctx, sqBox, 'Seller’s cost c → · buyer’s value v ↑', { padLeft: 30, padBottom: 18 });
      const side = Math.min(sq.w, sq.h);
      const ox = sq.x + (sq.w - side) / 2;
      const oy = sq.y + side;
      const X = (c: number) => ox + c * side;
      const Y = (v: number) => oy - v * side;
      // trade region, by scanning cells
      const cells = 60;
      for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
          const c = (i + 0.5) / cells;
          const v = (j + 0.5) / cells;
          if (doesTrade(c, v)) {
            ctx.fillStyle = 'rgba(52,211,153,0.16)';
            ctx.fillRect(X(i / cells), Y((j + 1) / cells), side / cells + 0.5, side / cells + 0.5);
          } else if (v > c) {
            ctx.fillStyle = 'rgba(244,63,94,0.10)';
            ctx.fillRect(X(i / cells), Y((j + 1) / cells), side / cells + 0.5, side / cells + 0.5);
          }
        }
      }
      ctx.strokeStyle = INK.muted;
      ctx.strokeRect(ox, oy - side, side, side);
      ctx.strokeStyle = INK.value;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      ctx.lineTo(X(1), Y(1));
      ctx.stroke();
      ctx.setLineDash([]);
      for (const t of [0, 0.5, 1]) {
        drawScreenText(ctx, dollars(t), X(t), oy + 3, { color: INK.muted, align: 'center', font: TINY });
        drawScreenText(ctx, dollars(t), ox - 3, Y(t), { color: INK.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      for (const [c, v] of points) {
        ctx.fillStyle = doesTrade(c, v) ? INK.good : v > c ? INK.bad : 'rgba(148,163,184,0.45)';
        ctx.beginPath();
        ctx.arc(X(c), Y(v), 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // gains bars
      const bb = panel(ctx, barBox, 'Expected gains from trade', { padLeft: 10, padBottom: 6 });
      const rows: [string, number, string][] = [
        ['Efficient (first best)', FIRST_BEST, INK.value],
        ['Best balanced (9/64)', SECOND_BEST, INK.good],
        [`Posted price ${dollars(price)}`, expectedGains('posted-price', price), INK.price],
        ['VCG’s deficit', FIRST_BEST, INK.bad],
      ];
      const rh = Math.min(30, bb.h / rows.length);
      rows.forEach(([label, v, color], k) => {
        const y = bb.y + k * rh;
        const w = (v / FIRST_BEST) * (bb.w * 0.62);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.8;
        // label on top, bar underneath, never overlapping however short the rows get
        const roomy = rh >= 28;
        const textH = roomy ? 14 : 11;
        ctx.fillRect(bb.x, y + textH + 1, w, Math.max(3, Math.min(rh * 0.4, rh - textH - 4)));
        ctx.globalAlpha = 1;
        drawScreenText(ctx, `${label}: ${dollars(v, 2)}`, bb.x, y + 1, { color: INK.text, font: roomy ? FONT : TINY });
      });
    },
    [points, mode, price]
  );

  const missedShare = 1 - exact / FIRST_BEST;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`${LABEL[mode]}: expected gains ${dollars(exact, 2)} out of ${dollars(FIRST_BEST, 2)}`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollars(exact, 2)} label="expected gains per meeting (exact)" tone="emerald" />
          <DemoStat value={points.length ? dollars(sim.gains, 2) : '—'} label={`simulated, ${points.length} meetings`} />
          <DemoStat value={`${Math.round(missedShare * 100)}%`} label="of the possible gains lost" alarming={missedShare > 0.2} />
          <DemoStat value={mode === 'vcg' && points.length ? dollars(sim.deficit, 2) : '—'} label="VCG subsidy per meeting" alarming={mode === 'vcg' && points.length > 0} />
        </div>
        <DemoCallout>
          {mode === 'vcg' ? (
            <>
              VCG trades on the whole green triangle and both sides report truthfully: the buyer pays the seller’s cost, the seller
              receives the buyer’s value. The gap, v − c on every trade, must come from outside: an average subsidy of $16.67, exactly
              the gains from trade. Efficient, truthful and voluntary, but not budget balanced.
            </>
          ) : mode === 'first-best' ? (
            <>
              Trading whenever the buyer values the good above its cost would capture all $16.67 of expected gains. But nobody can see v
              or c. Myerson and Satterthwaite proved that no mechanism that both sides join voluntarily, where truth-telling is
              optimal and no money comes from outside, achieves this.
            </>
          ) : mode === 'double-auction' ? (
            <>
              In the split-the-difference double auction, the seller asks 2c/3 + 1/4 and the buyer bids 2v/3 + 1/12. They trade only
              when v exceeds c by a quarter: the rose sliver is gains lost to strategic haggling. This captures 9/64 of the $100 scale, $14.06, the most any
              balanced, voluntary mechanism can, and still loses {Math.round(missedShare * 100)}%.
            </>
          ) : (
            <>
              A posted price of {dollars(price)} trades when c ≤ p ≤ v: honest and simple, but it captures{' '}
              {dollars(exact, 2)} of $16.67. The best posted price, $50, earns $12.50, less than the double auction’s $14.06.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Mechanism" value={mode} onValueChange={setMode} options={(Object.keys(LABEL) as Mode[]).map((m) => ({ value: m, label: LABEL[m] }))} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-48 flex-1" label="Posted price" value={price} displayValue={dollars(price)} min={0} max={1} step={0.01} onValueChange={setPrice} disabled={mode !== 'posted-price'} />
          <ActionButton primary onClick={() => setCount((c) => Math.min(4000, c + 200))}>
            Add 200 meetings
          </ActionButton>
          <ActionButton
            onClick={() => {
              setCount(0);
              setSeed((s) => s + 1);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <DemoNote>
          Costs and values are independent and uniform from $0 to $100. Green dots trade, rose dots would have gained from trade
          but did not, grey dots should not trade. Gains are averages per meeting; the most possible is 1/6 of the scale, $16.67.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
