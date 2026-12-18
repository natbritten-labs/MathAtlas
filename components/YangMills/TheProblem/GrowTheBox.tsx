'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { boxLevels } from '@/lib/yang-mills/chains';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';

const TOP = 3;

/** Energies of one particle in a periodic box, with and without a mass, as the box grows. */
export function GrowTheBox() {
  const [size, setSize] = useState(5);
  const [mass, setMass] = useState(1);
  const light = useMemo(() => boxLevels(0, size, TOP), [size]);
  const heavy = useMemo(() => boxLevels(mass, size, TOP), [mass, size]);
  const curve = useMemo(() => Array.from({ length: 120 }, (_, i) => 2 + (i * 78) / 119).map((L) => [L, (2 * Math.PI) / L] as const), []);
  const lowest = light[0]?.energy ?? (2 * Math.PI) / size;

  const ladder = (levels: typeof light, x0: number, x1: number, y: (v: number) => number, colour: string) =>
    levels.map((l) => <line key={l.label} x1={x0} x2={x1} y1={y(l.energy)} y2={y(l.energy)} stroke={colour} strokeWidth={1.4} opacity={0.85} />);

  return (
    <DemoFrame>
      <Chart
        label="Least energy against the size of the box, and the levels at the chosen size"
        x={[0, 118]}
        y={[0, TOP]}
        xTicks={[20, 40, 60, 80]}
        xLabel="side of the box L"
        yLabel="energy above the vacuum"
        series={[
          { kind: 'line', color: C.matter, name: 'least energy, no mass: 2π/L', points: curve },
          { kind: 'line', color: C.gauge, name: `least energy, mass ${mass.toFixed(1)}`, points: [[2, mass], [80, mass]] },
        ]}
      >
        {({ x, y, box }) => (
          <>
            <line x1={x(size)} x2={x(size)} y1={box.top} y2={box.bottom} stroke={C.text} strokeDasharray="3 4" />
            <line x1={x(84)} x2={x(84)} y1={box.top} y2={box.bottom} stroke={C.faint} />
            {ladder(light, x(87), x(101), y, C.matter)}
            {ladder(heavy, x(103), x(117), y, C.gauge)}
            <text x={x(94)} y={box.bottom + 14} fontSize={11} fill={C.matter} textAnchor="middle">light</text>
            <text x={x(110)} y={box.bottom + 14} fontSize={11} fill={C.gauge} textAnchor="middle">massive</text>
          </>
        )}
      </Chart>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Side of the box L" value={size} min={2} max={80} onValueChange={setSize} />
          <LabeledSlider label="Mass of the orange particle" value={mass} displayValue={mass.toFixed(1)} min={0.1} max={2} step={0.1} onValueChange={setMass} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <DemoStat value={lowest.toFixed(3)} label="least energy, no mass" tone="blue" />
          <DemoStat value={mass.toFixed(3)} label="least energy, with mass" />
          <DemoStat value={light.reduce((s, l) => s + l.count, 0)} label={`massless states below ${TOP}`} tone="blue" />
          <DemoStat value={heavy.reduce((s, l) => s + l.count, 0)} label={`massive states below ${TOP}`} />
        </div>
        <DemoCallout>
          {size < 12 ? (
            <>
              <strong>In a small box both ladders have a gap.</strong> A wave must fit a whole number of times, so even light has a least energy, 2π/L = {lowest.toFixed(2)}. A gap
              seen in a finite box therefore proves nothing by itself. Make the box larger.
            </>
          ) : (
            <>
              <strong>The blue gap is closing.</strong> At L = {size} light can have energy {lowest.toFixed(3)}, and as L grows that falls to zero. The orange ladder grows
              crowded too, but nothing enters below {mass.toFixed(1)}. The problem asks for a gap that survives an infinite box, which is why space is ℝ³ and spacetime is ℝ⁴.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
