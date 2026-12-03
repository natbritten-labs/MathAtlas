import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SlicingTheSurface } from '@/components/Calculus/Vector/Partials/SlicingTheSurface';
import { TangentPlane } from '@/components/Calculus/Vector/Partials/TangentPlane';
import { DirectionalDerivative } from '@/components/Calculus/Vector/Partials/DirectionalDerivative';

export const metadata: Metadata = {
  title: 'Partial Derivatives | Vector Calculus | MathAtlas',
  description:
    'Interactive partial derivatives: slice a surface to see ∂f/∂x and ∂f/∂y as ordinary slopes, zoom in until a surface becomes its tangent plane, and turn a compass to find the directional derivative and the gradient.',
};

export default function PartialDerivativesPage() {
  return (
    <VectorCalculusPageLayout slug="partial-derivatives">
      <PageHeader title="Partial Derivatives" theme="purple">
        <p>
          Standing on a hillside, you cannot ask for <em>the</em> slope: it depends which way you face. Partial
          derivatives answer the question for the two compass directions along the axes, by freezing one variable
          and differentiating in the other. Put them together and you get the tangent plane, the flat surface a
          landscape turns into under a microscope, and the gradient, an arrow that knows the slope in every
          direction at once.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Slicing the Surface"
          theme="purple"
          description={
            <p>
              Drag the point on the contour map. The two planes through it slice the surface, and each slice, drawn
              below as an ordinary graph, has a tangent line whose slope is a partial derivative.
            </p>
          }
        />
        <SlicingTheSurface />
        <DeepDive title="Freeze One Variable" accentColor="purple">
          <p>
            The partial derivative of f with respect to x at (a, b) is the ordinary derivative of the one-variable
            function x ↦ f(x, b):
          </p>
          <p className="text-center font-mono">f<sub>x</sub>(a, b) = lim (h → 0) [f(a + h, b) − f(a, b)] / h</p>
          <p>
            Geometrically, the plane y = b cuts the surface along a curve, and f<sub>x</sub>(a, b) is the slope of that curve.
            To compute it, treat y as a constant: for f = x²y + sin y, f<sub>x</sub> = 2xy and f<sub>y</sub> = x² + cos y. The notations
            ∂f/∂x, f<sub>x</sub> and D₁f all mean the same thing. The curly ∂ was used by Adrien-Marie Legendre in 1786 and
            revived for good by Carl Jacobi in 1841.
          </p>
          <p>
            Differentiating again gives four second partials: f<sub>xx</sub>, f<sub>yy</sub> and the mixed f<sub>xy</sub> and f<sub>yx</sub>. Switch them on in
            the demo and the two mixed ones always agree. That is Clairaut’s theorem, also called Schwarz’s theorem
            after Hermann Schwarz, who gave the first rigorous proof in 1873: if the mixed partials are continuous,
            the order of differentiation does not matter. The hypothesis is needed. For f = xy(x² − y²)/(x² + y²),
            with f(0, 0) = 0, the mixed partials at the origin are −1 and +1.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Zooming In on the Tangent Plane"
          theme="purple"
          description={
            <p>
              Press Zoom in and watch the surface flatten onto the violet tangent plane. Then try the cone and
              xy/√(x² + y²) at the origin, which never flatten however far you zoom.
            </p>
          }
        />
        <TangentPlane />
        <DeepDive title="What Differentiable Means" accentColor="purple">
          <p>
            The two tangent lines from the slices span a plane through (a, b, f(a, b)):
          </p>
          <p className="text-center font-mono">z = f(a, b) + f<sub>x</sub>(a, b)(x − a) + f<sub>y</sub>(a, b)(y − b)</p>
          <p>
            f is differentiable at (a, b) when this plane fits so well that the gap, divided by the distance from
            (a, b), tends to zero. On the screen that is exactly what zooming shows: a window of half-width w is
            magnified by 1/w, so a gap of size g appears as g/w. For a smooth surface the gap is of order w², by
            Taylor’s theorem, and its image shrinks in proportion to w. The log–log plot shows slope 2.
          </p>
          <p>
            Having both partial derivatives is not enough. The function xy/√(x² + y²) is zero on both axes, so
            f<sub>x</sub>(0, 0) = f<sub>y</sub>(0, 0) = 0 and the candidate plane is z = 0. But along the diagonal y = x it equals
            |x|/√2, which grows in proportion to the distance from the origin. The function is the same at every
            scale (it is homogeneous of degree one), so no amount of zooming flattens it, and the log–log plot has
            slope 1. A useful sufficient condition goes the other way: if f<sub>x</sub> and f<sub>y</sub> exist near (a, b) and are
            continuous at it, then f is differentiable there.
          </p>
          <p>
            The tangent plane is the linear approximation Δz ≈ f<sub>x</sub> Δx + f<sub>y</sub> Δy. It tells you how errors in
            measurements propagate, and it is the first step of almost every numerical method in several variables.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Directional Derivative"
          theme="purple"
          description={
            <p>
              Drag on the map to aim the direction u, or spin it. The slope of the surface in direction u traces a
              circle in the polar plot, largest along the gradient and zero along the level curve.
            </p>
          }
        />
        <DirectionalDerivative />
        <DeepDive title="Every Direction from Two Numbers" accentColor="purple">
          <p>
            For a unit vector u = (u₁, u₂), the directional derivative is the slope of the surface in direction u:
          </p>
          <p className="text-center font-mono">D<sub>u</sub> f(a, b) = lim (h → 0) [f(a + hu₁, b + hu₂) − f(a, b)] / h</p>
          <p>
            If f is differentiable, the tangent plane gives it at once: moving h along u changes the height by about
            h(f<sub>x</sub> u₁ + f<sub>y</sub> u₂), so D<sub>u</sub> f = ∇f · u, where ∇f = (f<sub>x</sub>, f<sub>y</sub>) is the gradient. Two partial derivatives
            determine the slope in every direction.
          </p>
          <p>
            Writing the dot product as ∇f · u = |∇f| cos θ, with θ the angle between u and ∇f, explains the polar
            plot. The slope is greatest, |∇f|, when u points along the gradient, most negative when it points the
            other way, and zero when u is perpendicular. The points D<sub>u</sub> f · u lie on a circle with the gradient as
            its diameter, by Thales’ theorem.
          </p>
          <p>
            Zero slope means walking along a contour, so the gradient is perpendicular to the level curves. For a
            proof, take a level curve r(t) with f(r(t)) = c and differentiate with the chain rule: ∇f · r′(t) = 0. That
            is why water runs downhill at right angles to the contour lines of a map, and why steepest ascent, explored in{' '}
            <Link href="/vector-calculus/gradients-and-optimization" className="text-purple-600 dark:text-purple-400 hover:underline">Gradients and Optimization</Link>, follows the gradient.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A partial derivative is an ordinary derivative of a slice: freeze every variable but one.</li>
          <li>
            The tangent plane z = f(a, b) + f<sub>x</sub>(x − a) + f<sub>y</sub>(y − b) is what a differentiable surface looks like under
            a microscope.
          </li>
          <li>Partial derivatives can exist without a tangent plane; continuity of the partials guarantees one.</li>
          <li>
            D<sub>u</sub> f = ∇f · u: the gradient points in the steepest direction, its length is the steepest slope, and it
            is perpendicular to the level curves.
          </li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
