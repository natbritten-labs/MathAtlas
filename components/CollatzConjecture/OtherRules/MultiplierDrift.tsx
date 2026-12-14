'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { measuredDrift, mulberry32 } from '@/lib/collatz/generalised';
import { logBig } from '@/lib/collatz/core';
import { Axes, FONT, PixelSvg, linear, niceTicks, pathThrough } from '../shared/chart';
import { INK, seriesColour } from '../shared/palette';

/**
 * Why 3 is the multiplier on the edge. For n ↦ qn + 1 (q odd), follow odd number to odd number:
 * multiply by q, then halve as often as possible. The number of halvings after qn + 1 is 1 with
 * probability ½, 2 with probability ¼, …, averaging 2, so a typical odd step multiplies by q/4. The
 * page measures the average of ln(next/previous) over real orbits and compares it with ln(q/4), and
 * draws a few orbits against the predicted slope.
 */

const ORBITS = 6;
const ODD_STEPS = 80;
const CAP_BITS = 120;

function sampleOrbits(q: number, seed: number): number[][] {
  const rand = mulberry32(seed);
  const Q = BigInt(q);
  const out: number[][] = [];
  for (let s = 0; s < ORBITS; s++) {
    let x = BigInt(Math.floor(1e6 + rand() * 1e6)) | BigInt(1);
    const logs = [logBig(x) / Math.LN2];
    for (let k = 0; k < ODD_STEPS; k++) {
      x = Q * x + BigInt(1);
      while ((x & BigInt(1)) === BigInt(0)) x >>= BigInt(1);
      logs.push(logBig(x) / Math.LN2);
      if (x === BigInt(1) || logs[logs.length - 1] > CAP_BITS) break;
    }
    out.push(logs);
  }
  return out;
}

export function MultiplierDrift() {
  const [q, setQ] = useState(5);
  const [seed, setSeed] = useState(1);
  const drift = useMemo(() => measuredDrift(q, { starts: 300, steps: 60, seed }), [q, seed]);
  const orbits = useMemo(() => sampleOrbits(q, seed + 100), [q, seed]);
  const predicted = Math.log(q / 4);
  const slope = predicted / Math.LN2; // bits per odd step

  let callout: string;
  if (q === 1) callout = 'With q = 1 each odd step multiplies by about 1/4: n + 1 is at most twice n and is then halved at least once. Every orbit falls, and this is easy to prove.';
  else if (q === 3)
    callout = `With q = 3 the typical factor per odd step is 3/4, so orbits should drift down: measured ${drift.mean.toFixed(3)} against ln(3/4) = ${predicted.toFixed(3)}. 3 is the only odd multiplier besides 1 below 4, which is why 3n + 1 sits on the edge: downward drift on average, but not so strong that a proof falls out.`;
  else
    callout = `With q = ${q} the typical factor per odd step is ${q}/4 > 1: measured ${drift.mean.toFixed(3)} against ln(${q}/4) = ${predicted.toFixed(3)}. Almost every orbit should grow without bound, as the sample orbits do until the page stops them at 2${'¹²⁰'}. Yet small cycles still exist (for 5n + 1, through 1, 13 and 17), and no orbit has been proved to diverge.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(250, Math.max(180, w * 0.42))} label={`Six orbits of ${q}n + 1 from odd number to odd number, in binary digits, with the predicted slope.`}>
          {(w, h) => {
            const box = { left: 40, right: w - 10, top: 12, bottom: h - 34 };
            const x = linear(0, ODD_STEPS, box.left, box.right);
            const y = linear(0, CAP_BITS, box.bottom, box.top);
            const start = 20.5;
            const end = Math.max(0, Math.min(CAP_BITS, start + slope * ODD_STEPS));
            const endStep = slope === 0 ? ODD_STEPS : Math.min(ODD_STEPS, ((slope > 0 ? CAP_BITS : 0) - start) / slope);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={niceTicks(0, ODD_STEPS, 4)} yTicks={[0, 40, 80, 120]} xLabel="odd steps" yLabel="binary digits" />
                <line x1={x(0)} y1={y(start)} x2={x(endStep)} y2={y(slope > 0 ? Math.min(CAP_BITS, start + slope * endStep) : Math.max(0, end))} stroke={INK.model} strokeWidth={2} strokeDasharray="5 4" />
                {orbits.map((o, i) => (
                  <path key={i} d={pathThrough(o.map((v, k) => [x(k), y(Math.min(CAP_BITS, v))]))} stroke={seriesColour(i)} strokeWidth={1.3} fill="none" opacity={0.85} />
                ))}
                <text x={box.right - 4} y={box.top + 12} fontSize={FONT.tick} fill={INK.model} textAnchor="end">
                  pink: slope log₂({q}/4) per odd step
                </text>
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Multiplier q (odd)" value={q} min={1} max={11} step={2} displayValue={`${q}n + 1`} onValueChange={(v) => setQ(Math.round(v) | 1)} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New random starts</ActionButton>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={drift.mean.toFixed(3)} label="Measured mean ln change per odd step" />
          <DemoStat value={predicted.toFixed(3)} label={`Predicted ln(${q}/4)`} tone="fuchsia" />
          <DemoStat value={drift.samples.toLocaleString('en-US')} label="Odd steps measured" />
        </div>
        <DemoCallout tone={q > 3 ? 'rose' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>
          Starts are 300 odd numbers between 10⁶ and 2 × 10⁶ from a seeded generator, each followed for 60 odd steps (or until it reaches 1 or passes 2⁹⁰), in exact
          arithmetic. The prediction assumes each halving is a fair coin flip, which Terras’s theorem makes exact for the first steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
