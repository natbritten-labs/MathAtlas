import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TrianglesWithRationalSides } from '@/components/BSD/Question/TrianglesWithRationalSides';
import { FromTriangleToCurve } from '@/components/BSD/Question/FromTriangleToCurve';
import { WhatTheConjectureWouldSettle } from '@/components/BSD/Question/WhatTheConjectureWouldSettle';

export const metadata: Metadata = {
  title: 'Triangles, Curves and a Prize | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Which whole numbers are the area of a right triangle with rational sides? Search for the triangles, turn each into a rational point on y² = x³ − n²x, and compute the L-function whose value at 1 the Birch and Swinnerton-Dyer conjecture says decides every case.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheQuestionPage() {
  return (
    <BsdPageLayout slug="the-question">
      <PageHeader title="Triangles, Curves and a Prize" theme="amber">
        <p>
          A whole number n is called congruent if it is the area of a right triangle whose sides are all fractions. 6 is (the 3–4–5
          triangle), 5 is, and 1 is not, but telling whether a given n works is hard. The question turns into counting the
          rational points on the curve y² = x³ − n²x, and the Birch and Swinnerton-Dyer conjecture settles it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Triangles With Rational Sides"
          theme="amber"
          description={
            <p>
              Pick an area n and drag the triangle’s corner along the curve of all right triangles with that area: only rare points give
              three rational sides. Watch the tiles sort every n up to 60 into found, proved impossible, and predicted but not found, and
              raise the search size to move tiles between groups.
            </p>
          }
        />
        <TrianglesWithRationalSides />
        <DeepDive title="A thousand-year-old problem, Fermat’s descent and Tunnell’s test" accentColor="amber">
          <p>
            <strong>An old question.</strong> Which whole numbers are areas of right triangles with rational sides is one of the oldest
            problems in mathematics: it appears in Arab manuscripts of the 10th century. An equivalent form: n is congruent exactly
            when there are three squares of fractions in arithmetic progression with common difference n (for 6: 1/4, 25/4, 49/4). Scaling a triangle by k multiplies its area by k², so only the squarefree part of n matters: 24 is
            congruent because 24 = 6 × 2² and the 3–4–5 triangle doubled has area 24.
          </p>
          <p>
            <strong>Fermat and 1.</strong> Fermat proved that 1 is not congruent, by infinite descent: from a right triangle with whole
            sides whose area is a perfect square he built a smaller one of the same kind, which cannot go on forever. Clearing
            denominators, “1 is congruent” and “some right triangle with whole sides has square area” are the same statement, so neither
            happens. The same argument shows x⁴ − y⁴ = z² has no solutions in positive whole numbers, the case n = 4 of Fermat’s Last
            Theorem.
          </p>
          <p>
            <strong>Tunnell’s theorem (1983).</strong> For squarefree odd n, let A count the whole-number solutions of 2x² + y² + 8z² = n
            and B those of 2x² + y² + 32z² = n; for even n use 4x² + y² + 8z² and 4x² + y² + 32z² equal to n/2. Jerrold Tunnell proved that
            if n is congruent then A = 2B. Read the other way, A ≠ 2B proves n is not congruent, and that is a finite computation. The
            converse, that A = 2B makes n congruent, follows from the Birch and Swinnerton-Dyer conjecture for the curve
            y² = x³ − n²x. No published theorem proves it in general; the Lean proof described at the end of this page covers it.
          </p>
          <p>
            <strong>How the search works, and what it cannot do.</strong> A triangle of area n gives a rational point with x = u/v², and
            because x, x − n and x + n multiply to a square, the squarefree part of u must divide 2n. The demo tries every x = d·a²/b² with d
            such a divisor and a, b up to the search size, and checks exactly whether x³ − n²x is the square of a fraction. Finding nothing
            proves nothing: 37 and 23 need search sizes of 150 and 160, and the simplest triangle for 157, found by Don Zagier, has sides whose
            numerators and denominators run to dozens of digits.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="From Triangle to Curve"
          theme="amber"
          description={
            <p>
              Start from a triangle’s point on the curve and press Double or add a point of order 2: every new point is a new right
              triangle of the same area, computed exactly. Watch the digits grow, and see what happens at the three points with y = 0.
            </p>
          }
        />
        <FromTriangleToCurve />
        <DeepDive title="The correspondence, the points of order 2 and infinitely many triangles" accentColor="amber">
          <p>
            <strong>The algebra.</strong> Let a, b, c be the sides, with a² + b² = c² and ab/2 = n. Then (c/2)² ± n = (a² + b² ± 2ab)/4 =
            ((a ± b)/2)², so x = (c/2)² has x − n, x and x + n all rational squares, and x(x − n)(x + n) = x³ − n²x is a square too. That
            gives a rational point on y² = x³ − n²x. The demo uses the slightly different point (x, y) = (nb/(c − a), 2n²/(c − a)), whose
            inverse is a = (x² − n²)/y, b = 2nx/y, c = (x² + n²)/y; the point with x = c²/4 turns out to be its double. For the 3–4–5
            triangle, (12, 36) doubles to (25/4, −35/8), and that point’s triangle has sides 7/10, 120/7 and 1201/70, area 6 again.
          </p>
          <p>
            <strong>Why y = 0 gives nothing.</strong> The formulas divide by y. The points with y = 0 are where x³ − n²x = 0: x = 0, n
            or −n. Each is its own negative, so it has order 2, and together with the point at infinity O they form a group of four. Reducing
            the curve modulo primes p ≡ 3 mod 4 not dividing 2n, where it has exactly p + 1 points, shows that these four are the only
            rational points of finite order.
          </p>
          <p>
            <strong>Congruent means rank at least 1.</strong> So a triangle gives a point with y ≠ 0, which has infinite order: its
            multiples are all different, and n has infinitely many triangles, with sides of ever more digits. Conversely, any point of
            infinite order has y ≠ 0 and gives a triangle. Hence n is congruent exactly when y² = x³ − n²x has infinitely many rational
            points, that is, when its rank is at least 1. See also the group law over the real numbers in{' '}
            <Link href="/algebraic-geometry/elliptic-curves" className={LINK}>
              Algebraic Geometry
            </Link>
            , and the next lesson of this module, which builds it in exact fractions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What the Conjecture Settles"
          theme="amber"
          description={
            <p>
              Watch L(E<sub>n</sub>, 1) being computed from point counts for every squarefree n up to 60, then sort by n mod 8. Check that
              Tunnell’s counts and the L-value give the same answer on every row, and tap a bar for its numbers.
            </p>
          }
        />
        <WhatTheConjectureWouldSettle />
        <DeepDive title="The Millennium Prize problem and what is proved for congruent numbers" accentColor="amber">
          <p>
            <strong>The prize.</strong> In 2000 the Clay Mathematics Institute named the Birch and Swinnerton-Dyer conjecture one of
            seven Millennium Prize problems, with $1 million for a proof. For an elliptic curve E over ℚ, the number of solutions modulo
            each prime builds a function L(E, s), and the conjecture says the rank of E (how many independent points of infinite order
            it has) equals the order of vanishing of L(E, s) at s = 1. A refined form predicts the leading Taylor coefficient there; later
            lessons compute every term of it.
          </p>
          <p>
            <strong>The sign.</strong> L(E, s) satisfies a functional equation relating s and 2 − s, with a sign w = ±1, the root number.
            When w = −1 it forces L(E, 1) = 0. For y² = x³ − n²x with n squarefree, w = −1 exactly when n ≡ 5, 6 or 7 mod 8, so the
            conjecture predicts that every such n is congruent. Kurt Heegner proved in 1952 that primes p ≡ 5 or 7 mod 8 are congruent.
            The conductor, 32n² for odd n and 16n² for even n, and the sign are not assumed by the demo: the functional equation holds to
            about 10⁻¹¹ with them and fails badly with anything else.
          </p>
          <p>
            <strong>What is proved.</strong> These curves have complex multiplication, and for such curves John Coates and Andrew Wiles
            proved in 1977 that L(E, 1) ≠ 0 implies only finitely many rational points. Through Waldspurger’s work, Tunnell showed that A
            = 2B exactly when L(E<sub>n</sub>, 1) = 0, which is why the two columns always agree. When L vanishes to order exactly 1, the
            theorems of Gross–Zagier (1986) and Kolyvagin (1988–89) give rank 1, so n is congruent. That leaves a zero of order 2 or
            more, as for 34 and 41, where no published theorem connects the zero to points. The conjecture closes that gap, and turns
            Tunnell’s finite count into a complete test for congruent numbers.
          </p>
          <p>
            <strong>December 2026.</strong> On 19 December 2026 OpenAI posted a proof, written in the proof assistant Lean, that the rank
            equals the order of vanishing for every elliptic curve over ℚ. An independent check confirmed that the computer accepts it. It
            has not been refereed, and no prize has been awarded; see{' '}
            <Link href="/birch-swinnerton-dyer/where-it-stands" className={LINK}>
              Where It Stands
            </Link>. See also{' '}
            <Link href="/langlands-program/l-functions" className={LINK}>
              L-functions
            </Link>{' '}
            in the Langlands Program module, and{' '}
            <Link href="/langlands-program/curves-over-finite-fields" className={LINK}>
              curves over finite fields
            </Link>{' '}
            for the point counts themselves.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A congruent number is the area of a right triangle with rational sides, such as 5, 6 and 7, but not 1, 2 or 3.</li>
          <li>Triangles of area n are the rational points with y ≠ 0 on y² = x³ − n²x, so n is congruent exactly when the rank is at least 1.</li>
          <li>Tunnell’s counts prove many n are not congruent; with the conjecture, A = 2B proves the rest are.</li>
          <li>For n ≡ 5, 6, 7 mod 8 the root number forces L(E<sub>n</sub>, 1) = 0, and the conjecture predicts a triangle every time.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
