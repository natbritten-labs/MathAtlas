'use client';

import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LorenzAttractorDemo } from '@/components/DiffEquations/Lorenz/LorenzAttractorDemo';
import { SensitiveDependenceDemo } from '@/components/DiffEquations/Lorenz/SensitiveDependenceDemo';
import { LogisticMapDemo } from '@/components/DiffEquations/Lorenz/LogisticMapDemo';

export default function LorenzPage() {
  return (
    <DiffEquationsPageLayout slug="lorenz">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Deterministic Chaos
        </h2>
        <p className="text-foreground/80">
          Three simple equations with no randomness at all can still behave unpredictably. This
          is deterministic chaos, found by Edward Lorenz in 1963.
        </p>
      </section>

      {/* Demo 1: Lorenz Attractor */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Lorenz Attractor
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag to rotate the butterfly and watch the trajectory switch between its two lobes.
          Then lower &rho; below 24.74 and see it settle to a fixed point.
        </p>
        <LorenzAttractorDemo />
        <DeepDive title="The Lorenz Attractor" accentColor="cyan">
          <p>
            One of the most profound discoveries of 20th-century mathematics is that simple,
            deterministic systems can produce behavior that looks completely random. There is no
            randomness in these equations -- every future state is uniquely determined by the
            initial conditions -- yet long-term prediction is impossible because infinitesimal
            differences in starting conditions grow exponentially over time.
          </p>
          <p>
            This is <strong>deterministic chaos</strong>. It was first observed by Edward Lorenz
            in 1963 while studying simplified atmospheric convection. His discovery launched an
            entirely new branch of mathematics and forever changed our understanding of
            predictability in nature.
          </p>
          <p>
            The Lorenz system is a set of three coupled ordinary differential equations:
            dx/dt = &sigma;(y - x), dy/dt = x(&rho; - z) - y, dz/dt = xy - &beta;z.
            For the classic parameters &sigma; = 10, &rho; = 28, &beta; = 8/3, the trajectory
            never repeats and never escapes -- it is forever trapped on a <strong>strange
            attractor</strong>, a fractal object with zero volume but infinite length.
          </p>
          <p>
            <strong>Key insight:</strong> The attractor has a butterfly shape with two lobes.
            The trajectory spirals around one lobe, then unpredictably switches to the other.
            The number of loops before each switch appears random, yet the system is completely
            deterministic. Try adjusting &rho; below 24.74 to see the system settle to a
            stable fixed point instead.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Sensitive Dependence */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Butterfly Effect
        </h2>
        <p className="text-foreground/80 mb-4">
          Two trajectories start a tiny distance apart. Watch them track each other, then split,
          while the log-scale plot shows the gap growing in a straight line.
        </p>
        <SensitiveDependenceDemo />
        <DeepDive title="The Butterfly Effect" accentColor="cyan">
          <p>
            Sensitive dependence on initial conditions is the mathematical heart of chaos.
            Two trajectories starting from nearly identical points will eventually diverge
            at an exponential rate. This is why weather forecasts degrade beyond about two
            weeks -- not because the atmosphere is random, but because we can never measure
            initial conditions with infinite precision.
          </p>
          <p>
            <strong>Key insight:</strong> The distance between the two trajectories grows
            exponentially at first (the straight line on the log-scale plot), then saturates
            at the size of the attractor. The rate of exponential growth is characterized by
            the <strong>largest Lyapunov exponent</strong>, which for the standard Lorenz
            system is approximately 0.91. A positive Lyapunov exponent is the defining
            signature of chaos.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Logistic Map */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Period Doubling and the Logistic Map
        </h2>
        <p className="text-foreground/80 mb-4">
          Follow the bifurcation diagram left to right as one branch splits into 2, 4, 8, then
          chaos. Click and drag to zoom in and find small copies of the whole picture.
        </p>
        <LogisticMapDemo />
        <DeepDive title="Period Doubling and the Logistic Map" accentColor="cyan">
          <p>
            Chaos is not limited to continuous flows. The logistic map x&#8345;&#8330;&#8321; = r x&#8345;(1 - x&#8345;)
            is perhaps the simplest discrete system that exhibits chaos. As the parameter r
            increases, the system undergoes a cascade of <strong>period-doubling
            bifurcations</strong>: a stable fixed point splits into a period-2 cycle, then
            period-4, period-8, and so on, converging to the onset of chaos at
            r &asymp; 3.56995.
          </p>
          <p>
            <strong>Key insight:</strong> The ratio of successive bifurcation intervals
            converges to the <strong>Feigenbaum constant</strong> &delta; &asymp; 4.669.
            This constant is universal -- it appears in any one-dimensional map with a
            quadratic maximum, connecting the logistic map to phenomena ranging from dripping
            faucets to fluid turbulence. Zoom into the bifurcation diagram to discover
            self-similar copies of the entire structure at every scale.
          </p>
        </DeepDive>
        <DeepDive title="Flows, Maps, and Universality" accentColor="cyan">
          <p>
            The Lorenz attractor (a continuous flow in 3D) and the logistic map (a discrete
            iteration in 1D) are connected through the concept of a <strong>Poincar&eacute;
            section</strong>. If you slice the Lorenz attractor with a plane, the successive
            intersections of the trajectory with that plane define a discrete map. This map
            turns out to have a single hump, much like the logistic map, which explains why
            both systems share the same route to chaos through period doubling.
          </p>
          <p>
            The Feigenbaum universality theorem tells us that the period-doubling route to
            chaos is not an accident of specific equations -- it is a <strong>universal
            phenomenon</strong> governed by renormalization group theory, analogous to
            universality in statistical mechanics. This is one of the deepest and most
            beautiful results in nonlinear dynamics.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Simple equations with no randomness can still be unpredictable.</li>
          <li>Chaotic trajectories live on strange attractors, fractals like the Lorenz butterfly.</li>
          <li>A positive Lyapunov exponent measures the exponential divergence that defines chaos.</li>
          <li>Period doubling leads to chaos at a rate set by the universal Feigenbaum constant.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
