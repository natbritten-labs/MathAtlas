'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO, log10Abs } from '@/lib/skolem/bigint';
import { exampleById } from '@/lib/skolem/data';
import { type SkolemCertificate, skolemCertificate } from '@/lib/skolem/padic';
import { backwardScaled, makeRecurrence, terms } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';
import { formatRecurrence, plural } from '../shared/format';

/**
 * The record holders for zeros: Berstel’s order-3 sequence with six, and Bavencoffe and Bézivin’s
 * order-4 and order-5 examples with nine and fourteen. Each is run exactly, forwards and backwards,
 * and the p-adic certificate of lib/skolem/padic.ts proves that the zeros found are all of them.
 */

const WIDE = Array.from({ length: 300 }, (_, i) => i + 2);

interface Case {
  id: string;
  p: number;
  options: Parameters<typeof skolemCertificate>[2];
  horizon: number;
}

const CASES: readonly Case[] = [
  { id: 'berstel', p: 3, options: {}, horizon: 64 },
  { id: 'bavencoffe-4', p: 11, options: { maxDepth: 6, moduli: WIDE, maxLeaves: 3000, negativeDepth: 3000, maxD: 200000 }, horizon: 40 },
  { id: 'bavencoffe-5', p: 3, options: { maxDepth: 7, moduli: WIDE.slice(0, 199), maxLeaves: 2000 }, horizon: 56 },
];

/** sign(u)·log₁₀(1 + |u|) for u = num/10^(scaleLog). */
function signedLog(sign: number, log10: number): number {
  if (sign === 0) return 0;
  const mag = log10 < 15 ? Math.log10(1 + 10 ** log10) : log10;
  return sign * mag;
}

/** Where a leaf r mod D sits on [0, 1): the classes mod T, each split p ways at every refinement. */
function leafPosition(r: number, D: number, T: number, p: number): number {
  let pos = (r % T) / T;
  let width = 1 / T;
  let m = T;
  while (m < D) {
    const digit = Math.floor((r % (m * p)) / m);
    width /= p;
    pos += digit * width;
    m *= p;
  }
  return pos;
}

const LEAF_INK = { closed: INK.proved, excluded: INK.padic, vanishing: INK.zero, open: INK.open } as const;

