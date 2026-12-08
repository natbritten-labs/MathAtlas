'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { MAX_GRID_EXPONENT, powerSum, smoothPowerSums } from '@/lib/abc/statement';
import { FactorChips } from '../shared/FactorChips';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';

/**
 * 2^i + 3^j for every i, j up to 24. Each cell is shaded by how much of c is one prime that
 * neither a nor b had: log(largest prime of c) / log c. Almost every cell is bright.
 */

const M = MAX_GRID_EXPONENT;
const SMOOTH = new Set(smoothPowerSums(M, 7).map((s) => `${s.i},${s.j}`));

function shade(share: number): string {
  // dark for small primes only, bright violet when c is (nearly) one new prime
  const t = Math.max(0, Math.min(1, share));
  const r = Math.round(20 + t * (167 - 20));
  const g = Math.round(20 + t * (139 - 20));
  const b = Math.round(40 + t * (250 - 40));
  return `rgb(${r}, ${g}, ${b})`;
}

export function SmallPrimesBigPrime() {
  const [i, setI] = useState(5);
  const [j, setJ] = useState(3);
  const grid = useMemo(() => {
    const out: number[][] = [];
    for (let jj = 0; jj <= M; jj++) {
      const row: number[] = [];
      for (let ii = 0; ii <= M; ii++) row.push(powerSum(ii, jj).newShare);
      out.push(row);
    }
    return out;
  }, []);
  const s = powerSum(i, j);
  const brightShare = useMemo(() => grid.flat().filter((v) => v > 0.5).length / grid.flat().length, [grid]);

  const geometry = (width: number, height: number) => {
    const pad = 26;
    const size = Math.min((width - pad - 6) / (M + 1), (height - pad - 6) / (M + 1));
    return { pad, size };
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const { pad, size } = geometry(width, height);
      for (let jj = 0; jj <= M; jj++)
        for (let ii = 0; ii <= M; ii++) {
          const x = pad + ii * size;
          const y = height - pad - (jj + 1) * size;
          ctx.fillStyle = shade(grid[jj][ii]);
          ctx.fillRect(x + 0.5, y + 0.5, size - 1, size - 1);
          if (SMOOTH.has(`${ii},${jj}`)) {
            ctx.strokeStyle = INK.hit;
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
          }
        }
      // selection
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad + i * size, height - pad - (j + 1) * size, size, size);
      for (let t = 0; t <= M; t += 4) {
        label(ctx, String(t), pad + (t + 0.5) * size, height - pad + 10, INK.dim, 'center');
        label(ctx, String(t), pad - 6, height - pad - (t + 0.5) * size, INK.dim, 'right');
      }
      label(ctx, 'i (a = 2^i) →', pad + ((M + 1) * size) / 2, height - 6, INK.a, 'center');
      ctx.save();
      ctx.translate(9, height - pad - ((M + 1) * size) / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'j (b = 3^j) →', 0, 0, INK.b, 'center');
      ctx.restore();
    },
    [grid, i, j]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { width, height } = e.currentTarget.getBoundingClientRect();
    const { pad, size } = geometry(width, height);
    const ii = Math.floor((px - pad) / size);
    const jj = Math.floor((height - pad - py) / size);
    if (ii >= 0 && ii <= M && jj >= 0 && jj <= M) {
      setI(ii);
      setJ(jj);
    }
  };

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <canvas
          ref={ref}
          className="aspect-square w-full max-w-[520px] cursor-crosshair touch-none rounded"
          onPointerDown={onPointer}
          role="img"
          aria-label="Grid of the sums 2 to the i plus 3 to the j, shaded by the size of the largest prime factor of the sum"
        />
        <div className="space-y-3">
          <div className="font-mono text-sm">
            <span style={{ color: INK.a }}>2<sup>{s.i}</sup></span> + <span style={{ color: INK.b }}>3<sup>{s.j}</sup></span> = <span className="break-all" style={{ color: INK.c }}>{grouped(s.c)}</span>
          </div>
          <FactorChips factors={s.fc} />
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={grouped(s.largest)} label="largest prime factor of c" />
            <DemoStat value={`${Math.round(s.newShare * 100)}%`} label="of c’s digits in that one prime" />
            <DemoStat value={s.quality.toFixed(3)} label="quality of the triple" tone={s.quality > 1 ? 'emerald' : undefined} />
            <DemoStat value={`${Math.round(brightShare * 100)}%`} label="of all cells more than half one new prime" />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="i, the power of 2" min={0} max={M} value={i} onValueChange={(v) => setI(Math.round(v))} />
          <LabeledSlider label="j, the power of 3" min={0} max={M} value={j} onValueChange={(v) => setJ(Math.round(v))} />
        </div>
        <Legend>
          <Key colour={shade(1)}>c is one new prime</Key>
          <Key colour={shade(0.15)}>c made of small primes</Key>
          <Key colour={INK.hit}>no prime above 7</Key>
        </Legend>
        <SumCallout s={s} />
        <DemoNote>
          Tap a cell or use the sliders. The shade is log p / log c for the largest prime p dividing c. Up to 2²⁴ and 3²⁴ only thirteen sums avoid
          every prime above 7; they are outlined.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SumCallout({ s }: { s: ReturnType<typeof powerSum> }) {
  const smooth = SMOOTH.has(`${s.i},${s.j}`);
  if (smooth) {
    return (
      <DemoCallout tone="emerald">
        {grouped(s.a)} + {grouped(s.b)} = {grouped(s.c)} uses no prime above 7. Sums like this are rare and stop early: among all 625 cells there
        are thirteen, the largest 2 + 3⁵ = 245 = 5·7². With a, b and c all built from 2, 3, 5 and 7 there are only finitely many such equations,
        and Baker’s method bounds them.
      </DemoCallout>
    );
  }
  if (s.newShare > 0.999) {
    return (
      <DemoCallout>
        c = {grouped(s.c)} is itself prime. Adding a power of 2 to a power of 3 produced a prime that appears in neither: all the multiplicative
        structure of a and b is gone.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      c brings in the new prime {grouped(s.largest)}, which accounts for {Math.round(s.newShare * 100)}% of its digits. a and b used only 2 and 3;
      the sum has a large prime neither of them had. That is the typical outcome, and the abc conjecture says how far it can fail.
    </DemoCallout>
  );
}
