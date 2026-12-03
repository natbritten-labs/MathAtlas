import React from 'react';
import type { Metadata } from 'next';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProductFormula } from '@/components/Langlands/Adeles/ProductFormula';
import { LocalToGlobal } from '@/components/Langlands/Adeles/LocalToGlobal';
import { OneMatrixPerPrime } from '@/components/Langlands/Adeles/OneMatrixPerPrime';

export const metadata: Metadata = {
  title: 'Every Prime at Once | The Langlands Program | MathAtlas',
  description:
    'Measure a rational number at every prime and on the number line, and watch the sizes cancel. Decide whether an equation has rational solutions one prime at a time, and see an automorphic representation as one matrix for every prime.',
};

export default function EveryPrimeAtOncePage() {
  return (
    <LanglandsPageLayout slug="every-prime-at-once">
      <PageHeader title="Every Prime at Once" theme="violet">
        <p>
          There is more than one way to say that a number is small. The usual way uses the number line. For each prime
          p there is another, in which a number is small when it is divisible by a high power of p. A rational number
          lives in all of these worlds at once, and the adeles are the bookkeeping device that holds them together.
          The automorphic side of the Langlands program is written in that language.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Many Ways to Measure"
          theme="violet"
          description={
            <p>
              Press × 2 or ÷ 3 and watch two bars move by the same amount in opposite directions. Then press Play on
              the sequence below, which runs off to infinity on the number line and converges to −1 for the prime 2.
            </p>
          }
        />
        <ProductFormula />
        <DeepDive title="Ostrowski’s Theorem, the p-adic Numbers and the Adeles" accentColor="violet">
          <p>
            For a prime p and a non-zero rational number x, write x = p<sup>v</sup> · (m/n) with m and n not divisible
            by p, and put |x|<sub>p</sub> = p<sup>−v</sup>. This p-adic absolute value obeys the same rules as the
            ordinary one, written |x|<sub>∞</sub>, and a stronger triangle inequality besides. Ostrowski’s theorem
            (1916) says that, up to equivalence, these are all the absolute values on the rational numbers: the usual
            one and one for each prime. There are no others. The product formula in the demo, ∏<sub>v</sub> |x|
            <sub>v</sub> = 1 over all of them, is just unique factorisation read in this language.
          </p>
          <p>
            Filling in the gaps of the rational numbers with respect to |·|<sub>∞</sub> gives the real numbers.
            Doing the same with respect to |·|<sub>p</sub> gives the p-adic numbers Q<sub>p</sub>, in which the
            sequence 1, 3, 7, 15, … really does converge to −1. Each of these completions is called a <em>place</em>{' '}
            of the rational numbers, and the real one is written ∞.
          </p>
          <p>
            The adele ring is, roughly, the product of the real numbers and all the Q<sub>p</sub>, restricted so that
            all but finitely many coordinates are p-adic integers. The rational numbers sit inside it diagonally,
            each one appearing in every coordinate at once, and the product formula implies that they form a discrete
            subset there. Ideles, the invertible adeles, were introduced by Chevalley in 1936. In his 1950 thesis Tate
            re-proved the functional equation of the zeta function by Fourier analysis on the adeles; in that proof
            the Gamma factor is simply the contribution of the place ∞.
          </p>
          <p>See also the p-adic Numbers module, which builds these number systems from the beginning.</p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Local to Global"
          theme="violet"
          description={
            <p>
              Choose a and b and read the lamps: the equation has a rational solution exactly when every lamp is
              green. Try to find a pair with a single red lamp, then look at Selmer’s cubic underneath, where the
              method stops working.
            </p>
          }
        />
        <LocalToGlobal />
        <DeepDive title="Hasse–Minkowski, Hilbert’s Reciprocity Law and Selmer’s Cubic" accentColor="violet">
          <p>
            The Hasse–Minkowski theorem says that a quadratic form over the rational numbers represents zero exactly
            when it does over the real numbers and over every Q<sub>p</sub>. For conics, the case in the demo, this
            goes back to Legendre. Minkowski proved it for rational forms in general, and Hasse’s 1921 thesis recast
            it using Hensel’s p-adic numbers and then extended it to number fields. Checking each Q<sub>p</sub> is a
            finite computation, by Hensel’s lemma, and only finitely many primes matter.
          </p>
          <p>
            The lamp at a place v is the Hilbert symbol (a, b)<sub>v</sub>, which is +1 when ax² + by² = z² has a
            solution in that completion and −1 when it does not. At ∞ it is −1 only when a and b are both negative.
            At an odd prime it is given by Legendre symbols, and at 2 by the residues of a and b modulo 8. Hilbert’s
            reciprocity law says that the product of the symbols over all places is 1, which is why the number of red
            lamps is always even. That statement is equivalent to the law of quadratic reciprocity together with its
            two supplements.
          </p>
          <p>
            This is the simplest reciprocity law in adelic clothing: one global object forces a relation between its
            local components. It is the template for the Langlands program, which deals in local data at each prime
            glued together by a global symmetry.
          </p>
          <p>
            The local–global principle fails for cubic curves. Selmer showed in 1951 that 3x³ + 4y³ + 5z³ = 0 has
            solutions in the real numbers and in every Q<sub>p</sub> and none in the rational numbers. The demo
            computes only the first step, the solutions modulo each prime; the rest is Selmer’s theorem. The failure
            is measured by the Tate–Shafarevich group, the most mysterious term in the formula of Birch and
            Swinnerton-Dyer.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Matrix per Prime"
          theme="violet"
          description={
            <p>
              Pick an object and click tiles to read off its matrix and its factor of the L-function at each prime.
              Then compare two objects, blank out the tile where they first differ, and see that they still differ
              further along.
            </p>
          }
        />
        <OneMatrixPerPrime />
        <DeepDive title="Automorphic Representations, Satake Parameters and Strong Multiplicity One" accentColor="violet">
          <p>
            Precisely, an automorphic representation of GL<sub>n</sub> over the rational numbers is an irreducible
            representation of the adelic group GL<sub>n</sub>(A) occurring in a space of functions on the quotient
            GL<sub>n</sub>(Q)\GL<sub>n</sub>(A). It factors as a restricted tensor product of local representations π<sub>v</sub>,
            one for each place. For all but finitely many primes π<sub>p</sub> is <em>unramified</em>, and is then
            described by a diagonal matrix up to conjugacy: its Satake parameter. The wall of tiles shows these
            matrices, and “one matrix per prime” is a first approximation that leaves out what happens at the
            ramified primes and at ∞.
          </p>
          <p>
            A classical Hecke eigenform is the same thing as such a representation for GL₂ (Jacquet and Langlands,
            1970), with the Satake parameter at p encoding the Hecke eigenvalue at p. Dirichlet characters and the
            zeta function are the case of GL₁. The elliptic curves on the wall are defined on the arithmetic side, by
            an equation; that they also give automorphic representations of GL₂ is the modularity theorem. See also
            the lessons on Hecke operators and on the modularity theorem.
          </p>
          <p>
            Strong multiplicity one (Piatetski-Shapiro; Jacquet and Shalika) says that a cuspidal automorphic
            representation of GL<sub>n</sub> is determined by its local components at all but finitely many places.
            That is the theorem behind the blank-out experiment, in which no finite set of missing tiles ever makes
            two different objects agree. The wall itself is finite, so the demo illustrates the theorem and does not
            prove it.
          </p>
          <p>
            The Ramanujan–Petersson conjecture says that the eigenvalues at unramified primes lie on the unit circle.
            It is a theorem for Δ, by Deligne, and for elliptic curves, by Hasse. For Maass forms it is open.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            Every prime p gives its own absolute value on the rational numbers, and with the ordinary one they
            multiply to exactly 1.
          </li>
          <li>
            A conic has a rational point exactly when it has one over the real numbers and over every Q<sub>p</sub>,
            and the number of places where it fails is always even.
          </li>
          <li>Selmer’s cubic has solutions at every place and none in the rational numbers: for cubics, local checks are not enough.</li>
          <li>
            An automorphic representation is, to a first approximation, one matrix for every prime, and finitely many
            missing primes never hide which one it is.
          </li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
