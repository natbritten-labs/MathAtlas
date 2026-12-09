'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { lechVanishes, pascalModP } from '@/lib/skolem/lech';
import { INK, label, useCanvas } from '../shared/canvas';

/**
 * Lech’s 1953 example: over F_p(x) the order-3 recurrence u(n) = (1 + x)ⁿ − xⁿ − 1 vanishes exactly
 * when every inner entry of row n of Pascal’s triangle is divisible by p, which is when n is a power
 * of p. Pascal’s triangle mod p is drawn with those rows marked.
 */

const PRIMES = [2, 3, 5, 7] as const;

export function LechCharacteristicP() {
  const [p, setP] = useState<number>(2);
  const [rows, setRows] = useState(64);
  const tri = useMemo(() => pascalModP(rows, p), [rows, p]);
  const zeros = useMemo(() => tri.map((row, n) => (n >= 1 && lechVanishes(row) ? n : -1)).filter((n) => n > 0), [tri]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const N = tri.length;
      const left = 50;
      const cell = Math.min((width - left) / N, (height - 8) / N);
      let lastLabel = -Infinity;
      for (let n = 0; n < N; n++) {
        const row = tri[n];
        const y = 4 + n * cell;
        const x0 = left + ((N - 1 - n) * cell) / 2;
        const vanish = n >= 1 && lechVanishes(row);
        if (vanish) {
          ctx.fillStyle = INK.zeroSoft;
          ctx.fillRect(left, y, width - left - 4, cell);
        }
        for (let i = 0; i <= n; i++) {
          if (row[i] === 0) continue;
          ctx.fillStyle = vanish ? INK.zero : `rgba(251, 191, 36, ${0.35 + (0.6 * row[i]) / Math.max(1, p - 1)})`;
          ctx.fillRect(x0 + i * cell, y, Math.max(1, cell - (cell > 4 ? 1 : 0)), Math.max(1, cell - (cell > 4 ? 1 : 0)));
        }
        if (vanish && y - lastLabel >= 13) {
          label(ctx, `n = ${n}`, 4, y + cell / 2, INK.zero, 'left');
          lastLabel = y;
        }
      }
    },
    [tri, p]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas ref={ref} className="h-[320px] w-full rounded" role="img" aria-label={`Pascal's triangle modulo ${p}, with the rows where (1 + x)^n − x^n − 1 vanishes marked`} />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={zeros.length} label={`zeros with n ≤ ${rows}`} tone="rose" />
          <DemoStat value="3" label="order of the recurrence" />
          <DemoStat value="none" label="root-of-unity ratios among 1 + x, x, 1" tone="emerald" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Characteristic p</span>
          <OptionGroup aria-label="Prime p" options={PRIMES.map((q) => ({ value: q, label: String(q) }))} value={p} onValueChange={setP} />
        </div>
        <LabeledSlider label="rows of the triangle" min={8} max={128} step={1} value={rows} onValueChange={setRows} />
        <Legend>
          <Key colour={INK.term}>binomial coefficient C(n, i) not divisible by p</Key>
          <Key colour={INK.zero}>rows where (1 + x)ⁿ = xⁿ + 1 in characteristic p</Key>
        </Legend>
        <LechCallout p={p} zeros={zeros} />
        <DemoNote>
          (1 + x)ⁿ − xⁿ − 1 = Σ C(n, i)xⁱ over 0 &lt; i &lt; n, so it is zero in F<sub>p</sub>[x] exactly when p divides every inner binomial coefficient of row n, which by
          Kummer’s theorem happens exactly when n is a power of p. Blank cells are coefficients divisible by p.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function LechCallout({ p, zeros }: { p: number; zeros: number[] }) {
  const gaps = zeros.slice(1).map((z, i) => z - zeros[i]);
  return (
    <DemoCallout tone="violet">
      The zeros are {zeros.join(', ')}: the powers of {p}. The gaps {gaps.length ? `(${gaps.join(', ')})` : ''} keep growing, so infinitely many zeros and no
      arithmetic progression among them. Over the rationals this cannot happen, and the reason it can here is that p·1 = 0: the p-adic proof that works in
      characteristic 0 breaks exactly at that point.
    </DemoCallout>
  );
}
