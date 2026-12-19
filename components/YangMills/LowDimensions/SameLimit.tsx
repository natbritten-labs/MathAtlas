'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ACTIONS, continuumLoop, latticeLoopAtSpacing, plaquetteWeight } from '@/lib/yang-mills/two-d';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';

const COLORS = { wilson: C.gauge, manton: C.matter, heat: C.sampled } as const;

/** Three different lattice actions in two dimensions, refined at fixed physical area. */
export function SameLimit() {
  const [g2a, setG2a] = useState(4);
  const [level, setLevel] = useState(2);
  const [rep, setRep] = useState<'2' | '3' | '4'>('2');
  const plaquettes = 2 ** level;
  const n = Number(rep);
  const beta = (4 * plaquettes) / g2a;
  const exact = continuumLoop(g2a, 1, n);
  const now = ACTIONS.map((a) => ({ ...a, value: latticeLoopAtSpacing(a.id, g2a, 1, plaquettes, n) }));
  const spread = Math.max(...now.map((a) => Math.abs(a.value - exact)));

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="Weight of one plaquette against its angle for the three actions"
          x={[0, Math.PI]}
          y={[0, 1.05]}
          xLabel="angle θ of the plaquette"
          yLabel={`weight of one plaquette, β = ${beta < 10 ? beta.toFixed(2) : beta.toFixed(0)}`}
          height={290}
          xTicks={[0, Math.PI / 2, Math.PI]}
          formatX={(v) => (v === 0 ? '0' : v < 2 ? 'π/2' : 'π')}
          series={ACTIONS.map((a) => ({ kind: 'line' as const, color: COLORS[a.id], name: a.name, points: Array.from({ length: 121 }, (_, i) => (i * Math.PI) / 120).map((t) => [t, plaquetteWeight(a.id, beta, t)] as const) }))}
        />
        <Chart
          label="The loop average against the number of plaquettes inside it"
          x={[0.8, 1400]}
          y={[0, 1]}
          logX
          xLabel="plaquettes inside the loop"
          yLabel="average loop"
          height={290}
          xTicks={[1, 4, 16, 64, 256, 1024]}
          formatX={(v) => String(v)}
          series={[
            { kind: 'line', color: C.exact, name: 'continuum', points: [[0.8, exact], [1400, exact]], dashed: true },
            ...ACTIONS.map((a) => ({ kind: 'line' as const, color: COLORS[a.id], points: Array.from({ length: 11 }, (_, i) => [2 ** i, latticeLoopAtSpacing(a.id, g2a, 1, 2 ** i, n)] as const) })),
            ...now.map((a) => ({ kind: 'dots' as const, color: COLORS[a.id], points: [[plaquettes, a.value] as const], width: 4.5 })),
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Refine: plaquettes inside the loop" value={level} displayValue={`${plaquettes}`} min={0} max={10} step={1} onValueChange={setLevel} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Area of the loop times g²" tone="amber" value={g2a} displayValue={g2a.toFixed(1)} min={0.5} max={12} step={0.5} onValueChange={setG2a} />
          <div>
            <p className="mb-2 text-sm text-muted-foreground">Charge carried round</p>
            <OptionGroup aria-label="Charge carried round" options={[{ value: '2', label: 'spin ½' }, { value: '3', label: 'spin 1' }, { value: '4', label: 'spin 3/2' }] as const} value={rep} onValueChange={setRep} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {now.map((a) => <DemoStat key={a.id} value={a.value.toFixed(5)} label={a.name} tone={a.id === 'wilson' ? undefined : a.id === 'manton' ? 'blue' : 'emerald'} />)}
          <DemoStat value={exact.toFixed(5)} label="continuum" tone="emerald" />
        </div>
        <DemoCallout>
          {spread > 0.02 ? (
            <><strong>Coarse lattices disagree.</strong> The actions differ for large angles, and at this spacing large angles are common. The heat-kernel action is exact at every spacing, because diffusing for two short times is the same as diffusing for their sum.</>
          ) : (
            <><strong>They have nearly merged.</strong> The largest difference from the continuum is {spread < 1e-5 ? 'below 0.00001' : spread.toFixed(5)}. A fine lattice feels only the shape of the weight near the identity, and there the three agree.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
