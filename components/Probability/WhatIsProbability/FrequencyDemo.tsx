'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { DEVICES, largestGap, rollInto } from '@/lib/probability/chance';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Probability as long-run frequency. Roll a coin or a die as often as you like: the bars are the
 * share of rolls showing each face, the outlines the probabilities. The line follows the share
 * of the first face as the rolls pile up, on a log scale of rolls.
 */

const MAX_ROLLS = 5_000_000;

interface State {
  counts: number[];
  total: number;
  history: [number, number][];
}

function fresh(device: number, seed: number, start = 10): { state: State; rng: () => number } {
  const rng = mulberry32(seed * 7919 + device);
  const counts = new Array(DEVICES[device].faces.length).fill(0);
  const history: [number, number][] = [];
  for (let i = 0; i < start; i++) {
    rollInto(rng, DEVICES[device].probs, counts, 1);
    history.push([i + 1, counts[counts.length - 1] / (i + 1)]);
  }
  return { state: { counts, total: start, history }, rng };
}

export function FrequencyDemo() {
  const [device, setDevice] = useState(1);
  const [seed, setSeed] = useState(1);
  const sim = useRef(fresh(1, 1));
  const [state, setState] = useState<State>(sim.current.state);
  const [running, setRunning] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const d = DEVICES[device];
  const face = d.faces.length - 1; // follow the last face: tails, a six, the loaded six, a twenty

  const restart = (dev: number, s: number) => {
    sim.current = fresh(dev, s);
    setState(sim.current.state);
  };

  const roll = (count: number) => {
    const s = sim.current.state;
    const counts = s.counts.slice();
    let total = s.total;
    const history = s.history.slice();
    // Roll in pieces so the history keeps a point every so often on the log scale.
    let left = Math.min(count, MAX_ROLLS - total);
    while (left > 0) {
      const piece = Math.max(1, Math.min(left, Math.ceil(total * 0.05)));
      rollInto(sim.current.rng, d.probs, counts, piece);
      total += piece;
      left -= piece;
      history.push([total, counts[face] / total]);
    }
    sim.current.state = { counts, total, history };
    setState(sim.current.state);
    if (total >= MAX_ROLLS) setRunning(false);
  };

  useLoop(frameRef, running, () => roll(Math.max(1, Math.ceil(sim.current.state.total * 0.04))));

  const shares = state.counts.map((c) => c / Math.max(1, state.total));
  const gap = largestGap(state.counts, d.probs);
  const expectedGap = Math.sqrt((d.probs[face] * (1 - d.probs[face])) / Math.max(1, state.total));

  let callout: string;
  if (state.total < 100)
    callout = `After ${int(state.total)} rolls the shares are rough: the largest gap between a bar and its outline is ${pct(gap)}. A handful of rolls says little about the probabilities.`;
  else if (state.total < 100_000)
    callout = `After ${int(state.total)} rolls the largest gap is ${pct(gap, 2)}. The typical gap for one face is about √(p(1 − p)/n) = ${pct(expectedGap, 2)}: a hundred times more rolls makes it ten times smaller.`;
  else
    callout = `After ${int(state.total)} rolls the bars sit on their outlines, within ${pct(gap, 2)}. The frequency has settled on the probability, which is what the frequentist definition says a probability is: the share it settles on.`;
  if (d.id === 'loaded') callout += ' This die is loaded: a six comes up half the time. Nothing about its shape tells you that; only the rolls do.';

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <ChartPanel>
          <BarChart
            labels={d.faces}
            observed={shares}
            exact={d.probs}
            yMax={Math.max(0.6, ...shares, ...d.probs) * 1.05}
            yLabel="share of rolls"
            label={`Share of ${int(state.total)} rolls showing each face, against the probabilities.`}
            height={(w) => Math.min(220, Math.max(170, w * 0.32))}
          />
          <LineChart
            series={[{ points: state.history, colour: INK.sim }]}
            xDomain={[1, Math.max(100, state.total)]}
            yDomain={[0, 1]}
            logX
            refs={[{ y: d.probs[face], colour: INK.exact, label: `P(${d.faces[face]}) = ${+d.probs[face].toFixed(3)}` }]}
            xLabel="rolls (log scale)"
            yLabel={`share of ${d.faces[face]}`}
            formatY={(v) => `${Math.round(v * 100)}%`}
            label={`Running share of ${d.faces[face]} against the number of rolls.`}
            height={(w) => Math.min(220, Math.max(170, w * 0.32))}
          />
          <Legend
            items={[
              { colour: INK.sim, label: 'simulated share' },
              { colour: INK.exact, label: 'probability', outline: true },
            ]}
          />
        </ChartPanel>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="What to roll"
          options={DEVICES.map((v, i) => ({ value: i, label: v.name }))}
          value={device}
          onValueChange={(v) => {
            setDevice(v);
            setRunning(false);
            restart(v, seed);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => roll(1)}>Roll once</ActionButton>
          <ActionButton onClick={() => roll(100)}>Roll 100</ActionButton>
          <ActionButton onClick={() => roll(10_000)}>Roll 10,000</ActionButton>
          <ToggleButton pressed={running} onPressedChange={setRunning} disabled={state.total >= MAX_ROLLS}>
            {running ? 'Pause' : 'Keep rolling'}
          </ToggleButton>
          <ActionButton
            onClick={() => {
              const s = seed + 1;
              setSeed(s);
              setRunning(false);
              restart(device, s);
            }}
          >
            Start again
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={int(state.total)} label="rolls" />
          <DemoStat value={pct(shares[face], 2)} label={`share of ${d.faces[face]}`} />
          <DemoStat value={pct(gap, 2)} label="largest gap from the probabilities" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Rolls come from a seeded pseudo-random generator, so “Start again” gives a new, repeatable run. Capped at five million rolls.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
