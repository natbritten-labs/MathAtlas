import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { DegeneracyDetector } from '@/components/SkolemProblem/Progressions/DegeneracyDetector';
import { ZeroSetGrid } from '@/components/SkolemProblem/Progressions/ZeroSetGrid';
import { LechCharacteristicP } from '@/components/SkolemProblem/Progressions/LechCharacteristicP';

export const metadata: Metadata = {
  title: 'Zeros in Progressions | The Skolem Problem | MathAtlas',
  description:
    'The Skolem–Mahler–Lech theorem: the zeros of a linear recurrence are a finite set plus finitely many arithmetic progressions. Detect root-of-unity ratios exactly, split a sequence into non-degenerate pieces, and see the theorem fail in characteristic p.',
};

export default function ZerosInProgressionsPage() {
  return (
    <SkolemProblemPageLayout slug="zeros-in-progressions">
      <PageHeader title="Zeros in Progressions" theme="amber">
        <p>
          In 1934 Thoralf Skolem proved that the zeros of an integer linear recurrence are very tidy: they form a finite set together with finitely many arithmetic
          progressions, sets like 1, 3, 5, 7, … . Kurt Mahler extended the theorem to recurrences with algebraic coefficients in 1935, and Christer Lech to any field
          of characteristic zero in 1953. The <strong>Skolem–Mahler–Lech theorem</strong> splits the Skolem problem in two. The progressions can be found
          exactly. The finite set is the problem: the theorem says it is finite and gives no way to find its largest element.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Detecting Degeneracy"
          theme="amber"
          description={
            <p>
              Progressions of zeros come from <em>degenerate</em> recurrences, where two characteristic roots have a root of unity as their ratio, as 2 and −2 do.
              The test below is exact.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <DegeneracyDetector />
        </ClientOnly>
        <DeepDive title="Why roots of unity make progressions" accentColor="amber">
          <p>
            Take u(n) = 2ⁿ + (−2)ⁿ. The two terms cancel whenever n is odd, because (−2)/2 = −1 and (−1)ⁿ = −1 for odd n. In general, if λᵢ/λⱼ is a primitive m-th
            root of unity then λᵢᵐ = λⱼᵐ, and along each residue class n ≡ r (mod m) the two roots behave like a single one, so cancellations repeat with period m.
          </p>
          <p>
            A recurrence is called <em>non-degenerate</em> when no ratio of two distinct roots is a root of unity. Taking L to be the least common multiple of the
            orders of all such ratios, each subsequence v(n) = u(Ln + r) satisfies a recurrence whose roots are the λᵢᴸ, and these have no root-of-unity ratios
            left. So every recurrence splits into L non-degenerate ones. Jean Berstel and Maurice Mignotte proved in 1976 that it is decidable whether a recurrence
            has infinitely many zeros, which is the progression part of the problem.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Zero Set, Computed"
          theme="amber"
          description={
            <p>
              Lay the terms out in a grid whose width is a multiple of L, so each column holds one residue class mod L. A class that vanishes is a whole arithmetic
              progression of zeros, proved exactly; the rest are non-degenerate and hold finitely many zeros.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <ZeroSetGrid />
        </ClientOnly>
        <DeepDive title="The theorem" accentColor="amber">
          <p>
            <strong>Skolem–Mahler–Lech theorem.</strong> Let u be a linear recurrence over a field of characteristic 0. Then the set {'{'}n : u(n) = 0{'}'} is the
            union of a finite set and finitely many arithmetic progressions {'{'}r + Lm : m ≥ 0{'}'}. If u is non-degenerate and not identically zero, the set is
            finite.
          </p>
          <p>
            Skolem’s proof (1934, for rational sequences), Mahler’s (1935) and Lech’s (1953) all use the same idea, Skolem’s p-adic method: on each residue class the
            sequence extends to an analytic function of a p-adic variable, and a nonzero analytic function has only finitely many zeros in a compact set. That
            argument is computed live in{' '}
            <Link href="/skolem-problem/the-p-adic-proof" className="text-module hover:underline">
              The p-adic Proof
            </Link>
            . It bounds how many zeros each class can hold, but not where they are, which is why the finite part cannot be computed. Terence Tao called it one of the
            simplest results he knew of whose proof gives no effective bound.
          </p>
          <p>
            The progressions themselves are effective: L and the vanishing classes can be computed, as the demo does. A uniform count of the finite part, depending
            only on the order, came much later (Schmidt, 1999; Evertse, Schlickewei and Schmidt, 2002); see{' '}
            <Link href="/skolem-problem/counting-zeros" className="text-module hover:underline">
              Counting Zeros
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Lech’s Example in Characteristic p"
          theme="amber"
          description={
            <p>
              Over a field where p·1 = 0 the theorem fails. In characteristic p, the order-3 recurrence u(n) = (1 + x)ⁿ − xⁿ − 1 vanishes exactly when n is a power of
              p, which Pascal’s triangle modulo p shows row by row.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <LechCharacteristicP />
        </ClientOnly>
        <DeepDive title="What goes wrong" accentColor="amber">
          <p>
            Lech gave this example in his 1953 paper. The roots 1 + x, x and 1 have no root-of-unity ratios in the field F<sub>p</sub>(x), so the sequence is non-degenerate,
            yet it has infinitely many zeros, at 1, p, p², …, and these do not contain an arithmetic progression. In characteristic p, (1 + x)<sup>p</sup> = 1 + x
            <sup>p</sup> (the “freshman’s dream”), and repeating it gives the zeros at every power of p.
          </p>
          <p>
            Harm Derksen showed in 2007 that in characteristic p the zero set is still structured: a finite union of arithmetic progressions and sets built from
            powers of p, and it can be computed. So the characteristic-p version of the problem is decidable, while over the rationals it remains open.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The zeros of a linear recurrence over the rationals are a finite set plus finitely many arithmetic progressions (Skolem, Mahler, Lech).</li>
          <li>Progressions come from degenerate recurrences, where two roots have a root of unity as ratio. That can be tested exactly, and the progressions found.</li>
          <li>A non-degenerate recurrence has finitely many zeros, and nobody knows in general how to find the last one. That is the open part.</li>
          <li>In characteristic p the theorem fails: Lech’s example vanishes at every power of p.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/the-p-adic-proof" className="text-module hover:underline">
            The p-adic Proof
          </Link>{' '}
          for why the theorem is true,{' '}
          <Link href="/skolem-problem/counting-zeros" className="text-module hover:underline">
            Counting Zeros
          </Link>{' '}
          for how large the finite set can be, and{' '}
          <Link href="/p-adic-numbers" className="text-module hover:underline">
            p-adic Numbers
          </Link>{' '}
          for the numbers in the proof.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
