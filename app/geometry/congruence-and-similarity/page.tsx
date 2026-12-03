import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ThreeFacts } from '@/components/Geometry/Similarity/ThreeFacts';
import { ScaleIt } from '@/components/Geometry/Similarity/ScaleIt';
import { SimilarTrianglesAtWork } from '@/components/Geometry/Similarity/SimilarTrianglesAtWork';

export const metadata: Metadata = {
  title: 'Congruence and Similarity | Geometry and Trigonometry | MathAtlas',
  description:
    'Which three facts pin a triangle down, and which do not? Lock three facts and drag the corners, enlarge figures and watch area grow as k² and volume as k³, and measure a pyramid by its shadow.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function CongruenceAndSimilarityPage() {
  return (
    <GeometryPageLayout slug="congruence-and-similarity">
      <PageHeader title="Congruence and Similarity" theme="blue">
        <p>
          Two figures are congruent if one can be moved onto the other exactly, and similar if one is an enlargement of
          the other. A triangle has six measurements, three sides and three angles, but you never need all six: three
          well-chosen facts pin it down. Which three?
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Three Facts"
          theme="blue"
          description={
            <p>
              Choose three facts to keep and drag the corners: the triangle can only move in ways that keep them true. Try
              SSA and AAA, the two choices that let it change.
            </p>
          }
        />
        <ThreeFacts />
        <DeepDive title="Euclid’s congruence theorems" accentColor="blue">
          <p>
            Euclid proves the side–angle–side case as Proposition 4 of Book I of the <em>Elements</em>: if two
            triangles have two sides equal and the angles between them equal, they are equal in every respect. His proof
            is by <em>superposition</em>: pick the first triangle up and lay it on the second, and since the angle and
            the two sides fit, the whole of it must fit. Later readers were uneasy about proving things by moving
            figures, and David Hilbert, in his <em>Foundations of Geometry</em> (1899), took a form of SAS as an axiom
            instead. Euclid then proves SSS as I.8, and ASA and AAS together as I.26.
          </p>
          <p>
            Each case is a construction that can come out only one way. For SSS, put down side c as AB; C must be b
            from A and a from B, so it lies where a circle of radius b about A crosses a circle of radius a about B.
            Above AB there is exactly one such point, and the circles meet at all only if each side is shorter than the
            other two together. For ASA, two rays leave the ends of AB at the given angles and meet once, provided the
            angles add up to less than 180°. AAS reduces to ASA because the third angle is 180° minus the other two.
          </p>
          <p>
            SSA fails, and the demo shows why. Put angle A at a corner and C at distance b along one arm. B must be on
            the other arm and a from C, so it lies where a circle of radius a about C crosses that arm. Let h be the
            distance from C to the arm. If a is shorter than h, the circle misses: no triangle. If a equals h, it
            touches: one, with a right angle at B. If a is between h and b, it crosses twice, and both crossings are on
            the arm: two different triangles with the same three facts. If a is at least b, the second crossing is
            behind A, and only one triangle is left. The two triangles of the ambiguous case fit together into one
            isosceles triangle with apex C, so their angles at B add up to 180°: one acute, one obtuse.
          </p>
          <p>
            That explains RHS, which is SSA rescued. If the given angle is a right angle, a triangle cannot have a second,
            obtuse angle as well, so the second crossing is never a triangle, and the right angle, the hypotenuse and one
            side fix it. AAA fixes only the shape. Congruence is really about distance: two figures are congruent when a
            motion that keeps every distance the same carries one onto the other, and the flip counts as one. See
            also:{' '}
            <Link href="/geometry/transformations" className={LINK}>
              Transformations
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Scale It"
          theme="blue"
          description={
            <p>
              Slide the scale factor and compare the ratios of perimeters, areas and volumes. Then enlarge an animal until
              its legs give way.
            </p>
          }
        />
        <ScaleIt />
        <DeepDive title="Lengths, areas and volumes" accentColor="blue">
          <p>
            Enlarging a figure by a factor k from a centre O sends each point P to the point k times as far from O along
            the same line. Every length in the figure is multiplied by k, and every angle is unchanged: that is what
            similar means. Perimeters, being lengths, go up by k too.
          </p>
          <p>
            Areas go up by k². For a square this is just counting: a square of side k holds k × k unit squares. For any
            other figure, cut it into tiny squares (or, near a curved edge, nearly squares). Each one becomes a square k
            times as wide, with k² times the area, and adding up the pieces gives k² times the whole. Euclid has the
            triangle case as Book VI, Proposition 19 (similar triangles are in the “duplicate ratio” of their sides), and
            Book XII, Proposition 2, proves that circles are to each other as the squares on their diameters. Volumes go
            up by k³ in the same way, with tiny cubes. So a cake tin twice as wide and just as deep needs four times the
            batter, not twice.
          </p>
          <p className={FORMULA}>length × k, &nbsp; area × k², &nbsp; volume × k³</p>
          <p>
            Galileo drew the consequence in his <em>Two New Sciences</em> (1638). The weight of an animal goes with its
            volume, but the strength of a bone goes with the area of its cross-section. Enlarge an animal by k and its
            weight grows by k³ while its strength grows only by k², so the stress in its bones grows by k. A giant
            built in the proportions of a person would break its own bones; to stand, a big animal needs
            disproportionately thick legs. Galileo drew a bone three times as long as another and thickened it until it
            would serve the larger animal. That is the elephant’s shape, and why an ant manages on legs like threads.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Similar Triangles at Work"
          theme="blue"
          description={
            <p>
              Drag the Sun and find the pyramid’s height from a stick’s shadow. Then cut two rays with parallel lines, and
              move an object in front of a pinhole camera.
            </p>
          }
        />
        <SimilarTrianglesAtWork />
        <DeepDive title="Equal angles, proportional sides" accentColor="blue">
          <p>
            Two triangles with the same angles have their sides in proportion: Euclid, Book VI, Proposition 4. The
            reason is the intercept theorem (Book VI, Proposition 2): a line drawn parallel to one side of a triangle
            cuts the other two sides in the same ratio. Slide the smaller triangle into the corner of the larger, so
            that they share an angle; equal angles at the other corners make the third sides parallel, and the intercept
            theorem then gives the proportion. Euclid proves the intercept theorem by comparing areas of triangles with
            the same height. In France it is called Thales’ theorem, and in Germany the <em>Strahlensatz</em>.
          </p>
          <p>
            Similar triangles measure what cannot be reached. The story goes that Thales of Miletus, in the sixth
            century BCE, found the height of a pyramid from its shadow. It comes to us from much later writers:
            Diogenes Laërtius says that Thales waited until his own shadow was as long as he was tall, and in
            Plutarch’s version he set up a stick and used the proportion. Sunlight arrives in parallel rays, so the stick
            and its shadow and the pyramid and its shadow make two triangles with the same angles, and
          </p>
          <p className={FORMULA}>pyramid’s height ÷ pyramid’s shadow = stick ÷ stick’s shadow</p>
          <p>
            The pyramid’s shadow has to be measured from the point under the apex, the centre of the base, so half the
            base is added to the part of the shadow that can be paced out. The same reasoning places the image in a
            pinhole camera or an eye, and turns a distance on a map into a distance on the ground. The ratios of the
            sides of a right-angled triangle depend only on its angles, and the next lessons give them names: sine,
            cosine and tangent. See also:{' '}
            <Link href="/geometry/the-unit-circle" className={LINK}>
              The Unit Circle
            </Link>{' '}
            and{' '}
            <Link href="/geometry/solving-triangles" className={LINK}>
              Solving Triangles
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>SSS, SAS, ASA, AAS and RHS each fix a triangle: it can be moved or flipped, but not changed.</li>
          <li>SSA can fit two triangles, and AAA fixes only the shape: a whole family of sizes.</li>
          <li>Enlarge by k and lengths grow by k, areas by k² and volumes by k³.</li>
          <li>Equal angles give proportional sides, which lets a shadow measure a pyramid.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
