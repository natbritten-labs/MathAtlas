'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO } from '@/lib/skolem/bigint';
import { zeroStructure, type ZeroStructure } from '@/lib/skolem/degenerate';
import { makeRecurrence, terms } from '@/lib/skolem/recurrence';
import { INK, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';

/**
 * The zero set as the Skolem–Mahler–Lech theorem describes it. The terms are laid out in a multiple
 * of L columns, so each column is one residue class mod L and a progression of zeros fills columns. Classes that vanish
 * identically are proved to (k consecutive zeros of the subsequence force the rest); the other zeros
 * are those found up to the search limit.
 */

const PRESETS = ['interleaved', 'alternating', 'ratio-i', 'berstel', 'bavencoffe-5'];

export function ZeroSetGrid() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('interleaved'));
  const [limit, setLimit] = useState(120);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const z: ZeroStructure = useMemo(() => zeroStructure(rec, limit), [rec, limit]);
  const values = useMemo(() => terms(rec, z.searchedTo, 4000).values, [rec, z.searchedTo]);
  const L = z.period;

  const ref = useCanvas(
    (ctx, width, height) => {
      const n = values.length;
      // Fill the canvas: as many columns as keep cells square, rounded to a multiple of L so that
      // each display column still holds a single residue class mod L.
      const target = Math.max(1, Math.round(Math.sqrt((n * width) / Math.max(1, height))));
      const cols = Math.max(1, Math.round(target / L)) * L;
      const rows = Math.ceil(n / cols);
      const size = Math.max(3, Math.min(22, (width - 8) / cols, (height - 8) / rows));
      const left = (width - cols * size) / 2;
      for (let i = 0; i < n; i++) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const x = left + c * size;
        const y = 4 + r * size;
        const isZero = values[i] === ZERO;
        ctx.fillStyle = isZero ? INK.zero : 'rgba(251, 191, 36, 0.28)';
        ctx.fillRect(x + 0.5, y + 0.5, size - 1, size - 1);
      }
      if (L > 1 || z.progressionsFrom > 0) {
        const vanishing = new Set(z.progressions);
        ctx.strokeStyle = INK.proved;
        ctx.lineWidth = 2;
        for (let c = 0; c < cols; c++) {
          if (!vanishing.has(c % L)) continue;
          // The first cell of this column past the transient, where the progression starts.
          const first = c >= z.progressionsFrom ? c : c + Math.ceil((z.progressionsFrom - c) / cols) * cols;
          if (first >= n) continue;
          const filled = Math.ceil((n - first) / cols);
          ctx.strokeRect(left + c * size + 1, 3 + Math.floor(first / cols) * size, size - 2, filled * size);
        }
      }
    },
    [values, L, z]
  );

  const isolatedText = z.isolated.length ? z.isolated.slice(0, 16).join(', ') + (z.isolated.length > 16 ? ', …' : '') : 'none';

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label={`The first ${values.length} terms in rows, zeros in rose`} />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={L} label="period L" />
          <DemoStat value={z.progressions.length} label="whole progressions of zeros" tone="emerald" />
          <DemoStat value={z.isolated.length} label={`other zeros up to ${z.searchedTo}`} tone="rose" />
          <DemoStat value={z.identicallyZero ? 'yes' : 'no'} label="identically zero" />
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} />
        <LabeledSlider label="terms to search" min={40} max={600} step={10} value={limit} onValueChange={setLimit} />
        <p className="font-mono text-xs break-all">
          zeros = {z.progressions.map((r) => (z.progressionsFrom > r ? `{${r} + ${L}m ≥ ${z.progressionsFrom}}` : `{${r} + ${L}m}`)).join(' ∪ ')}
          {z.progressions.length ? ' ∪ ' : ''}
          {`{${isolatedText}}`}
          {z.isolated.length ? ' (found so far)' : ''}
        </p>
        <Legend>
          <Key colour={INK.zero}>zero</Key>
          <Key colour={INK.term}>nonzero term</Key>
          <Key colour={INK.proved}>a residue class proved to vanish: an arithmetic progression</Key>
        </Legend>
        <GridCallout z={z} />
        <DemoNote>
          Terms run row by row, and the number of columns is a multiple of L, so every column holds a single residue class mod L. A class is proved to vanish
          identically when the first k terms of the subsequence u(Ln + r) are 0, because the subsequence satisfies a recurrence of order k (with characteristic
          polynomial det(xI − Mᴸ)). When a<sub>k</sub> = 0 the characteristic polynomial has the root 0, which only shapes the first few terms, so each class is
          tested from the end of that transient on.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function GridCallout({ z }: { z: ZeroStructure }) {
  if (z.identicallyZero) return <DemoCallout tone="violet">Every starting value is zero, so the whole grid is one progression: every n.</DemoCallout>;
  if (z.eventuallyZeroFrom !== null) {
    return (
      <DemoCallout tone="violet">
        Every coefficient is 0, so each new term is 0: u(n) = 0 for every n ≥ {z.eventuallyZeroFrom}. The characteristic polynomial is xᵏ, all its roots are 0, and
        the Skolem–Mahler–Lech picture is trivial. Give some coefficient a nonzero value.
      </DemoCallout>
    );
  }
  if (z.progressions.length) {
    const cols = z.progressions.length === 1 ? 'One residue class vanishes' : `${z.progressions.length} residue classes vanish`;
    const rest = z.isolated.length
      ? `The ${z.isolated.length} other zeros sit in non-degenerate classes, so there are finitely many such zeros`
      : 'The other classes are non-degenerate and hold finitely many zeros';
    const transient =
      z.progressionsFrom > 0
        ? ` The root 0 of the characteristic polynomial affects only u(0)${z.progressionsFrom > 1 ? ` to u(${z.progressionsFrom - 1})` : ''}, so the progressions are counted from n = ${z.progressionsFrom} on.`
        : '';
    return (
      <DemoCallout tone="emerald">
        {cols} for good: those zeros are the progressions the theorem allows, and they are found exactly.{transient} {rest}, but the theorem does not say how to tell
        when the last one has appeared.
      </DemoCallout>
    );
  }
  if (z.period > 1) {
    return (
      <DemoCallout>
        The recurrence is degenerate with period {z.period}, but no residue class vanishes, so even degeneracy does not force infinitely many zeros here. Every class is a
        non-degenerate sequence with finitely many zeros.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      Non-degenerate, so the zero set is finite: {z.isolated.length ? `${z.isolated.length} zeros so far` : 'no zeros so far'}. The theorem says the list ends; it does
      not say where.
    </DemoCallout>
  );
}
