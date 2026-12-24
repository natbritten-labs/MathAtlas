'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { allEquilibria } from '@/lib/game-theory/bimatrix';
import { ONE, ZERO, eq, q, toNumber } from '@/lib/game-theory/exact';
import { Board, Caption, DragSvg, Key, Panels, ReadTable, TINT, linear, percent, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

const LOW = -10;
const HIGH = 20;
type Region = 'dilemma' | 'stag' | 'chicken' | 'easy' | 'edge';
const REGIONS: Record<Exclude<Region, 'edge'>, { name: string; story: string; colour: string }> = {
  dilemma: { name: 'prisoner’s dilemma', colour: INK.bad, story: 'Defecting pays more whatever the other one does, and both end up with 0 where they could have had 1.' },
  stag: { name: 'stag hunt', colour: INK.third, story: 'Two rests: both cooperate, or both defect. Cooperating is better for both but risky if you doubt the other one.' },
  chicken: { name: 'chicken', colour: INK.other, story: 'You want to do the opposite of the other one. Each pure rest point suits one player better.' },
  easy: { name: 'no conflict', colour: INK.good, story: 'Cooperating pays more whatever the other one does. Nobody needs a theory here.' },
};

const regionOf = (s: number, t: number): Region => (t === 10 || s === 0 ? 'edge' : t > 10 ? (s < 0 ? 'dilemma' : 'chicken') : s < 0 ? 'stag' : 'easy');

/** All symmetric two-by-two games with mutual cooperation worth 1 and mutual defection worth 0, on one map. Units are tenths. */
export function MapOfGames() {
  const [s, setS] = useState(-5);
  const [t, setT] = useState(15);
  const [picked, setPicked] = useState<'own' | 'dilemma' | 'stag' | 'chicken' | 'easy'>('dilemma');
  const region = regionOf(s, t);
  const limit = (v: number) => Math.min(HIGH, Math.max(LOW, Math.round(v)));
  const put = (x: number, y: number) => { setS(limit(x)); setT(limit(y)); setPicked('own'); };
  const sets = useMemo(() => {
    const a = [[ONE, q(s, 10)], [q(t, 10), ZERO]];
    return allEquilibria({ a, b: [[a[0][0], a[1][0]], [a[0][1], a[1][1]]] });
  }, [s, t]);
  const mixed = sets.flatMap((e) => (e.continuum ? [] : e.corners)).find((e) => !eq(e.x[0], ZERO) && !eq(e.x[0], ONE));
  const share = mixed ? toNumber(mixed.x[0]) : null;
  const pure = (i: number, j: number) => sets.some((e) => e.corners.some((c) => eq(c.x[i], ONE) && eq(c.y[j], ONE)));
  const taking = s + t > 20;

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <DragSvg
              height={(w) => Math.min(340, w)}
              label={`Map of games. Now at sucker’s payoff ${s / 10}, temptation ${t / 10}: ${region === 'edge' ? 'a border' : REGIONS[region].name}.`}
              onDrag={(px, py, w, h) => put(LOW + ((px - 40) / (w - 52)) * (HIGH - LOW), HIGH - ((py - 26) / (h - 62)) * (HIGH - LOW))}
              onNudge={(r, u) => put(s + r, t + u)}
            >
              {(w, h) => {
                const x = linear(LOW, HIGH, 40, w - 12);
                const y = linear(LOW, HIGH, h - 36, 26);
                const areas = [['dilemma', LOW, 0, 10, HIGH], ['chicken', 0, HIGH, 10, HIGH], ['stag', LOW, 0, LOW, 10], ['easy', 0, HIGH, LOW, 10]] as const;
                return (
                  <>
                    {areas.map(([k, x0, x1, y0, y1]) => (
                      <g key={k}>
                        <rect x={x(x0)} y={y(y1)} width={x(x1) - x(x0)} height={y(y0) - y(y1)} fill={REGIONS[k].colour} opacity={region === k ? 0.34 : 0.13} />
                        {REGIONS[k].name.split(' ').map((word, i, all) => (
                          <text key={i} x={x((x0 + x1) / 2)} y={y0 === 10 ? y(y1) + 16 + 14 * i : y(y0) - 10 - 14 * (all.length - 1 - i)} textAnchor="middle" fontSize={12} fill={REGIONS[k].colour}>{word}</text>
                        ))}
                      </g>
                    ))}
                    <line x1={x(0)} y1={y(20)} x2={x(20)} y2={y(0)} stroke={INK.dim} strokeDasharray="4 4" />
                    {[-10, 0, 10, 20].map((v) => (
                      <g key={v} fontSize={11} fill={INK.dim}>
                        <text x={x(v)} y={h - 20} textAnchor="middle">{plain(v / 10)}</text>
                        <text x={34} y={y(v) + 4} textAnchor="end">{plain(v / 10)}</text>
                      </g>
                    ))}
                    <text x={(40 + w - 12) / 2} y={h - 5} textAnchor="middle" fontSize={12} fill={INK.text}>for cooperating alone</text>
                    <text x={40} y={15} fontSize={12} fill={INK.text}>for defecting on a cooperator</text>
                    <circle cx={x(s)} cy={y(t)} r={9} fill={INK.solved} stroke={INK.background} strokeWidth={2} />
                  </>
                );
              }}
            </DragSvg>
          </div>
          <div className="space-y-2">
            <Caption>The game at the yellow dot. Yellow cells are stable.</Caption>
            <ReadTable a={[[1, s / 10], [t / 10, 0]]} b={[[1, t / 10], [s / 10, 0]]} rows={['cooperate', 'defect']} cols={['cooperate', 'defect']} look={(i, j) => ({ fill: pure(i, j) ? TINT.solved : undefined })} />
            <p className="text-xs" style={{ color: INK.dim }}>{share === null ? 'There is no other isolated equilibrium.' : `One more equilibrium: both cooperate ${percent(share)} of the time, at random.`}</p>
          </div>
        </Panels>
        <Key items={[[INK.dim, 'above the dashed line, taking turns at defecting would beat steady cooperation']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Jump to" value={picked} onValueChange={(v) => { const at = { own: [s, t], dilemma: [-5, 15], stag: [-6, 6], chicken: [5, 14], easy: [5, 5] }[v]; setS(at[0]); setT(at[1]); setPicked(v); }} options={[{ value: 'own', label: 'My own' }, { value: 'dilemma', label: 'Dilemma' }, { value: 'stag', label: 'Stag hunt' }, { value: 'chicken', label: 'Chicken' }, { value: 'easy', label: 'No conflict' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="For cooperating alone" value={s} displayValue={plain(s / 10)} min={LOW} max={HIGH} onValueChange={(v) => put(v, t)} />
          <LabeledSlider label="For defecting on a cooperator" value={t} displayValue={plain(t / 10)} min={LOW} max={HIGH} onValueChange={(v) => put(s, v)} />
        </div>
        <DemoCallout tone={region === 'dilemma' ? 'rose' : region === 'easy' ? 'emerald' : region === 'edge' ? undefined : region === 'stag' ? 'violet' : 'orange'}>
          {region === 'edge' ? 'You are exactly on a border, where some choices tie. A small push either way changes which game this is.' : REGIONS[region].story}
          {region === 'dilemma' && taking ? ' Here two players who meet often would do best by taking turns, one defecting on the other.' : ''}
        </DemoCallout>
        <DemoNote>Mutual cooperation is worth 1 and mutual defection 0 to each. That loses little: adding a number to all of one player’s payoffs, or multiplying them by a positive one, changes none of their choices.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
