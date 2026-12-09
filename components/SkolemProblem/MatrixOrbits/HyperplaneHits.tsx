'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO } from '@/lib/skolem/bigint';
import { analyseDegeneracy, zeroStructure } from '@/lib/skolem/degenerate';
import { orbit, orbitRecurrence, toMatrix, toVector } from '@/lib/skolem/matrix';
import { PADIC_PRIMES, primeUsable, skolemCertificate } from '@/lib/skolem/padic';
import { formatPoly, charPolyOfMatrix } from '@/lib/skolem/poly';
import { terms } from '@/lib/skolem/recurrence';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { formatRecurrence } from '../shared/format';
import { IntMatrixInput, IntVectorInput, radialLogBig } from './IntGrid';

/**
 * Does the orbit v, Mv, M²v, … ever land on the hyperplane c·x = 0? The numbers u(n) = c·Mⁿv satisfy
 * the recurrence of M’s characteristic polynomial (Cayley–Hamilton), so this is the Skolem problem,
 * and every Skolem instance has this form with the companion matrix.
 */

interface Setup {
  label: string;
  M: number[][];
  v: number[];
  c: number[];
}

const PRESETS: readonly Setup[] = [
  { label: 'Berstel’s companion matrix', M: [[0, 1, 0], [0, 0, 1], [4, -4, 2]], v: [0, 0, 1], c: [1, 0, 0] },
  { label: 'Fibonacci, tilted plane', M: [[1, 1], [1, 0]], v: [1, 0], c: [1, -2] },
  { label: 'Rotation and scaling by 3 + 4i', M: [[3, -4], [4, 3]], v: [1, 1], c: [1, -1] },
  { label: 'Two roots, ratio −1', M: [[0, 2], [2, 0]], v: [1, 0], c: [0, 1] },
  { label: 'Tribonacci, 3×3', M: [[1, 1, 1], [1, 0, 0], [0, 1, 0]], v: [1, 0, 0], c: [1, -2, 1] },
];

const COUNT = 120;

/** Coordinates in the plane spanned by c (horizontal) and a direction inside the hyperplane (vertical). */
function frame(c: number[]): { e1: number[]; e2: number[] } {
  const norm = Math.hypot(...c) || 1;
  const e1 = c.map((x) => x / norm);
  if (c.length === 2) return { e1, e2: [-e1[1], e1[0]] };
  // A unit vector orthogonal to c: c × (the axis least aligned with c).
  const axis = [0, 1, 2].reduce((best, i) => (Math.abs(e1[i]) < Math.abs(e1[best]) ? i : best), 0);
  const a = [0, 0, 0];
  a[axis] = 1;
  const x = [e1[1] * a[2] - e1[2] * a[1], e1[2] * a[0] - e1[0] * a[2], e1[0] * a[1] - e1[1] * a[0]];
  const n = Math.hypot(...x) || 1;
  return { e1, e2: x.map((t) => t / n) };
}

