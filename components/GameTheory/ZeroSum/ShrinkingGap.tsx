'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { solveZeroSum } from '@/lib/game-theory/bimatrix';
import { matrix, toNumber } from '@/lib/game-theory/exact';
import { FictitiousPlay, bracket } from '@/lib/game-theory/learning';
import { Axes, Board, Key, Panels, PixelSvg, ReadTable, linear, pathThrough, percent, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

const GAMES = {
  three: { name: 'Three by three', a: [[4, -1, 2], [-2, 3, 1], [1, 0, -3]] },
  rps: { name: 'Rock, paper, scissors', a: [[0, -1, 1], [1, 0, -1], [-1, 1, 0]] },
  pennies: { name: 'Uneven pennies', a: [[3, -1], [-1, 1]] },
} as const;
type Name = keyof typeof GAMES;
const letters = 'ABC';
const cols = 'PQR';
const STOPS = [10, 30, 100, 300, 1000, 3000, 10000];

/** Two players who only ever answer the other's record so far, and what their records guarantee. */
export function ShrinkingGap() {
  const [name, setName] = useState<Name>('three');
  const [stop, setStop] = useState(3);
  const rounds = STOPS[stop];
  const a = GAMES[name].a;
  const value = useMemo(() => toNumber(solveZeroSum(matrix(a)).value), [a]);
  const { curve, x, y } = useMemo(() => {
    const play = new FictitiousPlay(a, a.map((r) => r.map((v) => -v)));
    const points: { n: number; lo: number; hi: number }[] = [];
    let next = 1;
    while (play.rounds < rounds) {
      play.step();
      if (play.rounds >= next || play.rounds === rounds) {
        const [lo, hi] = bracket(a, play.x, play.y);
        points.push({ n: play.rounds, lo, hi });
        next = Math.max(next + 1, next * 1.04);
      }
    }
    return { curve: points, x: play.x, y: play.y };
  }, [a, rounds]);
  const end = curve[curve.length - 1];
  const top = Math.max(...curve.map((c) => c.hi), value + 0.1);
  const low = Math.min(...curve.map((c) => c.lo), value - 0.1);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={240} label={`After ${rounds} rounds the value lies between ${plain(end.lo, 3)} and ${plain(end.hi, 3)}.`}>
          {(w, h) => {
            const box = { left: 40, right: w - 16, top: 26, bottom: h - 34 };
            const x = linear(Math.log(curve[0].n), Math.log(rounds), box.left, box.right);
            const at = (n: number) => x(Math.log(n));
            const y = linear(low, top, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={at} y={y} xTicks={[...STOPS.filter((s) => s <= rounds)].filter((_, i, l) => (l.length - 1 - i) % 2 === 0)} yTicks={[low, value, top]} xLabel="rounds played (each step on the scale multiplies)" yLabel="payoff to the row player" formatX={(v) => v.toLocaleString('en-US')} formatY={(v) => plain(v)} />
                <path d={`${pathThrough(curve.map((c) => [at(c.n), y(c.hi)]))}${[...curve].reverse().map((c) => `L${at(c.n)},${y(c.lo)}`).join('')}Z`} fill={INK.third} opacity={0.18} />
                <path d={pathThrough(curve.map((c) => [at(c.n), y(c.hi)]))} fill="none" stroke={INK.other} strokeWidth={2} />
                <path d={pathThrough(curve.map((c) => [at(c.n), y(c.lo)]))} fill="none" stroke={INK.you} strokeWidth={2} />
                <line x1={box.left} x2={box.right} y1={y(value)} y2={y(value)} stroke={INK.solved} strokeDasharray="6 4" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.other, 'the most the row player could win against the column player’s record'], [INK.you, 'the least the row player’s record earns against any reply'], [INK.solved, 'the value of the game']]} />
        <Panels>
          <ReadTable a={a} rows={a.map((_, i) => `${letters[i]} ${percent(x[i])}`)} cols={a[0].map((_, j) => `${cols[j]} ${percent(y[j])}`)} />
          <p className="self-center text-xs" style={{ color: INK.dim }}>Percentages: how often each move has been played so far.</p>
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Game" value={name} onValueChange={setName} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <LabeledSlider label="Rounds" value={stop} displayValue={rounds.toLocaleString('en-US')} min={0} max={STOPS.length - 1} onValueChange={setStop} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${plain(end.lo, 3)} to ${plain(end.hi, 3)}`} label="the value is somewhere in here" />
          <DemoStat value={plain(end.hi - end.lo, 3)} label="width of the gap" />
        </div>
        <DemoCallout>
          Neither player calculates a mix. Each looks at how often the other has made each move and answers that record. After {rounds.toLocaleString('en-US')} rounds the two records pin the value to within {plain(end.hi - end.lo, 3)}. {rounds >= 1000 ? 'Ten times the rounds buys only a few times the precision, so nobody solves big games this way.' : 'Give them more rounds.'}
        </DemoCallout>
        <DemoNote>George Brown proposed this in 1951 and Julia Robinson proved the same year that the gap always closes when one side’s gain is the other’s loss. It is the records that settle, not the moves, which go on swinging. In other games even the records can circle for ever.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
