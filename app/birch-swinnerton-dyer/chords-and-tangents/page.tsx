import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AddTwoPoints } from '@/components/BSD/GroupLaw/AddTwoPoints';
import { NewPointsFromOld } from '@/components/BSD/GroupLaw/NewPointsFromOld';
import { WhyItIsAGroup } from '@/components/BSD/GroupLaw/WhyItIsAGroup';

export const metadata: Metadata = {
  title: 'Chords and Tangents | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'A line through two rational points of a cubic curve meets it in a third rational point. Add points in exact fractions, watch the multiples of a point grow like n², and check the group axioms digit for digit.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ChordsAndTangentsPage() {
  return (
    <BsdPageLayout slug="chords-and-tangents">
      <PageHeader title="Chords and Tangents" theme="amber">
        <p>
          A line through two points of a cubic curve meets it in exactly one more point, and if the first two have rational coordinates, so
          does the third. Reflecting that third point gives a way to add points, and it makes the rational points into a group. Starting
          from one or two points, chords and tangents generate more and more, written in fractions that grow longer at every step.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Add Two Points"
          theme="amber"
          description={
            <p>
              Pick P and Q from the lists of rational points, and read the line, its third meeting point and the sum P + Q as exact
              fractions. Try P = Q, a point and its reflection, and O, or drag a point along the curve to leave the rationals.
            </p>
          }
        />
        <AddTwoPoints />
        <DeepDive title="Why the third point is rational, the formulas, and the point at infinity" accentColor="amber">
          <p>
            <strong>The third point.</strong> Write the curve as y² + a<sub>1</sub>xy + a<sub>3</sub>y = x³ + a<sub>2</sub>x² +
            a<sub>4</sub>x + a<sub>6</sub> with whole-number coefficients, and the line through P = (x<sub>1</sub>, y<sub>1</sub>) and Q =
            (x<sub>2</sub>, y<sub>2</sub>) as y = λx + ν. Substituting the line into the curve leaves a cubic in x,
            x³ − (λ² + a<sub>1</sub>λ − a<sub>2</sub>)x² + … = 0, whose three roots are the x-coordinates of the three meeting points. If P
            and Q are rational, then λ and ν are rational, so the cubic has rational coefficients and two rational roots, x<sub>1</sub> and
            x<sub>2</sub>. The sum of the three roots is minus the coefficient of x², so the third is x<sub>3</sub> = λ² + a<sub>1</sub>λ −
            a<sub>2</sub> − x<sub>1</sub> − x<sub>2</sub>, rational as well, and y<sub>3</sub> = λx<sub>3</sub> + ν. The demo shows that
            sum of roots for each pair you choose.
          </p>
          <p>
            <strong>The formulas.</strong> For a chord, λ = (y<sub>2</sub> − y<sub>1</sub>)/(x<sub>2</sub> − x<sub>1</sub>); for the
            tangent at P, λ = (3x<sub>1</sub>² + 2a<sub>2</sub>x<sub>1</sub> + a<sub>4</sub> − a<sub>1</sub>y<sub>1</sub>)/(2y<sub>1</sub> +
            a<sub>1</sub>x<sub>1</sub> + a<sub>3</sub>), and in both cases ν = y<sub>1</sub> − λx<sub>1</sub>. The third point R* =
            (x<sub>3</sub>, y<sub>3</sub>) is then reflected, and P + Q = (x<sub>3</sub>, −y<sub>3</sub> − a<sub>1</sub>x<sub>3</sub> −
            a<sub>3</sub>); on a curve y² = x³ + ax + b the reflection is the ordinary mirror image in the x-axis. When the tangent&rsquo;s
            denominator 2y<sub>1</sub> + a<sub>1</sub>x<sub>1</sub> + a<sub>3</sub> is zero, the tangent is vertical and P is a point of
            order 2.
          </p>
          <p>
            <strong>The point at infinity.</strong> In projective coordinates [X : Y : Z], with x = X/Z and y = Y/Z, the curve becomes
            Y²Z + a<sub>1</sub>XYZ + a<sub>3</sub>YZ² = X³ + a<sub>2</sub>X²Z + a<sub>4</sub>XZ² + a<sub>6</sub>Z³. Setting Z = 0 leaves X³
            = 0, so the curve meets the line at infinity in a single point O = [0 : 1 : 0], three times over. Every vertical line X = cZ
            passes through O, which is why a vertical line has O as its third point, and why O is the identity: the line through P and O is
            the vertical line through P, its third point is the reflection of P, and reflecting that gives P back.
          </p>
          <p>
            <strong>History.</strong> Making new solutions from old ones with chords and tangents is old: Fermat and Newton both used it.
            Henri Poincaré&rsquo;s 1901 paper on the arithmetic of algebraic curves recognised that the construction makes the rational
            points of a cubic into a group, and asked whether finitely many of them always generate the rest, which Mordell proved in 1922.
            See also{' '}
            <Link href="/algebraic-geometry/elliptic-curves" className={LINK}>
              Algebraic Geometry: elliptic curves
            </Link>
            , where the same law is shown over the real numbers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="New Points From Old"
          theme="amber"
          description={
            <p>
              Press Play to add P = (0, 0) to itself again and again, and watch the multiples jump around the curve while the digits of
              their fractions climb a parabola. Switch to the rank-2 curve to fill a grid of combinations aP + bQ.
            </p>
          }
        />
        <NewPointsFromOld />
        <DeepDive title="Why the digits grow like n², and where the multiples go" accentColor="amber">
          <p>
            <strong>Quadratic growth.</strong> Write x(P) = a/d² in lowest terms and let h(P) = log max(|a|, d²), the naive height, which
            is about ln 10 times the number of digits. Doubling a point squares the size of its fraction, roughly, so h(2P) ≈ 4h(P), and the
            limit ĥ(P) = lim h(2<sup>n</sup>P)/4<sup>n</sup>, the Néron–Tate height, exists, differs from h by a bounded amount, and is a
            quadratic form: ĥ(nP) = n²ĥ(P). So the number of digits of x(nP) is n²ĥ(P)/ln 10 plus something bounded. For P = (0, 0) on
            37a1, ĥ(P) ≈ 0.0511, so c ≈ 0.0222. The lesson on{' '}
            <Link href="/birch-swinnerton-dyer/measuring-points" className={LINK}>
              measuring points
            </Link>{' '}
            computes ĥ and the lattice it makes.
          </p>
          <p>
            <strong>Why fractions cannot stay small.</strong> There are only finitely many rational numbers of bounded height (finitely
            many numerators and denominators below any bound), so only finitely many points of bounded height. A point of infinite order
            has infinitely many different multiples, and their heights must go to infinity. The quadratic form says how fast.
          </p>
          <p>
            <strong>Where the multiples go.</strong> The real points of the curve form a group too, a circle when the cubic has one real
            root and a circle times two when it has three, as for 37a1: the egg and the unbounded branch, which closes up through O. P =
            (0, 0) sits on the egg, so its multiples alternate between the egg and the branch. A point of infinite order corresponds to an
            irrational fraction of a turn, so its even multiples are dense in the branch and its odd ones dense in the egg: given time, they
            come arbitrarily close to every real point.
          </p>
          <p>
            <strong>Rank 2.</strong> On 389a1 every rational point is aP + bQ for two generators (the lesson{' '}
            <Link href="/birch-swinnerton-dyer/a-few-points-make-all" className={LINK}>
              A Few Points Make All of Them
            </Link>{' '}
            is about finding them), and ĥ(aP + bQ) is a quadratic form in a and b whose coefficients are the heights of P, Q and P + Q.
            Its determinant is the regulator, one of the terms of the conjectured formula.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why It Is a Group"
          theme="amber"
          description={
            <p>
              Choose an axiom and three points, or press Random triple, and compare the two sides as exact fractions. For associativity,
              follow the two sets of lines to the same answer.
            </p>
          }
        />
        <WhyItIsAGroup />
        <DeepDive title="Associativity from nine points on two cubics" accentColor="amber">
          <p>
            <strong>Cayley–Bacharach.</strong> Two cubic curves with no common component meet in nine points, counted properly (Bézout).
            The Cayley–Bacharach theorem says that any third cubic passing through eight of those nine passes through the ninth as well.
          </p>
          <p>
            <strong>The proof sketch.</strong> Take the three lines of the construction of (P + Q) + R: the chord through P and Q, the
            vertical line through Q + R, and the chord through P + Q and R. Their product A is a cubic, and it meets the curve E in nine
            points: P, Q, −(P + Q), Q + R, −(Q + R), O, P + Q, R and the third point X of the last chord, so that (P + Q) + R is the
            reflection of X. Now take the other three lines: the chord through Q and R, the vertical line through P + Q, and the chord
            through P and Q + R. Their product B passes through the first eight of those points. By Cayley–Bacharach, applied to E and A,
            B passes through X too. But the only point of E on B left over is the third point of the chord through P and Q + R, so that
            point is X, and P + (Q + R) is its reflection as well. This argument needs the nine points to be distinct; the remaining cases
            follow by continuity, or by checking the formulas directly, which is the long computation.
          </p>
          <p>
            <strong>An abelian group.</strong> With O as identity, reflection as negation, commutativity from the symmetry of a chord and
            associativity from above, the rational points E(ℚ) form an abelian group, and so do the real points E(ℝ) and the points modulo a
            prime. Over the real numbers, the identity component, the branch through O, is a circle as a group, and the whole real curve is
            one circle or two. The same law on the complex points is addition on a doughnut ℂ/Λ: see also{' '}
            <Link href="/beautiful-varieties/curves-are-doughnuts" className={LINK}>
              curves are doughnuts
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A line through two rational points of a cubic meets it in a third rational point, the root left over in a rational cubic.</li>
          <li>Reflecting the third point defines P + Q, with the point at infinity O as the identity.</li>
          <li>Multiples of a point of infinite order need about c·n² digits, because the canonical height is a quadratic form.</li>
          <li>Associativity is not visible in the picture; it follows from Cayley–Bacharach, and holds digit for digit in every check.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
