import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { TurnTheSphere } from '@/components/ComplexAnalysis/Mobius/TurnTheSphere';
import { ThreePointsDecide } from '@/components/ComplexAnalysis/Mobius/ThreePointsDecide';
import { FourFlows } from '@/components/ComplexAnalysis/Mobius/FourFlows';

export const metadata: Metadata = {
  title: 'Möbius Transformations | Complex Analysis | MathAtlas',
  description: 'Turn the Riemann sphere and watch circles cast circles, pin a map down with three points, and see the elliptic, hyperbolic, loxodromic and parabolic flows.',
};

export default function MobiusTransformationsPage() {
  return (
    <ComplexPageLayout slug="mobius-transformations">
      <Intro title="Möbius Transformations">
        The maps (az + b)/(cz + d) are the simplest that allow division by zero, once the plane is given a point at infinity. They turn circles into circles, and three points are enough to know one completely.
      </Intro>

      <Part
        title="The Sphere and Its Shadow"
        intro="Slice the plane through the middle of a sphere, and join the top of the sphere to each point of the plane by a straight line. Where the line meets the sphere is that point’s place on it: 0 goes to the bottom, and the top is ∞. Turn the sphere and see what happens to the plane."
        demo={<TurnTheSphere />}
        minHeight={940}
      >
        <Formula>f(z) = (az + b)/(cz + d), ad − bc ≠ 0, f(−d/c) = ∞, f(∞) = a/c</Formula>
        <Prose>
          With ∞ added, f is a one-to-one map of the whole sphere onto itself, and its inverse and its composites are of the same kind. The condition ad − bc ≠ 0 rules out constant maps. These are the only maps of the sphere onto itself that are analytic in both directions.
        </Prose>
      </Part>

      <Part
        title="Three Points Decide Everything"
        intro="Choose three points and say where each should go. One Möbius map does it. The yellow circle through the first three always lands on the circle through the other three."
        demo={<ThreePointsDecide />}
        minHeight={1060}
      >
        <Theorem accent="orange" name="three points, and circles">
          For any three different points p, q, r and any three different points P, Q, R there is exactly one Möbius map with p ↦ P, q ↦ Q and r ↦ R. Every Möbius map sends circles and lines to circles and lines.
        </Theorem>
        <Formula>cross-ratio of z with p, q, r = (z − p)(q − r) / ((z − r)(q − p))</Formula>
        <DeepDive title="Why the cross-ratio does the work" accentColor="orange">
          <p>
            As a function of z the cross-ratio is itself a Möbius map, the one that sends p, q, r to 0, 1, ∞. Follow the map for p, q, r by the inverse of the map for P, Q, R, and you have the map asked for. If two maps agreed at three points, one followed by the inverse of the other would fix three points. But z = (az + b)/(cz + d) is a quadratic equation, with at most two solutions unless the map leaves every point alone.
          </p>
          <p>
            For circles, write the map as a chain of shifts, scalings with turns, and 1/z. Shifts and scalings plainly keep circles and lines. A circle or line has an equation A|z|² + Bx + Cy + D = 0, and putting 1/z for z gives D|z|² + Bx − Cy + A = 0, which is another.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Four Kinds of Motion"
        intro="A Möbius map other than the identity leaves two points of the sphere fixed, or just one. Apply it over and over: each kind of map stirs the plane in its own way. Drag the fixed points."
        demo={<FourFlows />}
        minHeight={1080}
      >
        <Prose>
          Send the fixed points to 0 and ∞ and the map becomes multiplication by a number λ, the multiplier. If |λ| = 1 it is elliptic, if λ is positive but not 1 hyperbolic, and otherwise loxodromic. With a single fixed point, sent to ∞, it becomes a shift and is called parabolic. The number (a + d)²/(ad − bc) = λ + 1/λ + 2 tells them apart without finding any fixed point: 4 is parabolic, a real number from 0 up to 4 elliptic, a real number above 4 hyperbolic, and anything else loxodromic.
        </Prose>
        <Prose>
          The Möbius maps that keep the unit disc in place are the rigid motions of the hyperbolic plane. See <ModuleLink href="/hyperbolic-geometry/mobius-transformations">Hyperbolic Geometry: Möbius Transformations</ModuleLink>.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'With one point ∞ added, the plane becomes a sphere, and Möbius maps move it one-to-one onto itself.',
          'They send circles and lines to circles and lines, a line being a circle through ∞.',
          'Three points and their images fix the map, and the cross-ratio of any four points is unchanged.',
          'Away from the identity every map is elliptic, hyperbolic, loxodromic or parabolic, according to what it does near its fixed points.',
        ]}
      >
        <LessonLink to="conformal">Conformal Maps</LessonLink> for maps that keep angles in general, and <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
