'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { fines, gift, potIncome, type Temper } from '@/lib/game-theory/commons';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, plain, signed } from '../shared/Kit';
import { INK } from '../shared/palette';

const PURSE = 20;
const ROUNDS = 10;
const TEMPERS: (Temper | 'you')[] = ['you', 'matcher', 'matcher', 'free rider'];
const NAMES = ['you', 'first matcher', 'second matcher', 'free rider'];
const COLOURS = [INK.you, INK.good, INK.third, INK.other];
interface Round { gifts: number[]; points: number[]; income: number[] }

/** One more round. The other three decide from finished rounds only, never from the reader's new gift. */
function nextRound(rounds: Round[], give: number, m: number, punish: boolean, rng: () => number): Round[] {
  const last = rounds[rounds.length - 1];
  const others = (i: number) => (last ? last.gifts.reduce((s, g, k) => s + (k === i ? 0 : g), 0) / 3 : null);
  const gifts = TEMPERS.map((t, i) => (t === 'you' ? give : gift(t, PURSE, others(i), punish && last ? last.points[i] : 0, last ? last.gifts[i] : null, rng)));
  const { received: points, given } = punish ? fines(gifts, TEMPERS) : { received: gifts.map(() => 0), given: gifts.map(() => 0) };
  // Each point costs its target three tokens and the person giving it one.
  const income = potIncome(gifts, PURSE, m).map((v, i) => v - 3 * points[i] - given[i]);
  return [...rounds, { gifts, points, income }];
}

/** A public pot for four: every token given helps the group and costs the giver. */
export function PayIntoThePot() {
  const [rounds, setRounds] = useState<Round[]>(() => {
    // Three rounds are on the table when the page opens.
    const chance = makeRng(6);
    return [12, 12, 12].reduce<Round[]>((rs, g) => nextRound(rs, g, 1.6, false, chance), []);
  });
  const [give, setGive] = useState(12);
  const [times, setTimes] = useState(16);
  const [punish, setPunish] = useState(false);
  const rng = useRef(makeRng(7));
  const last = rounds[rounds.length - 1];
  const over = rounds.length >= ROUNDS;
  const m = times / 10;
  const play = () => { if (!over) setRounds(nextRound(rounds, give, m, punish, rng.current)); };
  const reset = () => { rng.current = makeRng(6); setRounds([]); };
  const total = rounds.reduce((s, r) => s + r.income[0], 0);
  const average = (r: Round) => r.gifts.reduce((s, g) => s + g, 0) / 4;
  const back = m / 4;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={230} label={`Gifts to the pot over ${rounds.length} rounds.`}>
          {(w, h) => {
            const box = { left: 32, right: w - 14, top: 26, bottom: h - 34 };
            const x = linear(1, ROUNDS, box.left + 8, box.right);
            const y = linear(0, PURSE, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[1, 4, 7, 10]} yTicks={[0, 10, 20]} xLabel="round" yLabel="tokens given, out of 20" />
                {COLOURS.map((c, i) => <g key={c}><path d={pathThrough(rounds.map((r, k) => [x(k + 1), y(r.gifts[i])]))} fill="none" stroke={c} strokeWidth={2} />{rounds.map((r, k) => <circle key={k} cx={x(k + 1)} cy={y(r.gifts[i])} r={3.5} fill={c} />)}</g>)}
                <path d={pathThrough(rounds.map((r, k) => [x(k + 1), y(average(r))]))} fill="none" stroke={INK.solved} strokeWidth={3} strokeDasharray="6 4" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[...NAMES.map((n, i) => [COLOURS[i], n] as const), [INK.solved, 'dashed: average']]} />
        <Caption>{last ? 'Last round, in tokens' : 'Nobody has played yet. Choose a gift below.'}</Caption>
        {last && (
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            {NAMES.map((n, i) => <div key={n} className="rounded p-1.5" style={{ background: INK.panel }}><div className="leading-tight" style={{ color: COLOURS[i] }}>{n}</div><div>gave {last.gifts[i]}</div><div className="font-mono">{signed(last.income[i], 1)}</div>{last.points[i] > 0 && <div style={{ color: INK.bad }}>fined {3 * last.points[i]}</div>}</div>)}
          </div>
        )}
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Your gift, out of 20" value={give} min={0} max={PURSE} onValueChange={setGive} />
          <LabeledSlider label="The pot is multiplied by" value={times} displayValue={plain(m)} min={11} max={36} onValueChange={setTimes} />
        </div>
        <ToggleButton pressed={punish} onPressedChange={setPunish}>Matchers may pay to fine low givers</ToggleButton>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={over} onClick={play}>{over ? 'Ten rounds are over' : `Play round ${rounds.length + 1}`}</ActionButton>
          <ActionButton onClick={reset}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={plain(back)} label="comes back to you from each token you give" tone={back < 1 ? 'rose' : 'emerald'} />
          <DemoStat value={plain(m)} label="comes back to the group" tone="emerald" />
          <DemoStat value={rounds.length ? plain(total / rounds.length, 1) : '–'} label="your average income a round" />
        </div>
        <DemoCallout tone={punish ? 'violet' : undefined}>
          Each token you give returns {plain(back)} to you and {plain(m)} to the four of you together, so {punish ? 'fines aside, ' : ''}giving nothing earns you most and giving everything is best for the group.{' '}
          {rounds.length < 3
            ? 'Play a few rounds.'
            : average(last) < average(rounds[0]) - 1
              ? 'Gifts are sliding. The matchers are not greedy: they give a little less than others gave, because they do not want to be the only ones.'
              : punish ? 'With fines, holding back costs the free rider something, and gifts keep up.' : 'Gifts have held up so far. Try giving nothing for two rounds.'}
        </DemoCallout>
        <DemoNote>The other three are simple programs, not data. They copy two habits often seen in the laboratory. In Ernst Fehr and Simon Gächter’s experiments (2000) groups of changing strangers gave between 1.3 and 2.3 tokens of 20 on average by the last round without fines, and between 9.8 and 14.3 with them, though fining cost the punisher money. Here one point costs its target 3 tokens and the punisher 1.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
