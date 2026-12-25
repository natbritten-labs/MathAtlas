'use client';

import React, { useMemo, useState } from 'react';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { finitelyMany, growth, readTwo, zerosWithin } from '@/lib/schanuel/graph';
import { Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, pathThrough, Plot, Stat, Verdict } from '../shared/Kit';
import { INK } from '../shared/palette';

const SETS = [
  { s: 'y = x', label: 'y = x' },
  { s: 'x^2 + y^2 = 4', label: 'a circle' },
  { s: 'y^3 = x^2 + 1', label: 'y^3 = x^2 + 1' },
  { s: 'y = 3', label: 'y = 3' },
  { s: 'x^2 = 2', label: 'x^2 = 2' },
  { s: 'y = 0', label: 'y = 0' },
];
/** Which algebraic curves does the graph of the complex exponential meet, and how often? */
export function CountTheRoots() {
  const [text, setText] = useState('x^2 + y^2 = 4');
  const [radius, setRadius] = useState(40);
  const read = useMemo(() => {
    try {
      return { p: readTwo(text), error: null };
    } catch (e) {
      return { p: null, error: e instanceof Error ? e.message : 'Not understood' };
    }
  }, [text]);
  const counts = useMemo(() => {
    if (!read.p) return [];
    return Array.from({ length: 100 }, (_, k): [number, number | null] => {
      const r = 0.6 * (k + 1) + 0.0137;
      return [r, zerosWithin(read.p!, r) ?? zerosWithin(read.p!, r + 0.011)];
    });
  }, [read]);
  const slope = read.p ? growth(read.p) : 0;
  const few = read.p ? finitelyMany(read.p) : null;
  const now = counts.filter(([r, n]) => r <= radius + 0.02 && n !== null).slice(-1)[0]?.[1] ?? 0;
  const top = Math.max(6, ...counts.map(([, n]) => n ?? 0), slope * 60) * 1.05;
  return (
    <DemoFrame>
      <Board>
        <Plot height={300} label={`The number of solutions of ${text} within each distance of 0`} x={[0, 61]} y={[0, top]} xLabel="distance from 0" yLabel="solutions within that distance">
          {(s) => (
            <g>
              {few === null && slope > 0 && <line x1={s.x(0)} y1={s.y(0)} x2={s.x(60)} y2={s.y(slope * 60)} stroke={INK.other} strokeWidth={2} strokeDasharray="6 5" />}
              <path d={pathThrough(counts.filter(([, n]) => n !== null).flatMap(([r, n], k, a): [number, number][] => [[s.x(r), s.y(k ? a[k - 1][1]! : n!)], [s.x(r), s.y(n!)]]))} stroke={INK.path} strokeWidth={2.5} fill="none" />
              <line x1={s.x(radius)} x2={s.x(radius)} y1={s.box.top} y2={s.box.bottom} stroke={INK.input} strokeWidth={2} />
              <circle cx={s.x(radius)} cy={s.y(now)} r={6} fill={INK.input} stroke={INK.background} strokeWidth={2} />
            </g>
          )}
        </Plot>
        <Key items={[[INK.path, 'counted'], ...(few === null && slope > 0 ? [[INK.other, 'predicted slope'] as [string, string]] : []), [INK.input, 'chosen distance']]} />
      </Board>
      <DemoControls>
        <Chips label="Curves to try" options={SETS.map((s) => ({ value: s.s, label: s.label }))} value={text} onPick={setText} />
        <TextField label="Curve in x and y" value={text} maxLength={60} onChange={setText} error={read.error?.replace(/\.$/, '')} />
        <LabeledSlider label="Distance from 0" value={radius} min={1} max={60} step={1} onValueChange={setRadius} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${now}`} label={now === 1 ? 'meeting point so far' : 'meeting points so far'} />
          <Stat value={few !== null ? 'none' : slope.toFixed(3)} label="new ones per step of 1, in the long run" />
        </div>
        <DemoCallout>
          {read.error ? (
            <>Type a curve that the page can read.</>
          ) : few === null ? (
            <><Verdict good>Infinitely many.</Verdict> The curve meets the complex graph of y = e<sup>x</sup> again and again. The count follows a straight line whose slope you can read off from the powers of y.</>
          ) : few === 0 ? (
            <><Verdict good={false}>Never.</Verdict> An exponential is never 0, and that is the only reason why a curve can miss the graph altogether.</>
          ) : (
            <><Verdict good={null}>Only finitely many.</Verdict> The equation fixes x to a few algebraic values, because the powers of y can be divided out.</>
          )}
        </DemoCallout>
        <DemoNote>Zilber’s wish list says the same for several variables: a system of polynomial equations in some numbers and their exponentials has a solution unless there is a plain reason against it. For one variable this is a theorem. For several, it is still open for the usual exponential.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
