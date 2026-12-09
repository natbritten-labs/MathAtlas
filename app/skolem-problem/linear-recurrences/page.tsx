import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { RootsAndClosedForm } from '@/components/SkolemProblem/Recurrences/RootsAndClosedForm';
import { CompanionPowers } from '@/components/SkolemProblem/Recurrences/CompanionPowers';
import { GuessTheRule } from '@/components/SkolemProblem/Recurrences/GuessTheRule';

export const metadata: Metadata = {
  title: 'Linear Recurrences | The Skolem Problem | MathAtlas',
  description:
    'The characteristic polynomial of a linear recurrence, its roots in the complex plane, the closed form that generalises Binet’s formula, companion matrix powers by repeated squaring, and rational generating functions found by Berlekamp–Massey.',
};

export default function LinearRecurrencesPage() {
  return (
    <SkolemProblemPageLayout slug="linear-recurrences">
      <PageHeader title="Linear Recurrences" theme="amber">
        <p>
          The rule u(n + k) = a₁u(n + k − 1) + … + a<sub>k</sub>u(n) looks like a recipe for computing terms one at a time, but it hides a formula. Try u(n) = λⁿ: it fits the
          rule exactly when λ<sup>k</sup> = a₁λ<sup>k−1</sup> + … + a<sub>k</sub>, that is, when λ is a root of the <strong>characteristic polynomial</strong> x<sup>k</sup> −
          a₁x<sup>k−1</sup> − … − a<sub>k</sub>. Every solution is a combination of these powers (with polynomial factors when a root is repeated), so the whole sequence is
          governed by a handful of complex numbers. Whether it can hit zero comes down to how those powers can cancel.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Roots and the Closed Form"
          theme="amber"
          description={
            <p>
              The characteristic roots in the complex plane, and the closed form u(n) = Σ Pᵢ(n)λᵢⁿ they produce. For Fibonacci it is Binet’s formula. Compare it with
              the exact terms.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <RootsAndClosedForm />
        </ClientOnly>
        <DeepDive title="Exponential polynomials" accentColor="amber">
          <p>
            If the characteristic polynomial has distinct roots λ₁, …, λ<sub>s</sub> with multiplicities m₁, …, m<sub>s</sub> (and a<sub>k</sub> ≠ 0, so no root is 0), every solution of the
            recurrence has the form u(n) = P₁(n)λ₁ⁿ + … + P<sub>s</sub>(n)λ<sub>s</sub>ⁿ with deg Pᵢ &lt; mᵢ. Expressions of this shape are called exponential polynomials. The k
            coefficients of the Pᵢ are fixed by the k starting values, by solving a Vandermonde system (a confluent one when roots repeat). A recurrence whose roots
            are all simple is called <em>simple</em>; many theorems are proved only for simple recurrences.
          </p>
          <p>
            For Fibonacci the roots are φ = (1 + √5)/2 and ψ = (1 − √5)/2, and u(n) = (φⁿ − ψⁿ)/√5. This was known to de Moivre and Daniel Bernoulli in the 1720s
            and is named after Jacques Binet, who published it in 1843. The coefficients and roots of an integer recurrence are algebraic numbers, so questions about
            zeros become questions about when sums of powers of algebraic numbers vanish. That is where number theory enters: see{' '}
            <Link href="/skolem-problem/zeros-in-progressions" className="text-module hover:underline">
              Zeros in Progressions
            </Link>{' '}
            and{' '}
            <Link href="/skolem-problem/dominant-roots" className="text-module hover:underline">
              Dominant Roots
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Companion Matrix Powers"
          theme="amber"
          description={
            <p>
              Stack k consecutive terms into a vector. One step of the recurrence is multiplication by the companion matrix M, so u(n) is read off from Mⁿ, which
              repeated squaring computes in about 2·log₂ n products.
            </p>
          }
        />
        <ClientOnly minHeight={420}>
          <CompanionPowers />
        </ClientOnly>
        <DeepDive title="Matrices and recurrences are the same thing" accentColor="amber">
          <p>
            The companion matrix has 1s just above the diagonal and the coefficients a<sub>k</sub>, …, a₁ in its last row. Its characteristic polynomial is the characteristic
            polynomial of the recurrence, so its eigenvalues are the roots λᵢ. Conversely, for any square integer matrix A and integer vectors b and c, the numbers
            u(n) = cᵀAⁿb satisfy a linear recurrence whose characteristic polynomial is that of A, by the Cayley–Hamilton theorem. So the Skolem problem can be
            restated: does the orbit Aⁿb ever land on the hyperplane cᵀx = 0? See{' '}
            <Link href="/skolem-problem/matrix-powers-and-orbits" className="text-module hover:underline">
              Matrix Powers and Orbits
            </Link>
            , and for eigenvalues and matrix powers in general,{' '}
            <Link href="/linear-algebra" className="text-module hover:underline">
              Linear Algebra
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Guess the Rule"
          theme="amber"
          description={
            <p>
              Paste the first terms of a sequence. The Berlekamp–Massey algorithm finds the shortest linear recurrence they satisfy, and with it the rational
              generating function.
            </p>
          }
        />
        <ClientOnly minHeight={420}>
          <GuessTheRule />
        </ClientOnly>
        <DeepDive title="Generating functions" accentColor="amber">
          <p>
            A sequence satisfies a linear recurrence with constant coefficients exactly when its generating function Σ u(n)xⁿ is a rational function N(x)/Q(x) with
            deg N &lt; deg Q. The denominator is Q(x) = 1 − a₁x − … − a<sub>k</sub>x<sup>k</sup>, the characteristic polynomial with its coefficients reversed, and partial
            fractions turn N/Q back into the closed form. For integer sequences Fatou’s lemma (1906) says the recurrence can be taken with integer coefficients.
          </p>
          <p>
            Elwyn Berlekamp’s algorithm for decoding BCH codes (1968), recast by James Massey (1969) as finding the shortest linear feedback shift register for a
            sequence, solves the reverse problem. It works over any field; here it runs over the rationals in exact arithmetic.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The roots of the characteristic polynomial govern a recurrence: u(n) is a sum of polynomials times powers of the roots.</li>
          <li>Repeated roots bring polynomial factors such as n·λⁿ. Splitting the polynomial exactly into square-free factors finds them without numerical trouble.</li>
          <li>The companion matrix turns the recurrence into matrix powers, so any single term can be computed quickly by repeated squaring.</li>
          <li>Recurrences correspond to rational generating functions, and the shortest recurrence behind a list of terms can be found exactly.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/does-it-ever-hit-zero" className="text-module hover:underline">
            Does It Ever Hit Zero?
          </Link>{' '}
          for the question itself,{' '}
          <Link href="/skolem-problem/dominant-roots" className="text-module hover:underline">
            Dominant Roots
          </Link>{' '}
          for what the largest root decides, and{' '}
          <Link href="/linear-algebra" className="text-module hover:underline">
            Linear Algebra
          </Link>{' '}
          for eigenvalues.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
