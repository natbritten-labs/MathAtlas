import React from 'react';
import type { Metadata } from 'next';
import { BilliardsPageLayout } from '@/components/Billiards/BilliardsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EllipseCaustics } from '@/components/Billiards/Ellipse/EllipseCaustics';
import { PonceletPorism } from '@/components/Billiards/Ellipse/PonceletPorism';
import { PhasePortrait } from '@/components/Billiards/shared/PhasePortrait';

export const metadata: Metadata = {
  title: 'Circles and Ellipses | Mathematical Billiards | MathAtlas',
  description:
    'Billiards in a circle and an ellipse: caustics, the conserved quantity that keeps every path on a hidden curve, Poncelet’s porism, Birkhoff’s phase portrait, and the Birkhoff conjecture that only ellipses behave this well.',
};

export default function CirclesAndEllipsesPage() {
  return (
    <BilliardsPageLayout slug="circles-and-ellipses">
      <PageHeader title="Circles and Ellipses" theme="emerald">
        <p>
          A ball on a frictionless table travels in straight lines and bounces with the angle in equal
          to the angle out. In a circle or an ellipse, that rule produces perfect order: every path
          hugs a hidden curve, for ever.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Hidden Curve"
          theme="emerald"
          description={
            <p>
              Press inside the table and drag to launch a ball. However long it runs, its path stays
              tangent to one curve that shares the table’s foci.
            </p>
          }
        />
        <EllipseCaustics />
        <DeepDive title="Caustics and a Conserved Quantity" accentColor="emerald">
          <p>
            In a circle the story is short. Every bounce leaves at the same angle to the wall, so every
            chord is the same length and sits the same distance from the centre. The chords all touch a
            smaller circle, the <em>caustic</em> (the word for a curve that rays of light pile up
            along). If the angle is a rational fraction of a full turn the path closes into a star
            polygon; otherwise it never closes, and it fills the ring between the caustic and the wall.
          </p>
          <p>
            An ellipse hides the same structure less obviously. Its caustics are the conics with the
            same foci: smaller ellipses, and hyperbolas. A path that passes between the two foci always
            passes between them, and stays tangent to one hyperbola; a path that passes outside the
            foci always passes outside, tangent to one smaller ellipse. A path through one focus
            reflects through the other, which is why an elliptical room whispers. The quantity λ in
            the demo picks out which conic it is, and the bounce rule never changes it, just as energy
            never changes for a planet.
          </p>
          <p>
            A billiard is called <em>integrable</em> when, like this, there is a conserved quantity
            for every orbit. The circle and the ellipse are the only known convex tables that are
            integrable all the way out to the wall.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Poncelet’s Porism"
          theme="emerald"
          description={
            <p>
              Tune the caustic so that one path closes after a few bounces. Then slide its starting
              point round the table: every other path tangent to the same caustic closes too.
            </p>
          }
        />
        <PonceletPorism />
        <DeepDive title="A Theorem from a Prison Camp" accentColor="emerald">
          <p>
            Jean-Victor Poncelet was a French army engineer captured during Napoleon’s retreat from
            Moscow in 1812. As a prisoner in Saratov he rebuilt projective geometry from memory, and
            published it in 1822. One result is his <em>porism</em>: take two conics, one inside the
            other, and draw a polygon whose corners lie on the outer one and whose sides touch the
            inner one. If the polygon closes up for one starting corner, it closes up for every
            starting corner, with the same number of sides.
          </p>
          <p>
            For two confocal conics this is a statement about billiards, because a billiard path in an
            ellipse is exactly such a polygon, its sides tangent to the caustic. The demo finds the
            caustic for a chosen rotation number once, by bisection, and then launches every other path
            honestly. The gap between start and finish stays at rounding level all the way round.
          </p>
          <p>
            The modern explanation goes through elliptic curves. The pairs (corner, tangent line) form
            an elliptic curve, a torus, and one bounce is a fixed rotation of that torus. A rotation
            that returns after q steps from one point returns after q steps from every point.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Birkhoff’s Phase Portrait"
          theme="emerald"
          description={
            <p>
              Record each bounce as a point: where it hit, and the angle it left at. Orderly tables draw
              curves. Click the portrait to launch your own orbit.
            </p>
          }
        />
        <PhasePortrait tables={['circle', 'ellipse']} />
        <DeepDive title="The Birkhoff Conjecture" accentColor="emerald">
          <p>
            George Birkhoff made billiards a model problem for dynamics in the 1920s. The trick in the
            demo is his: forget the flight between bounces and keep only the sequence of impacts, as
            points of a cylinder (position round the wall, angle). In the circle each orbit is a
            horizontal line. In the ellipse the lines bend, and an eye-shaped island appears around the
            orbit that bounces along the short axis; the boundary between circling and crossing orbits
            is the orbit through the foci.
          </p>
          <p>
            For any smooth, strictly convex table, Lazutkin showed in 1973 that some caustics survive
            near the wall, so the top and bottom of the portrait always contain curves. Birkhoff (with
            Poritsky) asked whether any table other than an ellipse is integrable throughout. Misha
            Bialy proved in 1993 that if every orbit lies on a curve, the table is a circle. Avila, De
            Simoi and Kaloshin (2016) and Kaloshin and Sorrentino (2018) proved that a table close
            enough to an ellipse and integrable near its wall must be an ellipse. In 2022 Bialy and
            Mironov proved the conjecture for centrally symmetric tables, under a condition on how far
            the curves extend. The general case is still open.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>In a circle every chord touches a smaller circle; rational angles close, irrational ones fill a ring.</li>
          <li>In an ellipse every path stays tangent to one confocal ellipse or hyperbola, its caustic.</li>
          <li>Poncelet’s porism: if one path tangent to a caustic closes, they all do.</li>
          <li>Ellipses are conjectured to be the only integrable convex tables; 2016–2022 results settle important cases.</li>
        </ul>
      </SummaryCard>
    </BilliardsPageLayout>
  );
}
