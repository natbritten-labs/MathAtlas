'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type MortalityResult, mortalitySearch, toMatrix } from '@/lib/skolem/matrix';
import { INK, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';
import { grouped } from '../shared/format';

/**
 * Matrix mortality: is some product of matrices from a finite set equal to the zero matrix? A
 * breadth-first search over products, one per distinct matrix, finds a shortest zero product when
 * there is one. It cannot prove there is none, except in special cases, and for 3×3 integer
 * matrices no algorithm can (Paterson, 1970).
 */

interface MortalityCase {
  id: string;
  label: string;
  names: string[];
  mats: number[][][];
}

const CASES: readonly MortalityCase[] = [
  { id: 'ba5b', label: 'Shear and a rank-one matrix', names: ['A', 'B'], mats: [[[1, 1], [0, 1]], [[-5, 0], [1, 0]]] },
  { id: 'three', label: 'Three 3×3 matrices', names: ['S', 'P', 'Q'], mats: [[[2, 0, 0], [0, 1, 1], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, -1, 0], [0, 0, 0], [0, 0, 1]]] },
  { id: 'parity', label: 'Immortal, but the search cannot tell', names: ['A', 'B'], mats: [[[1, 2], [0, 1]], [[0, 0], [1, -3]]] },
  { id: 'invertible', label: 'Two invertible matrices', names: ['A', 'B'], mats: [[[2, 1], [1, 1]], [[0, 1], [1, 0]]] },
  { id: 'finite', label: 'A finite semigroup', names: ['P', 'Q'], mats: [[[1, 0], [0, 0]], [[1, 1], [0, 0]]] },
];

const fmtMatrix = (m: number[][]) => `[${m.map((r) => r.map((x) => String(x).replace('-', '−')).join(' ')).join('; ')}]`;

export function Mortality() {
  const [id, setId] = useState('ba5b');
  const [maxLength, setMaxLength] = useState(12);
  const kase = CASES.find((c) => c.id === id)!;
  const result = useMemo(() => mortalitySearch(kase.mats.map(toMatrix), maxLength, 20000), [kase, maxLength]);
  const levels = result.levels;

  const ref = useCanvas(
    (ctx, width, height) => {
      const wordsLog = levels.map((l) => Math.log10(l.words));
      const top = Math.max(1, ...wordsLog) * 1.1;
      const plot = makePlot(width, height, [0.4, maxLength + 0.6], [0, top], { left: 44, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, intTicks(1, maxLength, 12), intTicks(0, top, 6), { xLabel: 'length of the product', fmtY: (v) => (v === 0 ? '1' : `10^${v}`) });
      const bw = Math.max(3, (plot.width / maxLength) * 0.6);
      for (const l of levels) {
        if (!l.fresh) continue;
        const h = Math.log10(l.fresh + 1);
        const hit = result.zeroWord && l.length === result.zeroWord.length;
        ctx.fillStyle = hit ? INK.zero : INK.term;
        ctx.fillRect(plot.x(l.length) - bw / 2, plot.y(h), bw, plot.y(0) - plot.y(h));
      }
      drawCurve(ctx, plot, levels.map((l) => [l.length, Math.log10(l.words)] as [number, number]), INK.muted, 1.5, [5, 4]);
      if (result.capped) label(ctx, 'frontier capped at 20,000', plot.left + plot.width - 4, plot.top + 10, INK.open, 'right');
    },
    [levels, maxLength, result]
  );

  const word = result.zeroWord ? result.zeroWord.map((i) => kase.names[i]).join('·') : null;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas ref={ref} className="h-[250px] w-full rounded" role="img" aria-label="Distinct new products at each length, against the number of all words of that length" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={word ? 'yes' : result.allInvertible || result.exhausted ? 'never' : 'not found'} label="is a product zero?" tone={word ? 'rose' : result.allInvertible || result.exhausted ? 'emerald' : 'violet'} />
          <DemoStat value={word ? result.zeroWord!.length : '–'} label="shortest zero product" tone="rose" />
          <DemoStat value={grouped(result.distinct)} label="distinct products seen" />
          <DemoStat value={levels.length} label="lengths explored" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Matrix set" value={id} onValueChange={setId} options={CASES.map((c) => ({ value: c.id, label: c.label }))} />
        <LabeledSlider label="longest product to try" min={2} max={16} value={maxLength} onValueChange={setMaxLength} />
        <p className="break-words font-mono text-xs text-foreground/80">
          {kase.mats.map((m, i) => `${kase.names[i]} = ${fmtMatrix(m)}`).join(',  ')}
        </p>
        <Legend>
          <Key colour={INK.term}>distinct new products of each length</Key>
          <Key colour={INK.muted} dashed>
            all words of that length
          </Key>
          <Key colour={INK.zero}>the length of a zero product</Key>
        </Legend>
        <MortalityCallout result={result} word={word} maxLength={maxLength} id={id} />
        <DemoNote>
          Breadth-first search over products of matrices from the set, keeping one word per distinct matrix: a product already reached at a shorter length is not extended again,
          because everything it leads to was reached sooner. The first zero found is therefore a shortest one. M. S. Paterson, “Unsolvability in 3 × 3 matrices”,
          Studies in Applied Math. 49 (1970); J. Cassaigne, V. Halava, T. Harju and F. Nicolas, arXiv:1404.0644 (2014): undecidable already for 6 matrices of
          size 3×3, 4 of size 5×5, 3 of size 9×9 and 2 of size 15×15. For 2×2 matrices, T. Quartz, I. Shevchenko, H. De Sterck and J. Liu, arXiv:2611.06562
          (November 2026, not yet refereed), claim undecidability with 5,799 matrices.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function MortalityCallout({ result, word, maxLength, id }: { result: MortalityResult; word: string | null; maxLength: number; id: string }) {
  if (word) {
    return (
      <DemoCallout tone="rose">
        {word} = 0, a product of length {result.zeroWord!.length}, and no shorter product is zero. The search found it after looking at{' '}
        {grouped(result.distinct)} distinct matrices; with more matrices, or larger ones, the number of products explodes long before a zero appears, if it ever
        does.
      </DemoCallout>
    );
  }
  if (result.allInvertible) {
    return (
      <DemoCallout tone="emerald">
        Every matrix in the set has nonzero determinant, so every product does too, and none is zero. A proof, but an easy one: hard instances mix invertible and
        singular matrices.
      </DemoCallout>
    );
  }
  if (result.exhausted) {
    return (
      <DemoCallout tone="emerald">
        The search ran out of new products after {grouped(result.distinct)}: every product equals one already seen, and none is zero. When the matrices generate a
        finite semigroup the search is a proof.
      </DemoCallout>
    );
  }
  if (id === 'parity') {
    return (
      <DemoCallout tone="violet">
        No zero up to length {maxLength}, and none exists: B = e₂·(1, −3), so a product containing B is zero only if (1, −3)·X·e₂ = 0 for the part X between two
        B’s, and every such number is odd. The search cannot find that argument; it only sees ever more distinct products.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      No zero product up to length {maxLength}{result.capped ? ', and the frontier had to be cut' : ''}. Is there a longer one? For sets of 3×3 integer matrices no
      algorithm can always tell, because Paterson encoded the Post correspondence problem in them.
    </DemoCallout>
  );
}
