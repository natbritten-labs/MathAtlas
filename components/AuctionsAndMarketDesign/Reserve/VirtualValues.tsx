'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { asymmetricMyerson, compareAsymmetric } from '@/lib/auctions-and-market-design/optimal';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { axes, dot, legend, line, xy } from './chart';

/**
 * Myerson's optimal auction with two unequal bidders. A local buyer's value
 * is uniform on [$0, $100]; a big buyer's on [$0, ω × $100]. Their virtual
 * values 2v − 100 and 2v − 100ω are drawn as lines; the item goes to the
 * higher virtual value if it is positive. Draw pairs of values and watch it
 * sometimes go to the bidder who values it less.
 */

interface PairDraw {
  v: [number, number];
  myerson: { winner: number; price: number };
}

export function VirtualValues() {
  const [omega, setOmega] = useState(2);
  const [seed, setSeed] = useState(3);
  const [draw, setDraw] = useState<PairDraw | null>(null);
  const omegas: [number, number] = [1, omega];

  const stats = useMemo(() => compareAsymmetric(mulberry32(17), [1, omega], 40000), [omega]);

  function newPair() {
    const rand = mulberry32(seed * 104729 + 13);
    const v: [number, number] = [rand(), rand() * omega];
    setDraw({ v, myerson: asymmetricMyerson(v, omegas) });
    setSeed((s) => s + 1);
  }

  // forget the old pair when ω changes
  const shown = draw && draw.v[1] <= omega ? { ...draw, myerson: asymmetricMyerson(draw.v, omegas) } : null;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Virtual value φ(v) = v − (1 − F(v)) / f(v)', { padLeft: 46, padBottom: 32 });
      const top = Math.max(1, omega);
      const p = xy({ x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 }, 0, top, -top, top);
      const step = width < 500 || top > 2 ? 1 : 0.5;
      const xs = Array.from({ length: Math.floor(top / step + 1e-9) + 1 }, (_, i) => i * step);
      const ys = Array.from({ length: 2 * Math.floor(top + 1e-9) + 1 }, (_, i) => i - Math.floor(top + 1e-9));
      axes(ctx, p, xs, ys, (v) => dollars(v), (v) => dollars(v), { xLabel: 'value' });
      legend(ctx, b.x, b.y, b.w, [
        [INK.rival, 'local buyer, values $0–$100'],
        [INK.supply, `big buyer, values $0–${dollars(omega)}`],
      ]);
      // zero line
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.box.x, p.sy(0));
      ctx.lineTo(p.box.x + p.box.w, p.sy(0));
      ctx.stroke();
      drawScreenText(ctx, 'below zero: never sell', p.box.x + p.box.w - 4, p.sy(0) + 4, { color: INK.muted, align: 'right', font: TINY });
      line(ctx, p, [[0, -1], [1, 1]], INK.rival, { width: 2.25 });
      line(ctx, p, [[0, -omega], [omega, omega]], INK.supply, { width: 2.25 });
      if (shown) {
        const colors = [INK.rival, INK.supply];
        shown.v.forEach((v, i) => {
          const phi = 2 * v - omegas[i];
          const x = p.sx(v);
          ctx.strokeStyle = colors[i];
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(x, p.sy(0));
          ctx.lineTo(x, p.sy(phi));
          ctx.stroke();
          ctx.setLineDash([]);
          dot(ctx, x, p.sy(phi), 6, colors[i], shown.myerson.winner === i ? INK.good : INK.background);
          drawScreenText(ctx, `${dollars(v)} → φ ${dollars(phi)}`, x + (v > top * 0.65 ? -8 : 8), p.sy(phi) + (i === 0 ? -16 : 4), {
            color: colors[i],
            align: v > top * 0.65 ? 'right' : 'left',
            font: TINY,
          });
        });
      }
    },
    [omega, shown]
  );

  let story: ReactNode;
  if (!shown) {
    story = (
      <>
        Press Draw values. The item goes to the higher virtual value, not the higher value. With the big buyer’s values stretched to{' '}
        {dollars(omega)}, her orange line sits lower: she is handicapped, and needs a higher value than the local buyer to win.
      </>
    );
  } else if (shown.myerson.winner < 0) {
    story = <>Both virtual values are negative, so Myerson’s auction keeps the item, even though both buyers value it above zero.</>;
  } else {
    const w = shown.myerson.winner;
    const lower = shown.v[w] < shown.v[1 - w];
    story = lower ? (
      <>
        The {w === 0 ? 'local' : 'big'} buyer wins with a value of {dollars(shown.v[w])}, below the other’s {dollars(shown.v[1 - w])}.
        Efficiency is sacrificed on purpose: the threat of losing makes the big buyer pay more on the occasions she wins. Price{' '}
        {dollars(shown.myerson.price)}.
      </>
    ) : (
      <>
        The {w === 0 ? 'local' : 'big'} buyer has both the higher value and the higher virtual value, and pays{' '}
        {dollars(shown.myerson.price)}: the lowest value at which she would still have won.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 320 }} role="img" aria-label="Virtual value lines for a local and a big buyer, with the current pair of values marked." />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollars(stats.myerson, 1)} label="Myerson’s revenue" tone="amber" />
          <DemoStat value={dollars(stats.second, 1)} label="second-price revenue" />
          <DemoStat value={`${(stats.lostToLower * 100).toFixed(1)}%`} label="sold to the lower value" alarming={stats.lostToLower > 0.1} />
          <DemoStat value={`${(stats.unsold * 100).toFixed(1)}%`} label="kept unsold" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <LabeledSlider
          label="Big buyer’s highest possible value"
          value={omega}
          displayValue={dollars(omega)}
          min={1}
          max={3}
          step={0.05}
          onValueChange={setOmega}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={newPair}>
            Draw values
          </ActionButton>
        </div>
        <DemoNote>
          Values are uniform, so φ(v) = 2v − (top of the range). Statistics are from 40,000 simulated pairs. The second-price
          auction here has no reserve and always sells to the higher value; at $100 both buyers are alike, Myerson’s auction is a
          second-price auction with a $50 reserve, and nothing is sold to the lower value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
