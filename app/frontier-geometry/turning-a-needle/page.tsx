import React from 'react';
import type { Metadata } from 'next';
import { FrontierGeometryPageLayout } from '@/components/FrontierGeometry/FrontierGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { NeedleTurn } from '@/components/FrontierGeometry/Kakeya/NeedleTurn';
import { KahaneSet } from '@/components/FrontierGeometry/Kakeya/KahaneSet';
import { FiniteFieldKakeya } from '@/components/FrontierGeometry/Kakeya/FiniteFieldKakeya';

export const metadata: Metadata = {
  title: 'Turning a Needle | Frontier Geometry | MathAtlas',
  description:
    'Kakeya’s needle problem: a needle can be turned around in arbitrarily small area, yet Hong Wang and Joshua Zahl proved in 2025 that every Kakeya set in three dimensions has full dimension 3.',
};

export default function TurningANeedlePage() {
  return (
    <FrontierGeometryPageLayout slug="turning-a-needle">
      <PageHeader title="Turning a Needle" theme="orange">
        <p>
          How much room do you need to turn a needle around? In the plane, as little area as you
          like. Yet in 2025 Hong Wang and Joshua Zahl proved that in three dimensions the set it
          sweeps can never be thin.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Two Ways to Turn"
          theme="orange"
          description={
            <p>
              A unit needle makes a half-turn in a triangle and in a deltoid. Follow the white dot
              to see it end up reversed.
            </p>
          }
        />
        <NeedleTurn />
        <DeepDive title="Kakeya’s Question" accentColor="orange">
          <p>
            In 1917 Sōichi Kakeya asked for the smallest region in which a unit needle can be
            turned through 180°. A disc of diameter 1 works, with area π/4 ≈ 0.785. Gyula Pál showed
            in 1920 that among convex regions the best is the equilateral triangle of height 1, with
            area 1/√3 ≈ 0.577. The needle pivots at a corner, slides to the next corner, and
            repeats.
          </p>
          <p>
            Without convexity you can do better. The deltoid, a three-cusped curve traced by a point
            on a circle rolling inside another three times its size, has area π/8 ≈ 0.393, and the
            needle glides round inside it, always touching the curve. Kakeya suspected this was
            optimal.
          </p>
          <p>
            It is not, and in fact nothing is. Abram Besicovitch had already built a set of measure
            zero containing a unit segment in every direction, answering a question in integration
            theory, and in 1928 he adapted it to Kakeya’s problem. A needle can be turned around in
            a region of area less than any ε you name. The region becomes a thin tangle of spikes,
            and the needle has to travel a long way, but the area can be made as small as you like.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Set With No Area"
          theme="orange"
          description={
            <p>
              Raise the stage and watch the area fall. Then drag the direction: a full-height
              segment is always there.
            </p>
          }
        />
        <KahaneSet />
        <DeepDive title="Small Area, Full Dimension" accentColor="orange">
          <p>
            This construction is Jean-Pierre Kahane’s, from 1969. Take the Cantor set C of numbers
            whose base-4 digits are all 0 or 3. Put C on the bottom edge and a half-size copy on the
            top edge, and join every point below to every point above. The run of a segment from
            (x, 0) to (y/2, 1) is y/2 − x, and its base-4 digits are 1.5 times one of −2, −1, 0, 1.
            Four consecutive values are enough to fill an interval, so the runs cover all of [−1,
            1/2].
          </p>
          <p>
            Every horizontal slice of the limit set is a projection of the four-corner Cantor set
            C × C. That set is a scattered dust of total length zero in almost every direction,
            which is Besicovitch’s projection theorem. So almost every slice has length zero, and
            the set has area zero.
          </p>
          <p>
            Measure zero is not the same as small in every sense. Roy Davies proved in 1971 that any
            set in the plane containing a segment in every direction has Hausdorff dimension 2: it
            is as large as the plane itself in the sense of dimension. The Kakeya conjecture says the
            same holds in every dimension: a set in ℝⁿ containing a unit segment in every direction
            has dimension n. It sits underneath some of the central open problems in harmonic
            analysis, including the restriction conjecture, which is why so much work has gone
            into it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Kakeya Sets in a Finite World"
          theme="orange"
          description={
            <p>
              Over a finite field every line is a row of q points. Step through the directions and
              compare the set’s size with Dvir’s bound.
            </p>
          }
        />
        <FiniteFieldKakeya />
        <DeepDive title="Dvir in 2008, Wang and Zahl in 2025" accentColor="orange">
          <p>
            In 1999 Thomas Wolff proposed a model problem: replace ℝⁿ by 𝔽<sub>q</sub>ⁿ, the n-dimensional
            space over a finite field with q elements, and ask how few points a set can have if it
            contains a full line in every direction. Zeev Dvir settled it in 2008 with an argument
            short enough to sketch here. If a set K has fewer than C(q + n − 1, n) points, some
            nonzero polynomial of degree at most q − 1 vanishes on all of K. Restricted to any line in
            K it vanishes at q points, more than its degree, so it vanishes on the whole line. Then
            its top-degree part vanishes at every direction vector, hence everywhere, and a nonzero
            polynomial of degree below q cannot vanish on the whole space. So K has at least C(q + n − 1, n) ≈ qⁿ/n! points, a fixed
            fraction of the space.
          </p>
          <p>
            The real problem is much harder, because ℝ has no analogue of the counting that makes
            polynomials work so well over a finite field. In three dimensions Wolff proved in 1995
            that a Kakeya set has dimension at least 5/2, and for thirty years the improvements came
            in tiny increments. The modern approach works with thickened tubes rather than segments: for each
            of about δ⁻² well-separated directions, take a tube of radius δ, and show that the union
            cannot be much smaller than the whole region however the tubes are arranged.
          </p>
          <p>
            In February 2025 Hong Wang and Joshua Zahl posted a proof that every Kakeya set in ℝ³ has
            Hausdorff dimension 3 (arXiv:2502.17655), building on their earlier work on “sticky”
            Kakeya sets, where tubes pointing in nearby directions stay close together. From four dimensions
            up no refereed proof exists. A Lean proof released by OpenAI in October 2026 covers every dimension; it has been
            re-checked independently, by the outside reviewer MathVet, and is not yet refereed.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The best convex region for turning a unit needle is the triangle of height 1, with area 1/√3.</li>
          <li>Besicovitch showed a needle can be turned in any positive area, however small.</li>
          <li>Such sets still have full dimension: 2 in the plane (Davies 1971), 3 in space (Wang and Zahl 2025).</li>
          <li>Over finite fields, Dvir’s polynomial method shows Kakeya sets fill a fixed fraction of space.</li>
        </ul>
      </SummaryCard>
    </FrontierGeometryPageLayout>
  );
}
