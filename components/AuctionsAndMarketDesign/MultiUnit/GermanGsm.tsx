'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { gsmAuction } from '@/lib/auctions-and-market-design/multi-unit';
import { INK } from '../shared/ink';
import { axes, fillLabel, line, niceTicks, xy } from '../Reserve/chart';

/**
 * A replay of Germany's October 1999 auction of ten GSM-1800 blocks.
 * Mannesmann (sky) opened at DM 18.18 million per MHz on blocks 1–5 and
 * DM 20 million on blocks 6–10. With a 10% minimum increment, 18.18 raised
 * once is 19.998 ≈ 20: an invitation to split the blocks. You decide what
 * T-Mobil (amber) does in round 2.
 */

type Choice = 'accept' | 'fight';

const CHOICES: { value: Choice; label: string }[] = [
  { value: 'accept', label: 'Take blocks 1–5 at 20 and stop' },
  { value: 'fight', label: 'Fight for all ten blocks' },
];

const HOLDER = { M: INK.rival, T: INK.you } as const;

export function GermanGsm() {
  const [choice, setChoice] = useState<Choice>('accept');
  const [valueM, setValueM] = useState(35);
  const [valueT, setValueT] = useState(32);
  const [shown, setShown] = useState(1);
  const [playing, setPlaying] = useState(false);
  const run = useMemo(() => gsmAuction(choice, valueM, valueT), [choice, valueM, valueT]);
  const total = run.rounds.length;
  const k = Math.min(shown, total);
  const round = run.rounds[k - 1];
  const done = k >= total;

  useEffect(() => {
    setShown(1);
    setPlaying(false);
  }, [choice, valueM, valueT]);

  const clock = useRef(0);
  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current > 0.7) {
      clock.current = 0;
      setShown((x) => Math.min(total, x + 1));
    }
  }, playing);

  useEffect(() => {
    if (done && playing) setPlaying(false);
  }, [done, playing]);

  const maxP = Math.max(25, valueM, valueT) * 1.1;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // the ten blocks
      const top = panel(ctx, { x: 8, y: 8, w: width - 16, h: 118 }, `Round ${round.round}: standing high bids, DM million per MHz`, { padLeft: 10, padBottom: 8 });
      const bw = top.w / 10;
      round.prices.forEach((p, b) => {
        const h = round.holders[b];
        const x = top.x + b * bw;
        ctx.fillStyle = h ? HOLDER[h] : INK.muted;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.roundRect(x + 3, top.y + 18, bw - 6, top.h - 40, 5);
        ctx.fill();
        ctx.globalAlpha = 1;
        fillLabel(ctx, p.toFixed(width < 500 ? 1 : 2), x + bw / 2, top.y + 18 + (top.h - 40) / 2, { color: INK.background, font: width < 500 ? TINY : FONT });
        drawScreenText(ctx, `${b + 1}`, x + bw / 2, top.y + 2, { color: INK.muted, align: 'center', font: TINY });
        drawScreenText(ctx, h === 'M' ? (width < 500 ? 'M' : 'Mann.') : h === 'T' ? (width < 500 ? 'T' : 'T-Mob.') : '', x + bw / 2, top.y + top.h - 18, { color: h ? HOLDER[h] : INK.muted, align: 'center', font: TINY });
      });
      // price path
      const b = panel(ctx, { x: 8, y: 134, w: width - 16, h: height - 142 }, 'Highest price on any block, round by round', { padLeft: 40, padBottom: 26 });
      const p = xy(b, 1, Math.max(4, total), 0, maxP);
      axes(ctx, p, niceTicks(1, Math.max(4, total), 6), niceTicks(0, maxP, 4), (v) => `${v}`, (v) => v.toFixed(0), { xLabel: 'round' });
      const hi = run.rounds.slice(0, k).map((r, i) => [i + 1, Math.max(...r.prices)] as [number, number]);
      const lo = run.rounds.slice(0, k).map((r, i) => [i + 1, Math.min(...r.prices)] as [number, number]);
      for (const [v, c, label] of [
        [valueM, HOLDER.M, 'Mannesmann’s value'],
        [valueT, HOLDER.T, 'T-Mobil’s value'],
      ] as const) {
        ctx.strokeStyle = c;
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.box.x, p.sy(v));
        ctx.lineTo(p.box.x + p.box.w, p.sy(v));
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, label, p.box.x + p.box.w - 4, p.sy(v) + (c === HOLDER.M && valueM > valueT ? -14 : 3), { color: c, align: 'right', font: TINY });
      }
      line(ctx, p, lo, INK.price, { width: 1.5, dash: [5, 3] });
      line(ctx, p, hi, INK.price, { width: 2.5 });
    },
    [round, run, k, total, maxP, valueM, valueT]
  );

  const held = round.holders.filter((h) => h === 'T').length;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 360 }} role="img" aria-label={`Round ${round.round} of the German GSM auction: T-Mobil holds ${held} of ten blocks.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${round.round}`} label="round" />
          <DemoStat value={done ? run.surplus.T.toFixed(1) : '—'} label="T-Mobil’s surplus, DM m per MHz" tone="amber" />
          <DemoStat value={done ? run.surplus.M.toFixed(1) : '—'} label="Mannesmann’s surplus" tone="cyan" />
        </div>
        <DemoCallout>
          {k === 1 ? (
            <>
              Mannesmann’s odd opening, 18.18 on blocks 1–5 and 20 on blocks 6–10, is a message. Raised by the minimum 10%, 18.18
              becomes 20. Choose what T-Mobil does, then press Play.
            </>
          ) : !done ? (
            <>Bidding continues: each firm raises the blocks the other holds by 10% while the price stays within its value.</>
          ) : choice === 'accept' ? (
            <>
              Over after two rounds, as in October 1999: five blocks each, all at about DM 20 million per MHz, and neither firm bid
              against the other again. With these values T-Mobil keeps a surplus of {run.surplus.T.toFixed(1)} and Mannesmann{' '}
              {run.surplus.M.toFixed(1)} (value minus price, summed over their blocks). Now try fighting.
            </>
          ) : (
            <>
              The fight took {total} rounds and pushed prices to about {Math.max(...round.prices).toFixed(1)}. T-Mobil ends with{' '}
              {held} block{held === 1 ? '' : 's'} and a surplus of {run.surplus.T.toFixed(1)}, against{' '}
              {gsmAuction('accept', valueM, valueT).surplus.T.toFixed(1)} from accepting the split. Tacit collusion paid both firms;
              the seller was the loser.
            </>
          )}
        </DemoCallout>
        <OptionGroup options={CHOICES} value={choice} onValueChange={setChoice} aria-label="T-Mobil’s strategy" />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Mannesmann’s value, DM million per MHz (hypothetical)" value={valueM} min={20} max={60} step={1} onValueChange={setValueM} tone="cyan" />
          <LabeledSlider label="T-Mobil’s value, DM million per MHz (hypothetical)" value={valueT} min={20} max={60} step={1} onValueChange={setValueT} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (done ? (setShown(1), setPlaying(true)) : setPlaying(!playing))}>
            {playing ? 'Pause' : done ? 'Replay' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setShown((s) => Math.min(total, s + 1))} disabled={done}>
            Next round
          </ActionButton>
          <ActionButton onClick={() => setShown(total)} disabled={done}>
            Skip to the end
          </ActionButton>
        </div>
        <DemoNote>
          The opening bids, the 10% increment and the two-round ending are historical (Klemperer 2002). The firms’ true values were
          never published, so the sliders are assumptions, and the blocks are treated as equal in size. In the fight each firm bids
          the minimum increment on every block the other holds while the new price is within its value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
