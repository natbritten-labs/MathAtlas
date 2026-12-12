import React from 'react';
import type { Metadata } from 'next';
import { FrontierGeometryPageLayout } from '@/components/FrontierGeometry/FrontierGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GridCircles } from '@/components/FrontierGeometry/UnitDistances/GridCircles';
import { UnitVectorSums } from '@/components/FrontierGeometry/UnitDistances/UnitVectorSums';
import { ExponentRace } from '@/components/FrontierGeometry/UnitDistances/ExponentRace';
import { gridPairCount, r2 } from '@/lib/frontier-geometry/unit-distance';

export const metadata: Metadata = {
  title: 'The Unit Distance Problem | Frontier Geometry | MathAtlas',
  description:
    'Erdős conjectured in 1946 that the square grid essentially maximises unit distances among n points. In May 2026 an OpenAI model produced a counterexample with n^(1+δ) unit distances, and Will Sawin pushed δ to 0.014.',
};

const NEAREST = gridPairCount(10, 1);
const R2_1105 = r2(1105);

export default function UnitDistancesPage() {
  return (
    <FrontierGeometryPageLayout slug="unit-distances">
      <PageHeader title="The Unit Distance Problem" theme="orange">
        <p>
          Put n points in the plane. How many pairs can be exactly one unit apart? For eighty years
          the answer was believed to be barely more than n. In May 2026 an AI model showed it is
          not.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Erdős’s Grid"
          theme="orange"
          description={
            <p>
              Choose a distance and a grid size, and click points to see their circles. A distance
              that can be written as a sum of two squares in many ways wins once the grid is large.
            </p>
          }
        />
        <GridCircles />
        <DeepDive title="Why the Grid Is So Good" accentColor="orange">
          <p>
            Paul Erdős posed the problem in 1946. Write u(n) for the largest number of unit distances
            n points can have. A row of points gives n − 1. A square grid with nearest neighbours as
            the unit gives about 2n (a 10 × 10 grid has {NEAREST}). Neither is anywhere near the
            trivial ceiling of n²/2, and the real question is how far above linear you can go.
          </p>
          <p>
            Erdős’s trick is to stop using the nearest neighbours. Take an L × L grid and a number m,
            and count pairs at distance √m. Each such pair is an integer vector (a, b) with a² + b² =
            m, so the count is driven by r₂(m), the number of ways of writing m as a sum of two
            squares. Fermat and Jacobi tell you exactly what that is: r₂(m) is four times the excess
            of divisors of m that are 1 mod 4 over those that are 3 mod 4. Multiply together many
            primes that are 1 mod 4 — 5, 13, 17, 29, … — and r₂ doubles with each new prime: 1105 =
            5 · 13 · 17 already has {R2_1105} representations.
          </p>
          <p>
            Balancing m against the size of the grid gives Erdős’s lower bound u(n) ≥ n<sup>1 + c / log
            log n</sup>. The exponent creeps above 1 by an amount that shrinks to zero as n grows, so the
            grid’s count is n<sup>1+o(1)</sup>: more than linear, but less than n<sup>1+δ</sup> for any fixed δ.
            Erdős conjectured that this was essentially the truth.
          </p>
          <p>
            The best upper bound is O(n<sup>4/3</sup>), due to Spencer, Szemerédi and Trotter in 1984. The
            cleanest proof, by Székely, draws a unit circle around every point, treats the circles as
            a drawing of a graph, and applies the crossing lemma: two unit circles cross at most
            twice, so too many point-circle incidences would force more crossings than the drawing
            can have. For forty years nobody has improved either bound in a way that changed the
            exponent.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Project a Lattice"
          theme="orange"
          description={
            <p>
              Each point is a sum of unit steps in k directions. Switch between unrelated and related
              directions and watch the unit pairs per point.
            </p>
          }
        />
        <UnitVectorSums />
        <DeepDive title="What the 2026 Construction Does" accentColor="orange">
          <p>
            On 20 May 2026 OpenAI announced that an internal model had produced point sets with at
            least n<sup>1+δ</sup> unit distances for a fixed δ &gt; 0, disproving the conjecture. OpenAI
            researchers Mark Sellke and Mehtaab Sawhney asked outside mathematicians, among them Daniel
            Litt, to check it. Soon after, nine
            mathematicians (Alon, Bloom, Gowers, Litt, Sawin, Shankar, Tsimerman, Wang and Wood)
            posted a short, human-verified digest of the proof (arXiv:2605.20695), and pointed out
            that its methods
            trace back to work of Ellenberg and Venkatesh, of Golod and Shafarevich, and of Hajir,
            Maire and Ramakrishna.
          </p>
          <p>
            The demo above is the right picture, made far more extreme. A point that is a sum of
            unit steps has a unit-distance neighbour for every step you can add or remove, so the
            more independent unit directions you have, the more unit pairs. With k unrelated
            directions you get at most k unit pairs per point: linear, no better than a row. The gain
            has to come from arithmetic: directions that are related, so that sums collide and the
            same point is reached many ways.
          </p>
          <p>
            The construction works in a CM field: a number field K of large degree that is a
            totally imaginary quadratic extension of a totally real field. Its ring of integers,
            embedded in all of its complex coordinates at once, is a lattice in ℂ<sup>f</sup>. The key input
            is a huge supply of elements u with |u| = 1 in every complex embedding — in a CM field,
            being on the unit circle in one embedding forces it in all of them. Adding such a u moves
            every coordinate by a unit-length step, so a window of the lattice contains many pairs
            that differ by one. Project the window to a single complex coordinate and those pairs
            become unit distances in the plane.
          </p>
          <p>
            Everything hinges on making the degree f large while keeping the field’s root
            discriminant bounded, so that the lattice stays well-shaped. Class field towers, whose
            existence Golod and Shafarevich proved in 1964, supply exactly such fields. The digest
            computes the exponent this gives as about 1 + 6 × 10⁻³⁸ — tiny, but a fixed constant,
            which is all a disproof needs.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Race of Exponents"
          theme="orange"
          description={
            <p>
              Drag the number of points up and watch the grid’s exponent drain toward zero while the
              new constructions stay put.
            </p>
          }
        />
        <ExponentRace />
        <DeepDive title="What Is Settled, and What Is Not" accentColor="orange">
          <p>
            Settled: Erdős’s conjecture is false. There is a fixed δ &gt; 0 with u(n) ≥ n<sup>1+δ</sup> for
            infinitely many n, and the argument has been checked by professional number theorists
            and combinatorialists, not only by its authors. Will Sawin optimised the choice of
            number fields and obtained more than n<sup>1.014</sup> unit distances (arXiv:2605.20579).
          </p>
          <p>
            Not settled: the true exponent. It now lies somewhere between 1.014 and 4/3, and nothing
            in the new argument suggests where. The constructions only win for absurdly large n — the
            grid’s exponent drops below 0.014 only once ln ln n passes about 50 — so for any
            configuration you could draw, the grid is still the champion.
          </p>
          <p>
            It is worth being careful about the source. This was one of several mathematical claims
            OpenAI made in 2026, and they have had very different levels of scrutiny. This one is
            the best vetted: a short proof, human-digested, and confirmed by independent experts.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The square grid gives n<sup>1 + c/log log n</sup> unit distances, using numbers with many representations as a² + b².</li>
          <li>Erdős conjectured nothing beats n<sup>1+δ</sup> for every δ &gt; 0; the upper bound has been n<sup>4/3</sup> since 1984.</li>
          <li>An OpenAI model’s 2026 construction projects a number-field lattice to the plane and gets n<sup>1+δ</sup> for fixed δ.</li>
          <li>Sawin’s refinement gives exponent 1.014; the true exponent is still unknown.</li>
        </ul>
      </SummaryCard>
    </FrontierGeometryPageLayout>
  );
}
