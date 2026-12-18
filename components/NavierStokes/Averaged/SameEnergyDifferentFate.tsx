'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Dyadic } from '@/lib/navier-stokes/shells';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * Two ways to wire the same ladder of scales. Both keep exactly the same energy account and have
 * nonlinear terms of the same size; one collapses and the other, pure Obukhov wiring, never does.
 */

const SHELLS = 18;
const UNTIL = 5;
const MAX_STEPS = 30_000;

interface Track {
  d: Dyadic;
  steps: number;
  small: [number, number][];
  energy: [number, number][];
  /** True once energy has reached the bottom of the ladder. */
  through: boolean;
  done: boolean;
}

function track(nu: number, obukhov: number): Track {
  const d = new Dyadic({ shells: SHELLS, nu, alpha: 0.3, start: (n) => 0.8 * 4 ** -n, obukhov });
  return { d, steps: 0, small: [[0, d.sobolev(1)]], energy: [[0, d.energy()]], through: false, done: false };
}

function advanceTrack(k: Track, until: number): boolean {
  if (k.done || k.d.t >= until) return false;
  k.d.step(Math.min(k.d.stableDt(), 0.01));
  k.steps++;
  const s = k.d.sobolev(1);
  const last = k.small[k.small.length - 1];
  if (k.d.t - last[0] > 0.02 || s > last[1] * 1.2) {
    k.small.push([k.d.t, s]);
    k.energy.push([k.d.t, k.d.energy() + k.d.dissipated + k.d.escaped]);
  }
  if (k.d.escaped > 1e-4 * k.energy[0][1]) k.through = true;
  if (k.through || k.d.t >= UNTIL || k.steps > MAX_STEPS) k.done = true;
  return true;
}

export function SameEnergyDifferentFate({ pace = 0.8 }: { pace?: number }) {
  const [friction, setFriction] = useState<'none' | 'some'>('none');
  const [mix, setMix] = useState(100);
  const [running, setRunning] = useState(true);
  const [version, setVersion] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const nu = friction === 'none' ? 0 : 0.02;
  const pair = useMemo(() => {
    void version;
    return { a: track(nu, 0), b: track(nu, mix / 100), clock: 0 };
  }, [nu, mix, version]);
  const advance = useCallback(() => {
    const target = Math.min(UNTIL, pair.clock);
    const a = advanceTrack(pair.a, target);
    const b = advanceTrack(pair.b, target);
    return a || b;
  }, [pair]);
  useStepper(box, running, advance, 8, (dt) => {
    // Let the clock wait for whichever ladder is behind.
    const behind = [pair.a, pair.b].some((k) => !k.done && k.d.t < pair.clock - 0.05);
    if (!behind) pair.clock = Math.min(UNTIL, pair.clock + pace * Math.min(dt, 0.1));
  });
  const { a, b } = pair;
  const drift = Math.max(...[a, b].map((k) => Math.abs(k.energy[k.energy.length - 1][1] / k.energy[0][1] - 1)));
  const peak = (k: Track) => k.small.reduce((m, p) => Math.max(m, p[1]), 0);

  let callout: string;
  if (!a.done) callout = 'Both ladders start with the same energy in the same place, and both obey the same energy identity. Watch how much of it gets to small scales.';
  else if (b.through)
    callout = `Wiring A collapsed at t = ${a.d.t.toFixed(2)} and your wiring B, which is ${mix}% Obukhov, followed at t = ${b.d.t.toFixed(2)}. The energy account balances in both. ${mix < 100 ? 'Change the mix and see when the collapse goes away.' : ''}`;
  else if (!b.done) callout = `Wiring A has collapsed at t = ${a.d.t.toFixed(2)}. Wiring B carries on with the same energy account, and its small scales are still at ${fmt(b.small[b.small.length - 1][1])}.`;
  else
    callout = `Wiring A collapsed at t = ${a.d.t.toFixed(2)}. Wiring B never did: its small scales peaked at ${fmt(peak(b))}. No argument that uses only the energy account and the sizes of the terms can tell these two apart, so no such argument could prove that A stays smooth.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Energy account of both ladders: energy left plus energy lost, against time."
          series={[
            { points: a.energy, color: INK.dissipation, width: 5, label: 'A: energy left + lost' },
            { points: b.energy, color: INK.energy, width: 2, label: 'B: energy left + lost' },
          ]}
          xDomain={[0, UNTIL]}
          yDomain={[0, 0.5]}
          height={260}
          xLabel="time"
        />
        <LineChart
          label="Activity at small scales on a logarithmic scale, against time."
          series={[
            { points: a.small, color: INK.dissipation, label: 'A: small scales' },
            { points: b.small, color: INK.energy, label: 'B: small scales' },
          ]}
          logY
          xDomain={[0, UNTIL]}
          yDomain={[0.5, 1e6]}
          height={260}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Friction"
          options={[
            { value: 'none', label: 'No friction' },
            { value: 'some', label: 'The same friction in both' },
          ]}
          value={friction}
          onValueChange={setFriction}
        />
        <LabeledSlider label="Wiring B: share of Obukhov’s coupling" value={mix} min={0} max={100} step={10} displayValue={`${mix}%`} onValueChange={(v) => setMix(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => setVersion((v) => v + 1)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={a.through ? `t = ${a.d.t.toFixed(2)}` : '…'} label="A collapses" tone="rose" />
          <DemoStat value={b.through ? `t = ${b.d.t.toFixed(2)}` : b.done ? 'never' : '…'} label="B collapses" tone="emerald" />
          <DemoStat value={drift < 1e-4 ? '< 0.01%' : `${fmt(100 * drift, 2)}%`} label="Energy unaccounted for" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A: da<sub>n</sub>/dt = λ<sup>n−1</sup> a<sub>n−1</sub>² − λ<sup>n</sup> a<sub>n</sub> a<sub>n+1</sub>. B: da<sub>n</sub>/dt = λ<sup>n−1</sup> a<sub>n−1</sub> a<sub>n</sub> − λ<sup>n</sup> a<sub>n+1</sub>². Here λ = 2 with {SHELLS} scales, and “small scales” is the sum of
          4<sup>n</sup> a<sub>n</sub>². Collapse means that energy has reached the last scale.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
