'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { splitByParity, squarefreeUpTo } from '@/lib/twin-primes/parity';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { PARITY } from './colours';
import { useOmegaTable } from './useOmegaTable';

/**
 * Selberg’s example. Split 1..x by the parity of Ω(n). A sieve only ever asks “how many members
 * are divisible by d?”, and for every d both halves answer “about 1/d of us”. Yet one half holds
 * every prime and the other none.
 */

const DS = squarefreeUpTo(30);
const T_MIN = 3;
const T_MAX = 7;

export function SameCounts() {
  const [t, setT] = useState(6);
  const x = Math.round(10 ** t);
  const table = useOmegaTable(10 ** T_MAX);
  const omega = table.omega;
  const rows = useMemo(() => (omega ? splitByParity(omega, x, DS) : null), [omega, x]);
  const all = rows?.[0];
  const evenTotal = all ? all.even : 0;
  const oddTotal = all ? all.odd : 0;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.5, DS.length - 0.5], [0.9, 1.1], { left: 52, right: 12, top: 16, bottom: 40 });
      drawAxes(ctx, plot, [], [0.9, 0.95, 1, 1.05, 1.1], { yLabel: 'd × share of the half', fmtY: (v) => v.toFixed(2) });
      ctx.save();
      ctx.font = '11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = INK.dim;
      const every = width < 500 ? 2 : 1;
      DS.forEach((d, i) => {
        if (i % every === 0) ctx.fillText(String(d), plot.x(i), plot.top + plot.height + 14);
      });
      ctx.fillText('d', plot.left + plot.width / 2, plot.top + plot.height + 30);
      ctx.restore();
      ctx.strokeStyle = INK.prediction;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(1));
      ctx.lineTo(plot.left + plot.width, plot.y(1));
      ctx.stroke();
      ctx.setLineDash([]);
      if (!rows || !evenTotal || !oddTotal) {
        label(ctx, 'building the table of Ω(n)…', plot.left + 12, plot.top + 14, INK.dim);
        return;
      }
      rows.forEach((r, i) => {
        const ye = Math.max(0.9, Math.min(1.1, (r.d * r.even) / evenTotal));
        const yo = Math.max(0.9, Math.min(1.1, (r.d * r.odd) / oddTotal));
        ctx.fillStyle = PARITY.even;
        ctx.beginPath();
        ctx.arc(plot.x(i) - 3, plot.y(ye), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PARITY.odd;
        ctx.beginPath();
        ctx.arc(plot.x(i) + 3, plot.y(yo), 4, 0, Math.PI * 2);
        ctx.fill();
      });
    },
    [rows, evenTotal, oddTotal]
  );

  const worst = rows
    ? rows.reduce(
        (acc, r) => {
          const dev = Math.max(Math.abs((r.d * r.even) / evenTotal - 1), Math.abs((r.d * r.odd) / oddTotal - 1));
          return dev > acc.dev ? { d: r.d, dev } : acc;
        },
        { d: 1, dev: 0 }
      )
    : null;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[280px] w-full sm:h-[320px]" role="img" aria-label="Share of multiples of d in each parity half" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(evenTotal)} label="n ≤ x with Ω(n) even (λ = +1)" tone="emerald" />
          <DemoStat value={grouped(oddTotal)} label="n ≤ x with Ω(n) odd (λ = −1)" tone="fuchsia" />
          <DemoStat value="0" label="primes in the even half" tone="emerald" />
          <DemoStat value={all ? grouped(all.primes) : '—'} label="primes in the odd half" tone="fuchsia" />
        </div>
        <LabeledSlider label="numbers up to x (log scale)" min={T_MIN} max={T_MAX} step={0.01} value={t} displayValue={grouped(x)} onValueChange={setT} />
        {table.building && (
          <div className="h-2 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${table.progress * 100}%` }} />
          </div>
        )}
        <Legend>
          <Key colour={PARITY.even}>Ω(n) even</Key>
          <Key colour={PARITY.odd}>Ω(n) odd</Key>
          <Key colour={INK.prediction} dashed>
            exactly 1/d
          </Key>
        </Legend>
        <DemoCallout>
          {rows && worst
            ? `Up to ${grouped(x)}, every d from 1 to 30 gets within ${(worst.dev * 100).toFixed(2)}% of its fair share 1/d in both halves (the worst is d = ${worst.d}). The halves differ in size by ${grouped(Math.abs(evenTotal - oddTotal))}, the summatory Liouville function. To a sieve, which only ever counts multiples of d, the two halves look like the same set at half density. But all ${grouped(all!.primes)} primes are pink and none is green, so no sieve can promise a single prime in a set like these.`
            : 'Building a table of Ω(n) for every n up to ten million…'}
        </DemoCallout>
        <DemoNote>Each dot is d times the fraction of the half that d divides. A sieve’s whole input is these numbers, for the squarefree d it uses.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
