'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { O3_LENGTHS } from '@/lib/yang-mills/data';
import { correlationLength, makeSpinSim, o3AsymptoticLength, structureFactors, wolffStep, type SpinSim } from '@/lib/yang-mills/running';
import { Chart } from '../shared/Chart';
import { FieldCanvas } from '../shared/FieldCanvas';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const WANTED = 1200;

interface Run {
  sim: SpinSim;
  flipped: number;
  warm: number;
  g0: number[];
  g1: number[];
}

/** One cluster; after about a lattice's worth of flipped spins, one measurement. */
function step(run: Run): boolean {
  run.flipped += wolffStep(run.sim);
  if (run.flipped < run.sim.L * run.sim.L) return true;
  run.flipped = 0;
  if (run.warm > 0) {
    run.warm--;
    return true;
  }
  const [a, b] = structureFactors(run.sim);
  run.g0.push(a);
  run.g1.push(b);
  return run.g0.length < WANTED;
}

/** The two-dimensional O(3) model: free at short distances, with a gap that no expansion in the coupling shows. */
export function SpinCousin() {
  const ref = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(1.4);
  const [size, setSize] = useState('64');
  const L = Number(size);
  const { sim: run, finished } = useSimulation<Run>(ref, `${beta}-${size}`, () => ({ sim: makeSpinSim(L, beta, 31), flipped: 0, warm: 60, g0: [], g1: [] }), step, { every: 220 });
  const xi = correlationLength(run.g0, run.g1, L);
  const ok = Number.isFinite(xi.value) && xi.value > 0.2;
  const cramped = ok && xi.value > L / 6;
  const paint = (out: Uint8ClampedArray) => {
    const { spins } = run.sim;
    for (let i = 0; i < L * L; i++) {
      const x = spins[3 * i];
      const y = spins[3 * i + 1];
      const z = spins[3 * i + 2];
      out.set([128 + 115 * x, 110 + 75 * y, 128 + 115 * z, 255], 4 * i);
    }
  };
  const formula = Array.from({ length: 50 }, (_, i) => 1.1 + i * 0.0155).map((b) => [b, o3AsymptoticLength(b)] as const);

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <div className="mx-auto w-full max-w-[330px] p-3">
          <FieldCanvas nx={L} ny={L} paint={paint} version={`${beta}-${size}-${run.g0.length}-${run.flipped}`} label="Spins on the lattice, coloured by direction" />
        </div>
        <Chart
          label="Correlation length against coupling"
          x={[0.95, 1.85]}
          y={[1, 100]}
          logY
          xLabel="β (weaker coupling to the right)"
          yLabel="correlation length ξ, in spacings"
          height={330}
          series={[
            { kind: 'line', color: C.exact, name: 'exact mass, two-loop running', points: formula },
            { kind: 'dots', color: C.data, name: 'published', points: O3_LENGTHS.map((r) => [r.beta, r.xi[0]]), hollow: true, width: 4.5 },
            ...(ok ? [{ kind: 'dots' as const, color: C.sampled, name: 'this run', points: [[beta, xi.value] as const], errors: [xi.error], width: 4 }] : []),
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Coupling β" value={beta} displayValue={beta.toFixed(2)} min={1} max={1.8} step={0.05} onValueChange={setBeta} />
        <OptionGroup aria-label="Lattice size" options={['32', '64', '128'].map((v) => ({ value: v, label: `${v} × ${v}` }))} value={size} onValueChange={setSize} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={ok ? xi.value.toFixed(2) : '…'} label={ok ? `correlation length, ± ${xi.error.toFixed(2)}` : 'correlation length'} tone="emerald" />
          <DemoStat value={ok ? (1 / xi.value).toFixed(3) : '…'} label="gap, in units of 1/a" />
          <DemoStat value={`${run.g0.length}`} label={`of ${WANTED} measurements`} tone="blue" />
        </div>
        <DemoCallout tone={cramped ? 'amber' : undefined}>
          {cramped ? (
            <><strong>The box is too small for this coupling.</strong> Patches of one colour fill the picture, and the correlation length is held down by the walls. Use a bigger lattice or a smaller β.</>
          ) : (
            <><strong>Patches of one colour are about ξ across.</strong> Raise β by 0.1 and they should grow by a factor of about {Math.exp(0.2 * Math.PI).toFixed(1)}. The length is finite at every β, and e<sup>−2πβ</sup> has no expansion in powers of 1/β. {finished && 'The run is complete.'}</>
          )}
        </DemoCallout>
        <DemoNote>
          Wolff’s cluster algorithm, 1989. Published lengths: U. Wolff, Nuclear Physics B 334, 581 (1990). The curve uses the exact ratio m/Λ = 8/e of Hasenfratz, Maggiore and Niedermayer (1990) with no adjustable constant. It runs 35 to 50 per cent above the published lengths here; Caracciolo and others (1995) found the two within 4 per cent at lengths near 100,000.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
