'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { addressOf } from '@/lib/codes/hamming';
import { countWins, hatGuesses, hatsWin, type Guess } from '@/lib/codes/puzzles';
import { makeRng, randomBits } from '@/lib/codes/random';
import { Board, Caption, Key, WRAP_STAT, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

type Plan = 'one' | 'hamming';
const PLANS: Record<Plan, (hats: number[]) => Guess[]> = {
  // Player 1 always says "blue"; the others pass.
  one: (hats) => hats.map((_, i) => (i === 0 ? 0 : null)),
  hamming: (hats) => hatGuesses(hats),
};
const COLOUR = [INK.data, INK.check];
const NAME = ['blue', 'gold'];

/** Guess your own hat, or pass: the best plan for seven players is a Hamming code. */
export function SevenHats() {
  const [n, setN] = useState<3 | 7>(7);
  const [plan, setPlan] = useState<Plan>('hamming');
  const [hats, setHats] = useState<number[]>([1, 0, 0, 1, 1, 0, 1]);
  const [tally, setTally] = useState({ seed: 1, played: 0, won: 0 });
  const guesses = PLANS[plan](hats);
  const won = hatsWin(hats, guesses);
  const all = useMemo(() => countWins(n, PLANS[plan]), [n, plan]);
  const codeword = addressOf(hats) === 0;
  const speaking = guesses.filter((g) => g !== null).length;
  const play = (rounds: number) => {
    const rng = makeRng(tally.seed);
    let last = hats;
    let good = 0;
    for (let i = 0; i < rounds; i++) {
      last = randomBits(n, rng);
      if (hatsWin(last, PLANS[plan](last))) good++;
    }
    setHats(last);
    setTally({ seed: tally.seed + 1, played: tally.played + rounds, won: tally.won + good });
  };
  const clear = () => setTally((t) => ({ seed: t.seed, played: 0, won: 0 }));

  return (
    <DemoFrame>
      <Board>
        <Caption>Each player sees every hat but their own. Press a hat to change its colour.</Caption>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 84px))` }}>
          {hats.map((h, i) => {
            const g = guesses[i];
            return (
              <button key={i} type="button" onClick={() => setHats(hats.map((x, j) => (j === i ? 1 - x : x)))} aria-label={`Player ${i + 1}: ${NAME[h]} hat, ${g === null ? 'passes' : `guesses ${NAME[g]}, ${g === h ? 'right' : 'wrong'}`}. Press to change the hat.`}
                className="rounded p-1 text-center focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: INK.panel }}>
                <svg viewBox="0 0 60 78" className="mx-auto block w-full max-w-16" aria-hidden="true">
                  <path d="M14 26 Q30 -6 46 26Z" fill={COLOUR[h]} />
                  <rect x={5} y={24} width={50} height={6} rx={3} fill={COLOUR[h]} />
                  <circle cx={30} cy={44} r={14} fill="rgba(226,232,240,0.8)" />
                  <text x={30} y={50} textAnchor="middle" fontSize={18} fontWeight={700} fill={INK.background}>{i + 1}</text>
                </svg>
                <span className="block text-xs font-semibold" style={{ color: g === null ? INK.dim : g === h ? INK.fixed : INK.hit }}>{g === null ? 'pass' : `“${NAME[g]}”`}</span>
              </button>
            );
          })}
        </div>
        <Key items={[[INK.data, 'blue hat'], [INK.check, 'gold hat'], [INK.fixed, 'right guess'], [INK.hit, 'wrong guess']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Players" value={n} onValueChange={(v) => { setN(v); setHats(v === 7 ? [1, 0, 0, 1, 1, 0, 1] : [1, 0, 0]); clear(); }} options={[{ value: 3, label: 'Three players' }, { value: 7, label: 'Seven players' }]} />
        <OptionGroup aria-label="Plan" value={plan} onValueChange={(v) => { setPlan(v); clear(); }} options={[{ value: 'one', label: 'Only player 1 guesses' }, { value: 'hamming', label: 'Hamming’s plan' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => play(1)}>New hats</ActionButton>
          <ActionButton onClick={() => play(100)}>Play 100 rounds</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat className={WRAP_STAT} value={`${all.wins} of ${all.total}`} label={`arrangements won: ${percent(all.wins / all.total)}`} tone="emerald" />
          <DemoStat className={WRAP_STAT} value={tally.played ? `${tally.won} of ${tally.played}` : '…'} label="won in your random rounds" />
        </div>
        <DemoCallout tone={won ? 'emerald' : 'rose'}>
          {plan === 'one'
            ? `One person guesses blindly, so the team wins half of the time. ${won ? 'This time they were lucky.' : 'Not this time.'} It is hard to see how seeing the other hats could help. Try the other plan.`
            : codeword
              ? `These hats happen to spell a Hamming codeword, and all ${n} players guess wrong together. That is the secret: the wrong guesses are all piled into these few arrangements, ${all.total - all.wins} out of ${all.total}.`
              : `${speaking === 1 ? `Only player ${guesses.findIndex((g) => g !== null) + 1} speaks` : `${plural(speaking, 'player')} speak`}, and rightly. That player saw that one colour would complete a codeword, and so named the other.`}
        </DemoCallout>
        <DemoNote>The team wins if at least one player guesses and nobody guesses wrong. Everyone answers at the same moment. Read blue as 0 and gold as 1. The first figure comes from trying every arrangement.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
