'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { TWIN_RECORDS, recordExpression, recordLog10 } from '@/lib/twin-primes/records';
import { estimateTestMs, fitPowerLaw, recordBits, timeSquarings, type SquaringTiming } from '@/lib/twin-primes/record-cost';
import { INK, drawAxes, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';

/**
 * The twenty largest known twin primes (Prime Pages, 8 December 2026), with every digit count
 * recomputed from its formula, and an estimate of how long this browser would take to test one.
 */

function yearOf(when: string): number {
  return Number(when.slice(-4));
}

function duration(ms: number): string {
  const s = ms / 1000;
  if (s < 120) return `${s.toFixed(0)} seconds`;
  if (s < 7200) return `${(s / 60).toFixed(0)} minutes`;
  if (s < 2 * 86400) return `${(s / 3600).toFixed(0)} hours`;
  if (s < 2 * 31557600) return `${(s / 86400).toFixed(0)} days`;
  return `${(s / 31557600).toFixed(1)} years`;
}

export function RecordTable() {
  return (
    <ClientOnly minHeight={560}>
      <RecordTableInner />
    </ClientOnly>
  );
}

function RecordTableInner() {
  const [picked, setPicked] = useState(0);
  const [timing, setTiming] = useState<SquaringTiming[] | null>(null);
  const rows = useMemo(() => TWIN_RECORDS.map((r) => ({ r, digits: Math.floor(recordLog10(r)) + 1, year: yearOf(r.when) })), []);
  const row = rows[picked];
  const fit = timing ? fitPowerLaw(timing) : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, rows.length + 0.5], [0, 400_000], { left: 64, right: 12, top: 14, bottom: 30 });
      drawAxes(ctx, plot, [], [0, 100_000, 200_000, 300_000, 400_000], { fmtY: (v) => `${v / 1000}k`, yLabel: 'digits' });
      const bw = (plot.width / (rows.length + 1)) * 0.75;
      rows.forEach(({ digits, year, r }, i) => {
        const x = plot.x(i + 1) - bw / 2;
        const y = plot.y(digits);
        ctx.fillStyle = i === picked ? INK.twin : year >= 2024 ? 'rgba(192, 132, 252, 0.55)' : INK.data;
        ctx.fillRect(x, y, bw, plot.y(0) - y);
        if (bw > 14 || i === picked) label(ctx, String(r.rank), x + bw / 2, plot.y(0) + 10, INK.dim, 'center');
      });
    },
    [picked, rows]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const plot = makePlot(rect.width, rect.height, [0, rows.length + 0.5], [0, 400_000], { left: 64, right: 12, top: 14, bottom: 30 });
    const i = Math.round((px - plot.left) / (plot.width / (rows.length + 0.5))) - 1;
    if (i >= 0 && i < rows.length) setPicked(i);
  };

  const est = fit ? estimateTestMs(row.r, fit) : null;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[240px] w-full cursor-pointer touch-none" onPointerDown={onPointer} role="img" aria-label="Digit counts of the twenty largest known twin primes" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`#${row.r.rank}`} label={row.r.when} />
          <DemoStat value={grouped(row.digits)} label="digits, recomputed" tone="orange" />
          <DemoStat value={grouped(recordBits(row.r))} label="bits" tone="cyan" />
          <DemoStat value={est ? duration(2 * est) : '—'} label="to test both in this browser (estimate)" tone="rose" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2">#</th>
                <th className="py-1 pr-2">twin pair</th>
                <th className="py-1 pr-2">digits</th>
                <th className="py-1">found</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 8).map(({ r, digits }, i) => (
                <tr key={r.rank} className={`cursor-pointer border-t border-border hover:bg-muted/50 ${i === picked ? 'bg-primary/10' : ''}`} onClick={() => setPicked(i)}>
                  <td className="py-1 pr-2">{r.rank}</td>
                  <td className="py-1 pr-2" style={{ color: INK.twin }}>
                    {recordExpression(r)}
                  </td>
                  <td className="py-1 pr-2">{grouped(digits)}</td>
                  <td className="py-1">{r.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setTiming(timeSquarings([2048, 4096, 8192, 16384]))}>
            Time this browser
          </ActionButton>
          {timing && (
            <span className="font-mono text-xs text-muted-foreground">
              {timing.map((t) => `${t.bits} bits: ${(t.ms * 1000).toFixed(0)} µs`).join(' · ')}
            </span>
          )}
        </div>
        <DemoCallout tone="orange">
          {`${recordExpression(row.r)} has ${grouped(row.digits)} digits, recomputed from the formula, matching the Prime Pages. `}
          {row.r.kind === 'kbn' && row.r.b === 2
            ? 'It has exactly the form the tests above handle: Proth’s test for the + 1, Riesel’s for the − 1, each about one squaring per bit.'
            : row.r.kind === 'quad'
              ? 'Its form m^(2e) − m^e ± 1 makes N − 1 and N + 1 easy to factor partly, which is what the proofs for numbers of this shape use.'
              : 'Base 11 rather than 2: the same ideas, with a different test.'}
          {est
            ? ` Squarings in this browser grow like bits^${fit!.e.toFixed(2)}; extrapolating, testing both numbers would take about ${duration(2 * est)}. Search projects use FFT multiplication on many machines, and sieve out almost every candidate first.`
            : ' Press the button to time BigInt squarings here and extrapolate to the record’s size.'}
        </DemoCallout>
        <DemoNote>
          Source: The Prime Pages, “The Top Twenty: Twin Primes” (t5k.org), retrieved 8 December 2026. The largest, 2996863034895·2<sup>1290000</sup> ± 1, was
          found on 14 September 2016 by Tom Greer through PrimeGrid’s Sophie Germain Prime Search. The time estimate is a power-law extrapolation from small sizes and only a rough guide.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
