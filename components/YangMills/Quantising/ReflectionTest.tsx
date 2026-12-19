'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CANDIDATES, positivity, type Candidate } from '@/lib/yang-mills/euclid';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { sci } from '../shared/sci';

const SIZE = 6;
const DELTA = 0.35;

/** Feed a candidate correlation function to the reflection-positivity test. */
export function ReflectionTest() {
  const [id, setId] = useState<Candidate>('gauss');
  const [m, setM] = useState(1);
  const [w, setW] = useState(0.5);
  const c = CANDIDATES.find((x) => x.id === id)!;
  const g = (tau: number) => c.g(tau, m, w);
  const report = positivity(g, SIZE, DELTA);
  const fails = !report.positive;
  const digits = Math.abs(report.lowest) < 1e-3 ? (Math.abs(report.lowest) < 1e-11 ? '≈ 0' : sci(report.lowest)) : report.lowest.toFixed(3);

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="The candidate correlation function"
          x={[0, 5]}
          y={[-1, 1.1]}
          xLabel="separation in imaginary time τ"
          yLabel="G(τ)"
          height={270}
          series={[
            { kind: 'line', color: C.gauge, name: 'candidate', points: Array.from({ length: 120 }, (_, i) => [(i * 5) / 119, g((i * 5) / 119)]) },
            { kind: 'dots', color: C.data, name: 'values used by the test', points: Array.from({ length: 2 * SIZE - 1 }, (_, i) => [i * DELTA, g(i * DELTA)]) },
          ]}
        />
        <Chart
          label="The combination of times whose squared length is smallest"
          x={[-0.3, (SIZE - 1) * DELTA + 0.3]}
          y={[-1.05, 1.05]}
          xLabel="time τ"
          yLabel="the state with the least squared length"
          height={270}
          series={[
            { kind: 'line', color: C.faint, points: [[-0.3, 0], [SIZE * DELTA, 0]], width: 1 },
            ...report.worst.map((v, i) => ({ kind: 'line' as const, color: fails ? C.alert : C.exact, points: [[i * DELTA, 0], [i * DELTA, v]] as const, width: 9, name: i === 0 ? 'weight given to the field at each time' : undefined })),
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Candidate" options={CANDIDATES.map((x) => ({ value: x.id, label: x.name }))} value={id} onValueChange={setId} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Mass scale m" value={m} displayValue={m.toFixed(1)} min={0.2} max={3} step={0.1} onValueChange={setM} />
          {c.knob && <LabeledSlider label={c.knob} value={w} displayValue={w.toFixed(2)} min={0} max={1} step={0.05} onValueChange={setW} />}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={<span>{c.formula.replace(/\^\((.*?)\)/g, ' exp($1)').replace('e exp', 'exp').replace('e exp', 'exp').replace('^2', '²')}</span>} label="G(τ)" tone="amber" />
          <DemoStat value={digits} label="least squared length of a state" tone="emerald" alarming={fails} />
        </div>
        <DemoCallout tone={fails ? 'rose' : 'emerald'}>
          {fails ? (
            <><strong>Rejected.</strong> {id === 'gauss' ? 'The bell curve looks harmless: positive, smooth and quickly falling.' : id === 'ring' ? 'A correlation that rings would need complex energies.' : 'One of the two energies enters with a negative probability.'} Yet a certain combination of fields, drawn on the right, would be a state of squared length {digits}. No quantum theory has one.</>
          ) : id === 'power' ? (
            <><strong>Accepted, with no gap.</strong> This function is a mixture of e<sup>−Eτ</sup> over all energies down to zero. The axioms do not demand a gap. That is a separate half of the problem.</>
          ) : id === 'negative' || id === 'ring' ? (
            <><strong>Accepted at this setting.</strong> With w = 0 the trouble has been switched off and one ordinary particle is left. Turn w up.</>
          ) : (
            <><strong>Accepted.</strong> G is a sum of e<sup>−Eτ</sup> with positive weights, one for each state the field can create. {id === 'two' ? 'The lighter particle sets the decay at long times.' : 'The least eigenvalue is zero because only one state is being created.'}</>
          )}
        </DemoCallout>
        <DemoNote>
          The test builds the matrix G(τ<sub>i</sub> + τ<sub>j</sub>) for six times and finds its lowest eigenvalue. Passing at six times is necessary, not sufficient: the axiom demands it for every set of times and for all the fields together.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
