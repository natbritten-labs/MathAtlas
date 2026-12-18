'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { GROWTH_MODELS, largestSizeWithin, type GrowthModel } from '@/lib/algorithms/core/growth';
import { CountChart } from '../shared/CountChart';
import { INK, seriesColour } from '../shared/palette';

const SHOWN = ['log', 'n', 'nlogn', 'n2', 'n3', '2n', 'nfact'];
const BUDGETS = [
  { label: '1 second', ops: 1e9 },
  { label: '1 day', ops: 8.64e13 },
  { label: '1 year', ops: 3.15e16 },
];

function sizeText(v: number): string {
  if (!Number.isFinite(v)) return 'any';
  if (v >= 1e15) return '> 10¹⁵';
  const one = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: 1 });
  if (v >= 1e12) return `${one(v / 1e12)} trillion`;
  if (v >= 1e9) return `${one(v / 1e9)} billion`;
  if (v >= 1e6) return `${one(v / 1e6)} million`;
  return v.toLocaleString('en-GB');
}

/**
 * Growth rates raced on a log scale. The reader picks which to show and how far to go, and can give
 * n log n a large constant factor to see that it delays, but never prevents, n log n winning.
 * Below, the largest input each can handle in a given time at a billion operations per second.
 */
export function GrowthRaceDemo() {
  const [on, setOn] = useState<Set<string>>(new Set(['n', 'nlogn', 'n2', '2n']));
  const [maxExp, setMaxExp] = useState(2);
  const [factor, setFactor] = useState(1);
  const [logY, setLogY] = useState(true);
  const models = GROWTH_MODELS.filter((m) => SHOWN.includes(m.id));
  const series = useMemo(() => {
    const xs: number[] = [];
    for (let k = 0; k <= 120; k++) xs.push(Math.round(10 ** ((maxExp * k) / 120) * 1000) / 1000);
    return models
      .filter((m) => on.has(m.id))
      .map((m) => {
        const c = m.id === 'nlogn' ? factor : 1;
        return {
          label: m.id === 'nlogn' && factor > 1 ? `${factor} · n log n` : m.label,
          colour: seriesColour(SHOWN.indexOf(m.id)),
          // Values past 10³⁰⁰ are left off (the line leaves the top of the chart) rather than drawn flat at a cap.
          points: xs.map((n) => {
            const lg = m.log10(Math.max(1, n));
            return [n, lg > 300 ? Infinity : c * 10 ** lg] as [number, number];
          }),
        };
      });
  }, [models, on, maxExp, factor]);

  const crossover = useMemo(() => {
    // First n ≥ 2 where n² overtakes factor · n log₂ n.
    for (let n = 2; n < 1e9; n = Math.ceil(n * 1.01)) if (n * n > factor * n * Math.log2(n)) return n;
    return Infinity;
  }, [factor]);

  const toggle = (id: string) =>
    setOn((s) => {
      const t = new Set(s);
      if (t.has(id)) t.delete(id);
      else t.add(id);
      return t;
    });

  const capY = logY ? undefined : ([0, Math.max(10, ...series.filter((s) => !['2ⁿ', 'n!'].includes(s.label)).map((s) => s.points[s.points.length - 1][1]))] as [number, number]);

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart
          series={series}
          logX={logY}
          logY={logY}
          yRange={logY ? undefined : capY}
          xLabel="input size n"
          yLabel={logY ? 'operations (log–log axes)' : 'operations'}
          label="Growth functions compared"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {models.map((m: GrowthModel) => (
            <ToggleButton key={m.id} pressed={on.has(m.id)} onPressedChange={() => toggle(m.id)}>
              <span style={{ color: on.has(m.id) ? undefined : seriesColour(SHOWN.indexOf(m.id)) }}>{m.label}</span>
            </ToggleButton>
          ))}
          <ToggleButton pressed={logY} onPressedChange={setLogY}>
            Log scale
          </ToggleButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Largest n shown" value={maxExp} min={1} max={6} displayValue={`10${'⁰¹²³⁴⁵⁶'[maxExp]}`} onValueChange={setMaxExp} />
          <LabeledSlider label="Constant factor on n log n" value={factor} min={1} max={100} displayValue={`× ${factor}`} onValueChange={setFactor} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <caption className="pb-1 text-left text-xs text-muted-foreground">Largest n that fits in the time, at 10⁹ operations per second</caption>
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-1 pr-3 text-left font-normal">growth</th>
                {BUDGETS.map((b) => (
                  <th key={b.label} className="py-1 pr-3 text-right font-normal">
                    {b.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono">
              {models.map((m) => (
                <tr key={m.id} className="border-t">
                  <td className="py-1 pr-3" style={{ color: seriesColour(SHOWN.indexOf(m.id)) }}>
                    {m.label}
                  </td>
                  {BUDGETS.map((b) => (
                    <td key={b.label} className="py-1 pr-3 text-right tabular-nums">
                      {sizeText(largestSizeWithin(m, b.ops))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {factor === 1 ? (
            <>
              On log–log axes every power of n is a straight line whose slope is its power, while 2ⁿ and n! curve away upwards. Turn the log scale off to see how completely the fast
              growers dwarf the slow ones. Then give n log n a large constant factor.
            </>
          ) : (
            <>
              With a factor of {factor}, {factor} · n log₂ n is bigger than n² until n = {crossover.toLocaleString('en-GB')}, and smaller for every n beyond. A constant factor moves
              the crossover; it never stops the faster-growing function from losing in the end. That is why big-O ignores constants.
            </>
          )}
        </DemoCallout>
        <DemoNote>A year of computing buys 25 more items for a 2ⁿ algorithm than a second does; for an n log n algorithm it buys over ten million times more.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
