'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/abc/factor';
import { peakHeight, primeWalk } from '@/lib/goldbach/circle';
import { Board, Caption, Key, Panels, PixelSvg, pathThrough, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const PRIMES = primesUpTo(8000);
const TURNS = [
  { id: '0', label: '0', value: 0, q: 1 },
  { id: '1/2', label: '1/2', value: 1 / 2, q: 2 },
  { id: '1/3', label: '1/3', value: 1 / 3, q: 3 },
  { id: '1/4', label: '1/4', value: 1 / 4, q: 4 },
  { id: '1/5', label: '1/5', value: 1 / 5, q: 5 },
  { id: '1/6', label: '1/6', value: 1 / 6, q: 6 },
  { id: 'golden', label: '0.618…', value: (Math.sqrt(5) - 1) / 2, q: 0 },
] as const;

/** Turn by α for every unit of p, take a unit step, and see where the primes lead. */
export function PrimesOnACircle() {
  const [id, setId] = useState<(typeof TURNS)[number]['id']>('1/6');
  const [nudge, setNudge] = useState(0);
  const [count, setCount] = useState(400);
  const turn = TURNS.find((t) => t.id === id)!;
  const alpha = turn.value + nudge / 100_000;
  const primes = useMemo(() => PRIMES.slice(0, count), [count]);
  const walk = useMemo(() => primeWalk(((alpha % 1) + 1) % 1, primes), [alpha, primes]);
  const [ex, ey] = walk[walk.length - 1];
  const share = Math.hypot(ex, ey) / count;
  const promised = turn.q ? Math.abs(peakHeight(turn.q)) : 0;
  const xs = walk.map((p) => p[0]);
  const ys = walk.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>Where each prime lands on the circle</Caption>
            <PixelSvg height={(w) => Math.min(300, w)} label={`Directions of ${count} primes at a turn of ${alpha.toFixed(5)}.`}>
              {(w, h) => {
                const R = Math.min(w, h) / 2 - 26;
                return (
                  <g transform={`translate(${w / 2},${h / 2})`}>
                    <circle r={R} fill="none" stroke={INK.faint} />
                    {primes.map((p, i) => {
                      const t = 2 * Math.PI * ((p * alpha) % 1);
                      const r = R + 3 + (16 * i) / count;
                      return <circle key={p} cx={r * Math.cos(t)} cy={-r * Math.sin(t)} r={1.6} fill={INK.prime} />;
                    })}
                    <line x1={0} y1={0} x2={(R * ex) / count} y2={(-R * ey) / count} stroke={INK.sum} strokeWidth={4} strokeLinecap="round" />
                    <circle r={3} fill={INK.text} />
                  </g>
                );
              }}
            </PixelSvg>
          </div>
          <div>
            <Caption>One step for each prime, in its direction</Caption>
            <PixelSvg height={(w) => Math.min(300, w)} label={`The walk ends ${Math.hypot(ex, ey).toFixed(1)} steps from its start.`}>
              {(w, h) => {
                const s = Math.min((w - 30) / Math.max(4, x1 - x0), (h - 30) / Math.max(4, y1 - y0));
                const px = (v: number) => w / 2 + (v - (x0 + x1) / 2) * s;
                const py = (v: number) => h / 2 - (v - (y0 + y1) / 2) * s;
                return (
                  <>
                    <path d={pathThrough(walk.map(([a, b]) => [px(a), py(b)] as const))} fill="none" stroke={INK.prime} strokeWidth={1.2} opacity={0.8} />
                    <line x1={px(0)} y1={py(0)} x2={px(ex)} y2={py(ey)} stroke={INK.sum} strokeWidth={3} />
                    <circle cx={px(0)} cy={py(0)} r={4} fill={INK.text} />
                    <circle cx={px(ex)} cy={py(ey)} r={5} fill={INK.sum} />
                  </>
                );
              }}
            </PixelSvg>
          </div>
        </Panels>
        <Key items={[[INK.prime, 'primes'], [INK.sum, 'their total, S(α)'], [INK.text, 'start']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Turn for each unit" value={id} onValueChange={(v) => { setId(v); setNudge(0); }} options={TURNS.map((t) => ({ value: t.id, label: t.label }))} />
        <LabeledSlider label="Nudge the turn" value={nudge} displayValue={`${nudge < 0 ? '−' : '+'}${(Math.abs(nudge) / 100_000).toFixed(5)}`} min={-200} max={200} onValueChange={setNudge} />
        <LabeledSlider label="Primes used" value={count} min={20} max={1000} step={10} onValueChange={setCount} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={Math.hypot(ex, ey).toFixed(1)} label={`distance covered in ${whole(count)} steps`} />
          <DemoStat value={`${(100 * share).toFixed(1)}%`} label="of the longest possible" />
        </div>
        <DemoCallout>
          {nudge !== 0
            ? share > 0.1
              ? promised === 0
                ? 'With so few primes a walk can drift a little by chance. Use more primes and its share of the longest possible falls.'
                : 'Close to a simple fraction the steps still mostly agree, so the walk curves but gets somewhere. Use more primes and the same nudge does more damage.'
              : promised === 0
                ? 'The steps cancelled before the nudge, and they still do. Only turns close to the right fractions make the primes agree.'
                : 'A nudge this size is enough to spread the steps round the circle, and most of them cancel.'
            : id === '0'
              ? 'With no turn, every step points the same way. This is the highest peak there is.'
              : id === 'golden'
                ? 'This turn is far from every simple fraction. The primes point everywhere, and the walk hardly gets away from its start.'
                : promised === 0
                  ? 'At a quarter turn the primes split evenly between two opposite directions, so the steps cancel. A denominator divisible by a square always does this.'
                  : `At ${id} of a turn, all primes beyond the first few share ${turn.q === 2 ? 'a single direction' : turn.q === 3 || turn.q === 6 ? 'two directions' : 'four directions'}. In the long run they cover ${promised === 1 ? 'the full distance' : `1/${Math.round(1 / promised)} of the distance`}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
