'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO, formatBig } from '@/lib/skolem/bigint';
import { closedForm, evalClosedForm, type ClosedForm } from '@/lib/skolem/closed-form';
import { type Complex, formatComplex } from '@/lib/skolem/complex';
import { formatPoly } from '@/lib/skolem/poly';
import { charPoly, makeRecurrence, terms } from '@/lib/skolem/recurrence';
import { groupByModulus, polyRoots, type Root } from '@/lib/skolem/roots';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { num } from '../shared/format';

/**
 * The characteristic roots in the complex plane, and the closed form u(n) = Σ Pᵢ(n)λᵢⁿ they give,
 * checked against the exact terms.
 */

const PRESETS = ['fibonacci', 'berstel', 'tribonacci', 'alternating', 'bavencoffe-4'];

function polyText(coefs: Complex[]): string {
  const parts = coefs.map((c, j) => {
    const body = formatComplex(c, 4);
    const needsParens = c.re !== 0 && Math.abs(c.im) > 1e-9;
    const cs = needsParens ? `(${body})` : body;
    return j === 0 ? cs : `${cs}·n${j === 1 ? '' : '^' + j}`;
  });
  return parts.length > 1 ? `[${parts.join(' + ')}]` : parts[0];
}

export function RootsAndClosedForm() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('fibonacci'));
  const [n, setN] = useState(30);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const roots = useMemo(() => polyRoots(charPoly(rec.coeffs)), [rec]);
  const groups = useMemo(() => groupByModulus(roots), [roots]);
  const cf: ClosedForm | null = useMemo(() => closedForm(rec), [rec]);
  const exact = useMemo(() => terms(rec, 201, 4000).values, [rec]);
  const exactN = exact[Math.min(n, exact.length - 1)] ?? ZERO;
  const approx = cf ? evalClosedForm(cf, n).re : NaN;
  const exactFloat = Number(exactN);
  const relErr = cf && Number.isFinite(exactFloat) && exactFloat !== 0 ? Math.abs(approx - exactFloat) / Math.abs(exactFloat) : null;
  const dominant = groups[0] ?? [];
  const rMax = Math.max(1.2, ...roots.map((r) => r.modulus)) * 1.15;

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const scale = (Math.min(width, height) / 2 - 18) / rMax;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, cy);
      ctx.lineTo(width - 8, cy);
      ctx.moveTo(cx, 8);
      ctx.lineTo(cx, height - 8);
      ctx.stroke();
      const circle = (r: number, colour: string, dash: number[]) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, r * scale), 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      };
      circle(1, INK.axis, [3, 4]);
      label(ctx, '|z| = 1', cx + scale * 0.72, cy - scale * 0.72 - 8, INK.dim, 'left');
      if (dominant.length) circle(dominant[0].modulus, INK.dominant, [6, 4]);
      for (const r of roots) {
        const isDom = dominant.includes(r);
        const x = cx + r.z.re * scale;
        const y = cy - r.z.im * scale;
        disc(ctx, x, y, 4 + 1.5 * (r.multiplicity - 1), isDom ? INK.dominant : INK.text);
        if (r.multiplicity > 1) label(ctx, `×${r.multiplicity}`, x + 9, y - 9, isDom ? INK.dominant : INK.text, 'left');
      }
    },
    [roots, dominant, rMax]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <canvas ref={ref} className="mx-auto aspect-square w-full max-w-[320px] rounded" role="img" aria-label="The characteristic roots in the complex plane, with the unit circle and the circle through the largest roots" />
        <div className="min-w-0 space-y-3">
          <p className="font-mono text-xs text-foreground/80">characteristic polynomial: {formatPoly(charPoly(rec.coeffs))}</p>
          {cf ? (
            <div className="space-y-1 text-xs">
              <p className="text-muted-foreground">u(n) = Σ Pᵢ(n)·λᵢⁿ with</p>
              {cf.parts.map((part, i) => (
                <p key={i} className="font-mono break-all">
                  <span className={dominant.includes(part.root) ? 'text-sky-600 dark:text-sky-400' : undefined}>λ = {formatComplex(part.root.z, 4)}</span>
                  <span className="text-muted-foreground"> (|λ| = {num(part.root.modulus, 4)})</span>: P(n) = {polyText(part.poly)}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">a<sub>k</sub> = 0, so 0 is a root and the closed form only holds from some n on. Make the last coefficient nonzero.</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={formatBig(exactN, 14)} label={`u(${n}), exact`} />
            <DemoStat value={cf ? num(approx, 6) : '–'} label="closed form, in floating point" tone="cyan" />
            <DemoStat value={relErr === null ? '–' : num(relErr, 2)} label="relative difference" />
            <DemoStat value={groups.length ? `${dominant.length} of ${roots.length}` : '–'} label="distinct roots of largest modulus" tone="cyan" />
          </div>
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} />
        <LabeledSlider label="compare at n =" min={0} max={200} step={1} value={n} onValueChange={setN} />
        <Legend>
          <Key colour={INK.dominant}>roots of largest modulus, and their circle</Key>
          <Key colour={INK.text}>other roots (×m marks a root of multiplicity m)</Key>
          <Key colour={INK.axis} dashed>
            unit circle
          </Key>
        </Legend>
        <RootsCallout roots={roots} dominant={dominant} relErr={relErr} n={n} coeffs={spec.coeffs} />
        <DemoNote>
          The polynomial is first split exactly into square-free factors, so each root comes with its exact multiplicity; the simple roots of each factor are then
          found by the Aberth–Ehrlich iteration in double precision. The closed-form coefficients solve a (confluent) Vandermonde system.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RootsCallout({ roots, dominant, relErr, n, coeffs }: { roots: Root[]; dominant: Root[]; relErr: number | null; n: number; coeffs: number[] }) {
  const repeated = roots.some((r) => r.multiplicity > 1);
  const fib = coeffs.length === 2 && coeffs[0] === 1 && coeffs[1] === 1;
  if (fib) {
    return (
      <DemoCallout>
        This is Binet’s formula: the roots of x² − x − 1 are φ = (1 + √5)/2 ≈ 1.618 and −1/φ ≈ −0.618, and u(n) = (φⁿ − (−1/φ)ⁿ)/√5 for the Fibonacci
        starting values. The second term shrinks, so u(n) is the nearest integer to φⁿ/√5.
      </DemoCallout>
    );
  }
  if (relErr !== null && relErr > 1e-6) {
    return (
      <DemoCallout tone="violet">
        At n = {n} the floating-point closed form is off by a relative {num(relErr, 2)}: double precision carries about 16 digits, and the roots and coefficients
        are only that accurate. The formula is exact; evaluating it in floats is not. That is why everything else in this module counts in exact integers.
      </DemoCallout>
    );
  }
  if (repeated) {
    return (
      <DemoCallout>
        A repeated root λ of multiplicity m contributes a polynomial of degree m − 1 times λⁿ, as in n·2ⁿ. The exact factorisation found it, so there is no
        pair of nearly equal roots for the numerics to stumble on.
      </DemoCallout>
    );
  }
  if (dominant.length === 1) {
    return (
      <DemoCallout tone="cyan">
        One root, λ ≈ {num(dominant[0].z.re, 4)}, is larger in modulus than all the others. Its term eventually outweighs the rest, so the sequence grows like
        |λ|ⁿ and settles to one sign or strict alternation. Whether it ever hits zero becomes a finite check: see Dominant Roots.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="cyan">
      {dominant.length} roots share the largest modulus{dominant.some((r) => r.z.im !== 0) ? ', a complex pair among them' : ''}. Their terms are the same size, so
      they can cancel, and the sequence oscillates in sign. Zeros live in this kind of tie.
    </DemoCallout>
  );
}
