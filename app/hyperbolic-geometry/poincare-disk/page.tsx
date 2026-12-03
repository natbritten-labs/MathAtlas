'use client';

import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PoincareDiskGeodesicDrawer } from '@/components/HyperbolicGeometry/PoincareDisk/PoincareDiskGeodesicDrawer';
import { HyperbolicDistanceExplorer } from '@/components/HyperbolicGeometry/PoincareDisk/HyperbolicDistanceExplorer';
import { HyperbolicCompassAndRuler } from '@/components/HyperbolicGeometry/PoincareDisk/HyperbolicCompassAndRuler';
import { EscherCircleLimitExplorer } from '@/components/HyperbolicGeometry/PoincareDisk/EscherCircleLimitExplorer';

export default function PoincareDiskPage() {
  return (
    <HyperbolicGeometryPageLayout slug="poincare-disk">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          An Infinite Plane Inside a Circle
        </h2>
        <p className="text-foreground/80 mb-4">
          The whole infinite hyperbolic plane fits inside this circle. The edge is
          infinitely far away, and straight lines show up as arcs.
        </p>
      </section>

      {/* Demo 1: Geodesic Drawer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Geodesic Drawer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click pairs of points to draw geodesics. Draw several through one point
          and watch them fan out, then try some near the edge.
        </p>
        <PoincareDiskGeodesicDrawer />
        <DeepDive title="An Infinite Plane Inside a Circle" accentColor="indigo">
          <p>
            The Poincare disk model maps the entire infinite hyperbolic plane into
            the interior of a unit circle. Distances grow without bound as you
            approach the boundary, and straight lines (geodesics) appear as
            circular arcs that meet the boundary at right angles. This conformal
            model preserves angles, making it ideal for understanding hyperbolic
            geometry visually — and it was the model that inspired M.C. Escher&apos;s
            famous Circle Limit woodcuts.
          </p>
          <p>
            <strong>Conformal model</strong> — Angles are preserved, so
            perpendicularity and angle measurement work just like in Euclidean
            geometry
          </p>
        </DeepDive>
        <DeepDive title="Geodesic Drawer" accentColor="indigo">
          <p>
            In the Poincare disk, geodesics are circular arcs perpendicular to the
            boundary circle. Click pairs of points inside the disk to draw
            geodesics. Notice how arcs that look &ldquo;bent&rdquo; in Euclidean
            terms are actually the shortest paths in hyperbolic space.
          </p>
          <p>
            Draw several geodesics through the same
            point and observe how they fan out. Try drawing geodesics near the
            boundary — they become nearly tangent to the circle, reflecting the
            infinite distance to the edge.
          </p>
          <p>
            <strong>Geodesics</strong> — Shortest paths in the Poincare disk are
            circular arcs perpendicular to the boundary, or diameters through
            the center
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Hyperbolic Distance Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Distance Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag two points and compare their Euclidean and hyperbolic distances. Near
          the center they agree; near the edge, a tiny step becomes an enormous one.
        </p>
        <HyperbolicDistanceExplorer />
        <DeepDive title="Hyperbolic Distance Explorer" accentColor="indigo">
          <p>
            Drag two points inside the disk to compare Euclidean distance |p - q|
            with hyperbolic distance d(p, q). Near the center, the two metrics
            nearly agree. Near the boundary, a tiny Euclidean step corresponds to
            an enormous hyperbolic distance — the metric blows up as 2/(1 - r&sup2;).
          </p>
          <p>
            <strong>Hyperbolic distance</strong> — Grows logarithmically near
            the boundary; a Euclidean inch at the edge represents infinite
            hyperbolic distance
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Compass and Ruler */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Compass &amp; Ruler
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a tool to draw geodesics, circles, midpoints, and perpendicular
          bisectors. Notice that the bisector is an arc, not a straight line.
        </p>
        <HyperbolicCompassAndRuler />
        <DeepDive title="Hyperbolic Compass &amp; Ruler" accentColor="indigo">
          <p>
            Classical Euclidean constructions have hyperbolic counterparts. Use
            this tool to perform geodesic constructions: draw geodesics, construct
            hyperbolic circles, find geodesic midpoints, and draw perpendicular
            bisectors — all computed exactly in the Poincare disk model.
          </p>
          <p>
            <strong>Key insight:</strong> The perpendicular bisector of a
            hyperbolic segment is the set of all points equidistant from both
            endpoints — just as in Euclidean geometry. But the bisector itself
            is a geodesic arc, not a straight line.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Escher Circle Limit */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Escher Circle Limit Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the tiling, motif, and palette, and turn on rotation. Every motif
          is the same hyperbolic size, even as they shrink toward the edge.
        </p>
        <EscherCircleLimitExplorer />
        <DeepDive title="Escher Circle Limit Explorer" accentColor="indigo">
          <p>
            M.C. Escher&apos;s Circle Limit series rendered a hyperbolic tiling
            with repeating motifs that shrink toward the boundary — each motif
            the same hyperbolic size, but appearing smaller in the Euclidean
            picture. This GPU-accelerated shader lets you explore {'{'}p, q{'}'} tilings
            with different motifs, color palettes, and automatic Mobius rotation.
          </p>
          <p>
            <strong>Escher tilings</strong> — Regular {'{'}p, q{'}'} tilings tile the
            hyperbolic plane when 1/p + 1/q &lt; 1/2, producing infinitely many
            congruent copies
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Geodesics are arcs that meet the boundary at right angles.</li>
          <li>Distances blow up near the edge, which is infinitely far away.</li>
          <li>The model is conformal: angles appear exactly as they are.</li>
          <li>{'{'}p, q{'}'} tilings fill the disk whenever 1/p + 1/q &lt; 1/2.</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
