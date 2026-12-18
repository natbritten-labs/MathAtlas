'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/qft/numerics';
import { chainCorrelation, chainGap, chainRatio, CHAINS, sampleChain, type ChainModel } from '@/lib/yang-mills/chains';
import { Chart, Stage } from '../shared/Chart';
import { C, diverging } from '../shared/palette';

const LENGTH = 40_000;
const REACH = 24;
const DIM: Record<ChainModel, number> = { ising: 1, rotor: 2, sphere: 3, su2: 4 };

/** Sample a long chain of spins and compare the decay of its correlations with the exact gap. */
export function CorrelationDecay() {
  const [model, setModel] = useState<ChainModel>('su2');
  const [beta, setBeta] = useState(4);
  const [seed, setSeed] = useState(1);
  const spins = useMemo(() => sampleChain(model, beta, LENGTH, makeRng(seed)), [model, beta, seed]);
  const measured = useMemo(() => chainCorrelation(model, spins, REACH), [model, spins]);
  const ratio = chainRatio(model, beta);
  const gap = chainGap(model, beta);
  const d = DIM[model];
  // Noise level of a correlation measured on this chain, allowing for neighbouring spins being alike.
  const noise = Math.sqrt((1 + ratio * ratio) / (-Math.expm1(-2 * gap) * LENGTH * d));
  const lost = Math.min(REACH, Math.floor(-Math.log(Math.min(1, 2 * noise)) / gap));

  return (
    <DemoFrame>
      <Stage height={58} label="The first spins of the chain, coloured by how closely each points along the first axis">
        {(w) => {
          const n = Math.floor((w - 20) / 8);
          return (
            <>
              <text x={10} y={16} fontSize={12} fill={C.text}>one stretch of the chain</text>
              {Array.from({ length: n }, (_, i) => <rect key={i} x={10 + 8 * i} y={25} width={7} height={24} rx={2} fill={diverging(spins[(100 + i) * d])} />)}
            </>
          );
        }}
      </Stage>
      <Chart
        label="Correlation against distance on a logarithmic scale"
        x={[0, REACH]}
        y={[1e-3, 1.4]}
        logY
        xLabel="distance r, in sites"
        yLabel="correlation ⟨s₀ · s_r⟩"
        height={280}
        series={[
          { kind: 'line', color: C.exact, name: 'exact, e^(−Δr)', points: Array.from({ length: REACH + 1 }, (_, r) => [r, Math.exp(-gap * r)]) },
          { kind: 'dots', color: C.sampled, name: `measured on ${LENGTH.toLocaleString('en-US')} spins`, points: measured.map((c, r) => [r, c]) },
          { kind: 'line', color: C.alert, name: 'noise level', points: [[0, noise], [REACH, noise]], dashed: true, width: 1.3 },
        ]}
      />
      <DemoControls>
        <OptionGroup aria-label="Kind of spin" options={CHAINS.map((c) => ({ value: c.id, label: c.name }))} value={model} onValueChange={setModel} />
        <div className="flex items-end gap-4">
          <LabeledSlider className="flex-1" label="Coupling between neighbours, β" value={beta} displayValue={beta.toFixed(1)} min={0.2} max={10} step={0.2} onValueChange={setBeta} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New chain</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={gap < 0.001 ? gap.toExponential(1) : gap.toFixed(3)} label="gap Δ, exact" tone="emerald" />
          <DemoStat value={1 / gap > 1e5 ? (1 / gap).toExponential(1) : (1 / gap).toFixed(1)} label="correlation length 1/Δ, in sites" tone="amber" />
          <DemoStat value={measured[1] > 0 ? Math.max(0, -Math.log(measured[1])).toFixed(3) : 'lost in noise'} label="gap read off the first step" />
        </div>
        <DemoCallout>
          {gap < 0.02 ? (
            <><strong>A long correlation length, and still a gap.</strong> The line looks flat on this chart, but Δ is {gap < 0.001 ? gap.toExponential(1) : gap.toFixed(3)}, not zero. In one dimension no finite β ever closes it.</>
          ) : lost < 6 ? (
            <><strong>The signal is gone after {Math.max(1, lost)} {lost <= 1 ? 'site' : 'sites'}.</strong> With a large gap the correlation falls below the noise almost at once. The same problem limits real glueball measurements.</>
          ) : (
            <><strong>A straight line on a logarithmic scale.</strong> Its slope is the gap, Δ = {gap.toFixed(3)}, so the correlation falls by a factor e every {(1 / gap).toFixed(1)} sites. The measured points follow it down to the noise.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
