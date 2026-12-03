import React from 'react';
import type { Metadata } from 'next';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FrenetFrame } from '@/components/Calculus/Vector/Curves/FrenetFrame';
import { OsculatingCircle } from '@/components/Calculus/Vector/Curves/OsculatingCircle';
import { KeplerOrbit } from '@/components/Calculus/Vector/Curves/KeplerOrbit';

export const metadata: Metadata = {
  title: 'Curves and Motion | Vector Calculus | MathAtlas',
  description:
    'Interactive space curves: the Frenet frame of tangent, normal and binormal, curvature and torsion, the osculating circle and the evolute, and Kepler’s planets sweeping equal areas in equal times.',
};

export default function CurvesAndMotionPage() {
  return (
    <VectorCalculusPageLayout slug="curves-and-motion">
      <PageHeader title="Curves and Motion" theme="purple">
        <p>
          A moving point traces a curve r(t), and its derivatives are its velocity and acceleration. From
          them come two numbers that describe the shape of any curve in space, whatever the
          parametrisation: how sharply it bends, and how fast it twists out of its own plane.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Frenet Frame"
          theme="purple"
          description={
            <p>
              Ride along a space curve with three arrows: tangent, normal and binormal. Switch curves,
              scrub along them, and turn on the circle that hugs the curve best.
            </p>
          }
        />
        <FrenetFrame />
        <DeepDive title="Curvature and Torsion" accentColor="purple">
          <p>
            For a curve r(t) the unit tangent is T = r′/|r′|. Measured against arc length s, the rate at which
            T turns is the curvature: κ = |dT/ds|. Since T has constant length, dT/ds is perpendicular to T,
            and its direction is the principal normal N. The binormal B = T × N completes a right-handed frame.
            In terms of any parameter, κ = |r′ × r″|/|r′|³ and the torsion is τ = (r′ × r″)·r‴/|r′ × r″|².
          </p>
          <p>
            The frame moves according to the Frenet–Serret formulas, found independently by Jean Frenet
            (1847) and Joseph Serret (1851): dT/ds = κN, dN/ds = −κT + τB, dB/ds = −τN. The fundamental theorem
            of space curves says κ(s) and τ(s), with κ &gt; 0, determine the curve up to a rigid motion. A
            curve with τ = 0 everywhere lies in a plane; one with constant κ and τ both non-zero is a helix.
          </p>
          <p>
            The osculating circle (from the Latin osculari, to kiss) is the circle in the plane of T and N
            with radius 1/κ, centred at r + N/κ. It matches the curve’s position, direction and bending at the
            point: of all circles, it agrees with the curve to second order. For the helix (a cos t, a sin t,
            b t) the formulas give κ = a/(a² + b²) and τ = b/(a² + b²).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Osculating Circle"
          theme="purple"
          description={
            <p>
              Drive a car along a road. The circle at the car is the one that fits the road best right
              there, and its centre traces a second curve, the evolute.
            </p>
          }
        />
        <OsculatingCircle />
        <DeepDive title="Steering, Curvature and the Evolute" accentColor="purple">
          <p>
            For a plane curve (x(t), y(t)) the signed curvature is κ = (x′y″ − y′x″)/(x′² + y′²)<sup>3/2</sup>. It is
            positive when the curve turns left and negative when it turns right, and with respect to arc
            length it is exactly the rate of change of the heading angle φ: κ = dφ/ds. Driving at a steady
            speed, the angle of your steering wheel is (to a good approximation for a car) proportional to
            κ, so the plot underneath is a record of how you steered.
          </p>
          <p>
            The centres of curvature trace the evolute. Christiaan Huygens studied evolutes in his 1673
            Horologium Oscillatorium, while designing pendulum clocks: he showed that the evolute of a cycloid
            is another cycloid, and used this to make a pendulum whose period does not depend on its swing.
            Each normal line of the curve is tangent to the evolute, and unwinding a taut string from the
            evolute traces the original curve, its involute.
          </p>
          <p>
            The evolute of an ellipse is a stretched astroid with four cusps, one for each vertex, where the
            curvature reaches a maximum or minimum. Wherever κ passes through 0, at an inflection point, the
            radius of curvature becomes infinite and the evolute escapes to infinity. Road and railway
            engineers join straight sections to circular arcs with clothoids, curves whose curvature grows in
            proportion to arc length, so that the steering wheel turns smoothly instead of jerking.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Kepler’s Equal Areas"
          theme="purple"
          description={
            <p>
              A planet sweeps out a new shaded sector in every equal stretch of time. Change the eccentricity
              and compare the measured areas.
            </p>
          }
        />
        <KeplerOrbit />
        <DeepDive title="Equal Areas from r × v" accentColor="purple">
          <p>
            Johannes Kepler published his first two laws in 1609, in Astronomia Nova: planets move on ellipses
            with the sun at a focus, and the line from the sun to a planet sweeps out equal areas in equal
            times. Newton explained both in the Principia (1687) from an inverse-square force aimed at the
            sun.
          </p>
          <p>
            The second law needs only the direction of the force. In a short time dt the planet moves by v dt,
            and the thin triangle swept has area dA = ½|r × v dt|, so dA/dt = ½|r × v|. Now differentiate:
            d/dt (r × v) = v × v + r × a. The first term is zero because any vector crossed with itself is
            zero, and the second is zero because a points along r. So r × v is constant, the angular momentum
            per unit mass, and area is swept at the constant rate ½|r × v|. Since r × v also keeps its
            direction, the orbit stays in one plane.
          </p>
          <p>
            Acceleration always splits along the path as a = (d|v|/dt) T + κ|v|² N. The tangential part a<sub>T</sub>{' '}
            changes the speed and the normal part a<sub>N</sub> bends the path. On a Kepler orbit the pull of the sun
            has a tangential part everywhere except at perihelion and aphelion, which is why the planet speeds
            up as it falls in and slows as it climbs out. For an ellipse with semi-axes a and b the total
            area is πab, and the period, 2π√(a³/GM), depends only on a: Kepler’s third law.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The Frenet frame T, N, B rides along a curve; κ measures bending and τ measures twisting.</li>
          <li>κ = |r′ × r″|/|r′|³, and the osculating circle at a point has radius 1/κ.</li>
          <li>The centres of curvature trace the evolute, which escapes to infinity at inflection points.</li>
          <li>A central force keeps r × v constant, so a planet sweeps equal areas in equal times.</li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
