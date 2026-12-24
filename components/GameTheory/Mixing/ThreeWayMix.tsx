'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestReplyRegion } from '@/lib/game-theory/regions';
import { solveZeroSum } from '@/lib/game-theory/bimatrix';
import { matrix, toNumber } from '@/lib/game-theory/exact';
import { Bars, Board, Caption, DragSvg, Key, Panels, TriangleFrame, list, makeTriangle, percent, signed } from '../shared/Kit';
import { INK, TRIO } from '../shared/palette';

const NAMES = ['rock', 'paper', 'scissors'];

/** The other player's mix as a point in a triangle, coloured by the best reply to it. */
export function ThreeWayMix() {
  const [wins, setWins] = useState([3, 1, 1]);
  const [mix, setMix] = useState([0.5, 0.25, 0.25]);
  const [r, p, s] = wins;
  const a = [[0, -p, r], [p, 0, -s], [-r, s, 0]];
  const { x } = solveZeroSum(matrix(a));
  const even = x.map(toNumber);
  const pays = a.map((row) => row.reduce((t, v, j) => t + v * mix[j], 0));
  const top = Math.max(...pays);
  const best = pays.flatMap((v, i) => (v > top - 0.02 ? [i] : []));
  const spread = Math.max(...pays.map(Math.abs));
  const near = spread < 0.02;
  const exact = spread < 1e-9;
  const most = even.indexOf(Math.max(...even));
  const richest = wins.indexOf(Math.max(...wins));
  const oneRichest = wins.filter((v) => v === Math.max(...wins)).length === 1;
  const nudge = (right: number, up: number) => setMix((m) => {
    const t = Math.min(1, Math.max(0, m[0] + 0.02 * up));
    const c = Math.min(1 - t, Math.max(0, m[2] + 0.02 * right - 0.01 * up));
    return [t, 1 - t - c, c];
  });

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <DragSvg
            height={(w) => Math.min(320, w * 0.95)}
            label={`They play rock ${percent(mix[0])}, paper ${percent(mix[1])}, scissors ${percent(mix[2])}.`}
            onDrag={(px, py, w, h) => setMix(makeTriangle(w, h).read(px, py))}
            onNudge={nudge}
          >
            {(w, h) => {
              const t = makeTriangle(w, h);
              const at = t.point(mix);
              const rest = t.point(even);
              return (
                <>
                  <TriangleFrame t={t} names={NAMES.map((n) => `only ${n}`)} colours={TRIO} />
                  {a.map((_, i) => {
                    const shape = bestReplyRegion(a, i).map((q) => t.point(q));
                    return shape.length > 2 && <path key={i} d={`M${shape.join('L')}Z`} fill={TRIO[i]} opacity={0.3} />;
                  })}
                  <circle cx={rest[0]} cy={rest[1]} r={6} fill={INK.solved} />
                  <circle cx={at[0]} cy={at[1]} r={10} fill="none" stroke={INK.text} strokeWidth={3} />
                </>
              );
            }}
          </DragSvg>
          <div className="space-y-3">
            <Caption>What each reply earns you on average against the ringed mix</Caption>
            <div className="grid grid-cols-3 gap-2 text-center">
              {NAMES.map((n, i) => <div key={n} className="rounded p-2" style={{ background: INK.panel, border: `1px solid ${best.includes(i) ? TRIO[i] : 'transparent'}` }}><div className="text-xs" style={{ color: TRIO[i] }}>{n}</div><div className="font-mono font-semibold">{signed(pays[i])}</div></div>)}
            </div>
            <Caption>The mix nobody can exploit (yellow dot)</Caption>
            <Bars rows={NAMES.map((n, i) => ({ name: n, value: even[i], colour: TRIO[i] }))} format={percent} />
          </div>
        </Panels>
        <Key items={[...NAMES.map((n, i) => [TRIO[i], `${n} is your best reply here`] as const), [INK.text, 'ring: their mix']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          {NAMES.map((n, i) => <LabeledSlider key={n} label={`Points for winning with ${n}`} value={wins[i]} min={1} max={6} onValueChange={(v) => setWins(wins.map((u, k) => (k === i ? v : u)))} />)}
        </div>
        <ActionButton onClick={() => setMix(even)}>Move the ring to the yellow dot</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(top)} label="the most you can win against this mix" tone={near ? 'amber' : 'emerald'} />
          <DemoStat value={near ? 'any' : list(best.map((i) => NAMES[i]), 'or')} label="your best reply" />
        </div>
        <DemoCallout tone={near ? 'amber' : undefined}>
          {exact ? 'All three colours meet here. Every reply earns the same, so there is nothing for you to exploit. ' : near ? 'Practically at the yellow dot: the three replies earn almost the same, so there is next to nothing for you to exploit. ' : `Away from the yellow dot somebody can profit: here ${list(best.map((i) => NAMES[i]), 'or')} wins ${signed(top)} a round on average. `}
          {oneRichest
            ? `Winning with ${NAMES[richest]} pays most, yet the safe mix leans on ${NAMES[most]}, which beats ${NAMES[(most + 2) % 3]}. Everyone is tempted by ${NAMES[richest]}, so the mix has to guard against it.`
            : 'Give one winning move more points than the others and watch which part of the safe mix grows.'}
        </DemoCallout>
        <DemoNote>What one player wins the other loses. The safe chance of each move is proportional to the points for winning with the move it beats. Its own points do not appear in its own share.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