export function HyperplaneHits() {
  const [setup, setSetup] = useState<Setup>(PRESETS[0]);
  const dim = setup.M.length;
  const M = useMemo(() => toMatrix(setup.M), [setup.M]);
  const v = useMemo(() => toVector(setup.v), [setup.v]);
  const c = useMemo(() => toVector(setup.c), [setup.c]);
  const cZero = setup.c.every((x) => x === 0);
  const rec = useMemo(() => orbitRecurrence(M, v, c), [M, v, c]);
  const values = useMemo(() => terms(rec, COUNT, 1500).values, [rec]);
  const zeros = values.map((x, n) => (x === ZERO ? n : -1)).filter((n) => n >= 0);
  const pts = useMemo(() => orbit(M, v, Math.min(COUNT, 60)).map(radialLogBig), [M, v]);

  const analysis = useMemo(() => {
    if (cZero || rec.init.every((x) => x === ZERO)) return { kind: 'zero' as const };
    if (rec.coeffs[rec.coeffs.length - 1] === ZERO) return { kind: 'singular' as const };
    const deg = analyseDegeneracy(rec.coeffs);
    if (deg.degenerate) return { kind: 'degenerate' as const, structure: zeroStructure(rec, 200) };
    for (const p of PADIC_PRIMES) {
      if (!primeUsable(rec, p)) continue;
      const cert = skolemCertificate(rec, p, { maxLeaves: 300 });
      if (cert?.certified) return { kind: 'certified' as const, p, cert };
    }
    return { kind: 'uncertified' as const };
  }, [rec, cZero]);

  const { e1, e2 } = useMemo(() => frame(setup.c.some((x) => x !== 0) ? setup.c : setup.c.map((_, i) => (i === 0 ? 1 : 0))), [setup.c]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const proj = pts.map((p) => [p.reduce((s, x, i) => s + x * e1[i], 0), p.reduce((s, x, i) => s + x * e2[i], 0)]);
      const R = Math.max(1, ...proj.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))) * 1.12;
      const cx = width / 2;
      const cy = height / 2;
      const s = (Math.min(width, height) / 2 - 14) / R;
      ctx.fillStyle = INK.termSoft;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(cx, 0, width - cx, height);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.zero;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, 6);
      ctx.lineTo(cx, height - 6);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'c·x = 0', cx + 6, 14, INK.zero, 'left');
      label(ctx, 'c·x > 0', width - 8, height - 12, INK.dim, 'right');
      ctx.strokeStyle = INK.termSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      proj.forEach(([x, y], i) => {
        const px = cx + x * s;
        const py = cy - y * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      const placed: number[] = [];
      proj.forEach(([x, y], n) => {
        const onPlane = values[n] === ZERO;
        const py = cy - y * s;
        disc(ctx, cx + x * s, py, onPlane ? 5 : 2.6, onPlane ? INK.zero : INK.term);
        // Label a hit only where it will not overprint an earlier label.
        if (onPlane && n < 60 && placed.every((q) => Math.abs(q - py) >= 20)) {
          label(ctx, `n = ${n}`, cx + x * s + 8, py, INK.zero, 'left');
          placed.push(py);
        }
      });
    },
    [pts, values, e1, e2]
  );

  const setM = (m: number[][]) => setSetup({ ...setup, label: 'custom', M: m });
  const setDim = (d: number) => {
    const M2 = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => setup.M[i]?.[j] ?? (i === j ? 1 : 0)));
    const pad = (x: number[]) => Array.from({ length: d }, (_, i) => x[i] ?? 0);
    setSetup({ label: 'custom', M: M2, v: pad(setup.v), c: pad(setup.c) });
  };

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label="The orbit of v under M, drawn with distances on a log scale, against the hyperplane c·x = 0"
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={rec.coeffs.length} label="order of u(n) = c·Mⁿv" />
          <DemoStat value={zeros.length} label={`hits for n < ${COUNT}`} tone="rose" />
          <DemoStat value={zeros.length ? zeros[zeros.length - 1] : '–'} label="last hit found" tone="rose" />
          <DemoStat
            value={analysis.kind === 'certified' ? 'complete' : analysis.kind === 'degenerate' ? 'periodic part' : analysis.kind === 'uncertified' ? 'open' : '–'}
            label="is the list of hits complete?"
            tone={analysis.kind === 'certified' ? 'emerald' : 'violet'}
          />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Examples:</span>
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setSetup(p)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <OptionGroup aria-label="Dimension" value={dim} onValueChange={setDim} options={[{ value: 2, label: '2×2' }, { value: 3, label: '3×3' }]} />
          <IntMatrixInput name="M" value={setup.M} onChange={setM} />
          <div className="space-y-2">
            <IntVectorInput name="v" value={setup.v} onChange={(x) => setSetup({ ...setup, label: 'custom', v: x })} />
            <IntVectorInput name="c" value={setup.c} onChange={(x) => setSetup({ ...setup, label: 'custom', c: x })} />
          </div>
        </div>
        <p className="break-words font-mono text-xs text-foreground/80">
          det(xI − M) = {formatPoly(charPolyOfMatrix(M))}, so {formatRecurrence(rec.coeffs)}, starting {rec.init.map(String).join(', ').replace(/-/g, '−')}
        </p>
        <Legend>
          <Key colour={INK.term}>Mⁿv (distance from 0 on a log scale)</Key>
          <Key colour={INK.zero} dashed>
            the hyperplane c·x = 0, and the hits
          </Key>
        </Legend>
        <HitsCallout analysis={analysis} zeros={zeros} dim={dim} />
        <DemoNote>
          Each point keeps its direction, and its distance r from the origin is drawn as log₁₀(1 + r), so the side of the hyperplane is exact while the picture
          stays finite. For 3×3 the view looks along a direction inside the plane c·x = 0, which therefore appears as the vertical line. Hits are exact BigInt
          zeros of u(n). Completeness comes from the p-adic certificate of lib/skolem/padic.ts, or, for a degenerate sequence, from the Skolem–Mahler–Lech
          decomposition into progressions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

