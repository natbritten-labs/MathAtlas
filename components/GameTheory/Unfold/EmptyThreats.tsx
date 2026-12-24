'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { backwardInduction, bestResponse, expected, informationSets, isNash, isSubgamePerfect, plans, subgames, type Behaviour, type Tree } from '@/lib/game-theory/tree';
import { entryGame, threeStages } from '@/lib/game-theory/unfold';
import { Board, Key, plain } from '../shared/Kit';
import { TreeView } from '../shared/TreeView';
import { INK } from '../shared/palette';

const GAMES = {
  entry: { name: 'A new shop', who: ['Newcomer', 'Old shop'] as const, ask: { newcomer: 'The newcomer', shop: 'If they enter, the old shop' } as Record<string, string>, first: { newcomer: 0, shop: 0 } as Record<string, number> },
  stages: { name: 'Three steps', who: ['First', 'Second'] as const, ask: { start: 'First, at the start', middle: 'Second, in the middle', finish: 'First, at the end' } as Record<string, string>, first: { start: 1, middle: 1, finish: 0 } as Record<string, number> },
};
type Name = keyof typeof GAMES;
const pure = (pick: Record<string, number>): Behaviour => Object.fromEntries(Object.entries(pick).map(([k, i]) => [k, [i === 0 ? 1 : 0, i === 1 ? 1 : 0]]));

/** Choose a full plan for both players and see whether it is an equilibrium, and whether it rests on a bluff. */
export function EmptyThreats() {
  const [name, setName] = useState<Name>('entry');
  const [fight, setFight] = useState(-1);
  const [pick, setPick] = useState<Record<string, number>>(GAMES.entry.first);
  const game = GAMES[name];
  const tree: Tree = name === 'entry' ? entryGame(fight) : threeStages;
  const sets = [...informationSets(tree)];
  const plan = pure(pick);
  const nash = isNash(tree, plan);
  const perfect = isSubgamePerfect(tree, plan);
  const pays = expected(tree, plan);
  const back = backwardInduction(tree);
  const every = plans(tree, 0).flatMap((p) => plans(tree, 1).map((q) => ({ ...p, ...q })));
  const stable = every.filter((b) => isNash(tree, b));
  const sound = stable.filter((b) => isSubgamePerfect(tree, b));
  const gainer = ([0, 1] as const).find((p) => bestResponse(tree, p, plan).value > pays[p] + 1e-9);
  const weak = subgames(tree).slice(1).find((s) => !isNash(s, plan));
  const liar = weak && ([0, 1] as const).find((p) => bestResponse(weak, p, plan).value > expected(weak, plan)[p] + 1e-9);

  return (
    <DemoFrame>
      <Board>
        <TreeView tree={tree} chosen={(info) => [pick[info]]} names={game.who} label={`Game tree. Play gives ${game.who[0]} ${plain(pays[0])} and ${game.who[1]} ${plain(pays[1])}.`} />
        <Key items={[[INK.you, game.who[0]], [INK.other, game.who[1]], [INK.solved, 'what happens'], [INK.text, 'thick lines: the plan at every point, reached or not']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Game" value={name} onValueChange={(n) => { setName(n); setPick(GAMES[n].first); }} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        {sets.map(([info, s]) => (
          <div key={info} className="flex flex-wrap items-center gap-2 text-sm">
            <span>{game.ask[info]}:</span>
            <OptionGroup aria-label={game.ask[info]} value={pick[info]} onValueChange={(i) => setPick({ ...pick, [info]: i })} options={s.moves.map((m, i) => ({ value: i, label: m }))} />
          </div>
        ))}
        {name === 'entry' && <LabeledSlider label="Old shop’s payoff from a price war" value={fight} displayValue={plain(fight)} min={-3} max={4} onValueChange={setFight} />}
        <ActionButton onClick={() => setPick(Object.fromEntries([...back.best].map(([k, v]) => [k, v[0]])))}>Work backwards from the ends</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={stable.length} label="plans are equilibria" />
          <DemoStat value={sound.length} label="of them hold up at every point" tone="amber" />
        </div>
        <DemoCallout tone={perfect ? 'amber' : nash ? 'violet' : 'rose'}>
          {perfect
            ? 'An equilibrium that holds up everywhere: at every point, reached or not, the player there would really do what the plan says. It is called subgame perfect.'
            : nash
              ? `Nobody gains by changing plan alone, so this is a Nash equilibrium. But it rests on a threat or promise by ${liar === undefined ? 'somebody' : game.who[liar]} at a point that play never reaches. If it were reached, they would do something else. The threat is empty.`
              : `Not an equilibrium: ${gainer === undefined ? 'somebody' : game.who[gainer]} would gain by changing plan.`}
          {name === 'entry' && fight > 2 ? ' With this payoff the old shop really would rather fight, so its threat can be believed.' : name === 'entry' && fight === 2 ? ' With this payoff the old shop does not care whether it fights or shares.' : ''}
        </DemoCallout>
        <DemoNote>Reinhard Selten separated the equilibria that survive this test from the rest in 1965. The computer goes through every pair of complete plans, {every.length} here.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
