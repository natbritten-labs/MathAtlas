'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { countAbove, ROTH_MU_MIN } from '@/lib/diophantine/roth';
import { INK, drawAxes, drawCurve, intTicks, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { NumberPicker } from '../shared/NumberPicker';
import { ROTH_NUMBERS, useRothSearch } from './useRothSearch';

/**
 * The number of p/q with |α − p/q| < q^(−μ), as a function of μ, for four horizons. Each curve is
 * finite (Roth); the curves for larger horizons only differ from the smaller ones where a solution
 * lies between them.
 */

const HORIZONS = [
  { L: 3, colour: INK.muted, label: 'q ≤ 10³' },
  { L: 10, colour: INK.semi, label: 'q ≤ 10¹⁰' },
  { L: 30, colour: INK.data, label: 'q ≤ 10³⁰' },
  { L: 100, colour: INK.convergent, label: 'q ≤ 10¹⁰⁰' },
];
const MU_MAX = 3;

export function CountByExponent() {
  const [id, setId] = useState<NumberId>('cbrt2');
  const [mu, setMu] = useState(2.2);
  const search = useRothSearch(id);

  const curves = useMemo(
    () =>
      HORIZONS.map((h) => {
        const pts: [number, number][] = [];
        for (let m = ROTH_MU_MIN; m <= MU_MAX + 1e-9; m += 0.005) pts.push([m, countAbove(search.solutions, m, h.L)]);
        return pts;
      }),
    [search]
  );
  const yMax = Math.max(4, ...curves.flat().map((p) => p[1])) * 1.1;
  const counts = HORIZONS.map((h) => countAbove(search.solutions, mu, h.L));
  const newFar = counts[3] - counts[1];

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [ROTH_MU_MIN, MU_MAX], [0, yMax], { left: 40, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(2, MU_MAX, 5).filter((t) => t >= ROTH_MU_MIN), intTicks(0, yMax, 5), { xLabel: 'exponent μ', yLabel: 'solutions' });
      curves.forEach((pts, i) => {
        // as a step function
        const step: [number, number][] = [];
        pts.forEach(([x, y], j) => {
          if (j > 0) step.push([x, pts[j - 1][1]]);
          step.push([x, y]);
        });
        drawCurve(ctx, plot, step, HORIZONS[i].colour, i === 3 ? 2.5 : 1.5);
      });
      drawCurve(ctx, plot, [[mu, 0], [mu, yMax]], INK.bound, 1, [5, 4]);
    },
    [curves, yMax, mu]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[270px] w-full rounded" role="img" aria-label="Number of solutions against the exponent, for four horizons" />
        <div className="grid grid-cols-2 content-start gap-3">
          {HORIZONS.map((h, i) => (
            <DemoStat key={h.L} value={counts[i]} label={`${h.label}, μ = ${mu.toFixed(2)}`} />
          ))}
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={ROTH_NUMBERS} />
        <LabeledSlider label="exponent μ" min={ROTH_MU_MIN} max={MU_MAX} step={0.01} value={mu} displayValue={mu.toFixed(2)} onValueChange={setMu} />
        <Legend>
          {HORIZONS.map((h) => (
            <Key key={h.L} colour={h.colour}>
              {h.label}
            </Key>
          ))}
          <Key colour={INK.bound} dashed>
            the chosen μ
          </Key>
        </Legend>
        <DemoCallout tone={newFar === 0 ? 'emerald' : 'amber'}>
          At μ = {mu.toFixed(2)}, {NUMBERS[id].label} has {counts[1]} solutions with q ≤ 10¹⁰ and {counts[3]} with q ≤ 10¹⁰⁰.{' '}
          {newFar === 0
            ? 'Ninety more orders of magnitude added nothing. That is evidence, not proof: Roth’s theorem says the full count is finite, but no known bound says a solution cannot turn up at 10¹⁰⁰⁰.'
            : `${newFar} solution${newFar === 1 ? '' : 's'} turned up beyond 10¹⁰, from an unusually large partial quotient. The count is still finite, and still nobody can say whether the list is now complete.`}{' '}
          The curves rise steeply as μ falls towards 2, where the count becomes infinite.
        </DemoCallout>
        <DemoNote>
          The same exhaustive search as in the Count the Solutions demo, read off for every μ from 2.05 to 3 at once. Every curve is a step function: it drops by one each time
          μ passes the exponent of a solution.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
