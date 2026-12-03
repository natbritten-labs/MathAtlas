'use client';

import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DirectionFieldDemo } from '@/components/DiffEquations/FirstOrder/DirectionFieldDemo';
import { SeparableEquationDemo } from '@/components/DiffEquations/FirstOrder/SeparableEquationDemo';
import { ExponentialGrowthDemo } from '@/components/DiffEquations/FirstOrder/ExponentialGrowthDemo';

export default function FirstOrderPage() {
  return (
    <DiffEquationsPageLayout slug="first-order">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          First-Order Ordinary Differential Equations
        </h2>
        <p className="text-foreground/80">
          A first-order ODE tells you the slope of a solution at every point. Draw those slopes
          and the solutions almost draw themselves.
        </p>
      </section>

      {/* Demo 1: Direction Field */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Direction Fields and Solution Curves
        </h2>
        <p className="text-foreground/80 mb-4">
          Click anywhere on the field to drop an initial condition and watch its solution curve
          trace along the slopes. Notice that the curves never cross.
        </p>
        <DirectionFieldDemo />
        <DeepDive title="Direction Fields and Solution Curves" accentColor="cyan">
          <p>
            A first-order ODE relates a function y(x) to its first derivative dy/dx.
            These equations appear everywhere in science and engineering -- from population
            dynamics and radioactive decay to electrical circuits and fluid flow. The general
            form is <strong>dy/dx = f(x, y)</strong>, and the goal is to find a function y(x)
            that satisfies this relationship.
          </p>
          <p>
            A <strong>direction field</strong> (or slope field) draws a small line segment at
            each point (x, y) with slope f(x, y). These segments show the &quot;flow&quot; of
            solutions without solving the equation analytically. Click on the field to place
            initial conditions and watch solution curves emerge, traced by Euler&apos;s method.
          </p>
          <p>
            <strong>Key insight:</strong> Every point in the plane has a unique slope
            determined by f(x, y). Solution curves follow these slopes and never cross each
            other (by the existence and uniqueness theorem). The direction field gives a
            complete qualitative picture of all possible solutions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Separable Equations */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Separable Equations
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an equation and step through the solution: separate the variables, integrate both
          sides, and see the family of curves the constant C produces.
        </p>
        <SeparableEquationDemo />
        <DeepDive title="Separable Equations" accentColor="cyan">
          <p>
            A <strong>separable equation</strong> has the form dy/dx = g(x) &middot; h(y),
            where the right-hand side factors into a function of x times a function of y. To
            solve it, we separate variables -- putting all y terms on one side and all x terms
            on the other -- then integrate both sides independently.
          </p>
          <p>
            <strong>Key insight:</strong> Separation of variables converts a differential
            equation into two ordinary integrals. The integration constant C produces a
            family of solution curves, each corresponding to a different initial condition.
            Specifying y(x&#8320;) = y&#8320; pins down a unique value of C.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Exponential Growth */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Exponential and Logistic Growth
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch dy/dt = ky grow without limit, then toggle the logistic model and see the curve
          bend into an S as it nears the carrying capacity K.
        </p>
        <ExponentialGrowthDemo />
        <DeepDive title="Exponential and Logistic Growth" accentColor="cyan">
          <p>
            The simplest first-order ODE, <strong>dy/dt = ky</strong>, models processes where
            the rate of change is proportional to the current value. When k &gt; 0 we get
            exponential growth (populations, compound interest); when k &lt; 0 we get
            exponential decay (radioactive decay, cooling). Toggle the logistic model to see
            how a carrying capacity K limits growth in realistic populations.
          </p>
          <p>
            <strong>Key insight:</strong> Pure exponential growth is unbounded -- populations
            would grow forever. The logistic equation dy/dt = ky(1 - y/K) introduces a
            self-limiting term. As y approaches the carrying capacity K, the growth rate
            drops to zero, producing the characteristic S-shaped (sigmoid) curve seen in
            real populations.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A direction field shows the slope everywhere; solution curves follow it and never cross.</li>
          <li>Separable equations are solved by splitting x and y terms and integrating each side.</li>
          <li>dy/dt = ky gives exponential growth for k &gt; 0 and decay for k &lt; 0.</li>
          <li>The logistic model caps growth at a carrying capacity K, giving an S-shaped curve.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
