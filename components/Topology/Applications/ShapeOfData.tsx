'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type CloudKind, MAX_POINTS, bettiAt, ripsPersistence, samplePoints } from '@/lib/topology/persistence';

/**
 * The shape of a point cloud. Join points closer than ε, fill triangles whose sides are all
 * shorter than ε, and count components and loops as ε grows. Features that last over a long range
 * of ε (long bars) are the shape; short bars are noise. The clouds are synthetic, and say so.
 */

const SIZE = 360;
const sx = (v: number) => SIZE / 2 + v * (SIZE / 2.5);
const sy = (v: number) => SIZE / 2 - v * (SIZE / 2.5);
const MAX_EPS = 1.4;
const MAX_TRIANGLES_DRAWN = 2500;

export function ShapeOfData() {
  const [kind, setKind] = useState<CloudKind>('circle');
  const [count, setCount] = useState(30);
  const [noise, setNoise] = useState(0.05);
  // Seed 4 gives an evenly spread default circle, so the loop is easy to see.
  const [seed, setSeed] = useState(4);
  const [eps, setEps] = useState(0.45);

  const points = useMemo(() => samplePoints(kind, count, noise, seed), [kind, count, noise, seed]);
  const diagram = useMemo(() => ripsPersistence(points), [points]);
  const [b0, b1] = bettiAt(diagram, eps);
  const edges = diagram.edges.filter((e) => e[2] <= eps);
  const triangles = useMemo(() => {
    const out: [number, number, number][] = [];
    const n = points.length;
    const d = (i: number, j: number) => Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
    for (let i = 0; i < n && out.length < MAX_TRIANGLES_DRAWN; i++)
      for (let j = i + 1; j < n; j++) {
        if (d(i, j) > eps) continue;
        for (let k = j + 1; k < n; k++) if (d(i, k) <= eps && d(j, k) <= eps) out.push([i, j, k]);
      }
    return out.slice(0, MAX_TRIANGLES_DRAWN);
  }, [points, eps]);

  const bars = [...diagram.h0.filter((b) => b.death > 1e-9).map((b) => ({ ...b, dim: 0 })), ...diagram.h1.map((b) => ({ ...b, dim: 1 }))];
  bars.sort((a, b) => a.dim - b.dim || b.death - b.birth - (a.death - a.birth));
  const shownBars = bars.slice(0, 60);
  const BW = 600;
  const rowH = Math.max(3, Math.min(8, 180 / Math.max(1, shownBars.length)));
  const BH = shownBars.length * rowH + 36;
  const bx = (v: number) => 20 + (Math.min(v, MAX_EPS) / MAX_EPS) * (BW - 40);
  const longest = diagram.h1[0];

  let message: string;
  if (b0 > 1 && b1 === 0) message = `At ε = ${eps.toFixed(2)} the cloud is still ${b0} separate clusters. Grow ε and they merge: each merge ends one sky bar.`;
  else if (b1 > 0)
    message = `At ε = ${eps.toFixed(2)}: ${b0} component${b0 === 1 ? '' : 's'} and ${b1} loop${b1 === 1 ? '' : 's'}. ${longest && longest.death - longest.birth > 0.4 ? `The longest amber bar lives from ${longest.birth.toFixed(2)} to ${longest.death.toFixed(2)}: a hole that persists that long is a real feature of the data, not noise.` : 'The loops are short-lived: noise rather than shape.'}`;
  else if (longest && eps < longest.birth)
    message = `At ε = ${eps.toFixed(2)} the cloud is one piece but the ring has not closed yet. Grow ε past ${longest.birth.toFixed(2)} and the loop appears.`;
  else if (longest) message = `At ε = ${eps.toFixed(2)} everything is one component with no loops left. Slide ε back to find the range where the hole showed.`;
  else message = `At ε = ${eps.toFixed(2)} everything is one component, and at no scale does a loop appear: this cloud has no hole.`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 md:grid-cols-[minmax(0,360px)_1fr]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="A synthetic point cloud with the edges and triangles of the Rips complex at the chosen scale">
          {triangles.map(([i, j, k], t) => (
            <polygon key={t} points={[i, j, k].map((q) => `${sx(points[q][0])},${sy(points[q][1])}`).join(' ')} fill={INK.space} fillOpacity={0.06} />
          ))}
          {edges.map(([i, j], k) => (
            <line key={k} x1={sx(points[i][0])} y1={sy(points[i][1])} x2={sx(points[j][0])} y2={sy(points[j][1])} stroke={INK.path} strokeOpacity={0.45} strokeWidth={1} />
          ))}
          {points.map(([x, y], k) => (
            <circle key={k} cx={sx(x)} cy={sy(y)} r={3.5} fill={INK.space} />
          ))}
        </svg>
        <svg viewBox={`0 0 ${BW} ${BH}`} width="100%" className="block self-start rounded" style={{ background: INK.background }} role="img" aria-label="The barcode: one bar per component (sky) and per loop (amber), from the scale it appears to the scale it disappears">
          {shownBars.map((b, k) => (
            <line key={k} x1={bx(b.birth)} x2={bx(b.death)} y1={14 + k * rowH} y2={14 + k * rowH} stroke={b.dim ? INK.image : INK.path} strokeWidth={Math.max(2, rowH - 2)} strokeLinecap="round" />
          ))}
          <line x1={bx(eps)} x2={bx(eps)} y1={4} y2={BH - 20} stroke={INK.highlight} strokeWidth={1.5} />
          {[0, 0.5, 1].map((v) => (
            <text key={v} x={bx(v)} y={BH - 6} fontSize={11} textAnchor="middle" fill={INK.dim}>
              {v}
            </text>
          ))}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={b0} label="components at ε (β₀)" />
          <DemoStat value={b1} label="loops at ε (β₁)" />
          <DemoStat value={longest ? (longest.death - longest.birth).toFixed(2) : '—'} label="longest loop bar" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider label="scale ε" value={eps} min={0} max={MAX_EPS} step={0.01} displayValue={eps.toFixed(2)} onValueChange={setEps} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="points" value={count} min={8} max={MAX_POINTS} onValueChange={setCount} />
          <LabeledSlider label="noise" value={noise} min={0} max={0.2} step={0.01} displayValue={noise.toFixed(2)} onValueChange={setNoise} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Cloud"
            options={[
              { value: 'circle', label: 'Circle' },
              { value: 'annulus', label: 'Ring' },
              { value: 'two-circles', label: 'Two circles' },
              { value: 'blob', label: 'Blob' },
            ]}
            value={kind}
            onValueChange={setKind}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New sample</ActionButton>
        </div>
        <DemoNote>
          Synthetic clouds, sampled at random around the chosen shape with Gaussian noise. Components are tracked by union–find as edges are added; loops by
          reducing the triangle boundary matrix mod 2 (the standard persistence algorithm). The barcode shows up to 60 bars, longest first; the component that
          never dies is left out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
