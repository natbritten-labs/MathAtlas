'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { fibonacciPowerSieve, MAX_FIB_INDEX } from '@/lib/diophantine/linear-forms';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { sup } from '../Ineffective/format';

/**
 * Which Fibonacci numbers are perfect powers? For each prime exponent k, residue tests modulo
 * primes p ≡ 1 (mod k) discard almost every F_n, and the survivors get an exact k-th root. Only
 * 1, 8 and 144 survive; Bugeaud, Mignotte and Siksek (2006) proved there are no others.
 */

const SHOWN = 30;

export function FibonacciPowers() {
  const [N, setN] = useState(300);
  const deferred = useDeferredValue(N);
  const sieve = useMemo(() => fibonacciPowerSieve(deferred), [deferred]);
  const candidates = sieve.byExponent.length * Math.max(0, deferred - 2);
  const survivors = sieve.byExponent.reduce((s, e) => s + e.survivors, 0);
  const shown = sieve.byExponent.slice(0, SHOWN);
  const yMax = Math.max(2, ...shown.map((e) => e.survivors));
  const real = sieve.powers.filter(([, , k]) => k > 0);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, shown.length], [0, yMax * 1.15], { left: 36, right: 12, top: 14, bottom: 38 });
      const yt = yMax <= 4 ? Array.from({ length: yMax + 1 }, (_, i) => i) : [0, Math.round(yMax / 2), yMax];
      drawAxes(ctx, plot, [], yt, { xLabel: 'prime exponent k', fmtY: (v) => String(v) });
      const w = plot.width / Math.max(1, shown.length);
      let lastLabel = -Infinity;
      shown.forEach((e, i) => {
        const x = plot.left + i * w;
        const top = plot.y(e.survivors);
        const hit = real.some(([, , k]) => k === e.k);
        ctx.fillStyle = hit ? INK.convergent : INK.muted;
        ctx.fillRect(x + w * 0.15, top, Math.max(1, w * 0.7), plot.y(0) - top);
        const lx = x + w / 2;
        if (lx - lastLabel >= 7 * String(e.k).length + 8) {
          label(ctx, String(e.k), lx, plot.top + plot.height + 10, INK.dim, 'center');
          lastLabel = lx;
        }
      });
    },
    [shown, yMax, real]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas
          ref={ref}
          className="h-[240px] w-full rounded"
          role="img"
          aria-label="For each prime exponent, how many Fibonacci numbers survive the residue tests"
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={candidates.toLocaleString('en-US')} label="pairs (n, k) to test" />
          <DemoStat value={survivors} label="survive the residue tests" />
          <DemoStat value={sieve.exactChecks} label="exact k-th roots taken" />
          <DemoStat value={real.map(([n, b, k]) => `F${sub(n)} = ${b}${sup(k)}`).join(', ') || '–'} label="perfect powers found" tone="emerald" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Fibonacci numbers up to F_N" min={10} max={MAX_FIB_INDEX} step={10} value={N} displayValue={`N = ${N}`} onValueChange={setN} />
        <Legend>
          <Key colour={INK.convergent}>an exponent with a perfect power</Key>
          <Key colour={INK.muted}>survivors of the residue tests (n ≥ 3)</Key>
        </Legend>
        <FibCallout N={deferred} candidates={candidates} survivors={survivors} digits={Math.round(deferred * 0.209)} found={real.map(([n, b, k]) => `F${sub(n)} = ${b ** BigInt(k)} = ${b}${sup(k)}`)} />
        <DemoNote>
          For each prime k up to the bit length of F<sub>N</sub>, eight primes p ≡ 1 (mod k) are used: if F<sub>n</sub> is a k-th power, then F<sub>n</sub><sup>(p−1)/k</sup> ≡ 1 (mod p) whenever p
          does not divide F<sub>n</sub>. F<sub>n</sub> mod p comes from the recurrence, so no large number is touched until a survivor needs an exact root. Bars show the first{' '}
          {SHOWN} primes k.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
function sub(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUB[Number(c)])
    .join('');
}

function FibCallout({ N, candidates, survivors, digits, found }: { N: number; candidates: number; survivors: number; digits: number; found: string[] }) {
  return (
    <DemoCallout tone="emerald">
      Of {candidates.toLocaleString('en-US')} ways F<sub>n</sub> could be a k-th power with n ≤ {N} (the largest has about {digits} digits), the residue tests leave{' '}
      {survivors}, and exact roots confirm only {found.length ? found.join(' and ') : 'none'}, besides F₁ = F₂ = 1. A computer can push N as far as you like and
      never prove there are no more. Bugeaud, Mignotte and Siksek did, in Annals of Mathematics (2006), by combining Baker’s bounds with the modular method from
      the proof of Fermat’s Last Theorem.
    </DemoCallout>
  );
}
