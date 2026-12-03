'use client';

import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { UpperHalfPlaneGeodesics } from '@/components/HyperbolicGeometry/UpperHalfPlane/UpperHalfPlaneGeodesics';
import { HorocycleVisualizer } from '@/components/HyperbolicGeometry/UpperHalfPlane/HorocycleVisualizer';
import { ModelComparisonSplitView } from '@/components/HyperbolicGeometry/UpperHalfPlane/ModelComparisonSplitView';
import { PSL2RTransformExplorer } from '@/components/HyperbolicGeometry/UpperHalfPlane/PSL2RTransformExplorer';

export default function UpperHalfPlanePage() {
  return (
    <HyperbolicGeometryPageLayout slug="upper-half-plane">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Half-Plane of Infinite Depth
        </h2>
        <p className="text-foreground/80 mb-4">
          Here all of hyperbolic space lives above the x-axis. The closer you get to
          that axis, the more each step stretches, so you never reach it.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Geodesics in the Upper Half-Plane
        </h2>
        <p className="text-foreground/80 mb-4">
          Click pairs of points to draw geodesics. Line two points up vertically to
          get a straight line; otherwise you get a semicircle on the x-axis.
        </p>
        <UpperHalfPlaneGeodesics />
        <DeepDive title="A Half-Plane of Infinite Depth" accentColor="indigo">
          <p>
            The upper half-plane model places all of hyperbolic space in the region
            y &gt; 0. The metric ds = |dz|/y means that near the x-axis (the
            &quot;boundary at infinity&quot;), distances stretch without bound &mdash; a
            finite Euclidean step near y = 0 corresponds to a vast hyperbolic
            journey. Geodesics are vertical lines and semicircles centered on the
            x-axis.
          </p>
          <p>
            This model is the natural home for the group PSL(2, R) of Mobius
            transformations with real coefficients, and is central to the theory
            of modular forms, Fuchsian groups, and Teichmuller spaces.
          </p>
        </DeepDive>
        <DeepDive title="Geodesics in the Upper Half-Plane" accentColor="indigo">
          <p>
            Click pairs of points to draw geodesics. When two points share the same
            x-coordinate, the geodesic is a vertical line. Otherwise, it is a
            semicircle centered on the x-axis. The background shading shows the
            hyperbolic metric distortion: darker regions near the boundary represent
            the stretching of distances where ds = |dz|/y.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Horocycles &amp; Equidistant Curves
        </h2>
        <p className="text-foreground/80 mb-4">
          Horocycles are &quot;circles of infinite radius&quot;. Watch them appear as
          horizontal lines and as circles touching the x-axis, then toggle to
          equidistant curves to compare.
        </p>
        <HorocycleVisualizer />
        <DeepDive title="Horocycles &amp; Equidistant Curves" accentColor="indigo">
          <p>
            Horocycles are &quot;circles of infinite radius&quot; &mdash; curves
            equidistant from an ideal point on the boundary. In the upper half-plane,
            horocycles through the point at infinity are horizontal lines y = const,
            while horocycles at finite boundary points are circles tangent to the
            x-axis. Toggle to see equidistant curves (loci at constant distance
            from a geodesic) for comparison.
          </p>
          <p>
            <strong>Horocycles</strong> &mdash; Horizontal lines and circles
            tangent to the boundary are the &quot;circles of infinite radius,&quot;
            crucial for understanding parabolic isometries
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Model Comparison: Poincare Disk vs. Half-Plane
        </h2>
        <p className="text-foreground/80 mb-4">
          Click in either view to place points and draw geodesics. The same figure
          appears in the other model: angles match, distances reshape.
        </p>
        <ModelComparisonSplitView />
        <DeepDive title="Model Comparison: Poincare Disk vs. Half-Plane" accentColor="indigo">
          <p>
            The Poincare disk and the upper half-plane are two windows into the
            same hyperbolic geometry, connected by the Cayley transform. Click in
            either view to place points and draw geodesics &mdash; the corresponding
            figure appears simultaneously in the other model, demonstrating how
            the conformal map preserves angles but reshapes distances.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          PSL(2, R) Transformation Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the four matrix entries and watch the map move a grid of geodesics.
          See whether it comes out elliptic, parabolic, or hyperbolic.
        </p>
        <PSL2RTransformExplorer />
        <DeepDive title="PSL(2, R) Transformation Explorer" accentColor="indigo">
          <p>
            Every orientation-preserving isometry of the upper half-plane is a
            Mobius transformation T(z) = (az + b) / (cz + d) with real coefficients
            and ad &minus; bc = 1. Adjust the four matrix entries to see the
            transformation act on a grid of geodesics in real time. The
            classification &mdash; elliptic, parabolic, or hyperbolic &mdash;
            determines the qualitative dynamics.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The metric ds = |dz|/y puts the x-axis infinitely far away.</li>
          <li>Geodesics are vertical lines and semicircles centered on the x-axis.</li>
          <li>Horocycles are horizontal lines and circles tangent to the x-axis.</li>
          <li>Its isometries form the matrix group PSL(2, R).</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
