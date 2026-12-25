'use client';

import React, { useMemo, useState } from 'react';
import { closestPair, rationalPoints } from '@/lib/schanuel/lindemann';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, PixelSvg, plural, small, Stat, whole, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const LIMITS = [1, 5, 13, 25, 50, 100, 200, 500, 1000, 2000];

/** Steps of one radian and points with rational coordinates share the circle and never meet. */
export function TwoKindsOfPoint() {
  const [steps, setSteps] = useState(44);
  const [limit, setLimit] = useState(4);
  const points = useMemo(() => rationalPoints(LIMITS[limit]), [limit]);
  const near = useMemo(() => closestPair(steps, points), [steps, points]);
  const { a, b, c } = near.point;
  const sign = (v: number) => (v < 0 ? `−${-v}` : `${v}`);
  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(440, w)} label={`A circle with ${steps} points one radian apart and ${points.length} points with rational coordinates. The closest pair is ${near.gap.toExponential(1)} radians apart.`}>
          {(w, h) => {
            const [x0, y0, R] = [w / 2, h / 2, Math.min(w, h) / 2 - 34];
            const at = (t: number, r: number): [number, number] => [x0 + r * Math.cos(t), y0 - r * Math.sin(t)];
            return (
              <g>
                <circle cx={x0} cy={y0} r={R} fill="none" stroke={INK.slate} strokeWidth={1.2} />
                {points.map((p, i) => {
                  const [[u, v], [s, t]] = [at(p.angle, R + 3), at(p.angle, R + (points.length > 300 ? 12 : 20))];
                  return <line key={i} x1={u} y1={v} x2={s} y2={t} stroke={INK.algebraic} strokeWidth={points.length > 300 ? 0.8 : 2} />;
                })}
                {Array.from({ length: steps }, (_, k) => {
                  const [[u, v], [s, t]] = [at(k + 1, R - 3), at(k + 1, R - (steps > 200 ? 12 : 20))];
                  return <line key={k} x1={u} y1={v} x2={s} y2={t} stroke={INK.free} strokeWidth={steps > 200 ? 0.8 : 2} />;
                })}
                {steps <= 60 && Array.from({ length: steps }, (_, k) => {
                  const [s, t] = at(k + 1, R - 31);
                  return <text key={k} x={s} y={t + 4} textAnchor="middle" fontSize={10.5} fill={INK.free} opacity={0.8}>{k + 1}</text>;
                })}
                {(() => {
                  const [s, t] = at(near.point.angle, R);
                  return <circle cx={s} cy={t} r={9} fill="none" stroke={INK.path} strokeWidth={2.5} />;
                })()}
                <text x={x0} y={y0 - 6} textAnchor="middle" fontSize={13} fill={INK.dim}>closest pair</text>
                <text x={x0} y={y0 + 16} textAnchor="middle" fontSize={15} fontWeight={600} fill={INK.path}>{near.gap < 1e-3 ? near.gap.toFixed(9) : near.gap.toFixed(5)} rad</text>
              </g>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.free, 'inside: steps of 1 radian'], [INK.algebraic, 'outside: rational coordinates'], [INK.path, 'the closest pair']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Steps of one radian" value={steps} min={1} max={800} onValueChange={setSteps} />
        <LabeledSlider label="Largest denominator of a rational point" value={limit} displayValue={LIMITS[limit]} min={0} max={LIMITS.length - 1} onValueChange={setLimit} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={whole(points.length)} label="points with rational coordinates" />
          <Stat value={withMath(small(near.gap, 1))} label="closest approach, in radians" />
        </div>
        <DemoCallout>
          Step {near.n} comes within {withMath(small(near.gap, 1))} radians of the point ({c === 1 ? sign(a) : `${sign(a)}/${c}`}, {c === 1 ? sign(b) : `${sign(b)}/${c}`}). It never lands there. An angle of {plural(near.n, 'radian')} is an algebraic number, so by Lindemann’s theorem its cosine and sine are transcendental. {near.n === 355 || near.n === 22 || near.n === 44 ? `This is an old friend: ${near.n === 355 ? '355/113' : '22/7'} is close to π.` : ''}
        </DemoCallout>
        <DemoNote>Add as many of either kind as you like. Both sets come arbitrarily close to every point of the circle, and the only point they would share is the start, at angle 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
