'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { cn } from '@/lib/utils';
import { type Classification, type Method, classify } from '@/lib/skolem/classify';
import { formatComplex } from '@/lib/skolem/complex';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, disc, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { grouped, num } from '../shared/format';

/**
 * Which method decides this recurrence? Its dominant-root shape picks the case of the
 * Mignotte–Shorey–Tijdeman–Vereshchagin analysis, and the case comes with its numbers.
 */

const PRESETS = ['fibonacci', 'tribonacci', 'berstel', 'bavencoffe-4', 'alternating', 'ratio-i', 'order-five-wall'];

const SHAPE_TEXT: Record<string, string> = {
  zero: 'every term is zero',
  'root-at-zero': 'a root at 0',
  degenerate: 'degenerate: a ratio of roots is a root of unity',
  'single-real': 'one real root strictly largest',
  'conjugate-pair': 'one complex pair strictly largest',
  'three-on-circle': 'three roots on the largest circle',
  'two-pairs': 'two complex pairs on one circle, nothing smaller',
  'two-pairs-and-smaller': 'two complex pairs on one circle, and a smaller root',
  'five-on-circle': 'five roots on one circle',
  'repeated-crowded': 'repeated roots, four or more on the largest circle',
  other: 'another configuration',
};

const METHOD_TEXT: Record<Method, string> = {
  trivial: 'nothing to decide',
  threshold: 'explicit threshold',
  baker: 'Baker’s theorem',
  'padic-place': 'Baker at a p-adic place',
  split: 'split into subsequences',
  special: 'decided by a special argument',
  open: 'no known method',
};

export function OrderClassifier() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('berstel'));
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const c = useMemo(() => classify(rec), [rec]);
  const roots = c.report?.roots ?? [];
  const top = roots.length ? roots[0].modulus : 1;

  const ref = useCanvas(
    (ctx, width, height) => {
      const R = Math.max(1.2, ...roots.map((r) => r.modulus)) * 1.15;
      const cx = width / 2;
      const cy = height / 2;
      const s = (Math.min(width, height) / 2 - 12) / R;
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(6, cy);
      ctx.lineTo(width - 6, cy);
      ctx.moveTo(cx, 6);
      ctx.lineTo(cx, height - 6);
      ctx.stroke();
      if (roots.length) {
        ctx.save();
        ctx.strokeStyle = INK.dominant;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, top * s), 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      for (const r of roots) {
        const dom = Math.abs(r.modulus - top) <= 1e-9 * Math.max(1, top);
        disc(ctx, cx + r.z.re * s, cy - r.z.im * s, 4 + 1.5 * (r.multiplicity - 1), dom ? INK.dominant : INK.text);
      }
    },
    [roots, top]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
        <canvas
          ref={ref}
          className="mx-auto aspect-square w-full max-w-[200px] rounded"
          role="img"
          aria-label="The roots of the minimal recurrence in the complex plane, with the largest circle marked"
        />
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span
              className={cn(
                'rounded border px-2 py-0.5 font-medium',
                c.decided
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-violet-500/70 bg-violet-500/20 text-violet-700 dark:text-violet-300'
              )}
            >
              {c.decided ? 'decidable' : 'open'}: {METHOD_TEXT[c.method]}
            </span>
            <span className="text-muted-foreground">{SHAPE_TEXT[c.shape] ?? c.shape}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={c.minimalOrder === c.order ? c.order : `${c.order} → ${c.minimalOrder}`} label="order (minimal)" />
            <DemoStat value={c.report?.dominantCount ?? '–'} label="roots on the largest circle" tone="cyan" />
            <DemoStat value={c.report && c.report.rho > 0 ? num(c.report.rho, 4) : '–'} label="next modulus ÷ largest" tone="cyan" />
            <DemoStat value={c.report?.padicPrime ?? '–'} label="prime with ≤ 2 p-adically dominant roots" tone="teal" />
          </div>
          <CaseDetails c={c} />
          <p className="font-mono text-[11px] text-muted-foreground">
            {roots.map((r) => `${formatComplex(r.z, 3)} (|λ| = ${num(r.modulus, 4)}${r.multiplicity > 1 ? `, ×${r.multiplicity}` : ''})`).join('; ')}
          </p>
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} orders={[1, 2, 3, 4, 5]} coeffRange={9} initRange={9} />
        <Legend>
          <Key colour={INK.dominant}>roots on the largest circle</Key>
          <Key colour={INK.text}>smaller roots</Key>
        </Legend>
        <ClassifierCallout c={c} />
        <DemoNote>
          The analysis runs on the minimal recurrence (Berlekamp–Massey on exact terms). Degeneracy is found numerically and confirmed exactly by a gcd test; the
          p-adic count comes from the Newton polygon at each prime dividing the constant term. Baker’s horizon uses an illustrative C = 10¹². Zeros are searched to
          2,000 (and, for a threshold, to N, which settles them).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CaseDetails({ c }: { c: Classification }) {
  const zeros = c.zeros.length ? c.zeros.join(', ') : 'none';
  if (c.method === 'threshold') {
    return (
      <p className="text-sm">
        Threshold N = <span className="font-mono text-emerald-600 dark:text-emerald-400">{c.threshold !== null ? grouped(c.threshold) : 'beyond 10¹²'}</span>; zeros
        below it: <span className="font-mono text-rose-600 dark:text-rose-400">{zeros}</span>. Complete.
      </p>
    );
  }
  if (c.method === 'baker' && c.pair && !(c.pair.rho > 0)) {
    return (
      <p className="text-sm">
        |λ| = {num(c.pair.modulus, 4)}, θ = {num(c.pair.theta / Math.PI, 4)}π, and no smaller roots: u(n) = 2|c|·|λ|ⁿ·cos(nθ + φ) exactly. With nothing smaller
        for the decay to beat, Baker’s argument gives no horizon: the cosine can vanish exactly at a late n, though at most once. Zeros up to 2,000:{' '}
        <span className="font-mono text-rose-600 dark:text-rose-400">{zeros}</span>.
      </p>
    );
  }
  if (c.method === 'baker' && c.pair) {
    return (
      <p className="text-sm">
        |λ| = {num(c.pair.modulus, 4)}, θ = {num(c.pair.theta / Math.PI, 4)}π, ρ = {num(c.pair.rho, 4)}. Horizon with C = 10¹²: about 10
        <sup>{num(Math.log10(c.pair.horizon), 3)}</sup>. Zeros up to 2,000: <span className="font-mono text-rose-600 dark:text-rose-400">{zeros}</span>.
      </p>
    );
  }
  if (c.method === 'split') {
    return (
      <p className="text-sm">
        Period L = {c.period}. Subsequences u({c.period}n + r):{' '}
        {c.pieces.map((p) => `r = ${p.r}: ${p.shape === 'zero' ? 'identically zero' : (SHAPE_TEXT[p.shape] ?? p.shape)}`).join('; ')}. Zeros up to 2,000:{' '}
        <span className="font-mono text-rose-600 dark:text-rose-400">{zeros}</span>.
      </p>
    );
  }
  if (c.method === 'trivial') return null;
  return (
    <p className="text-sm">
      Zeros up to 2,000: <span className="font-mono text-rose-600 dark:text-rose-400">{zeros}</span>.
    </p>
  );
}