type Analysis =
  | { kind: 'zero' }
  | { kind: 'singular' }
  | { kind: 'degenerate'; structure: ReturnType<typeof zeroStructure> }
  | { kind: 'certified'; p: number; cert: NonNullable<ReturnType<typeof skolemCertificate>> }
  | { kind: 'uncertified' };

function HitsCallout({ analysis, zeros, dim }: { analysis: Analysis; zeros: number[]; dim: number }) {
  const list = zeros.slice(0, 10).join(', ') + (zeros.length > 10 ? ', …' : '');
  switch (analysis.kind) {
    case 'zero':
      return <DemoCallout tone="violet">c·Mⁿv is zero for every n: the whole orbit lies in the hyperplane (or c = 0). Change v or c.</DemoCallout>;
    case 'singular':
      return (
        <DemoCallout tone="violet">
          M is singular, so its characteristic polynomial has the root 0 and the recurrence has a<sub>k</sub> = 0. The hits are exact, but the certificate needs an
          invertible M.
        </DemoCallout>
      );
    case 'degenerate': {
      const st = analysis.structure;
      return (
        <DemoCallout tone="violet">
          Two eigenvalues of M differ by a root of unity, so the hits can come in whole progressions:{' '}
          {st.progressions.length
            ? `every n ≡ ${st.progressions.join(', ')} (mod ${st.period}) is a hit, proved by Skolem–Mahler–Lech, `
            : `none of the ${st.period} classes mod ${st.period} vanishes identically, `}
          and {st.isolated.length ? `the other hits found are n = ${st.isolated.slice(0, 8).join(', ')}` : 'there are no other hits up to n = 200'}.
        </DemoCallout>
      );
    }
    case 'certified': {
      const all = analysis.cert.zerosFound.filter((n) => n >= 0);
      const text = all.slice(0, 12).join(', ') + (all.length > 12 ? ', …' : '');
      return (
        <DemoCallout tone="emerald">
          {all.length ? `The orbit lands on the hyperplane at n = ${text}` : 'The orbit never lands on the hyperplane'}, and the p-adic certificate (p ={' '}
          {analysis.p}) proves {all.length ? 'there are no other hits, at any n' : 'it never will'}. For {dim}×{dim} matrices the question is always decidable
          (orders up to 4), but most instances are settled faster by a certificate like this one.
        </DemoCallout>
      );
    }
    default:
      return (
        <DemoCallout>
          {zeros.length ? `Hits at n = ${list}.` : 'No hits so far.'} The quick certificate did not close every class for this orbit, so the list is not proved
          complete here; for orders up to 4 a slower method based on Baker’s theorem always decides.
        </DemoCallout>
      );
  }
}
