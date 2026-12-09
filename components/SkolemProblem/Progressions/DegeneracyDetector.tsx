'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { analyseDegeneracy, candidateOrders, type DegeneracyReport } from '@/lib/skolem/degenerate';
import { formatComplex } from '@/lib/skolem/complex';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';

/**
 * Test a recurrence for degeneracy exactly: is the ratio of two distinct characteristic roots a root
 * of unity? Pairs that are joined in the plot have such a ratio; the period L is the least common
 * multiple of their orders.
 */

const ordinal = (m: number): string => {
  const t = m % 100;
  if (t >= 11 && t <= 13) return `${m}th`;
  return `${m}${['th', 'st', 'nd', 'rd'][m % 10] ?? 'th'}`;
};

const PRESETS = ['alternating', 'ratio-i', 'interleaved', 'berstel', 'fibonacci'];

export function DegeneracyDetector() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('ratio-i'));
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const report: DegeneracyReport = useMemo(() => analyseDegeneracy(rec.coeffs), [rec]);
  const roots = report.roots;
  const tested = candidateOrders(roots.length).length;
  const rMax = Math.max(1.2, ...roots.map((r) => r.modulus)) * 1.15;

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const scale = (Math.min(width, height) / 2 - 18) / rMax;
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(8, cy);
      ctx.lineTo(width - 8, cy);
      ctx.moveTo(cx, 8);
      ctx.lineTo(cx, height - 8);
      ctx.stroke();
      const pos = (i: number) => [cx + roots[i].z.re * scale, cy - roots[i].z.im * scale] as const;
      for (const pr of report.pairs) {
        const [x1, y1] = pos(pr.i);
        const [x2, y2] = pos(pr.j);
        ctx.strokeStyle = INK.zero;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `order ${pr.order}`, (x1 + x2) / 2, (y1 + y2) / 2 - 8, INK.zero, 'center');
      }
      roots.forEach((r, i) => {
        const [x, y] = pos(i);
        const inPair = report.pairs.some((pr) => pr.i === i || pr.j === i);
        disc(ctx, x, y, 4.5, inPair ? INK.zero : INK.dominant);
      });
    },
    [roots, report, rMax]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <canvas ref={ref} className="mx-auto aspect-square w-full max-w-[320px] rounded" role="img" aria-label="Characteristic roots, with pairs whose ratio is a root of unity joined" />
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={report.degenerate ? 'degenerate' : 'non-degenerate'} label="exact verdict" tone={report.degenerate ? 'rose' : 'emerald'} />
            <DemoStat value={report.period} label="period L: split into u(Ln + r)" />
            <DemoStat value={report.firstOrder ?? '–'} label="smallest m with λᵢᵐ = λⱼᵐ" tone="rose" />
            <DemoStat value={tested} label="orders m tested exactly" />
          </div>
          {report.pairs.length > 0 && (
            <ul className="space-y-0.5 font-mono text-xs">
              {report.pairs.slice(0, 6).map((pr, i) => (
                <li key={i}>
                  ({formatComplex(roots[pr.i].z, 3)}) / ({formatComplex(roots[pr.j].z, 3)}) is a primitive {ordinal(pr.order)} root of unity
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} />
        <Legend>
          <Key colour={INK.zero} dashed>
            two roots whose ratio is a root of unity
          </Key>
          <Key colour={INK.dominant}>other roots</Key>
        </Legend>
        <DegeneracyCallout report={report} />
        <DemoNote>
          Exact test: with r(x) the square-free part of the characteristic polynomial, the polynomial det(xI − Cᵐ), C the companion matrix of r, has the roots λᵢᵐ;
          it has a repeated root exactly when two distinct roots satisfy λᵢᵐ = λⱼᵐ. A ratio of two roots has degree at most d(d − 1), so only orders m with φ(m) ≤
          d(d − 1) need testing. All in BigInt; the pairs drawn are then identified numerically and confirmed at their order.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function DegeneracyCallout({ report }: { report: DegeneracyReport }) {
  if (!report.degenerate) {
    return (
      <DemoCallout tone="emerald">
        No ratio of two distinct roots is a root of unity: the recurrence is non-degenerate. By the Skolem–Mahler–Lech theorem it then has only finitely many zeros,
        possibly none. Which ones, nobody can compute in general.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="rose">
      Degenerate: two roots have a ratio that is a root of unity of order {report.firstOrder}. Then λᵢᴸ = λⱼᴸ with L = {report.period}, and each subsequence u(
      {report.period}n + r) has roots λᴸ that no longer collide, so each one is non-degenerate: identically zero, giving a whole progression of zeros, or with only
      finitely many zeros.
    </DemoCallout>
  );
}
