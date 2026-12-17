'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ONE, log10Big, orbit } from '@/lib/collatz/core';
import { parseStart, shortNumber } from '@/lib/collatz/input';
import { useLoop, WRAP_STAT } from '../shared/chart';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';
import { FlightChart } from './FlightChart';

/**
 * The rule, one step at a time, on any start the reader types (exact BigInt, up to 300 digits).
 * The flight is drawn on a log scale with odd steps (3n + 1) in orange and halvings in cyan.
 */

const MAX_STEPS = 100_000;
const SHOWN = 6;

const PRESETS: { label: string; text: string }[] = [
  { label: '27', text: '27' },
  { label: '7', text: '7' },
  { label: '97', text: '97' },
  { label: '2¹⁰ = 1024', text: '1024' },
  { label: '2¹⁰⁰ − 1', text: '2^100 - 1' },
  { label: 'a 300-digit number', text: '9'.repeat(300) },
];

export function HailstoneRunner() {
  const [text, setText] = useState('27');
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(20);
  const carry = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => parseStart(text), [text]);
  const flight = useMemo(() => {
    if (!parsed.ok) return null;
    const o = orbit(parsed.value, { maxSteps: MAX_STEPS });
    return { o, logs: o.values.map(log10Big), parity: o.values.map((v) => Number(v & ONE)) };
  }, [parsed]);

  const total = flight?.o.steps ?? 0;
  const shown = Math.min(pos, total);

  useLoop(box, playing && !!flight && shown < total, (dt) => {
    carry.current += dt * speed;
    const whole = Math.floor(carry.current);
    if (whole < 1) return;
    carry.current -= whole;
    if (shown + whole >= total) setPlaying(false);
    setPos(Math.min(total, shown + whole));
  });

  const reset = (t: string) => {
    setText(t);
    setPos(0);
    setPlaying(false);
    carry.current = 0;
  };

  const current = flight ? flight.o.values[shown] : null;
  const peakSoFar = flight ? flight.o.values.slice(0, shown + 1).reduce((a, b) => (b > a ? b : a), flight.o.values[0]) : null;
  const oddSoFar = flight ? flight.parity.slice(0, shown).reduce((a, b) => a + b, 0) : 0;
  const done = !!flight && shown === total;
  const start = parsed.ok ? parsed.value : null;

  const recent = flight
    ? flight.o.values.slice(Math.max(0, shown - SHOWN), shown + 1).map((v, i, arr) => {
        const prev = i > 0 ? arr[i - 1] : null;
        return { v, rule: prev === null ? null : (prev & ONE) === ONE ? 'odd' : 'even' };
      })
    : [];

  let callout: string;
  let tone: 'blue' | 'emerald' | 'rose' | 'amber' = 'blue';
  if (!flight || start === null) {
    callout = 'Type a whole number of at least 1. Powers such as 2^100 and 2^100 - 1 work too, up to 300 digits.';
    tone = 'rose';
  } else if (start === ONE) {
    callout = '1 is already there: one step goes 1 → 4 → 2 → 1, the loop every other start is conjectured to fall into.';
    tone = 'emerald';
  } else if (shown === 0) {
    callout = `Start at ${shortNumber(start)}. Press Step to apply the rule once, or Run to watch the whole flight. It is ${(start & ONE) === ONE ? 'odd, so the first step is 3n + 1' : 'even, so the first step halves it'}.`;
  } else if (!done) {
    callout = `Step ${shown}: ${shortNumber(current!)}, which is ${(current! & ONE) === ONE ? 'odd, so next comes 3n + 1 (orange)' : 'even, so next it halves (cyan)'}. So far ${oddSoFar} of ${shown} steps went up, and the highest point is ${shortNumber(peakSoFar!)}.`;
  } else if (!flight.o.reachedOne) {
    callout = `No 1 within ${MAX_STEPS.toLocaleString('en-US')} steps, where the page stops. Every start ever checked does reach 1; this cap is only to keep the page responsive.`;
    tone = 'amber';
  } else if (flight.o.oddSteps === 0) {
    callout = `A power of two falls straight down: ${total} halvings and not one odd step. Powers of two are the only starts that never go up.`;
    tone = 'emerald';
  } else {
    const digits = start.toString().length;
    const big = digits > 12;
    callout = `${shortNumber(start)} reached 1 after ${total} steps: ${flight.o.oddSteps} odd steps up and ${total - flight.o.oddSteps} halvings down. It peaked at ${shortNumber(flight.o.peak)} at step ${flight.o.peakStep}${
      start === BigInt(27) ? ', more than 340 times its start, before falling to 1 at step 111' : ''
    }.${big ? ` That is about ${(total / (log10Big(start) * Math.LN10)).toFixed(1)} × ln n steps; the coin-flip heuristic predicts about 10.4.` : ''} Then it would loop 1 → 4 → 2 → 1 forever.`;
    tone = 'emerald';
  }

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {flight && (
          <FlightChart
            label={`The flight of ${start !== null ? shortNumber(start) : ''} on a log scale, ${shown} of ${total} steps shown.`}
            series={[{ logs: flight.logs, parity: flight.parity, reveal: shown, width: total > 2000 ? 1 : 1.8 }]}
            xMax={Math.max(1, total)}
            yMax={Math.max(...flight.logs)}
            marks={[
              ...(done && flight.o.peakStep > 0 ? [{ step: flight.o.peakStep, log: flight.logs[flight.o.peakStep], colour: INK.data, label: `peak ${shortNumber(flight.o.peak, 12)}` }] : []),
              { step: shown, log: flight.logs[shown], colour: INK.highlight },
            ]}
          />
        )}
        <ol className="space-y-0.5 font-mono text-xs [overflow-wrap:anywhere]" aria-label="The latest steps">
          {recent.map((r, i) => (
            <li key={shown - recent.length + 1 + i} style={{ color: r.rule === 'odd' ? INK.odd : r.rule === 'even' ? INK.even : INK.text }}>
              {r.rule === null ? 'start ' : r.rule === 'odd' ? '3n + 1 → ' : 'n / 2 → '}
              {shortNumber(r.v, 40)}
            </li>
          ))}
        </ol>
      </div>
      <DemoControls>
        <NumberField label="Start n" value={text} onChange={reset} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => reset(p.text)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPos((p) => Math.min(total, p + 1))} disabled={!flight || done}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)} disabled={!flight || done}>
            {playing ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => (setPos(total), setPlaying(false))} disabled={!flight || done}>
            Show the whole flight
          </ActionButton>
          <ActionButton onClick={() => (setPos(0), setPlaying(false))} disabled={!flight || shown === 0}>
            Back to the start
          </ActionButton>
        </div>
        <LabeledSlider label="Run speed (steps per second)" value={speed} min={2} max={400} step={2} onValueChange={setSpeed} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={flight ? (flight.o.reachedOne ? total : `> ${MAX_STEPS}`) : '—'} label="Steps to reach 1" />
          <DemoStat value={flight ? shortNumber(flight.o.peak, 10) : '—'} label="Highest point" className={WRAP_STAT} />
          <DemoStat value={flight ? flight.o.oddSteps : '—'} label="Odd steps (3n + 1)" />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>Exact BigInt arithmetic. The height is on a log scale, with a power of ten at each gridline, so a 300-digit flight fits beside a two-digit one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
