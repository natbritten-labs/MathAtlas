'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { solveZeroSum } from '@/lib/game-theory/bimatrix';
import { KICKS_459, KICKS_9017 } from '@/lib/game-theory/data/experiments';
import { q, toNumber } from '@/lib/game-theory/exact';
import { Bars, Board, Caption, Key, Panels, ReadTable, percent } from '../shared/Kit';
import { INK } from '../shared/palette';

const taken = KICKS_459.taken;
const all = taken.flat().reduce<number>((s, v) => s + v, 0);
const DATA = {
  big: { name: '9,017 kicks', sides: ['other side', 'natural side'], scored: KICKS_9017.scored as readonly (readonly number[])[], kicker: [KICKS_9017.observed.kicker, 1 - KICKS_9017.observed.kicker], keeper: [KICKS_9017.observed.keeper, 1 - KICKS_9017.observed.keeper] },
  small: { name: '459 kicks, with the middle', sides: KICKS_459.sides as readonly string[], scored: KICKS_459.scored as readonly (readonly number[])[], kicker: taken.map((r) => r.reduce<number>((s, v) => s + v, 0) / all), keeper: taken[0].map((_, j) => taken.reduce((s, r) => s + r[j], 0) / all) },
} as const;
type Name = keyof typeof DATA;

/** Published scoring rates as a zero-sum game, solved, beside what professionals did. */
export function PenaltyKicks() {
  const [name, setName] = useState<Name>('big');
  const [aim, setAim] = useState(75);
  const { sides, scored, kicker, keeper } = DATA[name];
  const solved = useMemo(() => solveZeroSum(DATA[name].scored.map((r) => r.map((v) => q(Math.round(v * 100), 10000)))), [name]);
  const x = solved.x.map(toNumber);
  const y = solved.y.map(toNumber);
  const natural = sides.indexOf('natural side');
  const other = sides.indexOf('other side');
  // A kicker using only the two sides, against a keeper who knows how often.
  const goal = (j: number) => ((aim / 100) * scored[natural][j] + (1 - aim / 100) * scored[other][j]) / 100;
  const held = scored[0].map((_, j) => goal(j));
  const worst = Math.min(...held);
  const dive = held.indexOf(worst);
  const value = toNumber(solved.value);

  return (
    <DemoFrame>
      <Board>
        <Caption>Percentage of penalties scored. Rows: where the kicker shoots. Columns: where the goalkeeper goes. “Natural” is the side the kicker finds easier.</Caption>
        <ReadTable a={scored} rows={sides} cols={sides} format={(v) => String(v)} look={(_, j) => ({ fill: j === dive ? 'rgba(251, 146, 60, 0.22)' : undefined })} />
        <Panels>
          <div className="space-y-1"><Caption>Kickers: what they did, with the equilibrium in yellow</Caption><Bars rows={sides.map((s, i) => ({ name: s, value: kicker[i], colour: INK.you, mark: x[i] }))} format={percent} /></div>
          <div className="space-y-1"><Caption>Goalkeepers: what they did, with the equilibrium in yellow</Caption><Bars rows={sides.map((s, i) => ({ name: s, value: keeper[i], colour: INK.other, mark: y[i] }))} format={percent} /></div>
        </Panels>
        <Key items={[[INK.other, 'shaded column: the goalkeeper’s best answer to your mix']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Data" value={name} onValueChange={setName} options={(Object.keys(DATA) as Name[]).map((k) => ({ value: k, label: DATA[k].name }))} />
        <LabeledSlider label="How often you shoot to your natural side" value={aim} displayValue={`${aim}%`} min={0} max={100} onValueChange={setAim} />
        <ActionButton onClick={() => setAim(Math.round((100 * x[natural]) / (x[natural] + x[other])))}>Use the equilibrium split</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(worst)} label="you score against a keeper who knows your habits" tone="blue" />
          <DemoStat value={percent(value)} label="scored at equilibrium" tone="amber" />
        </div>
        <DemoCallout tone={value - worst < 0.006 ? 'amber' : undefined}>
          {value - worst < 0.006
            ? 'Close to the equilibrium the keeper gains almost nothing by knowing your habits. '
            : `A keeper who knows your split ${sides[dive] === 'middle' ? 'stays in the middle' : `dives to your ${sides[dive]}`}, and you score ${((value - worst) * 100).toFixed(1)} points in a hundred fewer than you could. `}
          {name === 'big'
            ? 'Over 9,017 professional kicks both sides were within about one percentage point of the calculated mix.'
            : `Here theory and practice part in one place: the solver has the keeper stand still ${percent(y[1])} of the time, and real keepers did so ${percent(keeper[1])} of the time. The middle row rests on very few kicks, so treat it with care.`}
        </DemoCallout>
        <DemoNote>9,017 kicks from 1995 to 2012: Palacios-Huerta, Beautiful Game Theory (2014). 459 kicks from France and Italy, 1997 to 2000: Chiappori, Levitt and Groseclose, American Economic Review 92 (2002), 1138–1151. The slider ignores shots down the middle. Averages over many players can fit the theory better than each player does.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
