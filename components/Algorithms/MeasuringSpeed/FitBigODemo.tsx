'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useInView } from '@/components/CollatzConjecture/shared/chart';
import { fitGrowth, logLogSlope, PROGRAMS } from '@/lib/algorithms/core/growth';
import { CountChart } from '../shared/CountChart';
import { INK } from '../shared/palette';

interface Measure {
  n: number;
  count: number;
  ms: number;
}

/** Doubling sizes for a program, from 8 (or 2 for exponential ones) up to its cap. */
function plan(id: string, maxN: number): number[] {
  if (id === 'subsets') return Array.from({ length: 9 }, (_, k) => 2 + 2 * k).filter((n) => n <= maxN);
  const out: number[] = [];
  for (let n = 8; n <= maxN; n *= 2) out.push(n);
  return out;
}

/**
 * Measure a program at doubling sizes, one size per frame, then find the growth rate whose ratio to
 * the counts is flattest. Wall-clock times are measured too; they are noisy, which is one reason
 * to count operations instead.
 */
export function FitBigODemo() {
  const [id, setId] = useState('merge');
  const [runId, setRunId] = useState(0);
  const program = PROGRAMS.find((p) => p.id === id)!;
  const sizes = useMemo(() => plan(id, program.maxN), [id, program]);
  const [data, setData] = useState<{ key: string; rows: Measure[] }>({ key: '', rows: [] });
  const key = `${id}:${runId}`;
  const rows = data.key === key ? data.rows : [];
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);

  useEffect(() => {
    if (!visible || rows.length >= sizes.length) return;
    const timer = setTimeout(() => {
      const n = sizes[rows.length];
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const count = program.run(n)[program.basic];
      const ms = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
      setData((d) => ({ key, rows: [...(d.key === key ? d.rows : []), { n, count, ms }] }));
    }, 30);
    return () => clearTimeout(timer);
  }, [visible, rows.length, sizes, program, key]);

  const points = rows.map((r) => ({ n: r.n, count: r.count }));
  const fits = fitGrowth(points);
  const best = fits[0];
  const slope = logLogSlope(points.slice(Math.floor(points.length / 2)));
  const done = rows.length >= sizes.length;

  const series = [
    { label: `measured: ${program.name.toLowerCase()}`, colour: INK.data, points: rows.map((r) => [r.n, r.count] as [number, number]), dotsOnly: true },
    ...(best && rows.length >= 3
      ? [
          {
            label: `best fit: ${best.constant < 10 ? best.constant.toFixed(2) : best.constant.toPrecision(3)} · ${best.model.label}`,
            colour: INK.theory,
            dashed: true,
            points: Array.from({ length: 60 }, (_, k) => {
              const n = sizes[0] * (sizes[sizes.length - 1] / sizes[0]) ** (k / 59);
              return [n, best.constant * 10 ** best.model.log10(n)] as [number, number];
            }),
          },
        ]
      : []),
  ];

  return (
    <DemoFrame>
      <div ref={ref} className="p-2" style={{ background: INK.background }}>
        <CountChart series={series} logX={id !== 'subsets'} logY xLabel="input size n" yLabel="operations counted" label="Measured operation counts with the best-fitting growth rate" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Program to measure" options={PROGRAMS.map((p) => ({ value: p.id, label: p.name }))} value={id} onValueChange={setId} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunId((r) => r + 1)}>Measure again</ActionButton>
          <span className="text-xs text-muted-foreground">
            {done ? `Measured ${rows.length} sizes.` : `Measuring… ${rows.length} of ${sizes.length} sizes`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-1 pr-3 text-left font-normal">growth rate</th>
                <th className="py-1 pr-3 text-right font-normal">spread of count ÷ rate</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {fits.slice(0, 4).map((f, k) => (
                <tr key={f.model.id} className="border-t" style={{ color: k === 0 ? INK.done : undefined }}>
                  <td className="py-1 pr-3">{f.model.label}</td>
                  <td className="py-1 pr-3 text-right tabular-nums">{f.spread < 0.0005 ? '< 0.001' : f.spread.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={best && rows.length >= 3 ? best.model.label : '…'} label="flattest ratio" tone={done ? 'emerald' : undefined} />
          <DemoStat value={Number.isFinite(slope) && id !== 'subsets' ? slope.toFixed(2) : '–'} label="log–log slope (largest sizes)" />
          <DemoStat value={rows.length ? `${rows[rows.length - 1].ms.toFixed(1)} ms` : '–'} label={rows.length ? `time at n = ${rows[rows.length - 1].n.toLocaleString('en-GB')}` : 'time'} />
        </div>
        <DemoCallout>
          {!done || !best
            ? 'Counting operations at doubling sizes…'
            : id === 'subsets'
              ? `Each two extra items multiply the count by about 4, so no power of n fits: on these log scales the dots bend upwards. The flattest ratio is ${best.model.label}.`
              : `count ÷ ${best.model.label} stays nearly constant (about ${best.constant.toPrecision(3)}) across the sizes, while every other rate drifts. So the count grows as Θ(${best.model.label}). The slope of ${slope.toFixed(2)} is the exponent a power law would need${best.model.id === 'nlogn' || best.model.id === 'log' ? '; logarithms nudge it above the nearest whole number' : ''}.`}
        </DemoCallout>
        <DemoNote>
          “Spread” is the standard deviation of log₁₀(count ÷ rate) over the larger half of the sizes: 0 would mean a perfect fit. Times depend on your device and on what else it is
          doing; operation counts do not.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
