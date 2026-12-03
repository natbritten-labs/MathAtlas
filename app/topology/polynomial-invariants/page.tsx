import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { JonesPolynomialCalculator } from '@/components/Topology/JonesPolynomialCalculator';
import { AlexanderPolynomialCalculator } from '@/components/Topology/AlexanderPolynomialCalculator';
import { PolynomialComparison } from '@/components/Topology/PolynomialComparison';
import { PolynomialPowerDemo } from '@/components/Topology/PolynomialPowerDemo';

export const metadata: Metadata = {
  title: 'Polynomial Invariants | Topology & Knot Theory',
  description:
    'Explore the revolutionary Jones polynomial and other polynomial invariants that transformed knot theory.',
};

export default function PolynomialInvariantsPage() {
  return (
    <TopologyPageLayout slug="polynomial-invariants">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Polynomial Invariants
        </h2>
        <p className="text-foreground/80">
          In 1984 Vaughan Jones found a polynomial that tells apart knots no earlier invariant
          could. Here you can compute it and pit it against its older and larger cousins.
        </p>
      </section>

      {/* Demo 1: Jones Polynomial Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Jones Polynomial Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see its Jones polynomial. Compare the right and left trefoils: mirror
          images swap t for t&#x207B;&#xB9;, so the polynomials differ.
        </p>
        <JonesPolynomialCalculator />
        <DeepDive title="Jones Polynomial Calculator" accentColor="purple">
          <p>
            In 1984, Vaughan Jones discovered a revolutionary polynomial invariant that
            transformed knot theory and earned him the Fields Medal. The{' '}
            <strong>Jones polynomial</strong> can distinguish knots that previous invariants
            could not, opening new connections to physics, algebra, and quantum computing.
          </p>
          <p>
            This module covers the <strong>Jones polynomial</strong> and the classical{' '}
            <strong>Alexander polynomial</strong>, compares their strengths and weaknesses, and
            shows how polynomial invariants succeed where simpler invariants fail. These tools
            are the most powerful instruments we have for distinguishing and classifying knots.
          </p>
          <p>
            The Jones polynomial V(t) is a Laurent polynomial that can distinguish many knots
            that other invariants cannot. It detects chirality: if a knot K has polynomial
            V(t), its mirror image has V(t&#x207B;&#xB9;).
          </p>
          <p>
            <strong>Key insight:</strong> The Jones polynomial can detect chirality -- the
            right-handed trefoil has V(t) = t + t&#xB3; - t&#x2074;, while its mirror image has
            V(t) = t&#x207B;&#xB9; + t&#x207B;&#xB3; - t&#x207B;&#x2074;. These are different
            polynomials, proving the two trefoils are not equivalent.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Alexander Polynomial Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Alexander Polynomial Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see its Alexander polynomial. Compare 6&#x2081; with
          9&#x2084;&#x2086;: different knots, same polynomial.
        </p>
        <AlexanderPolynomialCalculator />
        <DeepDive title="Alexander Polynomial Calculator" accentColor="purple">
          <p>
            The Alexander polynomial, discovered in 1928, is the classical polynomial invariant.
            While less powerful than the Jones polynomial, it is easier to compute and has
            beautiful algebraic properties, including the symmetry property that it always
            equals its own reciprocal.
          </p>
          <p>
            <strong>Key insight:</strong> The Alexander polynomial cannot detect chirality
            (it is always symmetric), but it reveals a key limitation: knots 6&#x2081; and
            9&#x2084;&#x2086; share the same Alexander polynomial despite being different knots. This
            is where the Jones polynomial excels.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Polynomial Comparison */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Polynomial Invariants Comparison
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see its Jones, Alexander, and HOMFLY polynomials side by side, and
          check which ones can tell knots apart.
        </p>
        <PolynomialComparison />
        <DeepDive title="Polynomial Invariants Comparison" accentColor="purple">
          <p>
            Different polynomial invariants have different strengths. Compare the Jones,
            Alexander, and HOMFLY polynomials side-by-side to see which ones can distinguish
            different knots. The HOMFLY polynomial is a two-variable generalization that contains
            both Jones and Alexander as special cases.
          </p>
          <p>
            <strong>Key insight:</strong> The HOMFLY polynomial P(a,z) generalizes both Jones
            and Alexander. Setting a = t, z = &radic;t - 1/&radic;t recovers the Jones polynomial;
            setting a = 1 recovers the Alexander polynomial. It is the most discriminating of
            the classical polynomial invariants.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: The Power of Polynomial Invariants */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Power of Polynomial Invariants
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a pair of knots that crossing number, signature, and tricolorability can&apos;t
          separate, and watch a polynomial tell them apart.
        </p>
        <PolynomialPowerDemo />
        <DeepDive title="The Power of Polynomial Invariants" accentColor="purple">
          <p>
            Polynomial invariants are more powerful than simple numeric invariants. Compare
            pairs of knots to see concrete examples where polynomial invariants succeed in
            distinguishing knots where simpler invariants like crossing number, signature, and
            tricolorability fail.
          </p>
          <p>
            <strong>Key insight:</strong> No single invariant is perfect. Simple numeric
            invariants are easy to compute but limited; the Alexander polynomial was
            revolutionary but cannot detect chirality; the Jones polynomial distinguishes many
            knots Alexander cannot. We use multiple invariants together to classify knots.
          </p>
          <p>
            <strong>Progressive power</strong> -- each polynomial is strictly more powerful
            than the last, yet no single invariant can distinguish all knots
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The Jones polynomial detects chirality.</li>
          <li>The Alexander polynomial is always symmetric, so it can&apos;t tell mirror images apart.</li>
          <li>The two-variable HOMFLY polynomial contains both Jones and Alexander.</li>
          <li>No single invariant distinguishes all knots.</li>
        </ul>
      </section>
    </TopologyPageLayout>
  );
}
