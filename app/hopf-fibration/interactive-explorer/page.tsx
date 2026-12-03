'use client';

import { HopfFibrationPageLayout } from '@/components/HopfFibration/HopfFibrationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { InteractiveFibrationExplorer } from '@/components/HopfFibration/InteractiveFibrationExplorer';
import { FullFibrationViewer } from '@/components/HopfFibration/FullFibrationViewer';

export default function InteractiveExplorerPage() {
  return (
    <HopfFibrationPageLayout slug="interactive-explorer">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Build Your Own Fibration
        </h2>
        <p className="text-foreground/80">
          Your turn: place points on the sphere and build the Hopf fibration one circle
          at a time.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Point-and-Click Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the map of S² (top edge north pole, bottom edge south pole) and each point&apos;s
          fiber appears in the 3D view. Click along a row to build a torus, down a column to
          get circles growing toward a line, or scatter points and see that every pair links.
        </p>
        <InteractiveFibrationExplorer />
        <DeepDive title="Build Your Own Fibration" accentColor="purple">
          <p>
            Click anywhere on the equirectangular map of S² to place a base point.
            The corresponding Hopf fiber instantly appears in the 3D viewer below.
            Build up your own collection of fibers and watch the structure emerge.
          </p>
          <p>
            Try clicking along a latitude line to see a torus form. Click scattered
            points to see how fibers from distant base points still link with each other.
          </p>
          <p>
            <strong>Try this:</strong> Click a vertical line of points (same longitude,
            varying latitude) to see a family of linked circles that grow from the
            unit circle at the top toward a near-line at the bottom.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Complete Picture
        </h2>
        <p className="text-foreground/80 mb-4">
          For comparison, here is the full fibration with evenly spaced base points.
          The mathematical structure you built by hand in the explorer above is the
          same structure — just more densely sampled.
        </p>
        <FullFibrationViewer />
      </section>

      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Where to Go from Here
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Generalizations</strong> — There are Hopf fibrations S⁷ → S⁴ and S¹⁵ → S⁸ using quaternions and octonions</li>
          <li><strong>Physics</strong> — The Hopf fibration appears in the Bloch sphere representation of qubits in quantum mechanics</li>
          <li><strong>Geometry</strong> — It connects to the theory of fiber bundles, principal bundles, and gauge theory in physics</li>
        </ul>
      </section>
    </HopfFibrationPageLayout>
  );
}
