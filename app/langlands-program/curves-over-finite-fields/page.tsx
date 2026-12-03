import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PointsModP } from '@/components/Langlands/FiniteFieldCurves/PointsModP';
import { HasseInterval } from '@/components/Langlands/FiniteFieldCurves/HasseInterval';
import { TowerOfFields } from '@/components/Langlands/FiniteFieldCurves/TowerOfFields';

export const metadata: Metadata = {
  title: 'Counting Points on Curves | The Langlands Program | MathAtlas',
  description:
    'Reduce an elliptic curve modulo a prime and it becomes a finite scatter of points that still add like a group. Count them, watch the error stay inside Hasse’s bound of 2√p, and see one number predict the count over every larger field.',
};

export default function CurvesOverFiniteFieldsPage() {
  return (
    <LanglandsPageLayout slug="curves-over-finite-fields">
      <PageHeader title="Counting Points on Curves" theme="violet">
        <p>
          An elliptic curve is a cubic equation in two variables. Over the real numbers its solutions form a smooth
          curve; modulo a prime p they shatter into a finite scatter of points, which, remarkably, still add up like
          a group. Count the points and you get about p + 1. The error, written a<sub>p</sub>, is the single most
          important number in this module.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Curve Modulo p"
          theme="violet"
          description={
            <p>
              Step through the primes and watch the same equation scatter over a p × p grid. Then tap two amber
              points to add them, or tap one point again and again to walk it back to the point at infinity.
            </p>
          }
        />
        <PointsModP />
        <DeepDive title="Why Points Still Add, and What Goes Wrong at a Bad Prime" accentColor="violet">
          <p>
            Every curve here has an equation of the form y² + a₁xy + a₃y = x³ + a₂x² + a₄x + a₆ with whole-number
            coefficients. Its points modulo p are the pairs (x, y) of residues that satisfy it, together with one
            extra <em>point at infinity</em>, written O, where all vertical lines meet. The number of points is N
            <sub>p</sub>, and a<sub>p</sub> = p + 1 − N<sub>p</sub>.
          </p>
          <p>
            The chord and tangent rule works over any field because it is algebra, not geometry. Substituting the
            equation of a line into a cubic gives a cubic equation in one variable; if two of its roots lie in the
            field then so does the third, so a line through two points of the curve meets it in exactly one more
            point, counted with multiplicity. Calling that third point R, the sum P + Q is the reflection of R in
            its vertical line, and O is the identity. Modulo p a “line” is the set of p grid points satisfying a
            linear equation, which is why it appears to wrap around the edges of the grid.
          </p>
          <p>
            The resulting group E(F<sub>p</sub>) is always a product of at most two cyclic groups, Z/m × Z/n with m
            dividing n. Here n is the largest order of any point, and m also divides p − 1. Often m = 1 and a single
            point generates everything.
          </p>
          <p>
            When p divides the discriminant of the equation, the reduced curve has a singular point, either a node
            where it crosses itself or a cusp, and the group law degenerates there. These are the{' '}
            <em>bad primes</em>. The equations in this module’s catalogue are minimal ones, so their bad primes are
            exactly the primes dividing the conductor, the number in each curve’s label. See also the lesson on{' '}
            <Link href="/algebraic-geometry/elliptic-curves" className="underline underline-offset-2">
              elliptic curves and the group law
            </Link>{' '}
            in the Algebraic Geometry module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Hasse’s Interval"
          theme="violet"
          description={
            <p>
              Each dot is one prime, at height a<sub>p</sub>. Slide the limit up and try to find a dot outside the
              dashed curves ±2√p; then compare 11a with 27a or 32a, where half the dots sit on the axis.
            </p>
          }
        />
        <HasseInterval />
        <DeepDive title="Hasse’s Theorem and Supersingular Primes" accentColor="violet">
          <p>
            <em>Hasse’s theorem</em>, proved by Helmut Hasse in the 1930s, says that |a<sub>p</sub>| ≤ 2√p for every
            elliptic curve at every prime of good reduction. Equivalently, the polynomial T² − a<sub>p</sub>T + p has
            two complex-conjugate roots α and β, each of absolute value exactly √p. That statement is known as the
            Riemann hypothesis for the curve over F<sub>p</sub>, for a reason the next demo makes visible.
          </p>
          <p>
            Since the roots lie on a circle one can write a<sub>p</sub> = 2√p cos θ<sub>p</sub>. Hasse’s theorem
            says only that the angle θ<sub>p</sub> exists; how the angles are spread between 0 and π as p varies is
            a much deeper question, taken up in the lesson on{' '}
            <Link href="/langlands-program/sato-tate" className="underline underline-offset-2">
              the Sato–Tate law
            </Link>
            .
          </p>
          <p>
            A prime p ≥ 5 of good reduction with a<sub>p</sub> = 0 is called <em>supersingular</em>. For the curves
            27a, 32a and 36a, which have complex multiplication, half of all primes are supersingular: a
            <sub>p</sub> = 0 whenever p ≡ 2 mod 3 for 27a and 36a, and whenever p ≡ 3 mod 4 for 32a. For a curve
            without complex multiplication the supersingular primes have density zero, yet Noam Elkies proved in
            1987 that every elliptic curve over the rational numbers has infinitely many of them.
          </p>
          <p>
            The lower chart shows the bound from the other direction: fix the prime and vary the curve. Hasse’s
            theorem confines every count to the interval, and a theorem of Deuring says that over a field of prime
            size every whole number in the interval really is the point count of some curve. Point counts of
            curves modulo p are also the basis of elliptic curve cryptography, proposed independently by Neal
            Koblitz and Victor Miller in 1985, in which the group E(F<sub>p</sub>) replaces the multiplicative
            group of a finite field.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Number Predicts a Tower"
          theme="violet"
          description={
            <p>
              The field with p elements sits inside larger fields with p², p³, … elements, and the curve has more
              points over each. Pick a curve and a prime, press Play, and watch a brute-force count land on the
              number predicted from a<sub>p</sub> alone.
            </p>
          }
        />
        <TowerOfFields />
        <DeepDive title="Frobenius, and the Zeta Function of a Curve" accentColor="violet">
          <p>
            For every k there is exactly one field with p<sup>k</sup> elements, written F<sub>q</sub> with q = p
            <sup>k</sup>, and it contains F<sub>p</sub>. The claim checked in the demo is that the number of points
            of the curve over it is N<sub>k</sub> = p<sup>k</sup> + 1 − (α<sup>k</sup> + β<sup>k</sup>), where α + β
            = a<sub>p</sub> and αβ = p. So the count over F<sub>p</sub> determines the count over every field in
            the tower. The demo verifies this by exhaustive search for k = 2 and k = 3 only; the formula itself is
            a theorem for every k.
          </p>
          <p>
            The reason is the <em>Frobenius map</em> (x, y) → (x<sup>p</sup>, y<sup>p</sup>). Raising to the p-th
            power respects addition and multiplication in characteristic p and fixes the coefficients of the
            equation, so it sends the curve to itself. Its fixed points are exactly the points with coordinates in
            F<sub>p</sub>, and the fixed points of its k-th power are the points over the field with p<sup>k</sup>{' '}
            elements. As an endomorphism of the curve, Frobenius satisfies φ² − a<sub>p</sub>φ + p = 0. That
            quadratic is where the formula comes from, and it is why a<sub>p</sub> is called the{' '}
            <em>trace of Frobenius</em>.
          </p>
          <p>
            All the counts fit into one generating function, the <em>zeta function</em> of the curve over F
            <sub>p</sub>: Z(T) = exp(Σ N<sub>k</sub>T<sup>k</sup>/k). For an elliptic curve it equals the rational
            function (1 − a<sub>p</sub>T + pT²) / ((1 − T)(1 − pT)), which is what the table checks coefficient by
            coefficient. Substituting T = p<sup>−s</sup>, the zeros of Z are the points where p<sup>s</sup> equals
            α or β, and since both have absolute value √p, every zero lies on the line Re s = ½. Hasse’s bound and
            this Riemann hypothesis are the same statement.
          </p>
          <p>
            Zeta functions of curves over finite fields were introduced by Emil Artin in the 1920s, and F. K.
            Schmidt proved that they are rational functions. André Weil proved the Riemann hypothesis for curves of
            every genus in the 1940s, and in 1949 conjectured the same pattern for varieties of every dimension.
            The last and hardest of these Weil conjectures was settled by Pierre Deligne in 1974. See also{' '}
            <Link href="/langlands-program/the-rosetta-stone" className="underline underline-offset-2">
              The Rosetta Stone
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Modulo p an elliptic curve is a finite group, a product of at most two cyclic groups.</li>
          <li>
            Its size is N<sub>p</sub> = p + 1 − a<sub>p</sub>, and Hasse’s theorem says |a<sub>p</sub>| ≤ 2√p.
          </li>
          <li>
            The roots α, β of T² − a<sub>p</sub>T + p have absolute value √p and give the count over every larger field.
          </li>
          <li>The zeta function packs all those counts into one rational function whose zeros lie on a line.</li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
