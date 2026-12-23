import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SearchForPoints } from '@/components/BSD/Generators/SearchForPoints';
import { EveryPointFromGenerators } from '@/components/BSD/Generators/EveryPointFromGenerators';
import { TheRank } from '@/components/BSD/Generators/TheRank';

export const metadata: Metadata = {
  title: 'A Few Points Make All of Them | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Mordell proved that every rational point on an elliptic curve comes from finitely many by chords and tangents. Search for points exactly, write every point found as a combination of generators, and meet the rank: the number the Birch and Swinnerton-Dyer conjecture is about.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function AFewPointsMakeAllPage() {
  return (
    <BsdPageLayout slug="a-few-points-make-all">
      <PageHeader title="A Few Points Make All of Them" theme="amber">
        <p>
          Mordell proved in 1922 that every rational point on an elliptic curve can be reached from finitely many by chords and tangents.
          The number of independent points of infinite order needed is the rank. It is the number the Birch and Swinnerton-Dyer conjecture
          is about, and there is no method proved always to compute it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Search for Points"
          theme="amber"
          description={
            <p>
              Choose a curve, set how far to search and press Play: the box of fractions fills and every rational point found drops onto the
              curve. Try 11a1 at the largest setting, then 5077a1.
            </p>
          }
        />
        <SearchForPoints />
        <DeepDive title="Mordell’s theorem, and why searching is not enough" accentColor="amber">
          <p>
            <strong>Mordell and Weil.</strong> In 1922 Louis Mordell proved that the rational points of an elliptic curve E over ℚ form a
            finitely generated group: there are finitely many points from which every other is reached by adding and subtracting. André Weil
            extended the theorem in his thesis of 1928 to abelian varieties over any number field, and the group E(ℚ) is called the
            Mordell–Weil group. By the structure theorem for finitely generated abelian groups, E(ℚ) ≅ ℤ<sup>r</sup> ⊕ T, where T, the
            torsion, is the finite set of points of finite order and r ≥ 0 is the rank. The proof has two halves: a <em>weak</em> theorem,
            that E(ℚ)/2E(ℚ) is finite, proved by a descent; and the height, which shrinks by a factor of about four when a point is halved,
            so that repeatedly subtracting a fixed list of representatives and halving lands in a finite set of points of small height.
          </p>
          <p>
            <strong>The search.</strong> On an equation with whole-number coefficients, the x-coordinate of a rational point is always u/v²
            in lowest terms, so the points with naive height log max(|u|, v²) at most log H all lie in the box |u| ≤ H, v ≤ √H. For each x
            there, y solves a quadratic whose discriminant, multiplied by v⁶, is the whole number 4u³ + b<sub>2</sub>u²v² + 2b<sub>4</sub>uv⁴
            + b<sub>6</sub>v⁶, so x carries rational points exactly when that number is a perfect square. The search is complete for its box
            and blind outside it.
          </p>
          <p>
            <strong>Why that is hard.</strong> A curve of rank 1 can have a generator of enormous height: for curves of conductor around
            10⁴ the generator can need dozens of digits. A search of any practical size then finds nothing, though the curve has infinitely many points. Proving that a list is complete, or that there are no
            points of infinite order at all, needs a different tool, the descent of{' '}
            <Link href="/birch-swinnerton-dyer/the-missing-points" className={LINK}>
              lesson 10
            </Link>
            . See also{' '}
            <Link href="/algebraic-geometry/elliptic-curves" className={LINK}>
              elliptic curves in Algebraic Geometry
            </Link>{' '}
            for the group law over the real numbers, and{' '}
            <Link href="/birch-swinnerton-dyer/chords-and-tangents" className={LINK}>
              Chords and Tangents
            </Link>{' '}
            for the same law in exact fractions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Every Point From Generators"
          theme="amber"
          description={
            <p>
              Every point the search found sits on the integer lattice of coefficients. Click a lattice point to build that combination of
              the generators exactly, or click a row of the table to see where a point lives.
            </p>
          }
        />
        <EveryPointFromGenerators />
        <DeepDive title="Choosing generators, and proving they generate" accentColor="amber">
          <p>
            <strong>Not unique.</strong> Generators of the free part are a basis of a lattice, and any other basis is obtained from it by
            a matrix in GL<sub>r</sub>(ℤ), a whole-number matrix with determinant ±1. On 389a1, for instance, G<sub>1</sub> and
            G<sub>1</sub> + G<sub>2</sub> generate just as well as G<sub>1</sub> and G<sub>2</sub>. The canonical height ĥ is a positive
            definite quadratic form on E(ℚ)/T, so the points form a genuine lattice in r-dimensional space, and tables such as Cremona’s and
            the LMFDB usually choose a basis that is Minkowski-reduced for it: vectors as short as possible, so the generators are the points
            of smallest height that still generate.
          </p>
          <p>
            <strong>Finding coefficients.</strong> The height pairing ⟨P, Q⟩ = ½(ĥ(P + Q) − ĥ(P) − ĥ(Q)) is an inner product, and points of
            finite order pair to zero with everything. So if P = Σ n<sub>i</sub>G<sub>i</sub> + T then ⟨P, G<sub>j</sub>⟩ =
            Σ n<sub>i</sub>⟨G<sub>i</sub>, G<sub>j</sub>⟩ for each j: a linear system whose solution, rounded, gives the n<sub>i</sub>. The demo solves it in
            floating point and then checks P − Σ n<sub>i</sub>G<sub>i</sub> exactly against the list of torsion points.
          </p>
          <p>
            <strong>Proving a set generates.</strong> The naive and canonical heights differ by a bounded amount, and Silverman gave an
            explicit bound for h − ĥ in terms of the coefficients of the curve. If the points found did not generate, then subtracting the
            nearest point of the lattice they span from a missing point would leave a missing point of canonical height at most a bound
            computed from that lattice. Silverman’s bound turns this into a box of naive height, a finite search, and finding nothing new
            there proves that the points generate. This, with refinements,
            is how the generators in the LMFDB are certified.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Rank"
          theme="amber"
          description={
            <p>
              Step through the curves of smallest conductor with ranks 0 to 4 and compare their generators and height matrices. Then open
              the second view and tick points of 389a1 to see when the determinant collapses.
            </p>
          }
        />
        <TheRank />
        <DeepDive title="What is known about ranks" accentColor="amber">
          <p>
            <strong>Is the rank computable?</strong> A search gives a lower bound; a descent gives an upper bound, the rank of a Selmer group; and when the two meet, the rank
            is known. They fail to meet exactly when the Tate–Shafarevich group (Sha) has elements of the order the descent uses, and
            no published theorem rules that out for every curve. If Sha is always finite, descents of higher and higher order eventually
            meet the search, so the rank is computable. A Lean proof posted in December 2026 and not yet refereed says that it is; see{' '}
            <Link href="/birch-swinnerton-dyer/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
          <p>
            <strong>Small ranks, large records.</strong> For most curves the rank found is 0 or 1, and the curves of smallest conductor
            with ranks 2, 3 and 4 have conductors 389, 5077 and 234446. Larger ranks need special constructions: the record is a curve with
            at least 29 independent points, found by Noam Elkies and Zev Klagsbrun in 2024. Whether ranks are bounded is itself open; see
            also{' '}
            <Link href="/birch-swinnerton-dyer/how-ranks-behave" className={LINK}>
              How Ranks Behave
            </Link>
            .
          </p>
          <p>
            <strong>The regulator.</strong> The determinant of the height matrix of a basis does not depend on which basis is chosen,
            because a change of basis in GL<sub>r</sub>(ℤ) has determinant ±1. It is the regulator, the square of the volume of one cell
            of the lattice of points, and it is one term of the Birch and Swinnerton-Dyer formula; the lesson on{' '}
            <Link href="/birch-swinnerton-dyer/measuring-points" className={LINK}>
              measuring points
            </Link>{' '}
            builds it carefully. The conjecture predicts that the rank, found here from points, equals a number read off from a function
            built from counting points modulo primes, which the next lessons construct.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Mordell (1922): every rational point is built from finitely many by chords and tangents, E(ℚ) ≅ ℤ<sup>r</sup> ⊕ T.</li>
          <li>The rank r is the number of independent points of infinite order; the generators are a basis of a lattice.</li>
          <li>A search finds every point up to a height and nothing beyond it, so it cannot prove a list complete.</li>
          <li>Points are dependent exactly when the determinant of their height matrix is zero; for a basis, it is the regulator.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
