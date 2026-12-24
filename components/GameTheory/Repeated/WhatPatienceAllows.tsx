'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { corners, patienceNeeded, type Stakes } from '@/lib/game-theory/repeated';
import { Board, DragSvg, Key, linear, percent, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

const CELLS = 36;
const inside = (x: number, y: number, s: Stakes) => {
  const c = corners(s);
  const side = c.map((p, i) => { const q = c[(i + 1) % 4]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); });
  return side.every((v) => v <= 1e-9) || side.every((v) => v >= -1e-9);
};

/** The folk theorem as a picture: which average payoffs the threat of ending cooperation can hold up. */
export function WhatPatienceAllows() {
  const [patience, setPatience] = useState(60);
  const [temptation, setTemptation] = useState(5);
  const [at, setAt] = useState<[number, number]>([3, 3]);
  const s: Stakes = useMemo(() => ({ T: temptation, R: 3, P: 1, S: 0 }), [temptation]);
  const top = 6;
  const cells = useMemo(() => Array.from({ length: CELLS * CELLS }, (_, k) => {
    const x = ((k % CELLS) + 0.5) * (top / CELLS);
    const y = (Math.floor(k / CELLS) + 0.5) * (top / CELLS);
    return x > s.P && y > s.P && inside(x, y, s) ? { x, y, need: patienceNeeded(x, y, s) } : null;
  }).filter((c) => c !== null), [s]);
  const feasible = inside(at[0], at[1], s);
  const fair = at[0] > s.P && at[1] > s.P;
  const need = feasible && fair ? patienceNeeded(at[0], at[1], s) : null;
  const works = need !== null && patience / 100 >= need - 1e-9;
  const open = cells.filter((c) => c.need !== null && c.need <= patience / 100).length;
  const put = (x: number, y: number) => setAt([Math.min(6, Math.max(0, Math.round(x * 10) / 10)), Math.min(6, Math.max(0, Math.round(y * 10) / 10))]);

  return (
    <DemoFrame>
      <Board>
        <DragSvg
          height={(w) => Math.min(360, w)}
          label={`Target: ${plain(at[0])} for you, ${plain(at[1])} for them.`}
          onDrag={(px, py, w, h) => put(((px - 32) / (w - 46)) * top, ((h - 34 - py) / (h - 60)) * top)}
          onNudge={(r, u) => put(at[0] + r / 10, at[1] + u / 10)}
        >
          {(w, h) => {
            const x = linear(0, top, 32, w - 14);
            const y = linear(0, top, h - 34, 26);
            const size = [(w - 46) / CELLS, (h - 60) / CELLS];
            return (
              <>
                <path d={`M${corners(s).map((c) => `${x(c[0])},${y(c[1])}`).join('L')}Z`} fill={INK.panel} stroke={INK.axis} />
                {cells.map((c, i) => c.need !== null && c.need <= patience / 100 && <rect key={i} x={x(c.x) - size[0] / 2} y={y(c.y) - size[1] / 2} width={size[0] + 0.5} height={size[1] + 0.5} fill={INK.good} opacity={0.5} />)}
                <path d={`M${x(1)},${y(top)}V${y(1)}H${x(top)}`} fill="none" stroke={INK.dim} strokeDasharray="4 5" />
                {[0, 1, 2, 3, 4, 5, 6].map((v) => <g key={v} fontSize={11} fill={INK.dim}><text x={x(v)} y={h - 19} textAnchor="middle">{v}</text><text x={27} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
                {([['both cooperate', 3, 3, 14, 4, 'start'], ['both defect', 1, 1, 0, 18, 'middle']] as const).map(([t, u, v, right, down, anchor]) => <g key={t}><circle cx={x(u)} cy={y(v)} r={3.5} fill={INK.text} /><text x={x(u) + right} y={y(v) + down} fontSize={11} textAnchor={anchor} fill={INK.text}>{t}</text></g>)}
                <text x={(32 + w - 14) / 2} y={h - 4} textAnchor="middle" fontSize={12} fill={INK.you}>your average points</text>
                <text x={32} y={15} fontSize={12} fill={INK.other}>their average points</text>
                <circle cx={x(at[0])} cy={y(at[1])} r={9} fill="none" stroke={works ? INK.solved : INK.bad} strokeWidth={3.5} />
              </>
            );
          }}
        </DragSvg>
        <Key items={[[INK.good, 'averages that can be kept up with this much patience'], [INK.dim, 'dashed: what defecting for ever pays'], [works ? INK.solved : INK.bad, 'the average you are aiming for']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Patience: weight of the next round against this one" value={patience} displayValue={`${patience}%`} min={0} max={99} onValueChange={setPatience} />
          <LabeledSlider label="Points for defecting on a cooperator" value={temptation} displayValue={plain(temptation, 1)} min={3.5} max={5.5} step={0.5} onValueChange={setTemptation} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={need === null ? 'never' : percent(need)} label="patience this target needs" tone="amber" />
          <DemoStat value={cells.length ? percent(open / cells.length) : '0%'} label="of the averages above both defecting are within reach" tone="emerald" />
        </div>
        <DemoCallout tone={works ? 'emerald' : 'rose'}>
          {!feasible
            ? 'No mixture of the four outcomes gives this pair of averages. Aim inside the outlined shape.'
            : !fair
              ? 'One of you would get no more than from defecting for ever. That player has nothing to lose, so no threat keeps them in line.'
              : works
                ? `An agreement giving ${plain(at[0])} and ${plain(at[1])} can police itself. Whoever breaks it gains once and then faces defection for ever, and at ${patience}% patience the loss outweighs the gain.`
                : `The players are too impatient. At ${patience}% the quick gain from defecting outweighs what is lost later. This target needs ${need === null ? 'more patience than there is' : percent(need)}.`}
          {open > 0 && patience >= 80 ? ' With this much patience a great many averages are equilibria, fair ones and lopsided ones alike. The theory says what is possible, not what will happen.' : ''}
        </DemoCallout>
        <DemoNote>This is the folk theorem, known before anyone published it. Here the players draw the outcome of each round from fixed chances in public, and punish a cheat by defecting for ever. Patience can also be read as the chance that there will be another round. A green square is judged at its centre.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
