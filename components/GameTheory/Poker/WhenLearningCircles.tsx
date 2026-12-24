'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FictitiousPlay, SHAPLEY_GAME } from '@/lib/game-theory/learning';
import { Board, Caption, Key, Panels, PixelSvg, ReadTable, TriangleFrame, makeTriangle, pathThrough, percent, plain } from '../shared/Kit';
import { INK, TRIO } from '../shared/palette';

const RPS = [[0, -1, 1], [1, 0, -1], [-1, 1, 0]];
const GAMES = {
  shapley: { name: 'Shapley’s game', a: SHAPLEY_GAME.a as readonly (readonly number[])[], b: SHAPLEY_GAME.b as readonly (readonly number[])[], first: [0, 1] as const },
  rps: { name: 'Rock, paper, scissors', a: RPS as readonly (readonly number[])[], b: RPS.map((r) => r.map((v) => -v)) as readonly (readonly number[])[], first: [0, 1] as const },
};
type Name = keyof typeof GAMES;
const STOPS = [10, 30, 100, 300, 1000, 3000, 10000, 30000];
const LETTERS = ['A', 'B', 'C'];

/** The same way of learning settles in one game and circles for ever in another. */
export function WhenLearningCircles() {
  const [name, setName] = useState<Name>('shapley');
  const [stop, setStop] = useState(5);
  const rounds = STOPS[stop];
  const { a, b, first } = GAMES[name];
  const { xs, ys, swing } = useMemo(() => {
    const play = new FictitiousPlay(a, b, first);
    const seenX: number[][] = [play.x];
    const seenY: number[][] = [play.y];
    const late: number[] = [];
    let next = 2;
    while (play.rounds < rounds) {
      play.step();
      if (play.rounds >= next || play.rounds === rounds) {
        seenX.push(play.x);
        seenY.push(play.y);
        if (play.rounds > rounds / 10) late.push(play.x[0]);
        next = Math.max(next + 1, next * 1.02);
      }
    }
    return { xs: seenX, ys: seenY, swing: Math.max(...late) - Math.min(...late) };
  }, [a, b, first, rounds]);
  const last = xs[xs.length - 1];
  const settled = Math.max(...last.map((v) => Math.abs(v - 1 / 3))) < 0.02;
  const picture = (trail: number[][], colour: string, who: string) => (
    <div>
      <PixelSvg height={(w) => Math.min(280, w * 0.92)} label={`${who}: record of play ${trail[trail.length - 1].map(percent).join(', ')}.`}>
        {(w, h) => {
          const t = makeTriangle(w, h);
          const pts = trail.map((p) => t.point(p));
          const end = pts[pts.length - 1];
          const mid = t.point([1 / 3, 1 / 3, 1 / 3]);
          return (
            <>
              <TriangleFrame t={t} names={LETTERS.map((l) => `only ${l}`)} colours={TRIO} />
              <path d={pathThrough(pts)} fill="none" stroke={colour} strokeWidth={1.6} strokeLinejoin="round" />
              <circle cx={mid[0]} cy={mid[1]} r={5} fill={INK.solved} />
              <circle cx={end[0]} cy={end[1]} r={7} fill="none" stroke={INK.text} strokeWidth={3} />
            </>
          );
        }}
      </PixelSvg>
      <Caption>{who}</Caption>
    </div>
  );

  return (
    <DemoFrame>
      <Board>
        <Panels>{picture(xs, INK.you, 'Row player’s record so far')}{picture(ys, INK.other, 'Column player’s record so far')}</Panels>
        <Key items={[[INK.solved, 'the equilibrium, a third each'], [INK.text, 'ring: now'], [INK.dim, 'lines: the path taken']]} />
        <div className="mx-auto max-w-sm"><ReadTable a={a} b={b} rows={LETTERS} cols={LETTERS} /></div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Game" value={name} onValueChange={setName} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <LabeledSlider label="Rounds" value={stop} displayValue={rounds.toLocaleString('en-US')} min={0} max={STOPS.length - 1} onValueChange={setStop} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={last.map((v) => Math.round(100 * v)).join(' / ')} label="row player’s record: percentages of A / B / C" />
          <DemoStat value={plain(100 * swing, 1)} label="points that A’s share swung over the last nine tenths of the rounds" />
        </div>
        <DemoCallout tone={name === 'shapley' ? 'rose' : 'amber'}>
          {name === 'shapley'
            ? 'This game has a single equilibrium, a third each, and the learners never settle there. Each run of the same choice lasts longer than the one before, so even the averages keep circling.'
            : settled ? 'One player’s gain is the other’s loss, and the records spiral in to a third each.' : 'One player’s gain is the other’s loss. The records are spiralling in; give them more rounds.'}
        </DemoCallout>
        <DemoNote>Both players use fictitious play: each answers the other’s record. Lloyd Shapley found the circling game in 1964. In it both can score nothing, so it is not a pure contest. The promise that self-play leads to an equilibrium belongs to two-player games where one side’s gain is the other’s loss. Poker with six players has no such promise.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
