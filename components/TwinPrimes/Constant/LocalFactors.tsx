'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { localFactorRow, survivingResidues } from '@/lib/twin-primes/constant';
import { TWIN_PRIME_CONSTANT } from '@/lib/twin-primes/hardy-littlewood';
import { INK, useCanvas } from '../shared/canvas';

/**
 * The classes n mod p around a clock. p divides n in the class 0 and n + 2 in the class p − 2; the
 * pair survives in the other p − 2 classes. Independent events would leave (p − 1)² of p² pairs of
 * classes. The table multiplies the local factors together.
 */

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23] as const;
type P = (typeof PRIMES)[number];

export function LocalFactors() {
  const [p, setP] = useState<P>(5);
  const alive = useMemo(() => survivingResidues(p), [p]);
  const row = localFactorRow(p);
  const rows = useMemo(() => {
    let acc = 1;
    return PRIMES.filter((q) => q <= p).map((q) => {
      const r = localFactorRow(q);
      acc *= r.factor;
      return { ...r, running: acc };
    });
  }, [p]);
  const running = rows[rows.length - 1].running;

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const R = Math.min(width, height) / 2 - 34;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      const r = Math.max(9, Math.min(24, (Math.PI * R) / p - 4));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.max(10, Math.min(15, r * 0.8))}px ui-monospace, monospace`;
      for (let k = 0; k < p; k++) {
        const a = -Math.PI / 2 + (2 * Math.PI * k) / p;
        const x = cx + R * Math.cos(a);
        const y = cy + R * Math.sin(a);
        const dividesN = k === 0;
        const dividesN2 = (k + 2) % p === 0;
        ctx.fillStyle = alive[k] ? INK.twinSoft : 'rgba(148, 163, 184, 0.1)';
        ctx.strokeStyle = alive[k] ? INK.twin : dividesN && dividesN2 ? INK.claim : dividesN ? INK.prime : INK.prediction;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = alive[k] ? INK.text : INK.muted;
        ctx.fillText(String(k), x, y);
      }
      ctx.fillStyle = INK.text;
      ctx.font = '13px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(`n mod ${p}`, cx, cy - 10);
      ctx.fillStyle = INK.twin;
      ctx.fillText(`${row.survivors} of ${p} survive`, cx, cy + 12);
    },
    [p, alive, row.survivors]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <canvas ref={ref} className="aspect-square w-full max-w-[420px] justify-self-center" role="img" aria-label={`The residue classes mod ${p}, with the classes where p divides n or n + 2 struck`} />
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2">p</th>
                <th className="py-1 pr-2">pair survives</th>
                <th className="py-1 pr-2">if independent</th>
                <th className="py-1 pr-2">factor</th>
                <th className="py-1">product</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.p} className={`border-t border-border ${r.p === p ? 'bg-primary/10' : ''}`}>
                  <td className="py-1 pr-2">{r.p}</td>
                  <td className="py-1 pr-2" style={{ color: INK.twin }}>
                    {r.survivors}/{r.p}
                  </td>
                  <td className="py-1 pr-2">
                    ({r.p - 1}/{r.p})²
                  </td>
                  <td className="py-1 pr-2">{r.factor.toFixed(4)}</td>
                  <td className="py-1" style={{ color: INK.proved }}>
                    {r.running.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">All primes: 2C₂ = {(2 * TWIN_PRIME_CONSTANT).toFixed(4)}</p>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.twin}>n and n + 2 both escape p</Key>
          <Key colour={INK.prime}>p divides n</Key>
          <Key colour={INK.prediction}>p divides n + 2</Key>
          <Key colour={INK.claim}>both (only for p = 2)</Key>
        </Legend>
        <OptionGroup aria-label="Prime" options={PRIMES.map((q) => ({ value: q, label: `p = ${q}` }))} value={p} onValueChange={setP} />
        <DemoCallout>
          {p === 2
            ? 'For p = 2 the classes 0 and −2 are the same class: n and n + 2 are even together or odd together. So the pair escapes 2 half the time, where independent events would manage only a quarter. That factor of 2 is the 2 in 2C₂.'
            : `For p = ${p}, the pair escapes in ${row.survivors} of the ${p} classes, a chance of ${row.pairChance.toFixed(4)}. Two independent events, each missing p with chance ${p - 1}/${p}, would give ${row.independentChance.toFixed(4)}. The ratio, 1 − 1/(${p} − 1)² = ${row.factor.toFixed(4)}, is the local factor at ${p}. Multiplying the factors up to ${p} gives ${running.toFixed(4)}; with all primes it is 2C₂ ≈ 1.3203.`}
        </DemoCallout>
        <DemoNote>
          The factor at p is exactly (p − 2)p/(p − 1)². The odd factors are each just below 1 and their product converges because Σ 1/p² does.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
