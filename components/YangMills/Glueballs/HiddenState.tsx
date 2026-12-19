'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/qft/numerics';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { sci } from '../shared/sci';

const MASS = 0.8;
const TIMES = 14;

/** A made-up spectrum with a light state that the probe barely touches: would the data show it? */
export function HiddenState() {
  const [light, setLight] = useState(0.15);
  const [overlap, setOverlap] = useState(-4);
  const [fields, setFields] = useState(4);
  const [seed, setSeed] = useState(1);
  const eps = 10 ** overlap;
  const noise = 10 ** (-fields / 2);
  const exact = (t: number) => (1 - eps) * Math.exp(-MASS * t) + eps * Math.exp(-light * t);
  const data = useMemo(() => {
    const rng = makeRng(400 + seed);
    const e = 10 ** overlap;
    const s = 10 ** (-fields / 2);
    return Array.from({ length: TIMES }, (_, t) => (t === 0 ? 1 : (1 - e) * Math.exp(-MASS * t) + e * Math.exp(-light * t) + s * rng.gaussian()));
  }, [light, overlap, fields, seed]);
  const masses = [];
  for (let t = 0; t + 1 < TIMES; t++) {
    const error = noise * Math.hypot(t === 0 ? 0 : 1 / data[t], 1 / data[t + 1]);
    if (data[t] > 0 && data[t + 1] > 0 && error < 0.3) masses.push({ t, value: Math.log(data[t] / data[t + 1]), error });
  }
  // The light part is visible if, where it first rivals the heavy one, it still stands above the noise.
  const cross = Math.log((1 - eps) / eps) / (MASS - light);
  const height = eps * Math.exp(-light * Math.max(0, cross));
  const visible = height > 3 * noise && cross < TIMES - 2;
  const beyond = cross >= TIMES - 2;
  const needed = Math.ceil(2 * Math.log10(3 / height));

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="Correlation against separation"
          x={[0, TIMES - 1]}
          y={[1e-7, 2]}
          logY
          xLabel="separation t"
          yLabel="correlation C(t)"
          height={300}
          series={[
            { kind: 'line', color: C.alert, name: 'light state', points: [[0, eps], [TIMES, eps * Math.exp(-light * TIMES)]], dashed: true },
            { kind: 'line', color: C.exact, name: 'true correlation', points: Array.from({ length: 60 }, (_, i) => (i * (TIMES - 1)) / 59).map((t) => [t, exact(t)]) },
            { kind: 'line', color: C.dim, name: 'noise', points: [[0, noise], [TIMES, noise]], dashed: true, width: 1.4 },
            { kind: 'dots', color: C.sampled, name: 'data', points: data.map((v, t) => [t, v]), errors: data.map((_, t) => (t ? noise : 0)) },
          ]}
        />
        <Chart
          label="Effective mass against separation"
          x={[0, TIMES - 1]}
          y={[0, 1.4]}
          xLabel="separation t"
          yLabel="mass read off at t"
          height={300}
          series={[
            { kind: 'line', color: C.alert, name: 'the real gap', points: [[0, light], [TIMES, light]], dashed: true },
            { kind: 'line', color: C.exact, name: 'without noise', points: Array.from({ length: TIMES }, (_, t) => [t, Math.log(exact(t) / exact(t + 1))]) },
            { kind: 'dots', color: C.sampled, name: 'data', points: masses.map((m) => [m.t, m.value]), errors: masses.map((m) => m.error) },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Mass of the light state" tone="rose" value={light} displayValue={light.toFixed(2)} min={0} max={0.6} step={0.01} onValueChange={setLight} />
          <LabeledSlider label="How much of the probe it receives" tone="rose" value={overlap} displayValue={`1 in ${(10 ** -overlap).toLocaleString('en-GB', { maximumFractionDigits: 0 })}`} min={-7} max={-1} step={0.5} onValueChange={setOverlap} />
          <LabeledSlider label="Independent fields in the run" tone="emerald" value={fields} displayValue={(10 ** fields).toLocaleString('en-GB')} min={2} max={10} step={1} onValueChange={setFields} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New data</ActionButton>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={light === 0 ? 'none' : light.toFixed(2)} label="real gap" tone="blue" />
          <DemoStat value={MASS.toFixed(2)} label="mass of the state the probe likes" tone="emerald" />
          <DemoStat value={visible ? 'yes' : 'no'} label="would this run show it?" tone="amber" alarming={!visible} />
        </div>
        <DemoCallout tone={visible ? 'emerald' : 'amber'}>
          {visible ? (
            <><strong>The data give it away.</strong> The effective mass starts near {MASS} and then drops, because the light state outlives the heavy one.</>
          ) : (
            <><strong>You would report a gap of {MASS} and be wrong.</strong> The light state takes over at t ≈ {Math.round(cross)}, where its signal is {height > 1e-3 ? height.toFixed(3) : sci(height, 0)} and the noise is {noise >= 1e-3 ? noise.toFixed(3) : sci(noise, 0)}. {beyond ? 'That is beyond the separations measured here, so more fields alone would be of little help.' : needed <= 20 ? <>You would need about 10<sup>{needed}</sup> fields, or a better probe.</> : 'No realistic run would find it with this probe.'}</>
          )}
        </DemoCallout>
        <DemoNote>An invented spectrum with invented noise. Real studies use many different probes at once to make such a miss unlikely, and nobody has seen a sign of a light state in pure Yang–Mills theory.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
