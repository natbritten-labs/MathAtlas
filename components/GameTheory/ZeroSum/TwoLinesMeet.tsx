'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { solveZeroSum } from '@/lib/game-theory/bimatrix';
import { show, toNumber } from '@/lib/game-theory/exact';
import { Board, DragSvg, Key, Panels, PayoffTable, linear, list, percent, plain, signed, useTypedGame } from '../shared/Kit';
import { INK } from '../shared/palette';

const COLS = ['P', 'Q', 'R', 'S'];
const SHADES = ['#fb923c', '#fdba74', '#f97316', '#fed7aa'];
const GAMES = {
  four: { name: 'Four replies', a: [[5, 1, 3, 6], [-1, 4, 2, 0]] },
  pennies: { name: 'Matching pennies', a: [[1, -1], [-1, 1]] },
  sure: { name: 'No need to mix', a: [[4, 2, 5], [1, 0, 3]] },
} as const;
type Name = keyof typeof GAMES;
const zero = (a: readonly (readonly number[])[]) => a.map((r) => r.map(() => 0));

/** Two rows, a slider between them, and the worst case as a roof whose peak is the value of the game. */
export function TwoLinesMeet() {
  const [name, setName] = useState<Name>('four');
  const typed = useTypedGame(GAMES.four.a, zero(GAMES.four.a));
  const [p, setP] = useState(80);
  const a = typed.game.a;
  const solved = solveZeroSum(a);
  const value = toNumber(solved.value);
  const x0 = toNumber(solved.x[0]);
  const y0 = solved.y.map(toNumber);
  const m = a.map((r) => r.map(toNumber));
  const t = p / 100;
  const line = (j: number, u: number) => u * m[0][j] + (1 - u) * m[1][j];
  const floor = (u: number) => Math.min(...m[0].map((_, j) => line(j, u)));
  const worst = m[0].flatMap((_, j) => (line(j, t) < floor(t) + 1e-9 ? [j] : []));
  const theirs = (row: number) => m[row].reduce((s, v, j) => s + v * y0[j], 0);
  const used = y0.flatMap((v, j) => (v > 1e-9 ? [j] : []));
  const all = m.flat();
  const span = Math.max(1, Math.max(...all) - Math.min(...all));
  const lo = Math.min(...all) - 0.06 * span;
  const hi = Math.max(...all) + 0.06 * span;
  // Every place where the roof can bend, so that it is drawn exactly.
  const bends = [0, 1, ...m[0].flatMap((_, j) => m[0].flatMap((__, k) => {
    const d = m[0][j] - m[1][j] - m[0][k] + m[1][k];
    const u = d === 0 ? -1 : (m[1][k] - m[1][j]) / d;
    return u > 0 && u < 1 ? [u] : [];
  }))].sort((u, v) => u - v);
  const put = (u: number) => setP(Math.min(100, Math.max(0, Math.round(u))));

  return (
    <DemoFrame>
      <Board>
        <DragSvg height={280} label={`You play A ${p}% of the time and can count on ${plain(floor(t))}.`} onDrag={(px, _py, w) => put(((px - 40) / (w - 56)) * 100)} onNudge={(r) => put(p + r)}>
          {(w, h) => {
            const x = linear(0, 1, 40, w - 16);
            const y = linear(lo, hi, h - 36, 26);
            const ticks = [Math.min(...all), value, Math.max(...all)].filter((v, i, l) => i === 1 || Math.abs(y(v) - y(l[1])) > 14);
            return (
              <>
                <rect x={x(0)} y={26} width={x(1) - x(0)} height={h - 62} fill={INK.panel} />
                {ticks.map((v, i) => <text key={i} x={36} y={y(v) + 4} textAnchor="end" fontSize={11} fill={v === value ? INK.solved : INK.dim}>{plain(v)}</text>)}
                {[0, 0.5, 1].map((v) => <text key={v} x={x(v)} y={h - 20} textAnchor="middle" fontSize={11} fill={INK.dim}>{v * 100}%</text>)}
                <text x={(x(0) + x(1)) / 2} y={h - 5} textAnchor="middle" fontSize={12} fill={INK.you}>how often you play A</text>
                <text x={40} y={15} fontSize={12} fill={INK.text}>your average payoff</text>
                <path d={`${bends.map((u, i) => `${i ? 'L' : 'M'}${x(u)},${y(floor(u))}`).join('')}L${x(1)},${h - 36}L${x(0)},${h - 36}Z`} fill={INK.you} opacity={0.14} />
                {m[0].map((_, j) => (
                  <g key={j}>
                    <line x1={x(0)} y1={y(line(j, 0))} x2={x(1)} y2={y(line(j, 1))} stroke={SHADES[j]} strokeWidth={2} />
                    <text x={x(0.03 + 0.05 * j)} y={y(line(j, 0.03 + 0.05 * j)) - 5} fontSize={12} fontWeight={700} fill={SHADES[j]}>{COLS[j]}</text>
                  </g>
                ))}
                <path d={bends.map((u, i) => `${i ? 'L' : 'M'}${x(u)},${y(floor(u))}`).join('')} fill="none" stroke={INK.you} strokeWidth={4} />
                <line x1={x(0)} y1={y(theirs(1))} x2={x(1)} y2={y(theirs(0))} stroke={INK.third} strokeWidth={2.5} strokeDasharray="7 5" />
                <circle cx={x(x0)} cy={y(value)} r={6} fill={INK.solved} />
                <line x1={x(t)} x2={x(t)} y1={26} y2={h - 36} stroke={INK.text} strokeDasharray="3 3" />
                <circle cx={x(t)} cy={y(floor(t))} r={9} fill="none" stroke={INK.text} strokeWidth={3} />
              </>
            );
          }}
        </DragSvg>
        <Key items={[[INK.other, 'one line for each thing they can do'], [INK.you, 'the worst case for your mix'], [INK.third, 'their best mix holds you to this line'], [INK.solved, 'the value of the game']]} />
        <Panels>
          <PayoffTable typed={typed} rows={['A', 'B']} cols={m[0].map((_, j) => COLS[j])} zeroSum />
          <div className="self-center text-xs" style={{ color: INK.dim }}>The table shows what they pay you. Whatever you win they lose.</div>
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Table" value={name} onValueChange={(n) => { setName(n); typed.load(GAMES[n].a, zero(GAMES[n].a)); }} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <LabeledSlider label="How often you play A" value={p} displayValue={`${p}%`} min={0} max={100} onValueChange={setP} />
        <ActionButton onClick={() => put(100 * x0)}>Go to the peak</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(floor(t))} label="you are sure of at least this" tone="blue" />
          <DemoStat value={show(solved.value).replace('-', '−')} label="the value: no mix guarantees more" tone="amber" />
        </div>
        <DemoCallout tone={value - floor(t) < 0.005 * span ? 'amber' : undefined}>
          {value - floor(t) < 0.005 * span
            ? `This is ${value - floor(t) < 1e-9 ? '' : 'practically '}the best you can guarantee.${Math.abs(floor(t) - value) < 1e-9 || worst.length > 1 ? '' : ' Whole percentages miss the exact peak by a hair.'}`
            : `At ${p}% they hurt you most with ${list(worst.map((j) => COLS[j]), 'or')}. Moving the slider towards ${percent(x0)} raises your worst case.`}{' '}
          Their side of it: playing {list(used.map((j) => (used.length === 1 ? COLS[j] : `${COLS[j]} ${percent(y0[j])} of the time`)))} keeps you down to {show(solved.value).replace('-', '−')} at most, whatever you do.
        </DemoCallout>
        <DemoNote>The peak of the blue roof and the highest point of the violet line are always level. That is the minimax theorem. Both sides here are computed with exact fractions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
