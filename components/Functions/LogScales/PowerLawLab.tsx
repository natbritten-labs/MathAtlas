'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { EARTHQUAKE_COUNTS, EARTHQUAKE_YEARS } from '@/lib/functions/data/earthquakes';
import { KLEIBER_1932 } from '@/lib/functions/data/kleiber';
import { PLANETS } from '@/lib/functions/data/planets';
import { logFit } from '@/lib/functions/fit';
import type { Point } from '@/lib/functions/formula';
import { fixed, show } from '@/lib/functions/format';
import { powerThrough } from '@/lib/functions/powers';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

interface Set3 {
  id: 'planets' | 'animals' | 'quakes';
  name: string;
  points: readonly Point[];
  x: readonly [number, number];
  y: readonly [number, number];
  xLabel: string;
  yLabel: string;
  source: string;
  meaning: (p: number) => string;
}

const SETS: readonly Set3[] = [
  {
    id: 'planets',
    name: 'Planets',
    points: PLANETS.map((p) => [p.distance, p.period] as const),
    x: [30, 10_000],
    y: [30, 200_000],
    xLabel: 'distance from the Sun, million km',
    yLabel: 'length of its year, days',
    source: 'NASA Planetary Fact Sheet.',
    meaning: (p) => (Math.abs(p - 1.5) < 0.02 ? 'That is three halves, which Johannes Kepler announced in 1619: the square of the year goes with the cube of the distance.' : 'Keep going: there is an exponent that fits all eight planets to within one per cent or so.'),
  },
  {
    id: 'animals',
    name: 'Animals',
    points: KLEIBER_1932.map((r) => [r.kg, r.kcalPerDay] as const),
    x: [0.1, 1000],
    y: [5, 20_000],
    xLabel: 'body weight, kg',
    yLabel: 'heat, kcal a day',
    source: 'M. Kleiber, Hilgardia 6 (1932).',
    meaning: (p) => (p < 1 ? 'An exponent below 1 means that a large animal runs on less for each kilogram than a small one.' : 'An exponent of 1 or more would mean large animals use at least as much per kilogram as small ones, and they do not.'),
  },
  {
    id: 'quakes',
    name: 'Earthquakes',
    points: EARTHQUAKE_COUNTS.map(([m, n]) => [10 ** m, n] as const),
    x: [10 ** 4.7, 10 ** 9.4],
    y: [1, 100_000],
    xLabel: 'strength of shaking (10 to the power of the magnitude)',
    yLabel: 'that strong or stronger',
    source: `US Geological Survey catalogue, ${EARTHQUAKE_YEARS} years from 2000.`,
    meaning: (p) => (Math.abs(p + 1) < 0.15 ? 'With an exponent near −1, earthquakes ten times as strong are about ten times as rare. There is no typical size.' : 'A negative exponent means that the strong ones are rarer.'),
  },
];

/** Three real data sets that turn into straight lines on log–log paper. */
export function PowerLawLab() {
  const [id, setId] = useState<Set3['id']>('planets');
  const [p, setP] = useState<Record<Set3['id'], number>>({ planets: 1, animals: 1, quakes: -0.5 });
  const [log, setLog] = useState(false);
  const set = SETS.find((s) => s.id === id) ?? SETS[0];
  const power = p[id];
  const { a, spread } = useMemo(() => powerThrough(set.points, power), [set, power]);
  const best = useMemo(() => logFit(set.points, true, true).m, [set]);
  const flat = id === 'quakes';
  const top = Math.max(...set.points.map((q) => q[1])) * 1.08;
  const right = Math.max(...set.points.map((q) => q[0])) * 1.05;
  return (
    <DemoFrame>
      <Stage>
        <Plot
          key={`${id}${log}`}
          x={log ? set.x : [0, right]}
          y={log ? set.y : [0, top]}
          logX={log}
          logY={log}
          left={54}
          xLabel={set.xLabel}
          yLabel={set.yLabel}
          formatX={flat ? (v) => (v === 0 ? '0' : `10${v >= 1 ? show(Math.log10(v), 2).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]) : ''}`) : undefined}
          xTicks={flat ? (log ? [1e5, 1e6, 1e7, 1e8, 1e9] : [0, 1e9]) : undefined}
          label={`${set.name} on ${log ? 'logarithmic' : 'ordinary'} axes`}
        >
          {(s) => (
            <>
              <Curve f={(x) => (x > 0 ? a * x ** power : NaN)} s={s} colour={INK.fit} />
              <Dots points={set.points} s={s} r={4.5} />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.data, label: 'measured', dot: true },
            { colour: INK.fit, label: `y = ${show(a, 3)} × x to the power ${fixed(power, 2)}` },
          ]}
        />
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Data" options={SETS.map((s) => ({ value: s.id, label: s.name }))} value={id} onValueChange={setId} />
          <ToggleButton pressed={log} onPressedChange={setLog}>
            Log–log paper
          </ToggleButton>
        </div>
        <LabeledSlider label="Exponent" value={power} min={flat ? -2 : 0.5} max={flat ? 0 : 2} step={0.01} displayValue={fixed(power, 2)} onValueChange={(v) => setP({ ...p, [id]: v })} />
        <ActionButton onClick={() => setP({ ...p, [id]: Math.round(best * 100) / 100 })}>Best fit</ActionButton>
        <DemoCallout>
          {!log ? 'On ordinary axes most of the dots are crushed into a corner and it is hard to judge any curve. Switch to log–log paper. ' : ''}
          With exponent {fixed(power, 2)} the curve typically misses by a factor of {show(spread, 4)}. {set.meaning(power)}
        </DemoCallout>
        <DemoNote>
          Data: {set.source} The height of the purple curve is chosen to suit each exponent. A straight line on log–log paper is a good sign of a power law but weak proof of one, especially over a short range.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
