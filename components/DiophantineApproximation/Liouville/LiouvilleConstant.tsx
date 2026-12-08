'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { digitsOf, liouvilleInterval, truncationFraction, truncations } from '@/lib/diophantine/liouville';
import { log10Error } from '@/lib/diophantine/real';
import { INK, disc, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * Liouville’s constant Σ 10^(−k!) = 0.110001000000000000000001…, its truncations p/q with
 * q = 10^(k!), and the exponent each achieves, about k + 1. Pick a degree d: the truncations beat
 * q^(−d) from k = d on, so the number is not algebraic of degree d, for every d.
 */

const K_MAX = 9;
const EXACT_DIGITS = 800;
const SHOWN_DIGITS = 130;

export function LiouvilleConstant() {
  const [d, setD] = useState(3);
  const [k, setK] = useState(3);

  const rows = useMemo(() => truncations('factorial', 10, K_MAX), []);
  // Exact check of the first five truncations against the constant to 800 digits.
  const exact = useMemo(() => {
    const L = liouvilleInterval('factorial', EXACT_DIGITS);
    return [1, 2, 3, 4, 5].map((j) => {
      const { p, q } = truncationFraction('factorial', j);
      return -log10Error(L, p, q) / (q.toString().length - 1);
    });
  }, []);
  const digits = useMemo(() => digitsOf('factorial', SHOWN_DIGITS), []);
  const firstBeat = rows.find((r) => r.exponent > d);
  const row = rows[k - 1];
  const kDigits = factorial(k);
  const kNext = factorial(k + 1);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.5, K_MAX + 0.5], [0, K_MAX + 2], { left: 40, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, intTicks(1, K_MAX, 9), intTicks(0, K_MAX + 2, 6), { xLabel: 'truncation k' });
      drawCurve(ctx, plot, [[0.5, d], [K_MAX + 0.5, d]], INK.bound, 1.5, [6, 4]);
      label(ctx, `q^−${d}: degree ${d}`, plot.left + 6, plot.y(d) - 10, INK.bound);
      for (const r of rows) {
        const beats = r.exponent > d;
        disc(ctx, plot.x(r.k), plot.y(Math.min(r.exponent, K_MAX + 2)), r.k === k ? 6 : 4, r.k === k ? INK.target : beats ? INK.convergent : INK.muted);
      }
    },
    [rows, d, k]
  );

  return (
    <DemoFrame>
      <div className="px-4 pt-4">
        <div className="break-all rounded bg-black/30 p-2 font-mono text-xs leading-relaxed" aria-label="the decimal digits of Liouville’s constant">
          0.
          {digits.split('').map((c, i) => (
            <span key={i} className={c === '1' ? 'font-bold text-teal-300' : i < kDigits ? 'text-foreground/70' : 'text-foreground/30'}>
              {c}
            </span>
          ))}
          …
        </div>
      </div>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,250px)]">
        <canvas ref={ref} className="h-[250px] w-full rounded" role="img" aria-label="The exponent achieved by each truncation" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`10^${kDigits}`} label={`q, the denominator at k = ${k}`} />
          <DemoStat value={`10^−${kNext}`} label="about |L − p/q|" />
          <DemoStat value={row.exponent.toFixed(6)} label={`exponent at k = ${k}, about (k+1)!/k! = ${k + 1}`} />
          <DemoStat value={k <= 5 ? exact[k - 1].toFixed(6) : 'beyond 800 digits'} label="the same, checked exactly" tone="emerald" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="truncation k" min={1} max={K_MAX} value={k} onValueChange={setK} />
        <LabeledSlider label="degree d to rule out" min={2} max={K_MAX} value={d} onValueChange={setD} />
        <Legend>
          <Key colour={INK.convergent}>truncations that beat q<sup>−d</sup></Key>
          <Key colour={INK.muted}>truncations that do not</Key>
          <Key colour={INK.bound} dashed>
            Liouville’s limit for degree d
          </Key>
        </Legend>
        <DemoCallout tone="emerald">
          The truncation at k = {k} keeps the digits up to place {kDigits} and is wrong first at place {kNext}, so it is within about q<sup>−{k + 1}</sup> of
          L. {firstBeat ? `From k = ${firstBeat.k} on, every truncation beats q^(−${d}), infinitely many fractions closer than Liouville’s theorem allows for degree ${d}.` : ''}{' '}
          So L is not algebraic of degree {d}. Slide d as high as you like: the dots always pass it, so L is not algebraic at all.
        </DemoCallout>
        <DemoNote>
          The 1s sit at places 1, 2, 6, 24, 120, 720, … (k!). The exponents use −log|L − p/q| / log q, with the error 10<sup>−(k+1)!</sup>·(1 + 10<sup>−(k+2)! + (k+1)!</sup> + …).
          For k ≤ 5 the error is also computed exactly, in BigInt, from L to {EXACT_DIGITS} digits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function factorial(k: number): number {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return f;
}
