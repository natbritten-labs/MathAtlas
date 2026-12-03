import type { Metadata } from 'next';
import { GeometricFlowsPageLayout } from '@/components/GeometricFlows/GeometricFlowsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CurveEvolutionDemo } from '@/components/GeometricFlows/CurveShorteningFlow/CurveEvolutionDemo';
import { GraysonTheoremDemo } from '@/components/GeometricFlows/CurveShorteningFlow/GraysonTheoremDemo';
import { IsoperimetricDemo } from '@/components/GeometricFlows/CurveShorteningFlow/IsoperimetricDemo';

export const metadata: Metadata = {
  title: 'Curve Shortening Flow | Geometric Flows | MathAtlas',
  description:
    'Watch curves shrink to round points under curve shortening flow. Explore the Gage-Hamilton theorem, Grayson\'s theorem, and the isoperimetric ratio through interactive demos.',
};

export default function CurveShorteningFlowPage() {
  return (
    <GeometricFlowsPageLayout slug="curve-shortening-flow">
      <PageHeader title="Curve Shortening Flow" theme="orange">
        <p>
          Let every point of a closed curve move inward at a speed set by how sharply it bends.
          Any simple closed curve, however wild, ends up a shrinking circle.
        </p>
      </PageHeader>

      {/* Demo 1: Curve Evolution */}
      <section className="space-y-4">
        <SectionHeader
          title="Curve Shortening Flow"
          theme="orange"
          description={
            <p>
              Pick a starting curve and press play. Color shows curvature (blue low, orange/red
              high), so watch the red bends move fastest while the area, perimeter, and
              isoperimetric ratio update live.
            </p>
          }
        />
        <CurveEvolutionDemo />
        <DeepDive title="Curve Shortening Flow" accentColor="orange">
          <p>
            <strong>Curve shortening flow</strong> (CSF) moves each point of a plane curve in the
            direction of its curvature normal at a speed proportional to the curvature. The evolution
            equation is
            <code className="mx-1 px-1 bg-secondary rounded">
              &part;&gamma;/&part;t = &kappa;N
            </code>
            , where &kappa; is the curvature and N is the inward unit normal.
          </p>
          <p>
            Points of high curvature move faster, smoothing out sharp bends. The flow reduces the
            total length monotonically and drives any simple closed curve toward a perfectly round
            circle before it collapses to a single point.
          </p>
        </DeepDive>
        <DeepDive title="The Gage-Hamilton Theorem (1986)" accentColor="orange">
          <p>
            If &gamma; is a <strong>convex</strong> simple closed curve in the plane, then under
            curve shortening flow:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center space-y-2">
            <div>1. The curve remains convex for all time.</div>
            <div>2. The curve shrinks to a point in finite time T.</div>
            <div>3. Rescaled to enclose constant area, the curve converges to a circle.</div>
          </div>
          <p>
            This was the first rigorous result showing that CSF drives convex curves to &ldquo;round
            points.&rdquo; The enclosed area satisfies <code className="mx-1 px-1 bg-gray-100
            dark:bg-gray-800 rounded">A(t) = A(0) &minus; 2&pi;t</code>, so extinction occurs at
            time <code className="mx-1 px-1 bg-secondary rounded">T =
            A(0)/(2&pi;)</code>.
          </p>
        </DeepDive>
        <DeepDive title="Area Evolution" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            dA/dt = &minus;&int; &kappa; ds = &minus;2&pi;
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>Linear decrease:</strong> Area shrinks at a constant rate 2&pi;</li>
            <li><strong>Extinction time:</strong> T = A(0)/(2&pi;)</li>
            <li><strong>Universal:</strong> Rate is independent of shape</li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 2: Grayson's Theorem */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Grayson's Theorem"
          theme="orange"
          description={
            <p>
              Start from a deeply non-convex shape and watch for the moment it becomes
              convex&mdash;after that it shrinks steadily to a round point.
            </p>
          }
        />
        <GraysonTheoremDemo />
        <DeepDive title="Grayson&apos;s Theorem: The Full Picture" accentColor="orange">
          <p>
            Grayson&apos;s theorem (1987) extends the Gage-Hamilton result to <em>all</em> simple
            closed curves&mdash;even highly non-convex ones. Any embedded closed curve first
            becomes convex, then shrinks to a round point.
          </p>
          <p>
            The surprising part of Grayson&apos;s theorem is that non-convex curves don&apos;t develop
            singularities before becoming convex. No matter how wild the initial shape&mdash;deep
            indentations, narrow necks, complex spirals&mdash;the flow smooths them all out without
            self-intersection.
          </p>
          <p>
            This is remarkable because in higher dimensions, mean curvature flow <em>can</em> develop
            singularities (neckpinches). The 2D case is special: the curve shortening flow is
            perfectly well-behaved for embedded curves.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Isoperimetric Ratio */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Isoperimetric Ratio"
          theme="orange"
          description={
            <p>
              Pick a shape and watch the roundness score L&sup2;/(4&pi;A) on the graph. Once the
              curve turns convex, it falls steadily toward 1, the value for a circle.
            </p>
          }
        />
        <IsoperimetricDemo />
        <DeepDive title="Isoperimetric Ratio" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            L&sup2;/(4&pi;A) &ge; 1, equality iff circle
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>Decreasing for convex curves:</strong> Once the curve is convex, the ratio monotonically approaches 1 under CSF (Gage&apos;s inequality)</li>
            <li><strong>Circle = 1:</strong> The minimum value, achieved only by circles</li>
            <li><strong>Measures roundness:</strong> Higher values mean less circular</li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Curve shortening flow moves each point inward at a speed equal to its curvature.</li>
          <li>Convex curves stay convex and shrink to round points (Gage&ndash;Hamilton).</li>
          <li>Every simple closed curve becomes convex first, then does the same (Grayson).</li>
          <li>Area falls at the same rate 2&pi; for every curve.</li>
        </ul>
      </SummaryCard>
    </GeometricFlowsPageLayout>
  );
}