export function RecordZeros() {
  const [id, setId] = useState('berstel');
  const kase = CASES.find((c) => c.id === id)!;
  const example = exampleById(id);
  const rec = useMemo(() => makeRecurrence(example.coeffs, example.init), [example]);
  const [certs, setCerts] = useState<Record<string, SkolemCertificate | null>>({});
  const cert = certs[id];

  // The certificate takes up to a fifth of a second: build it after the first paint.
  useEffect(() => {
    if (id in certs) return;
    const timer = window.setTimeout(() => {
      const c = skolemCertificate(rec, kase.p, kase.options);
      setCerts((prev) => ({ ...prev, [id]: c }));
    }, 30);
    return () => window.clearTimeout(timer);
  }, [id, rec, kase, certs]);

  const k = rec.coeffs.length;
  const forward = useMemo(() => terms(rec, kase.horizon).values, [rec, kase.horizon]);
  const negZeros = cert ? cert.zerosFound.filter((n) => n < 0) : [];
  const zeros = cert ? cert.zerosFound : forward.map((v, n) => (v === ZERO ? n : -1)).filter((n) => n >= 0);
  const nMin = negZeros.length ? Math.min(...negZeros) - 2 : 0;
  const back = useMemo(() => (nMin < 0 ? backwardScaled(rec, -nMin) : null), [rec, nMin]);
  const ak = rec.coeffs[k - 1];
  const akLog = Math.log10(Math.abs(Number(ak)));

  const points = useMemo(() => {
    const out: { n: number; y: number; zero: boolean }[] = [];
    for (let n = nMin; n < kase.horizon; n++) {
      if (n >= 0) {
        const v = forward[n];
        out.push({ n, y: signedLog(v === ZERO ? 0 : v > ZERO ? 1 : -1, log10Abs(v)), zero: v === ZERO });
      } else if (back) {
        const V = back[-n];
        out.push({ n, y: signedLog(V === ZERO ? 0 : V > ZERO ? 1 : -1, log10Abs(V) + n * akLog), zero: V === ZERO });
      }
    }
    return out;
  }, [forward, back, nMin, kase.horizon, akLog]);
  const yMax = Math.max(1, ...points.map((p) => Math.abs(p.y)));

  const ref = useCanvas(
    (ctx, width, height) => {
      const stripH = 34;
      const plot = makePlot(width, height - stripH - 8, [nMin - 0.5, kase.horizon - 0.5], [-yMax * 1.1, yMax * 1.1], { left: 44, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, intTicks(nMin, kase.horizon - 1, 8), intTicks(-yMax, yMax, 6), {
        xLabel: 'n',
        fmtY: (v) => (v === 0 ? '0' : `${v < 0 ? '−' : ''}10^${Math.abs(v)}`),
      });
      drawCurve(ctx, plot, [[nMin - 0.5, 0], [kase.horizon - 0.5, 0]], INK.axis, 1);
      if (nMin < 0) drawCurve(ctx, plot, [[-0.5, -yMax * 1.1], [-0.5, yMax * 1.1]], INK.dim, 1, [3, 4]);
      for (const p of points) {
        if (p.zero) continue;
        const x = plot.x(p.n);
        ctx.strokeStyle = INK.termSoft;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, plot.y(0));
        ctx.lineTo(x, plot.y(p.y));
        ctx.stroke();
        disc(ctx, x, plot.y(p.y), 2.4, p.n < 0 ? INK.muted : INK.term);
      }
      const shown = zeros.filter((n) => n >= nMin && n < kase.horizon);
      shown.forEach((n, i) => {
        disc(ctx, plot.x(n), plot.y(0), 4.6, INK.zero);
        label(ctx, String(n).replace('-', '−'), plot.x(n), plot.y(0) + (i % 2 ? 14 : -14), INK.zero, 'center');
      });
      // The certificate: the residues, split into progressions, coloured by how each was settled.
      const top = height - stripH;
      const left = plot.left;
      const w = plot.width;
      ctx.fillStyle = INK.grid;
      ctx.fillRect(left, top, w, 16);
      if (cert) {
        for (const leaf of cert.leaves) {
          const x0 = left + leafPosition(leaf.r, leaf.D, cert.T, cert.p) * w;
          const lw = Math.max(0.8, w / leaf.D);
          ctx.fillStyle = LEAF_INK[leaf.status];
          ctx.fillRect(x0, top, lw - (lw > 3 ? 0.6 : 0), 16);
          if (leaf.zeros.length) disc(ctx, x0 + lw / 2, top + 8, 2.2, INK.background);
        }
        label(
          ctx,
          width < 520 ? `mod ${cert.T}, refined by ${cert.p}: ${cert.leaves.length} progressions` : `residues mod ${cert.T}, refined by powers of ${cert.p}: ${cert.leaves.length} progressions`,
          left,
          top + 26,
          INK.dim,
          'left'
        );
      } else {
        label(ctx, 'building the p-adic certificate…', left + 4, top + 8, INK.dim, 'left');
      }
    },
    [points, zeros, cert, nMin, kase.horizon, yMax]
  );

  const counts = cert
    ? {
        closed: cert.leaves.filter((l) => l.status === 'closed').length,
        excluded: cert.leaves.filter((l) => l.status === 'excluded').length,
        open: cert.leaves.filter((l) => l.status === 'open').length,
      }
    : null;
  const positive = zeros.filter((n) => n >= 0);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas
          ref={ref}
          className="h-[330px] w-full rounded"
          role="img"
          aria-label={`${example.label}: terms on a signed log scale with its zeros marked, and the p-adic certificate as a coloured strip`}
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={k} label="order" />
          <DemoStat value={positive.length} label="zeros with n ≥ 0" tone="rose" />
          <DemoStat value={negZeros.length} label="zeros with n < 0" tone="rose" />
          <DemoStat value={cert ? (cert.certified ? 'complete' : 'open') : '…'} label={`p-adic certificate, p = ${kase.p}`} tone={cert?.certified ? 'emerald' : 'violet'} />
          <DemoStat value={counts ? counts.closed : '…'} label="progressions closed by Strassmann" tone="emerald" />
          <DemoStat value={counts ? counts.excluded : '…'} label="ruled out by a congruence" tone="teal" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Record holder"
          value={id}
          onValueChange={setId}
          options={CASES.map((c) => ({ value: c.id, label: exampleById(c.id).label }))}
        />
        <p className="font-mono text-xs text-foreground/80">
          {formatRecurrence(example.coeffs)}, starting {example.init.join(', ').replace(/-/g, '−')}
        </p>
        <Legend>
          <Key colour={INK.term}>u(n), signed log scale</Key>
          <Key colour={INK.muted}>u(n) for n &lt; 0 (run backwards)</Key>
          <Key colour={INK.zero}>zeros</Key>
          <Key colour={INK.proved}>closed: Strassmann bound = zeros found</Key>
          <Key colour={INK.padic}>ruled out mod q</Key>
          <Key colour={INK.open}>open</Key>
        </Legend>
        <RecordCallout id={id} cert={cert} positive={positive} negative={negZeros} />
        <DemoNote>
          Terms are exact BigInts; for n &lt; 0 the recurrence runs backwards, with a<sub>k</sub><sup>m</sup>·u(−m) kept as an integer. The certificate (lib/skolem/padic.ts) splits the
          indices into classes n ≡ r (mod T), where the companion matrix satisfies Mᵀ ≡ I (mod p), bounds the zeros of each class by Strassmann’s theorem, and
          refines a class p ways, or rules it out by a congruence u(n) ≢ 0 (mod q), until every bound equals the zeros found. Sources: {example.source}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RecordCallout({ id, cert, positive, negative }: { id: string; cert: SkolemCertificate | null | undefined; positive: number[]; negative: number[] }) {
  if (cert === undefined) return <DemoCallout>Building the certificate: classes, Strassmann bounds and congruences, all in exact arithmetic.</DemoCallout>;
  if (cert === null || !cert.certified) {
    return <DemoCallout tone="violet">The certificate did not close every class with these settings, so the list of zeros is not proved complete here.</DemoCallout>;
  }
  const all = [...negative, ...positive].map((n) => String(n).replace('-', '−')).join(', ');
  if (id === 'berstel') {
    return (
      <DemoCallout tone="emerald">
        Six zeros, at n = {all}, and the certificate proves there are no others, positive or negative. Beukers proved in 1991 that six is the most a
        non-degenerate order-3 sequence can have, and that up to trivial changes Berstel’s is the only sequence with six.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {plural(positive.length + negative.length, 'zero')} in all, at n = {all}: {plural(positive.length, 'zero')} at n ≥ 0
      {negative.length ? ` and ${negative.length} more when the sequence is run backwards` : ''}. The certificate proves the list complete. Nobody knows whether{' '}
      {positive.length} is the most possible at order {id === 'bavencoffe-4' ? 4 : 5}.
    </DemoCallout>
  );
}
