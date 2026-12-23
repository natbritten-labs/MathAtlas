import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { RunTheRecurrence } from '@/components/SkolemProblem/Search/RunTheRecurrence';
import { MillionTermSearch } from '@/components/SkolemProblem/Search/MillionTermSearch';
import { ResiduesModM } from '@/components/SkolemProblem/Search/ResiduesModM';

export const metadata: Metadata = {
  title: 'Does It Ever Hit Zero? | The Skolem Problem | MathAtlas',
  description:
    'Build an integer linear recurrence, run it in exact arithmetic and search millions of terms for a zero. A search proves there is no zero up to n but never that there is none at all: the Skolem problem.',
};

export default function DoesItEverHitZeroPage() {
  return (
    <SkolemProblemPageLayout slug="does-it-ever-hit-zero">
      <PageHeader title="Does It Ever Hit Zero?" theme="amber">
        <p>
          Take three whole numbers, 0, 0 and 1, and keep adding new ones by a fixed rule: each new term is twice the last, minus four times the one before, plus four
          times the one before that. In symbols, u(n + 3) = 2u(n + 2) − 4u(n + 1) + 4u(n). The terms are 0, 0, 1, 2, 0, −4, 0, 16, 16, −32, … and they swing
          between positive and negative, growing as they go. Does a term ever equal zero again? For this sequence, Berstel’s, the answer is known: the last zero
          is u(52). For the general question, asked of any such rule with integer coefficients and starting values, the published methods give the answer only
          when the rule looks back at most four terms. That question is the <strong>Skolem problem</strong>.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Run a Recurrence"
          theme="amber"
          description={
            <p>
              Choose an order (how many earlier terms the rule looks back at), the coefficients and the starting values, and run it in exact arithmetic. Zeros sit on
              the axis in rose.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <RunTheRecurrence />
        </ClientOnly>
        <DeepDive title="Linear recurrences and the question" accentColor="amber">
          <p>
            A <em>linear recurrence of order k</em> with integer coefficients a₁, …, a<sub>k</sub> is a rule u(n + k) = a₁u(n + k − 1) + a₂u(n + k − 2) + … + a<sub>k</sub>u(n). Given
            integer starting values u(0), …, u(k − 1), it produces an integer sequence. Fibonacci is order 2: u(n + 2) = u(n + 1) + u(n). Such sequences are also
            called linear recurrence sequences, and they are among the simplest infinite objects in mathematics: the rule and k starting values describe the whole
            sequence.
          </p>
          <p>
            The Skolem problem asks for an algorithm that takes the coefficients and starting values and decides whether some term is zero. It is named after
            Thoralf Skolem, whose 1934 theorem describes what the zeros look like (see{' '}
            <ModuleLink href="/skolem-problem/zeros-in-progressions">
              Zeros in Progressions
            </ModuleLink>
            ). The problem is decidable for order at most 4, a result proved independently by Maurice Mignotte, Tarlok Shorey and Robert Tijdeman (1984) and by
            Nikolai Vereshchagin (1985); see{' '}
            <ModuleLink href="/skolem-problem/orders-up-to-four">
              Orders Up to Four
            </ModuleLink>
            . No published method reaches order 5, even for integer sequences. In December 2026 a Lean proof covered every order, and an independent check confirmed
            that Lean accepts it; it is not yet refereed. See{' '}
            <ModuleLink href="/skolem-problem/where-it-stands">
              Where It Stands
            </ModuleLink>
            .
          </p>
          <p>
            Terence Tao, writing about it on his blog on 25 May 2007, put it this way: “It is faintly outrageous that this problem is still open; it is saying that we
            do not know how to decide the halting problem even for ‘linear’ automata!” For the halting problem itself, which no algorithm can decide, see{' '}
            <ModuleLink href="/computational-complexity">
              Computational Complexity
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Search Ten Million Terms"
          theme="amber"
          description={
            <p>
              Exact arithmetic gives out after a few thousand terms, because the numbers get too long. Working modulo four large primes, the search runs on to ten
              million, and every term it passes is proved nonzero or found to be zero.
            </p>
          }
        />
        <ClientOnly minHeight={460}>
          <MillionTermSearch />
        </ClientOnly>
        <DeepDive title="Why a search can only ever say “not yet”" accentColor="amber">
          <p>
            If u(n) is not divisible by some prime p, it is not zero, so tracking the terms modulo a few primes proves the absence of zeros cheaply. A zero, on the
            other hand, is divisible by every prime, so a term that vanishes modulo all four primes is only a candidate, which exact arithmetic then confirms.
          </p>
          <p>
            Either way the search answers questions about the terms it has reached. If the sequence has a zero, a search finds it eventually; if it has none, the
            search runs forever. In the language of computability the set of recurrences with a zero is <em>semi-decidable</em>, and the Skolem problem asks whether
            it is decidable: whether there is also a procedure that halts and says “no zero” when that is the truth. For that the search would need to know when to
            stop, a bound B with the property that if there is a zero at all, there is one below B. For orders up to 4 such a bound is known. From order 5 the only one
            comes from the Lean proof of December 2026, not yet refereed, and it is far too large for any search to reach.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Proof From One Modulus"
          theme="amber"
          description={
            <p>
              Modulo any m, the sequence repeats. When 0 never appears among the residues, no term is divisible by m, so no term is zero. The Lucas numbers are never
              divisible by 5.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ResiduesModM />
        </ClientOnly>
        <DeepDive title="Local obstructions" accentColor="amber">
          <p>
            Modulo m there are only finitely many possible states (k consecutive residues), so the sequence of residues is eventually periodic, and checking one full
            cycle is a finite computation. If 0 does not occur, that computation is a complete proof that the sequence has no zeros. For the Fibonacci numbers the
            period modulo m is the Pisano period: 60 modulo 10, 20 modulo 5.
          </p>
          <p>
            Such a proof does not always exist. A sequence with a zero has 0 among its residues for every m. A sequence without zeros might still have residues hitting
            0 modulo every m, the terms being divisible by every m at different places. Skolem conjectured in 1937 that this cannot happen for simple
            sequences (no repeated characteristic roots): if there is no zero at any integer n, negative ones included, some modulus coprime to the last
            coefficient proves it. Repeated roots really are an exception: (2n + 1)·2ⁿ is never zero, yet no such modulus works. The conjecture, now called the exponential local–global principle, is one of the two hypotheses
            behind the algorithm in{' '}
            <ModuleLink href="/skolem-problem/skolem-meets-schanuel">
              Skolem Meets Schanuel
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>An integer linear recurrence is fixed by its coefficients and starting values. The Skolem problem asks whether some term is zero.</li>
          <li>A search finds a zero if there is one, and can prove there is no zero up to any n, but it cannot prove there is no zero at all.</li>
          <li>Deciding the problem means finding a bound on where the first zero can be. Such bounds are known for order at most 4 and unknown from order 5.</li>
          <li>Sometimes a single modulus proves there are no zeros. Skolem conjectured that one always exists for non-degenerate sequences without zeros.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/skolem-problem/linear-recurrences">
            Linear Recurrences
          </ModuleLink>{' '}
          for the closed form behind the swings,{' '}
          <ModuleLink href="/skolem-problem/counting-zeros">
            Counting Zeros
          </ModuleLink>{' '}
          for why Berstel’s sequence stops at six zeros, and{' '}
          <ModuleLink href="/number-theory">
            Number Theory
          </ModuleLink>{' '}
          for the Fibonacci numbers.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
