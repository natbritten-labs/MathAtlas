'use client';

import React, { useMemo, useState } from 'react';
import { ballSlice, ballVolume, cubeShare } from '@/lib/measure-theory/products';
import { sci } from '@/components/QuantumMechanics/shared/kit';
import { Board, axes, curve, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, clamp, disc, fmt, line, percent } from '../shared/kit';

const MOST = 30;

export function BallsBySlices() {
  const [n, setN] = useState(3);
  const [cap, setCap] = useState(0.3);
  // The slices are proportional to (1 − t²)^((n−1)/2); compare each with the widest one.
  const shape = useMemo(() => Array.from({ length: 401 }, (_, i): [number, number] => { const t = i / 200 - 1; return [t, ballSlice(n, t) / ballVolume(n - 1)]; }), [n]);
  const total = shape.reduce((s, p) => s + p[1], 0);
  const inBand = shape.filter(([t]) => Math.abs(t) <= cap + 1e-9).reduce((s, p) => s + p[1], 0) / total;
  const V = ballVolume(n);
  const slices = (pen: Pen) => {
    axes(pen, [-1, -0.5, 0, 0.5, 1], [0, 0.5, 1], { yName: 'size of the slice, widest = 1', xName: 'height of the slice', fx: (v) => String(v).replace('-', '−') });
    curve(pen, shape, INK.set, { width: 2.5, base: 0, fill: 'rgba(251,113,133,0.12)' });
    curve(pen, shape.filter(([t]) => Math.abs(t) <= cap + 1e-9), INK.mass, { width: 3, base: 0, fill: INK.massSoft });
  };
  const chart = (pen: Pen) => {
    axes(pen, [1, 5, 10, 15, 20, 25, 30], [0, 2, 4, 6], { yName: 'volume of the ball of radius 1', xName: 'dimension' });
    curve(pen, Array.from({ length: (MOST - 1) * 4 + 1 }, (_, i) => [1 + i / 4, ballVolume(1 + i / 4)] as [number, number]), INK.setSoft, { width: 1.5 });
    for (let k = 1; k <= MOST; k++) {
      line(pen.ctx, pen.x(k), pen.y(0), pen.x(k), pen.y(ballVolume(k)), k === n ? INK.inner : INK.setSoft, k === n ? 3 : 2);
      disc(pen.ctx, pen.x(k), pen.y(ballVolume(k)), k === n ? 6 : 3.5, k === n ? INK.inner : INK.set);
    }
  };
  return (
    <DemoFrame>
      <Board view={[-1.02, 1.02, 0, 1.08]} height={260} margin={{ left: 32, right: 16, top: 28, bottom: 40 }} draw={slices} label="Sizes of the slices of a ball" handles={[{ id: 'band', label: 'edge of the band about the middle', x: cap, y: 0, axis: 'x', colour: INK.mass, step: 0.01, says: fmt(cap, 2), onMove: (x) => setCap(clamp(Math.round(100 * x) / 100, 0.01, 1)) }]} />
      <Board view={[0.4, MOST + 0.6, 0, 5.8]} height={240} margin={{ left: 32, right: 16, top: 28, bottom: 40 }} draw={chart} onTap={(x) => setN(clamp(Math.round(x), 1, MOST))} cursorStep={1 / MOST} label="Volume of the ball in each dimension. Tap to choose a dimension." />
      <DemoControls>
        <LabeledSlider label="Dimension" value={n} min={1} max={MOST} onValueChange={setN} />
        <LabeledSlider label="Band about the middle" displayValue={`−${fmt(cap, 2)} to ${fmt(cap, 2)}`} value={cap} min={0.01} max={1} step={0.01} onValueChange={setCap} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={V < 0.01 ? sci(V) : fmt(V, 4)} label={`volume in dimension ${n}`} />
          <DemoStat value={cubeShare(n) < 1e-4 ? sci(cubeShare(n)) : percent(cubeShare(n), 2)} label="share of the cube around it" />
          <DemoStat value={percent(inBand)} label="of the ball lies in the band" />
        </div>
        <DemoCallout>
          {n === 1
            ? 'In dimension 1 the ball is a stretch of length 2, and each slice is a point.'
            : n <= 3
              ? `${n === 2 ? 'The disc: stack its chords and get π.' : 'The solid ball: stack its discs and get 4π/3.'} Each ball is a stack of balls one dimension lower, so Fubini’s theorem climbs from one dimension to the next.`
              : n === 5
                ? 'This is the largest of them all. From here on the volumes fall.'
                : n < 13
                  ? 'The slices away from the middle count for less and less. Raise the dimension and watch the bell grow narrower.'
                  : `The ball is a vanishing part of its cube, and ${percent(inBand)} of it lies within ${fmt(cap, 2)} of the middle. In high dimensions nearly all of a ball is close to its equator, whichever way you cut it.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
