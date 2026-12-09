import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { HyperplaneHits } from '@/components/SkolemProblem/MatrixOrbits/HyperplaneHits';
import { OrbitProblem } from '@/components/SkolemProblem/MatrixOrbits/OrbitProblem';
import { Mortality } from '@/components/SkolemProblem/MatrixOrbits/Mortality';

export const metadata: Metadata = {
  title: 'Matrix Powers and Orbits | The Skolem Problem | MathAtlas',
  description:
    'The Skolem problem as a question about matrix powers: does the orbit of a vector ever land on a hyperplane? The orbit problem of Kannan and Lipton, which is decidable, and matrix mortality, which is not.',
};

export default function MatrixPowersAndOrbitsPage() {
  return (
    <SkolemProblemPageLayout slug="matrix-powers-and-orbits">
      <PageHeader title="Matrix Powers and Orbits" theme="amber">
        <p>
          Every linear recurrence is a matrix in disguise. Put k consecutive terms in a vector and one step of the recurrence becomes multiplication by the
          companion matrix, so u(n) = c·Mⁿv for a fixed row c and column v. Conversely, by the Cayley–Hamilton theorem, c·Mⁿv satisfies a recurrence of order at
          most the size of M. The Skolem problem is therefore a question about orbits: does the sequence v, Mv, M²v, … ever land on the hyperplane c·x = 0? Change
          the target and the problem changes character. Hitting a single point is decidable in polynomial time. Hitting zero with a product of several matrices
          is undecidable.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Hitting a Hyperplane"
          theme="amber"
          description={
            <p>
              Follow the orbit of v under M and watch it cross the plane c·x = 0. Every crossing at a lattice point is a zero of the recurrence c·Mⁿv.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <HyperplaneHits />
        </ClientOnly>
        <DeepDive title="Recurrences and matrices are the same thing" accentColor="amber">
          <p>
            For u(n + k) = a₁u(n + k − 1) + ⋯ + a<sub>k</sub> u(n), take v = (u(0), …, u(k − 1)), let M shift the vector up and put the recurrence in the last row, and let
            c pick out the first coordinate. Then u(n) = c·Mⁿv. In the other direction, if χ(x) = x<sup>d</sup> − b₁x<sup>d−1</sup> − ⋯ − b<sub>d</sub> is the characteristic polynomial of a d
            × d matrix M, Cayley–Hamilton gives M<sup>d</sup> = b₁M<sup>d−1</sup> + ⋯ + b<sub>d</sub> I, and multiplying by c on the left and Mⁿv on the right shows that c·Mⁿv obeys the
            recurrence with coefficients b₁, …, b<sub>d</sub>. The demo computes that recurrence for whatever matrix you type and hands it to the p-adic certificate of{' '}
            <Link href="/skolem-problem/the-p-adic-proof" className="text-module hover:underline">
              The p-adic Proof
            </Link>
            .
          </p>
          <p>
            So deciding whether an orbit meets a hyperplane is exactly the Skolem problem, open in general and decidable for integer matrices up to 4 × 4 (Mignotte,
            Shorey and Tijdeman, and independently Vereshchagin, 1984–85). The eigenvalues of M are the characteristic roots of the sequence, which is why the
            pictures here look like the ones in{' '}
            <Link href="/linear-algebra/eigenvectors" className="text-module hover:underline">
              Eigenvectors
            </Link>
            : an orbit stretches along the dominant eigenvector and spirals in the planes of complex pairs.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Orbit Problem"
          theme="amber"
          description={
            <p>
              Given M, x and y with rational entries, is y = Mⁿx for some n? Pick a target on the orbit, or nudge it off by one, and see which argument settles
              it.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <OrbitProblem />
        </ClientOnly>
        <DeepDive title="Why a point is easier than a hyperplane" accentColor="amber">
          <p>
            Ravindran Kannan and Richard Lipton proved in 1980 that the orbit problem is decidable, and in polynomial time (STOC 1980; J. ACM 33(4), 1986). The key
            is that a point gives d equations where a hyperplane gives one. If w is a left eigenvector with w·M = λw, then w·Mⁿx = λⁿ(w·x), so y = Mⁿx forces λⁿ =
            (w·y)/(w·x). When |λ| ≠ 1 that equation has at most one solution, found by comparing sizes; that is the eigenvalue argument in the demo. When every
            eigenvalue is a root of unity, M is periodic up to a nilpotent part and the question becomes a polynomial equation in n with explicitly bounded roots.
            The demo uses both.
          </p>
          <p>
            The hard case, eigenvalues on the unit circle that are not roots of unity, Kannan and Lipton handle with algebraic number theory: an equation λⁿ = μ between
            algebraic numbers has at most one solution n unless λ is a root of unity, and that solution can be bounded and found. A hyperplane gives only one
            equation, a sum of several such powers set to zero, and no argument like that is known for it. Kannan and Lipton already noted
            that the hyperplane version is the Skolem problem. Chonev, Ouaknine and Worrell extended the method to targets that are subspaces of dimension at most
            3 (J. ACM 63(3), 2016). Dimension 4 is where the open cases begin: a hyperplane in five dimensions is a four-dimensional target, and hitting it is
            Skolem at order 5.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Matrix Mortality"
          theme="amber"
          description={
            <p>
              Allow products of several matrices in any order. Is some product the zero matrix? Search the words by length and count the distinct products.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <Mortality />
        </ClientOnly>
        <DeepDive title="One matrix is easy, two can be undecidable" accentColor="amber">
          <p>
            For a single matrix the question is trivial: some power is zero exactly when M is nilpotent, and then M<sup>d</sup> = 0. With a set of matrices the products
            branch, and Mike Paterson showed in 1970 that mortality is undecidable for 3 × 3 integer matrices, by encoding Post’s correspondence problem in
            products of matrices. The undecidability means no search, however clever, can tell every immortal set apart from one whose zero product is just very
            long: compare the “Immortal, but the search cannot tell” set, which this search cannot classify.
          </p>
          <p>
            The best known thresholds came together in 2014: mortality is undecidable for sets of six 3 × 3 integer matrices, and for two matrices of size 15 × 15
            (Cassaigne, Halava, Harju and Nicolas, arXiv:1404.0644); Turlough Neary independently reached six 3 × 3 matrices (STACS 2015). For 2 × 2 integer
            matrices it was long open. A preprint of 4 November 2026 by Thanin Quartz, Ivan Shevchenko, Hans De Sterck and Jun Liu (arXiv:2611.06562) claims
            undecidability for sets of 5,799 integer 2 × 2 matrices, with the reduction checked in Lean; it has not yet been refereed. Some cases are easy: if every matrix is invertible no product can be zero, which is the determinant argument in the demo,
            and a set that generates a finite semigroup can be searched to the end. The logic behind encodings like Paterson’s, where a mechanical question is shown
            to have no algorithm, is the theme of{' '}
            <Link href="/logic/incompleteness" className="text-module hover:underline">
              Incompleteness
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>u(n) = c·Mⁿv: every linear recurrence is a matrix power, and by Cayley–Hamilton every c·Mⁿv is a linear recurrence.</li>
          <li>The Skolem problem asks whether the orbit of v ever meets the hyperplane c·x = 0.</li>
          <li>
            Reaching a point instead is decidable in polynomial time (Kannan and Lipton, 1980), because eigenvectors turn it into equations λⁿ = constant.
          </li>
          <li>Targets of dimension up to 3 are decidable (Chonev, Ouaknine and Worrell, 2016); dimension 4 already contains Skolem at order 5, which is open.</li>
          <li>With several matrices, asking whether a product is zero is undecidable (Paterson, 1970); a November 2026 preprint claims the same for 2 × 2 matrices.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/linear-algebra/eigenvectors" className="text-module hover:underline">
            Eigenvectors
          </Link>{' '}
          in Linear Algebra,{' '}
          <Link href="/skolem-problem/will-this-loop-terminate" className="text-module hover:underline">
            Will This Loop Terminate?
          </Link>{' '}
          for orbits as program runs, and{' '}
          <Link href="/computational-complexity/reductions" className="text-module hover:underline">
            Reductions
          </Link>{' '}
          for the technique behind Paterson’s proof.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
