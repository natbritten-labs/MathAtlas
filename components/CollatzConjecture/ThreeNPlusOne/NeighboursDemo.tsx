'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ONE, log10Big, orbit, totalStoppingTime } from '@/lib/collatz/core';
import { parseStart, shortNumber } from '@/lib/collatz/input';
import { Axes, FONT, PixelSvg, linear, niceTicks } from '../shared/chart';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';
import { FlightChart } from './FlightChart';

/**
 * Neighbouring starts fly very differently. The flights of n − 1, n and n + 1 side by side, and the
 * number of steps to reach 1 for every start within 20 of n, computed exactly in BigInt.
 */

const RADIUS = 20;
const MAX_DIGITS = 60;
const CAP = 100_000;

export function NeighboursDemo() {
  const [text, setText] = useState('27');
  const parsed = useMemo(() => parseStart(text, MAX_DIGITS), [text]);

  const data = useMemo(() => {
    if (!parsed.ok) return null;
    const n = parsed.value;
    const lo = n - BigInt(RADIUS) < ONE ? ONE : n - BigInt(RADIUS);
    const bars: { m: bigint; steps: number | null }[] = [];
    for (let m = lo; m <= n + BigInt(RADIUS); m++) bars.push({ m, steps: totalStoppingTime(m, CAP) });
    const trio = [n - ONE, n, n + ONE].filter((m) => m >= ONE).map((m) => ({ m, o: orbit(m, { maxSteps: CAP }) }));
    return { n, bars, trio };
  }, [parsed]);

  const stepsOf = (m: bigint) => data?.bars.find((b) => b.m === m)?.steps ?? null;

  let callout = 'Type a whole number of at least 1, up to 60 digits.';
  let stats: { left: string; mid: string; right: string } | null = null;
  if (data) {
    const n = data.n;
    const s = stepsOf(n);
    const before = stepsOf(n - ONE);
    const after = stepsOf(n + ONE);
    stats = { left: before === null ? '—' : String(before), mid: s === null ? '—' : String(s), right: after === null ? '—' : String(after) };
    const known = data.bars.filter((b) => b.steps !== null) as { m: bigint; steps: number }[];
    const longest = known.reduce((a, b) => (b.steps > a.steps ? b : a), known[0]);
    // Longest run of consecutive starts with exactly the same number of steps.
    let best = { from: known[0].m, length: 1, steps: known[0].steps };
    let run = { from: known[0].m, length: 1, steps: known[0].steps };
    for (let i = 1; i < known.length; i++) {
      if (known[i].steps === known[i - 1].steps && known[i].m === known[i - 1].m + ONE) run = { ...run, length: run.length + 1 };
      else run = { from: known[i].m, length: 1, steps: known[i].steps };
      if (run.length > best.length) best = run;
    }
    const jump = before !== null && s !== null && after !== null ? Math.max(Math.abs(s - before), Math.abs(s - after)) : 0;
    callout = `${shortNumber(n)} takes ${s ?? 'more than 100,000'} steps${before !== null ? `, ${shortNumber(n - ONE)} takes ${before}` : ''}${after !== null ? ` and ${shortNumber(n + ONE)} takes ${after}` : ''}. `;
    callout +=
      jump >= 40
        ? `A difference of ${jump} steps between next-door numbers: one extra unit at the start sends the flight somewhere completely different. `
        : 'These neighbours are close this time; try 27, 97 or 703, where they are not. ';
    callout += `In this window the longest flight starts at ${shortNumber(longest.m)} (${longest.steps} steps)${
      best.length >= 2 ? `, and ${best.length} consecutive starts from ${shortNumber(best.from)} all take exactly ${best.steps} steps: once neighbouring orbits merge, they share every step after.` : '.'
    }`;
  }

  const trioColours = [INK.orbit, INK.highlight, INK.orbit];

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {data && (
          <>
            <FlightChart
              label={`Flights of ${data.trio.map((t) => shortNumber(t.m)).join(', ')} on a log scale.`}
              series={data.trio.map((t, i) => ({
                logs: t.o.values.map(log10Big),
                colour: t.m === data.n ? trioColours[1] : t.m < data.n ? trioColours[0] : trioColours[2],
                width: t.m === data.n ? 2.2 : 1.4,
                opacity: t.m === data.n ? 1 : 0.85,
                dashed: t.m > data.n && i > 0,
              }))}
              height={(w) => Math.min(260, Math.max(190, w * 0.42))}
            />
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {data.trio.map((t) => (
                <span key={t.m.toString()} style={{ color: t.m === data.n ? trioColours[1] : t.m < data.n ? trioColours[0] : trioColours[2] }} className="[overflow-wrap:anywhere]">
                  {t.m === data.n ? 'n = ' : t.m < data.n ? 'n − 1 = ' : 'n + 1 = '}
                  {shortNumber(t.m, 16)}
                </span>
              ))}
            </div>
            <PixelSvg height={(w) => Math.min(210, Math.max(160, w * 0.32))} label={`Steps to reach 1 for every start within ${RADIUS} of n.`}>
              {(w, h) => {
                const box = { left: 40, right: w - 8, top: 10, bottom: h - 30 };
                const max = Math.max(1, ...data.bars.map((b) => b.steps ?? 0));
                const x = linear(0, data.bars.length, box.left, box.right);
                const y = linear(0, max * 1.08, box.bottom, box.top);
                const bw = (box.right - box.left) / data.bars.length;
                const nIndex = data.bars.findIndex((b) => b.m === data.n);
                return (
                  <>
                    <Axes box={box} x={x} y={y} xTicks={[]} yTicks={niceTicks(0, max * 1.08, 4)} />
                    {data.bars.map((b, i) => {
                      const v = b.steps ?? max;
                      return (
                        <rect
                          key={i}
                          x={x(i) + bw * 0.12}
                          y={y(v)}
                          width={Math.max(1, bw * 0.76)}
                          height={Math.max(0.5, box.bottom - y(v))}
                          fill={b.steps === null ? INK.open : b.m === data.n ? INK.highlight : INK.orbit}
                          fillOpacity={b.m === data.n ? 1 : 0.75}
                        />
                      );
                    })}
                    <text x={box.left} y={h - 10} fontSize={FONT.tick} fill={INK.dim} textAnchor="start">
                      {shortNumber(data.bars[0].m, 12)}
                    </text>
                    {nIndex >= 0 && (
                      <text x={x(nIndex) + bw / 2} y={h - 10} fontSize={FONT.tick} fill={INK.highlight} textAnchor="middle">
                        n
                      </text>
                    )}
                    <text x={box.right} y={h - 10} fontSize={FONT.tick} fill={INK.dim} textAnchor="end">
                      {shortNumber(data.bars[data.bars.length - 1].m, 12)}
                    </text>
                  </>
                );
              }}
            </PixelSvg>
          </>
        )}
      </div>
      <DemoControls>
        <NumberField label="The middle start n" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          {['27', '97', '703', '6171', '77031', '2^64'].map((t) => (
            <ActionButton key={t} onClick={() => setText(t)}>
              {t.replace('2^64', '2⁶⁴')}
            </ActionButton>
          ))}
          <ActionButton onClick={() => parsed.ok && setText((parsed.value + ONE).toString())} disabled={!parsed.ok}>
            n + 1
          </ActionButton>
          <ActionButton onClick={() => parsed.ok && parsed.value > ONE && setText((parsed.value - ONE).toString())} disabled={!parsed.ok}>
            n − 1
          </ActionButton>
        </div>
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <DemoStat value={stats.left} label="Steps for n − 1" />
            <DemoStat value={stats.mid} label="Steps for n" tone="amber" />
            <DemoStat value={stats.right} label="Steps for n + 1" />
          </div>
        )}
        <DemoCallout tone={data ? 'blue' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>
          Lines: n in yellow, n − 1 in blue, n + 1 in dashed blue. Bars: steps to reach 1 for each start within {RADIUS} of n, with n in yellow. Exact BigInt
          arithmetic, starts up to {MAX_DIGITS} digits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
