'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { HAND_CATEGORIES, HAND_COUNTS, TOTAL_HANDS, cardLabel, classifyHand, dealHand, isRed, type HandCategory } from '@/lib/probability/counting';
import { mulberry32 } from '@/lib/probability/random';
import { INK } from '../shared/palette';
import { int, oneIn, pct } from '../shared/format';

/**
 * Five-card poker hands: the exact count of each kind from counting arguments, and the share
 * among hands actually dealt from a shuffled deck.
 */

const blank = () => Object.fromEntries(HAND_CATEGORIES.map((c) => [c, 0])) as Record<HandCategory, number>;

export function PokerDemo() {
  const rng = useRef(mulberry32(52));
  const [hand, setHand] = useState<number[]>(() => dealHand(mulberry32(5)));
  const [tally, setTally] = useState(blank);
  const [dealt, setDealt] = useState(0);
  const kind = classifyHand(hand);

  const deal = (n: number) => {
    const t = { ...tally };
    let last = hand;
    for (let i = 0; i < n; i++) {
      last = dealHand(rng.current);
      t[classifyHand(last)]++;
    }
    setHand(last);
    setTally(t);
    setDealt((d) => d + n);
  };

  const rarestSeen = [...HAND_CATEGORIES].find((c) => tally[c] > 0);
  let callout = `This hand is ${/^[AEIOU]/.test(kind) ? 'an' : 'a'} ${kind.toLowerCase()}, which happens in ${int(HAND_COUNTS[kind])} of the ${int(TOTAL_HANDS)} possible hands: ${oneIn(HAND_COUNTS[kind] / TOTAL_HANDS)}.`;
  if (dealt >= 1000)
    callout += ` After ${int(dealt)} deals the shares match the counts for the common hands. ${
      rarestSeen ? `The rarest kind seen so far is ${rarestSeen.toLowerCase()}.` : ''
    } A straight flush needs about 65,000 deals on average.`;
  else callout += ' Deal more hands to compare the counts with the shares.';

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="flex justify-center gap-2" aria-label={`Hand: ${hand.map(cardLabel).join(' ')}`}>
          {hand.map((c) => (
            <span
              key={c}
              className="flex h-16 w-11 items-center justify-center rounded-md border bg-white font-mono text-lg font-bold sm:h-20 sm:w-14 sm:text-xl"
              style={{ color: isRed(c) ? '#dc2626' : '#111827' }}
            >
              {cardLabel(c)}
            </span>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="py-1 text-left font-normal">Hand</th>
                <th className="py-1 text-right font-normal">Ways</th>
                <th className="py-1 text-right font-normal">Probability</th>
                <th className="py-1 text-right font-normal">Dealt</th>
                <th className="py-1 text-right font-normal">Share</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {HAND_CATEGORIES.map((c) => (
                <tr key={c} style={{ color: c === kind ? INK.pick : INK.text }}>
                  <td className="py-0.5 text-left font-sans">{c}</td>
                  <td className="py-0.5 text-right">{int(HAND_COUNTS[c])}</td>
                  <td className="py-0.5 text-right" style={{ color: c === kind ? INK.pick : INK.exact }}>
                    {pct(HAND_COUNTS[c] / TOTAL_HANDS, 4)}
                  </td>
                  <td className="py-0.5 text-right">{int(tally[c])}</td>
                  <td className="py-0.5 text-right" style={{ color: c === kind ? INK.pick : INK.sim }}>
                    {dealt ? pct(tally[c] / dealt, 4) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => deal(1)}>
            Deal a hand
          </ActionButton>
          <ActionButton onClick={() => deal(1000)}>Deal 1,000</ActionButton>
          <ActionButton onClick={() => deal(100_000)}>Deal 100,000</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={int(dealt)} label="hands dealt" />
          <DemoStat value={int(TOTAL_HANDS)} label="possible hands, C(52, 5)" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Straight flushes include the four royal flushes; an ace can be high or low in a straight. The tests check every count by classifying all 2,598,960 hands.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
