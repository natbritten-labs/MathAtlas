import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ContinuousZeros } from '@/components/SkolemProblem/Cousins/ContinuousZeros';
import { SamplingDemo } from '@/components/SkolemProblem/Cousins/SamplingDemo';
import { MarkovReach } from '@/components/SkolemProblem/Cousins/MarkovReach';

export const metadata: Metadata = {
  title: 'The Continuous Problem and Other Cousins | The Skolem Problem | MathAtlas',
  description:
    'Zeros of exponential polynomials in continuous time, where a touch and a near miss look the same; sampling a continuous system at whole-number times; and whether a Markov chain’s probability ever hits an exact value, a question as hard as Skolem.',
};

const LINK = 'text-module hover:underline';

export default function ContinuousAndOtherCousinsPage() {
  return (
    <SkolemProblemPageLayout slug="continuous-and-other-cousins">
      <PageHeader title="The Continuous Problem and Other Cousins" theme="amber">
        <p>
          The Skolem problem has relatives wherever something evolves linearly. A system of linear differential equations with integer coefficients evolves in
          continuous time, and asking whether one coordinate ever vanishes is the continuous Skolem problem. A Markov chain evolves by a fixed matrix of
          probabilities, and asking whether the chance of being in a state ever equals a given number is a Skolem problem in disguise. Some of these cousins
          are better understood than the original, and some are exactly as hard.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Zeros in Continuous Time"
          theme="amber"
          description={
            <p>
              Choose a linear differential equation and initial values. Its solution is a sum of terms P(t)·e<sup>λt</sup>. Sign changes prove zeros; the circled places
              are where the curve comes near 0 without crossing, and sampling cannot tell whether it touches.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <ContinuousZeros />
        </ClientOnly>
        <DeepDive title="What is known about the continuous problem" accentColor="amber">
          <p>
            A function f(t) = Σ Pᵢ(t)·e<sup>λᵢt</sup>, with the λᵢ the roots of an integer polynomial, is an <em>exponential polynomial</em>, and every solution of a linear
            differential equation with constant integer coefficients is one; see{' '}
            <Link href="/diff-equations/second-order" className={LINK}>
              Second-Order Equations and Oscillators
            </Link>{' '}
            for the order-2 case. The continuous Skolem problem asks whether f has a zero for t ≥ 0. The name continuous Skolem–Pisot problem was used by Bell,
            Delvenne, Jungers and Blondel (Theoretical Computer Science, 2010).
          </p>
          <p>
            Chonev, Ouaknine and Worrell (ICALP 2016) showed that the bounded version, a zero in a given interval [0, T], is decidable assuming Schanuel’s
            conjecture. The conjecture is needed for exactly the tangential case in the demo: when f comes very close to 0 at some point, deciding whether it
            touches requires knowing that a certain combination of exponentials and logarithms is not exactly zero. In “On the zeros of exponential
            polynomials” (J. ACM, 2023) they decided the zero problem for order at most 8, again assuming Schanuel’s conjecture, and at those orders decided
            unconditionally whether there are infinitely many zeros. At order 9, deciding even that would compute the Lagrange constants of real algebraic
            numbers, which nobody knows how to do. Schanuel’s conjecture has had a Lean proof since December 2026, checked by computer and not yet refereed; if it stands,
            the results that assume it become unconditional. In unbounded time the general problem is open. The function 2 − cos t − cos √2t in the demo shows why: its near misses come
            from how well √2 is approximated by fractions, the subject of{' '}
            <Link href="/diophantine-approximation" className={LINK}>
              Diophantine Approximation
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sampling at Whole-Number Times"
          theme="amber"
          description={
            <p>
              Read the continuous solution only at t = 0, h, 2h, …. The samples form a linear recurrence with roots e<sup>λh</sup>. Change h and see which zeros of the
              curve the samples notice.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SamplingDemo />
        </ClientOnly>
        <DeepDive title="Discrete and continuous" accentColor="amber">
          <p>
            Sampling turns P(t)·e<sup>λt</sup> into P(nh)·(e<sup>λh</sup>)ⁿ, so u(n) = f(nh) is a linear recurrence whose characteristic roots are e<sup>λh</sup>. The two problems are
            nonetheless different. The coefficients of the sampled recurrence are symmetric functions of the e<sup>λh</sup>, which are transcendental for nonzero
            algebraic λh (Lindemann–Weierstrass), so the sampled sequence is not an integer recurrence. And a zero of f between two samples leaves no trace
            unless the samples change sign, while a zero of the samples needs f(nh) to be exactly 0 at a sample point.
          </p>
          <p>
            The techniques differ too. The p-adic methods behind the discrete theory have no continuous counterpart; the continuous results use real analysis,
            o-minimality and transcendence theory instead. A dominant real root settles both versions in the same way: from some point on, nothing can cancel it.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Markov Chains and Exact Probabilities"
          theme="amber"
          description={
            <p>
              Start in state A and step through a chain with rational transition probabilities. Does the probability of being in the target state ever equal the
              target value exactly? Each probability is computed as an exact fraction.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <MarkovReach />
        </ClientOnly>
        <DeepDive title="Why this is the Skolem problem" accentColor="amber">
          <p>
            With transition matrix M, the probability of being in state t after n steps from s is the (s, t) entry of Mⁿ. If d is a common denominator of the
            entries, dM has integer entries, so v(n) = dⁿ·P(n) is an integer sequence satisfying the recurrence given by the characteristic polynomial of dM
            (Cayley–Hamilton). Then P(n) = a/b exactly when b·v(n) − a·dⁿ = 0, an integer recurrence of at most one more order. So deciding Skolem would decide
            these questions. See{' '}
            <Link href="/probability/markov-chains" className={LINK}>
              Markov Chains
            </Link>{' '}
            for the chains themselves.
          </p>
          <p>
            Akshay, Antonopoulos, Ouaknine and Worrell (Information Processing Letters, 2015) proved the reverse: given any integer recurrence they build a
            Markov chain, a state and a rational value such that the probability hits the value exactly when the recurrence has a zero. So Markov chain
            reachability of this kind is exactly as hard as Skolem, and the inequality version (does the probability ever drop below a value?) is as hard as
            positivity. Questions of this shape come up when Markov chains are model-checked as transformers of probability distributions, and for them the
            only complete algorithm is the one that follows from the Lean proof of the Skolem problem of December 2026, not yet refereed and far too slow to run.
          </p>
          <p>
            The cousins go further back than computers. Pólya proved in 1921 (J. reine angew. Math. 151) that if every coefficient of a rational power series has
            its prime factors in a fixed finite set, the coefficients are eventually an interleaving of geometric progressions: an early theorem about which
            values a linear recurrence can take.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Solutions of linear ODEs with integer coefficients are exponential polynomials. Whether one vanishes is the continuous Skolem problem.</li>
          <li>A sign change proves a zero; a touch looks like a near miss. Bounded time is decidable assuming Schanuel’s conjecture (2016), which has a Lean proof not yet refereed; unbounded time is open.</li>
          <li>Sampling at times nh gives a recurrence with roots e<sup>λh</sup>, but with transcendental coefficients, so the problems do not reduce to each other directly.</li>
          <li>
            Whether a Markov chain’s probability ever equals a given value is a Skolem instance, and every Skolem instance arises this way (Akshay, Antonopoulos,
            Ouaknine and Worrell, 2015).
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/matrix-powers-and-orbits" className={LINK}>
            Matrix Powers and Orbits
          </Link>{' '}
          for the discrete matrix version,{' '}
          <Link href="/skolem-problem/positivity" className={LINK}>
            Positivity
          </Link>{' '}
          for the inequality version,{' '}
          <ModuleLink href="/schanuels-conjecture/deciding-real-exponentials">Deciding Real Exponentials</ModuleLink> for more that Schanuel’s conjecture would
          decide, and{' '}
          <Link href="/linear-algebra/markov-and-pagerank" className={LINK}>
            Markov Chains and PageRank
          </Link>{' '}
          for stationary distributions.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
