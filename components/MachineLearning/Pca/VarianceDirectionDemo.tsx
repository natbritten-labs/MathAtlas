'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { mulberry32, randn } from '@/lib/rl/random';
import { covariance, pca, varianceAlong } from '@/lib/machine-learning/pca';
import { PlaneView, Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * A cloud of 200 points and a direction you turn. Each point's projection onto the direction is
 * marked on the line; the chart plots the variance of those projections, uᵀCu, against the angle.
 * Its maximum is the largest eigenvalue of C, reached at the first eigenvector.
 */

const R = 2.2;
const DOMAIN = { x0: -R, x1: R, y0: -R, y1: R };
const deg = (r: number) => (r * 180) / Math.PI;

export function VarianceDirectionDemo() {
  const [angle, setAngle] = useState(100);
  const [stretch, setStretch] = useState(3);
  const [tilt, setTilt] = useState(30);
  const points = useMemo(() => {
    const rng = mulberry32(7);
    const t = (tilt * Math.PI) / 180;
    return Array.from({ length: 200 }, () => {
      const a = randn(rng) * 0.42 * Math.sqrt(stretch);
      const b = (randn(rng) * 0.42) / Math.sqrt(stretch);
      return [Math.cos(t) * a - Math.sin(t) * b, Math.sin(t) * a + Math.cos(t) * b];
    });
  }, [stretch, tilt]);
  const C = useMemo(() => covariance(points), [points]);
  const p = useMemo(() => pca(points), [points]);
  const u = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const v = varianceAlong(C, u);
  const curve = useMemo(
    () => Array.from({ length: 181 }, (_, a) => [a, varianceAlong(C, [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)])] as const),
    [C],
  );
  const [l1, l2] = p.variances;
  const pc1Angle = ((deg(Math.atan2(p.components[0][1], p.components[0][0])) % 180) + 180) % 180;
  const off = Math.min(Math.abs(angle - pc1Angle), 180 - Math.abs(angle - pc1Angle));
  const [mx, my] = p.mean;

  let callout: React.ReactNode;
  if (off < 3)
    callout = (
      <>
        You have found the first principal component: the variance along it is {v.toFixed(3)}, the largest eigenvalue λ₁ of the covariance matrix, and no direction does better.
        The direction at right angles carries the rest, λ₂ = {l2.toFixed(3)}; together they make the total variance {(l1 + l2).toFixed(3)}, which no rotation changes.
      </>
    );
  else if (Math.abs(off - 90) < 3)
    callout = (
      <>
        This is the direction of least variance, {v.toFixed(3)} = λ₂: the projections bunch up. Dropping this direction loses the least information about where the points are,
        which is what PCA does when it compresses.
      </>
    );
  else
    callout = (
      <>
        Variance along this direction: {v.toFixed(3)}, between λ₂ = {l2.toFixed(3)} and λ₁ = {l1.toFixed(3)}. Turn the direction to find the peak of the curve; it is {off.toFixed(0)}°
        away.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={DOMAIN}
          label="A cloud of points, a chosen direction through its mean, and each point's projection onto that direction"
          points={points.map(([x, y]) => ({ x, y, fill: INK.train, r: 2.6 }))}
          onTap={(x, y) => setAngle(Math.round(((deg(Math.atan2(y - my, x - mx)) % 180) + 180) % 180))}
        >
          {({ sx, sy }) => {
            const ends = [-R * 1.5, R * 1.5].map((t) => [mx + t * u[0], my + t * u[1]]);
            const arrow = (c: number[], len: number, colour: string, key: string) => (
              <line key={key} x1={sx(mx)} y1={sy(my)} x2={sx(mx + c[0] * len)} y2={sy(my + c[1] * len)} stroke={colour} strokeWidth={3} strokeLinecap="round" />
            );
            return (
              <g>
                <line x1={sx(ends[0][0])} y1={sy(ends[0][1])} x2={sx(ends[1][0])} y2={sy(ends[1][1])} stroke={INK.model} strokeWidth={2} />
                {points.map(([x, y], i) => {
                  const t = (x - mx) * u[0] + (y - my) * u[1];
                  return <circle key={i} cx={sx(mx + t * u[0])} cy={sy(my + t * u[1])} r={2} fill={INK.model} opacity={0.7} />;
                })}
                {arrow(p.components[0], 2 * Math.sqrt(l1), INK.truth, 'a')}
                {arrow(p.components[1], 2 * Math.sqrt(l2), INK.truth, 'b')}
              </g>
            );
          }}
        </PlaneView>
        <Legend
          items={[
            { colour: INK.train, label: 'data' },
            { colour: INK.model, label: 'your direction and the projections onto it' },
            { colour: INK.truth, label: 'eigenvectors, length 2√λ', line: true },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Direction" value={angle} displayValue={`${angle}°`} min={0} max={179} step={1} onValueChange={(a) => setAngle(Math.round(a))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="How elongated the cloud is" value={stretch} displayValue={`${stretch.toFixed(1)}×`} min={1} max={8} step={0.1} onValueChange={setStretch} />
          <LabeledSlider label="Tilt of the cloud" value={tilt} displayValue={`${tilt}°`} min={0} max={179} step={1} onValueChange={(a) => setTilt(Math.round(a))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={v.toFixed(3)} label="variance along your direction" />
          <DemoStat value={l1.toFixed(3)} label="λ₁, the largest eigenvalue" />
          <DemoStat value={`${Math.round(pc1Angle)}°`} label="first component's direction" />
        </div>
        <LineChart
          label="Variance of the projections against the angle of the direction"
          xLabel="direction (degrees)"
          yLabel="variance"
          xDomain={[0, 180]}
          yDomain={[0, l1 * 1.15]}
          vLines={[{ x: angle, colour: INK.pick }]}
          series={[
            { points: curve, colour: INK.model },
            { points: [[0, l1], [180, l1]], colour: INK.truth, dashed: true },
            { points: [[0, l2], [180, l2]], colour: INK.truth, dashed: true },
          ]}
        />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap the plane to point the direction at the tap, or use the slider. Dashed amber lines in the chart are the two eigenvalues of the sample covariance matrix C.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
