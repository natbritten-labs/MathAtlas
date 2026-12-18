'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { normaliseRows, occupancy, powerIterate, simulateChain, stationary, step, tvDistance } from '@/lib/probability/markov';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * A three-state weather chain with an editable transition matrix. Each cell is a weight from 0
 * to 5; rows are normalised. From any starting day the forecast distribution converges to the
 * stationary distribution, found exactly by solving πP = π, and a long simulated run spends that
 * share of its days in each state.
 */

const STATES = ['Sunny', 'Cloudy', 'Rainy'];
const COLOURS = [INK.sim, INK.alt, INK.exact];
const DAYS = 20;
const RUN = 10_000;
const PRESETS: Record<string, number[][]> = {
  temperate: [
    [3, 1, 1],
    [2, 2, 1],
    [1, 2, 2],
  ],
  sticky: [
    [5, 1, 0],
    [1, 5, 1],
    [0, 1, 5],
  ],
  cycle: [
    [0, 5, 0],
    [0, 0, 5],
    [5, 0, 0],
  ],
};

export function WeatherDemo() {
  const [weights, setWeights] = useState(PRESETS.temperate);
  const [preset, setPreset] = useState('temperate');
  const [startState, setStartState] = useState(2);
  const [seed, setSeed] = useState(1);
  const P = useMemo(() => normaliseRows(weights), [weights]);
  const pi = stationary(P);

  const forecast = useMemo(() => {
    const out: number[][] = [];
    let d: number[] = STATES.map((_, i) => (i === startState ? 1 : 0));
    for (let t = 0; t <= DAYS; t++) {
      out.push(d);
      d = step(d, P);
    }
    return out;
  }, [P, startState]);
  const power = powerIterate(P, forecast[0], 1e-10, 5000);
  const run = useMemo(() => occupancy(simulateChain(mulberry32(seed * 911 + weights.flat().join('').length), P, startState, RUN), 3), [P, seed, startState, weights]);
  const gap = pi ? tvDistance(forecast[7], pi) : NaN;

  const bump = (i: number, j: number) => {
    const next = weights.map((r) => r.slice());
    next[i][j] = (next[i][j] + 1) % 6;
    setWeights(next);
    setPreset('custom');
  };

  let callout: string;
  if (!pi) callout = 'This chain has more than one stationary distribution: some states cannot reach each other, so where you end up depends on where you start.';
  else {
    callout = `Starting from a ${STATES[startState].toLowerCase()} day, a week later the forecast is ${forecast[7].map((v, i) => `${pct(v, 0)} ${STATES[i].toLowerCase()}`).join(', ')}, within ${pct(gap, 1)} of the stationary distribution ${pi.map((v, i) => `${pct(v, 1)} ${STATES[i].toLowerCase()}`).join(', ')}.`;
    callout += ` Over a simulated run of ${int(RUN)} days the shares were ${run.map((v) => pct(v / RUN, 1)).join(', ')}.`;
    if (power.steps >= 5000) callout += ' Repeated steps never settle here: the chain cycles, so the forecast keeps rotating even though the long-run shares exist.';
    else callout += ` Repeating the step until nothing changes takes ${power.steps} steps and lands on the same answer.`;
  }

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={STATES.map((_, s) => ({ points: forecast.map((d, t) => [t, d[s]] as [number, number]), colour: COLOURS[s], width: 2 }))}
          xDomain={[0, DAYS]}
          yDomain={[0, 1]}
          refs={pi ? pi.map((v, s) => ({ y: v, colour: COLOURS[s], dash: '3 4' })) : undefined}
          xLabel="days ahead"
          yLabel="forecast probability"
          formatY={(v) => `${Math.round(v * 100)}%`}
          label="Forecast probability of each weather state by day, with the stationary distribution dashed."
        />
        <Legend items={STATES.map((s, i) => ({ colour: COLOURS[i], label: s }))} />
      </ChartPanel>
      <DemoControls>
        <div className="overflow-x-auto">
          <table className="mx-auto text-sm" data-keyboard-scope>
            <caption className="pb-2 text-xs text-muted-foreground">Tomorrow&rsquo;s weather given today&rsquo;s. Tap a cell to change its weight (0 to 5).</caption>
            <thead>
              <tr>
                <th className="px-2 text-left text-xs font-normal text-muted-foreground">today ↓ tomorrow →</th>
                {STATES.map((s) => (
                  <th key={s} className="px-2 text-xs font-normal text-muted-foreground">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {STATES.map((s, i) => (
                <tr key={s}>
                  <th className="px-2 text-left text-xs font-normal" style={{ color: COLOURS[i] }}>
                    {s}
                  </th>
                  {STATES.map((t, j) => (
                    <td key={t} className="p-1">
                      <button
                        type="button"
                        onClick={() => bump(i, j)}
                        aria-label={`From ${s} to ${t}: weight ${weights[i][j]}, probability ${pct(P[i][j], 0)}. Press to increase.`}
                        className="w-16 rounded-md border bg-background px-2 py-1.5 font-mono tabular-nums hover:bg-muted"
                      >
                        {pct(P[i][j], 0)}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <OptionGroup
          aria-label="Preset"
          options={[
            { value: 'temperate', label: 'Temperate' },
            { value: 'sticky', label: 'Settled spells' },
            { value: 'cycle', label: 'Strict cycle' },
            { value: 'custom', label: 'Your own', disabled: preset !== 'custom' },
          ]}
          value={preset}
          onValueChange={(v) => {
            if (v === 'custom') return;
            setPreset(v);
            setWeights(PRESETS[v]);
          }}
        />
        <OptionGroup aria-label="Start" options={STATES.map((s, i) => ({ value: i, label: `Start ${s.toLowerCase()}` }))} value={startState} onValueChange={setStartState} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New simulated run</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          {STATES.map((s, i) => (
            <DemoStat key={s} value={pi ? pct(pi[i], 1) : '—'} label={`stationary ${s.toLowerCase()}`} tone={(['amber', 'violet', 'cyan'] as const)[i]} />
          ))}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The stationary distribution solves πP = π with the entries of π summing to 1, by Gaussian elimination. It exists and is unique when every state can reach
          every other.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
