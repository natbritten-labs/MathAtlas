import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PositivityChecker } from '@/components/SkolemProblem/Positivity/PositivityChecker';
import { OrderSixObstruction } from '@/components/SkolemProblem/Positivity/OrderSixObstruction';
import { SkolemToPositivity } from '@/components/SkolemProblem/Positivity/SkolemToPositivity';

export const metadata: Metadata = {
  title: 'Positivity | The Skolem Problem | MathAtlas',
  description:
    'Is u(n) ≥ 0 for every n? A live positivity checker, the order-6 sequence of Ouaknine and Worrell whose positivity hinges on an uncomputable Diophantine constant, and the reduction of the Skolem problem to positivity.',
};

export default function PositivityPage() {
  return (
    <SkolemProblemPageLayout slug="positivity">
      <PageHeader title="Positivity" theme="amber">
        <p>
          The Skolem problem asks whether a recurrence ever hits zero. Its sibling, the <strong>Positivity problem</strong>, asks whether it ever goes negative: is
          u(n) ≥ 0 for every n? The two are tied together. A Positivity algorithm would solve the Skolem problem, because an integer u(n) is nonzero exactly when
          u(n)² − 1 ≥ 0. Positivity is decidable up to order 5, by Joël Ouaknine and James Worrell (SODA 2014). At order 6 they found a wall of a different kind:
          an algorithm would compute Diophantine constants of particular transcendental numbers, constants that nobody knows how to compute.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Positivity Checker"
          theme="amber"
          description={
            <p>
              Choose a recurrence. When one positive root dominates, the checker computes a threshold beyond which every term is positive and checks the terms
              before it exactly. Otherwise it says which case it has met.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PositivityChecker />
        </ClientOnly>
        <DeepDive title="Dominant roots decide most cases" accentColor="amber">
          <p>
            Write the closed form u(n) = Σ Pᵢ(n)λᵢⁿ and look at the roots of largest modulus. If none of them is a positive real number, the sequence is negative
            infinitely often: Jason Bell and Stefan Gerhold proved this in 2007 (Israel J. Math. 157), and it disposes of every such configuration at once, including
            the order-5 case that blocks the Skolem problem. If a single positive real root ρ dominates, the sign of its coefficient wins eventually, from a
            threshold that can be computed as in{' '}
            <ModuleLink href="/skolem-problem/dominant-roots">
              Dominant Roots
            </ModuleLink>
            , and the terms below the threshold can be checked one by one.
          </p>
          <p>
            The hard case is a positive root ρ that shares its modulus with complex roots. Divided by ρⁿ, the sequence becomes c + 2|c₁|·cos(nθ + φ) plus a
            decaying remainder. If c &gt; 2|c₁| it is eventually positive; if c &lt; 2|c₁| the cosine dips too low infinitely often. When c = 2|c₁| exactly,
            everything depends on how closely nθ + φ can approach an odd multiple of π, and Baker’s theorem on linear forms in logarithms gives a lower bound that
            decides it: see{' '}
            <ModuleLink href="/diophantine-approximation/linear-forms-in-logarithms">
              Linear Forms in Logarithms
            </ModuleLink>
            . Ouaknine and Worrell’s SODA 2014 paper, “Positivity problems for low-order linear recurrence sequences” (arXiv:1307.2779), carries this through for
            every configuration up to order 5.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Order-Six Wall"
          theme="amber"
          description={
            <p>
              An integer recurrence of order 6 with characteristic roots 5, 3 + 4i and 3 − 4i, each repeated. Whether it ever goes negative depends on how close
              multiples of an angle come to whole turns. Scan it to ten million.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <OrderSixObstruction />
        </ClientOnly>
        <DeepDive title="Lagrange constants and why they block an algorithm" accentColor="amber">
          <p>
            With λ = 3 + 4i and θ = arg λ, the sequence u(n) = (n + c)(5ⁿ − Re λⁿ) + b·Im λⁿ is an integer recurrence of order 6 and u(n)/5ⁿ = (n + c)(1 − cos nθ) +
            b·sin nθ. The first term is never negative, and it is small only when nθ is close to a multiple of 2π, that is when n·θ/2π is close to an integer.
            Working it through exactly, u(n) &lt; 0 when (n + c)·tan(πδₙ) lies between 0 and −b, where δₙ is the signed distance from n·θ/2π to the nearest
            integer. So u is negative for some n precisely when n·‖n·θ/2π‖, measured from the right side, gets below roughly |b|/π.
          </p>
          <p>
            How small n·‖nt‖ can get is a classical measure of how well t can be approximated by fractions. The Lagrange constant L∞(t) is the infimum of the c
            with |t − p/q| &lt; c/q² for infinitely many fractions, and the approximation type L(t) the infimum of the c for which there is at least one. Ouaknine and
            Worrell took t = arg(p + qi)/2π for rationals with p² + q² = 1 and pq ≠ 0; such t are transcendental (here t = atan(1/2)/π). They proved that if
            Ultimate Positivity were decidable at order 6, L∞(t) would be computable for every such t, and if Positivity were decidable, L(t) would be. Nobody
            knows how to compute either constant for a single one of these numbers. It is not even known whether L∞(π) is 0.
          </p>
          <p>
            For simple recurrences, with no repeated roots, the picture is better: Ultimate Positivity is decidable at every order, and Positivity up to order 9
            (Ouaknine and Worrell, two papers at ICALP 2014, arXiv:1309.1914 and arXiv:1309.1550). A Lean proof of December 2026, checked by computer and not yet
            refereed, extends Positivity to every order for simple recurrences. It leaves out the shape above, so order 6 in general stays open. The repeated roots are what make order 6 hard.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Skolem Reduces to Positivity"
          theme="amber"
          description={
            <p>
              Square the sequence and subtract 1. The result is a recurrence of higher order, and it is non-negative exactly when the original never hits zero.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SkolemToPositivity />
        </ClientOnly>
        <DeepDive title="Why the reduction does not help in practice" accentColor="amber">
          <p>
            If u has characteristic roots λ₁, …, λ<sub>k</sub> then u(n)² is a combination of the products λᵢλⱼ, of which there are at most k(k + 1)/2, so u² satisfies a
            recurrence of that order, and w = u² − 1 one of order at most k(k + 1)/2 + 1. A Positivity algorithm at order 15 would therefore decide Skolem at order 5.
          </p>
          <p>
            Squaring makes things worse, though. A complex pair λ, λ̄ of u gives the roots λ², λ̄² and |λ|² of u², all of the same modulus, and |λ|² is positive and
            real. That is exactly the tie between a positive root and complex roots that the checker cannot handle and that Baker’s theorem handles only at low
            orders. The reduction shows Positivity is at least as hard as Skolem, not that it is a way in. No reduction in the other direction is known, and the
            Ultimate Positivity problem has no known reduction from Skolem at all.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Positivity asks whether u(n) ≥ 0 for every n. An algorithm for it would solve the Skolem problem, through u(n)² − 1 ≥ 0.</li>
          <li>With no positive dominant root a sequence is negative infinitely often (Bell and Gerhold); with one positive dominant root a threshold settles it.</li>
          <li>Positivity is decidable up to order 5 (Ouaknine and Worrell, SODA 2014), using Baker’s theorem for the tie between a positive and complex roots.</li>
          <li>
            At order 6, deciding Positivity would compute Lagrange-type constants of transcendental numbers such as atan(1/2)/π, which nobody can do.
          </li>
          <li>For simple recurrences Ultimate Positivity is decidable at every order and Positivity up to order 9, or at every order if the Lean proof of December 2026 stands.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/skolem-problem/dominant-roots">
            Dominant Roots
          </ModuleLink>{' '}
          for computable thresholds,{' '}
          <ModuleLink href="/skolem-problem/will-this-loop-terminate">
            Will This Loop Terminate?
          </ModuleLink>{' '}
          for where positivity questions come from in program verification, and{' '}
          <ModuleLink href="/diophantine-approximation/the-golden-ratio-is-hardest">
            The Golden Ratio Is Hardest
          </ModuleLink>{' '}
          for Lagrange constants in the Diophantine Approximation module.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
