'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, linear } from '@/components/CollatzConjecture/shared/chart';
import { boxDimension, candidateSet, dyadicRadii, parabolicCounts, type CandidateSet } from '@/lib/navier-stokes/regularity';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Measuring a possible set of singularities with boxes r wide and r² long in time, the shape that
 * Navier–Stokes scaling respects, and comparing its dimension with the Caffarelli–Kohn–Nirenberg limit.
 */

const OPTIONS: { value: CandidateSet; label: string }[] = [
  { value: 'point', label: 'One point' },
  { value: 'space-segment', label: 'A line, for an instant' },
  { value: 'time-segment', label: 'A point that lasts' },
  { value: 'parabola', label: 'A moving point' },
  { value: 'cantor-space', label: 'Cantor dust in space' },
  { value: 'cantor-time', label: 'Cantor dust in time' },
];
const EXACT: Record<CandidateSet, number> = {
  point: 0,
  'space-segment': 1,
  'time-segment': 2,
  parabola: 2,
  'cantor-space': Math.log(2) / Math.log(3),
  'cantor-time': (2 * Math.log(2)) / Math.log(3),
};
const RADII = dyadicRadii(3, 7);

export function ParabolicBoxes() {
  const [kind, setKind] = useState<CandidateSet>('space-segment');
  const [level, setLevel] = useState(3);
  const points = useMemo(() => candidateSet(kind), [kind]);
  const counts = useMemo(() => parabolicCounts(points, RADII), [points]);
  const dim = boxDimension(RADII, counts);
  const r = 2 ** -level;
  const boxes = useMemo(() => {
    const seen = new Map<string, [number, number]>();
    for (const p of points) {
      const i = Math.floor(p.x / r);
      const j = Math.floor(p.t / (r * r));
      seen.set(`${i},${j}`, [i, j]);
    }
    return [...seen.values()];
  }, [points, r]);
  const exact = EXACT[kind];
  const ruledOut = exact >= 1;

  const callout = `Covering this set takes ${boxes.length.toLocaleString('en-US')} ${boxes.length === 1 ? 'box' : 'boxes'} of width ${fmt(r)}. ${
    kind === 'point'
      ? 'A point needs one box at any size, so its dimension is 0. Isolated singular points are allowed by the theorem.'
      : kind === 'space-segment'
        ? 'Halving the width doubles the number, so its dimension is 1, the borderline. The theorem says the one-dimensional measure is zero, so a whole line of singularities, even for an instant, is ruled out.'
        : kind === 'cantor-space'
          ? `Its dimension is ${fmt(exact)}, less than 1. Dust this thin is allowed: partial regularity does not rule it out.`
          : kind === 'cantor-time'
            ? `In time every halving of the width needs boxes a quarter as long, so the same dust counts double: dimension ${fmt(exact)}, above 1. The theorem rules it out.`
            : 'Halving the width makes each box four times shorter in time, so it takes four times as many: dimension 2. A singularity cannot persist, whether it stays put or moves.'
  }`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(320, w * 0.85)} label="The candidate set in space and time, covered by parabolic boxes.">
          {(w, h) => {
            const X = linear(0, 1, 30, w - 8);
            const T = linear(0, 1, h - 30, 8);
            return (
              <>
                <rect x={X(0)} y={T(1)} width={X(1) - X(0)} height={T(0) - T(1)} fill="none" stroke={INK.grid} />
                {boxes.slice(0, 5000).map(([i, j]) => (
                  <rect key={`${i},${j}`} x={X(i * r)} y={T((j + 1) * r * r)} width={Math.max(1.5, X(r) - X(0))} height={Math.max(0.6, T(0) - T(r * r))} fill={ruledOut ? INK.dissipation : INK.energy} fillOpacity={0.35} stroke={ruledOut ? INK.dissipation : INK.energy} strokeWidth={level > 4 ? 0.2 : 0.7} />
                ))}
                {points
                  .filter((_, i) => i % Math.max(1, Math.floor(points.length / 500)) === 0)
                  .map((p, i) => (
                    <circle key={i} cx={X(p.x)} cy={T(p.t)} r={kind === 'point' ? 3.5 : 1.1} fill={INK.highlight} />
                  ))}
                <text x={(X(0) + X(1)) / 2} y={h - 10} textAnchor="middle" fontSize={12} fill={INK.text}>
                  space (one direction)
                </text>
                <text x={14} y={h / 2} textAnchor="middle" fontSize={12} fill={INK.text} transform={`rotate(-90 14 ${h / 2})`}>
                  time
                </text>
              </>
            );
          }}
        </PixelSvg>
        <LineChart
          label="Number of boxes against one over the box width, on logarithmic scales."
          series={[
            { points: RADII.map((q) => [1 / q, (1 / q) * (counts[0] * RADII[0])] as [number, number]), color: INK.exact, dashed: true, label: 'dimension 1: the limit' },
            { points: RADII.map((q, i) => [1 / q, counts[i]] as [number, number]), color: ruledOut ? INK.dissipation : INK.energy, dots: true, label: 'boxes needed' },
          ]}
          logX
          logY
          xDomain={[6, 170]}
          yDomain={[0.7, 3e4]}
          height={(w) => Math.min(320, Math.max(230, w * 0.8))}
          xLabel="1/width"
          formatX={(v) => String(Math.round(10 ** v))}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Candidate singular set" options={OPTIONS} value={kind} onValueChange={setKind} />
        <LabeledSlider label="Box size: each step halves the width and quarters the duration" value={level} min={2} max={6} displayValue={`1/${2 ** level}`} onValueChange={(v) => setLevel(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={boxes.length.toLocaleString('en-US')} label="Boxes at this size" />
          <DemoStat value={Math.max(0, dim).toFixed(2)} label={`Dimension from counting (exact: ${fmt(exact)})`} tone="amber" />
          <DemoStat value={ruledOut ? 'ruled out' : 'allowed'} label="By the 1982 theorem" tone={ruledOut ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Boxes are r wide and r² long in time. The measured dimension is the slope of the solid line, fitted over widths 1/8 to 1/128, so it is approximate. Only one
          direction of space is drawn.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
