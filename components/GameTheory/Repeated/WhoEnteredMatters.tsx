'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { STRATEGIES, tournament, winsBySubset } from '@/lib/game-theory/repeated';
import { Bars, Board, Caption, percent } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Every possible group of entrants gets its own tournament, and the winners are counted. */
export function WhoEnteredMatters() {
  const [size, setSize] = useState(6);
  const [noise, setNoise] = useState(0);
  const table = useMemo(() => tournament(STRATEGIES, { rounds: 200, noise: noise / 100, repeats: 10, rng: makeRng(11) }).table, [noise]);
  const { wins, groups } = useMemo(() => winsBySubset(table, size), [table, size]);
  const order = STRATEGIES.map((s, i) => ({ s, share: wins[i] / groups })).sort((a, b) => b.share - a.share);
  const ever = order.filter((o) => o.share > 0).length;
  const tft = order.findIndex((o) => o.s.id === 'tft');

  return (
    <DemoFrame>
      <Board>
        <Caption>Share of all {groups.toLocaleString('en-US')} possible fields of {size} that each strategy wins</Caption>
        <Bars top={Math.max(0.1, order[0].share)} rows={order.map((o) => ({ name: o.s.name, value: o.share, colour: o.s.id === 'tft' ? INK.solved : INK.you }))} format={percent} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Entrants in each field" value={size} min={2} max={13} onValueChange={setSize} />
          <LabeledSlider label="Slips" value={noise} displayValue={`${noise}%`} min={0} max={15} onValueChange={setNoise} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ever} label={`of ${STRATEGIES.length} strategies win at least one field`} />
          <DemoStat value={`${percent(order[0].share)}`} label={`of fields go to the commonest winner, ${order[0].s.name}`} tone="amber" />
        </div>
        <DemoCallout>
          The commonest winner takes {percent(order[0].share)} of the fields and loses the rest. Tit for Tat, in yellow, comes {tft === 0 ? 'first' : `number ${tft + 1}`} here with {percent(order[tft].share)}. {ever >= 6 ? 'A tournament result is a fact about a field as much as about a strategy.' : 'With nearly everybody entered the fields hardly differ, so few names share the wins.'}
        </DemoCallout>
        <DemoNote>Same points and match length as Axelrod’s first tournament, with 10 matches for each pairing and one shared table of results. Wins shared in a tie are split. A strategy’s chance also depends on which {STRATEGIES.length} are on this list in the first place.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
