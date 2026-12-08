'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { leastPrimeFactors, roughPairGrid } from '@/lib/twin-primes/parity';
import { INK } from '../shared/canvas';
import { PARITY } from './colours';
import { useOmegaTable } from './useOmegaTable';

/**
 * Pairs (n, n + 2) up to x with both members free of primes below z, sorted by how many prime
 * factors each has. The twin primes are one cell; a sieve can only bound the whole table, and it
 * cannot separate the cells where Ω(n) + Ω(n + 2) is even from those where it is odd.
 */

const X = 1_000_000;
const LABELS = ['', '1', '2', '3', '4+'];

export function RoughPairs() {
  const [u, setU] = useState(4);
  const table = useOmegaTable(X + 2);
  const omega = table.omega;
  const lpf = useMemo(() => (omega ? leastPrimeFactors(X + 2) : null), [omega]);
  const z = Math.max(3, X ** (1 / u));
  const grid = useMemo(() => (omega && lpf ? roughPairGrid(lpf, omega, X, z) : null), [omega, lpf, z]);

  // Totals use the true Ω: the 4+ row and column mix odd and even counts, so they can't be summed by cell.
  const evenSum = grid ? grid.even : 0;
  const oddSum = grid ? grid.odd : 0;
  const twins = grid ? grid.counts[1][1] : 0;
  const chen = grid ? grid.counts[1][2] : 0;

  return (
    <DemoFrame>
      <div className="overflow-x-auto p-4">
        <table className="mx-auto font-mono text-xs sm:text-sm">
          <thead>
            <tr>
              <th className="p-1 text-right text-[10px] font-normal text-muted-foreground">Ω(n) ↓ Ω(n+2) →</th>
              {LABELS.slice(1).map((l) => (
                <th key={l} className="p-2 font-normal text-muted-foreground">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4].map((a) => (
              <tr key={a}>
                <td className="p-2 text-right text-muted-foreground">{LABELS[a]}</td>
                {[1, 2, 3, 4].map((b) => {
                  const c = grid ? grid.counts[a][b] : 0;
                  const isTwin = a === 1 && b === 1;
                  const isChen = a === 1 && b === 2;
                  // A 4+ cell holds both parities, so it gets a neutral colour.
                  const mixed = a === 4 || b === 4;
                  const colour = isTwin ? INK.twin : isChen ? INK.chen : mixed ? 'var(--muted-foreground)' : (a + b) % 2 === 0 ? PARITY.even : PARITY.odd;
                  return (
                    <td
                      key={b}
                      className="min-w-[64px] rounded border p-2 text-center"
                      style={{ borderColor: colour, background: isTwin ? INK.twinSoft : isChen ? INK.chenSoft : 'transparent', color: colour }}
                    >
                      {grid ? grouped(c) : '…'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grid ? grouped(grid.total) : '—'} label={`pairs n ≤ ${grouped(X)} with no prime factor below z`} />
          <DemoStat value={grouped(twins)} label="of them twin primes" />
          <DemoStat value={grouped(evenSum)} label="Ω(n) + Ω(n+2) even" tone="emerald" />
          <DemoStat value={grouped(oddSum)} label="Ω(n) + Ω(n+2) odd" tone="fuchsia" />
        </div>
        <LabeledSlider label="sifting primes below z = x^(1/u)" min={2.05} max={10} step={0.05} value={u} displayValue={`u = ${u.toFixed(2)}, z = ${grouped(Math.ceil(z))}`} onValueChange={setU} />
        <DemoCallout>
          {grid
            ? u < 2.5
              ? `With z this close to √x the survivors are mostly twin pairs: ${grouped(twins)} of ${grouped(grid.total)}, or ${((100 * twins) / Math.max(1, grid.total)).toFixed(0)}%. But a sieve working at this level has lower bound 0, so it cannot prove that even one is there.`
              : `A sieve can bound the whole table, ${grouped(grid.total)} pairs, from above, and it gets the right order of magnitude. It cannot pick out the purple corner: as far as divisibility counts go, the green cells (an even total of prime factors, like the twins’ 1 + 1) and the pink cells (odd) are indistinguishable. Chen’s theorem gets the purple and emerald cells together, ${grouped(twins + chen)} pairs here, and stops there.`
            : 'Building a table of Ω(n)…'}
        </DemoCallout>
        <DemoNote>A column for n + 2 with Ω = 2 and n prime is a Chen pair (emerald). Grey cells (4 or more factors) hold both parities; the even and odd totals count every pair by its exact Ω. The counts are exact for n up to a million.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
