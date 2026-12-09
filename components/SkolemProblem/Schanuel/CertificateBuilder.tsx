'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { CertificateSearch, type Leaf, leafCounts, leafInterval } from '@/lib/skolem/certificate';
import { PADIC_PRIMES, primeUsable } from '@/lib/skolem/padic';
import { isZeroSequence, makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { plural } from '../shared/format';

/**
 * Build a certificate that the zeros found are all the zeros. The classes n ≡ r (mod T) are tested
 * with Strassmann’s bound; a class whose bound exceeds its zeros is either ruled out by a modulus q
 * or split by p, and tested again. Drawn as an icicle: each column is a progression, each row one
 * more split by p, and the bottom strip shows how the leaves cover every integer.
 */

const PRESETS = ['fibonacci', 'berstel', 'tribonacci', 'interleaved', 'order-five-wall', 'bavencoffe-4', 'lucas'];
const MAX_D = 30000;
const MAX_LEAVES = 1200;

const LEAF_INK: Record<Leaf['status'], string> = {
  closed: INK.proved,
  excluded: 'rgba(148, 163, 184, 0.45)',
  vanishing: INK.zero,
  open: INK.open,
};

export function CertificateBuilder() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('fibonacci'));
  const [p, setP] = useState(3);
  const [depth, setDepth] = useState(4);
  const [moduli, setModuli] = useState(60);
  const [selected, setSelected] = useState<Leaf | null>(null);
  const [, setTick] = useState(0);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const allZero = isZeroSequence(rec);
  const usable = primeUsable(rec, p);

  const search = useMemo(
    () => (allZero ? null : new CertificateSearch(rec, p, { maxDepth: depth, moduliUpTo: moduli, maxD: MAX_D, maxLeaves: MAX_LEAVES })),
    [rec, p, depth, moduli, allZero]
  );
  const running = search !== null && search.state === 'running';

  useChunkedLoop(
    (budget) => {
      if (!search) return false;
      const more = search.step(budget);
      setTick((t) => (t + 1) % 1_000_000);
      return more;
    },
    running,
    { budgetMs: 10 }
  );

  const leaves = search ? search.leaves : [];
  const counts = leafCounts(leaves);
  const T = search?.T ?? null;
  const maxLeafDepth = leaves.reduce((m, l) => Math.max(m, l.depth), 0);
  const rows = Math.max(1, Math.min(depth, Math.max(maxLeafDepth, running ? depth : 0)) + 1);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!search || T === null || search.state === 'unusable' || search.state === 'too-long') {
        label(ctx, allZero ? 'Every term is zero.' : 'No certificate with this prime: see the note below.', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const left = 8;
      const w = width - 16;
      const top = 22;
      const strip = 26;
      const rowH = Math.max(14, Math.min(30, (height - top - strip - 18) / rows));
      label(ctx, `classes mod ${T}`, left, 10, INK.dim);
      label(ctx, 'each row: split by p once more', width - 8, 10, INK.dim, 'right');
      // Ancestors (split classes) in a quiet tone, leaves in their colour down to the strip.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
      ctx.fillRect(left, top, w, rowH * rows);
      for (const leaf of leaves) {
        const iv = leafInterval(leaf, T, p);
        const x0 = left + iv.x0 * w;
        const x1 = left + iv.x1 * w;
        const y0 = top + iv.depth * rowH;
        ctx.fillStyle = LEAF_INK[leaf.status];
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x0, y0, Math.max(0.5, x1 - x0), top + rows * rowH - y0);
        ctx.globalAlpha = 1;
        ctx.fillRect(x0, top + rows * rowH + 6, Math.max(0.5, x1 - x0), strip - 8);
        if (leaf.zeros.length && x1 - x0 > 3) {
          ctx.fillStyle = INK.zero;
          ctx.fillRect(x0, y0, Math.max(1, x1 - x0), 3);
        }
      }
      // Row separators.
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 1;
      for (let j = 1; j < rows; j++) {
        ctx.beginPath();
        ctx.moveTo(left, top + j * rowH);
        ctx.lineTo(left + w, top + j * rowH);
        ctx.stroke();
      }
      if (selected && leaves.includes(selected)) {
        const iv = leafInterval(selected, T, p);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 2;
        ctx.strokeRect(left + iv.x0 * w, top + iv.depth * rowH, Math.max(2, (iv.x1 - iv.x0) * w), top + rows * rowH - (top + iv.depth * rowH) + strip - 2);
      }
      label(ctx, 'every integer n, sorted into leaves', left, top + rows * rowH + strip + 6, INK.dim);
    },
    [leaves.length, search, T, p, rows, selected, allZero]
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!search || T === null) return;
    const [px] = pointerPos(e);
    const w = e.currentTarget.clientWidth - 16;
    const x = (px - 8) / w;
    const hit = leaves.find((l) => {
      const iv = leafInterval(l, T, p);
      return x >= iv.x0 && x < iv.x1;
    });
    setSelected(hit ?? null);
  };

  const reset = (next: RecurrenceSpec) => {
    setSpec(next);
    setSelected(null);
  };

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas
          ref={ref}
          onPointerDown={pick}
          style={{ height: Math.max(130, Math.min(260, 22 + 26 + 18 + rows * 30)) }}
          className="w-full cursor-pointer touch-none rounded"
          role="img"
          aria-label="The certificate as an icicle: progressions coloured closed, ruled out, vanishing or open"
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={T ?? '–'} label={`T: Mᵀ ≡ I (mod ${p})`} />
          <DemoStat value={leaves.length} label={running ? 'leaves so far' : 'leaves'} />
          <DemoStat value={counts.closed} label="closed by Strassmann" tone="emerald" />
          <DemoStat value={counts.excluded} label="ruled out by a modulus" />
          <DemoStat value={counts.vanishing} label="vanishing progressions" tone="rose" />
          <DemoStat value={counts.open} label="still open" tone="violet" />
        </div>
      </div>
      {selected && T !== null && <LeafDetail leaf={selected} />}
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={reset} presets={PRESETS} orders={[2, 3, 4, 5]} coeffRange={12} initRange={20} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Prime p</span>
          <OptionGroup
            aria-label="Prime p"
            options={PADIC_PRIMES.map((q) => ({ value: q, label: String(q), disabled: !primeUsable(rec, q) }))}
            value={p}
            onValueChange={(v) => {
              setP(v);
              setSelected(null);
            }}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="splits by p allowed" min={0} max={6} value={depth} onValueChange={(v) => setDepth(Math.round(v))} />
          <LabeledSlider label="moduli q tried: 2 up to" min={2} max={200} value={moduli} onValueChange={(v) => setModuli(Math.round(v))} />
        </div>
        <Legend>
          <Key colour={INK.proved}>closed: bound = zeros found</Key>
          <Key colour={LEAF_INK.excluded}>ruled out mod q</Key>
          <Key colour={INK.zero}>vanishing progression (or a zero, top edge)</Key>
          <Key colour={INK.open}>open</Key>
        </Legend>
        <CertificateCallout search={search} allZero={allZero} usable={usable} p={p} depth={depth} />
        <DemoNote>
          Zeros are searched exactly for 0 ≤ n &lt; {search?.searchedTo ?? 600} and, running the recurrence backwards, for −200 ≤ n &lt; 0. Each class is tested
          with Strassmann’s theorem on its p-adic power series (to precision p²⁵); a class is split into p classes mod pD at most {depth} times, D up to{' '}
          {MAX_D.toLocaleString('en-US')}. This is a small version of the strategy of Bilu, Luca, Nieuwveld, Ouaknine, Purser and Worrell (MFCS 2022), not their
          implementation, which runs at skolem.mpi-sws.org. Tap a column for its details.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function LeafDetail({ leaf }: { leaf: Leaf }) {
  const what =
    leaf.status === 'closed'
      ? `Strassmann’s bound is ${leaf.bound} and ${plural(leaf.zeros.length, 'zero')} ${leaf.zeros.length === 1 ? 'is' : 'are'} found here${leaf.zeros.length ? `: n = ${leaf.zeros.join(', ')}` : ''}. No room for another.`
      : leaf.status === 'excluded'
        ? `u(n) mod ${leaf.q} is never 0 along this progression (Strassmann allowed ${leaf.bound ?? 'an uncertified number of'} zeros, none found).`
        : leaf.status === 'vanishing'
          ? 'u(n) = 0 for every n in this progression: k consecutive zeros, checked exactly.'
          : `Strassmann allows ${leaf.bound ?? 'an uncertified number of'} zeros, ${leaf.zeros.length} found, and no modulus tried rules it out.`;
  return (
    <div className="mx-4 mb-2 rounded-lg border p-3 text-sm">
      <span className="font-mono">
        n ≡ {leaf.r} (mod {leaf.D.toLocaleString('en-US')})
      </span>
      <span className="ml-2 text-xs text-muted-foreground">{leaf.depth === 0 ? 'a class mod T' : `split by p ${leaf.depth === 1 ? 'once' : `${leaf.depth} times`}`}</span>
      <p className="mt-1 text-foreground/80">{what}</p>
    </div>
  );
}

