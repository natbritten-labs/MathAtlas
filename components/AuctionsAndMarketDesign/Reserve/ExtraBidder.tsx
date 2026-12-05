'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { distribution, optimalReserve, revenueWithReserve, sampleReserveAuction, type ValueDistribution } from '@/lib/auctions-and-market-design/optimal';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { axes, legend, niceTicks, xy } from './chart';

/**
 * Bulow and Klemperer's comparison: for each number of bidders n, the amber
 * bar is the best auction a seller can design for n bidders (Myerson's
 * reserve), the sky bar a plain second-price auction with one more bidder
 * and no reserve at all. The sky bar always wins.
 */

const DISTS: { value: ValueDistribution; label: string }[] = [
  { value: 'uniform', label: 'Uniform values' },
  { value: 'exponential', label: 'Mostly low values' },
  { value: 'high', label: 'Mostly high values' },
];

const MAX_N = 8;

export function ExtraBidder() {
  const [kind, setKind] = useState<ValueDistribution>('uniform');
  const [n, setN] = useState(1);
  const [race, setRace] = useState<{ key: string; optimal: number; extra: number; trials: number } | null>(null);
  const d = useMemo(() => distribution(kind), [kind]);
  const rStar = useMemo(() => optimalReserve(d), [d]);
  const bars = useMemo(
    () => Array.from({ length: MAX_N }, (_, i) => ({ n: i + 1, optimal: revenueWithReserve(d, i + 1, rStar), extra: revenueWithReserve(d, i + 2, 0) })),
    [d, rStar]
  );
  const key = `${kind}-${n}`;
  const raceHere = race && race.key === key ? race : null;

  function runRace() {
    const rand = mulberry32(n * 31 + kind.length);
    const trials = 5000;
    let a = 0;
    let b = 0;
    for (let t = 0; t < trials; t++) {
      a += sampleReserveAuction(rand, d, n, rStar).price;
      b += sampleReserveAuction(rand, d, n + 1, 0).price;
    }
    setRace({ key, optimal: a / trials, extra: b / trials, trials });
  }

  const cur = bars[n - 1];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Expected revenue', { padLeft: 46, padBottom: 32 });
      const yMax = Math.max(0.2, Math.ceil(Math.max(...bars.map((x) => x.extra)) * 10 + 0.5) / 10);
      const p = xy({ x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 }, 0.5, MAX_N + 0.5, 0, yMax);
      axes(ctx, p, [], niceTicks(0, yMax, 4), () => '', (v) => dollars(v));
      legend(ctx, b.x, b.y, b.w, [
        [INK.you, 'optimal auction, n bidders'],
        [INK.rival, 'plain auction, n + 1 bidders'],
      ]);
      const slot = p.box.w / MAX_N;
      const bw = Math.min(22, slot * 0.36);
      bars.forEach((bar) => {
        const cx = p.sx(bar.n);
        const hi = bar.n === n;
        ctx.globalAlpha = hi ? 1 : 0.55;
        ctx.fillStyle = INK.you;
        ctx.fillRect(cx - bw - 1, p.sy(bar.optimal), bw, p.sy(0) - p.sy(bar.optimal));
        ctx.fillStyle = INK.rival;
        ctx.fillRect(cx + 1, p.sy(bar.extra), bw, p.sy(0) - p.sy(bar.extra));
        ctx.globalAlpha = 1;
        drawScreenText(ctx, `n=${bar.n}`, cx, p.box.y + p.box.h + 4, { color: hi ? INK.text : INK.muted, align: 'center', font: TINY });
      });
      if (raceHere) {
        const cx = p.sx(n);
        for (const [v, x] of [
          [raceHere.optimal, cx - bw / 2 - 1],
          [raceHere.extra, cx + bw / 2 + 1],
        ] as const) {
          ctx.strokeStyle = INK.value;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x - bw / 2 - 2, p.sy(v));
          ctx.lineTo(x + bw / 2 + 2, p.sy(v));
          ctx.stroke();
        }
      }
    },
    [bars, n, raceHere]
  );

  const margin = cur.extra - cur.optimal;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`With ${n} bidders the optimal auction earns ${dollars(cur.optimal, 1)}; a plain auction with ${n + 1} earns ${dollars(cur.extra, 1)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={dollars(cur.optimal, 1)} label={`best design, ${n} bidder${n > 1 ? 's' : ''}`} tone="amber" />
          <DemoStat value={dollars(cur.extra, 1)} label={`no design, ${n + 1} bidders`} tone="cyan" />
          <DemoStat value={dollars(margin, 1)} label="the extra bidder’s edge" tone="emerald" />
        </div>
        <DemoCallout>
          {raceHere ? (
            <>
              In {raceHere.trials.toLocaleString('en-US')} simulated auctions the optimal design with {n} bidder{n > 1 ? 's' : ''} earned{' '}
              {dollars(raceHere.optimal, 1)} and the plain auction with {n + 1} earned {dollars(raceHere.extra, 1)} (white ticks).
              Recruiting one more bidder beats any amount of cleverness with a reserve.
            </>
          ) : n === 1 ? (
            <>
              With one bidder the best a seller can do is post a take-it-or-leave-it price of {dollars(rStar)}, earning{' '}
              {dollars(cur.optimal, 1)}. Two bidders in an ordinary auction earn {dollars(cur.extra, 1)}. Slide n up: the gap
              narrows but never closes.
            </>
          ) : (
            <>
              With {n} bidders the reserve adds less and less, because the second-highest value is rarely below it. The plain
              auction with one more bidder still earns {dollars(margin, 2)} more. Press Race to check by simulation.
            </>
          )}
        </DemoCallout>
        <OptionGroup options={DISTS} value={kind} onValueChange={setKind} aria-label="Distribution of values" />
        <LabeledSlider label="Bidders in the designed auction (n)" value={n} min={1} max={MAX_N} step={1} onValueChange={setN} />
        <ActionButton primary onClick={runRace}>
          Race 5,000 auctions each way
        </ActionButton>
        <DemoNote>
          Exact revenues are integrals of the winner’s virtual value; the race simulates them with the same seeded draws each time.
          The theorem (Bulow &amp; Klemperer 1996) needs “regular” values, whose virtual value rises with value, as all three
          distributions here do.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
