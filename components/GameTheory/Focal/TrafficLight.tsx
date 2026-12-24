'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { allEquilibria, bestCorrelated, temptation } from '@/lib/game-theory/bimatrix';
import { toNumber } from '@/lib/game-theory/exact';
import { correlatedRegion, hull, inHull, type Point } from '@/lib/game-theory/regions';
import { Axes, Board, Caption, Key, Panels, PayoffTable, PixelSvg, linear, percent, plain, useTypedGame } from '../shared/Kit';
import { INK } from '../shared/palette';

const MOVES = ['wait', 'go'];
const CELLS = [[0, 0], [0, 1], [1, 0], [1, 1]] as const;
const NAMES = ['both told to wait', 'only they are told to go', 'only you are told to go', 'both told to go'];
const A = [[6, 2], [7, 0]];
const B = [[6, 7], [2, 0]];

/** A signal both players trust but cannot fully see can do better than any independent mixing. */
export function TrafficLight() {
  const typed = useTypedGame(A, B);
  const [weights, setWeights] = useState([0, 5, 5, 0]);
  const key = JSON.stringify([typed.game.a, typed.game.b], (_, v) => (typeof v === 'bigint' ? v.toString() : v));
  const { region, nash } = useMemo(() => {
    void key;
    return { region: correlatedRegion(typed.game), nash: allEquilibria(typed.game).flatMap((s) => s.corners.map((e): Point => [toNumber(e.rowGets), toNumber(e.columnGets)])) };
    // The key is the typed game written out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const sum = weights.reduce((s, v) => s + v, 0);
  const p = weights.map((v) => (sum ? v / sum : 0.25));
  const table = [[p[0], p[1]], [p[2], p[3]]];
  const pay = (m: typeof typed.game.a) => CELLS.reduce((s, [i, j], k) => s + p[k] * toNumber(m[i][j]), 0);
  const now: Point = [pay(typed.game.a), pay(typed.game.b)];
  const gain = temptation(typed.game, table);
  const obeyed = gain < 1e-6;
  const cells = CELLS.map(([i, j]): Point => [toNumber(typed.game.a[i][j]), toNumber(typed.game.b[i][j])]);
  const all = hull(cells);
  const nashHull = hull(nash);
  const bestNash = Math.max(...nash.map((e) => e[0] + e[1]));
  const lo = Math.min(...cells.flat(), 0);
  const hi = Math.max(...cells.flat(), lo + 1);
  const solve = () => {
    const e = bestCorrelated(typed.game);
    const q = CELLS.map(([i, j]) => toNumber(e.p[i][j]));
    const least = Math.min(...q.filter((v) => v > 1e-9));
    // Whole weights when they come out whole. Otherwise unrounded ones, since rounding can break the light.
    const neat = q.map((v) => v / least);
    setWeights(neat.every((v) => Math.abs(v - Math.round(v)) < 1e-9 && v <= 20) ? neat.map(Math.round) : q.map((v) => 20 * v));
  };

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <PixelSvg height={(w) => Math.min(330, w)} label={`Average payoffs ${plain(now[0])} and ${plain(now[1])}.`}>
              {(w, h) => {
                const box = { left: 32, right: w - 14, top: 26, bottom: h - 34 };
                const pad = 0.05 * (hi - lo);
                const x = linear(lo - pad, hi + pad, box.left, box.right);
                const y = linear(lo - pad, hi + pad, box.bottom, box.top);
                const shape = (s: readonly Point[]) => `M${s.map((q) => `${x(q[0])},${y(q[1])}`).join('L')}Z`;
                return (
                  <>
                    <Axes box={box} x={x} y={y} xTicks={[lo, (lo + hi) / 2, hi]} yTicks={[lo, (lo + hi) / 2, hi]} xLabel="your average payoff" yLabel="their average payoff" formatX={(v) => plain(v, 1)} formatY={(v) => plain(v, 1)} />
                    <path d={shape(all)} fill={INK.dim} fillOpacity={0.14} stroke={INK.dim} strokeWidth={1} />
                    <path d={shape(region)} fill={INK.good} fillOpacity={0.35} stroke={INK.good} strokeWidth={2} />
                    <path d={shape(nashHull)} fill={INK.other} fillOpacity={0.35} stroke={INK.other} strokeWidth={2} />
                    {nash.map((e, i) => <circle key={i} cx={x(e[0])} cy={y(e[1])} r={5} fill={INK.other} />)}
                    <circle cx={x(now[0])} cy={y(now[1])} r={9} fill="none" stroke={obeyed ? INK.solved : INK.bad} strokeWidth={3.5} />
                  </>
                );
              }}
            </PixelSvg>
          </div>
          <div className="space-y-2">
            <PayoffTable typed={typed} rows={MOVES} cols={MOVES} look={(i, j) => ({ note: percent(table[i][j]) })} />
            <Caption>Small print in each cell: how often the light shows it.</Caption>
          </div>
        </Panels>
        <Key items={[[INK.dim, 'any lottery over the four cells'], [INK.good, 'lights that both would obey'], [INK.other, 'Nash equilibria, and tossing a public coin between them'], [obeyed ? INK.solved : INK.bad, 'your light']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          {NAMES.map((n, k) => <LabeledSlider key={n} label={`Weight: ${n}`} value={weights[k]} displayValue={plain(weights[k], 1)} min={0} max={20} onValueChange={(v) => setWeights(weights.map((u, i) => (i === k ? v : u)))} />)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={solve}>Best light that both obey</ActionButton>
          <ActionButton onClick={() => setWeights([0, 5, 5, 0])}>Ordinary traffic light</ActionButton>
          <ActionButton onClick={() => setWeights([5, 0, 0, 0])}>Always tell both to wait</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${plain(now[0])} and ${plain(now[1])}`} label="average payoffs if both obey" tone="amber" />
          <DemoStat value={obeyed ? 'nothing' : plain(gain)} label="to gain by disobeying" tone={obeyed ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={!sum || !obeyed ? 'rose' : now[0] + now[1] > bestNash + 1e-6 ? 'emerald' : 'amber'}>
          {!sum
            ? 'With every weight at zero the light has no pattern, so each cell counts as equally likely. Give some weight.'
            : !obeyed
              ? 'Somebody would rather ignore this light. Told what to do, they can work out what the other was probably told, and do better by breaking the rule. So this is not a correlated equilibrium.'
              : now[0] + now[1] > bestNash + 1e-6
                ? `Both obey, although nobody forces them to, and together they get ${plain(now[0] + now[1])}. No Nash equilibrium, and no public coin toss between Nash equilibria, gives more than ${plain(bestNash)}. The trick is that each hears only their own instruction.`
                : `Both obey this light: given what each is told, and what that says about the other’s instruction, doing it is best. ${inHull(now, nashHull) ? 'A coin tossed in public between Nash equilibria could give the same averages.' : 'Together, though, they get no more than the best Nash equilibrium gives them.'}`}
        </DemoCallout>
        <DemoNote>Robert Aumann introduced correlated equilibrium in 1974. The green region is found by linear programming, with fractions. It always contains the Nash equilibria.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
