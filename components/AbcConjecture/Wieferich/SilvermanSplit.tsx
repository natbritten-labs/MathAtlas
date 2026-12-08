'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { confirmsNonWieferich, splitMersenne } from '@/lib/abc/wieferich';
import { ln, shortBig } from '@/lib/abc/bigint';
import { FactorChips } from '../shared/FactorChips';
import { INK, drawAxes, drawCurve, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Silverman's argument: write 2^n − 1 = u·v with u squarefree (primes dividing once) and v powerful.
 * Every prime of u is a non-Wieferich prime. If abc holds, u ≥ 2^(n(1 − ε)) for large n, so u
 * keeps bringing new primes.
 */

const N_MAX = 100;

export function SilvermanSplit() {
  const [n, setN] = useState(36);
  const split = useMemo(() => splitMersenne(n), [n]);
  const checks = useMemo(() => split.exactPrimes.map((p) => ({ p, ok: confirmsNonWieferich(p) })), [split]);
  const shareSquarefree = split.complete ? ln(split.squarefreePart) / ln(split.value) : Number.NaN;

  // The share log u / log(2^n − 1) for every n, computed a few n per frame.
  const shares = useRef<number[]>([]);
  const [computed, setComputed] = useState(0);
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (shares.current.length < N_MAX - 1 && performance.now() - start < budgetMs) {
        const m = shares.current.length + 2;
        const s = splitMersenne(m);
        shares.current.push(s.complete && s.value > BigInt(1) ? ln(s.squarefreePart) / ln(s.value) : Number.NaN);
      }
      setComputed(shares.current.length);
      return shares.current.length < N_MAX - 1;
    },
    true,
    { budgetMs: 12 },
  );

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [2, N_MAX], [0, 1.05], { left: 54, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [2, 20, 40, 60, 80, 100], [0, 0.5, 1], { xLabel: 'n', yLabel: 'share', fmtY: (v) => v.toFixed(1) });
      const pts: [number, number][] = shares.current.map((v, i) => [i + 2, v]);
      drawCurve(ctx, plot, pts, INK.hit, 1.6);
      for (const [x, y] of pts) {
        if (!Number.isFinite(y)) continue;
        ctx.fillStyle = x === n ? '#fff' : INK.hit;
        ctx.beginPath();
        ctx.arc(plot.x(x), plot.y(y), x === n ? 4.5 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [computed, n],
  );

  const smallest = shares.current.length ? shares.current.reduce((m, v, i) => (v < m.v ? { v, n: i + 2 } : m), { v: 2, n: 0 }) : null;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <LabeledSlider label="n in 2ⁿ − 1" min={2} max={N_MAX} step={1} value={n} onValueChange={(v) => setN(Math.round(v))} />
      </DemoControls>
      <div className="space-y-4 p-4">
        <div className="space-y-2">
          <div className="break-all font-mono text-sm">
            2<sup>{n}</sup> − 1 = {shortBig(split.value, 40)}
          </div>
          <FactorChips factors={split.factors} />
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
          <div>
            <canvas ref={ref} className="h-56 w-full rounded-md" aria-label="Share of 2^n − 1 in its squarefree part" />
            <p className="mt-1 text-xs text-muted-foreground">
              For each n, the share of the digits of 2ⁿ − 1 that sit in its squarefree part u: log u / log(2ⁿ − 1).
            </p>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={shortBig(split.squarefreePart, 12)} label="squarefree part u (primes dividing once)" tone="emerald" />
              <DemoStat value={shortBig(split.powerfulPart, 12)} label="powerful part v (primes dividing twice or more)" tone="rose" />
              <DemoStat value={Number.isFinite(shareSquarefree) ? shareSquarefree.toFixed(3) : '—'} label="log u / log(2ⁿ − 1)" />
              <DemoStat value={`${checks.filter((c) => c.ok).length} / ${checks.length}`} label="primes of u checked non-Wieferich" tone="emerald" />
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.hit}>share of 2ⁿ − 1 in its squarefree part</Key>
        </Legend>
        <DemoCallout tone="emerald">
          {split.exactPrimes.length === 0
            ? `2^${n} − 1 has no prime dividing it exactly once, so this n gives no new non-Wieferich prime.`
            : `The primes dividing 2^${n} − 1 exactly once are ${split.exactPrimes.slice(0, 8).map(String).join(', ')}${split.exactPrimes.length > 8 ? ', …' : ''}. None can be a Wieferich prime, and checking 2^(p−1) mod p² confirms it for each.`}{' '}
          {split.powerfulPart > BigInt(1) ? `The powerful part ${shortBig(split.powerfulPart, 12)} is ${(100 * (1 - shareSquarefree)).toFixed(1)}% of the digits.` : 'There is no powerful part at all.'}{' '}
          {smallest && smallest.n > 0 ? `Across n ≤ ${shares.current.length + 1}, the smallest share is ${smallest.v.toFixed(3)} at n = ${smallest.n}.` : ''} If abc holds, this share tends to 1:
          1 + (2ⁿ − 1) = 2ⁿ is an abc triple, and a powerful v has rad(v) ≤ √v, so a large v would make rad far too small. Then u grows without bound and keeps
          bringing new non-Wieferich primes.
        </DemoCallout>
        <DemoNote>
          2ⁿ − 1 is factored through its cyclotomic pieces Φ<sub>d</sub>(2) for the divisors d of n, much smaller numbers than 2ⁿ − 1 itself, using trial division and
          Pollard’s rho method. Why the primes of u are safe: if p divides 2ⁿ − 1 once, the order d of 2 modulo p divides n. A Wieferich prime would force p² to
          divide 2<sup>d</sup> − 1, and so 2ⁿ − 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
