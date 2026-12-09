'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { log10Abs } from '@/lib/skolem/bigint';
import { formatComplex } from '@/lib/skolem/complex';
import { type DominantAnalysis, DOMINANT_EXAMPLES, analyseDominant, log10DominantSize, log10RestBound, zerosBelow } from '@/lib/skolem/dominant';
import { makeRecurrence, terms } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { grouped, num } from '../shared/format';

/**
 * The dominant part against everything else, on a log scale, with the threshold N past which the
 * dominant part provably wins, and the roots that decide it.
 */

const PRESETS = ['fibonacci', 'tribonacci', 'lucas', 'berstel'];

export function DominantVersusRest() {
  const [spec, setSpec] = useState<RecurrenceSpec>({ coeffs: [...DOMINANT_EXAMPLES[0].coeffs], init: [...DOMINANT_EXAMPLES[0].init] });
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const a = useMemo(() => analyseDominant(rec), [rec]);
  const N = a.threshold;
  const below = useMemo(() => (N !== null ? zerosBelow(rec, N) : null), [rec, N]);
  const nMax = Math.min(300, Math.max(40, N !== null ? Math.ceil(N * 2.5) : 120));
  const exact = useMemo(() => terms(rec, nMax + 1, 4000).values, [rec, nMax]);
  const roots = a.cf?.parts.map((p) => p.root) ?? [];
  const domRoots = new Set(a.dominant.map((p) => p.root));

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!a.cf) {
        label(ctx, a.kind === 'zero' ? 'Every term is zero' : 'a_k = 0: make the last coefficient nonzero', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const dom: [number, number][] = [];
      const rest: [number, number][] = [];
      let lo = Infinity;
      let hi = -Infinity;
      for (let n = 0; n <= nMax; n++) {
        const d = log10DominantSize(a, n);
        const r = a.rest.length ? log10RestBound(a, n) : -Infinity;
        dom.push([n, d]);
        rest.push([n, r]);
        for (const v of [d, r, n < exact.length ? log10Abs(exact[n]) : -Infinity]) {
          if (Number.isFinite(v)) {
            lo = Math.min(lo, v);
            hi = Math.max(hi, v);
          }
        }
      }
      lo = Math.max(lo, hi - 60);
      const pad = Math.max(1, (hi - lo) * 0.06);
      const plot = makePlot(width, height, [0, nMax], [lo - pad * 2, hi + pad], { left: 46, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, nMax, 6), niceTicks(lo - pad, hi, 5), { xLabel: 'n', fmtY: (v) => `10^${Math.round(v)}` });
      if (N !== null && N <= nMax) {
        ctx.fillStyle = INK.provedSoft;
        ctx.fillRect(plot.x(N), plot.top, plot.x(nMax) - plot.x(N), plot.height);
        drawCurve(
          ctx,
          plot,
          [
            [N, lo - pad * 2],
            [N, hi + pad],
          ],
          INK.proved,
          2
        );
        label(ctx, `N = ${N}`, plot.x(N) + 4, plot.top + 10, INK.proved, 'left');
      }
      drawCurve(ctx, plot, rest, INK.muted, 2, [6, 4]);
      drawCurve(ctx, plot, dom, INK.dominant, 2.5);
      for (let n = 0; n < exact.length && n <= nMax; n++) {
        const v = log10Abs(exact[n]);
        if (Number.isFinite(v)) disc(ctx, plot.x(n), plot.y(Math.max(v, lo - pad)), 2.2, INK.term);
        else disc(ctx, plot.x(n), plot.y(lo - pad * 1.4), 4, INK.zero);
      }
    },
    [a, exact, nMax, N]
  );

  const refRoots = useCanvas(
    (ctx, width, height) => {
      const R = Math.max(1.2, ...roots.map((r) => r.modulus)) * 1.15;
      const cx = width / 2;
      const cy = height / 2;
      const s = (Math.min(width, height) / 2 - 14) / R;
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(6, cy);
      ctx.lineTo(width - 6, cy);
      ctx.moveTo(cx, 6);
      ctx.lineTo(cx, height - 6);
      ctx.stroke();
      const circle = (r: number, colour: string, dash: number[]) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, r * s), 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      };
      if (a.dominant.length) circle(a.dominant[0].root.modulus, INK.dominant, [6, 4]);
      if (a.rest.length) circle(Math.max(...a.rest.map((p) => p.root.modulus)), INK.muted, [3, 4]);
      for (const r of roots) disc(ctx, cx + r.z.re * s, cy - r.z.im * s, 4 + 1.5 * (r.multiplicity - 1), domRoots.has(r) ? INK.dominant : INK.text);
    },
    [a]
  );

  const lastZero = below?.zeros.length ? below.zeros[below.zeros.length - 1] : null;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
        <div className="space-y-3">
          <canvas
            ref={refRoots}
            className="mx-auto aspect-square w-full max-w-[200px] rounded"
            role="img"
            aria-label="The characteristic roots in the complex plane, with the circle of the dominant root and the circle of the next largest"
          />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <DemoStat value={a.dominant.length === 1 ? formatComplex(a.dominant[0].root.z, 4) : `${a.dominant.length} tied`} label="dominant root" tone="cyan" />
            <DemoStat value={a.rho > 0 ? num(a.rho, 4) : '–'} label="next modulus ÷ dominant modulus" />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <canvas
            ref={ref}
            className="h-[280px] w-full rounded"
            role="img"
            aria-label="On a log scale against n: the size of the dominant part, a bound on everything else, the exact terms, and the threshold past which the dominant part wins"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat value={N !== null ? grouped(N) : '–'} label="threshold N: u(n) ≠ 0 for all n ≥ N" tone="emerald" />
            <DemoStat value={below ? below.zeros.join(', ') || 'none' : '–'} label="every zero below N" tone="rose" />
            <DemoStat value={lastZero !== null ? lastZero : '–'} label="last zero" tone="rose" />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">More examples:</span>
          {DOMINANT_EXAMPLES.map((e) => (
            <ActionButton key={e.id} title={e.note} onClick={() => setSpec({ coeffs: [...e.coeffs], init: [...e.init] })}>
              {e.label}
            </ActionButton>
          ))}
        </div>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} orders={[1, 2, 3, 4]} coeffRange={9} initRange={9} />
        <Legend>
          <Key colour={INK.dominant}>the dominant part |P(n)|·|λ|ⁿ</Key>
          <Key colour={INK.muted} dashed>
            bound on the rest: Σ|Pᵢ(n)|·|λᵢ|ⁿ
          </Key>
          <Key colour={INK.term}>|u(n)|, exact</Key>
          <Key colour={INK.zero}>zeros</Key>
          <Key colour={INK.proved}>from N on, provably nonzero</Key>
        </Legend>
        <DominantCallout a={a} zeros={below?.zeros ?? []} unconfirmed={below?.unconfirmed ?? []} searched={below?.searched ?? 0} />
        <DemoNote>
          The closed form comes from the minimal recurrence of the sequence (Berlekamp–Massey on exact terms), so a root whose coefficient vanishes is dropped. The
          threshold is the first N past which a lower bound for |P(N)|·|λ|ᴺ beats the triangle-inequality bound on the rest, both monotone from there on, with a
          margin for rounding; the tests check every example against exact terms far beyond N. Zeros below N come from the modular search, confirmed exactly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function DominantCallout({ a, zeros, unconfirmed, searched }: { a: DominantAnalysis; zeros: number[]; unconfirmed: number[]; searched: number }) {
  if (a.kind === 'zero') return <DemoCallout tone="violet">Every term is zero. Choose a nonzero starting value.</DemoCallout>;
  if (a.kind === 'root-at-zero') {
    return <DemoCallout tone="violet">The last coefficient is 0, so 0 is a characteristic root and the closed form holds only from some n on. Make a<sub>k</sub> nonzero.</DemoCallout>;
  }
  if (a.kind === 'conjugate-pair') {
    return (
      <DemoCallout tone="violet">
        Here a complex pair λ, λ̄ ties for the largest modulus. Their parts have the same size and combine to 2|c||λ|ⁿcos(nθ + φ), which keeps passing through
        zero, so no threshold of this kind exists: the cosine can come close to 0 and let the rest cancel what is left. Deciding this case needs Baker’s theorem:
        see{' '}
        <Link href="/skolem-problem/orders-up-to-four" className="text-module hover:underline">
          Orders Up to Four
        </Link>
        .
      </DemoCallout>
    );
  }
  if (a.kind === 'crowded') {
    return (
      <DemoCallout tone="violet">
        {a.dominant.length} roots share the largest modulus, so no single part outgrows the others. If two of them are λ and −λ, or differ by another root of
        unity, the sequence is degenerate and splits into subsequences (see{' '}
        <Link href="/skolem-problem/zeros-in-progressions" className="text-module hover:underline">
          Zeros in Progressions
        </Link>
        ); otherwise the tie is the hard case.
      </DemoCallout>
    );
  }
  if (a.threshold === null) {
    return (
      <DemoCallout>
        One real root dominates, but the next root is so close in size that the threshold lies beyond 10¹². It is still finite, so the question is still decided,
        in principle, by a search that long.
      </DemoCallout>
    );
  }
  const N = a.threshold;
  const complete = searched >= N && unconfirmed.length === 0;
  return (
    <DemoCallout tone="emerald">
      For every n ≥ {grouped(N)} the dominant part outweighs the bound on everything else, so u(n) ≠ 0 and has the sign of the dominant part. Every zero is
      therefore below {grouped(N)}, and {complete ? 'a search of those terms finds them all' : `a search of the first ${grouped(searched)} terms finds`}:{' '}
      {zeros.length ? `n = ${zeros.join(', ')}` : 'none at all'}.{' '}
      {complete ? 'That is the complete zero set, decided by a finite computation.' : 'The rest of the range is finite too, just longer than this page searches.'}
      {a.rho > 0.85 ? ` The next root is ${num(a.rho, 3)} times the size of the dominant one, so the rest decays slowly and N comes late.` : ''}
    </DemoCallout>
  );
}
