'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO, log10Abs } from '@/lib/skolem/bigint';
import { type SkolemViaPositivity, W_ORDER_LIMIT, skolemViaPositivity } from '@/lib/skolem/positivity';
import { makeRecurrence, terms } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, intTicks, makePlot, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { formatRecurrence } from '../shared/format';

/**
 * Skolem reduces to Positivity: an integer u(n) is nonzero exactly when w(n) = u(n)² − 1 ≥ 0. The
 * square of an order-k recurrence has order at most k(k + 1)/2, and subtracting 1 adds at most one
 * more, so a Positivity algorithm at that order would answer Skolem at order k.
 */

const PRESETS = ['lucas', 'fibonacci', 'tribonacci', 'berstel'];
const COUNT = 40;

function signedLog(v: bigint): number {
  if (v === ZERO) return 0;
  const l = log10Abs(v);
  const mag = l < 15 ? Math.log10(1 + 10 ** l) : l;
  return v < ZERO ? -mag : mag;
}

export function SkolemToPositivity() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('lucas'));
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const result = useMemo(() => skolemViaPositivity(rec), [rec]);
  const u = useMemo(() => terms(rec, COUNT, 1500).values, [rec]);
  const w = useMemo(() => u.map((v) => v * v - BigInt(1)), [u]);
  const ys = useMemo(() => w.map(signedLog), [w]);
  const yMax = Math.max(1, ...ys.map(Math.abs));
  const k = result.order;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.5, w.length - 0.5], [-Math.min(yMax, 2) * 1.2 - 0.2, yMax * 1.1], { left: 46, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, intTicks(0, w.length - 1, 8), intTicks(0, yMax, 5), { xLabel: 'n', fmtY: (v) => (v === 0 ? '0' : `10^${v}`) });
      drawCurve(ctx, plot, [[-0.5, 0], [w.length - 0.5, 0]], INK.axis, 1);
      ys.forEach((y, n) => {
        const neg = w[n] < ZERO;
        const x = plot.x(n);
        ctx.strokeStyle = neg ? INK.zeroSoft : INK.termSoft;
        ctx.beginPath();
        ctx.moveTo(x, plot.y(0));
        ctx.lineTo(x, plot.y(y));
        ctx.stroke();
        disc(ctx, x, plot.y(y), neg ? 4 : 2.4, neg ? INK.zero : INK.term);
      });
    },
    [ys, w, yMax]
  );

  const zeros = u.map((v, n) => (v === ZERO ? n : -1)).filter((n) => n >= 0);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas ref={ref} className="h-[250px] w-full rounded" role="img" aria-label="w(n) = u(n)² − 1 on a signed log scale; the negative values are exactly the zeros of u" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={k} label="order of u" />
          <DemoStat value={`${result.squareOrder} ≤ ${(k * (k + 1)) / 2}`} label="order of u², at most k(k + 1)/2" tone="cyan" />
          <DemoStat value={result.w ? result.w.coeffs.length : result.wIdenticallyZero ? 0 : '–'} label="order of w = u² − 1" tone="cyan" />
          <DemoStat
            value={positivityWord(result)}
            label="positivity checker on w"
            tone={result.wIdenticallyZero || result.positivity?.status === 'positive' ? 'emerald' : result.positivity?.status === 'not-positive' ? 'rose' : 'violet'}
          />
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} orders={[1, 2, 3, 4]} coeffRange={9} initRange={20} />
        {result.w && (
          <p className="break-words font-mono text-xs text-foreground/80">
            w: {formatRecurrence(result.w.coeffs, 'w')}
          </p>
        )}
        {result.wIdenticallyZero && <p className="font-mono text-xs text-foreground/80">w(n) = 0 for every n</p>}
        <Legend>
          <Key colour={INK.term}>w(n) = u(n)² − 1 ≥ 0, so u(n) ≠ 0</Key>
          <Key colour={INK.zero}>w(n) = −1: u(n) = 0</Key>
        </Legend>
        <ReductionCallout result={result} zeros={zeros} />
        <DemoNote>
          The recurrence for w is found from its exact terms by Berlekamp–Massey over ℚ; its roots are the products λᵢλⱼ of u’s roots, plus 1. The positivity check
          on w is the one from the demo above. This is the Hadamard-square reduction, as presented in Section 1 of the July 2026 survey of the Skolem and Positivity
          problems by Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and Worrell.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function positivityWord(r: SkolemViaPositivity): string {
  const p = r.positivity;
  if (r.wIdenticallyZero) return 'w ≡ 0';
  if (r.tooLarge) return 'not run';
  if (!p) return '–';
  if (p.status === 'positive') return 'w ≥ 0';
  if (p.status === 'not-positive') return 'w < 0 somewhere';
  return 'undecided';
}

function ReductionCallout({ result, zeros }: { result: SkolemViaPositivity; zeros: number[] }) {
  const p = result.positivity;
  if (result.tooLarge && result.w) {
    return (
      <DemoCallout tone="violet">
        Here w has order {result.w.coeffs.length}, and the checker on this page runs only up to order {W_ORDER_LIMIT}: beyond that its exact degeneracy test takes
        seconds.{zeros.length ? ` The zeros of u are found directly: n = ${zeros.slice(0, 8).join(', ')}.` : ''} Squaring trades an order-k Skolem question for an
        order k(k + 1)/2 + 1 Positivity question, which is harder to decide, not easier.
      </DemoCallout>
    );
  }
  if (result.wIdenticallyZero) {
    return (
      <DemoCallout tone="emerald">
        Here u(n)² = 1 for every n, so w is identically zero: w(n) ≥ 0 holds trivially, and u is never zero. No positivity checker is needed.
      </DemoCallout>
    );
  }
  if (!p || !result.w) {
    return (
      <DemoCallout tone="violet">
        The recurrence for w could not be analysed here.{zeros.length ? ` The zeros of u are found directly: n = ${zeros.slice(0, 8).join(', ')}.` : ''}
      </DemoCallout>
    );
  }
  if (p.status === 'positive') {
    return (
      <DemoCallout tone="emerald">
        The positivity checker proves w(n) ≥ 0 for every n, so u(n) is never zero: a Skolem question answered by a Positivity algorithm, at order{' '}
        {result.w.coeffs.length} instead of {result.order}.
      </DemoCallout>
    );
  }
  if (p.status === 'not-positive' && p.firstNegative !== null) {
    return (
      <DemoCallout tone="rose">
        w({p.firstNegative}) = −1, so u({p.firstNegative}) = 0.{zeros.length > 1 ? ` The other zeros shown, n = ${zeros.slice(1, 8).join(', ')}, are the other places where w = −1.` : ''}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      The square of u has several dominant roots of the same modulus (|λ|² and λ², λ̄² for a complex pair λ, λ̄), so the checker here cannot decide positivity of w.
      {zeros.length ? ` The zeros of u are found directly: n = ${zeros.slice(0, 8).join(', ')}.` : ''} Squaring trades an order-k Skolem question for an order
      k(k + 1)/2 + 1 Positivity question, which is harder to decide, not easier.
    </DemoCallout>
  );
}
