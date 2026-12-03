import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DigitsAndHeight } from '@/components/BSD/Heights/DigitsAndHeight';
import { TheCanonicalHeight } from '@/components/BSD/Heights/TheCanonicalHeight';
import { TheLatticeOfPoints } from '@/components/BSD/Heights/TheLatticeOfPoints';

export const metadata: Metadata = {
  title: 'Measuring Points | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'The height of a rational point measures how many digits it takes to write down. Watch the naive height of nP grow like n², compute the canonical Néron–Tate height two ways, see it act as a quadratic form, and draw the rational points of curves of rank 1 to 4 as a lattice whose cell volume is the regulator.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function MeasuringPointsPage() {
  return (
    <BsdPageLayout slug="measuring-points">
      <PageHeader title="Measuring Points" theme="amber">
        <p>
          The height of a rational point measures how many digits it takes to write it down. Its canonical version, the Néron–Tate height, behaves exactly like the square of
          a length, so the rational points of infinite order sit in space like the points of a lattice. The area of one cell of that lattice, the regulator, is a term in the
          Birch and Swinnerton-Dyer formula.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Digits and Height"
          theme="amber"
          description={
            <p>
              Press Play and watch the fractions for nP grow: the bars track n² times a fixed number, ĥ(P). Then switch to Doubling and press Double once more to reach 128P in
              seven steps, and compare the three values of ĥ(P) at the bottom.
            </p>
          }
        />
        <DigitsAndHeight />
        <DeepDive title="The naive height and the canonical height" accentColor="amber">
          <p>
            <strong>Naive height.</strong> On an equation with whole-number coefficients, a rational point has x = a/d² in lowest terms, and its naive height is h(P) = log
            max(|a|, d²): roughly the number of digits needed to write x, times log 10. Only finitely many points have height below any given bound, because there are only
            finitely many fractions of bounded size (Northcott’s theorem in general). Doubling a point roughly quadruples its height: h(2P) = 4h(P) + O(1), with a bounded error that depends only on the curve. So the digits of nP grow like n², and the demo shows that h(nP) − n²ĥ(P) stays bounded.
          </p>
          <p>
            <strong>The canonical height.</strong> Because h(2P) − 4h(P) is bounded by a constant depending only on the curve, the sequence h(2<sup>k</sup>P)/4<sup>k</sup>{' '}
            converges, with error at most that constant over 4<sup>k</sup>. Its limit ĥ(P) is the canonical height, constructed by Néron and by Tate in the 1960s. It differs
            from h by a bounded amount, satisfies ĥ(nP) = n²ĥ(P) exactly, and is never negative. It is 0 exactly for the points of finite order: those have only finitely
            many multiples, so their heights stay bounded and ĥ = 0; conversely, a point with ĥ(P) = 0 has all its multiples of bounded height, hence finitely many of them.
          </p>
          <p>
            <strong>Normalisation.</strong> This module uses the normalisation of the LMFDB and Cremona’s tables, in which ĥ is built from log max(|a|, d²), the scale used in
            the Birch and Swinnerton-Dyer formula. Some books define it with ½ log, which halves every height and divides a rank-r regulator by 2<sup>r</sup>. The number for
            37a1 here, 0.0511114…, is the LMFDB’s regulator of that curve, which for rank 1 is just ĥ of the generator.
          </p>
          <p>
            <strong>How it is computed.</strong> The limit is useless in practice, since the digits quadruple at every doubling. Instead ĥ is split into local heights, one for
            each prime and one for the real numbers: the local height at a prime p, for a point that reduces to a smooth point modulo p, is just the contribution of p to the
            denominator d, and the real local height is a rapidly converging series of Tate’s. Silverman’s 1988 paper on computing heights gives the corrections at bad
            primes. The first value in the comparison is computed that way; the second is the limit itself, which agrees to about as many digits as seven doublings allow.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Canonical Height"
          theme="amber"
          description={
            <p>
              Each cell is a point aP + bQ on the rank-2 curve 389a1, coloured by its height computed from the point itself. Toggle the ellipses on and off, then tap two cells
              to compare the height of each with the formula and test the parallelogram law on them.
            </p>
          }
        />
        <TheCanonicalHeight />
        <DeepDive title="The height pairing" accentColor="amber">
          <p>
            <strong>From a height to a pairing.</strong> Define ⟨P, Q⟩ = ½(ĥ(P + Q) − ĥ(P) − ĥ(Q)), so that ⟨P, P⟩ = ĥ(P). The naive height satisfies the parallelogram law up to a bounded error, and the limit removes the error, so ĥ satisfies it exactly: ĥ(P + Q) + ĥ(P − Q) = 2ĥ(P) + 2ĥ(Q), the identity that characterises squared lengths. It forces the pairing to be symmetric and bilinear, so ĥ is a
            quadratic form: ĥ(aP + bQ) = a²ĥ(P) + 2ab⟨P, Q⟩ + b²ĥ(Q). The demo computes both sides of that identity independently, the left from an exact point with
            dozens of digits, the right from three numbers.
          </p>
          <p>
            <strong>A lattice.</strong> Mordell’s theorem says E(ℚ) is finitely generated: E(ℚ) ≅ ℤ<sup>r</sup> × (torsion). The pairing vanishes on torsion, so it lives on
            E(ℚ) modulo torsion, a copy of ℤ<sup>r</sup>. It is positive there, and since only finitely many points have height below any bound, it extends to a positive
            definite inner product on ℝ<sup>r</sup> in which E(ℚ)/torsion sits as a lattice. The level sets of ĥ are then ellipses (for rank 2) or ellipsoids, as the demo
            shows.
          </p>
          <p>
            <strong>The regulator.</strong> For generators P<sub>1</sub>, …, P<sub>r</sub> of E(ℚ) modulo torsion, the regulator is R = det(⟨P<sub>i</sub>, P<sub>j</sub>⟩).
            A different choice of generators is P′ = UP for an integer matrix U with det U = ±1, and the new matrix is UMU<sup>T</sup>, with determinant (det U)²det M = det
            M. So R depends only on the curve. For 389a1 it is 0.152460…, and the next demo draws the lattice whose cell has area √R.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Lattice of Points"
          theme="amber"
          description={
            <p>
              The rational points of 389a1, placed so that a dot’s squared distance from O is its height. Apply the basis moves to skew the shaded cell, watch its area stay
              fixed, then press Reduce. Switch to rank 1, 3 or 4 to see the same idea in other dimensions.
            </p>
          }
        />
        <TheLatticeOfPoints />
        <DeepDive title="The regulator in the formula" accentColor="amber">
          <p>
            <strong>What it measures.</strong> The Birch and Swinnerton-Dyer formula predicts L<sup>(r)</sup>(E, 1)/r! = Ω · R · ∏ c<sub>p</sub> · #Sha / (#E(ℚ)
            <sub>tors</sub>)². The regulator R is the squared volume of one cell of the lattice of points: it measures how spread out the rational points are. A small
            regulator means a dense lattice, with many points of small height; a large one means that even the simplest points take many digits. For a curve of rank 0 there
            are no generators, the matrix is empty, and R = 1 by convention, so the term drops out of the formula.
          </p>
          <p>
            <strong>Reduction.</strong> In two dimensions Lagrange and Gauss found the algorithm the demo runs: subtract from the longer vector the nearest whole multiple of
            the shorter, swap if that made it shorter, and repeat. It ends with a basis of shortest vectors. In higher dimensions the LLL algorithm of Lenstra, Lenstra and
            Lovász (1982) finds a nearly reduced basis quickly, and it is a standard tool for replacing generators by smaller ones.
          </p>
          <p>
            <strong>Higher rank.</strong> For rank 3 and 4 the lattice lives in three- or four-dimensional space, and the demo can only show a shadow of it, but the
            determinant is computed in full. The rank-4 tab computes the regulator of 234446a1 from the heights of its four generators. Lattices in general, and the question of
            how densely their points can be packed, are the subject of the{' '}
            <Link href="/sphere-packing/lattices" className={LINK}>
              lattices lesson in Sphere Packing
            </Link>
            ; see also{' '}
            <Link href="/birch-swinnerton-dyer/a-few-points-make-all" className={LINK}>
              A Few Points Make All of Them
            </Link>{' '}
            for how the generators are found.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The naive height of nP grows like n² times a fixed number, the canonical height ĥ(P).</li>
          <li>ĥ can be computed two independent ways, from local heights or as the limit h(2ᵏP)/4ᵏ, and they agree.</li>
          <li>ĥ is a positive definite quadratic form, so the points of infinite order form a lattice with squared lengths ĥ.</li>
          <li>The regulator is the determinant of the height pairing, the squared volume of one cell; it does not depend on the basis.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
