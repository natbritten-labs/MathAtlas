import type { Metadata } from 'next';
import { GeometricFlowsPageLayout } from '@/components/GeometricFlows/GeometricFlowsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SurfaceRicciFlowDemo } from '@/components/GeometricFlows/RicciFlow/SurfaceRicciFlowDemo';
import { CurvatureEvolutionDemo } from '@/components/GeometricFlows/RicciFlow/CurvatureEvolutionDemo';
import { UniformizationDemo } from '@/components/GeometricFlows/RicciFlow/UniformizationDemo';

export const metadata: Metadata = {
  title: 'Ricci Flow | Geometric Flows | MathAtlas',
  description:
    'Explore Ricci flow, the geometric PDE that evolves Riemannian metrics proportional to Ricci curvature. Visualize surface smoothing, curvature evolution, and the connection to the Uniformization Theorem.',
};

export default function RicciFlowPage() {
  return (
    <GeometricFlowsPageLayout slug="ricci-flow">
      <PageHeader title="Ricci Flow" theme="orange">
        <p>
          Instead of moving a shape through space, <strong>Ricci flow</strong> reshapes distance
          itself: curved bumps shrink, dips expand, and the geometry evens out. It is the flow that
          proved the Poincar&eacute; conjecture.
        </p>
      </PageHeader>

      {/* Demo 1: Surface Ricci Flow */}
      <section className="space-y-4">
        <SectionHeader
          title="Surface Ricci Flow"
          theme="orange"
          description={
            <p>
              Pick a starting landscape and press play. Warm colors are hills of curvature and
              cool colors are valleys; watch the heatmap settle toward one even color.
            </p>
          }
        />
        <SurfaceRicciFlowDemo />
        <DeepDive title="Ricci Flow" accentColor="orange">
          <p>
            <strong>Ricci flow</strong> evolves a Riemannian metric by the equation{' '}
            <code className="mx-1 px-1 bg-secondary rounded">
              &part;g/&part;t = &minus;2 Ric
            </code>
            , deforming the geometry of a manifold proportional to its Ricci curvature.
            Introduced by Richard Hamilton in 1982, Ricci flow is one of the most powerful
            tools in modern differential geometry.
          </p>
          <p>
            On surfaces (2D), Ricci flow simplifies to{' '}
            <code className="mx-1 px-1 bg-secondary rounded">
              &part;g/&part;t = &minus;Rg
            </code>{' '}
            where R is the scalar curvature. The flow smooths out curvature: bumpy regions
            with high curvature get flattened, while flat regions expand. Over time, Ricci flow
            drives a metric toward one of uniform curvature.
          </p>
        </DeepDive>
        <DeepDive title="The Ricci Flow Equation" accentColor="orange">
          <p>
            Hamilton&apos;s Ricci flow deforms the metric tensor g at a rate proportional
            to the Ricci curvature tensor:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center space-y-2">
            <div>&part;g<sub>ij</sub>/&part;t = &minus;2 R<sub>ij</sub></div>
          </div>
          <p>
            Regions with positive Ricci curvature <strong>shrink</strong> (the metric
            contracts), while regions with negative curvature <strong>expand</strong>.
            This is directly analogous to the heat equation, but applied to geometry
            itself rather than a temperature distribution.
          </p>
        </DeepDive>
        <DeepDive title="Ricci Flow on Surfaces" accentColor="orange">
          <p>
            The conformal factor u(x,y) determines the metric ds&sup2; =
            e&sup2;&#7512;(dx&sup2; + dy&sup2;). High u (warm colors) represents hills of
            curvature; low u (cool colors) represents valleys.
          </p>
          <p>
            On a 2D surface with conformal metric ds&sup2; = e<sup>2u</sup>(dx&sup2; + dy&sup2;),
            Ricci flow reduces to the evolution of the conformal factor:
          </p>
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            &part;u/&part;t = e<sup>&minus;2u</sup> &Delta;u
          </div>
          <p className="text-sm">
            This is a nonlinear heat equation for the conformal factor &mdash; the Laplacian
            smooths u, but the exponential weight makes the smoothing geometry-dependent.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Curvature Evolution */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Curvature Evolution"
          theme="orange"
          description={
            <p>
              Pick a bumpy curvature profile and press play. The curve flattens toward its
              average while the histogram below squeezes into a single spike.
            </p>
          }
        />
        <CurvatureEvolutionDemo />
        <DeepDive title="Normalized Ricci Flow" accentColor="orange">
          <p>
            Standard Ricci flow can shrink surfaces to a point. The <strong>normalized</strong>{' '}
            version preserves total volume:
          </p>
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            &part;g/&part;t = &minus;2 Ric + (2r/n) g
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>Volume preserved:</strong> The average curvature term r = &int;R dV / &int;dV counteracts shrinking</li>
            <li><strong>Convergence:</strong> On surfaces, normalized Ricci flow always converges to constant curvature</li>
            <li><strong>Long-time behavior:</strong> The metric approaches a canonical geometry</li>
          </ul>
        </DeepDive>
        <DeepDive title="Ricci Flow as a Geometric Heat Equation" accentColor="orange">
          <p>
            In harmonic coordinates, the Ricci flow equation becomes:
          </p>
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            &part;g<sub>ij</sub>/&part;t = &Delta;g<sub>ij</sub> + (lower order terms)
          </div>
          <p>
            This reveals that Ricci flow is essentially a <strong>heat equation for the metric</strong>.
            Just as the heat equation smooths temperature distributions, Ricci flow smooths geometry.
            The &quot;lower order terms&quot; involve curvature and are what make Ricci flow
            geometrically interesting &mdash; and mathematically challenging.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Uniformization */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Ricci Flow & the Uniformization Theorem"
          theme="orange"
          description={
            <p>
              Choose a sphere, torus, or genus-2 surface and run the flow. Each one settles into
              its own constant curvature: positive, zero, or negative.
            </p>
          }
        />
        <UniformizationDemo />
        <DeepDive title="The Uniformization Theorem" accentColor="orange">
          <p>
            The Uniformization Theorem states that every closed surface admits a metric of
            constant curvature. Ricci flow provides a <strong>constructive proof</strong>: it
            deforms any metric into one of three canonical geometries, determined entirely by
            topology (genus).
          </p>
        </DeepDive>
        <DeepDive title="The Gauss-Bonnet Constraint" accentColor="orange">
          <p>
            Ricci flow respects a deep topological constraint. The Gauss-Bonnet theorem fixes
            the total curvature in terms of the Euler characteristic:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center">
            &int; R dA = 8&pi;(1 &minus; g)
          </div>
          <p>
            where g is the genus (number of handles). This means the <em>average</em> curvature
            is fixed by topology. Ricci flow cannot change the total curvature &mdash; it can
            only <strong>redistribute</strong> it, evening out bumps and dips until the curvature
            is the same everywhere.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Ricci flow &part;g/&part;t = &minus;2 Ric is a heat equation for geometry itself.</li>
          <li>Positively curved regions shrink and negatively curved regions expand.</li>
          <li>On surfaces it reaches constant curvature: spherical, flat, or hyperbolic.</li>
          <li>Gauss&ndash;Bonnet fixes the total curvature, so the flow only redistributes it.</li>
        </ul>
      </SummaryCard>
    </GeometricFlowsPageLayout>
  );
}
