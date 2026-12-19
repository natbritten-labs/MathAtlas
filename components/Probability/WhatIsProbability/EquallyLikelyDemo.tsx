'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { COUNTING_MODELS } from '@/lib/probability/chance';
import { mulberry32 } from '@/lib/probability/random';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Counting favourable outcomes over all outcomes only works when the outcomes are equally likely.
 * Each question is answered twice, by a list of outcomes that are not equally likely and by one
 * that is, and a simulation decides between them.
 */

export function EquallyLikelyDemo() {
  const [which, setWhich] = useState(0);
  const [trials, setTrials] = useState(0);
  const [hits, setHits] = useState(0);
  const rng = useRef(mulberry32(17));
  const m = COUNTING_MODELS[which];
  const naive = m.naive.favourable / m.naive.outcomes.length;
  const correct = m.correct.favourable / m.correct.outcomes.length;
  const share = trials ? hits / trials : NaN;

  const run = (n: number) => {
    let h = 0;
    for (let i = 0; i < n; i++) if (m.trial(rng.current)) h++;
    setTrials((t) => t + n);
    setHits((x) => x + h);
  };

  let callout: string;
  if (!trials) callout = `Two answers: ${m.naive.favourable} of ${m.naive.outcomes.length} listed outcomes gives ${pct(naive)}; ${m.correct.favourable} of ${m.correct.outcomes.length} gives ${pct(correct)}. Run the experiment to see which list is right.`;
  else {
    const closer = Math.abs(share - correct) < Math.abs(share - naive) ? 'equally likely' : 'naive';
    callout = `In ${int(trials)} trials the event happened ${pct(share)} of the time. ${
      trials < 300
        ? 'That is not many yet.'
        : closer === 'equally likely'
          ? `That matches the count over equally likely outcomes, ${pct(correct)}, not the naive ${pct(naive)}.`
          : 'Keep going: with more trials the frequency moves to the equally likely count.'
    }`;
  }

  const List = ({ title, outcomes, favourable, colour }: { title: string; outcomes: readonly string[]; favourable: number; colour: string }) => (
    <div className="rounded-lg border p-3" style={{ borderColor: colour }}>
      <p className="mb-2 text-xs font-semibold" style={{ color: colour }}>
        {title}
      </p>
      <div className="flex flex-wrap gap-1">
        {outcomes.map((o, i) => (
          <span
            key={o}
            className="rounded px-1.5 py-0.5 font-mono text-xs"
            style={{ background: isFavourable(m.id, o, i, favourable) ? 'rgba(52,211,153,0.25)' : 'rgba(255,255,255,0.06)', color: INK.text }}
          >
            {o}
          </span>
        ))}
      </div>
      <p className="mt-2 text-xs" style={{ color: INK.dim }}>
        {favourable} favourable of {outcomes.length}: {pct(favourable / outcomes.length)}
      </p>
    </div>
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="text-sm">{m.question}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <List title="Outcomes that are not equally likely" outcomes={m.naive.outcomes} favourable={m.naive.favourable} colour={INK.fail} />
          <List title="Equally likely outcomes" outcomes={m.correct.outcomes} favourable={m.correct.favourable} colour={INK.exact} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Question"
          options={COUNTING_MODELS.map((q, i) => ({ value: i, label: ['Two coins', 'Sum of seven', 'Two children'][i] ?? q.id }))}
          value={which}
          onValueChange={(v) => {
            setWhich(v);
            setTrials(0);
            setHits(0);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => run(10)}>Run 10 trials</ActionButton>
          <ActionButton onClick={() => run(1000)}>Run 1,000</ActionButton>
          <ActionButton onClick={() => run(100_000)}>Run 100,000</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(naive)} label="naive count" alarming />
          <DemoStat value={pct(correct)} label="equally likely count" tone="cyan" />
          <DemoStat value={trials ? pct(share) : '—'} label={`simulated (${int(trials)} trials)`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Green marks the favourable outcomes in each list. The simulation tosses fair coins and rolls fair dice; the children are boys or girls with probability ½ each.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** Which listed outcomes are favourable, for colouring. */
function isFavourable(id: string, outcome: string, index: number, favourable: number): boolean {
  if (id === 'two-coins') return outcome.includes('H');
  if (id === 'sum-seven') return outcome === '7' || (/^[1-6]{2}$/.test(outcome) && Number(outcome[0]) + Number(outcome[1]) === 7);
  if (id === 'boys') return outcome === 'one of each' || outcome === 'BG' || outcome === 'GB';
  return index < favourable;
}
