'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { classify, residueTable, twinResidues } from '@/lib/twin-primes/pairs';
import { INK, useCanvas } from '../shared/canvas';

/**
 * Write the numbers in m columns. Columns sharing a factor with m hold at most one prime, so the
 * primes crowd into the others; for m = 6 that leaves the columns 1 and 5, and every twin pair
 * after (3, 5) straddles a multiple of 6.
 */

const MODULI = [4, 6, 10, 12, 30] as const;
type Modulus = (typeof MODULI)[number];
const COUNT_TO = 1_000_000;
/** Largest cell size, in CSS pixels. */
const CELL = 44;

export function SixColumns() {
  const [m, setM] = useState<Modulus>(6);
  const rows = m <= 6 ? 12 : m <= 12 ? 10 : 6;
  const N = m * rows - 1;
  const kinds = useMemo(() => classify(N + 2), [N]);
  const table = useMemo(() => residueTable(m, COUNT_TO), [m]);
  const allowed = useMemo(() => twinResidues(m), [m]);
  const coprime = table.filter((r) => !r.blocked).length;

  const ref = useCanvas(
    (ctx, width, height) => {
      const cell = Math.min(width / m, height / (rows + 0.7));
      const headH = cell * 0.7;
      const ox = (width - cell * m) / 2;
      ctx.font = `${Math.max(8, Math.min(12, cell * 0.36))}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let c = 0; c < m; c++) {
        const blocked = table[c].blocked;
        ctx.fillStyle = blocked ? 'rgba(148, 163, 184, 0.06)' : 'rgba(192, 132, 252, 0.08)';
        ctx.fillRect(ox + c * cell + 1, headH, cell - 2, rows * cell);
        ctx.fillStyle = blocked ? INK.muted : INK.text;
        ctx.fillText(`${c}`, ox + c * cell + cell / 2, headH / 2);
      }
      for (let n = 1; n <= N; n++) {
        const c = n % m;
        const row = Math.floor(n / m);
        const x = ox + c * cell;
        const y = headH + row * cell;
        const kind = kinds[n];
        if (kind === 'twin' || kind === 'prime') {
          ctx.fillStyle = kind === 'twin' ? INK.twinSoft : INK.primeSoft;
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        }
        ctx.fillStyle = kind === 'twin' ? INK.twin : kind === 'prime' ? INK.prime : 'rgba(148, 163, 184, 0.35)';
        if (cell >= 14) ctx.fillText(String(n), x + cell / 2, y + cell / 2);
      }
    },
    [m, kinds, rows, N, table]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <canvas
          ref={ref}
          className="mx-auto w-full rounded"
          style={{ maxWidth: m * CELL, aspectRatio: `${m} / ${rows + 0.7}` }}
          role="img"
          aria-label={`The numbers 1 to ${N} in ${m} columns`}
        />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={`${coprime} of ${m}`} label="columns that can hold more than one prime" />
            <DemoStat value={allowed.length} label="columns where a twin pair can start" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-2">n mod {m}</th>
                  <th className="py-1 pr-2">primes</th>
                  <th className="py-1">twin pairs start</th>
                </tr>
              </thead>
              <tbody>
                {table
                  .filter((r) => r.primes > 0)
                  .map((r) => (
                    <tr key={r.residue} className="border-t border-border">
                      <td className="py-1 pr-2">{r.residue}</td>
                      <td className="py-1 pr-2" style={{ color: INK.prime }}>
                        {grouped(r.primes)}
                      </td>
                      <td className="py-1" style={{ color: INK.twin }}>
                        {grouped(r.twinStarts)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p className="mt-1 text-[10px] text-muted-foreground">Counts for all primes up to {grouped(COUNT_TO)}.</p>
          </div>
          <Legend>
            <Key colour={INK.twin}>twin prime</Key>
            <Key colour={INK.prime}>other prime</Key>
          </Legend>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Number of columns" options={MODULI.map((v) => ({ value: v, label: `${v} columns` }))} value={m} onValueChange={setM} />
        <DemoCallout>
          {m === 6 &&
            'With 6 columns every prime after 3 sits in column 1 or column 5: the others are even or multiples of 3. A twin pair after (3, 5) must be 6n − 1 and 6n + 1, the end of one row and the start of the next, with a multiple of 6 between them.'}
          {m === 4 &&
            'With 4 columns the primes split between columns 1 and 3, and a twin pair always uses both: p ≡ 1 and p + 2 ≡ 3, or p ≡ 3 and p + 2 ≡ 1. Columns alone do not show why twins are special; try 6.'}
          {m === 10 &&
            'With 10 columns, primes after 5 end in 1, 3, 7 or 9. A twin pair can only start in columns 1, 7 or 9: starting in 3 would make p + 2 end in 5.'}
          {m === 12 &&
            'With 12 columns the primes after 3 use columns 1, 5, 7 and 11, and twin pairs start only in 5 and 11: both are 6n − 1.'}
          {m === 30 &&
            `With 30 columns only 8 can hold primes, and only 3 of those can start a twin pair: 11, 17 and 29. The local rules at 2, 3 and 5 already rule out most of the line, and they are where the twin prime constant comes from.`}
          {` Up to ${grouped(COUNT_TO)}, every twin pair starts in column ${allowed.join(', ').replace(/, (\d+)$/, ' or $1')}, apart from the first few pairs that use a prime dividing ${m}.`}
        </DemoCallout>
        <DemoNote>A column that shares a factor with the number of columns holds at most one prime, the factor itself. Counting by columns is the first step of every sieve in this module.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
