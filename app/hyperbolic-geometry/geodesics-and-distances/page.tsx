'use client';

import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { GeodesicTracerMultiModel } from '@/components/HyperbolicGeometry/GeodesicsAndDistances/GeodesicTracerMultiModel';
import { HyperbolicCircleGrowth } from '@/components/HyperbolicGeometry/GeodesicsAndDistances/HyperbolicCircleGrowth';
import { HyperbolicLawOfCosines } from '@/components/HyperbolicGeometry/GeodesicsAndDistances/HyperbolicLawOfCosines';
import { VoronoiInHyperbolicSpace } from '@/components/HyperbolicGeometry/GeodesicsAndDistances/VoronoiInHyperbolicSpace';

export default function GeodesicsAndDistancesPage() {
  return (
    <HyperbolicGeometryPageLayout slug="geodesics-and-distances">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Shortest Paths in Curved Space
        </h2>
        <p className="text-foreground/80 mb-4">
          In hyperbolic space the shortest path bends, and distances grow
          exponentially. Circles, triangles, and neighborhoods all behave in ways a
          flat-world eye does not expect.
        </p>
      </section>

      {/* Demo 1: Geodesic Tracer Multi-Model */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Geodesic Tracer: Four Models at Once
        </h2>
        <p className="text-foreground/80 mb-4">
          Click two points in the Poincare disk (top-left) to draw a geodesic in all
          four models. Draw one near the edge: the equal-length segments bunch up in
          the disks but stay even on the hyperboloid.
        </p>
        <GeodesicTracerMultiModel />
        <DeepDive title="Shortest Paths in Curved Space" accentColor="indigo">
          <p>
            In Euclidean geometry, the shortest path between two points is always a
            straight line. In hyperbolic space, &ldquo;straight&rdquo; takes on a
            richer meaning: geodesics curve through space following the intrinsic
            metric, appearing as circular arcs in the Poincare disk, semicircles in
            the upper half-plane, chords in the Klein model, and great hyperbolas on
            the hyperboloid. Distances grow exponentially near the boundary, causing
            circles, triangles, and Voronoi cells to behave in ways that defy
            Euclidean intuition.
          </p>
        </DeepDive>
        <DeepDive title="Geodesic Tracer: Four Models at Once" accentColor="indigo">
          <p>
            Click two points in the Poincare disk (top-left) to draw a geodesic.
            The same path is simultaneously displayed in the upper half-plane, Klein
            disk, and hyperboloid models. Color-coded segments mark equal
            hyperbolic-length intervals, revealing how the metric stretches
            differently in each representation.
          </p>
          <p>
            <strong>Geodesics across models</strong> — The same shortest path
            appears as a circular arc (Poincare), semicircle (half-plane), chord
            (Klein), or intersection curve (hyperboloid), but the hyperbolic
            length is identical in every model
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Hyperbolic Circle Growth */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Circle Growth
        </h2>
        <p className="text-foreground/80 mb-4">
          Use the radius slider to watch a circle swell, and compare its growth curves
          with the Euclidean ones side by side.
        </p>
        <HyperbolicCircleGrowth />
        <DeepDive title="Hyperbolic Circle Growth" accentColor="indigo">
          <p>
            A circle of hyperbolic radius r centered at the origin fits inside the
            Poincare disk with Euclidean radius tanh(r/2). Its circumference
            C&nbsp;=&nbsp;2&pi;&thinsp;sinh(r) and area
            A&nbsp;=&nbsp;2&pi;(cosh(r)&minus;1) both grow exponentially, dwarfing
            the Euclidean formulas at large radii. Use the slider to watch circles
            swell and compare the growth curves side by side.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Hyperbolic Law of Cosines */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Law of Cosines
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the three vertices and watch the side lengths, angles, and deficit
          update. The law of cosines is checked live as you move.
        </p>
        <HyperbolicLawOfCosines />
        <DeepDive title="Hyperbolic Law of Cosines" accentColor="indigo">
          <p>
            Drag the three vertices of a hyperbolic triangle to explore side lengths,
            angles, and the angular deficit. The hyperbolic law of cosines
            cosh(c)&nbsp;=&nbsp;cosh(a)&thinsp;cosh(b)&nbsp;&minus;&nbsp;sinh(a)&thinsp;sinh(b)&thinsp;cos(C)
            is verified numerically in real time. The area of any hyperbolic triangle
            equals &pi;&nbsp;&minus;&nbsp;(A+B+C), which is always positive and
            bounded by &pi;.
          </p>
          <p>
            <strong>Key insight:</strong> In hyperbolic geometry, the angle sum of
            every triangle is strictly less than &pi;. The &ldquo;missing&rdquo;
            angle is exactly the triangle&apos;s area, a fact with no Euclidean
            analogue.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Voronoi in Hyperbolic Space */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Voronoi Diagram in Hyperbolic Space
        </h2>
        <p className="text-foreground/80 mb-4">
          Click inside the disk to place seeds, then drag them. Cells near the edge
          look huge but cover about the same hyperbolic area.
        </p>
        <VoronoiInHyperbolicSpace />
        <DeepDive title="Voronoi Diagram in Hyperbolic Space" accentColor="indigo">
          <p>
            Click inside the disk to place seed points. Each pixel is colored by
            whichever seed is closest in the hyperbolic metric. Because the metric
            inflates near the boundary, cells near the edge look much larger in the
            Euclidean picture even though they span similar hyperbolic areas. Drag
            seeds to reshape cells in real time.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>One geodesic looks different in each model but has the same length.</li>
          <li>Circle circumference and area grow exponentially with the radius.</li>
          <li>Every triangle&apos;s angle sum falls short of &pi; by its area.</li>
          <li>Voronoi cells look warped because the metric stretches toward the edge.</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