function ClassifierCallout({ c }: { c: Classification }) {
  switch (c.method) {
    case 'trivial':
      return <DemoCallout tone="violet">{c.shape === 'zero' ? 'Every term is zero.' : 'The last coefficient is 0; make it nonzero.'}</DemoCallout>;
    case 'threshold':
      return (
        <DemoCallout tone="emerald">
          One real root outgrows the rest, so past N the sequence cannot vanish and a search below N finds every zero. No deep theorem needed: see{' '}
          <Link href="/skolem-problem/dominant-roots" className="text-module hover:underline">
            Dominant Roots
          </Link>
          .
        </DemoCallout>
      );
    case 'baker':
      return (
        <DemoCallout tone="emerald">
          {c.pair && !(c.pair.rho > 0)
            ? 'Only a complex pair: a zero needs (λ/λ̄)ⁿ = −c̄/c exactly. As λ/λ̄ is not a root of unity, at most one n can solve that, and comparing heights finds it, so no horizon is needed.'
            : c.shape === 'three-on-circle'
              ? 'A complex pair and a real root share the largest circle. The dominant part can still only vanish near isolated angles, two-term expressions of the kind Baker’s theorem bounds, so zeros stop at a computable horizon.'
              : 'A complex pair dominates: a zero needs nθ + φ exponentially close to an odd multiple of π/2, Baker’s theorem keeps it polynomially far, and the zeros stop at a computable horizon.'}{' '}
          Mignotte, Shorey and Tijdeman (1984) and Vereshchagin (1985) made this work for every real sequence of order up to 4.
        </DemoCallout>
      );
    case 'padic-place':
      return (
        <DemoCallout tone="teal">
          Four roots tie in modulus, so no Archimedean argument works. But at p = {c.report?.padicPrime} at most two roots have the largest p-adic absolute value, and
          the p-adic analogue of Baker’s theorem runs the same argument there. At order 4 such a place always exists for a non-degenerate sequence: Mignotte,
          Shorey, Tijdeman and Vereshchagin handled real sequences, and Bacik (2025) proved it for all algebraic ones.
        </DemoCallout>
      );
    case 'split':
      return (
        <DemoCallout tone="cyan">
          Two roots differ by a root of unity, so the sequence interleaves {c.period} subsequences, each non-degenerate with fewer distinct roots, and each falls in
          one of the decidable cases. Skolem–Mahler–Lech’s progressions come from pieces that vanish identically.
        </DemoCallout>
      );
    case 'special':
      return (
        <DemoCallout tone="emerald">
          {c.shape === 'five-on-circle'
            ? 'All five roots share one circle, so there is no smaller term to worry about; a search for a suitable place settles this configuration (Lipton, Luca, Nieuwveld, Ouaknine, Purser and Worrell, 2022).'
            : 'Repeated roots leave at most four distinct roots, which puts the sequence back in the order-4 analysis.'}
        </DemoCallout>
      );
    default:
      return (
        <DemoCallout tone="violet">
          This is the configuration no known method handles: two conjugate pairs on one circle, a smaller root, and no prime where two or fewer roots dominate. The
          dominant part is a sum of two cosines and can vanish along a whole curve, not at isolated angles, so Baker’s theorem has nothing to bound. Its zeros can
          often still be certified one sequence at a time; what is missing is a method that always works. See{' '}
          <Link href="/skolem-problem/the-order-five-wall" className="text-module hover:underline">
            The Order-Five Wall
          </Link>
          .
        </DemoCallout>
      );
  }
}
