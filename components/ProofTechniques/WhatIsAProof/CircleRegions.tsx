'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Layout, circlePoints, countRegions, genericRegions } from '@/lib/proofs/circle-regions';
import { INK } from '../shared/palette';

/**
 * Points on a circle joined by every chord. The regions are counted from the drawing itself
 * (chords plus crossing points, Euler’s formula), so the reader can watch 1, 2, 4, 8, 16 become
 * 31, and see evenly spaced points lose regions where three chords meet.
 */

const SIZE = 300;
const C = SIZE / 2;
const R = 128;
const LAYOUTS: { value: Layout; label: string }[] = [
  { value: 'random', label: 'Points in general position' },
  { value: 'even', label: 'Evenly spaced points' },
];

export function CircleRegions() {
  const [n, setN] = useState(5);
  const [layout, setLayout] = useState<Layout>('random');
  const [seed, setSeed] = useState(3);
  const points = useMemo(() => circlePoints(n, layout, seed), [n, layout, seed]);
  const count = useMemo(() => countRegions(points), [points]);
  const sx = (x: number) => C + R * x;
  const sy = (y: number) => C - R * y;
  const multiple = count.crossings.filter((c) => c.chords > 2);
  const history = Array.from({ length: n }, (_, k) => k + 1);

  return (
    <DemoFrame>
      <div className="flex justify-center p-2" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          style={{ maxWidth: 380 }}
          role="img"
          aria-label={`${n} points on a circle joined by ${count.chords} chords, cutting the disc into ${count.regions} regions.`}
        >
          <circle cx={C} cy={C} r={R} fill={INK.panel} stroke={INK.object} strokeWidth={2} />
          {points.map((p, i) =>
            points.slice(i + 1).map((q, j) => (
              <line key={`${i}-${j}`} x1={sx(p.x)} y1={sy(p.y)} x2={sx(q.x)} y2={sy(q.y)} stroke={INK.step} strokeWidth={1.3} opacity={0.8} />
            )),
          )}
          {count.crossings.map((c, k) => (
            <circle key={k} cx={sx(c.x)} cy={sy(c.y)} r={c.chords > 2 ? 5 : 2.2} fill={c.chords > 2 ? INK.fails : INK.second} />
          ))}
          {points.map((p, k) => (
            <circle key={k} cx={sx(p.x)} cy={sy(p.y)} r={5} fill={INK.object} stroke={INK.background} strokeWidth={1.5} />
          ))}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Layout" options={LAYOUTS} value={layout} onValueChange={setLayout} />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[200px] flex-1" label="Points on the circle" value={n} min={1} max={12} onValueChange={(v) => setN(Math.round(v))} />
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={layout === 'even'}>
            New random points
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count.regions} label="Regions, counted from the drawing" alarming={count.regions !== count.doubling} />
          <DemoStat value={count.doubling} label="2ⁿ⁻¹, what doubling predicts" />
          <DemoStat value={genericRegions(n)} label="1 + C(n, 2) + C(n, 4)" tone="emerald" />
          <DemoStat value={count.crossings.length} label={multiple.length ? `Crossings (${multiple.length} with 3 or more chords, rose)` : 'Crossings (amber)'} />
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          {history.map((k, i) => {
            const g = genericRegions(k);
            const off = g !== 2 ** (k - 1);
            return (
              <span key={k} style={{ color: off ? INK.fails : undefined }}>
                {i ? ', ' : ''}
                {g}
              </span>
            );
          })}
          {n >= 6 ? '  (doubling would give ' + Array.from({ length: n }, (_, k) => 2 ** k).join(', ') + ')' : ''}
        </p>
        <DemoCallout tone={count.regions !== count.doubling ? 'rose' : undefined}>
          {n <= 5 && layout === 'random' && (
            <>
              {count.regions} regions from {n} point{n === 1 ? '' : 's'}: so far the count doubles each time. Most people would bet on 32 for six points. Add the sixth.
            </>
          )}
          {n <= 5 && layout === 'even' && (
            <>With up to five evenly spaced points no three chords meet at one point, so the count is still {count.regions}, the same as in general position.</>
          )}
          {n >= 6 && multiple.length === 0 && (
            <>
              {count.regions} regions, not {count.doubling}. The doubling was never the rule. Each region is born when a chord is drawn or when two chords cross, and
              four points on the circle fix exactly one crossing, so the count is 1 + C(n, 2) + C(n, 4): a polynomial of degree 4, which no doubling sequence can follow
              for long. By twelve points it is {genericRegions(12)} against 2048.
            </>
          )}
          {n >= 6 && multiple.length > 0 && (
            <>
              Evenly spaced, the points give only {count.regions} regions: {multiple.length} crossing point{multiple.length === 1 ? ' has' : 's have'} three or more chords
              through {multiple.length === 1 ? 'it' : 'them'} (rose), and each such point merges regions that would otherwise be separate. The formula 1 + C(n, 2) +
              C(n, 4) = {genericRegions(n)} assumes no three chords meet, a hypothesis the statement needs.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The count is made from the drawing: regions = 1 + chords + Σ (chords through a crossing − 1), a consequence of Euler’s formula V − E + F = 2. Crossings closer
          together than 10⁻⁷ are treated as one point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
