'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { advanceVerify, covered, startVerify, type VerifyState } from '@/lib/collatz/verify';
import { VERIFICATION_MILESTONES, BARINA_CPU_YEARS, BARINA_GPU_YEARS } from '@/lib/collatz/data/verification';
import { shortNumber } from '@/lib/collatz/input';
import { Axes, FONT, PixelSvg, linear, superscript, useLoop } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Fifty years of verification records (published data, amber) and what this browser could add. A
 * short benchmark runs the sieved verifier near 2⁴⁰ for about half a second of computing; the page
 * then works out how long this one device would take to check everything up to the reader's target,
 * at that speed (and, generously, ignoring that numbers past 2⁶⁴ need wider arithmetic).
 */

const BENCH_MS = 500;

/** "87 × 2^60" with a real superscript. */
function boundNode(bound: string): React.ReactNode {
  const [base, exp] = bound.split('^');
  return exp === undefined ? (
    bound
  ) : (
    <>
      {base}
      <sup>{exp}</sup>
    </>
  );
}
const SECONDS_PER_YEAR = 365.25 * 24 * 3600;

export function VerificationHistory() {
  const ref = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState(71);
  const [benching, setBenching] = useState(false);
  const [rate, setRate] = useState<number | null>(null);
  const bench = useRef<{ state: VerifyState; cpuMs: number } | null>(null);

  useLoop(ref, benching, () => {
    const b = bench.current;
    if (!b) return;
    const t0 = performance.now();
    while (performance.now() - t0 < 10) advanceVerify(b.state, 2000);
    b.cpuMs += performance.now() - t0;
    if (b.cpuMs >= BENCH_MS) {
      setRate(covered(b.state) / (b.cpuMs / 1000));
      setBenching(false);
    }
  });

  const startBench = () => {
    bench.current = { state: startVerify('sieve', 2 ** 40, 16), cpuMs: 0 };
    setRate(null);
    setBenching(true);
  };

  const years = rate ? 2 ** target / rate / SECONDS_PER_YEAR : null;
  const last = VERIFICATION_MILESTONES[VERIFICATION_MILESTONES.length - 1];
  const beyond = target > last.log2;

  let callout: string;
  if (rate === null)
    callout = `Each amber point is a published check: every start below the bound reaches 1. The bound has grown from about 2²⁵ in 1973 to 2⁷¹ in 2025, on average one doubling every 21 months since 2000. ${benching ? 'Measuring this browser…' : 'Measure this browser to see where it would stand.'}`;
  else {
    const y = years as number;
    const span = y < 1 / 365 ? `${(y * SECONDS_PER_YEAR).toPrecision(2)} seconds` : y < 1 ? `${(y * 365.25).toPrecision(2)} days` : `${shortNumber(Math.round(y))} years`;
    callout = `This browser checked about ${shortNumber(Math.round(rate))} starts a second near 2⁴⁰. At that speed, checking everything below 2${superscript(target)} would take ${span} on this one device${
      target >= 60 ? `; Barina’s run to 2⁷¹ used ${BARINA_CPU_YEARS.toLocaleString('en-US')} processor-years and ${BARINA_GPU_YEARS} graphics-card-years on European supercomputers` : ''
    }.${beyond ? ' Past 2⁷¹ nobody has checked yet.' : ''} Each extra power of 2 doubles the work.`;
  }

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(280, Math.max(200, w * 0.48))} label="Verification bounds by year, as powers of 2.">
          {(w, h) => {
            const box = { left: 40, right: w - 10, top: 12, bottom: h - 34 };
            const x = linear(1970, 2030, box.left, box.right);
            const y = linear(20, 80, box.bottom, box.top);
            const narrow = w < 480;
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={narrow ? [1980, 2000, 2020] : [1970, 1980, 1990, 2000, 2010, 2020, 2030]} yTicks={[20, 40, 60, 80]} formatX={(v) => String(v)} formatY={(v) => `2${superscript(v)}`} xLabel="year" />
                <line x1={box.left} x2={box.right} y1={y(target)} y2={y(target)} stroke={INK.highlight} strokeDasharray="4 3" />
                <text x={box.left + 4} y={y(target) - 4} fontSize={FONT.tick} fill={INK.highlight}>
                  your target 2{superscript(target)}
                </text>
                {VERIFICATION_MILESTONES.map((m) => (
                  <circle key={`${m.year}`} cx={x(m.year)} cy={y(m.log2)} r={4} fill={INK.data}>
                    <title>{`${m.who}, ${m.when}: ${m.bound}`}</title>
                  </circle>
                ))}
                <text x={x(last.year) - 6} y={y(last.log2) - 10} fontSize={FONT.tick} fill={INK.data} textAnchor="end">
                  Barina, 2⁷¹
                </text>
              </>
            );
          }}
        </PixelSvg>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <tbody>
              {VERIFICATION_MILESTONES.map((m) => (
                <tr key={`${m.year}`}>
                  <td className="whitespace-nowrap pr-3" style={{ color: INK.dim }}>
                    {m.when}
                  </td>
                  <td className="pr-3">{m.who}</td>
                  <td className="whitespace-nowrap text-right font-mono" style={{ color: INK.data }}>
                    {boundNode(m.bound)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Target" value={target} min={40} max={80} displayValue={`2^${target}`} onValueChange={(v) => setTarget(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={startBench} disabled={benching}>
            {benching ? 'Measuring…' : rate === null ? 'Measure this browser' : 'Measure again'}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={rate ? `${shortNumber(Math.round(rate))}/s` : '—'} label="This browser, sieved, near 2⁴⁰" tone="emerald" />
          <DemoStat value={years === null ? '—' : years < 1 ? '< 1 year' : `${shortNumber(Math.round(years))} years`} label={`To check up to 2^${target}`} alarming={years !== null && years > 100} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Sources: Barina, Journal of Supercomputing 81 (2025), article 810, for the history and his milestones from 2⁶⁸ (May 2020) to 2⁷¹ (January 2025); Oliveira e
          Silva’s verification page for 2000, 2009 and Roosendaal’s 2⁶⁰ (2011); Lagarias’s annotated bibliography for 3 × 2⁵³ (1999). Hover a point for its source.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
