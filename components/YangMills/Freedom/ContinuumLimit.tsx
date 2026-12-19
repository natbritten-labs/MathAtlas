'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fitLine, GLUEBALLS_BY_N, massRatio, SU2_4D, SU3_4D } from '@/lib/yang-mills/data';
import { twoLoopSpacing } from '@/lib/yang-mills/running';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';

const ROWS = { '2': SU2_4D, '3': SU3_4D } as const;
/** ħc/√σ in femtometres with √σ = 440 MeV. */
const FM = 197.327 / 440;

/** Published lattice masses: each shrinks to zero in lattice units, while their ratio settles. */
export function ContinuumLimit() {
  const [n, setN] = useState<'2' | '3'>('2');
  const [skip, setSkip] = useState(0);
  const rows = ROWS[n];
  const used = rows.slice(skip);
  const ratios = rows.map((r) => ({ x: r.sqrtSigma[0] ** 2, y: massRatio(r) }));
  const fit = fitLine(ratios.slice(skip))!;
  const published = GLUEBALLS_BY_N.find((g) => g.n === Number(n))!.masses['0++']!;
  const finest = rows[rows.length - 1];
  const scale = finest.sqrtSigma[0] / twoLoopSpacing(Number(n), finest.beta);
  const b0 = rows[0].beta;
  const span: [number, number] = [b0 - 0.06, finest.beta + 0.06];
  const right = ratios[0].x * 1.1;
  const off = Math.abs(fit.intercept[0] - published[0]) / Math.hypot(fit.intercept[1], published[1]);

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="Mass and string tension in lattice units against coupling"
          x={span}
          y={[0.05, 2]}
          logY
          xLabel="β"
          yLabel="in units of 1/a"
          height={310}
          yTicks={[0.05, 0.1, 0.2, 0.5, 1, 2]}
          formatY={(v) => String(v)}
          series={[
            { kind: 'dots', color: C.gauge, name: 'glueball mass am', points: rows.map((r) => [r.beta, r.mass[0]]), errors: rows.map((r) => r.mass[1]) },
            { kind: 'dots', color: C.matter, name: 'string a√σ', points: rows.map((r) => [r.beta, r.sqrtSigma[0]]), errors: rows.map((r) => r.sqrtSigma[1]) },
            { kind: 'line', color: C.open, name: 'two-loop formula', dashed: true, points: Array.from({ length: 50 }, (_, i) => span[0] + ((span[1] - span[0]) * i) / 49).map((b) => [b, scale * twoLoopSpacing(Number(n), b)]) },
          ]}
        />
        <Chart
          label="Ratio of mass to string tension against the spacing squared"
          x={[-right * 0.04, right]}
          y={[2, 4.4]}
          xLabel="spacing squared, a²σ"
          yLabel="ratio m/√σ"
          height={310}
          series={[
            { kind: 'line', color: C.exact, name: 'fit', points: [[0, fit.intercept[0]], [right, fit.intercept[0] + fit.slope * right]] },
            { kind: 'dots', color: C.faint, points: ratios.slice(0, skip).map((r) => [r.x, r.y[0]]), errors: ratios.slice(0, skip).map((r) => r.y[1]) },
            { kind: 'dots', color: C.gauge, name: 'lattices used', points: ratios.slice(skip).map((r) => [r.x, r.y[0]]), errors: ratios.slice(skip).map((r) => r.y[1]) },
            { kind: 'dots', color: C.exact, name: 'extrapolated to a = 0', points: [[0, fit.intercept[0]]], errors: [fit.intercept[1]], width: 4.5 },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Gauge group" options={[{ value: '2', label: 'SU(2)' }, { value: '3', label: 'SU(3)' }] as const} value={n} onValueChange={setN} />
        <LabeledSlider label="Leave out the coarsest lattices" value={skip} displayValue={skip === 0 ? 'keep all' : `drop ${skip}`} min={0} max={rows.length - 3} step={1} onValueChange={setSkip} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={fit.intercept[0].toFixed(3)} label={`m/√σ at zero spacing, ± ${fit.intercept[1].toFixed(3)}`} tone="emerald" />
          <DemoStat value={published[0].toFixed(3)} label={`the paper’s own value, ± ${published[1].toFixed(3)}`} tone="amber" />
          <DemoStat value={`${(finest.sqrtSigma[0] * FM).toFixed(3)} fm`} label="finest spacing here" tone="blue" />
        </div>
        <DemoCallout>
          {skip === 0 && fit.chi2 / fit.dof > 2 ? (
            <><strong>The coarsest lattices bend the line.</strong> The fit has χ² = {fit.chi2.toFixed(1)} for {fit.dof} degrees of freedom. Errors beyond a² matter there, so leave a point or two out.</>
          ) : (
            <><strong>Two numbers shrink, and their ratio stays.</strong> Between the coarsest and finest lattices am falls by a factor of {(rows[0].mass[0] / finest.mass[0]).toFixed(1)}. The ratio from {used.length} lattices tends to {fit.intercept[0].toFixed(2)}, {off < 1.5 ? 'in agreement with' : `${off.toFixed(1)} standard errors from`} the published continuum value.</>
          )}
        </DemoCallout>
        <DemoNote>
          Data: Athenodorou and Teper, arXiv:2106.00364 (2021), Tables 1 and 2, six couplings for each group. The paper fits more data than these. The violet curve is fixed to the finest point, and its slope misses: at these spacings two loops in the bare coupling are not yet accurate, although ratios already are.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
