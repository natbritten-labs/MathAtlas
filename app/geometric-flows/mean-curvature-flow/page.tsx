import type { Metadata } from 'next';
import { GeometricFlowsPageLayout } from '@/components/GeometricFlows/GeometricFlowsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SurfaceFlowDemo } from '@/components/GeometricFlows/MeanCurvatureFlow/SurfaceFlowDemo';
import { DumbbellPinchDemo } from '@/components/GeometricFlows/MeanCurvatureFlow/DumbbellPinchDemo';
import { AreaEvolutionDemo } from '@/components/GeometricFlows/MeanCurvatureFlow/AreaEvolutionDemo';

export const metadata: Metadata = {
  title: 'Mean Curvature Flow | Geometric Flows | MathAtlas',
  description:
    'Explore mean curvature flow on surfaces — the gradient flow of area. Watch surfaces smooth, shrink, and form singularities through interactive 3D visualizations.',
};

export default function MeanCurvatureFlowPage() {
  return (
    <GeometricFlowsPageLayout slug="mean-curvature-flow">
      <PageHeader title="Mean Curvature Flow" theme="orange">
        <p>
          Curve shortening, one dimension up: every point of a surface moves at a speed set by
          how curved it is. Bumps melt, spheres shrink, and thin necks can pinch off.
        </p>
      </PageHeader>

      {/* Demo 1: Surface Flow */}
      <section className="space-y-4">
        <SectionHeader
          title="Surface Evolution under MCF"
          theme="orange"
          description={
            <p>
              Pick a surface, press play, and drag to rotate it. Red-hot regions are highly
              curved and move fastest; cool blue regions barely move.
            </p>
          }
        />
        <SurfaceFlowDemo />
        <DeepDive title="Mean Curvature Flow" accentColor="orange">
          <p>
            <strong>Mean curvature flow</strong> (MCF) evolves a surface by moving each point in the
            direction of its mean curvature normal:{' '}
            <code className="mx-1 px-1 bg-secondary rounded">
              &part;F/&part;t = H&middot;n
            </code>
            . At every instant, each point of the surface moves inward where it is convex and
            outward where it is concave, at a speed proportional to how curved it is.
          </p>
          <p>
            MCF is the <strong>gradient flow of surface area</strong> — it decreases area as fast
            as possible. This makes it the natural higher-dimensional analogue of curve shortening
            flow. Soap films, which minimize area under constraints, sit at the fixed points of MCF
            where <code className="mx-1 px-1 bg-secondary rounded">H = 0</code>{' '}
            everywhere — these are <strong>minimal surfaces</strong>.
          </p>
          <p>
            The discrete Laplacian approximates how each vertex should move — vertices in regions
            of high curvature move faster, colored red-hot, while flat regions stay cool blue.
          </p>
        </DeepDive>
        <DeepDive title="The Mean Curvature Flow Equation" accentColor="orange">
          <p>
            For a family of immersions F(x, t) of a surface into R&sup3;, MCF is the PDE:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center space-y-2">
            <div>&part;F/&part;t = H &middot; n = &frac12;&Delta;F</div>
          </div>
          <p>
            Here <strong>H</strong> is the mean curvature (average of the two principal
            curvatures, &kappa;&#x2081; and &kappa;&#x2082;), <strong>n</strong> is the unit
            normal, and <strong>&Delta;F</strong> is the Laplace-Beltrami operator applied to
            the position. The identity &Delta;F = 2Hn reveals that MCF is simply the{' '}
            <em>heat equation on the surface itself</em>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Dumbbell Pinch */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Dumbbell Neckpinch"
          theme="orange"
          description={
            <p>
              Press play and watch the thin neck glow red: it shrinks far faster than the round
              ends and pinches off before the rest of the surface can collapse.
            </p>
          }
        />
        <DumbbellPinchDemo />
        <DeepDive title="Singularities in MCF" accentColor="orange">
          <p>
            Unlike curve shortening flow (where simple closed curves always become round), MCF
            in higher dimensions can form singularities before the surface vanishes. The
            curvature blows up at isolated points or along curves:
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <strong>Type I (spherical):</strong> The surface shrinks to a round point, like a
              convex surface collapsing. The blowup rate is |A|&sup2; ~ 1/(T - t).
            </li>
            <li>
              <strong>Type II (neckpinch):</strong> A thin neck pinches off while the rest
              survives. This is the dumbbell singularity — curvature blows up faster than Type I.
            </li>
            <li>
              <strong>Surgery:</strong> To continue the flow past singularities, one performs
              topological surgery — cutting the neck and capping off the resulting holes.
            </li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 3: Area Evolution */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Area Functional Descent"
          theme="orange"
          description={
            <p>
              Pick a starting radius and run the flow. The area graph falls in a straight line,
              A(t) = A(0) &minus; 8&pi;t; compare the numerical curve with the prediction.
            </p>
          }
        />
        <AreaEvolutionDemo />
        <DeepDive title="Gradient Flow of Area" accentColor="orange">
          <p>
            MCF is the steepest descent for the area functional. For a sphere,
            area decreases linearly: A(t) = A(0) - 8&pi;t, vanishing at the extinction time
            T = A(0)/(8&pi;).
          </p>
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            dA/dt = -2&int; H&sup2; dA &le; 0
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>Area always decreases</strong> under MCF (unless H = 0 everywhere)</li>
            <li><strong>Rate of decrease</strong> equals twice the integral of H&sup2; over the surface</li>
            <li><strong>Fixed points</strong> (H = 0) are minimal surfaces — like soap films</li>
          </ul>
        </DeepDive>
        <DeepDive title="Sphere Collapse" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            R(t) = &radic;(R&#x2080;&sup2; - 2t)
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>Spheres</strong> remain spheres but shrink to a point</li>
            <li><strong>Cylinders</strong> remain cylindrical but collapse</li>
            <li><strong>Convex surfaces</strong> become round before vanishing (Huisken 1984)</li>
          </ul>
        </DeepDive>
        <DeepDive title="Soap Films and Minimal Surfaces" accentColor="orange">
          <p>
            A soap film spanning a wire frame finds the surface of least area — a{' '}
            <strong>minimal surface</strong> where H = 0 at every point. MCF can be thought of
            as the process by which a surface &ldquo;relaxes&rdquo; toward a minimal surface:
            it flows downhill on the area functional until it either reaches a minimum (H = 0)
            or collapses entirely.
          </p>
          <p>
            Famous minimal surfaces — the catenoid, helicoid, Costa surface — are all stationary
            solutions of MCF. If you perturb them slightly, MCF will push them back toward
            equilibrium (if they are stable) or away from it (if they are unstable, like the catenoid).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Mean curvature flow moves each surface point at a speed equal to its mean curvature.</li>
          <li>It lowers surface area as fast as possible; minimal surfaces (H = 0) stay put.</li>
          <li>Convex surfaces become round and shrink to points (Huisken).</li>
          <li>Non-convex surfaces can pinch off at a thin neck, as in the dumbbell.</li>
        </ul>
      </SummaryCard>
    </GeometricFlowsPageLayout>
  );
}
