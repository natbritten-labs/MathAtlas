'use client';

import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { EulerMethodDemo } from '@/components/DiffEquations/Numerical/EulerMethodDemo';
import { MethodComparisonDemo } from '@/components/DiffEquations/Numerical/MethodComparisonDemo';
import { StiffnessDemo } from '@/components/DiffEquations/Numerical/StiffnessDemo';

export default function NumericalMethodsPage() {
  return (
    <DiffEquationsPageLayout slug="numerical">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Continuous to Discrete
        </h2>
        <p className="text-foreground/80">
          Most differential equations cannot be solved exactly, so computers take small steps
          instead. How you take each step makes all the difference.
        </p>
      </section>

      {/* Demo 1: Euler's Method */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Euler&apos;s Method: Step by Step
        </h2>
        <p className="text-foreground/80 mb-4">
          Step along the cyan Euler curve and compare it with the dashed exact solution; red
          bars show the error. Try a smaller step size h and watch the error shrink.
        </p>
        <EulerMethodDemo />
        <DeepDive title="Euler's Method: Step by Step" accentColor="cyan">
          <p>
            Most differential equations cannot be solved exactly. Numerical methods approximate
            solutions by <strong>discretizing</strong> the continuous problem: instead of finding
            y(t) for all t, we compute y at a finite set of points t<sub>0</sub>, t<sub>1</sub>, t<sub>2</sub>, ... separated
            by a step size h. At each step, we use the ODE itself to estimate where the solution
            goes next.
          </p>
          <p>
            The simplest approach is <strong className="text-sky-500">Euler&apos;s method</strong>:
            follow the tangent line for a small step. More sophisticated methods like Runge-Kutta
            evaluate the slope at multiple points within each step to achieve dramatically better
            accuracy. Understanding these methods is essential for scientific computing, engineering
            simulation, and computational physics.
          </p>
          <p>
            Euler&apos;s method is the foundation of all numerical ODE solvers. Given
            dy/dx = f(x,y) with y(x<sub>0</sub>) = y<sub>0</sub>, each step computes:
          </p>
          <p className="text-center text-sky-400 font-mono text-lg">
            y<sub>n+1</sub> = y<sub>n</sub> + h · f(x<sub>n</sub>, y<sub>n</sub>)
          </p>
          <p>
            The cyan curve shows the Euler approximation, while the dashed white curve shows the
            exact solution. Red bars indicate the error at each step. Try different step sizes to
            see how accuracy improves as h decreases.
          </p>
          <p>
            <strong>Key insight:</strong> Euler&apos;s method has a <strong>local truncation
            error</strong> of O(h<sup>2</sup>) per step, but errors accumulate over many steps, giving
            a <strong>global error</strong> of O(h). Halving the step size roughly halves
            the total error -- but doubles the number of steps required.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Method Comparison */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Method Comparison: Euler vs. Heun vs. RK4
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the step size and compare the errors of Euler, Heun, and RK4 on the same
          problem. RK4 stays on the exact curve long after Euler has drifted away.
        </p>
        <MethodComparisonDemo />
        <DeepDive title="Method Comparison: Euler vs. Heun vs. RK4" accentColor="cyan">
          <p>
            Higher-order methods evaluate the slope at multiple points within each step to
            achieve far better accuracy. The <strong>improved Euler (Heun&apos;s) method</strong> averages
            the slopes at the start and end of each step (2nd order). The
            celebrated <strong className="text-sky-500">Runge-Kutta 4 (RK4)</strong> method
            takes a weighted average of four slope evaluations (4th order).
          </p>
          <p>
            <strong>Key insight:</strong> The <strong>order of accuracy</strong> determines
            how fast the error shrinks with step size. For an order-p method, halving h
            reduces the error by a factor of 2<sup>p</sup>. RK4 (order 4) gains 16x accuracy per
            halving, making it the workhorse of scientific computing.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Stiffness */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Stiffness: When Explicit Methods Fail
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare the three panels: forward Euler with a large step blows up, forward Euler with
          a tiny step works, and backward Euler stays stable even with the large step.
        </p>
        <StiffnessDemo />
        <DeepDive title="Stiffness: When Explicit Methods Fail" accentColor="cyan">
          <p>
            A <strong>stiff equation</strong> contains dynamics at vastly different time scales.
            The ODE below has a fast transient that decays at rate 1000, while the solution
            tracks sin(t) which varies on a scale of order 1:
          </p>
          <p className="text-center text-sky-400 font-mono text-lg">
            dy/dt = -1000(y - sin(t)) + cos(t)
          </p>
          <p>
            Explicit methods like forward Euler must use extremely tiny steps to remain stable
            (h &lt; 2/1000 = 0.002). Implicit methods like backward Euler solve an equation at
            each step and remain stable with much larger steps.
          </p>
          <p>
            <strong>Key insight:</strong> Stiffness is not about the complexity of the
            solution -- it is about the <strong>stability constraint</strong> on step size.
            Stiff problems force explicit methods into impractically small steps. Implicit
            methods sacrifice some per-step simplicity for unconditional stability, making
            them essential for stiff systems in chemistry, circuit simulation, and
            computational biology.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Numerical methods trade exactness for computability by taking discrete steps.</li>
          <li>Euler&apos;s method: local error O(h<sup>2</sup>), global error O(h).</li>
          <li>A p-th order method like RK4 has error O(h<sup>p</sup>), far better for the same step size.</li>
          <li>Stiff equations need implicit methods like backward Euler to stay stable.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
