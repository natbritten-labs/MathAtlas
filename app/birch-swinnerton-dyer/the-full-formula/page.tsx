import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BuildTheFormula } from '@/components/BSD/Formula/BuildTheFormula';
import { CurveAfterCurve } from '@/components/BSD/Formula/CurveAfterCurve';
import { TheIsogenyBalance } from '@/components/BSD/Formula/TheIsogenyBalance';

export const metadata: Metadata = {
  title: 'The Full Formula | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Compute every term of the Birch and Swinnerton-Dyer formula, the L-value, the real period, the regulator, the Tamagawa numbers and the torsion, and solve for the order of Sha. Curve after curve it comes out a whole number and a perfect square, and three isogenous curves balance the same L-value in three different ways.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheFullFormulaPage() {
  return (
    <BsdPageLayout slug="the-full-formula">
      <PageHeader title="The Full Formula" theme="amber">
        <p>
          The conjecture predicts more than the rank. The leading term of L(E, s) at s = 1 should equal a product of everything measured so far, the period, the
          regulator, the Tamagawa numbers and the torsion, times one more number: the order of the Tate–Shafarevich group, Sha. Sha cannot be computed directly, so
          solve for it. Curve after curve, the answer is a whole number, and a perfect square.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Build the Formula"
          theme="amber"
          description={
            <p>
              Watch the cards fill in one at a time, each by its own computation, and the last one, Sha, solved for. Choose another curve, such as 389a1 (rank 2)
              or 571a1, and click any card to visit the lesson that builds it.
            </p>
          }
        />
        <BuildTheFormula />
        <DeepDive title="The formula, term by term" accentColor="amber">
          <p>
            <strong>The statement.</strong> For an elliptic curve E over ℚ of rank r, the conjecture says that L(E, s) vanishes to order exactly r at s = 1 and
            that
          </p>
          <p className="text-center font-mono">
            L<sup>(r)</sup>(E, 1)/r! = Ω · R · ∏ c<sub>p</sub> · #Sha / #E(ℚ)<sub>tors</sub>²
          </p>
          <p>
            Birch and Swinnerton-Dyer stated a formula for the leading term in the second of their “Notes on elliptic curves” (1965), alongside the computations
            that supported it. Tate refined it into the general form used today in his Bourbaki seminar of 1966, “On the conjectures of Birch and Swinnerton-Dyer
            and a geometric analog”.
          </p>
          <p>
            <strong>What each term measures.</strong> Ω is the integral of the invariant differential dx/(2y + a<sub>1</sub>x + a<sub>3</sub>) over the real points
            of the curve, computed here by the arithmetic–geometric mean. R is the regulator: the determinant of the matrix of canonical height pairings ⟨P
            <sub>i</sub>, P<sub>j</sub>⟩ of a basis of the free part, the squared volume of a cell of the lattice of points, and 1 when the rank is 0. Each c
            <sub>p</sub> is the Tamagawa number at a bad prime p, the number of components of the curve’s reduction at p that are counted over 𝔽<sub>p</sub>; for
            the semistable curves here it is read off from the split or non-split reduction and the power of p in the discriminant. #E(ℚ)<sub>tors</sub> is the number
            of rational points of finite order. Sha, written Ш, is the group of curves related to E that have points over ℝ and modulo every prime power but no
            rational point; it is conjectured to be finite.
          </p>
          <p>
            <strong>The analytic order of Sha.</strong> Every term but Sha can be computed, so the quotient L<sup>(r)</sup>(E, 1)/r! · #E(ℚ)<sub>tors</sub>² / (Ω · R ·
            ∏ c<sub>p</sub>) is called the analytic order of Sha: what the formula says #Sha must be. What is proved: when the analytic rank is 0 or 1, the rank
            equals it and Sha is finite (Gross and Zagier 1986, Kolyvagin 1988–89, using modularity), and for many such curves the full formula, Sha included, has
            been proved prime by prime. In general, and for every curve of analytic rank 2 or more, the formula is a prediction. The Lean proof of December 2026 (see{' '}
            <Link href="/birch-swinnerton-dyer/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            ) covers the rank and the finiteness of Sha for every curve, but not this formula over ℚ.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Curve After Curve"
          theme="amber"
          description={
            <p>
              Let the table fill, one curve at a time, and watch every dot land on a perfect square. Switch the plot to the distance from a square to see how close,
              and select a row to find its curve.
            </p>
          }
        />
        <CurveAfterCurve />
        <DeepDive title="Why the answer is a square" accentColor="amber">
          <p>
            <strong>A whole number at all.</strong> The left side of the formula is a value of an analytic function computed from point counts. The right side
            multiplies a transcendental-looking period by a regulator of logarithms of heights. Nothing forces their ratio, divided by the Tamagawa and torsion
            numbers, to be a whole number, unless the conjecture is true. That it comes out as 1.0000000000, 4.0000000000 or 16.0000000000, curve after curve, is
            some of the strongest evidence for the formula.
          </p>
          <p>
            <strong>Cassels’s pairing.</strong> In 1962 Cassels constructed a pairing on Sha, now called the Cassels–Tate pairing, with values in ℚ/ℤ. It is
            alternating, and it is non-degenerate when Sha is finite. A finite abelian group with a non-degenerate alternating pairing has the form A × A, so its order
            is a perfect square. The conjecture therefore predicts not only that the analytic order of Sha is a whole number, but that it is a square: 1, 4, 9, 16, …,
            never 2 or 3.
          </p>
          <p>
            <strong>The tables.</strong> Cremona’s tables of elliptic curves compute the analytic order of Sha for every curve of conductor up to 500,000: in every
            case it comes out a perfect square. The curves with Sha of order 4, 9 and 16 here, 571a1, 182b3 and 210e8, are early examples from those tables. See{' '}
            <Link href="/birch-swinnerton-dyer/the-missing-points" className={LINK}>
              Points That Are Not There
            </Link>{' '}
            for what the elements of Sha look like.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Isogeny Balance"
          theme="amber"
          description={
            <p>
              Switch between the three curves of conductor 11 and watch the weights on the first pan change while the balance stays level. Then choose “one piece at
              a time” to see that any single piece would tip it.
            </p>
          }
        />
        <TheIsogenyBalance />
        <DeepDive title="Isogenies and the invariance of the formula" accentColor="amber">
          <p>
            <strong>Isogenies.</strong> An isogeny is a map from one elliptic curve to another, given by rational functions, that respects addition and has a finite
            kernel. Its degree is the size of the kernel. The three curves 11a1, 11a2 and 11a3 are linked by isogenies of degree 5 defined over ℚ: 11a1 is linked to
            each of the other two by one.
          </p>
          <p>
            <strong>The same L-function.</strong> Isogenous curves have the same number of points modulo every good prime, so the same a<sub>p</sub> and the same
            L-function; the table in the demo checks this for every prime up to 100, and the tests up to 200. Faltings (1983) proved the converse: two curves over ℚ
            with the same L-function are isogenous. So the left side of the formula is the same for all three curves, and the formula predicts that the right side
            is too, even though its pieces differ: the torsion is 5, 1 and 5, the Tamagawa number 5, 1 and 1, and the period changes by a factor of 5 each time.
          </p>
          <p>
            <strong>Cassels’s theorem.</strong> Cassels proved in 1965 that the quotient in the conjecture, the product of the right side’s terms divided by the
            leading term, is invariant under isogeny. So whether the formula holds depends only on the isogeny class. Here, with Sha trivial for all three curves,
            the demo sees the invariance directly: Ω · ∏ c<sub>p</sub> / #E(ℚ)<sub>tors</sub>² equals L(E, 1) = 0.2538418608… for each of them. See also{' '}
            <Link href="/langlands-program/modularity" className={LINK}>
              modularity in the Langlands Program module
            </Link>
            , which matches curves such as 11a1 with modular forms.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The conjecture predicts L⁽ʳ⁾(E, 1)/r! = Ω · R · ∏ c<sub>p</sub> · #Sha / #E(ℚ)<sub>tors</sub>², not only the rank.</li>
          <li>Every term but Sha can be computed, so solving for it gives the analytic order of Sha, a prediction.</li>
          <li>For all 16 curves here it is within 10⁻⁶ of a perfect square, as Cassels’s pairing requires of a finite Sha.</li>
          <li>Isogenous curves share an L-function and split it differently among the other terms; Cassels proved the formula’s quotient isogeny-invariant.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
