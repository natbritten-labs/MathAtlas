'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { axiomCheck, measure } from '@/lib/probability/foundations';
import { mulberry32, pick } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Kolmogorov's axioms on a finite sample space: six outcomes, a weight on each, and events as sets
 * of outcomes. The axioms (non-negative, total 1, additive) are checked live, the addition rule
 * P(A ∪ B) = P(A) + P(B) − P(A ∩ B) is verified, and rolling the die shows frequencies obeying
 * the same rules.
 */

const OUTCOMES = [1, 2, 3, 4, 5, 6];
const ROLLS = 10_000;

export function AxiomsDemo() {
  const [raw, setRaw] = useState([1, 1, 1, 1, 1, 1]);
  const [a, setA] = useState<Set<number>>(new Set([0, 2, 4]));
  const [b, setB] = useState<Set<number>>(new Set([4, 5]));
  const [seed, setSeed] = useState(1);
  const [normalise, setNormalise] = useState(true);

  const total = raw.reduce((s, w) => s + w, 0);
  const weights = useMemo(() => (normalise && total > 0 ? raw.map((w) => w / total) : raw.map((w) => w / 6)), [raw, normalise, total]);
  const check = axiomCheck(weights);
  const union = new Set([...a, ...b]);
  const both = new Set([...a].filter((i) => b.has(i)));
  const pA = measure(weights, a);
  const pB = measure(weights, b);
  const pU = measure(weights, union);
  const pI = measure(weights, both);

  const rolls = useMemo(() => {
    if (!check.normalised) return null;
    const rng = mulberry32(seed * 1933 + raw.join('').length);
    const counts = new Array(6).fill(0);
    for (let r = 0; r < ROLLS; r++) counts[pick(rng, weights)]++;
    return counts.map((c) => c / ROLLS);
  }, [seed, raw, check.normalised, weights]);
  const freq = (ev: Set<number>) => (rolls ? [...ev].reduce((s, i) => s + rolls[i], 0) : NaN);

  const toggle = (set: Set<number>, setter: (s: Set<number>) => void, i: number) => {
    const next = new Set(set);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setter(next);
  };
  const bump = (i: number) => {
    const next = raw.slice();
    next[i] = (next[i] + 1) % 6;
    setRaw(next);
  };
  const name = (ev: Set<number>) => (ev.size ? `{${[...ev].sort().map((i) => OUTCOMES[i]).join(', ')}}` : '∅');

  let callout: string;
  if (!check.normalised)
    callout = `The weights add up to ${check.total.toFixed(3)}, not 1, so this is not a probability: the second axiom fails, and "the chance of something happening" would be ${pct(check.total, 1)}. Turn normalising back on.`;
  else {
    callout = `With these weights, A = ${name(a)} has probability ${pct(pA, 1)} and B = ${name(b)} has ${pct(pB, 1)}. Additivity gives P(A ∪ B) = ${pct(pU, 1)}, and the addition rule checks: P(A) + P(B) − P(A ∩ B) = ${pct(pA + pB - pI, 1)}.`;
    callout += both.size === 0 ? ' A and B do not overlap, so their probabilities simply add.' : ` The overlap A ∩ B = ${name(both)} would otherwise be counted twice.`;
    callout += ` In ${int(ROLLS)} simulated rolls the frequencies were ${pct(freq(a), 1)}, ${pct(freq(b), 1)} and ${pct(freq(union), 1)}: frequencies obey the same rules.`;
  }

  return (
    <DemoFrame>
      <ChartPanel>
        <BarChart
          labels={OUTCOMES.map(String)}
          observed={rolls ?? undefined}
          exact={weights}
          highlight={(i) => a.has(i) || b.has(i)}
          xLabel="outcome: tap to change its weight"
          yLabel="probability"
          onBar={bump}
          height={190}
          label="Weights of the six outcomes and their frequencies in simulated rolls. Outcomes in A or B are highlighted."
        />
        <Legend
          items={[
            { colour: INK.exact, label: 'probability', outline: true },
            { colour: INK.sim, label: 'frequency' },
            { colour: INK.event, label: 'in A or B' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="space-y-2" data-keyboard-scope>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 text-xs text-muted-foreground">weights</span>
            {OUTCOMES.map((o, i) => (
              <ActionButton key={o} onClick={() => bump(i)} title={`Outcome ${o}: weight ${raw[i]}; press to change`}>
                {o}: {raw[i]}
              </ActionButton>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 text-xs text-muted-foreground">event A</span>
            {OUTCOMES.map((o, i) => (
              <ToggleButton key={o} pressed={a.has(i)} onPressedChange={() => toggle(a, setA, i)} aria-label={`Outcome ${o} in A`}>
                {o}
              </ToggleButton>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 text-xs text-muted-foreground">event B</span>
            {OUTCOMES.map((o, i) => (
              <ToggleButton key={o} pressed={b.has(i)} onPressedChange={() => toggle(b, setB, i)} tone="violet" aria-label={`Outcome ${o} in B`}>
                {o}
              </ToggleButton>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={normalise} onPressedChange={setNormalise}>
            Divide weights by their total
          </ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Roll again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(pA, 1)} label="P(A)" />
          <DemoStat value={pct(pB, 1)} label="P(B)" tone="violet" />
          <DemoStat value={pct(pU, 1)} label="P(A ∪ B)" tone="emerald" />
          <DemoStat value={check.normalised ? 'hold' : 'fail'} label="axioms" tone={check.normalised ? 'cyan' : 'rose'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Weights run from 0 to 5. With normalising off, each weight is divided by 6 whatever the total, so the axioms can fail. Green bars are outcomes in A or B.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
