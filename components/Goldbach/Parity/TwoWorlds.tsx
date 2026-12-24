'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { parityRows, partners } from '@/lib/goldbach/sieve';
import { omegaTable } from '@/lib/twin-primes/omega';
import { Board, Key, PixelSvg, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 200_000;
const DS = [1, 3, 5, 7, 11, 13, 15, 17, 19, 21];

/** The partners n − p split into two worlds that a sieve cannot tell apart, though one holds no primes at all. */
export function TwoWorlds() {
  const [half, setHalf] = useState(50_000);
  const [open, setOpen] = useState(false);
  const n = 2 * half;
  const omega = useMemo(() => omegaTable(MAX), []);
  const list = useMemo(() => partners(n, omega), [n, omega]);
  // Divisors sharing a factor with n never divide n − p, because p would have to share it too.
  const rows = useMemo(() => parityRows(list, DS.filter((d) => [3, 5, 7, 11, 13, 17, 19].every((q) => d % q || n % q))), [list, n]);
  const primes = list.filter((x) => x.omega === 1).length;
  const [first, second] = [rows[0].even, rows[0].odd];
  const top = Math.max(first, second);
  const worst = Math.max(...rows.slice(1).map((r) => Math.abs(r.even / first - r.odd / second)), 0);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={rows.length * 36 + 6} label={`Multiples of each d in the two worlds. ${rows.map((r) => `${r.d}: ${r.even} and ${r.odd}`).join('; ')}.`}>
          {(w) => rows.map((r, i) => {
            const y = 4 + i * 36;
            const len = (v: number) => ((w - 172) * v) / top;
            return (
              <g key={r.d} fontSize={12}>
                <text x={112} y={y + 19} textAnchor="end" fill={INK.text}>{r.d === 1 ? 'all of them' : `multiples of ${r.d}`}</text>
                <rect x={120} y={y} width={len(r.even)} height={13} rx={2} fill={INK.prime} />
                <rect x={120} y={y + 15} width={len(r.odd)} height={13} rx={2} fill={INK.sum} />
                <text x={126 + len(r.even)} y={y + 11} fill={INK.dim}>{whole(r.even)}</text>
                <text x={126 + len(r.odd)} y={y + 26} fill={INK.dim}>{whole(r.odd)}</text>
              </g>
            );
          })}
        </PixelSvg>
        <Key items={[[INK.prime, 'world A'], [INK.sum, 'world B']]} />
        {open && (
          <p>
            World A holds the partners with an <span style={{ color: INK.prime }}>even</span> number of prime factors, so it contains <strong>0</strong> primes. World B holds those with an <span style={{ color: INK.sum }}>odd</span> number, and <strong>{whole(primes)}</strong> of them are prime.
          </p>
        )}
      </Board>
      <DemoControls>
        <LabeledSlider label="Even number n" value={half} displayValue={whole(n)} min={1000} max={MAX / 2} step={500} onValueChange={setHalf} />
        <ToggleButton pressed={open} onPressedChange={setOpen} aria-label="Look inside the two worlds">Look inside</ToggleButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${whole(first)} and ${whole(second)}`} label="numbers in the two worlds" />
          <DemoStat value={`${(100 * worst).toFixed(1)} points`} label="largest difference in any share of multiples" />
        </div>
        <DemoCallout>
          {open
            ? 'A sieve is told only how many numbers each divisor divides. It gets nearly the same report from both worlds, so whatever it concludes must hold in both. In world A there is not one prime to find.'
            : 'Each number here is n − p for a prime p, and each belongs to one of two worlds. One world has thousands of primes when n is large and the other has none. Can you tell which is which from the bars?'}
        </DemoCallout>
        <DemoNote>Divisors that share a factor with n are left out: they never divide n − p, except when p is that factor. The small differences shrink as n grows, though proving that for this list of numbers is itself an open problem.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
