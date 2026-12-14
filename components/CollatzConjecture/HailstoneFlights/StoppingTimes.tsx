'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ONE, log10Big, orbit } from '@/lib/collatz/core';
import { parseStart, shortNumber } from '@/lib/collatz/input';
import { coefficientStoppingTime, parityVector } from '@/lib/collatz/parity';
import { runRecordScan, stoppingTimeHistogram } from '@/lib/collatz/records';
import { Axes, FONT, PixelSvg, linear, superscript } from '../shared/chart';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';
import { FlightChart } from '../ThreeNPlusOne/FlightChart';
import { MathText } from '@/components/shared/MathText';

/**
 * Two clocks on one flight: the stopping time (steps until the orbit first drops below its start)
 * and the total stopping time (steps until it reaches 1). The stopping time is short for most starts
 * and is fixed by the start's residue mod a power of 2; the histogram shows its distribution.
 */

const HIST_N = 100_000;
const CAP = 100_000;

export function StoppingTimes({ histN = HIST_N }: { histN?: number }) {
  const [text, setText] = useState('27');
  const parsed = useMemo(() => parseStart(text), [text]);
  const hist = useMemo(() => stoppingTimeHistogram(runRecordScan(histN)), [histN]);
  const total = hist.reduce((a, b) => a + b, 0);

  const data = useMemo(() => {
    if (!parsed.ok) return null;
    const n = parsed.value;
    const o = orbit(n, { maxSteps: CAP });
    let cls: { j: number; modulus: bigint; residue: bigint; cSteps: number } | null = null;
    if (n > ONE) {
      const bits = parityVector(n, 400);
      const j = coefficientStoppingTime(bits);
      if (j !== null) {
        const modulus = ONE << BigInt(j);
        cls = { j, modulus, residue: n % modulus, cSteps: j + bits.slice(0, j).reduce((a, b) => a + b, 0) };
      }
    }
    return { n, o, logs: o.values.map(log10Big), parity: o.values.map((v) => Number(v & ONE)), cls };
  }, [parsed]);

  const sigma = data?.o.stoppingTime ?? null;
  const bars = hist.map((c, s) => ({ s, c })).filter((b) => b.c > 0);

  let callout = 'Type a whole number of at least 1, up to 300 digits.';
  if (data) {
    const { n, o, cls } = data;
    if (n === ONE) callout = '1 is where flights end, so it has no stopping time. Try 27, 7 or any even number.';
    else if (sigma === null) callout = `This start has not dropped below itself within ${CAP.toLocaleString('en-US')} steps, where the page stops.`;
    else {
      callout = `${shortNumber(n)} first drops below itself after ${sigma} step${sigma === 1 ? '' : 's'} (its stopping time) and reaches 1 after ${o.reachedOne ? o.steps : `more than ${CAP}`} (its total stopping time). `;
      if ((n & ONE) === BigInt(0)) callout += 'Every even start drops at once: halving it is the first step.';
      else if (n % BigInt(4) === ONE) callout += 'Starts with n ≡ 1 (mod 4) always drop in three steps: 3n + 1 is divisible by 4, and (3n + 1)/4 is less than n.';
      else if (cls && cls.cSteps === sigma)
        callout += `The stopping time is decided by the last ${cls.j} binary digits: ${shortNumber(n)} ≡ ${shortNumber(cls.residue)} (mod 2${superscript(cls.j)}), and every large enough start in that class drops after exactly ${sigma} steps too. The total stopping time obeys no such rule.`;
    }
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {data && (
          <FlightChart
            label={`The flight of ${shortNumber(data.n)}, with its start level and the step where it first drops below it.`}
            series={[{ logs: data.logs, parity: data.parity, width: data.o.steps > 2000 ? 1 : 1.6 }]}
            hLines={[{ log: data.logs[0], colour: INK.highlight, label: 'start' }]}
            marks={[
              ...(sigma !== null ? [{ step: sigma, log: data.logs[sigma], colour: INK.holds, label: `drops below: ${sigma}` }] : []),
              ...(data.o.reachedOne && data.o.steps > 0 ? [{ step: data.o.steps, log: 0, colour: INK.orbit, label: `1: ${data.o.steps}` }] : []),
            ]}
            height={(w) => Math.min(260, Math.max(190, w * 0.44))}
          />
        )}
        <PixelSvg height={(w) => Math.min(220, Math.max(170, w * 0.36))} label={`Stopping times of the starts 2 to ${histN}.`}>
          {(w, h) => {
            const b = { left: 44, right: w - 8, top: 12, bottom: h - 34 };
            const show = bars.slice(0, w < 420 ? 10 : 14);
            const x = linear(0, show.length, b.left, b.right);
            const y = linear(0, 0.64, b.bottom, b.top);
            const bw = (b.right - b.left) / Math.max(1, show.length);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[]} yTicks={[0, 0.25, 0.5]} xLabel="stopping time" yLabel="share of starts" formatY={(v) => `${v * 100}%`} />
                {show.map((bar, i) => (
                  <g key={bar.s}>
                    <rect
                      x={x(i) + bw * 0.12}
                      y={y(bar.c / total)}
                      width={bw * 0.76}
                      height={Math.max(0.5, b.bottom - y(bar.c / total))}
                      fill={bar.s === sigma ? INK.highlight : INK.holds}
                      fillOpacity={bar.s === sigma ? 1 : 0.75}
                    />
                    <text x={x(i) + bw / 2} y={b.bottom + 13} fontSize={FONT.tick} fill={bar.s === sigma ? INK.highlight : INK.dim} textAnchor="middle">
                      {bar.s}
                    </text>
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <NumberField label="Start n" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          {['27', '7', '11', '13', '2^100 - 1', '2^200 + 1'].map((t) => (
            <ActionButton key={t} onClick={() => setText(t)}>
              <MathText>{t.replace(' - ', ' − ')}</MathText>
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={sigma ?? '—'} label="Stopping time: first drop below n" tone="emerald" />
          <DemoStat value={data ? (data.o.reachedOne ? data.o.steps : `> ${CAP}`) : '—'} label="Total stopping time: reaches 1" />
          <DemoStat value={sigma !== null ? `${((100 * (hist[sigma] ?? 0)) / total).toFixed(2)}%` : '—'} label={`Starts up to ${histN.toLocaleString('en-US')} with that stopping time`} tone="amber" />
        </div>
        <DemoCallout tone={data ? 'emerald' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>
          Flight: orange for 3n + 1, cyan for halving; the dashed yellow line is the start’s own height, the green dot the first step below it. Bars: the share of starts from 2 to{' '}
          {histN.toLocaleString('en-US')} with each stopping time, your start’s in yellow.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

