'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, LabeledSlider } from '@/components/shared/DemoControls';
import { compose, identityFunction } from '@/lib/set-theory/functions';
import { cycleNotation, retarget } from '@/lib/set-theory/composition';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { PermutationCircle, cycleColours } from './PermutationCircle';
import { TwoLine } from './TwoLine';
import { listNames } from './verdicts';

/**
 * Demo 3, second tab: two permutations p and q of the same set, each editable on its own circle, and
 * both composites q ∘ p (first p) and p ∘ q (first q), with the elements where they differ in rose.
 */

const names = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));

function randomPerm(n: number): number[] {
  const rng = seededRng(freshSeed());
  const out = identityFunction(n);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function restrict(p: readonly number[], nn: number): number[] {
  const next = identityFunction(nn);
  for (let i = 0; i < nn; i++) {
    let y = p[i] ?? i;
    while (y >= nn) y = p[y];
    next[i] = y;
  }
  return next;
}

export function ComposePanel() {
  // p = (1 2), q = (2 3): the smallest pair that does not commute.
  const [p, setP] = useState<number[]>([1, 0, 2]);
  const [q, setQ] = useState<number[]>([0, 2, 1]);
  const n = p.length;
  const nm = useMemo(() => names(n), [n]);

  const qp = useMemo(() => compose(q, p)!, [q, p]);
  const pq = useMemo(() => compose(p, q)!, [p, q]);
  const differ = qp.map((y, i) => y !== pq[i]);
  const where = differ.flatMap((d, i) => (d ? [i] : []));

  const resize = (nn: number) => {
    setP((old) => restrict(old, nn));
    setQ((old) => restrict(old, nn));
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <figure className="mx-auto w-full max-w-[280px] space-y-1">
          <figcaption className="text-center font-mono text-sm">
            p = <span className="font-semibold">{cycleNotation(p, nm)}</span>
          </figcaption>
          <PermutationCircle p={p} names={nm} onRetarget={(i, t) => setP(retarget(p, i, t))} ariaLabel="The permutation p; press an element and then its new target" />
        </figure>
        <figure className="mx-auto w-full max-w-[280px] space-y-1">
          <figcaption className="text-center font-mono text-sm">
            q = <span className="font-semibold">{cycleNotation(q, nm)}</span>
          </figcaption>
          <PermutationCircle p={q} names={nm} onRetarget={(i, t) => setQ(retarget(q, i, t))} ariaLabel="The permutation q; press an element and then its new target" />
        </figure>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full border-collapse text-center font-mono text-sm">
          <thead>
            <tr className="bg-muted/40 text-xs text-muted-foreground">
              <th scope="col" className="px-2 py-1.5 font-medium">x</th>
              <th scope="col" className="px-2 py-1.5 font-medium">p(x)</th>
              <th scope="col" className="px-2 py-1.5 font-medium">q(p(x))</th>
              <th scope="col" className="border-l px-2 py-1.5 font-medium">q(x)</th>
              <th scope="col" className="px-2 py-1.5 font-medium">p(q(x))</th>
            </tr>
          </thead>
          <tbody>
            {p.map((_, i) => (
              <tr key={i} className="border-t" style={{ background: differ[i] ? INK.badSoft : undefined }}>
                <th scope="row" className="px-2 py-1">{nm[i]}</th>
                <td className="px-2 py-1 text-muted-foreground">{nm[p[i]]}</td>
                <td className="px-2 py-1 font-bold">{nm[qp[i]]}</td>
                <td className="border-l px-2 py-1 text-muted-foreground">{nm[q[i]]}</td>
                <td className="px-2 py-1 font-bold">{nm[pq[i]]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1 rounded-lg border bg-muted/30 p-3">
          <div className="text-xs text-muted-foreground">q ∘ p: first p, then q</div>
          <TwoLine p={qp} names={nm} colours={cycleColours(qp)} differ={differ} label="q ∘ p" />
          <div className="font-mono text-sm">= {cycleNotation(qp, nm)}</div>
        </div>
        <div className="space-y-1 rounded-lg border bg-muted/30 p-3">
          <div className="text-xs text-muted-foreground">p ∘ q: first q, then p</div>
          <TwoLine p={pq} names={nm} colours={cycleColours(pq)} differ={differ} label="p ∘ q" />
          <div className="font-mono text-sm">= {cycleNotation(pq, nm)}</div>
        </div>
      </div>

      <DemoCallout tone={where.length ? 'rose' : 'emerald'}>
        {where.length
          ? `The two orders differ at ${listNames(where.map((i) => nm[i]))}: q(p(${nm[where[0]]})) = ${nm[qp[where[0]]]} but p(q(${nm[where[0]]})) = ${nm[pq[where[0]]]}. Composition of permutations is not commutative.`
          : 'Here q ∘ p = p ∘ q: these two commute (for example, when they move disjoint sets of elements, or one is a power of the other). Most pairs do not.'}
      </DemoCallout>

      <LabeledSlider label="Number of elements n" value={n} min={2} max={7} onValueChange={resize} />
      <div className="flex flex-wrap gap-2">
        <ActionButton
          onClick={() => {
            setP([1, 0, 2]);
            setQ([0, 2, 1]);
          }}
        >
          (1 2) and (2 3)
        </ActionButton>
        <ActionButton
          onClick={() => {
            setP([1, 0, 2, 3]);
            setQ([0, 1, 3, 2]);
          }}
        >
          Disjoint cycles: (1 2) and (3 4)
        </ActionButton>
        <ActionButton
          onClick={() => {
            setP(randomPerm(n));
            setQ(randomPerm(n));
          }}
          primary
        >
          Shuffle both
        </ActionButton>
      </div>
      <Legend>
        <Key colour={INK.bad}>where q ∘ p and p ∘ q differ</Key>
        <Key colour="#94a3b8">fixed point</Key>
      </Legend>
    </div>
  );
}