function CertificateCallout({
  search,
  allZero,
  usable,
  p,
  depth,
}: {
  search: CertificateSearch | null;
  allZero: boolean;
  usable: boolean;
  p: number;
  depth: number;
}) {
  if (allZero) return <DemoCallout tone="violet">Every starting value is zero, so every term is zero: nothing to certify.</DemoCallout>;
  if (!search || !usable || search.state === 'unusable') {
    return <DemoCallout>{p} divides the last coefficient a<sub>k</sub>, so the recurrence does not run backwards mod {p}. Choose another prime.</DemoCallout>;
  }
  if (search.state === 'too-long') {
    return (
      <DemoCallout>
        The companion matrix needs {search.T === null ? `more than ${MAX_D.toLocaleString('en-US')}` : `T = ${search.T.toLocaleString('en-US')}`} steps to return to the identity mod {p}: too many classes to draw. Try a smaller prime.
      </DemoCallout>
    );
  }
  if (search.state === 'running') {
    return <DemoCallout>Building: {plural(search.nodes, 'progression')} tested so far.</DemoCallout>;
  }
  const zeros = search.zerosFound;
  if (search.certified) {
    return (
      <DemoCallout tone="emerald">
        Certified. The {plural(search.leaves.length, 'leaf', 'leaves')} cover every integer, and in each one the zeros are accounted for, so the complete list of n
        in ℤ with u(n) = 0 is {zeros.length ? `n = ${zeros.join(', ')}` : 'empty: u has no zeros at all'}
        {search.leaves.some((l) => l.status === 'vanishing') ? ', together with the vanishing progressions' : ''}. Each leaf can be checked on its own, with no
        conjecture: a closed leaf by finitely many terms mod p²⁵ and Strassmann’s theorem, a ruled-out leaf by one period of u mod q.
      </DemoCallout>
    );
  }
  const open = search.leaves.filter((l) => l.status === 'open');
  return (
    <DemoCallout tone="violet">
      Not certified: {plural(open.length, 'leaf', 'leaves')} still open. In each, Strassmann’s bound leaves room for a p-adic zero that is not one of the zeros
      found. {depth < 6 ? 'Allow more splits, so the stray zero is isolated in a smaller class, ' : 'Try '}more moduli, or another prime. The algorithm of 2022
      keeps going and, if two conjectures hold, always finishes.
    </DemoCallout>
  );
}
