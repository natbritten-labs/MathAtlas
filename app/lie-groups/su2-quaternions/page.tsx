'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SU2ThreeSphere } from '@/components/LieGroups/SU2Quaternions/SU2ThreeSphere';
import { BeltTrick } from '@/components/LieGroups/SU2Quaternions/BeltTrick';
import { QuaternionRotationVisualizer } from '@/components/LieGroups/SU2Quaternions/QuaternionRotationVisualizer';
import { QuaternionVsEulerInterpolation } from '@/components/LieGroups/SU2Quaternions/QuaternionVsEulerInterpolation';

export default function SU2QuaternionsPage() {
  return (
    <LieGroupsPageLayout slug="su2-quaternions">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Double Cover of Rotations
        </h2>
        <p className="text-foreground/80">
          Unit quaternions cover every 3D rotation twice. That is why a plate on ribbons needs two
          full turns, not one, to come back untangled.
        </p>
      </section>

      {/* Demo 1: SU(2) as the 3-Sphere */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          SU(2) as the 3-Sphere
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn the camera around the 3-sphere, projected into 3D and colored by distance from the
          identity. Use the pair selector to highlight antipodal pairs q and &minus;q.
        </p>
        <SU2ThreeSphere />
        <DeepDive title="The Double Cover of Rotations" accentColor="rose">
          <p>
            <strong>SU(2)</strong>, the group of 2&times;2 unitary matrices with
            determinant 1, is topologically a 3-sphere S&sup3;. It maps onto SO(3) in
            a 2-to-1 fashion: every rotation corresponds to exactly two unit quaternions,
            q and &minus;q. This <em>double cover</em> is not just a mathematical
            curiosity — it&apos;s the reason spin-&frac12; particles need a 720&deg;
            rotation to return to their original state.
          </p>
        </DeepDive>
        <DeepDive title="SU(2) as the 3-Sphere" accentColor="rose">
          <p>
            The unit quaternions form a 3-sphere S&sup3; in 4D space. Using stereographic
            projection, we can visualize this as a point cloud in ℝ&sup3;, colored by
            distance from the identity. Toggle the display to highlight antipodal pairs —
            each pair (q, &minus;q) represents the same rotation in SO(3).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: The Belt Trick */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Belt Trick
        </h2>
        <p className="text-foreground/80 mb-4">
          Rotate the plate one full turn: the ribbons stay twisted. Keep going to 720&deg; and watch
          them untwist completely.
        </p>
        <BeltTrick />
        <DeepDive title="The Belt Trick" accentColor="rose">
          <p>
            The famous <strong>belt trick</strong> demonstrates this physically: a plate
            connected to a frame by belts can&apos;t undo a 360&deg; twist, but a
            720&deg; twist unwinds perfectly. Quaternions also provide the smoothest
            interpolation between rotations via SLERP, which is why they&apos;re the
            representation of choice in computer graphics and aerospace.
          </p>
          <p>
            This demonstration shows why SU(2) is a <em>double</em> cover of SO(3).
            A plate connected to a frame by ribbons is rotated. After a 360&deg; rotation,
            the belts are twisted and cannot be untwisted without rotating further. But
            after a full 720&deg; rotation, the belts miraculously untwist — proving that
            the loop in SO(3) lifts to a <em>closed</em> path in SU(2) only after going
            around twice.
          </p>
          <p>
            <strong>Key insight:</strong> The fundamental group &pi;&#x2081;(SO(3)) =
            ℤ/2ℤ means there is exactly one non-trivial class of loops in SO(3).
            The 360&deg; loop is non-contractible; the 720&deg; loop is contractible.
            SU(2), being simply connected, resolves this by &ldquo;unrolling&rdquo; the ambiguity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Quaternion Rotation Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quaternion Rotation Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the four components a, b, c, d (they are kept at unit length) and see the rotation
          applied. Toggle &minus;q and check that the rotation does not change.
        </p>
        <QuaternionRotationVisualizer />
        <DeepDive title="Quaternion Rotation Visualizer" accentColor="rose">
          <p>
            A unit quaternion q = a + bi + cj + dk encodes a rotation: the vector (b,c,d)
            gives the axis scaled by sin(&theta;/2), and a = cos(&theta;/2). Adjust the
            four components (auto-normalized to unit length) and see the rotation applied.
            Toggle &minus;q to verify that both quaternions give the same rotation.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Quaternion vs Euler Interpolation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quaternion vs. Euler Interpolation
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide t to interpolate with quaternions and with Euler angles side by side. The angular
          velocity graph stays flat for quaternion SLERP and wobbles for Euler angles.
        </p>
        <QuaternionVsEulerInterpolation />
        <DeepDive title="Quaternion vs. Euler Interpolation" accentColor="rose">
          <p>
            Interpolating between rotations using Euler angles produces uneven, jerky motion
            with possible gimbal lock artifacts. Quaternion SLERP, by contrast, traces a
            geodesic on S&sup3;, giving perfectly smooth constant-speed interpolation.
            Compare the two side-by-side and watch the angular velocity graph to see the
            smoothness difference.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>SU(2), the unit quaternions, is a 3-sphere and is simply connected.</li>
          <li>Each rotation in SO(3) comes from two quaternions, q and &minus;q.</li>
          <li>The belt trick: 360&deg; is not the identity in the cover, but 720&deg; is.</li>
          <li>Quaternion SLERP is smooth and free of gimbal lock.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
