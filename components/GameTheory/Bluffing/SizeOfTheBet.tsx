'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { lastBet, lastBetAnswer } from '@/lib/game-theory/unfold';
import { Axes, Board, Key, PixelSvg, linear, percent, plain, signed } from '../shared/Kit';
import { INK } from '../shared/palette';

const POT = 10;

/** One last bet: how the size of a bet fixes how often it should be a bluff and how often it should be called. */
export function SizeOfTheBet() {
  const [bet, setBet] = useState(10);
  const [strong, setStrong] = useState(40);
  const [bluff, setBluff] = useState(10);
  const s = strong / 100;
  const answer = lastBetAnswer(POT, bet, s);
  const b = bluff / 100;
  const callGain = lastBet(POT, bet, s, b, 1).caller - lastBet(POT, bet, s, b, 0).caller;
  const share = ((1 - s) * b) / ((1 - s) * b + s);
  const even = Math.abs(callGain) < 0.06;
  const worth = lastBet(POT, bet, s, b, callGain > 0 ? 1 : 0).bettor;
  const top = lastBet(POT, bet, s, answer.bluff, answer.call).bettor;
  const alwaysBet = answer.call === 0;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={250} label={`Bluffing ${bluff}% of losing hands, the bettor wins ${plain(worth)} of ${POT} on average against the best reply.`}>
          {(w, h) => {
            const box = { left: 34, right: w - 14, top: 26, bottom: h - 34 };
            const x = linear(0, 1, box.left, box.right);
            const ends = [0, 1].flatMap((c) => [0, 1].map((u) => lastBet(POT, bet, s, u, c).bettor));
            const lo = Math.min(0, ...ends);
            const hi = Math.max(POT, ...ends);
            const y = linear(lo, hi, box.bottom, box.top);
            const line = (c: number) => `M${x(0)},${y(lastBet(POT, bet, s, 0, c).bettor)}L${x(1)},${y(lastBet(POT, bet, s, 1, c).bettor)}`;
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 0.5, 1]} yTicks={[lo, 0, POT, hi].filter((v, i, l) => l.indexOf(v) === i)} xLabel="how often a losing hand bluffs" yLabel="bettor’s average share of the pot" formatX={(v) => `${v * 100}%`} formatY={(v) => plain(v, 0)} />
                <path d={line(1)} stroke={INK.other} strokeWidth={2.5} />
                <path d={line(0)} stroke={INK.third} strokeWidth={2.5} />
                <circle cx={x(answer.bluff)} cy={y(top)} r={7} fill={INK.solved} />
                <line x1={x(b)} x2={x(b)} y1={box.top} y2={box.bottom} stroke={INK.text} strokeDasharray="3 3" />
                <circle cx={x(b)} cy={y(worth)} r={8} fill="none" stroke={INK.text} strokeWidth={3} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.other, 'if the other player always calls'], [INK.third, 'if they always fold'], [INK.text, 'ring: what is left after their better answer'], [INK.solved, 'the bluffing rate they cannot punish']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label={`Bet, into a pot of ${POT}`} value={bet} min={1} max={30} onValueChange={setBet} />
          <LabeledSlider label="Bettor holds the winning hand" value={strong} displayValue={`${strong}%`} min={5} max={90} onValueChange={setStrong} />
          <LabeledSlider label="A losing hand bluffs" value={bluff} displayValue={`${bluff}%`} min={0} max={100} onValueChange={setBluff} />
        </div>
        <ActionButton onClick={() => setBluff(Math.round(100 * answer.bluff))}>Use the equilibrium rate</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(answer.share)} label={alwaysBet ? 'of bets are bluffs when every hand bets' : 'of bets should be bluffs at this size'} tone="amber" />
          <DemoStat value={percent(answer.call)} label="of bets should be called" tone="orange" />
        </div>
        <DemoCallout tone={even ? 'amber' : 'rose'}>
          {alwaysBet
            ? 'Winning hands are now so common that the bettor can bet with everything. A call would still lose on average, so the other player always folds and the bettor takes the whole pot.'
            : even
              ? 'Calling and folding now come to about the same for the other player. That is what the right amount of bluffing does.'
              : callGain > 0
                ? `Now ${percent(share)} of your bets are bluffs, more than ${percent(answer.share)}. Calling wins the other player ${signed(callGain)} a hand compared with folding.`
                : `Now only ${percent(share)} of your bets are bluffs, less than ${percent(answer.share)}. The other player folds every time and your winning hands are never paid.`}
        </DemoCallout>
        <DemoNote>The bettor knows whether their hand wins, and the other player holds something that beats only a bluff. Doubling the bet makes bluffs more common and calls rarer: the caller needs to be right once in every {plain((POT + 2 * bet) / bet, 1)} calls to break even.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
