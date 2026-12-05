'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, drawSegment, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { cn } from '@/lib/utils';
import {
  OLIGOPOLY_EXAMPLE,
  cartelCheat,
  cartelPayoff,
  cartelPayoffs,
  grimTriggerThreshold,
  rivalMove,
  type CartelMove,
  type RivalStrategy,
} from '@/lib/economics/firms-and-markets/oligopoly';
import { FIRM, SMALL_FONT, econView, money, num } from '../shared/chart';

/**
 * A two-firm cartel played round after round. Each round you either stick
 * to your quota (half the monopoly output) or cheat by producing more. The
 * payoff table is a prisoner's dilemma: cheating pays more whatever the
 * rival does, yet both cheating leaves both worse off than both
 * cooperating. Against a rival who retaliates, the gain from one round of
 * cheating is soon swamped by the rounds of punishment that follow.
 */

const HEIGHT = 260;

type Strategy = RivalStrategy | 'mystery';
const STRATEGIES: RivalStrategy[] = ['tit-for-tat', 'grim-trigger', 'always-cooperate', 'always-cheat'];
const STRATEGY_LABEL: Record<RivalStrategy, string> = {
  'tit-for-tat': 'Tit for tat',
  'grim-trigger': 'Grim trigger',
  'always-cooperate': 'Always cooperates',
  'always-cheat': 'Always cheats',
};

