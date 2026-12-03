'use client';

import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MobiusTransformPlayground } from '@/components/HyperbolicGeometry/MobiusTransformations/MobiusTransformPlayground';
import { IsometryClassifier } from '@/components/HyperbolicGeometry/MobiusTransformations/IsometryClassifier';
import { HyperbolicTranslationDemo } from '@/components/HyperbolicGeometry/MobiusTransformations/HyperbolicTranslationDemo';
import { CrossRatioInvariant } from '@/components/HyperbolicGeometry/MobiusTransformations/CrossRatioInvariant';

export default function MobiusTransformationsPage() {
  return (
    <HyperbolicGeometryPageLayout slug="mobius-transformations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Symmetries of Hyperbolic Space
        </h2>
        <p className="text-foreground/80 mb-4">
          M&ouml;bius transformations are the rigid motions of the Poincar&eacute;
          disk. They warp how things look while keeping every hyperbolic distance
          and angle exactly the same.
        </p>
      </section>

      {/* Demo 1: Mobius Transform Playground */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          M&ouml;bius Transform Playground
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the handle toward the edge and watch the tiling slide: tiles crowd
          together on one side and spread out on the other. Diamonds mark the fixed
          points.
        </p>
        <MobiusTransformPlayground />
        <DeepDive title="Symmetries of Hyperbolic Space" accentColor="indigo">
          <p>
            M&ouml;bius transformations are the isometries of the Poincar&eacute; disk &mdash;
            the distance-preserving maps that play the role rotations and translations play
            in Euclidean geometry. Every orientation-preserving isometry of the hyperbolic
            plane can be written as a M&ouml;bius transformation z &rarr; (az + b) / (cz + d),
            where the matrix lies in SU(1,1). These transformations fall into three families
            &mdash; elliptic (rotations), parabolic (horocyclic translations), and hyperbolic
            (axis translations) &mdash; classified by the trace of the matrix.
          </p>
        </DeepDive>
        <DeepDive title="M&ouml;bius Transform Playground" accentColor="indigo">
          <p>
            Drag the handle point inside the Poincar&eacute; disk to define a hyperbolic
            translation that moves the origin to that point. The entire tiling warps in
            real time, giving a visceral sense of how rigid motions in hyperbolic space
            distort Euclidean appearances while preserving hyperbolic distances and angles.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Isometry Classifier */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Isometry Classifier
        </h2>
        <p className="text-foreground/80 mb-4">
          Click inside the disk to place three source&ndash;target point pairs. The
          panel names the map that sends one triple to the other and shows its fixed
          points.
        </p>
        <IsometryClassifier />
        <DeepDive title="Isometry Classifier" accentColor="indigo">
          <p>
            Click inside the disk to place three source&ndash;target point pairs. The
            unique M&ouml;bius transformation mapping one triple to the other is computed
            automatically, and the info panel shows its matrix entries, trace, classification
            type, and geometric invariants. Fixed points are drawn directly on the disk.
          </p>
          <p>
            <strong>Three families</strong> &mdash; Elliptic (|tr| &lt; 2, rotation),
            parabolic (|tr| = 2, boundary-fixing), hyperbolic (|tr| &gt; 2, axis translation)
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Hyperbolic Translation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Translation
        </h2>
        <p className="text-foreground/80 mb-4">
          Step or animate the polygon along its axis. Every step is the same
          hyperbolic distance, yet the polygon seems to shrink and slow near the edge.
        </p>
        <HyperbolicTranslationDemo />
        <DeepDive title="Hyperbolic Translation" accentColor="indigo">
          <p>
            A polygon is translated step by step along a geodesic axis. Each step covers the
            same hyperbolic distance, yet in Euclidean terms the polygon appears to shrink and
            slow as it approaches the boundary &mdash; a direct consequence of the exponential
            growth of the metric near the ideal boundary.
          </p>
          <p>
            <strong>Key insight:</strong> The side graph shows that while hyperbolic
            displacement grows linearly with each step, the Euclidean displacement from
            the origin decays exponentially &mdash; the conformal factor compresses
            everything near the boundary.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Cross-Ratio Invariant */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cross-Ratio Invariance
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the four points, then sweep the rotation slider. All four points move,
          but the cross-ratio holds perfectly steady.
        </p>
        <CrossRatioInvariant />
        <DeepDive title="Cross-Ratio Invariance" accentColor="indigo">
          <p>
            The cross-ratio of four points is a fundamental projective invariant: it does
            not change under any M&ouml;bius transformation. Drag the four points freely to
            see the cross-ratio update, then sweep the rotation slider to apply a smooth
            M&ouml;bius transform &mdash; all four points move, but the cross-ratio holds
            perfectly steady.
          </p>
          <p>
            <strong>Cross-ratio invariance</strong> &mdash; The cross-ratio of four points
            is preserved under all M&ouml;bius transformations, linking hyperbolic geometry
            to projective geometry
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Every orientation-preserving isometry of the disk is a M&ouml;bius transformation.</li>
          <li>The trace sorts them into elliptic, parabolic, and hyperbolic.</li>
          <li>Equal hyperbolic steps look exponentially smaller near the edge.</li>
          <li>The cross-ratio of four points never changes.</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
