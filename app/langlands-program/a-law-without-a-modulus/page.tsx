import React from 'react';
import type { Metadata } from 'next';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ExpandTheProduct } from '@/components/Langlands/CubicLaw/ExpandTheProduct';
import { TwoSidesMatch } from '@/components/Langlands/CubicLaw/TwoSidesMatch';
import { ThreeForms } from '@/components/Langlands/CubicLaw/ThreeForms';

export const metadata: Metadata = {
  title: 'A Law Without a Modulus | The Langlands Program | MathAtlas',
  description:
    'The cubic x³ − x − 1 has three, one or no roots modulo p, and no rule about p mod m predicts which. Multiply out q∏(1 − qⁿ)(1 − q²³ⁿ) and its coefficients give the answer at every prime — checked live, with the classical reason from quadratic forms of discriminant −23.',
};

export default function ALawWithoutAModulusPage() {
  return (
    <LanglandsPageLayout slug="a-law-without-a-modulus">
      <PageHeader title="A Law Without a Modulus" theme="violet">
        <p>
          Modulo a prime p, the cubic x³ − x − 1 has three roots, one root or none, and no rule of the form “look at
          p modulo m” predicts which. Yet there is a law. Multiply out a single infinite product, and the coefficient
          of q<sup>p</sup> gives the answer for every prime at once.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Multiply It Out"
          theme="violet"
          description={
            <p>
              Press Play to multiply in one pair of brackets at a time and watch the coefficients settle from the
              left. Then switch to “Only the primes” and see which values survive.
            </p>
          }
        />
        <ExpandTheProduct />
        <DeepDive title="The Product η(z)η(23z)" accentColor="violet">
          <p>
            The product being expanded is q ∏ (1 − q<sup>n</sup>)(1 − q<sup>23n</sup>), taken over n = 1, 2, 3, …. It
            begins q − q² − q³ + q⁶ + q⁸ − q¹³ − q¹⁶ + q²³ − …. Multiplying it out needs no number theory at all, only
            patience: each bracket shifts a copy of what is already there and subtracts it.
          </p>
          <p>
            Behind it is Dedekind’s eta function, η(z) = q<sup>1/24</sup> ∏ (1 − q<sup>n</sup>) with q = e
            <sup>2πiz</sup>. The product here is η(z)η(23z): the two fractional powers of q, 1/24 and 23/24, add up to
            the single q in front. It is a modular form of weight 1 and level 23 — see also Modular Forms for what
            those words mean.
          </p>
          <p>
            Euler’s pentagonal number theorem says that ∏ (1 − q<sup>n</sup>) = Σ (−1)<sup>k</sup> q
            <sup>k(3k−1)/2</sup>, summed over all integers k: almost every coefficient is 0 and the rest are ±1. That
            is how the page expands the product quickly, and why a single coefficient far out can be read off
            without computing the ones before it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Sides, One Answer"
          theme="violet"
          description={
            <p>
              Step through the primes, or press Play to check every prime below 10,000: roots counted by trial on
              the left, a coefficient of the product on the right. Then try to break it with a random prime.
            </p>
          }
        />
        <TwoSidesMatch />
        <DeepDive title="A Reciprocity Law for S₃" accentColor="violet">
          <p>
            Write N(p) for the number of roots of x³ − x − 1 modulo p and a(p) for the coefficient of q<sup>p</sup>{' '}
            in the product. The law is N(p) = 1 + a(p) for every prime p other than 23, so a(p) is 2, 0 or −1
            according to whether the cubic has three roots, one, or none. The demo checks it prime by prime, which
            is evidence; the statement for all primes is a theorem, and the third demo shows the classical reason.
          </p>
          <p>
            The Galois group of this cubic is S₃, the six permutations of its three roots, which is not abelian.
            For such a polynomial no congruence condition on p can describe the pattern (see also Reciprocity
            Laws). In modern language, the two-dimensional representation of S₃ gives an Artin L-function, and it
            equals the L-function of the weight 1 modular form η(z)η(23z).
          </p>
          <p>
            Hecke knew examples of this kind in the 1920s. In 1974 Deligne and Serre showed that every weight 1
            newform comes from a two-dimensional Galois representation. The converse — that every odd
            two-dimensional representation of this kind comes from a weight 1 form — followed from Khare and
            Wintenberger’s proof of Serre’s conjecture (2009), with earlier cases due to Langlands and Tunnell
            (1980–81).
          </p>
          <p>
            A count of solutions on one side, the coefficients of a very symmetric function on the other: this
            match is the Langlands correspondence in miniature.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Quadratic Forms"
          theme="violet"
          description={
            <p>
              Why does it work? Pick a prime from the strip and follow the two steps: is −23 a square modulo p, and
              if so, which form’s ellipse passes through a lattice point? Try 59, then 2, then 5.
            </p>
          }
        />
        <ThreeForms />
        <DeepDive title="The Class Group Behind the Product" accentColor="violet">
          <p>
            There are exactly three reduced quadratic forms of discriminant −23: Q₁ = x² + xy + 6y², Q₂ = 2x² + xy +
            3y² and Q₃ = 2x² − xy + 3y². Q₂ and Q₃ are mirror images and take the same values. A prime p other than
            23 is sorted in two steps. If −23 is not a square modulo p, the cubic has exactly one root and no form
            represents p. If it is a square, then either Q₁ represents p and the cubic has three roots, or Q₂ does
            and it has none.
          </p>
          <p>
            Step 1 <em>is</em> governed by a modulus: it depends only on p modulo 23, which is quadratic
            reciprocity for the field Q(√−23). Step 2 is not. Which form represents p is invisible to congruences,
            and that is where the cubic’s unpredictability lives.
          </p>
          <p>
            The three forms are the class group of Q(√−23), which has order 3, and the roots of x³ − x − 1 generate
            its Hilbert class field: a prime splits completely there exactly when it is represented by the
            principal form Q₁. Counting representations gives theta series θ<sub>i</sub> = Σ q
            <sup>Q<sub>i</sub>(x, y)</sup>, summed over all integer pairs (x, y), and the identity checked in the
            table is η(z)η(23z) = ½(θ₁ − θ₂). So the mysterious product is a difference of two theta series, and
            theta series are modular forms.
          </p>
          <p>
            Not every equation has such a classical explanation. The Langlands program conjectures that a matching
            automorphic object exists regardless.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>No rule about p modulo m predicts how many roots x³ − x − 1 has modulo p.</li>
          <li>
            The coefficient a(p) of q<sup>p</sup> in q ∏ (1 − q<sup>n</sup>)(1 − q<sup>23n</sup>) does: the number
            of roots is 1 + a(p) for every prime except 23.
          </li>
          <li>The product is the weight 1 modular form η(z)η(23z), equal to half the difference of two theta series.</li>
          <li>Roots counted on one side, coefficients of a symmetric function on the other: Langlands in miniature.</li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
