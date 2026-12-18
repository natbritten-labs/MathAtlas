'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { besselI } from '@/lib/qft/lattice-gauge';
import { makeTensionScan, stepTensionScan, su2StrongTension, type ScanGroup, type TensionScan } from '@/lib/yang-mills/lattice';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const GRID: Record<ScanGroup, { betas: number[]; range: [number, number] }> = {
  'U(1)': { betas: Array.from({ length: 15 }, (_, i) => 0.6 + 0.05 * i), range: [0.5, 1.4] },
  'SU(2)': { betas: Array.from({ length: 13 }, (_, i) => 1.4 + 0.1 * i), range: [1.3, 2.7] },
};
const STRONG: Record<ScanGroup, (b: number) => number> = {
  'U(1)': (b) => { const u = besselI(1, b) / besselI(0, b); return -Math.log(u) - 4 * u ** 4; },
  'SU(2)': (b) => su2StrongTension(b, 4),
};

/** The force between charges two spacings apart, scanned across couplings for an abelian and a non-abelian group. */
export function ForceScan() {
  const ref = useRef<HTMLDivElement>(null);
  const [group, setGroup] = useState<ScanGroup>('U(1)');
  const [effort, setEffort] = useState('60');
  const { betas, range } = GRID[group];
  const { sim: scan, finished } = useSimulation<TensionScan>(ref, `${group}-${effort}`, () => makeTensionScan(group, 4, betas, 40, Number(effort), 23), stepTensionScan);
  const points = scan.points;
  let drop = 0;
  let where = NaN;
  for (let i = 1; i < points.length; i++) {
    const d = points[i - 1].force.value - points[i].force.value;
    if (d > drop) {
      drop = d;
      where = (points[i].beta + points[i - 1].beta) / 2;
    }
  }
  const last = points[points.length - 1];
  const dots = (pick: (p: (typeof points)[number]) => { value: number; error: number }) => ({ points: points.map((p) => [p.beta, pick(p).value] as const), errors: points.map((p) => pick(p).error) });

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="Force between two charges against coupling"
          x={range}
          y={[0, 1.6]}
          xLabel="β (weaker coupling to the right)"
          yLabel="force χ(2, 2)"
          height={300}
          series={[
            { kind: 'line', color: C.exact, name: 'strong-coupling tension', points: Array.from({ length: 60 }, (_, i) => range[0] + ((range[1] - range[0]) * i) / 59).map((b) => [b, STRONG[group](b)] as const).filter((p) => p[1] > 0 && p[1] < 1.6) },
            { kind: 'dots', color: group === 'U(1)' ? C.matter : C.gauge, name: `${group}, measured`, ...dots((p) => p.force) },
          ]}
        />
        <Chart
          label="Average plaquette against coupling"
          x={range}
          y={[0.2, 0.9]}
          xLabel="β"
          yLabel="average plaquette"
          height={300}
          series={[{ kind: 'dots', color: group === 'U(1)' ? C.matter : C.gauge, name: `${group}, measured`, ...dots((p) => p.plaquette) }]}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <OptionGroup aria-label="Gauge group" options={[{ value: 'U(1)', label: 'U(1), electromagnetism' }, { value: 'SU(2)', label: 'SU(2), Yang–Mills' }] as const} value={group} onValueChange={setGroup} />
          <OptionGroup aria-label="Measurements at each point" options={['20', '60', '200'].map((v) => ({ value: v, label: `${v} per point` }))} value={effort} onValueChange={setEffort} />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={`${points.length} / ${betas.length}`} label="couplings done" tone="blue" />
          <DemoStat value={last ? last.force.value.toFixed(3) : '…'} label={last ? `force at β = ${last.beta.toFixed(2)}` : 'force'} />
          <DemoStat value={finished ? where.toFixed(2) : '…'} label="steepest fall near β" tone="amber" />
        </div>
        <DemoCallout>
          {!finished ? (
            <><strong>Scanning from strong coupling to weak.</strong> On the left the force follows the green curve of the strong-coupling expansion, for either group.</>
          ) : group === 'U(1)' ? (
            <><strong>U(1) lets go.</strong> The force drops abruptly near β = {where.toFixed(2)}. Beyond it charges obey Coulomb’s law and there is a photon with no mass. A lattice theory can confine at strong coupling and be ordinary electromagnetism at weak coupling.</>
          ) : (
            <><strong>SU(2) bends and does not break.</strong> The force leaves the strong-coupling curve and falls quickly, and there is no jump. On this evidence the strong-coupling phase continues all the way to the continuum. No proof exists.</>
          )}
        </DemoCallout>
        <DemoNote>
          A 4⁴ lattice, small enough to scan in your browser. The force comes from loops of sides 1 and 2, so at weak coupling it includes the short-range force between charges as well as the string. It should be
          read for its shape.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
