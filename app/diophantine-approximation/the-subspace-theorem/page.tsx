import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { SimultaneousApproximation } from '@/components/DiophantineApproximation/Subspace/SimultaneousApproximation';
import { LllStepper } from '@/components/DiophantineApproximation/Subspace/LllStepper';
import { SubspaceUses } from '@/components/DiophantineApproximation/Subspace/SubspaceUses';

export const metadata: Metadata = {
  title: 'The Subspace Theorem | Diophantine Approximation | MathAtlas',
  description:
    'Approximate √2 and √3 with one denominator against Dirichlet’s guarantee, find the best q by stepping through LLL lattice reduction, and solve S-unit equations and decimal approximations live: Schmidt’s higher-dimensional Roth and its uses.',
};

const LINK = 'text-module hover:underline';

export default function TheSubspaceTheoremPage() {
  return (
    <DiophantineApproximationPageLayout slug="the-subspace-theorem">
      <PageHeader title="The Subspace Theorem" theme="teal">
        <p>
          Roth’s theorem is about one number and one fraction. Wolfgang Schmidt’s subspace theorem (1972) is Roth’s theorem in any number of dimensions:
          several algebraic numbers approximated with one denominator, or several linear forms made small at once. It is the strongest general tool in
          Diophantine approximation, and the source of many finiteness theorems, from sums of prime powers to integer points on curves. Like Roth’s, it is
          ineffective: it says the exceptions are confined to finitely many subspaces without saying which.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="One Denominator, Several Numbers"
          theme="teal"
          description={
            <p>
              Look for a single q that brings q√2 and q√3 close to whole numbers at the same time. Every q up to Q is tried, and each new record is scaled by
              Dirichlet’s guarantee.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <SimultaneousApproximation />
        </ClientOnly>
        <DeepDive title="Dirichlet in n dimensions, and Schmidt’s answer" accentColor="teal">
          <p>
            Dirichlet’s pigeonhole argument works in any dimension. Split the unit cube [0, 1)ⁿ into Qⁿ small cubes of side 1/Q; among the Qⁿ + 1 points
            ({'{'}qα₁{'}'}, …, {'{'}qαₙ{'}'}) for q = 0, …, Qⁿ, two share a cube, and their difference q gives every ‖qαᵢ‖ &lt; 1/Q ≤ q<sup>−1/n</sup>. So any
            α₁, …, αₙ have infinitely many q with max‖qαᵢ‖ &lt; q<sup>−1/n</sup>. The same argument in one dimension is in{' '}
            <Link href="/diophantine-approximation/how-close-can-a-fraction-get" className={LINK}>
              How Close Can a Fraction Get?
            </Link>
          </p>
          <p>
            Schmidt proved in 1970 (Acta Mathematica 125) that for algebraic α₁, …, αₙ with 1, α₁, …, αₙ linearly independent over the rationals, the
            exponent 1/n cannot be improved: for every ε &gt; 0, max‖qαᵢ‖ &lt; q<sup>−1/n−ε</sup> has only finitely many solutions. For n = 1 this is Roth’s theorem.
            The dual statement, about small values of the linear form q₁α₁ + … + qₙαₙ − p, holds too.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Lattice Reduction"
          theme="teal"
          description={
            <p>
              Searching every q stops working past a million or so. The LLL algorithm finds good simultaneous approximations directly, by shortening the
              rows of a matrix. Step through it and compare its answer with the search.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <LllStepper />
        </ClientOnly>
        <DeepDive title="Why short vectors are good approximations" accentColor="teal">
          <p>
            Take the rows (1, Cα₁, …, Cαₙ), (0, C, 0, …, 0), …, (0, …, 0, C), with Cαᵢ rounded to whole numbers. An integer combination of them is
            (q, C(qα₁ − p₁), …, C(qαₙ − pₙ)) for integers q and pᵢ. It is short exactly when q is not too large and every qαᵢ is within about q/C of a
            whole number. The lattice has determinant Cⁿ, so Minkowski’s theorem promises a vector of length about C<sup>n/(n+1)</sup>: q near C<sup>n/(n+1)</sup> with
            every ‖qαᵢ‖ near C<sup>−1/(n+1)</sup>, which is Dirichlet’s exponent again.
          </p>
          <p>
            Arjen Lenstra, Hendrik Lenstra and László Lovász published their algorithm in 1982, to factor polynomials with rational coefficients. It runs in
            polynomial time and guarantees a vector within a factor 2<sup>(n−1)/2</sup> of the shortest. In Diophantine equations it does the decisive last step:
            Baker’s theory bounds the solutions by numbers like 10⁵⁰, and lattice reduction proves that no solution lies between, say, 10³ and that bound,
            leaving a search a computer can finish. See{' '}
            <Link href="/diophantine-approximation/thue-equations" className={LINK}>
              Thue Equations
            </Link>{' '}
            and{' '}
            <Link href="/diophantine-approximation/linear-forms-in-logarithms" className={LINK}>
              Linear Forms in Logarithms
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What It Proves"
          theme="teal"
          description={
            <p>
              Two consequences, computed. Sums a + b = c in numbers built from a few primes, which stop after finitely many; and decimal approximations to
              an algebraic number, which stop beating exponent 1 + ε.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <SubspaceUses />
        </ClientOnly>
        <DeepDive title="The theorem, its relatives and its uses" accentColor="teal">
          <p>
            <strong>The statement.</strong> Let L₁, …, Lₙ be linearly independent linear forms in n variables with algebraic coefficients, and ε &gt; 0.
            Schmidt’s subspace theorem (Annals of Mathematics 96, 1972) says that the integer vectors x with |L₁(x)·L₂(x)·…·Lₙ(x)| &lt; ‖x‖^(−ε) all lie in
            finitely many proper subspaces of ℚⁿ. With n = 2 and the forms x − αy and y it is Roth’s theorem. Hans Peter Schlickewei (1977) added p-adic
            absolute values, which contains Ridout’s theorem of 1957, the case shown in the decimal tab; see{' '}
            <Link href="/p-adic-numbers" className={LINK}>
              p-adic Numbers
            </Link>{' '}
            for those absolute values.
          </p>
          <p>
            <strong>Counting, not locating.</strong> Schmidt (1989), Evertse (1996) and Evertse and Schlickewei (2002) bounded the number of exceptional
            subspaces explicitly, in terms of n, ε and the degree of the coefficients only. Evertse, Schlickewei and Schmidt (Annals, 2002) used this to bound
            the number of non-degenerate solutions of x₁ + … + xₙ = 1 in any finitely generated multiplicative group, by a count that depends only on n and
            the rank of the group.
            None of these say how large the solutions are. The reason, the same as for Roth’s theorem, is laid out in{' '}
            <Link href="/diophantine-approximation/ineffectivity" className={LINK}>
              Ineffectivity
            </Link>
            , and an effective version, proved in Lean in December 2026 and not yet refereed, is described in{' '}
            <Link href="/diophantine-approximation/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
          <p>
            <strong>Integer points on curves.</strong> Carl Ludwig Siegel proved in 1929 that an affine algebraic curve has only finitely many integer
            points unless it has genus 0 and at most two points at infinity, with a proof that combined Thue–Siegel approximation with the Mordell–Weil
            theorem. Pietro Corvaja and Umberto Zannier (Comptes Rendus, 2002) found a new proof from the subspace theorem alone, by building functions on the
            curve whose values at integer points give small linear forms. Their method has since been applied to surfaces and higher-dimensional varieties.
          </p>
          <p>
            <strong>S-unit equations.</strong> For a + b = c the finiteness goes back to Kurt Mahler (1933), and Baker’s method later made it effective:
            Benjamin de Weger (1987) found all 63 solutions with primes 2, 3, 5 and 7, the list the demo recomputes. The abc conjecture would give much more,
            bounding c in terms of the primes of abc whatever they are; see the{' '}
            <Link href="/abc-conjecture" className={LINK}>
              abc Conjecture
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Dirichlet: any n numbers have infinitely many q with every ‖qαᵢ‖ &lt; q<sup>−1/n</sup>. Schmidt (1970): for independent algebraic numbers, 1/n is best possible.</li>
          <li>The subspace theorem (1972): integer points making a product of linear forms small lie in finitely many subspaces. Roth is the case n = 2.</li>
          <li>LLL lattice reduction finds simultaneous approximations without searching, and turns Baker’s bounds into complete solutions.</li>
          <li>Consequences include finiteness for S-unit equations, Ridout’s theorem and Siegel’s theorem on integer points, all ineffective in general by the published proofs.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/thue-siegel-roth" className={LINK}>
            Thue, Siegel and Roth
          </Link>{' '}
          for the one-dimensional case,{' '}
          <Link href="/diophantine-approximation/littlewoods-conjecture" className={LINK}>
            Littlewood’s Conjecture
          </Link>{' '}
          for two numbers with one denominator and no algebra to help, and the abc Conjecture module for S-unit sums.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
