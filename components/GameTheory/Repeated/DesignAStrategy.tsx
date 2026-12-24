'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { USUAL, corners, longRun, zeroDeterminant, type Memory } from '@/lib/game-theory/repeated';
import { Axes, Board, Key, PixelSvg, linear, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

const LABELS = ['After both cooperated', 'After you cooperated and they defected', 'After you defected and they cooperated', 'After both defected'];
const asWhole = (m: Memory) => m.after.map((p) => Math.round(100 * p));
const PRESETS = [
  { name: 'Extort, three to one', after: asWhole(zeroDeterminant(USUAL.P, 3, 1)!) },
  { name: 'Generous', after: asWhole(zeroDeterminant(USUAL.R, 2, 1)!) },
  { name: 'Tit for Tat', after: [100, 0, 100, 0] },
  { name: 'Win–Stay, Lose–Shift', after: [100, 0, 0, 100] },
  { name: 'Coin toss', after: [50, 50, 50, 50] },
];
const crowd: Memory[] = (() => {
  const rng = makeRng(2012);
  // Chances strictly between 0 and 1, so that the long run never depends on how a match began.
  const p = () => 0.01 + 0.98 * rng();
  return Array.from({ length: 260 }, () => ({ first: 0.5, after: [p(), p(), p(), p()] as const }));
})();

/** Four sliders make a strategy; every dot is its exact long-run result against one of many opponents. */
export function DesignAStrategy() {
  const [after, setAfter] = useState(PRESETS[0].after);
  const me: Memory = useMemo(() => ({ first: 0.5, after: after.map((v) => v / 100) as unknown as Memory['after'] }), [after]);
  const dots = useMemo(() => crowd.map((c) => longRun(me, c).pays), [me]);
  // A straight line through the dots, and how far they stray from it.
  const n = dots.length;
  const [mx, my] = [0, 1].map((k) => dots.reduce((s, d) => s + d[k], 0) / n);
  const [xx, xy, yy] = dots.reduce((s, d) => [s[0] + (d[0] - mx) ** 2, s[1] + (d[0] - mx) * (d[1] - my), s[2] + (d[1] - my) ** 2], [0, 0, 0]);
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
  const stray = Math.max(...dots.map((d) => Math.abs((d[0] - mx) * cy - (d[1] - my) * cx)));
  const straight = stray < 0.06;
  // The best an opponent among these managed for themselves, and what you got from them.
  const best = dots.reduce((a, d) => (d[1] > a[1] ? d : a));
  const ahead = dots.filter((d) => d[0] > d[1] + 1e-9).length;
  const flat = straight && Math.abs(cx) < 0.05;
  const fixesThem = straight && Math.abs(cy) < 0.05;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(360, w)} label={`Long-run payoffs against ${n} opponents: on average ${plain(mx)} for you and ${plain(my)} for them.`}>
          {(w, h) => {
            const box = { left: 32, right: w - 14, top: 26, bottom: h - 34 };
            const x = linear(-0.2, 5.2, box.left, box.right);
            const y = linear(-0.2, 5.2, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 1, 2, 3, 4, 5]} yTicks={[0, 1, 2, 3, 4, 5]} xLabel="points a round for you" yLabel="points a round for them" />
                <path d={`M${corners(USUAL).map((c) => `${x(c[0])},${y(c[1])}`).join('L')}Z`} fill={INK.panel} stroke={INK.axis} />
                <line x1={x(0)} y1={y(0)} x2={x(5)} y2={y(5)} stroke={INK.dim} strokeDasharray="4 5" />
                {dots.map((d, i) => <circle key={i} cx={x(d[0])} cy={y(d[1])} r={2.8} fill={INK.you} opacity={0.75} />)}
                <circle cx={x(best[0])} cy={y(best[1])} r={7} fill="none" stroke={INK.solved} strokeWidth={3} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.you, `your result against one of ${n} random opponents`], [INK.dim, 'dashed: equal shares'], [INK.solved, 'the opponent who did best for themselves']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => <ActionButton key={p.name} onClick={() => setAfter(p.after)}>{p.name}</ActionButton>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {LABELS.map((l, k) => <LabeledSlider key={l} label={l} aria-label={`Cooperate ${l.toLowerCase()}`} value={after[k]} displayValue={`${after[k]}%`} min={0} max={100} onValueChange={(v) => setAfter(after.map((u, i) => (i === k ? v : u)))} />)}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={plain(mx)} label="average for you" tone="blue" />
          <DemoStat value={plain(my)} label="average for them" />
          <DemoStat value={ahead} label={`of ${n} opponents finish behind you`} />
        </div>
        <DemoCallout tone={straight ? 'amber' : undefined}>
          {fixesThem
            ? 'The dots lie on a level line: whatever they do, they get about the same. You have fixed their score, though not your own.'
            : flat
              ? 'The dots stand on an upright line: your own score barely depends on them.'
              : straight
                ? `The dots fall on a line. Your strategy ties the two scores together, and the other player can only slide along it. For each extra point they earn, you ${cx * cy > 0 ? 'gain' : 'lose'} ${plain(Math.abs(cx / cy))}.`
                : 'The dots spread over an area. The result depends on who you meet, and you have not pinned anything down.'}{' '}
          {straight && !fixesThem && cx / cy > 1.2 && Math.abs(my - 1) > 0.02 && ahead > n * 0.95 ? `That is extortion: the way for them to do better is to let you do better still. But look at your average, ${plain(mx)}. Finishing ahead of an opponent is not the same as earning a lot.` : ''}
        </DemoCallout>
        <DemoNote>Sliders give your chance of cooperating next. Each dot is an exact average over an endless match, from a four-state Markov chain, not a simulation. William Press and Freeman Dyson described strategies that force a straight line in 2012. Whole percentages make the line very slightly thick.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
