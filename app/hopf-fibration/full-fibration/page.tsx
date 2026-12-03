'use client';

import { HopfFibrationPageLayout } from '@/components/HopfFibration/HopfFibrationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FullFibrationViewer } from '@/components/HopfFibration/FullFibrationViewer';
import { LatitudeFibersDemo } from '@/components/HopfFibration/LatitudeFibersDemo';

export default function FullFibrationPage() {
  return (
    <HopfFibrationPageLayout slug="full-fibration">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Seeing the Whole Picture
        </h2>
        <p className="text-foreground/80">
          Hundreds of circles, one for each sampled point on the sphere, woven together
          so tightly they fill space &mdash; and no two of them ever touch.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Full Fibration Viewer
        </h2>
        <p className="text-foreground/80 mb-4">
          Step from Sparse to Dense and orbit around the scene. At high density the nested
          tori become visible. Color marks each fiber&apos;s base point: hue for longitude,
          lightness for latitude.
        </p>
        <FullFibrationViewer />
        <DeepDive title="Seeing the Whole Picture" accentColor="purple">
          <p>
            Now we render many fibers simultaneously, one for each sampled point on S².
            Each fiber is colored by the position of its base point — longitude determines
            hue, latitude determines lightness. The result is one of the most beautiful
            structures in all of mathematics.
          </p>
          <p>
            Orbit around the scene to appreciate how the circles interweave. Despite
            being densely packed, no two fibers ever intersect — they fill space
            without collision.
          </p>
          <p>
            Increase the density to see more fibers. At high density, the torus-like
            structure of nested surfaces becomes visible — the 3-sphere is revealed
            as a continuous family of tori.
          </p>
          <p>
            <strong>Key insight:</strong> The rainbow coloring encodes the base point
            on S². Fibers with similar colors have nearby base points — the fibration
            is a <em>continuous</em> map.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Torus Decomposition
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the latitude slider to watch one torus of fibers morph. Set it to 90° to see
          the Clifford torus.
        </p>
        <LatitudeFibersDemo />
        <DeepDive title="Torus Decomposition" accentColor="purple">
          <p>
            Each latitude circle on S² contributes a torus of fibers. Drag the latitude
            to watch the torus morph. At the equator (θ = 90°) you see the
          <strong> Clifford torus</strong>, a flat torus that divides S³ into two
            congruent solid tori — one of the most remarkable facts in 3-sphere topology.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>No intersections</strong> — Despite filling all of S³, no two fibers ever cross</li>
          <li><strong>Continuity</strong> — Nearby base points on S² produce nearby fibers in S³</li>
          <li><strong>Clifford torus</strong> — The equatorial fibers form a flat torus that splits S³ in half</li>
        </ul>
      </section>
    </HopfFibrationPageLayout>
  );
}
