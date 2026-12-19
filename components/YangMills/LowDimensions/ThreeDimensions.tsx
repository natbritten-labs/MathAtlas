'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fitLine, SU2_3D, SU2_3D_CONTINUUM, type Measured } from '@/lib/yang-mills/data';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';

/** √σ = g²√((N² − 1)/8π) for N = 2, in units of g² (Karabali, Kim and Nair, 1998, equation 25). */
const KARABALI_NAIR = Math.sqrt(3 / (8 * Math.PI));

/** SU(2) in three dimensions: published masses in units of g² against the spacing. */
export function ThreeDimensions() {
  const [what, setWhat] = useState<'sqrtSigma' | 'mass'>('sqrtSigma');
  const [keep, setKeep] = useState(6);
  const points = SU2_3D.map((r) => ({ x: 4 / r.beta, y: [(r[what][0] * r.beta) / 4, (r[what][1] * r.beta) / 4] as Measured }));
  const used = points.slice(points.length - keep);
  const fit = fitLine(used)!;
  // The paper quotes its limits in units of g²N.
  const published = SU2_3D_CONTINUUM[what].map((v) => 2 * v) as [number, number];
  const string = what === 'sqrtSigma';
  const range: [number, number] = string ? [0.3, 0.42] : [1.4, 2];
  const bent = fit.chi2 / Math.max(1, fit.dof) > 3;

  return (
    <DemoFrame>
      <Chart
        label={`${string ? 'String tension' : 'Glueball mass'} in units of g squared against spacing`}
        x={[-0.02, 0.92]}
        y={range}
        xLabel="lattice spacing, a·g²"
        yLabel={string ? '√σ/g²' : 'm/g²'}
        height={330}
        yTicks={string ? [0.3, 0.32, 0.34, 0.36, 0.38, 0.4, 0.42] : [1.4, 1.6, 1.8, 2]}
        series={[
          { kind: 'line', color: C.exact, name: 'fit', points: [[0, fit.intercept[0]], [0.92, fit.intercept[0] + 0.92 * fit.slope]] },
          ...(string ? [{ kind: 'line' as const, color: C.open, name: 'Karabali, Kim and Nair', points: [[-0.02, KARABALI_NAIR], [0.92, KARABALI_NAIR]] as const, dashed: true }] : []),
          { kind: 'dots', color: C.faint, points: points.slice(0, points.length - keep).map((p) => [p.x, p.y[0]]), errors: points.slice(0, points.length - keep).map((p) => p.y[1]) },
          { kind: 'dots', color: C.gauge, name: 'lattices used', points: used.map((p) => [p.x, p.y[0]]), errors: used.map((p) => p.y[1]) },
          { kind: 'dots', color: C.exact, points: [[0, fit.intercept[0]]], errors: [fit.intercept[1]], width: 4.5 },
        ]}
      />
      <DemoControls>
        <OptionGroup aria-label="Quantity" options={[{ value: 'sqrtSigma', label: 'String tension √σ' }, { value: 'mass', label: 'Lightest glueball, the gap' }] as const} value={what} onValueChange={setWhat} />
        <LabeledSlider label="Finest lattices used in the fit" value={keep} displayValue={`${keep} of ${points.length}`} min={3} max={points.length} step={1} onValueChange={setKeep} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={fit.intercept[0].toFixed(4)} label={`your limit, ± ${fit.intercept[1].toFixed(4)}`} tone="emerald" />
          <DemoStat value={published[0].toFixed(4)} label={`the paper’s, ± ${published[1].toFixed(4)}`} tone="amber" />
          <DemoStat value={string ? KARABALI_NAIR.toFixed(4) : 'none'} label="analytic estimate" tone="violet" />
        </div>
        <DemoCallout tone={bent ? 'amber' : undefined}>
          {bent ? (
            <><strong>A straight line does not fit these.</strong> χ² is {fit.chi2.toFixed(0)} for {fit.dof} degrees of freedom, so higher powers of the spacing matter. Use fewer coarse lattices.</>
          ) : string ? (
            <><strong>The limit is near {fit.intercept[0].toFixed(3)}, and the analytic estimate is {KARABALI_NAIR.toFixed(3)}.</strong> They differ by {(100 * (KARABALI_NAIR / published[0] - 1)).toFixed(0)}%, far more than the measurement error, so the formula is a good approximation and not the answer.</>
          ) : (
            <><strong>The gap is about {fit.intercept[0].toFixed(2)} g².</strong> In three dimensions g² is itself a mass, so a mass can appear without any running of the coupling. A proof in the continuum is missing here too.</>
          )}
        </DemoCallout>
        <DemoNote>
          Data: Athenodorou and Teper, arXiv:1609.03873 (2016), Table A7, with β = 4/(ag²). The paper extrapolates with more terms than the straight line used here. Estimate: Karabali, Kim and Nair, Physics Letters B 434, 103 (1998).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