export function CartelGame() {
  const m = OLIGOPOLY_EXAMPLE;
  const payoffs = useMemo(() => cartelPayoffs(m), [m]);
  const threshold = grimTriggerThreshold(m);
  const [choice, setChoice] = useState<Strategy>('tit-for-tat');
  const [mystery, setMystery] = useState<RivalStrategy>('grim-trigger');
  const [mine, setMine] = useState<CartelMove[]>([]);
  const [theirs, setTheirs] = useState<CartelMove[]>([]);
  const [members, setMembers] = useState(2);

  const strategy: RivalStrategy = choice === 'mystery' ? mystery : choice;
  const myTotal = mine.reduce((s, mv, i) => s + cartelPayoff(m, mv, theirs[i]), 0);
  const theirTotal = mine.reduce((s, mv, i) => s + cartelPayoff(m, theirs[i], mv), 0);
  const last = mine.length - 1;
  const cheat = cartelCheat(m, members);

  const play = (move: CartelMove) => {
    const rival = rivalMove(strategy, mine);
    setMine((h) => [...h, move]);
    setTheirs((h) => [...h, rival]);
  };

  const reset = (next: Strategy = choice) => {
    setMine([]);
    setTheirs([]);
    if (next === 'mystery') setMystery(STRATEGIES[Math.floor(Math.random() * STRATEGIES.length)]);
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const rounds = Math.max(10, mine.length);
      const top = Math.max(8000, payoffs.temptation * rounds * 1.05);
      const view = econView(ctx, width, height, { xMax: rounds, yMax: top }, { xLabel: 'round', yLabel: 'total profit so far' });
      // benchmark: what steady cooperation would have earned
      drawSegment(ctx, view, 0, 0, rounds, payoffs.reward * rounds, { color: 'rgba(52, 211, 153, 0.4)', width: 1.25, dash: [5, 4] });
      drawScreenText(ctx, 'both always cooperate', view.sx(rounds) - 4, view.sy(payoffs.reward * rounds) + 4, { color: ECON.averageCost, align: 'right', font: SMALL_FONT });
      const line = (moves: CartelMove[], other: CartelMove[], color: string) => {
        let total = 0;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(view.sx(0), view.sy(0));
        moves.forEach((mv, i) => {
          total += cartelPayoff(m, mv, other[i]);
          ctx.lineTo(view.sx(i + 1), view.sy(total));
        });
        ctx.stroke();
        moves.forEach((mv, i) => {
          if (mv !== 'cheat') return;
          let t = 0;
          for (let j = 0; j <= i; j++) t += cartelPayoff(m, moves[j], other[j]);
          ctx.fillStyle = ECON.deadweightLossLine;
          ctx.beginPath();
          ctx.arc(view.sx(i + 1), view.sy(t), 3.5, 0, 2 * Math.PI);
          ctx.fill();
        });
      };
      line(theirs, mine, FIRM[1]);
      line(mine, theirs, FIRM[0]);
      drawScreenText(ctx, 'you', 10, 8, { color: FIRM[0], font: SMALL_FONT });
      drawScreenText(ctx, 'rival', 40, 8, { color: FIRM[1], font: SMALL_FONT });
      drawScreenText(ctx, 'red dots: rounds with cheating', 80, 8, { color: ECON.deadweightLossLine, font: SMALL_FONT });
    },
    [mine, theirs, payoffs]
  );

  const cell = (own: CartelMove, rival: CartelMove) => {
    const active = last >= 0 && mine[last] === own && theirs[last] === rival;
    return (
      <div
        className={cn(
          'rounded-md border p-2 text-center font-mono text-xs tabular-nums transition-colors',
          active ? 'border-primary bg-primary/15' : 'border-border',
        )}
      >
        <div style={{ color: FIRM[0] }}>you {money(cartelPayoff(m, own, rival))}</div>
        <div style={{ color: FIRM[1] }}>rival {money(cartelPayoff(m, rival, own))}</div>
      </div>
    );
  };

  let message: React.ReactNode;
  if (mine.length === 0) {
    message = <>You and one rival are the only two producers. You have agreed to split the monopoly output, {num(payoffs.quota)} units each. Each round, stick to the quota or cheat by producing {num(payoffs.cheatQuantity, 3)}.</>;
  } else if (mine[last] === 'cheat' && theirs[last] === 'cooperate') {
    message = <>You cheated while your rival kept the quota: {money(payoffs.temptation)} for you this round instead of {money(payoffs.reward)}. Your extra output cut the price for both of you, costing your rival {money(payoffs.reward - payoffs.sucker)}.</>;
  } else if (mine[last] === 'cheat' && theirs[last] === 'cheat') {
    message = <>You both produced more, so the price fell to the Cournot level and each of you earned {money(payoffs.punishment)}, less than the {money(payoffs.reward)} you would get by both sticking to the quota.</>;
  } else if (theirs[last] === 'cheat') {
    message = <>Your rival cheated on you: {money(payoffs.sucker)} for you, the worst outcome in the table.</>;
  } else {
    message = <>Both stuck to the quota: {money(payoffs.reward)} each, the monopoly profit split in two.</>;
  }

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-2 p-4">
          <div className="text-xs text-muted-foreground">Profit per round (you, rival)</div>
          <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-2 text-xs">
            <div />
            <div className="text-center" style={{ color: FIRM[1] }}>rival keeps quota</div>
            <div className="text-center" style={{ color: FIRM[1] }}>rival cheats</div>
            <div style={{ color: FIRM[0] }}>you keep quota</div>
            {cell('cooperate', 'cooperate')}
            {cell('cooperate', 'cheat')}
            <div style={{ color: FIRM[0] }}>you cheat</div>
            {cell('cheat', 'cooperate')}
            {cell('cheat', 'cheat')}
          </div>
          <div className="flex flex-wrap gap-1 pt-2" aria-label="History of moves">
            {mine.slice(-24).map((mv, i) => {
              const idx = Math.max(0, mine.length - 24) + i;
              return (
                <div key={idx} className="flex flex-col gap-0.5" title={`Round ${idx + 1}: you ${mv}, rival ${theirs[idx]}`}>
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: mv === 'cheat' ? ECON.deadweightLossLine : FIRM[0] }} />
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: theirs[idx] === 'cheat' ? ECON.deadweightLossLine : FIRM[1] }} />
                </div>
              );
            })}
          </div>
        </div>
        <canvas
          ref={canvasRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Cumulative profits after ${mine.length} rounds: you ${money(myTotal)}, rival ${money(theirTotal)}.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => play('cooperate')}>
            Stick to the quota
          </ActionButton>
          <ActionButton tone="rose" onClick={() => play('cheat')}>
            Cheat
          </ActionButton>
          <ActionButton onClick={() => reset()}>New game</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={mine.length} label="rounds played" />
          <DemoStat value={money(myTotal)} label="your total profit" tone="indigo" />
          <DemoStat value={money(theirTotal)} label="rival’s total profit" tone="fuchsia" />
          <DemoStat value={money(mine.length * payoffs.reward)} label="if both always kept the quota" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">Your rival’s strategy</div>
          <OptionGroup<Strategy>
            aria-label="Rival strategy"
            value={choice}
            onValueChange={(s) => {
              setChoice(s);
              reset(s);
            }}
            options={[
              ...STRATEGIES.map((s) => ({ value: s as Strategy, label: STRATEGY_LABEL[s] })),
              { value: 'mystery' as Strategy, label: 'Mystery' },
            ]}
          />
          {choice === 'mystery' && mine.length >= 8 && (
            <p className="mt-2 text-xs text-muted-foreground">The mystery rival was playing: {STRATEGY_LABEL[mystery]}.</p>
          )}
        </div>
        <div className="rounded-lg border p-3">
          <LabeledSlider label="Bigger cartels: number of members" value={members} min={2} max={10} step={1} onValueChange={setMembers} />
          <p className="mt-2 text-sm text-muted-foreground">
            With {members} members each quota is {num(cheat.quota, 3)} units, earning {money(cheat.quotaProfit)} a round. The most
            profitable one-off deviation, while everyone else keeps their quota, is to produce {num(cheat.cheatQuantity, 3)},
            earning {money(cheat.cheatProfit)}:{' '}
            <strong className="text-foreground">{num((cheat.cheatProfit / cheat.quotaProfit - 1) * 100, 0)}% more</strong>. The more
            members, the bigger the temptation and the harder it is to spot who cheated. (The game above cheats less greedily, with
            the Cournot output.)
          </p>
        </div>
        <DemoNote>
          Cheating here means producing the Cournot output ({num(payoffs.cheatQuantity, 3)}), which is also where the market ends up
          if the cartel collapses. A grim-trigger threat (cheat once and I compete for ever) keeps both firms honest when they
          value next round’s profit at least {num(threshold * 100, 0)}% as much as this round’s.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
