'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { divergence, type Uniform } from '@/lib/yang-mills/classical';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { sci } from '../shared/sci';

/** Fields that are the same everywhere in space move like a particle in the potential ½g²x²y². */
export function UniformFields() {
  const [angle, setAngle] = useState(37);
  const [x0, setX0] = useState(1.2);
  const [kind, setKind] = useState<'yang' | 'maxwell'>('yang');
  const [time, setTime] = useState(60);
  const g = kind === 'yang' ? 1 : 0;
  const start = useMemo<Uniform>(() => [x0, 0.4, 0.8 * Math.cos((angle * Math.PI) / 180), 0.8 * Math.sin((angle * Math.PI) / 180)], [angle, x0]);
  const run = useMemo(() => divergence(start, g, 160, 800), [start, g]);
  const n = Math.round((time / 160) * 800);
  const path = run.path.slice(0, n + 1);
  const gap = run.gap[n];
  const range = kind === 'yang' ? 4 : 12;
  const growth = run.gap.map((d, i) => [(i * 160) / 800, d] as const);

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="Path of the two field components"
          x={[-range, range]}
          y={[-range, range]}
          xLabel="x, first colour"
          yLabel="y, second colour"
          height={(w) => Math.min(320, w)}
          series={[
            ...(kind === 'yang' ? [1, -1].flatMap((s) => [1, -1].map((q) => ({ kind: 'line' as const, color: C.faint, points: Array.from({ length: 60 }, (_, i) => { const x = 0.2 + (i * range) / 59; return [q * x, (s * 1.1) / x] as const; }) }))) : []),
            { kind: 'line', color: C.gauge, points: path, width: 1.6 },
            { kind: 'dots', color: C.data, points: [path[path.length - 1]], width: 5 },
          ]}
        />
        <Chart
          label="Distance between two nearly identical starts"
          x={[0, 160]}
          y={[1e-9, 100]}
          logY
          xLabel="time"
          yLabel="distance between twins"
          height={320}
          series={[
            { kind: 'line', color: C.alert, points: growth },
            { kind: 'dots', color: C.data, points: [[time, gap]], width: 5 },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Which theory" options={[{ value: 'yang', label: 'Yang–Mills, two colours' }, { value: 'maxwell', label: 'Maxwell, g = 0' }] as const} value={kind} onValueChange={setKind} />
        <LabeledSlider label="Time" value={time} min={0} max={160} onValueChange={setTime} tone="amber" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Starting direction" value={angle} displayValue={`${angle}°`} min={0} max={360} step={1} onValueChange={setAngle} />
          <LabeledSlider label="Starting value of x" value={x0} displayValue={x0.toFixed(1)} min={0} max={2} step={0.1} onValueChange={setX0} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value="0.00000001" label="distance between the twins at the start" tone="emerald" />
          <DemoStat value={gap < 0.001 ? sci(gap) : gap.toFixed(2)} label={`distance at time ${time}`} tone="rose" />
        </div>
        <DemoCallout>
          {kind === 'maxwell' ? (
            <><strong>Without the bracket, uniform fields just drift.</strong> The path is a straight line, and twins separate slowly and steadily.</>
          ) : gap > 0.05 ? (
            <><strong>The twins have parted.</strong> They began a hundred-millionth apart, and by time {time} no measurement of one predicts the other. The straight line on the logarithmic chart means exponential growth.</>
          ) : (
            <><strong>Still together, for now.</strong> The field runs out along one axis, is squeezed back by the term ½x²y², and leaves along another. Move time forward and watch the red curve climb.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
