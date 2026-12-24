'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { allEquilibria } from '@/lib/game-theory/bimatrix';
import { sign, sub, toNumber, add } from '@/lib/game-theory/exact';
import { Board, DragSvg, Key, Panels, PayoffTable, linear, percent, plain, useTypedGame } from '../shared/Kit';
import { INK } from '../shared/palette';

const GAMES = {
  evening: { name: 'Two for the evening', a: [[3, 0], [0, 2]], b: [[2, 0], [0, 3]], moves: ['concert', 'match'] },
  chicken: { name: 'Chicken', a: [[3, 1], [5, 0]], b: [[3, 5], [1, 0]], moves: ['swerve', 'drive on'] },
  pennies: { name: 'Matching pennies', a: [[1, -1], [-1, 1]], b: [[-1, 1], [1, -1]], moves: ['heads', 'tails'] },
  prisoners: { name: 'Prisoner’s dilemma', a: [[3, 0], [5, 1]], b: [[3, 5], [0, 1]], moves: ['cooperate', 'defect'] },
} as const;
type Name = keyof typeof GAMES;

/** Both players mix two strategies, and the two best-reply curves cross at the equilibria. */
export function NashEquilibriumVisualizer() {
  const [name, setName] = useState<Name>('evening');
  const typed = useTypedGame(GAMES.evening.a, GAMES.evening.b);
  const [p, setP] = useState(75);
  const [r, setR] = useState(60);
  const moves = GAMES[name].moves;
  const { a, b } = typed.game;
  // How much the first strategy gains on the second, when the other plays their first strategy with chance 0 and 1.
  const mine = [sub(a[0][1], a[1][1]), sub(a[0][0], a[1][0])];
  const theirs = [sub(b[1][0], b[1][1]), sub(b[0][0], b[0][1])];
  const gain = (g: typeof mine, t: number) => toNumber(g[0]) * (1 - t) + toNumber(g[1]) * t;
  const x0 = p / 100;
  const y0 = r / 100;
  const gx = gain(mine, y0);
  const gy = gain(theirs, x0);
  const sets = allEquilibria(typed.game);
  const singles = sets.filter((s) => !s.continuum).length;
  const cut = (g: typeof mine) => (sign(g[0]) * sign(g[1]) < 0 ? toNumber(g[0]) / (toNumber(g[0]) - toNumber(g[1])) : null);
  const always = (g: typeof mine) => sign(g[0]) === 0 && sign(g[1]) === 0;
  /** The best-reply curve as points [the other's chance, best own chance]. */
  const curve = (g: typeof mine): [number, number][] => {
    const at = (s: number) => (s > 0 ? 1 : 0);
    const c = cut(g);
    if (c !== null) return [[0, at(sign(g[0]))], [c, at(sign(g[0]))], [c, at(sign(g[1]))], [1, at(sign(g[1]))]];
    const side = at(sign(add(g[0], g[1])));
    const line: [number, number][] = [[0, side], [1, side]];
    // A tie at one end makes every mix a best reply there.
    if (sign(g[0]) === 0) line.unshift([0, 1 - side]);
    if (sign(g[1]) === 0) line.push([1, 1 - side]);
    return line;
  };
  const here = (x: number, y: number) => sets.some((s) => s.corners.some((e) => Math.abs(toNumber(e.x[0]) - x) < 0.006 && Math.abs(toNumber(e.y[0]) - y) < 0.006));
  const atRest = here(x0, y0) || ((Math.abs(gx) < 1e-9 || (gx > 0 ? p === 100 : p === 0)) && (Math.abs(gy) < 1e-9 || (gy > 0 ? r === 100 : r === 0)));
  const put = (u: number, v: number) => { setP(Math.min(100, Math.max(0, Math.round(u)))); setR(Math.min(100, Math.max(0, Math.round(v)))); };

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <DragSvg
            height={(w) => Math.min(330, w)}
            label={`You play ${moves[0]} ${p}% of the time and the other player ${r}%.`}
            onDrag={(px, py, w, h) => put(((px - 40) / (w - 54)) * 100, 100 - ((py - 26) / (h - 64)) * 100)}
            onNudge={(right, up) => put(p + right, r + up)}
          >
            {(w, h) => {
              const x = linear(0, 1, 40, w - 14);
              const y = linear(0, 1, h - 38, 26);
              const draw = (pts: [number, number][]) => pts.map(([u, v], i) => `${i ? 'L' : 'M'}${x(u)},${y(v)}`).join('');
              const push = (g: number) => Math.sign(g) * 26;
              return (
                <>
                  <rect x={x(0)} y={y(1)} width={x(1) - x(0)} height={y(0) - y(1)} fill={always(mine) ? 'rgba(56,189,248,0.14)' : always(theirs) ? 'rgba(251,146,60,0.14)' : INK.panel} />
                  {[0, 0.5, 1].map((v) => (
                    <g key={v} fontSize={11} fill={INK.dim}>
                      <text x={x(v)} y={h - 22} textAnchor="middle">{percent(v)}</text>
                      <text x={36} y={y(v) + 4} textAnchor="end">{v * 100}%</text>
                    </g>
                  ))}
                  <text x={(x(0) + x(1)) / 2} y={h - 6} textAnchor="middle" fontSize={12} fill={INK.you}>how often you play {moves[0]}</text>
                  <text x={40} y={14} fontSize={12} fill={INK.other}>how often they play {moves[0]}</text>
                  {!always(mine) && <path d={draw(curve(mine).map(([t, v]) => [v, t]))} fill="none" stroke={INK.you} strokeWidth={5} opacity={0.75} />}
                  {!always(theirs) && <path d={draw(curve(theirs))} fill="none" stroke={INK.other} strokeWidth={2.5} />}
                  {sets.map((s, k) => {
                    const pts = s.corners.map((e) => [toNumber(e.x[0]), toNumber(e.y[0])] as const);
                    return (
                      <g key={k}>
                        {s.continuum && pts.flatMap((u, i) => pts.slice(i + 1).filter((v) => u[0] === v[0] || u[1] === v[1]).map((v, l) => <line key={`${i}/${l}`} x1={x(u[0])} y1={y(u[1])} x2={x(v[0])} y2={y(v[1])} stroke={INK.solved} strokeWidth={7} opacity={0.6} />))}
                        {pts.map((u, i) => <circle key={i} cx={x(u[0])} cy={y(u[1])} r={6} fill={INK.solved} />)}
                      </g>
                    );
                  })}
                  {!atRest && <path d={`M${x(x0)},${y(y0)}l${push(gx)},${-push(gy)}`} stroke={INK.text} strokeWidth={2} />}
                  <circle cx={x(x0)} cy={y(y0)} r={9} fill="none" stroke={INK.text} strokeWidth={3} />
                </>
              );
            }}
          </DragSvg>
          <PayoffTable typed={typed} rows={moves} cols={moves} />
        </Panels>
        <Key items={[[INK.you, 'your best reply to their mix'], [INK.other, 'their best reply to yours'], [INK.solved, 'where they meet: the equilibria'], [INK.text, 'where you are now, and which way it is pulled']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Game" value={name} onValueChange={(n) => { setName(n); typed.load(GAMES[n].a, GAMES[n].b); }} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label={`You play ${moves[0]}`} aria-label="Your mix" value={p} displayValue={`${p}%`} min={0} max={100} onValueChange={setP} />
          <LabeledSlider label={`They play ${moves[0]}`} aria-label="Their mix" value={r} displayValue={`${r}%`} min={0} max={100} onValueChange={setR} />
        </div>
        <DemoCallout tone={atRest ? 'amber' : undefined}>
          {atRest
            ? 'You are at an equilibrium, or as close as whole percentages allow. Neither of you gains by changing your mix alone.'
            : `${Math.abs(gx) < 1e-9 ? 'Your two choices pay the same against this mix, so you do not mind which you play.' : `Against this mix ${moves[gx > 0 ? 0 : 1]} pays you ${plain(Math.abs(gx))} more than ${moves[gx > 0 ? 1 : 0]}.`} ${Math.abs(gy) < 1e-9 ? 'They are indifferent too.' : `Against yours ${moves[gy > 0 ? 0 : 1]} pays them ${plain(Math.abs(gy))} more.`}`}{' '}
          {sets.some((s) => s.continuum) ? 'Because some payoffs tie, there is a whole line of equilibria here, not just separate points.' : `This game has ${singles === 1 ? 'one equilibrium' : `${singles} equilibria`}.`}
        </DemoCallout>
        <DemoNote>Without ties the two curves always meet an odd number of times. Robert Wilson proved that in 1971 for games of any size.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
