'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ruinExpectedDuration, ruinPath, ruinWinProbability } from '@/lib/probability/random-walk';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * Gambler's ruin. Start with k chips and bet one at a time, winning each bet with probability p,
 * until you reach a target N or go broke. The exact chance of reaching the target is set beside
 * a crowd of simulated gamblers. A small edge against you, compounded over many bets, is decisive.
 */

const SHOWN = 12;
const BETS: { value: string; label: string; p: number }[] = [
  { value: 'fair', label: 'Fair coin', p: 0.5 },
  { value: 'roulette', label: 'Roulette red', p: 18 / 37 },
  { value: 'american', label: 'Double-zero roulette', p: 18 / 38 },
  { value: 'edge', label: 'You have the edge', p: 0.52 },
];

export function GamblersRuinDemo() {
  const [bet, setBet] = useState('roulette');
  const [k, setK] = useState(20);
  const [N, setN] = useState(40);
  const [seed, setSeed] = useState(1);
  const p = BETS.find((b) => b.value === bet)!.p;
  const start = Math.min(k, N - 1);

  const duration = ruinExpectedDuration(start, N, p);
  // Keep the work to a few million bets, so long fair games stay responsive.
  const gamblers = Math.max(200, Math.min(2000, Math.round(3e6 / Math.max(1, duration) / 100) * 100));

  const sims = useMemo(() => {
    const rng = mulberry32(seed * 6007 + N * 101 + start + bet.length);
    const paths: number[][] = [];
    let wins = 0;
    let steps = 0;
    for (let g = 0; g < gamblers; g++) {
      const path = ruinPath(rng, start, N, p);
      if (path[path.length - 1] >= N) wins++;
      steps += path.length - 1;
      if (g < SHOWN) paths.push(path);
    }
    return { paths, wins: wins / gamblers, meanSteps: steps / gamblers };
  }, [seed, start, N, p, bet, gamblers]);

  const exact = ruinWinProbability(start, N, p);
  const longest = Math.max(...sims.paths.map((q) => q.length - 1), 10);

  let callout = `Starting with ${start} chips and aiming for ${N}, winning each bet with probability ${fix(p, 4)}, the exact chance of reaching ${N} before going broke is ${pct(exact, 2)}. Of ${int(gamblers)} simulated gamblers, ${pct(sims.wins, 2)} made it. A game lasts ${fix(duration, 0)} bets on average (simulated: ${fix(sims.meanSteps, 0)}).`;
  if (bet === 'fair') callout += ` In a fair game the chance is simply k/N = ${start}/${N}: your share of the total money at stake.`;
  else if (p < 0.5)
    callout += ` A fair game would give you ${pct(start / N, 1)}. The house edge is only ${pct(1 - 2 * p, 1)} a bet, but it applies to every one of about ${fix(duration, 0)} bets. Bold play, staking everything at once, would do better.`;
  else callout += ' With a small edge in your favour the odds swing the other way, and grow with the number of bets.';

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={sims.paths.map((q, i) => ({
            points: q.map((v, t) => [t, v] as [number, number]),
            colour: q[q.length - 1] >= N ? INK.event : INK.fail,
            width: 1.3,
            opacity: 0.35 + (0.5 * (i + 1)) / SHOWN,
          }))}
          xDomain={[0, longest]}
          yDomain={[0, N]}
          refs={[
            { y: N, colour: INK.event, label: `target ${N}` },
            { y: start, colour: INK.dim, label: 'start', dash: '2 4' },
          ]}
          xLabel="bets"
          yLabel="chips"
          label={`${SHOWN} gamblers' fortunes, starting at ${start} and stopping at 0 or ${N}.`}
        />
        <Legend
          items={[
            { colour: INK.event, label: 'reached the target' },
            { colour: INK.fail, label: 'went broke' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Game" options={BETS.map((b) => ({ value: b.value, label: b.label }))} value={bet} onValueChange={setBet} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Starting chips k" value={start} min={1} max={N - 1} step={1} onValueChange={(v) => setK(Math.round(v))} />
          <LabeledSlider label="Target N" value={N} min={4} max={200} step={1} onValueChange={(v) => setN(Math.round(v))} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New gamblers</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(exact, 2)} label="exact P(reach target)" tone="cyan" />
          <DemoStat value={pct(sims.wins, 2)} label={`${int(gamblers)} gamblers`} />
          <DemoStat value={fix(duration, 0)} label="expected bets" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          With q = 1 − p and r = q/p, the chance of reaching N from k is (1 − rᵏ)/(1 − rᴺ) when p ≠ ½. Only the first {SHOWN} gamblers are drawn.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
