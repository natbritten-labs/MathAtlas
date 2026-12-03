import type { Metadata } from 'next';
import { GeometricFlowsPageLayout } from '@/components/GeometricFlows/GeometricFlowsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FlowComparisonDemo } from '@/components/GeometricFlows/FlowGallery/FlowComparisonDemo';
import { WillmoreFlowDemo } from '@/components/GeometricFlows/FlowGallery/WillmoreFlowDemo';
import { FlowPlaygroundDemo } from '@/components/GeometricFlows/FlowGallery/FlowPlaygroundDemo';

export const metadata: Metadata = {
  title: 'Gallery of Geometric Flows | Geometric Flows | MathAtlas',
  description:
    'Compare geometric flows side by side — Willmore flow, inverse mean curvature flow, Yamabe flow, and more. Draw your own curves and watch them evolve.',
};

export default function FlowGalleryPage() {
  return (
    <GeometricFlowsPageLayout slug="flow-gallery">
      <PageHeader title="Gallery of Geometric Flows" theme="orange">
        <p>
          Some flows shrink a shape, some keep its area, some only take out the bends. Here they
          run side by side, and then you can draw a curve of your own.
        </p>
      </PageHeader>

      {/* Demo 1: Flow Comparison */}
      <section className="space-y-4">
        <SectionHeader
          title="Flow Comparison"
          theme="orange"
          description={
            <p>
              Pick a shape and press play to run four flows on it at once. Plain curve shortening
              shrinks it to a point, while the area-preserving, affine, and length-preserving
              versions each keep something fixed.
            </p>
          }
        />
        <FlowComparisonDemo />
        <DeepDive title="Gallery of Geometric Flows" accentColor="orange">
          <p>
            Throughout this module we have studied individual geometric flows in depth. Now we bring
            them together, comparing and contrasting how different evolution equations act on the
            same shapes. Each flow has its own character &mdash; some shrink, some expand, some
            preserve volume &mdash; and watching them side by side reveals the deep relationships
            between geometry, analysis, and physics.
          </p>
          <p>
            This lesson surveys four important flows beyond those we have already covered, then
            provides an interactive playground where you can draw any curve and evolve it under
            the flow of your choice.
          </p>
          <p>
            Curve shortening flow shrinks to a point, area-preserving CSF makes the curve circular
            without shrinking, affine CSF is invariant under affine transformations, and
            length-preserving flow keeps the total arc length constant.
          </p>
        </DeepDive>
        <DeepDive title="Inverse Mean Curvature Flow" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            &part;F/&part;t = (1/H) &nu;
          </div>
          <p className="text-sm">
            Where CSF shrinks surfaces, <strong>inverse MCF</strong> expands them outward at a
            rate inversely proportional to the mean curvature. Flat regions expand quickly while
            highly curved regions barely move.
          </p>
          <ul className="space-y-2 text-sm">
            <li><strong>Expands outward:</strong> Surfaces grow monotonically</li>
            <li><strong>General relativity:</strong> Used by Huisken &amp; Ilmanen to prove the
              Riemannian Penrose inequality</li>
            <li><strong>Hawking mass:</strong> Monotonically increases along the flow</li>
          </ul>
        </DeepDive>
        <DeepDive title="Yamabe Flow" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            &part;g/&part;t = &minus;R &middot; g
          </div>
          <p className="text-sm">
            The <strong>Yamabe flow</strong> evolves the conformal factor of a Riemannian metric
            to achieve constant scalar curvature R. It stays within a fixed conformal class,
            changing only the local scale factor.
          </p>
          <ul className="space-y-2 text-sm">
            <li><strong>Conformal deformation:</strong> Only changes the metric&apos;s scale, not
              its angles</li>
            <li><strong>Yamabe problem:</strong> Seeks a metric with constant scalar curvature</li>
            <li><strong>Convergence:</strong> Converges for compact manifolds of dimension
              3&ndash;5 (Brendle, 2005); higher dimensions need extra hypotheses</li>
          </ul>
        </DeepDive>
        <DeepDive title="Flow Comparison Table" accentColor="orange">
          <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2 pr-4 font-semibold text-foreground/80">Flow</th>
                <th className="py-2 pr-4 font-semibold text-foreground/80">Order</th>
                <th className="py-2 pr-4 font-semibold text-foreground/80">Shrinks?</th>
                <th className="py-2 pr-4 font-semibold text-foreground/80">Preserves</th>
                <th className="py-2 font-semibold text-foreground/80">Key Application</th>
              </tr>
            </thead>
            <tbody className="text-muted-foreground">
              <tr className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="py-2 pr-4 font-medium">Heat Equation</td>
                <td className="py-2 pr-4">2nd</td>
                <td className="py-2 pr-4">N/A (scalar)</td>
                <td className="py-2 pr-4">Total heat (mass)</td>
                <td className="py-2">Diffusion, smoothing</td>
              </tr>
              <tr className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="py-2 pr-4 font-medium">Curve Shortening</td>
                <td className="py-2 pr-4">2nd</td>
                <td className="py-2 pr-4">Yes (to a point)</td>
                <td className="py-2 pr-4">Nothing</td>
                <td className="py-2">Topology, image processing</td>
              </tr>
              <tr className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="py-2 pr-4 font-medium">Mean Curvature</td>
                <td className="py-2 pr-4">2nd</td>
                <td className="py-2 pr-4">Yes (can pinch)</td>
                <td className="py-2 pr-4">Nothing</td>
                <td className="py-2">Soap films, minimal surfaces</td>
              </tr>
              <tr className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="py-2 pr-4 font-medium">Ricci Flow</td>
                <td className="py-2 pr-4">2nd</td>
                <td className="py-2 pr-4">Can shrink/expand</td>
                <td className="py-2 pr-4">Topology (with surgery)</td>
                <td className="py-2">Poincar&eacute; conjecture</td>
              </tr>
              <tr className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="py-2 pr-4 font-medium">Willmore</td>
                <td className="py-2 pr-4">4th</td>
                <td className="py-2 pr-4">No</td>
                <td className="py-2 pr-4">Surface area (approx)</td>
                <td className="py-2">Cell membranes, elasticity</td>
              </tr>
              <tr className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="py-2 pr-4 font-medium">Inverse MCF</td>
                <td className="py-2 pr-4">2nd</td>
                <td className="py-2 pr-4">No (expands)</td>
                <td className="py-2 pr-4">Hawking mass increases</td>
                <td className="py-2">General relativity</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Surface Diffusion</td>
                <td className="py-2 pr-4">4th</td>
                <td className="py-2 pr-4">No</td>
                <td className="py-2 pr-4">Volume</td>
                <td className="py-2">Crystal growth, materials</td>
              </tr>
            </tbody>
          </table>
          </div>
        </DeepDive>
      </section>

      {/* Demo 2: Willmore Flow */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Willmore Flow"
          theme="orange"
          description={
            <p>
              Press play to run Willmore flow and curve shortening flow on the same shape.
              Willmore flow takes out the bends without shrinking; watch its energy fall while
              CSF shrinks the curve away.
            </p>
          }
        />
        <WillmoreFlowDemo />
        <DeepDive title="Willmore Flow" accentColor="orange">
          <p>
            The <strong>Willmore energy</strong> of a surface is the integral of the squared mean
            curvature: <code className="mx-1 px-1 bg-secondary rounded">
            W = &int; H&sup2; dA</code>. Willmore flow is the gradient flow that minimizes this
            bending energy. For curves, the analogous functional is <code className="mx-1 px-1
            bg-secondary rounded">&int; &kappa;&sup2; ds</code>.
          </p>
          <p>
            Unlike curve shortening flow, Willmore flow does not shrink curves &mdash; it only
            removes excess bending, driving shapes toward circles (which minimize bending energy
            for a given enclosed area). This fourth-order flow appears in computational geometry
            and biology, where it models the shapes of cell membranes and lipid vesicles.
          </p>
        </DeepDive>
        <DeepDive title="Surface Diffusion" accentColor="orange">
          <p>
            Surface diffusion is a <strong>fourth-order</strong> flow governed by <code
            className="mx-1 px-1 bg-secondary rounded">V = &minus;&Delta;<sub>s</sub> H
            </code>, where Δ<sub>s</sub> is the surface Laplacian. Unlike mean curvature flow, surface
            diffusion <strong>preserves the enclosed volume</strong> while minimizing surface area.
          </p>
          <p>
            This flow models atomic diffusion along crystal surfaces in materials science. It
            smooths roughness while preserving mass &mdash; exactly how real material surfaces
            evolve at high temperatures.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Flow Playground */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Flow Playground"
          theme="orange"
          description={
            <p>
              Click to place points and close the curve by clicking near the start or pressing
              Enter. Then choose a flow, hit Run, and watch the perimeter, area, and roundness
              change.
            </p>
          }
        />
        <FlowPlaygroundDemo />
        <DeepDive title="The Big Picture" accentColor="orange">
          <p>
            Every geometric flow is a tool for <strong>improving geometry</strong>. The heat
            equation smooths functions. Curve shortening and mean curvature flow smooth shapes.
            Ricci flow smooths metrics. Willmore flow removes bending. Each flow encodes a
            different notion of &ldquo;better geometry&rdquo; through its choice of energy
            functional.
          </p>
          <p>
            The interplay between these flows has driven some of the deepest results in modern
            mathematics &mdash; from the Poincar&eacute; conjecture to the Penrose inequality
            in general relativity. Understanding one flow illuminates them all.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Every geometric flow is a gradient flow that lowers some geometric energy.</li>
          <li>Second-order flows (CSF, MCF, Ricci) smooth shapes; fourth-order ones smooth curvature.</li>
          <li>Willmore flow removes bending without shrinking, as cell membranes do.</li>
          <li>Inverse mean curvature flow expands surfaces and proved the Penrose inequality.</li>
        </ul>
      </SummaryCard>
    </GeometricFlowsPageLayout>
  );
}
