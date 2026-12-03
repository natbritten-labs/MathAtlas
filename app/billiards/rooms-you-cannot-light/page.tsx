import React from 'react';
import type { Metadata } from 'next';
import { BilliardsPageLayout } from '@/components/Billiards/BilliardsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PenroseRoom } from '@/components/Billiards/Rooms/PenroseRoom';
import { DarkRoom } from '@/components/Billiards/Rooms/DarkRoom';
import { LatticeLemma } from '@/components/Billiards/Rooms/LatticeLemma';

export const metadata: Metadata = {
  title: 'Rooms You Cannot Light | Mathematical Billiards | MathAtlas',
  description:
    'The illumination problem: can a single candle light every point of a mirrored room? Penrose’s curved room with dark regions, Tokarsky’s polygonal room with a dark point, and the 2016 theorem of Lelièvre, Monteil and Weiss.',
};

export default function RoomsYouCannotLightPage() {
  return (
    <BilliardsPageLayout slug="rooms-you-cannot-light">
      <PageHeader title="Rooms You Cannot Light" theme="emerald">
        <p>
          Line every wall of a room with mirrors and light one candle. Does the light reach every point?
          Ernst Straus asked in the 1950s. Light rays are billiard paths, so this is a billiard
          question — and the answer is no, in two very different ways.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Penrose’s Room"
          theme="emerald"
          description={
            <p>
              Drag the candle around this room with curved walls. From the corridor, the four pockets
              stay black however long you wait. From a pocket, the corridor does.
            </p>
          }
        />
        <PenroseRoom />
        <DeepDive title="Why the Pockets Stay Dark" accentColor="emerald">
          <p>
            The room is built from half-ellipses, and uses the fact from the first lesson: in an
            ellipse, a ray that crosses the segment between the foci reflects back across that segment,
            and a ray that misses the segment keeps missing it. The corridor opens into each half
            exactly between the foci, and the pockets open into it exactly outside them. Light from the
            corridor can only enter a half between the foci, so it can only leave between them, back
            into the corridor. The pockets are never reached.
          </p>
          <p>
            Lionel Penrose and his son Roger published this room as a puzzle in 1958. Its dark regions
            have positive area — you could stand in one. That depends on the curved walls: the
            focusing property is special to ellipses.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Dark Point in a Polygon"
          theme="emerald"
          description={
            <p>
              A room with 24 straight walls. With the candle at P, every part of the room is lit, but
              the single point Q never is. Fire a laser from P along any lattice direction and see where
              it ends.
            </p>
          }
        />
        <DarkRoom />
        <DeepDive title="Tokarsky’s Construction" accentColor="emerald">
          <p>
            Can a room with straight walls have a dark spot? For decades nobody knew. In 1995 George
            Tokarsky built a 26-sided room in which a candle at one point cannot light another point,
            and in 1997 David Castro found one with 24 sides. The room in this demo follows Tokarsky’s
            recipe; it was found by a short computer search for this page, and every condition of the
            argument is checked by the module’s tests.
          </p>
          <p>
            The recipe: build the room from copies of the right isosceles triangle, arranged so that
            the only tiling vertices inside the room are 45° corners of type A, and every other vertex
            on the wall is a genuine corner of it. Put the candle and the target at two A points. The next demo
            shows why light from one can never reach the other.
          </p>
          <p>
            The dark point is a point, not a region. Light reaches every neighbourhood of Q — the
            picture shows Q’s surroundings fully lit — but no ray arrives at Q itself. A ray that
            happens to hit a corner exactly has nowhere defined to go, and in the convention used here
            it stops.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Lattice Argument"
          theme="emerald"
          description={
            <p>
              The plane tiled by mirror images of one triangle. Pick any copy of P’s kind of corner as a
              target, and the straight line from P runs into a different kind of corner first.
            </p>
          }
        />
        <LatticeLemma />
        <DeepDive title="Everything Is Illuminated" accentColor="emerald">
          <p>
            Unfold any light path in the room and it becomes a straight line in the tiled plane, from P
            to some copy of Q. Both are A points, at (odd, even) coordinates, so the step between them
            has both coordinates even. Divide by their greatest common divisor: the reduced step cannot
            have both coordinates even, so the first lattice point on the line is a B point or a C
            point. In the room that point is a corner, and the light stops there.
          </p>
          <p>
            How dark can a polygonal room be? In 2016 Samuel Lelièvre, Thierry Monteil and Barak Weiss
            proved, for any polygon whose angles are rational multiples of π, that a candle anywhere
            lights all but finitely many points. Their paper is titled “Everything is illuminated”. The
            proof unfolds the room into a translation surface and uses the Eskin–Mirzakhani–Mohammadi
            theorem from the previous lesson. For polygons with irrational angles, the question is still
            open.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Light rays in a mirrored room are billiard paths, so illumination is a billiard problem.</li>
          <li>Penrose’s curved room uses the focal property of ellipses to keep whole regions dark.</li>
          <li>Tokarsky’s polygonal rooms hide a single dark point, using a lattice-parity argument.</li>
          <li>In rational polygons, a candle lights all but finitely many points (Lelièvre–Monteil–Weiss, 2016).</li>
        </ul>
      </SummaryCard>
    </BilliardsPageLayout>
  );
}
