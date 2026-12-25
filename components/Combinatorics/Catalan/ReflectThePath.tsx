'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { binomial, catalan, full } from '@/lib/combinatorics/exact';
import { makeRng, shuffled } from '@/lib/combinatorics/random';
import { firstBad, reflectTail } from '@/lib/combinatorics/routes';
import { useTween } from '../shared/useTween';
import { DemoCallout, INK, Stage, Words, clamp, pressable } from '../shared/kit';

const START = 'RURRUUURUURR'.split('').map((c) => c === 'R');
const walk = (steps: readonly boolean[]): [number, number][] => steps.reduce<[number, number][]>((p, r) => [...p, [p[p.length - 1][0] + (r ? 1 : 0), p[p.length - 1][1] + (r ? 0 : 1)]], [[0, 0]]);

/** André's reflection: bad routes to one corner match all routes to another, so the good ones can be counted by subtraction. */
export function ReflectThePath() {
  const [steps, setSteps] = useState<boolean[]>(START);
  const rng = useRef(makeRng(9));
  const n = steps.length / 2;
  const bad = firstBad(steps);
  const mirror = reflectTail(steps);
  const path = walk(steps);
  const shown = useTween(walk(mirror).flat());
  const [good, all, other] = [catalan(n), binomial(2 * n, n), binomial(2 * n, n + 1)];
  const seen = path.map(([x, y], i) => ({ x, y, i }));

  const flip = (i: number) => {
    if (steps[i - 1] === steps[i]) return;
    const next = [...steps];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    setSteps(next);
  };
  const random = (kind: 'good' | 'bad') => {
    for (let t = 0; t < 4000; t++) {
      const order = shuffled(2 * n, rng.current);
      const s = order.map((v) => v < n);
      if ((firstBad(s) < 0) === (kind === 'good')) return setSteps(s);
    }
  };
  const resize = (m: number) => {
    const s = steps.slice(0, 2 * m);
    while (s.filter(Boolean).length > m) s.splice(s.lastIndexOf(true), 1);
    while (s.filter((v) => !v).length > m) s.splice(s.lastIndexOf(false), 1);
    while (s.filter(Boolean).length < m) s.push(true);
    while (s.filter((v) => !v).length < m) s.push(false);
    setSteps(s);
  };
  // Draw by dragging: the step under the finger bends towards it.
  const box = useRef({ cell: 40, left: 0, base: 0 });
  const bend = (px: number, py: number) => {
    const { cell, left, base } = box.current;
    const [x, y] = [clamp(Math.round((px - left) / cell), 0, n), clamp(Math.round((base - py) / cell), 0, n)];
    const i = x + y;
    if (i === 0 || i === 2 * n) return;
    const now = path[i];
    if (now[0] === x) return;
    // Move one corner at a time; a corner can be moved when the path turns there.
    if (steps[i - 1] !== steps[i] && ((steps[i - 1] && x < now[0]) || (!steps[i - 1] && x > now[0]))) flip(i);
  };
  return (
    <DemoFrame>
      <Stage<number>
        height={(w) => Math.min(w + 20, 520)}
        label={`A route of ${n} steps right and ${n} up. ${bad < 0 ? 'It never crosses the diagonal.' : `It first crosses the diagonal at step ${bad + 1}.`}`}
        drag={{ start: (x, y) => (bend(x, y), 0), move: bend }}
      >
        {(w, h) => {
          const cell = Math.min((w - 40) / (n + 1), (h - 50) / (n + 1));
          const left = (w - cell * (n + 0.6)) / 2;
          const base = h - 28;
          box.current = { cell, left, base };
          const at = (x: number, y: number): [number, number] => [left + x * cell, base - y * cell];
          const line = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y]) => at(x, y).join()).join(' ');
          const glide = Array.from({ length: 2 * n + 1 }, (_, i): [number, number] => [shown[2 * i], shown[2 * i + 1]]);
          const [a, b] = [at(0, 0), at(n, n)];
          return (
            <>
              <polygon points={[at(0, 0), at(n, n), at(n, 0)].map((p) => p.join()).join(' ')} fill={INK.goodSoft} opacity={0.45} />
              {Array.from({ length: n + 1 }, (_, i) => (
                <g key={i} stroke={INK.grid}>
                  <line x1={at(i, 0)[0]} x2={at(i, 0)[0]} y1={at(0, 0)[1]} y2={at(0, n + 1)[1]} />
                  <line x1={at(0, 0)[0]} x2={at(n, 0)[0]} y1={at(0, i)[1]} y2={at(0, i)[1]} />
                </g>
              ))}
              <line x1={at(0, n + 1)[0]} x2={at(n, 0)[0]} y1={at(0, n + 1)[1]} y2={at(0, n + 1)[1]} stroke={INK.grid} />
              <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK.good} strokeWidth={1.5} />
              <line x1={at(-0.2, 0.8)[0]} y1={at(-0.2, 0.8)[1]} x2={at(n, n + 1)[0]} y2={at(n, n + 1)[1]} stroke={INK.warn} strokeWidth={1.5} strokeDasharray="6 5" />
              {bad >= 0 && <polyline points={line(glide.slice(bad + 1))} fill="none" stroke={INK.other} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="2 9" />}
              <polyline points={line(path)} fill="none" stroke={INK.main} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
              {seen.filter(({ i }) => i > 0 && i < 2 * n && steps[i - 1] !== steps[i]).map(({ x, y, i }) => {
                const [px, py] = at(x, y);
                return (
                  <g key={i} {...pressable(`Corner after step ${i}: fold it the other way`, () => {}, { onKey: (k) => (k === 'Enter' || k === ' ' ? (flip(i), true) : false) })}>
                    <circle cx={px} cy={py} r={6} fill={INK.background} stroke={INK.main} strokeWidth={2.5} />
                  </g>
                );
              })}
              {bad >= 0 && (() => {
                const [px, py] = at(...path[bad + 1]);
                return (
                  <>
                    <circle cx={px} cy={py} r={10} fill={INK.warn} stroke={INK.background} strokeWidth={2} />
                    <path d={`M${px - 4},${py - 4}l8,8m0,-8l-8,8`} stroke={INK.background} strokeWidth={2.2} />
                  </>
                );
              })()}
              <circle cx={at(0, 0)[0]} cy={at(0, 0)[1]} r={7} fill={INK.exact} />
              <circle cx={b[0]} cy={b[1]} r={8} fill={INK.main} />
              <circle cx={at(n - 1, n + 1)[0]} cy={at(n - 1, n + 1)[1]} r={8} fill={bad < 0 ? INK.background : INK.other} stroke={INK.other} strokeWidth={2} />
              <Words x={b[0] + 12} y={b[1] + 16} anchor={cell < 45 ? 'end' : 'middle'} colour={INK.main}>{`(${n}, ${n})`}</Words>
              <Words x={at(n - 1, n + 1)[0] - 14} y={at(n - 1, n + 1)[1] - 2} anchor="end" colour={INK.other}>{`(${n - 1}, ${n + 1})`}</Words>
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <LabeledSlider label="Size n" value={n} min={2} max={9} onValueChange={resize} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => random('good')}>A route that stays below</ActionButton>
          <ActionButton onClick={() => random('bad')}>A route that crosses</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={full(all)} label={`all routes to (${n}, ${n}): C(${2 * n}, ${n})`} />
          <DemoStat value={full(other)} label={`routes to (${n - 1}, ${n + 1}): C(${2 * n}, ${n + 1})`} tone="blue" />
          <DemoStat value={full(good)} label="difference: routes that never cross" tone="teal" />
        </div>
        <DemoCallout>
          {bad < 0
            ? 'This route never rises above the diagonal, so there is nothing to reflect. It is one of those we want to count.'
            : `The route first touches the dashed line after step ${bad + 1}. Reflect everything after that point in the line, and it ends at (${n - 1}, ${n + 1}) instead. Every route to that corner has to touch the dashed line, so reflecting back gives each of them exactly one bad route.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
