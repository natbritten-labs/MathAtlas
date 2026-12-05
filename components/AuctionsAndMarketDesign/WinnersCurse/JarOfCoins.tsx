'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, panel } from '@/components/EmergentEconomies/shared/sim';
import { jarRound, jarTally, winnersCurseBias, type JarRound, type JarTally } from '@/lib/auctions-and-market-design/common-value';
import { histogram } from '@/lib/auctions-and-market-design/revenue';
import { mean, mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';
import { bars, dot, legend, vMark, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * A jar holding $80 in coins is auctioned to a room of bidders. Each
 * guesses its contents with an honest error of up to ±e, and bids the
 * guess. The guesses are right on average (sky histogram, centred on zero),
 * but the jar goes to the highest guess, and the winning guesses (amber)
 * overshoot by e(n−1)/(n+1) on average. Bazerman and Samuelson ran this
 * experiment with real jars in 1983.
 */

const HEIGHT = 330;
const JAR = 80;

export function JarOfCoins() {
  const [n, setN] = useState(8);
  const [e, setE] = useState(20);
  const [tally, setTally] = useState<JarTally>({ errors: [], winningErrors: [] });
  const [last, setLast] = useState<JarRound | null>(null);
  const randRef = useRef(mulberry32(1983));

  function run(jars: number) {
    const t: JarTally = { errors: tally.errors.slice(), winningErrors: tally.winningErrors.slice() };
    if (jars > 1) jarTally(randRef.current, n, e, jars - 1, t);
    const r = jarRound(randRef.current, n, 0, e);
    t.errors.push(...r.estimates);
    t.winningErrors.push(r.estimates[r.winner]);
    setLast(r);
    setTally(t);
  }

  function reset(nextN = n, nextE = e) {
    setTally({ errors: [], winningErrors: [] });
    setLast(null);
    randRef.current = mulberry32(1983 + nextN * 41 + nextE);
  }

  const bias = winnersCurseBias(n, e);
  const jars = tally.winningErrors.length;
  const meanErr = mean(tally.errors);
  const meanWin = mean(tally.winningErrors);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const lim = 45;
      // the latest jar: every guess on a line
      const tb = panel(ctx, { x: 8, y: 8, w: width - 16, h: 96 }, last ? 'The latest jar: each bidder’s guess' : 'Auction a jar to see the guesses', { padLeft: 14, padBottom: 20 });
      const ta: Axes = { b: tb, xlo: JAR - lim, xhi: JAR + lim, ylo: 0, yhi: 1 };
      xTicks(ctx, ta, [40, 60, 80, 100, 120], (v) => `$${v}`);
      vMark(ctx, ta, JAR, INK.value, last && width < 640 ? undefined : `true value $${JAR}`);
      if (last) {
        last.estimates.forEach((s, i) => dot(ctx, ta, JAR + s, 0.35, i === last.winner ? INK.you : INK.rival, i === last.winner ? 6 : 4));
        const w = JAR + last.estimates[last.winner];
        drawScreenText(ctx, `winner bids $${w.toFixed(0)} for $${JAR}, ${w > JAR ? `loses $${(w - JAR).toFixed(0)}` : `gains $${(JAR - w).toFixed(0)}`}`, tb.x + tb.w - 6, tb.y + 4, {
          color: w > JAR ? INK.bad : INK.good,
          align: 'right',
          font: FONT,
        });
      }
      // histograms of errors
      const hb = panel(ctx, { x: 8, y: 112, w: width - 16, h: height - 120 }, 'All guesses vs winning guesses, over every jar', { padLeft: 14, padBottom: 20 });
      const ha: Axes = { b: hb, xlo: JAR - lim, xhi: JAR + lim, ylo: 0, yhi: 1 };
      xTicks(ctx, ha, [40, 60, 80, 100, 120], (v) => `$${v}`);
      const bins = 45;
      const hAll = histogram(tally.errors.map((x) => x + JAR), JAR - lim, JAR + lim, bins).map((c) => c / Math.max(1, tally.errors.length));
      const hWin = histogram(tally.winningErrors.map((x) => x + JAR), JAR - lim, JAR + lim, bins).map((c) => c / Math.max(1, jars));
      const max = Math.max(1e-9, ...hAll, ...hWin) * 1.15;
      bars(ctx, ha, hAll, max, 'rgba(56, 189, 248, 0.45)');
      bars(ctx, ha, hWin, max, 'rgba(251, 191, 36, 0.55)');
      vMark(ctx, ha, JAR, INK.value, undefined);
      if (jars > 0) {
        vMark(ctx, ha, JAR + meanWin, INK.you, width < 640 ? undefined : `winners average $${(JAR + meanWin).toFixed(1)}`, { dash: [], align: 'left' });
        vMark(ctx, ha, JAR + bias, INK.bad, undefined, { dash: [2, 3] });
      }
      legend(ctx, hb.x + 8, hb.y + 4, [
        [INK.rival, 'every guess'],
        [INK.you, 'the winning guess'],
        [INK.bad, `predicted +$${bias.toFixed(1)}`],
      ], hb.w - 16);
    },
    [tally, last, n, e]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Jar of coins worth $${JAR}: winning guesses average $${(JAR + meanWin).toFixed(1)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={jars.toLocaleString('en-US')} label="jars auctioned" />
          <DemoStat value={jars ? `${meanErr >= 0 ? '+' : '−'}$${Math.abs(meanErr).toFixed(2)}` : '—'} label="average guess error" tone="cyan" />
          <DemoStat value={jars ? `${meanWin >= 0 ? '+' : '−'}$${Math.abs(meanWin).toFixed(2)}` : '—'} label="average winning guess error" alarming={jars > 0 && meanWin > 1} />
          <DemoStat value={`+$${bias.toFixed(2)}`} label="theory: e(n−1)/(n+1)" />
        </div>
        <DemoCallout>
          {jars === 0 ? (
            <>
              The jar holds ${JAR}. Each of {n} bidders makes an honest guess, off by up to ${e} either way, and bids it. Is anyone fooled? Auction a jar.
            </>
          ) : jars < 30 ? (
            <>Some winners lose, some gain. Auction 100 jars and look at the two histograms.</>
          ) : n === 1 ? (
            <>With a single bidder there is no curse: her guess is unbiased, and so is the winning one, because it is the same guess.</>
          ) : (
            <>
              The guesses as a whole are honest: the sky histogram is centred on ${JAR}, off by {meanErr >= 0 ? '+' : '−'}${Math.abs(meanErr).toFixed(2)} on average. But
              each winner is the one bidder in {n} who guessed highest, and winners overpaid by ${meanWin.toFixed(2)} a jar. More bidders or noisier guesses make it worse.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(1)}>
            Auction a jar
          </ActionButton>
          <ActionButton onClick={() => run(100)}>Auction 100</ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Bidders" value={n} min={1} max={20} step={1} onValueChange={(v) => { setN(v); reset(v, e); }} />
          <LabeledSlider label="How far off a guess can be" value={e} displayValue={`±$${e}`} min={0} max={40} step={1} onValueChange={(v) => { setE(v); reset(n, v); }} />
        </div>
        <DemoNote>
          Guesses are the true value plus an error uniform on [−e, e]. The expected highest of n such errors is e(n−1)/(n+1), which is how much the
          winning guess overshoots on average. In Bazerman and Samuelson’s classroom auctions (1983) every jar was worth $8.00 and the average estimate was only $5.13, yet the
          average winning bid was $10.01.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
