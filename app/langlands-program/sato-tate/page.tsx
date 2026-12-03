import React from 'react';
import type { Metadata } from 'next';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SemicircleFills } from '@/components/Langlands/SatoTate/SemicircleFills';
import { ShadowOfASphere } from '@/components/Langlands/SatoTate/ShadowOfASphere';
import { SymmetricPowers } from '@/components/Langlands/SatoTate/SymmetricPowers';

export const metadata: Metadata = {
  title: 'The Sato–Tate Law | The Langlands Program | MathAtlas',
  description:
    'Count the points of an elliptic curve modulo thousands of primes and watch the results pile up into a semicircle. See why that shape is the shadow of a sphere of matrices, and how symmetric powers turned the question into one about automorphic forms.',
};

export default function SatoTatePage() {
  return (
    <LanglandsPageLayout slug="sato-tate">
      <PageHeader title="The Sato–Tate Law" theme="violet">
        <p>
          Hasse’s bound says that a<sub>p</sub>, the error in the point count of an elliptic curve modulo p, lies
          between −2√p and 2√p. Divide by 2√p and every prime gives a number between −1 and 1. Those numbers look
          random, but their randomness has a precise shape, a semicircle, and proving it took the machinery of the
          Langlands program.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Semicircle Fills In"
          theme="violet"
          description={
            <p>
              Press Play and watch one ball per prime drop into the histogram. Then compare 11a with 37a, and switch
              to a CM curve such as 32a to see the law break.
            </p>
          }
        />
        <SemicircleFills />
        <DeepDive title="The Conjecture of Sato and Tate, and Its Proof" accentColor="violet">
          <p>
            For a prime p where the curve E has good reduction, write a<sub>p</sub> = p + 1 − N<sub>p</sub>, with N
            <sub>p</sub> the number of points modulo p, and put x<sub>p</sub> = a<sub>p</sub>/2√p = cos θ<sub>p</sub>{' '}
            with θ<sub>p</sub> between 0 and π. The <em>Sato–Tate law</em> says that, for a curve without complex
            multiplication, the proportion of primes with x<sub>p</sub> in an interval tends to the area above that
            interval under the curve (2/π)√(1 − x²). In terms of the angle, the density is (2/π) sin² θ.
          </p>
          <p>
            Mikio Sato, from computer experiments, and John Tate, from theoretical considerations, arrived at this
            independently around 1963. It is now a theorem for every elliptic curve over the rational numbers without
            complex multiplication. Clozel, Harris, Shepherd-Barron and Taylor proved it in 2008 for curves whose
            j-invariant is not an integer, and Barnet-Lamb, Geraghty, Harris and Taylor removed that condition in
            2011.
          </p>
          <p>
            Curves with complex multiplication (CM) have extra symmetries, and they obey a different law: half of all
            primes have a<sub>p</sub> = 0 exactly, and for the other half the angle θ<sub>p</sub> is spread evenly
            over [0, π], which makes x<sub>p</sub> pile up towards ±1. This case is much older and elementary by
            comparison; it follows from Hecke’s work on the L-functions of Grössencharacters. One consequence shows in
            the table: the moments of a<sub>p</sub>/√p tend to 1, 3, 10 for a CM curve and to the Catalan numbers 1,
            2, 5 otherwise.
          </p>
          <p>
            The theorem is a statement about a limit. The demo uses finitely many primes, at most those below 200,000,
            so its histogram is evidence and not a proof. The distance it reports does shrink, but nothing here says
            how fast it must.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Shadow of a Sphere"
          theme="violet"
          description={
            <p>
              Drag the violet strip across the disc of random matrices and watch its share of the points follow the
              length of the chord. Then switch to Both, and press Play, to lay the primes of a curve over the
              matrices.
            </p>
          }
        />
        <ShadowOfASphere />
        <DeepDive title="Why a Semicircle: The Group SU(2)" accentColor="violet">
          <p>
            SU(2) is the group of 2 × 2 unitary matrices of determinant 1. Each one can be written with four real
            numbers a, b, c, d satisfying a² + b² + c² + d² = 1, so the group is a 3-sphere in four dimensions, the
            unit quaternions a + bi + cj + dk, and the trace of the matrix is 2a. Choosing a matrix at random, with
            respect to the group’s natural (Haar) measure, means choosing a point uniformly on that sphere. Projecting
            the uniform 3-sphere to two of its coordinates gives the uniform measure on the unit disc, an analogue of
            Archimedes’ hat-box theorem for the ordinary sphere. Projecting once more, onto the a-axis, weights each a
            by the length of the chord above it, 2√(1 − a²). That is the semicircle.
          </p>
          <p>
            On the arithmetic side, for each good prime a<sub>p</sub> = α<sub>p</sub> + β<sub>p</sub> with α
            <sub>p</sub>β<sub>p</sub> = p and |α<sub>p</sub>| = |β<sub>p</sub>| = √p (Hasse). So α<sub>p</sub>/√p = e
            <sup>iθ<sub>p</sub></sup>, and the prime determines a conjugacy class in SU(2): the class of the matrices
            with eigenvalues e<sup>iθ<sub>p</sub></sup> and e<sup>−iθ<sub>p</sub></sup>. After this normalisation it is
            called the <em>Satake parameter</em> of the curve at p. The Sato–Tate law says these classes are
            equidistributed for the natural measure on conjugacy classes, which in the angle is (2/π) sin² θ dθ. That
            formula is a case of Weyl’s integration formula.
          </p>
          <p>
            A conjugacy class in SU(2) is fixed by its trace alone, so a prime supplies only the horizontal coordinate
            of the picture. The heights given to the primes in the disc are artificial, added so that the two clouds
            can be compared by eye; the histogram underneath uses no such device. CM curves have a smaller symmetry
            group, the normaliser of the circle of diagonal matrices in SU(2), which is why their distribution
            differs. See also the Random Matrix Theory module for other places where the eigenvalue statistics of
            classical groups appear in number theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Symmetric Powers"
          theme="violet"
          description={
            <p>
              Drag the dial and step k from 1 to 8 to see the eigenvalues of each symmetric power and their sum. Then
              press Play to average those sums over the primes of a curve, first without CM and then with.
            </p>
          }
        />
        <SymmetricPowers />
        <DeepDive title="Weyl’s Criterion, Serre’s Observation, and Functoriality" accentColor="violet">
          <p>
            The k-th symmetric power takes a matrix with eigenvalues e<sup>iθ</sup> and e<sup>−iθ</sup> to a (k + 1) ×
            (k + 1) matrix with eigenvalues e<sup>ikθ</sup>, e<sup>i(k−2)θ</sup>, …, e<sup>−ikθ</sup>. Its trace is U
            <sub>k</sub>(cos θ) = sin((k + 1)θ)/sin θ, a Chebyshev polynomial of the second kind. These traces are
            exactly the functions needed to test equidistribution in SU(2): by Weyl’s criterion, the angles θ
            <sub>p</sub> follow the Sato–Tate law if and only if, for every k ≥ 1, the average of U<sub>k</sub>(cos θ
            <sub>p</sub>) over the primes up to X tends to 0. For a CM curve the averages with k divisible by 4 tend
            to 1, and the criterion fails.
          </p>
          <p>
            Serre observed that the Sato–Tate law would follow if, for every k ≥ 1, the L-function of the k-th
            symmetric power extends analytically and has no zero on the edge of its region of convergence. This
            L-function is the Euler product whose factor at p has the k + 1 numbers above as its roots. The
            argument is of the same kind as the one that proves the prime number theorem from the fact that the zeta
            function has no zero on the line Re s = 1.
          </p>
          <p>
            Langlands’s functoriality conjecture predicts much more: each of these L-functions should be the
            L-function of an automorphic form on GL<sub>k+1</sub>. The ladder in the demo records what is known. The
            proofs of 2008 to 2011 established a weaker, “potential” form of automorphy, valid after passing to a
            larger number field, which is enough for the analytic statement. Newton and Thorne later proved the full
            statement for holomorphic modular forms. For Maass forms, the automorphic forms on GL₂ that are not
            holomorphic, it is known only up to k = 4.
          </p>
          <p>
            The same symmetric powers also imply the Ramanujan bound; that was Langlands’s original observation, and
            for Maass forms that bound is still a conjecture. See also The Dual Group and Functoriality, and the
            lesson on Hecke operators for the bound in the case Deligne proved.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            For a curve without CM the numbers a<sub>p</sub>/2√p fill out a semicircle: conjectured around 1963, a
            theorem since 2011.
          </li>
          <li>
            The semicircle is the distribution of half the trace of a random matrix in SU(2), a shadow of the uniform
            3-sphere.
          </li>
          <li>CM curves follow a different law: half their primes have a<sub>p</sub> = 0, and the rest crowd towards ±1.</li>
          <li>
            The proof ran through symmetric powers, whose automorphy is an instance of Langlands’s functoriality.
          </li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
