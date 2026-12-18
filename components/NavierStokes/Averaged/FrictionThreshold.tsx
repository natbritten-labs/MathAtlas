'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Dyadic } from '@/lib/navier-stokes/shells';
import { LineChart, fmt } from '../shared/LineChart';
import { INK, seriesColour } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * How strong must friction be to stop the dyadic cascade? A sweep over its degree α, on ladders of
 * several lengths, against the proved blow-up range α < 1/3 and the 3D-like value α = 2/5.
 */

const LENGTHS = [12, 16, 20] as const;
const NUS = [0.01, 0.02, 0.05, 0.1];
const UNTIL = 2.6;
const ALPHAS = Array.from({ length: 13 }, (_, i) => 0.1 + i * 0.04);
const CHUNK = 400;

/** The furthest each run is followed: enough for energy to cross the longest ladder and drain. */
const MAX_STEPS = 90_000;

export function FrictionThreshold({ lengths = LENGTHS as readonly number[] }: { lengths?: readonly number[] }) {
  const [nuIndex, setNuIndex] = useState(1);
  const [length, setLength] = useState<number>(lengths[lengths.length - 1]);
  const box = useRef<HTMLDivElement>(null);
  const nu = NUS[nuIndex];
  // One sweep per ladder length, filled in a chunk at a time while on screen.
  const sweeps = useMemo(() => lengths.map((n) => ({ n, done: [] as [number, number][], current: null as Dyadic | null, steps: 0 })), [lengths, nu]); // eslint-disable-line react-hooks/exhaustive-deps
  const advance = useCallback(() => {
    const s = sweeps.find((q) => q.n === length) ?? sweeps[0];
    const work = s.done.length < ALPHAS.length ? s : sweeps.find((q) => q.done.length < ALPHAS.length);
    if (!work) return false;
    if (!work.current) {
      work.current = new Dyadic({ shells: work.n, nu, alpha: ALPHAS[work.done.length] });
      work.steps = 0;
    }
    work.steps += work.current.advance(UNTIL, CHUNK);
    if (work.current.t >= UNTIL || work.steps >= MAX_STEPS) {
      work.done.push([ALPHAS[work.done.length], (100 * work.current.escaped) / 0.5]);
      work.current = null;
    }
    return true;
  }, [sweeps, length, nu]);
  useStepper(box, true, advance, 8);
  const chosen = sweeps.find((q) => q.n === length) ?? sweeps[0];
  const complete = chosen.done.length === ALPHAS.length;
  const last = chosen.done[chosen.done.length - 1];
  const at = (alpha: number) => chosen.done.reduce<[number, number] | null>((m, p) => (m && Math.abs(m[0] - alpha) <= Math.abs(p[0] - alpha) ? m : p), null);
  const low = at(0.1);
  const mid = at(0.42);
  const leak = chosen.done.filter((p) => p[1] > 0.01);

  const callout = !complete
    ? `Trying α = ${(last ? last[0] + 0.04 : ALPHAS[0]).toFixed(2)} on a ladder of ${chosen.n} scales.`
    : `With ν = ${nu}, energy got through for α up to about ${leak.length ? leak[leak.length - 1][0].toFixed(2) : '0.1'}: ${fmt(low?.[1] ?? 0, 2)}% at α = 0.10 and ${(mid?.[1] ?? 0) < 0.01 ? 'under 0.01' : fmt(mid?.[1] ?? 0, 2)}% at α = 0.42. ${
        leak.length && leak[leak.length - 1][0] > 0.34 ? 'Past 1/3 what leaks is the short ladder’s fault: compare the lengths, and the longer ones leak less.' : 'Thinner fluids leak closer to the threshold.'
      }`;

  return (
    <DemoFrame>
      <div ref={box} className="p-3" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Share of energy that crosses every scale, against the degree of friction alpha, for each ladder length."
          series={sweeps.map((s, i) => ({ points: s.done.map((p) => [p[0], Math.max(p[1], 1e-4)] as [number, number]), color: seriesColour(i), dots: true, width: s.n === chosen.n ? 3 : 1.5, label: `${s.n} scales` }))}
          logY
          // The middle lies just left of 1/3, which puts the first label on that side of its line.
          xDomain={[0.08, 0.585]}
          yDomain={[1e-4, 300]}
          markers={[
            { x: 1 / 3, color: INK.dissipation, label: 'blow-up proved' },
            { x: 0.4, color: INK.exact },
          ]}
          height={(w) => Math.min(340, Math.max(260, w * 0.5))}
          xLabel="degree of friction α"
          yLabel="% of energy that got through"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Amount of friction ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <OptionGroup aria-label="Length of the ladder" options={lengths.map((l) => ({ value: String(l), label: `${l} scales` }))} value={String(length)} onValueChange={(v) => setLength(Number(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value="α < 1/3" label="Blow-up proved" tone="rose" />
          <DemoStat value="α = 2/5" label="Matches 3D scaling; regular" tone="purple" />
          <DemoStat value={`${chosen.done.length}/${ALPHAS.length}`} label="Runs finished" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Scale n loses energy to friction at the rate 2νλ<sup>2αn</sup> with λ = 2. Each run lasts until t = {UNTIL}. Values under 0.0001% are drawn at the bottom. The pink dashed line is α =
          2/5.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
