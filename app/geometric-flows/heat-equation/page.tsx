import type { Metadata } from 'next';
import { GeometricFlowsPageLayout } from '@/components/GeometricFlows/GeometricFlowsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HeatDiffusionDemo } from '@/components/GeometricFlows/HeatEquation/HeatDiffusionDemo';
import { HeatKernelDemo } from '@/components/GeometricFlows/HeatEquation/HeatKernelDemo';
import { CurveSmoothingDemo } from '@/components/GeometricFlows/HeatEquation/CurveSmoothingDemo';

export const metadata: Metadata = {
  title: 'The Heat Equation | Geometric Flows | MathAtlas',
  description:
    'Explore the heat equation as the simplest geometric flow. Visualize heat diffusion, the heat kernel, and curve smoothing through interactive demos.',
};

export default function HeatEquationPage() {
  return (
    <GeometricFlowsPageLayout slug="heat-equation">
      <PageHeader title="The Heat Equation" theme="orange">
        <p>
          Put a hot spot on a cold bar and the heat spreads until everything is the same
          temperature. The <strong>heat equation</strong> that describes this is the simplest
          geometric flow.
        </p>
      </PageHeader>

      {/* Demo 1: Heat Diffusion */}
      <section className="space-y-4">
        <SectionHeader
          title="Heat Diffusion on a Bar"
          theme="orange"
          description={
            <p>
              Click the bar to place heat sources, then watch hot spots cool and cold spots warm
              until the temperature evens out.
            </p>
          }
        />
        <HeatDiffusionDemo />
        <DeepDive title="The Heat Equation" accentColor="orange">
          <p>
            The <strong>heat equation</strong>{' '}
            <code className="mx-1 px-1 bg-secondary rounded">
              &part;u/&part;t = &Delta;u
            </code>{' '}
            is the simplest and most fundamental geometric flow. It describes how a temperature
            distribution evolves over time, smoothing out hot spots and cold spots until the
            temperature becomes uniform.
          </p>
          <p>
            This equation is the prototype for all geometric flows: it takes something irregular
            and makes it smoother. Understanding the heat equation is the gateway to curve
            shortening flow, mean curvature flow, and ultimately Ricci flow.
          </p>
        </DeepDive>
        <DeepDive title="The Laplacian Operator" accentColor="orange">
          <p>
            The key ingredient is the <strong>Laplacian</strong> &Delta;u, which measures how
            much a function&apos;s value at a point differs from its average in a small
            neighborhood:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center space-y-2">
            <div>&Delta;u = &part;&sup2;u/&part;x&sup2; (in 1D)</div>
            <div>&Delta;u = &part;&sup2;u/&part;x&sup2; + &part;&sup2;u/&part;y&sup2; (in 2D)</div>
          </div>
          <p>
            When &Delta;u &gt; 0, the point is cooler than its neighbors and heats up.
            When &Delta;u &lt; 0, the point is warmer and cools down. This is why the heat
            equation always <strong>smooths</strong> — it pulls every point toward the local average.
          </p>
        </DeepDive>
        <DeepDive title="The Maximum Principle" accentColor="orange">
          <p>
            A cornerstone result: under the heat equation, the maximum temperature can
            only <strong>decrease</strong> and the minimum can only <strong>increase</strong>.
          </p>
          <ul className="space-y-2 text-sm">
            <li><strong>No new extrema:</strong> Hot spots cool, cold spots warm</li>
            <li><strong>Monotone bounds:</strong> max(u) is non-increasing in time</li>
            <li><strong>Uniqueness:</strong> Solutions are determined by initial data</li>
          </ul>
        </DeepDive>
        <DeepDive title="Conservation of Energy" accentColor="orange">
          <p>
            The total heat (integral of u) is conserved. Heat is never created or destroyed —
            it merely <strong>redistributes</strong>.
          </p>
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            d/dt &int; u(x,t) dx = 0
          </div>
          <p className="text-sm">
            This is the mathematical expression of the first law of thermodynamics applied
            to an insulated system.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Heat Kernel */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Heat Kernel"
          theme="orange"
          description={
            <p>
              Watch a single spike of heat spread into ever-wider bell curves. Notice that the
              total area under the curve stays exactly 1.
            </p>
          }
        />
        <HeatKernelDemo />
        <DeepDive title="The Gaussian Heat Kernel" accentColor="orange">
          <p>
            The heat kernel G(x,t) is the fundamental solution — the response to a single
            point source of heat.
          </p>
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            G(x,t) = (1/&radic;(4&pi;t)) &middot; exp(-x&sup2;/4t)
          </div>
          <p>
            Any initial temperature distribution u(x,0) = f(x) can be recovered by
            <strong> convolving</strong> with the heat kernel:
          </p>
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            u(x,t) = &int; G(x-y,t) &middot; f(y) dy
          </div>
          <p>
            This convolution formula shows that the heat equation is a <strong>smoothing
            machine</strong>: convolving with a Gaussian blurs sharp features. As t grows,
            the Gaussian widens and smoothing intensifies.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Curve Smoothing */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Curve Smoothing via Heat Flow"
          theme="orange"
          description={
            <p>
              Run heat flow on a noisy closed curve: each vertex moves toward the average of its
              neighbors, so bumps flatten and corners round off.
            </p>
          }
        />
        <CurveSmoothingDemo />
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The heat equation &part;u/&part;t = &Delta;u smooths out hot and cold spots.</li>
          <li>The Laplacian compares a value with the average of its neighbors.</li>
          <li>The maximum temperature can only fall and the minimum can only rise.</li>
          <li>The heat kernel is a spreading Gaussian whose total area stays 1.</li>
        </ul>
      </SummaryCard>
    </GeometricFlowsPageLayout>
  );
}
