'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { logBig } from '@/lib/collatz/core';
import { DRIFT, T_STEPS_PER_LOG, logOrbit, randomWalk, seededRandom } from '@/lib/collatz/heuristic';
import { parseStart, shortNumber } from '@/lib/collatz/input';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';
import { FlightChart } from '../ThreeNPlusOne/FlightChart';

/**
 * A real orbit under T(n) = n/2 or (3n + 1)/2 beside random walks that start at the same height
 * and take steps of log(3/2) or log(1/2) by coin flip. The dashed line falls at the average rate,
 * ½ log(3/4) per step, and reaches 1 after (2 / log(4/3)) · ln n ≈ 6.95 ln n steps.
 */

const CAP = 40_000;

export function WalkVsOrbit() {
  const [text, setText] = useState('2^100 - 1');
  const [walks, setWalks] = useState(6);
  const [seed, setSeed] = useState(1);
  const parsed = useMemo(() => parseStart(text), [text]);

  const data = useMemo(() => {
    if (!parsed.ok) return null;
    const real = logOrbit(parsed.value, CAP);
    const ln = logBig(parsed.value);
    const rand = seededRandom(seed * 7919 + 17);
    const sims = Array.from({ length: walks }, () => randomWalk(ln, rand, CAP));
    return { real, ln, sims };
  }, [parsed, walks, seed]);

  const toLog10 = (xs: number[]) => xs.map((v) => v / Math.LN10);
  const predicted = data ? data.ln * T_STEPS_PER_LOG : 0;
  const realSteps = data ? data.real.logs.length - 1 : 0;
  const walkSteps = data ? data.sims.map((s) => s.length - 1) : [];
  const meanWalk = walkSteps.length ? walkSteps.reduce((a, b) => a + b, 0) / walkSteps.length : 0;
  const xMax = Math.max(1, realSteps, ...walkSteps, Math.ceil(predicted));

  let callout = 'Type a whole number of at least 1, up to 300 digits.';
  if (data) {
    if (data.ln === 0) callout = 'Start above 1: the walk and the orbit both begin where they would end.';
    else if (!data.real.reachedOne) callout = `The orbit has not reached 1 within ${CAP.toLocaleString('en-US')} steps, where the page stops.`;
    else {
      const lo = Math.min(...walkSteps);
      const hi = Math.max(...walkSteps);
      const inside = realSteps >= lo && realSteps <= hi;
      callout = `The real orbit (blue) took ${realSteps} steps of T. The ${walks} coin-flip walk${walks === 1 ? '' : 's'} (pink) took ${lo === hi ? lo : `${lo} to ${hi}`}, and the average rate predicts ${predicted.toFixed(
        0,
      )}. ${
        inside
          ? 'The real orbit is indistinguishable from a random walk here: it wanders up and down around the dashed line and lands among the walks.'
          : `The real orbit falls ${realSteps > hi ? 'later' : 'sooner'} than every walk this time; with more walks, or a new seed, the walks spread wider.`
      }${data.ln < 10 ? ' For small starts the fluctuations are as big as the drift, so the prediction is rough; try a start with dozens of digits.' : ''}`;
    }
  }

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        {data && (
          <FlightChart
            label="A real orbit on a log scale against random walks and the average drift."
            xLabel="steps of T"
            xMax={xMax}
            series={[
              ...data.sims.map((s) => ({ logs: toLog10(s), colour: INK.model, width: 1, opacity: 0.55 })),
              { logs: driftLine(data.ln, xMax), colour: INK.model, width: 2, dashed: true },
              { logs: toLog10(data.real.logs), colour: INK.orbit, width: 2 },
            ]}
          />
        )}
      </div>
      <DemoControls>
        <NumberField label="Start n" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          {['27', '2^100 - 1', '10^50 + 1', '3^200', '9'.repeat(300)].map((t) => (
            <ActionButton key={t} onClick={() => setText(t)}>
              {t.length > 20 ? 'a 300-digit number' : t.replace('2^100', '2¹⁰⁰').replace('10^50', '10⁵⁰').replace('3^200', '3²⁰⁰')}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="Random walks" value={walks} min={1} max={12} onValueChange={(v) => setWalks(Math.round(v))} tone="fuchsia" />
        <ActionButton onClick={() => setSeed((k) => k + 1)}>New coin flips</ActionButton>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={data?.real.reachedOne ? realSteps : '—'} label="Real orbit: steps of T" />
          <DemoStat value={meanWalk ? meanWalk.toFixed(0) : '—'} label="Walks: mean steps" tone="fuchsia" />
          <DemoStat value={data ? predicted.toFixed(0) : '—'} label={`Prediction: 6.95 × ln n${data ? ` = 6.95 × ${data.ln.toFixed(1)}` : ''}`} tone="fuchsia" />
        </div>
        <DemoCallout tone={data ? 'blue' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>
          Blue: the orbit of {data ? shortNumber(parsed.ok ? parsed.value : BigInt(1), 16) : 'n'} under T, exact in BigInt. Pink: walks that add log(3/2) or log(1/2) to ln n with
          equal chance, from a seeded generator, stopped at 1. Dashed pink: the average fall of ½ log(3/4) ≈ −0.144 per step.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** log₁₀ along the line falling at the average rate from ln n, one point per step until it reaches 1. */
function driftLine(ln: number, xMax: number): number[] {
  const out: number[] = [];
  for (let k = 0; k <= xMax; k++) {
    const v = ln + DRIFT * k;
    out.push(Math.max(0, v) / Math.LN10);
    if (v <= 0) break;
  }
  return out;
}
