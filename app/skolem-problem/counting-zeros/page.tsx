import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { RecordZeros } from '@/components/SkolemProblem/Counting/RecordZeros';
import { Order3Census } from '@/components/SkolemProblem/Counting/Order3Census';
import { ZeroBounds } from '@/components/SkolemProblem/Counting/ZeroBounds';

export const metadata: Metadata = {
  title: 'Counting Zeros | The Skolem Problem | MathAtlas',
  description:
    'How many zeros can a non-degenerate recurrence have? Berstel’s six zeros, proved complete live; a census of every small order-3 recurrence; and the bounds of Schmidt, Evertse–Schlickewei–Schmidt, Allen and Amoroso–Viada, which depend only on the order.',
};

export default function CountingZerosPage() {
  return (
    <SkolemProblemPageLayout slug="counting-zeros">
      <PageHeader title="Counting Zeros" theme="amber">
        <p>
          A non-degenerate recurrence has only finitely many zeros: that is the Skolem–Mahler–Lech theorem. How many can it have? Remarkably, there is a bound that
          depends on nothing but the order. The coefficients and starting values can be as large as you like, and the number of zeros still stays below a fixed
          number. That number is astronomically large, while the examples with the most zeros have six at order 3 (the most possible) and, in a construction of
          Bavencoffe and Bézivin, nine at order 4 and fourteen at order 5.
          A bound on how many zeros there are is also not the same as knowing where they are, and that gap is the Skolem problem.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Record Holders"
          theme="amber"
          description={
            <p>
              Berstel’s sequence u(n + 3) = 2u(n + 2) − 4u(n + 1) + 4u(n) has six zeros. Run it, and two record holders of higher order, forwards and backwards, and
              watch a p-adic certificate prove that the zeros found are all there are.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <RecordZeros />
        </ClientOnly>
        <DeepDive title="Ward, Berstel and Beukers" accentColor="amber">
          <p>
            Morgan Ward conjectured in 1957 that a non-degenerate order-3 recurrence has at most five zeros. Jean Berstel’s sequence, 0, 0, 1, 2, 0, −4, 0, 16, 16,
            …, with zeros at n = 0, 1, 4, 6, 13 and 52, refuted it (it is A007420 in the OEIS). Frits Beukers proved in 1991 (Compositio Math. 77) that six is the
            maximum for non-degenerate ternary recurrences of rational numbers, and that up to trivial transformations Berstel’s is the only sequence that reaches
            it. Trivial transformations move zeros around without creating or destroying any: they include shifting n, reading the sequence backwards, multiplying
            by a constant, and multiplying the n-th term by cⁿ.
          </p>
          <p>
            At orders 4 and 5 nothing comparable is known. Emmanuel Bavencoffe and Jean-Paul Bézivin (Monatsh. Math. 120, 1995) built a family with many zeros: the
            order-4 member has nine at n ≥ 0, the order-5 member fourteen. Whether these are the most possible is open.
          </p>
          <p>
            The certificate in the demo is the method of{' '}
            <Link href="/skolem-problem/the-p-adic-proof" className="text-module hover:underline">
              The p-adic Proof
            </Link>{' '}
            made into an algorithm, as in{' '}
            <Link href="/skolem-problem/skolem-meets-schanuel" className="text-module hover:underline">
              Skolem Meets Schanuel
            </Link>
            : it bounds the zeros in each residue class by Strassmann’s theorem and refines the classes until every bound matches the zeros found. For these three
            sequences it succeeds, so their zero sets are known exactly. The bound by itself never says where the zeros are.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Census of Order 3"
          theme="amber"
          description={
            <p>
              Run every order-3 recurrence with small coefficients and starting values, skip the degenerate ones with the exact test, and count the zeros of each.
              How often does six happen, and which sequences do it?
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <Order3Census />
        </ClientOnly>
        <DeepDive title="What the census shows, and what it cannot" accentColor="amber">
          <p>
            Most small recurrences have no zero or one zero, and each extra zero is rarer by a large factor. Five is rare, and six appears only for the
            coefficients 2, −4, 4:
            Berstel’s sequence itself, and the same sequence started at a different point, including points before u(0), where its terms are fractions with
            powers of 4 in the denominator. The sequence with coefficients 2, −2, 2 and starting values 0, 2, 1 also appears: it is Berstel’s sequence read
            backwards and multiplied by 2ⁿ, with zeros at 0, 7, 9, 12, 13 and a sixth at n = −39.
          </p>
          <p>
            A census like this is evidence, not proof. It checks finitely many sequences to a finite horizon. Beukers’ theorem is what says that nothing outside the
            box, and nothing beyond the horizon, can do better than six.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Bounds That Depend Only on the Order"
          theme="amber"
          description={
            <p>
              Four theorems bound the number of zeros of a non-degenerate recurrence of order t by a function of t alone. Compare them with the records, on a scale
              with as many logarithms as it takes.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <ZeroBounds />
        </ClientOnly>
        <DeepDive title="From the subspace theorem to a number" accentColor="amber">
          <p>
            Wolfgang Schmidt (Acta Math. 182, 1999) proved that a non-degenerate recurrence of order t has at most exp exp exp(3t log t) zeros: the count depends
            only on t. Jan-Hendrik Evertse, Hans Peter Schlickewei and Schmidt (Annals of Math. 155,
            2002) bounded the number of non-degenerate solutions of a unit equation by exp((6n)³ⁿ(r + 1)), which gives exp((6t)³ᵗ) for simple recurrences. Peter
            Allen (J. Number Theory 126, 2007) sharpened Schmidt’s argument, bringing the triple exponential down to exp exp exp(√(11t) log t), and Francesco Amoroso and Evelina Viada (Acta
            Arith. 147, 2011) saved a whole exponential: at most (8k<sup>a</sup>)<sup>8k<sup>6a</sup></sup> zeros when the characteristic polynomial has k distinct roots, each of multiplicity at
            most a.
          </p>
          <p>
            All of these rest on the quantitative subspace theorem, the explicit form of Schmidt’s subspace theorem that counts the exceptional subspaces even though
            it cannot locate them, combined with lower bounds for the heights of small solutions (Amoroso and Viada’s improvement is in that second part); see{' '}
            <Link href="/diophantine-approximation/the-subspace-theorem" className="text-module hover:underline">
              The Subspace Theorem
            </Link>
            . That is why the bounds are about how many zeros, never where. Turning a count into a location would need effective lower bounds for sums of several
            exponentials, which Baker’s theorem supplies only in the simplest cases, and that is where the Skolem problem stalls; see{' '}
            <Link href="/skolem-problem/the-order-five-wall" className="text-module hover:underline">
              The Order-Five Wall
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The number of zeros of a non-degenerate recurrence is bounded by a function of its order alone (Schmidt, 1999).</li>
          <li>The best general bounds are double exponential in the order; the best examples have 6, 9 and 14 zeros at orders 3, 4 and 5.</li>
          <li>At order 3 six is the exact maximum, and Berstel’s sequence is the only one to reach it, up to trivial transformations (Beukers, 1991).</li>
          <li>A census of small recurrences finds the same: every sequence with six zeros is Berstel’s, shifted or reversed.</li>
          <li>Counting zeros is not locating them: the bounds come from the subspace theorem, which is ineffective about where.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/zeros-in-progressions" className="text-module hover:underline">
            Zeros in Progressions
          </Link>{' '}
          for why the zeros are finite in the first place,{' '}
          <Link href="/skolem-problem/the-p-adic-proof" className="text-module hover:underline">
            The p-adic Proof
          </Link>{' '}
          for Strassmann’s counting argument, and{' '}
          <Link href="/diophantine-approximation/the-subspace-theorem" className="text-module hover:underline">
            The Subspace Theorem
          </Link>{' '}
          in the Diophantine Approximation module.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
