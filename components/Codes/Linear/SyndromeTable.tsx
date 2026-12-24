'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bitsOf, cosetLeaders, fromBits, popcount, syndromeOf } from '@/lib/codes/linear';
import { Board, Cells, Ink, Key, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = 6;
// First message bit is in checks 1 and 2, second in 1 and 3, third in 2 and 3; the last three bits are the checks.
const CHECKS = ['110100', '101010', '011001'].map((r) => fromBits(Array.from(r, Number)));
const ROWS = ['100110', '010101', '001011'].map((r) => fromBits(Array.from(r, Number)));
const NOISE = 0.05;
const show = (s: number) => bitsOf(s, 3).join('');
const word = (v: number) => bitsOf(v, N).join('');

/** Fill in the decoder's lookup table by making damage and seeing which checks fail. */
export function SyndromeTable() {
  const [message, setMessage] = useState(5);
  const [damage, setDamage] = useState(0b000010);
  const [table, setTable] = useState<Record<number, number>>({ 0: 0 });
  const [trial, setTrial] = useState<{ sent: number; got: number } | null>(null);
  const leaders = useMemo(() => cosetLeaders(CHECKS, N), []);
  const sent = ROWS.reduce((w, r, i) => ((message >> i) & 1 ? w ^ r : w), 0);
  const got = sent ^ damage;
  const syndrome = syndromeOf(CHECKS, got);
  const known = table[syndrome];
  const filled = Object.keys(table).length;
  const better = known === undefined || popcount(damage) < popcount(known);
  const success = Object.values(table).reduce((sum, e) => sum + NOISE ** popcount(e) * (1 - NOISE) ** (N - popcount(e)), 0);
  const optimum = leaders.reduce((sum, e) => sum + NOISE ** popcount(e) * (1 - NOISE) ** (N - popcount(e)), 0);
  const repaired = known === undefined ? null : got ^ known;

  const surprise = () => {
    // Step through every message and single or double flip in a fixed scrambled order.
    const next = ((trial ? trial.sent * 64 + trial.got : 0) * 29 + 17) % 512;
    setTrial({ sent: next >> 6, got: next & 63 });
    setMessage(next >> 6);
    const e = next & 63;
    setDamage(popcount(e) <= 2 ? e : 1 << (next % N));
  };

  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <div>
              <p className="mb-1 text-xs" style={{ color: INK.dim }}>Codeword {word(sent)} arrives as below. Press bits to damage them.</p>
              <Cells
                label="Received word" size={38}
                cells={bitsOf(got, N).map((b, i) => ({ text: b, colour: i < 3 ? INK.data : INK.check, fill: (damage >> i) & 1 ? INK.hit : undefined, below: i < 3 ? 'ABC'[i] : ['A+B', 'A+C', 'B+C'][i - 3], label: `Place ${i + 1}: ${b}${(damage >> i) & 1 ? ', flipped' : ''}. Press to flip.` }))}
                onPick={(i) => setDamage((e) => e ^ (1 << i))}
              />
            </div>
            <div className="font-mono text-sm">
              {CHECKS.map((h, j) => {
                const fails = (syndrome >> j) & 1;
                return <p key={j}>{bitsOf(h, N).map((b, i) => (b ? bitsOf(got, N)[i] : null)).filter((b) => b !== null).join(' + ')} = <Ink c={fails ? INK.hit : INK.fixed}>{fails}</Ink></p>;
              })}
              <p>syndrome <Ink c={INK.picked}>{show(syndrome)}</Ink></p>
            </div>
          </div>
          <div>
            <p className="mb-1 text-xs" style={{ color: INK.dim }}>Your table: syndrome, then the damage to blame</p>
            <div className="w-fit font-mono text-sm">
              {leaders.map((_, s) => (
                <p key={s} className="rounded px-2" style={s === syndrome ? { background: 'rgba(253,224,71,0.16)' } : undefined}>
                  <Ink c={s === syndrome ? INK.picked : INK.text}>{show(s)}</Ink> →{' '}
                  {table[s] === undefined ? <Ink c={INK.dim}>not known yet</Ink> : <Ink c={popcount(table[s]) > popcount(leaders[s]) ? INK.fooled : INK.fixed}>{word(table[s])}</Ink>}
                </p>
              ))}
            </div>
          </div>
        </div>
        <Key items={[[INK.data, 'message'], [INK.check, 'check'], [INK.hit, 'flipped, or a check that fails'], [INK.fixed, 'the lightest damage with that syndrome'], [INK.fooled, 'lighter damage exists']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!better} onClick={() => setTable((t) => ({ ...t, [syndrome]: damage }))}>Write this damage in the table</ActionButton>
          <ActionButton onClick={() => setMessage((m) => (m + 3) % 8)}>Same damage, other message</ActionButton>
          <ActionButton onClick={surprise}>Surprise me</ActionButton>
          <ActionButton onClick={() => setTable(Object.fromEntries(leaders.map((e, s) => [s, e])))}>Fill in the best table</ActionButton>
          <ActionButton onClick={() => setTable({ 0: 0 })}>Empty it</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${filled} of 8`} label="syndromes explained" />
          <DemoStat value={percent(success)} label="words your table gets right, at 5% flips" tone={filled === 8 ? 'emerald' : 'amber'} />
          <DemoStat value={percent(optimum)} label="the best any table can do" />
        </div>
        <DemoCallout tone={repaired === null ? 'amber' : repaired === sent ? 'emerald' : 'rose'}>
          {repaired === null
            ? `Syndrome ${show(syndrome)} is new to your table. ${damage ? `You know that ${plural(popcount(damage), 'flip')} caused it, so write it down.` : ''}`
            : repaired === sent
              ? damage === 0
                ? 'No damage and no failed check. Press a bit to flip it, then write down what the checks say.'
                : `Your table blames ${word(known)}, undoes it, and recovers ${word(sent)}. Try the same damage on another message: the syndrome does not change.`
              : damage === 0
                ? `The word is undamaged, but your table blames ${word(known)}. Replace that entry.`
                : `Your table blames ${word(known)}, but the real damage was ${word(damage)}. Both give syndrome ${show(syndrome)}, so no decoder could tell them apart. ${popcount(damage) < popcount(known) ? 'Yours is the lighter, so it is the better entry: write it down.' : popcount(damage) === popcount(known) ? 'They are equally light, so either is as good a bet.' : 'The lighter one is the better bet.'}`}
        </DemoCallout>
        <DemoNote>There are 64 kinds of damage and only 8 syndromes, so each syndrome has 8 explanations. When flips are rare the one with fewest flips is the most likely.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
