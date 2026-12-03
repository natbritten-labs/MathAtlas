'use client';

import { HopfFibrationPageLayout } from '@/components/HopfFibration/HopfFibrationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { StereographicProjectionDemo } from '@/components/HopfFibration/StereographicProjectionDemo';
import { SingleFiberViewer } from '@/components/HopfFibration/SingleFiberViewer';

export default function StereographicProjectionPage() {
  return (
    <HopfFibrationPageLayout slug="stereographic-projection">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From S³ to R³
        </h2>
        <p className="text-foreground/80">
          The 3-sphere lives in four dimensions, out of sight. Stereographic projection brings
          it into the 3D space we can see, and turns every Hopf fiber into a circle.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Comparing Views
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle the Stereographic projection box to switch between a shadow of S³ (three of
          its four coordinates) and the true projection. Move the latitude slider and watch
          fibers near the projection point stretch toward infinity.
        </p>
        <StereographicProjectionDemo />
        <DeepDive title="From S³ to R³" accentColor="purple">
          <p>
            We cannot directly see the 3-sphere — it lives in 4-dimensional space.
            To visualize it, we use <strong>stereographic projection</strong>, which maps
            all of S³ (minus one point) faithfully into ordinary 3D space R³.
          </p>
          <p>
            The projection is <em>conformal</em> (angle-preserving), which means circles
            on S³ map to circles in R³. This is why Hopf fibers appear as beautiful circles
            after projection, not distorted curves.
          </p>
          <p>
            Toggle between viewing the fibers on S³ (using only three of the four
            coordinates) and the full stereographic projection. Notice how the
            projection spreads fibers out from a compact ball into the full space,
            with fibers near the projection point stretching toward infinity.
          </p>
          <p>
            <strong>Key insight:</strong> Stereographic projection maps circles to circles
            (or to straight lines, when the circle passes through the projection point).
            The fiber of the south pole passes through this point, which is why it appears
            as a straight line.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Formula
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick base points from the menu and watch how the fiber&apos;s size and position
          change. The formulas that draw each circle are in the drawer below.
        </p>
        <SingleFiberViewer />
        <DeepDive title="The Formula" accentColor="purple">
          <p>
            Given a point on S² with spherical coordinates (θ, φ), the corresponding
            Hopf fiber on S³ is parameterized by t ∈ [0, 2π):
          </p>
          <div className="bg-gray-800 rounded-lg p-4 font-mono text-sm text-gray-200 overflow-x-auto">
            <p>(x₁, y₁, x₂, y₂) = (cos(θ/2)cos(t), cos(θ/2)sin(t), sin(θ/2)cos(t+φ), sin(θ/2)sin(t+φ))</p>
          </div>
          <p>
            The stereographic projection from S³ ⊂ R⁴ to R³ removes one dimension:
          </p>
          <div className="bg-gray-800 rounded-lg p-4 font-mono text-sm text-gray-200">
            <p>(x, y, z, w) → (x, y, z) / (1 - w)</p>
          </div>
          <p>
            Together these formulas produce the circles you see in the 3D viewer.
            Explore how the fiber shape changes as you vary the base point.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Stereographic projection</strong> maps S³ → R³ conformally, turning fibers into visible circles</li>
          <li><strong>Circles map to circles</strong> — the conformality of the projection preserves the circular shape of fibers</li>
          <li><strong>One fiber becomes a line</strong> — the fiber passing through the projection point maps to a straight line</li>
        </ul>
      </section>
    </HopfFibrationPageLayout>
  );
}
