'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { FAMILY_BASES, v2OfFamilyB, type FamilyBase, type TreeFactor } from '@/lib/abc/construction';
import { FactorChips } from '../shared/FactorChips';
import { PRIME_COLOURS } from '../shared/canvas';
import { useFamilyTree } from './useFamilyTree';

/**
 * x^(2^k) − 1 = (x − 1)(x + 1)(x² + 1)···(x^(2^(k−1)) + 1): each squaring adds one factor, and
 * each factor brings exactly one more 2. The odd parts bring new primes, which is what keeps the
 * quality near 1.
 */

const K_MAX = 10;

function factorName(x: number, j: number): React.ReactNode {
  if (j < 0) return `${x} − 1`;
  if (j === 0) return `${x} + 1`;
  return (
    <>
      {x}
      <sup>{2 ** j}</sup> + 1
    </>
  );
}

export function FactorTree() {
  const [x, setX] = useState<FamilyBase>(3);
  const [k, setK] = useState(6);
  const { result, pending } = useFamilyTree(x, k);
  const v2Total = result.tree.reduce((s, t) => s + t.v2, 0);
  const newPrimes = result.tree.reduce((s, t) => s + (t.factors ? t.factors.filter((f) => f.p !== BigInt(2)).length : 0), 0);

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Base" options={FAMILY_BASES.map((b) => ({ value: b, label: `base ${b}` }))} value={x} onValueChange={setX} />
        <LabeledSlider label="k" min={1} max={K_MAX} value={k} displayValue={`${x}^(2^${k}) − 1`} onValueChange={(v) => setK(Math.round(v))} />
      </DemoControls>
      <div className="space-y-2 p-4">
        {result.tree.map((t) => (
          <TreeRow key={t.j} x={x} t={t} pending={pending === t.j} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3 px-4 pb-4">
        <DemoStat value={v2Total} label="factors of 2 in total" />
        <DemoStat value={v2OfFamilyB(x, k)} label="lifting the exponent predicts" tone="emerald" />
        <DemoStat value={newPrimes} label="odd primes found" />
      </div>
      <DemoControls>
        <DemoCallout tone="emerald">
          {`The 2s add up to ${v2Total} = v₂(${x} − 1) + v₂(${x} + 1) + (k − 1), as the lemma says: every factor ${x}^(2^j) + 1 with j ≥ 1 is twice an odd number. `}
          {x === 3
            ? 'For base 3 that is k + 2. '
            : x === 7
              ? 'Base 7 starts with 7 + 1 = 8 = 2³, a head start of two. '
              : ''}
          {`The odd parts contribute ${newPrimes} odd primes so far, ${pending !== null ? 'with more being found' : 'mostly new and large'}: it is these, not the 2s, that set the radical.`}
        </DemoCallout>
        <DemoNote>
          Two different factors x<sup>2<sup>i</sup></sup> + 1 and x<sup>2<sup>j</sup></sup> + 1 have no odd prime in common, the same argument that shows Fermat numbers are coprime.
          Factors beyond x<sup>256</sup> + 1 are not attempted here; a dashed chip is a composite part that did not split in the time allowed. Odd primes found
          beyond the deterministic Miller–Rabin range are probable primes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TreeRow({ x, t, pending }: { x: number; t: TreeFactor; pending: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2 text-sm last:border-b-0">
      <span className="w-20 shrink-0 font-mono">{factorName(x, t.j)}</span>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs">
        {Array.from({ length: t.v2 }, (_, i) => (
          <span key={i} className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: PRIME_COLOURS[2] }} title="a factor of 2" />
        ))}
      </span>
      {pending ? (
        <span className="text-xs text-muted-foreground">factoring…</span>
      ) : t.factors ? (
        <FactorChips factors={t.factors} unknown={t.cofactor} size="sm" />
      ) : (
        <span className="text-xs text-muted-foreground">{grouped(t.digits)} digits, not attempted</span>
      )}
    </div>
  );
}
