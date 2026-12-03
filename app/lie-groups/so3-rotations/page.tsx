'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { AxisAngleExplorer } from '@/components/LieGroups/SO3Rotations/AxisAngleExplorer';
import { EulerAnglesGimbalLock } from '@/components/LieGroups/SO3Rotations/EulerAnglesGimbalLock';
import { RotationComposition } from '@/components/LieGroups/SO3Rotations/RotationComposition';
import { RodriguesFormula } from '@/components/LieGroups/SO3Rotations/RodriguesFormula';
import { SlerpInterpolation } from '@/components/LieGroups/SO3Rotations/SlerpInterpolation';

export default function SO3RotationsPage() {
  return (
    <LieGroupsPageLayout slug="so3-rotations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Geometry of 3D Rotations
        </h2>
        <p className="text-foreground/80">
          Every turn of an object in space is an element of <strong>SO(3)</strong>. Spin an axis,
          lock a gimbal, and see why the order of rotations matters.
        </p>
      </section>

      {/* Demo 1: Axis-Angle Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Axis-Angle Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the axis on the unit sphere and adjust the angle slider. The luminous rod marks the
          axis, and spiral particles show which way the rotation turns.
        </p>
        <AxisAngleExplorer />
        <DeepDive title="The Geometry of 3D Rotations" accentColor="rose">
          <p>
            <strong>SO(3)</strong>, the group of 3D rotations, is one of the most important
            Lie groups in mathematics and physics. Every rotation can be specified by an
            axis (a unit vector) and an angle — the <em>axis-angle</em> representation.
            The space of all rotations forms a solid ball of radius &pi;, where antipodal
            boundary points are identified (a rotation by &pi; around axis k is the same
            as a rotation by &pi; around &minus;k).
          </p>
        </DeepDive>
        <DeepDive title="Axis-Angle Explorer" accentColor="rose">
          <p>
            Every 3D rotation is determined by an axis (a unit vector through the origin)
            and an angle of rotation around that axis. Drag the axis on the unit sphere and
            adjust the angle slider. Spiral particles show the rotation direction, and a
            luminous rod marks the rotation axis.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Euler Angles & Gimbal Lock */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Euler Angles &amp; Gimbal Lock
        </h2>
        <p className="text-foreground/80 mb-4">
          Push the middle angle &beta; toward &pi;/2. Two gimbal rings line up and flash red, and the
          degrees-of-freedom counter drops from 3 to 2.
        </p>
        <EulerAnglesGimbalLock />
        <DeepDive title="Euler Angles &amp; Gimbal Lock" accentColor="rose">
          <p>
            Euler angles provide an alternative parameterization, but they suffer from
            <strong> gimbal lock</strong> — a singularity where two rotation axes align,
            reducing three degrees of freedom to two. This is not just a mathematical
            curiosity: it caused real problems for the Apollo spacecraft navigation system.
          </p>
          <p>
            Euler angles decompose a rotation into three successive rotations around
            coordinate axes. But when the middle angle &beta; approaches &pi;/2, two
            gimbal rings align and a degree of freedom is lost — this is <strong>gimbal
            lock</strong>. Watch the DOF indicator drop from 3 to 2 as the rings align and
            flash red.
          </p>
          <p>
            <strong>Key insight:</strong> Gimbal lock is not a bug in the implementation —
            it&apos;s a fundamental topological obstruction. No three-parameter smooth
            parameterization of SO(3) can avoid singularities (because SO(3) is not
            homeomorphic to ℝ&sup3;).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Rotation Composition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Non-Commutativity of Rotations
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick two rotations and see them applied in both orders side by side. The glowing error
          vector shows how far apart the two results land.
        </p>
        <RotationComposition />
        <DeepDive title="Non-Commutativity of Rotations" accentColor="rose">
          <p>
            Unlike rotations in 2D, 3D rotations do <em>not</em> commute: R&#x2081;R&#x2082;
            &ne; R&#x2082;R&#x2081; in general. Pick two rotations and see them applied in
            both orders side-by-side. The glowing &ldquo;error vector&rdquo; shows the angular
            distance between the two results.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Rodrigues' Formula */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Rodrigues&apos; Rotation Formula
        </h2>
        <p className="text-foreground/80 mb-4">
          Sweep &theta; with the slider, or let it animate, and watch the three color-coded pieces of
          the formula add up to the rotated vector.
        </p>
        <RodriguesFormula />
        <DeepDive title="Rodrigues&apos; Rotation Formula" accentColor="rose">
          <p>
            Rodrigues&apos; formula gives a closed-form expression for rotating a vector
            v by angle &theta; around axis k: v&prime; = v cos&theta; + (k &times; v)
            sin&theta; + k(k &middot; v)(1 &minus; cos&theta;). The three color-coded
            vector components animate as &theta; sweeps, showing how each term contributes
            to the final rotated vector.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: SLERP Interpolation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          SLERP: Geodesic Interpolation
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide t to interpolate between two rotations and compare SLERP with naive linear
          interpolation: SLERP turns at a constant rate, while the linear path speeds up and slows down.
        </p>
        <SlerpInterpolation />
        <DeepDive title="SLERP: Geodesic Interpolation" accentColor="rose">
          <p>
            To smoothly interpolate between two rotations, <strong>SLERP</strong> (Spherical
            Linear Interpolation) traces a geodesic — the shortest path on the rotation
            manifold. Compare SLERP (which maintains constant angular velocity) with naive
            linear interpolation (which accelerates and decelerates). Ghost afterimages show
            the interpolation path at regular intervals.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Every 3D rotation has an axis and an angle; together they fill a ball with glued boundary.</li>
          <li>Euler angles always have a gimbal-lock singularity, because of the shape of SO(3).</li>
          <li>In 3D, R&#x2081;R&#x2082; &ne; R&#x2082;R&#x2081;: the order of rotations matters.</li>
          <li>SLERP follows the shortest path between rotations at constant speed.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
