'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { RegretMatcher } from '@/lib/game-theory/learning';
import { Axes, Bars, Board, Caption, Key, Panels, PixelSvg, linear, list, pathThrough, percent, plain, signed } from '../shared/Kit';
import { INK, TRIO } from '../shared/palette';

const NAMES = ['rock', 'paper', 'scissors'];
const PAYS = [[0, -1, 1], [1, 0, -1], [-1, 1, 0]];
const FIXED = { paper: [0.25, 0.5, 0.25], rock: [0.5, 0.3, 0.2] } as const;
type Rival = 'paper' | 'rock' | 'self';
const earn = (mix: readonly number[]) => PAYS.map((r) => r.reduce((s, v, j) => s + v * mix[j], 0));
const STOPS = [0, 1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

/** Regret matching on rock, paper, scissors, against a fixed habit or against itself. */
export function LearnFromRegret() {
  const [rival, setRival] = useState<Rival>('self');
  const [stop, setStop] = useState(8);
  const rounds = STOPS[stop];
  const { me, trail } = useMemo(() => {
    const first = new RegretMatcher(3);
    const second = new RegretMatcher(3);
    // Two learners that start level would stand still, so one begins with a small grudge.
    if (rival === 'self') { first.regret[0] = 1; second.regret[1] = 0.5; }
    const seen: { n: number; now: number[]; mean: number[] }[] = [];
    let next = 1;
    for (let t = 1; t <= rounds; t++) {
      const [p, q] = [first.mix(), rival === 'self' ? second.mix() : [...FIXED[rival]]];
      first.learn(earn(q));
      second.learn(earn(p));
      if (t >= next || t === rounds) { seen.push({ n: t, now: p, mean: first.average() }); next = Math.max(next + 1, next * 1.05); }
    }
    return { me: first, trail: seen };
  }, [rival, rounds]);
  const now = me.mix();
  const mean = me.average();
  const most = Math.max(1, ...me.regret.map(Math.abs));
  const off = Math.max(...mean.map((v) => Math.abs(v - 1 / 3)));
  const wanted = rival === 'self' ? -1 : earn(FIXED[rival]).indexOf(Math.max(...earn(FIXED[rival])));

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div className="space-y-2">
            <Caption>Running regret: what always playing this would have earned beyond what was earned</Caption>
            {NAMES.map((n, i) => (
              <div key={n} className="grid grid-cols-[4.2rem_1fr_3.6rem] items-center gap-2 text-xs">
                <span style={{ color: TRIO[i] }}>{n}</span>
                <span className="relative h-3.5 rounded" style={{ background: INK.panel }}>
                  <span className="absolute inset-y-0 rounded" style={{ background: me.regret[i] > 0 ? TRIO[i] : INK.faint, left: `${me.regret[i] > 0 ? 50 : 50 + (50 * me.regret[i]) / most}%`, width: `${(50 * Math.abs(me.regret[i])) / most}%` }} />
                  <span className="absolute inset-y-0 left-1/2 w-px" style={{ background: INK.dim }} />
                </span>
                <span className="text-right font-mono">{signed(me.regret[i], 1)}</span>
              </div>
            ))}
            <Caption>So the next round is played with these chances</Caption>
            <Bars rows={NAMES.map((n, i) => ({ name: n, value: now[i], colour: TRIO[i] }))} format={percent} />
          </div>
          <PixelSvg height={240} label={`Average mix after ${rounds} rounds: ${mean.map(percent).join(', ')}.`}>
            {(w, h) => {
              const box = { left: 40, right: w - 14, top: 26, bottom: h - 34 };
              const x = linear(0, Math.log(Math.max(2, rounds)), box.left, box.right);
              const y = linear(0, 1, box.bottom, box.top);
              return (
                <>
                  <Axes box={box} x={(n) => x(Math.log(n))} y={y} xTicks={[1, 10, 100, 1000].filter((v) => v <= Math.max(2, rounds))} yTicks={[0, 1 / 3, 2 / 3, 1]} xLabel="rounds" yLabel="chance of each move" formatY={(v) => `${Math.round(v * 100)}%`} />
                  {TRIO.map((c, i) => (
                    <g key={c}>
                      <path d={pathThrough(trail.map((t) => [x(Math.log(t.n)), y(t.now[i])]))} fill="none" stroke={c} strokeWidth={1} opacity={0.45} />
                      <path d={pathThrough(trail.map((t) => [x(Math.log(t.n)), y(t.mean[i])]))} fill="none" stroke={c} strokeWidth={3} />
                    </g>
                  ))}
                </>
              );
            }}
          </PixelSvg>
        </Panels>
        <Key items={[...NAMES.map((n, i) => [TRIO[i], n] as const), [INK.text, 'thick: average of all rounds; thin: the current round']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Opponent" value={rival} onValueChange={setRival} options={[{ value: 'self', label: 'Another learner' }, { value: 'paper', label: 'Too much paper' }, { value: 'rock', label: 'Too much rock' }]} />
        <LabeledSlider label="Rounds" value={stop} displayValue={rounds.toLocaleString('en-US')} min={0} max={STOPS.length - 1} onValueChange={setStop} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={rounds ? plain(Math.max(0, ...me.regret) / rounds, 3) : '–'} label="largest regret for each round" />
          <DemoStat value={rounds ? percent(rival === 'self' ? off : mean[wanted]) : '–'} label={rival === 'self' ? 'furthest the average is from a third' : `of all rounds played as ${NAMES[wanted]}`} />
        </div>
        <DemoCallout tone="violet">
          {rounds === 0
            ? 'No rounds yet. With nothing to regret, every move is equally likely.'
            : rival === 'self'
              ? `Two learners play each other, and neither knows any theory. The current mix keeps swinging, but the average over ${rounds.toLocaleString('en-US')} ${rounds === 1 ? 'round' : 'rounds'} is ${off < 0.02 ? 'now close to a third each, the equilibrium' : 'still some way from a third each'}.`
              : `This opponent plays ${list(NAMES.map((n, i) => `${n} ${percent(FIXED[rival][i])}`))} for ever. The learner ${mean[wanted] > 0.9 ? 'has moved almost entirely to' : 'is moving towards'} ${NAMES[wanted]}, the best reply. It exploits a habit and does not look for an equilibrium.`}
        </DemoCallout>
        <DemoNote>The rule: play each move in proportion to its positive regret. Sergiu Hart and Andreu Mas-Colell showed in 2000 that regret per round then falls to zero against any opponent. When two such players meet and one’s gain is the other’s loss, their averages must approach an equilibrium. Here each learns from exact averages, not single throws.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
