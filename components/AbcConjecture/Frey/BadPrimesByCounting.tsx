'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { freyReductionTable, analyseFrey } from '@/lib/abc/frey';
import { primesUpTo } from '@/lib/abc/factor';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { TRIPLE_CHOICES } from './shared';

/**
 * Count the points of the Frey curve modulo each odd prime p. At a good prime a_p = p + 1 − #E(F_p)
 * stays within Hasse's bound 2√p and wanders; at a prime of abc the curve has a node, and a_p is
 * +1 or −1 (split or non-split). The bad primes found this way are exactly the odd primes of abc.
 */

export function BadPrimesByCounting() {
  const [choice, setChoice] = useState<string>('5+27');
  const [limit, setLimit] = useState(200);
  const t = TRIPLE_CHOICES.find((x) => x.id === choice)!;
  const primes = useMemo(() => primesUpTo(Math.max(3, Math.min(600, Math.round(limit)))), [limit]);
  const rows = useMemo(() => freyReductionTable(t.a, t.b, primes), [t, primes]);
  const F = useMemo(() => analyseFrey(t.a, t.b), [t]);
  const bad = rows.filter((r) => r.bad);
  const oddPrimesOfAbc = F.local.map((L) => L.p).filter((p) => p !== BigInt(2));
  const beyond = oddPrimesOfAbc.filter((p) => p > BigInt(limit));
  const two = F.local.find((L) => L.p === BigInt(2));

  const ref = useCanvas(
    (ctx, w, h) => {
      const maxP = primes[primes.length - 1];
      const plot = makePlot(w, h, [0, maxP + 2], [-1.1, 1.1], { left: 58, right: 12, top: 14, bottom: 36 });
      const tickStep = [10, 20, 50, 100, 200, 500, 1000].find((st) => maxP / st <= 5) ?? 1000;
      const ticks: number[] = [];
      for (let t = 0; t <= maxP; t += tickStep) ticks.push(t);
      drawAxes(ctx, plot, ticks, [-1, -0.5, 0, 0.5, 1], { xLabel: 'prime p', yLabel: 'a_p / 2√p', fmtY: (v) => v.toFixed(1) });
      for (const r of rows) {
        const x = plot.x(r.p);
        const v = r.ap / (2 * Math.sqrt(r.p));
        ctx.strokeStyle = r.bad ? INK.rad : INK.c;
        ctx.lineWidth = r.bad ? 3 : 1.6;
        ctx.beginPath();
        ctx.moveTo(x, plot.y(0));
        ctx.lineTo(x, plot.y(v));
        ctx.stroke();
        if (r.bad) label(ctx, String(r.p), x, plot.y(v > 0 ? v : 0) - 10, INK.rad, 'center');
      }
    },
    [rows, primes],
  );

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Triple" options={TRIPLE_CHOICES.map((x) => ({ value: x.id, label: x.label }))} value={choice} onValueChange={setChoice} />
        <LabeledSlider label="Count points for every odd prime up to" min={10} max={600} step={10} value={limit} onValueChange={setLimit} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <canvas ref={ref} className="h-64 w-full rounded-md sm:h-72" aria-label="a_p for each prime" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={rows.length} label="odd primes counted" />
            <DemoStat value={bad.length} label="bad primes found by counting" tone="rose" />
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-2 py-1 text-left font-medium">bad p</th>
                  <th className="px-2 py-1 text-right font-medium">#E(F<sub>p</sub>)</th>
                  <th className="px-2 py-1 text-right font-medium">a<sub>p</sub></th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {bad.map((r) => (
                  <tr key={r.p} className="border-t">
                    <td className="px-2 py-1">{r.p}</td>
                    <td className="px-2 py-1 text-right">{r.points}</td>
                    <td className="px-2 py-1 text-right">{r.ap > 0 ? `+${r.ap}` : r.ap}</td>
                  </tr>
                ))}
                {bad.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-2 py-1 text-muted-foreground">
                      none in this range
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.c}><span>good prime: a<sub>p</sub> within Hasse’s bound</span></Key>
          <Key colour={INK.rad}><span>bad prime: a node, a<sub>p</sub> = ±1</span></Key>
        </Legend>
        <DemoCallout>
          Counting finds {bad.length === 0 ? 'no bad odd primes' : `the bad odd primes ${bad.map((r) => r.p).join(', ')}`} up to {primes[primes.length - 1]}
          {beyond.length > 0 ? `; the other odd primes of abc, ${beyond.map(String).join(', ')}, are beyond the range counted` : ', and they are exactly the odd primes dividing abc'}. Each has a<sub>p</sub> = ±1:
          +1 where the two branches through the node are defined over F<sub>p</sub> (split), −1 where they are not. At 2 the model y² = x(x − a)(x + b) is always singular,
          but Tate’s algorithm finds {two ? (two.f === 0 ? 'good reduction there after a change of coordinates' : `reduction type ${two.kodaira} there, exponent ${two.f} in the conductor`) : 'the type at 2'}.
        </DemoCallout>
        <DemoNote>
          #E(F<sub>p</sub>) counts the solutions of y² = x(x − a)(x + b) modulo p plus the point at infinity, by completing the square and counting square roots. Every
          count at a good prime is a multiple of 4, because the three points (0, 0), (a, 0) and (−b, 0) of order 2 survive modulo p.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
