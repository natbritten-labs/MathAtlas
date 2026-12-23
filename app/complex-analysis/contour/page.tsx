import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { AddSmallArrows } from '@/components/ComplexAnalysis/Contours/AddSmallArrows';
import { CountTurns } from '@/components/ComplexAnalysis/Contours/CountTurns';
import { DeformThePath } from '@/components/ComplexAnalysis/Contours/DeformThePath';

export const metadata: Metadata = {
  title: 'Contour Integration | Complex Analysis | MathAtlas',
  description: 'Integrate along a path you draw by adding small arrows, count turns with the integral of dz/z, and bend a path to see when the answer changes.',
};

export default function ContourPage() {
  return (
    <ComplexPageLayout slug="contour">
      <Intro title="Contour Integration">
        On the real line there is one way to get from a to b. In the plane there are endless ways, so an integral needs a path. What makes the subject work is that, for analytic functions, the path hardly matters.
      </Intro>

      <Part
        title="Adding Small Arrows"
        intro="Cut the path into steps Δz. Each step is a small arrow. Multiply it by f(z), which turns and stretches it, and lay the results head to tail. Where they end up is the integral, more and more nearly as the steps shrink."
        demo={<AddSmallArrows />}
        minHeight={1060}
      >
        <Formula>∫<sub>C</sub> f(z) dz = lim Σ f(z<sub>k</sub>) Δz<sub>k</sub></Formula>
        <Prose>
          If f has an antiderivative F along the whole path, the integral is F(b) − F(a), just as on the line. That gives no answer for 1/z on a path right round 0, because its antiderivative log z does not come back to where it started. For the same idea with real vector fields, see{' '}
          <ModuleLink href="/vector-calculus/vector-fields-and-line-integrals">Vector Calculus: Vector Fields and Line Integrals</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="An Integral That Counts"
        intro="Draw any closed loop and integrate 1/(z − p) round it. The answer, divided by 2πi, is always a whole number. Move p in and out of the loop, or draw one that goes round it several times."
        demo={<CountTurns />}
        minHeight={1040}
      >
        <Theorem accent="orange" name="winding number">
          For a closed, piecewise smooth path that does not pass through p, (1/2πi) ∮ dz/(z − p) is an integer: the number of times the path goes round p anticlockwise.
        </Theorem>
        <Prose>
          Seen from p, a small step changes the logarithm of the distance by d ln r and the angle by dθ, and dz/(z − p) = d ln r + i dθ. After a full loop the distance is back where it was. The angle has grown by a whole number of turns. More on that number in <ModuleLink href="/topology/winding-numbers">Topology: Winding Numbers</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="Bend the Path"
        intro="Both paths run from −2 to 2. Drag the yellow one about and watch its integral. Most of the time it does not change at all. Then push it across the pole."
        demo={<DeformThePath />}
        minHeight={1060}
      >
        <Theorem accent="orange" name="Cauchy’s theorem">
          If f is analytic in a simply connected region, one without holes, then ∮ f(z) dz = 0 for every closed piecewise smooth path in it. So the integral between two points is the same along every path in the region.
        </Theorem>
        <DeepDive title="Why the integral round a closed loop is zero" accentColor="orange">
          <p>
            Cauchy published the theorem in 1825, and for decades every proof took for granted that f′ is continuous. With that assumption, and f = u + iv, Green’s theorem turns the integral round a simple loop into one over the inside D:
          </p>
          <Formula>
            ∮ f dz = ∬<sub>D</sub> [−(∂v/∂x + ∂u/∂y) + i(∂u/∂x − ∂v/∂y)] dx dy
          </Formula>
          <p>
            Both brackets vanish by the Cauchy–Riemann equations. In 1900 Édouard Goursat completed a proof he had begun in 1884, and showed that continuity of f′ need not be assumed. Split a square into four, keep the quarter with the largest integral, and repeat. In the limit f looks like a + bz, whose loop integral is 0, and that forces the original one to be 0 too.
          </p>
          <p>
            For conj(z) the first bracket is 0 and the second is 2, so ∮ z̄ dz is 2i times the area enclosed. It measures land like a planimeter. Green’s theorem itself has a lesson in <ModuleLink href="/vector-calculus/greens-theorem">Vector Calculus</ModuleLink>.
          </p>
        </DeepDive>
      </Part>

      <Takeaways
        points={[
          'A contour integral is a sum of steps Δz, each turned and stretched by f(z).',
          '∮ dz/(z − p) = 2πi times the number of turns round p.',
          'For an analytic function, a path can be bent freely without changing the integral, as long as its ends stay put and it crosses no singularity.',
          'Crossing a pole changes the integral by 2πi times the residue there.',
        ]}
      >
        <LessonLink to="residues">The Residue Theorem</LessonLink> and <LessonLink to="cauchys-formula">Cauchy’s Integral Formula</LessonLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
