'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { advanceSu2Sim, makeSu2Sim, su2AveragePlaquette, su2Plaquette2D, type Su2Sim } from '@/lib/qft/lattice-gauge';
import { meanAndError } from '@/lib/qft/numerics';
import { SU2_3D, SU2_4D } from '@/lib/yang-mills/data';
import { su2StrongPlaquette, su2WeakPlaquette } from '@/lib/yang-mills/lattice';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

type Dim = '2' | '3' | '4';
const SETUP: Record<Dim, { dims: number[]; max: number }> = {
  '2': { dims: [24, 24], max: 10 },
  '3': { dims: [8, 8, 8], max: 10 },
  '4': { dims: [6, 6, 6, 6], max: 3.2 },
};
const COUNT = 20;
const WARM = 20;

interface Scan {
  sim: Su2Sim;
  betas: number[];
  values: number[];
  points: { beta: number; mean: number; error: number }[];
  sweeps: number;
}

function step(s: Scan): boolean {
  const beta = s.betas[s.points.length];
  if (beta === undefined) return false;
  s.sim.beta = beta;
  if (!advanceSu2Sim(s.sim, s.sim.lat.volume)) return true;
  s.values.push(su2AveragePlaquette(s.sim.lat, s.sim.links));
  if (s.values.length >= WARM + s.sweeps) {
    s.points.push({ beta, ...meanAndError(Float64Array.from(s.values.slice(WARM)), 10) });
    s.values = [];
  }
  return s.points.length < s.betas.length;
}

/** Measure the average plaquette across couplings and compare it with both expansions and with published values. */
export function PlaquetteScan() {
  const ref = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState<Dim>('4');
  const [sweeps, setSweeps] = useState('40');
  const [at, setAt] = useState(0.7);
  const d = Number(dim);
  const { dims, max } = SETUP[dim];
  const { sim, finished } = useSimulation<Scan>(
    ref,
    `${dim}-${sweeps}`,
    () => ({ sim: makeSu2Sim(dims, 0, 77, 'hot'), betas: Array.from({ length: COUNT }, (_, i) => ((i + 1) * max) / COUNT), values: [], points: [], sweeps: Number(sweeps) }),
    step,
  );
  const published = (dim === '4' ? SU2_4D : dim === '3' ? SU2_3D : []).filter((r) => r.beta <= max);
  const curve = (f: (b: number) => number, lo: number) => Array.from({ length: 121 }, (_, i) => lo + ((max - lo) * i) / 120).map((b) => [b, f(b)] as const).filter(([, y]) => y <= 1 && y >= 0);
  const index = Math.min(COUNT - 1, Math.max(0, Math.round(at * COUNT) - 1));
  const beta = ((index + 1) * max) / COUNT;
  const here = sim.points[index];
  const strong = d === 2 ? su2Plaquette2D(beta) : su2StrongPlaquette(beta, d);
  const weak = su2WeakPlaquette(beta, d);

  return (
    <DemoFrame>
      <div ref={ref} className="bg-[#0a0a1a]">
        <Chart
          label="Average plaquette against coupling"
          x={[0, max]}
          y={[0, 1]}
          xLabel="β"
          yLabel="average plaquette"
          height={330}
          series={[
            { kind: 'line', color: C.exact, name: d === 2 ? 'exact: I₂(β)/I₁(β)' : 'strong-coupling expansion', points: curve((b) => (d === 2 ? su2Plaquette2D(b) : su2StrongPlaquette(b, d)), 0.001) },
            { kind: 'line', color: C.open, name: `weak coupling: 1 − 3/(${d}β)`, points: curve((b) => su2WeakPlaquette(b, d), 0.3), dashed: true },
            { kind: 'line', color: C.faint, points: [[beta, 0], [beta, 1]], width: 1.2 },
            { kind: 'dots', color: C.sampled, name: 'measured now', points: sim.points.map((p) => [p.beta, p.mean]), errors: sim.points.map((p) => p.error) },
            ...(published.length ? [{ kind: 'dots' as const, color: C.data, name: 'published', points: published.map((r) => [r.beta, r.plaquette] as const), hollow: true }] : []),
          ]}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <OptionGroup aria-label="Dimensions of spacetime" options={[{ value: '2', label: '2D' }, { value: '3', label: '3D' }, { value: '4', label: '4D' }] as const} value={dim} onValueChange={setDim} />
          <OptionGroup aria-label="Sweeps at each point" options={['10', '40', '160'].map((v) => ({ value: v, label: `${v} sweeps` }))} value={sweeps} onValueChange={setSweeps} />
        </div>
        <LabeledSlider label="Read off at β" tone="amber" value={at} displayValue={beta.toFixed(2)} min={1 / COUNT} max={1} step={1 / COUNT} onValueChange={setAt} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={strong > 1 ? 'above 1' : strong.toFixed(4)} label={d === 2 ? 'exact' : 'strong coupling'} tone="emerald" />
          <DemoStat value={here ? here.mean.toFixed(4) : '…'} label={here ? `measured, ± ${here.error.toFixed(4)}` : 'measured'} />
          <DemoStat value={weak < 0 ? 'below 0' : weak.toFixed(4)} label="weak coupling" tone="violet" />
        </div>
        <DemoCallout>
          {d === 2 ? (
            <><strong>In two dimensions one formula covers everything.</strong> The plaquettes are independent, so the green curve is exact at every β.</>
          ) : !finished ? (
            <><strong>Measuring, {sim.points.length} of {COUNT} couplings.</strong> At each one the lattice is stirred for {WARM} sweeps before anything is recorded.</>
          ) : (
            <><strong>Neither expansion covers the middle.</strong> Strong coupling works on the left and weak coupling on the right. {d === 4 ? 'The continuum theory is at the right-hand end, and the useful simulations, the hollow points, start where the two curves hand over.' : 'The hollow points come from lattices many times larger than this one, and they land on the same curve.'}</>
          )}
        </DemoCallout>
        <DemoNote>
          Lattice: {dims.join(' × ')}. {published.length > 0 && <>Published values: Athenodorou and Teper, {dim === '4' ? 'arXiv:2106.00364, Table 1' : 'arXiv:1609.03873, Table A7'}.</>}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
