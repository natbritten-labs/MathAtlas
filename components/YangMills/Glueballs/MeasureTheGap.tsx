'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { SU2_3D } from '@/lib/yang-mills/data';
import { glueballResult, makeGlueballRun, stepGlueball, type GlueballRun } from '@/lib/yang-mills/lattice';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const CAP = 6000;
const SIZE = 12;
const PROBES = { point: { smearing: 0, loop: 1 }, some: { smearing: 2, loop: 2 }, wide: { smearing: 5, loop: 3 } } as const;
type Probe = keyof typeof PROBES;

/** Measure the mass of the lightest glueball of SU(2) in three dimensions, in the browser. */
export function MeasureTheGap() {
  const ref = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState('6');
  const [probe, setProbe] = useState<Probe>('wide');
  const [seed, setSeed] = useState(3);
  const { sim: run, finished } = useSimulation<GlueballRun>(
    ref,
    `${beta}-${probe}-${seed}`,
    () => makeGlueballRun(SIZE, SIZE, Number(beta), seed, CAP, PROBES[probe].smearing, PROBES[probe].loop),
    stepGlueball,
    { slice: 24, every: 400 },
  );
  const result = glueballResult(run);
  const known = SU2_3D.find((r) => r.beta === Number(beta))!.mass;
  const usable = result.mass.map((m, t) => ({ ...m, t })).filter((m) => Number.isFinite(m.value) && m.error < 0.35);
  const best = [...usable].reverse().find((m) => m.error < 0.12) ?? usable[0];
  const off = best ? (best.value - known[0]) / Math.hypot(best.error, known[1]) : NaN;

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="Correlation of the glueball probe against separation"
          x={[0, 6]}
          y={[1e-4, 1.5]}
          logY
          xLabel="separation t, in lattice spacings"
          yLabel="correlation C(t)/C(0)"
          height={300}
          series={[
            { kind: 'line', color: C.data, name: 'published mass', points: Array.from({ length: 61 }, (_, i) => i / 10).map((t) => [t, Math.cosh(known[0] * (SIZE / 2 - t)) / Math.cosh((known[0] * SIZE) / 2)]), dashed: true },
            { kind: 'dots', color: C.sampled, name: 'measured now', points: result.correlator.map((c, t) => [t, c.value]), errors: result.correlator.map((c) => c.error) },
          ]}
        />
        <Chart
          label="Effective mass against separation"
          x={[-0.3, 4]}
          y={[0, 4]}
          xLabel="separation t"
          yLabel="mass read off between t and t + 1"
          height={300}
          xTicks={[0, 1, 2, 3, 4]}
          series={[
            { kind: 'line', color: C.data, name: 'published mass', points: [[-0.3, known[0]], [4, known[0]]], dashed: true },
            { kind: 'dots', color: C.gauge, name: 'measured now', points: usable.map((m) => [m.t, m.value]), errors: usable.map((m) => m.error) },
          ]}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <OptionGroup aria-label="Coupling" options={['4.5', '5', '6', '7'].map((b) => ({ value: b, label: `β = ${b}` }))} value={beta} onValueChange={setBeta} />
          <OptionGroup aria-label="Probe" options={[{ value: 'point', label: 'Point-like probe' }, { value: 'some', label: 'Smeared' }, { value: 'wide', label: 'Wide and smooth' }] as const} value={probe} onValueChange={setProbe} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Run again from another start</ActionButton>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={best ? best.value.toFixed(2) : '…'} label={best ? `your gap, ± ${best.error.toFixed(2)}, from t = ${best.t}` : 'your gap'} />
          <DemoStat value={known[0].toFixed(3)} label={`published, ± ${known[1].toFixed(3)}`} tone="amber" />
          <DemoStat value={run.count.toLocaleString('en-GB')} label={`of ${CAP.toLocaleString('en-GB')} measurements`} tone="blue" />
        </div>
        <DemoCallout>
          {!best ? (
            <><strong>Stirring the field and starting to measure.</strong> Each point needs many independent fields, so a good answer takes up to a minute. The run pauses when it is off the screen.</>
          ) : probe === 'point' ? (
            <><strong>A point-like probe mostly creates heavy states.</strong> The first mass comes out much too high, and by the time the heavy states have faded the signal is lost in noise.</>
          ) : off < -2.5 ? (
            <><strong>Below the published mass for now.</strong> With few measurements the error bars are themselves uncertain. {finished ? 'Run it again from another start and compare.' : 'Let it run: a full run takes up to a minute.'}</>
          ) : off < 2.5 ? (
            <><strong>You have measured a mass gap.</strong> The correlation falls by a factor of about {Math.exp(best.value).toFixed(1)} with each step, and your value is {Math.abs(off).toFixed(1)} standard errors from the published one.{!finished && ' It is still improving, and a full run takes up to a minute.'}</>
          ) : (
            <><strong>Still above the published mass.</strong> At short separations heavier states are mixed in and push the reading up. It should come down at larger t, where the errors grow.</>
          )}
        </DemoCallout>
        <DemoNote>
          SU(2) on a {SIZE} × {SIZE} × {SIZE} lattice. Published: Athenodorou and Teper, arXiv:1609.03873 (2016), Table A7, on larger lattices with far better statistics. Masses are in units of 1/a.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
