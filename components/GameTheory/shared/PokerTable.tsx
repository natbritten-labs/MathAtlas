'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoStat } from '@/components/shared/DemoControls';
import { makeRng, type Rng } from '@/lib/codes/random';
import { act, startHand, worths, type Hand } from '@/lib/game-theory/coach';
import type { Policy, PokerRules } from '@/lib/game-theory/poker';
import { Board, Caption, Tile, plain, signed } from './Kit';
import { INK } from './palette';

const CARD = { J: ['J', '#a78bfa'], Q: ['Q', '#38bdf8'], K: ['K', '#fde047'] } as Record<string, [string, string]>;

function Card({ rank, label }: { rank: string | null; label: string }) {
  const [face, colour] = rank ? CARD[rank] : ['?', INK.dim];
  return (
    <div className="text-center">
      <div role="img" className="mx-auto flex h-16 w-12 items-center justify-center rounded-md text-2xl font-bold" style={{ background: INK.panel, border: `2px solid ${colour}`, color: colour }} aria-label={`${label}: ${rank ?? 'face down'}`}>{face}</div>
      <div className="mt-1 text-[11px]" style={{ color: INK.dim }}>{label}</div>
    </div>
  );
}

/** Play against a strategy that has been worked out in advance. The seats swap every hand. */
export function PokerTable({ rules, policy, seed, note }: { rules: PokerRules; policy: Policy; seed: number; note: (hands: number) => React.ReactNode }) {
  const rng = useRef<Rng>(makeRng(seed));
  const [hand, setHand] = useState<Hand>(() => startHand(rules, policy, 0, rng.current));
  // The strategy in force when the hand was dealt, so that a change of opponent waits for the next hand.
  const [against, setAgainst] = useState(policy);
  const [past, setPast] = useState<{ hands: number; chips: number; given: number; slips: number }>({ hands: 0, chips: 0, given: 0, slips: 0 });
  const [advice, setAdvice] = useState(false);
  const { node } = hand;
  const mine = rules.ranks[hand.cards.mine];
  const chips = node.kind === 'deal' ? ([0, 0] as const) : node.chips;
  const dealt = hand.steps.some((s) => s.who === 'board');
  const shown = hand.result !== null && node.kind === 'showdown';
  const each = node.kind === 'act' && hand.result === null ? worths(rules, against, node, hand.cards.mine) : null;

  const choose = (a: number) => {
    const next = act(rules, against, hand, a, rng.current);
    setHand(next);
    setAdvice(false);
    if (next.result !== null) {
      const given = next.lost.reduce((s, l) => s + l.cost, 0);
      setPast({ hands: past.hands + 1, chips: past.chips + next.result, given: past.given + given, slips: past.slips + next.lost.filter((l) => l.cost > 0.005).length });
    }
  };
  const again = () => {
    setAgainst(policy);
    setHand(startHand(rules, policy, (1 - hand.seat) as 0 | 1, rng.current));
    setAdvice(false);
  };
  const worst = [...hand.lost].sort((a, b) => b.cost - a.cost)[0];

  return (
    <>
      <Board>
        <div className="flex items-start justify-center gap-6">
          <Card rank={mine} label="your card" />
          {rules.bets.length > 1 && <Card rank={dealt ? rules.ranks[hand.cards.board] : null} label="shared card" />}
          <Card rank={shown ? rules.ranks[hand.cards.theirs] : null} label="solver’s card" />
        </div>
        <Caption>
          You act {hand.seat === 0 ? 'first' : 'second'}. In the middle: {plain(chips[hand.seat])} from you, {plain(chips[1 - hand.seat])} from the solver.
        </Caption>
        <div className="flex min-h-7 flex-wrap gap-1.5 text-xs" aria-live="polite">
          {hand.steps.map((s, i) => <span key={i} className="rounded px-2 py-1" style={{ background: INK.panel, color: s.who === 'you' ? INK.you : s.who === 'solver' ? INK.other : INK.solved }}>{s.who === 'you' ? `you ${s.text}` : s.who === 'solver' ? `solver ${s.text}` : s.text}</span>)}
        </div>
      </Board>
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap gap-2">
          {node.kind === 'act' && hand.result === null
            ? node.actions.map((a, i) => <Tile key={a} colour={INK.you} className="bg-slate-900" onClick={() => choose(i)}>{a}</Tile>)
            : <ActionButton primary onClick={again}>Deal the next hand</ActionButton>}
          {each && <ActionButton onClick={() => setAdvice(!advice)}>{advice ? 'Hide' : 'Show'} what each choice is worth</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={past.hands} label="hands finished" />
          <DemoStat value={signed(past.chips)} label="chips won or lost" />
          <DemoStat value={plain(past.given, 2)} label="chips given up by your choices, on average" tone="rose" />
        </div>
        <DemoCallout tone={hand.result === null ? undefined : worst && worst.cost > 0.005 ? 'rose' : 'emerald'}>
          {hand.result === null
            ? advice && each && node.kind === 'act'
              ? `On average, with best play afterwards: ${node.actions.map((a, i) => `${a} ${signed(each[i])}`).join(', ')}. Often two choices come out level.`
              : 'Your move. The solver knows its own card and the betting, nothing else.'
            : `${hand.result > 0 ? `You win ${hand.result}` : hand.result < 0 ? `You lose ${-hand.result}` : 'The hand is split'}. ${worst && worst.cost > 0.005 ? `Your choice to ${worst.action} gave up ${plain(worst.cost, 2)} on average; ${worst.best} was better, whatever happened this time.` : hand.lost.length ? 'No choice of yours gave anything up, whatever the result.' : 'You had no choice to make this time.'}`}{' '}
          {past.hands > 0 && note(past.hands)}
        </DemoCallout>
        {past.hands > 0 && past.slips > 0 && <p className="text-xs text-muted-foreground">Choices that gave something up: {past.slips} so far.</p>}
      </div>
    </>
  );
}
