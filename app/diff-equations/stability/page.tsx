'use client';

import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { StabilityExplorerDemo } from '@/components/DiffEquations/Stability/StabilityExplorerDemo';
import { LinearizationDemo } from '@/components/DiffEquations/Stability/LinearizationDemo';
import { LyapunovDemo } from '@/components/DiffEquations/Stability/LyapunovDemo';

export default function StabilityPage() {
  return (
    <DiffEquationsPageLayout slug="stability">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Understanding Stability
        </h2>
        <p className="text-foreground/80">
          An equilibrium is a state where nothing changes. The real question is what happens
          when you nudge it: does the system come back, or run away?
        </p>
      </section>

      {/* Demo 1: Stability Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          1D Stability Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function f(x) and watch particles on the phase line slide toward the
          stable equilibria (filled circles) and away from the unstable ones (open circles).
        </p>
        <StabilityExplorerDemo />
        <DeepDive title="1D Stability Explorer" accentColor="cyan">
          <p>
            An <strong>equilibrium point</strong> (or fixed point) of a differential equation
            is a constant solution where the system does not change. The central question of
            stability theory is: if we start near an equilibrium, do solutions stay nearby
            or drift away? This distinction between <strong>stable</strong> and{' '}
            <strong>unstable</strong> equilibria has profound implications across physics,
            biology, engineering, and economics.
          </p>
          <p>
            An equilibrium is <strong>stable</strong> if nearby solutions remain close for
            all future time, and <strong>asymptotically stable</strong> if they actually
            converge to the equilibrium. It is <strong>unstable</strong> if arbitrarily small
            perturbations can cause solutions to move far away.
          </p>
          <p>
            For a one-dimensional autonomous ODE <strong>dx/dt = f(x)</strong>, equilibria
            occur where f(x) = 0. The sign of f(x) determines the direction of flow on the
            phase line. Watch how particles flow toward stable equilibria (filled circles)
            and away from unstable ones (open circles).
          </p>
          <p>
            <strong>Key insight:</strong> An equilibrium x* is stable when f&apos;(x*) &lt; 0.
            At such points, f(x) is positive to the left and negative to the right, creating
            flow toward x*. Conversely, when f&apos;(x*) &gt; 0, the flow pushes solutions away
            from the equilibrium.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Linearization */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Linearization Around Equilibria
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose an equilibrium and compare the full nonlinear portrait (left) with its
          linearization (right). They agree closely near the point and drift apart farther away.
        </p>
        <LinearizationDemo />
        <DeepDive title="Linearization and the Hartman-Grobman Theorem" accentColor="cyan">
          <p>
            For higher-dimensional systems, we classify equilibria by <strong>linearizing</strong>{' '}
            the system. Given a nonlinear system <strong>dx/dt = F(x)</strong> with equilibrium
            at x*, we compute the <strong>Jacobian matrix</strong> J = DF(x*). The eigenvalues
            of J determine the local behavior.
          </p>
          <p>
            The <strong>Hartman-Grobman Theorem</strong> guarantees that if no eigenvalue has
            zero real part (a <em>hyperbolic</em> equilibrium), then the nonlinear system is
            topologically equivalent to its linearization near the equilibrium. This means the
            linearized phase portrait faithfully represents the qualitative behavior of the
            full nonlinear system in a neighborhood of the fixed point.
          </p>
        </DeepDive>
        <DeepDive title="Linearization Around Equilibria" accentColor="cyan">
          <p>
            Compare the full nonlinear phase portrait (left) with the linearized approximation
            (right) near each equilibrium of a Lotka-Volterra variant. Notice how the two
            portraits agree closely near the equilibrium but can diverge farther away.
          </p>
          <p>
            <strong>Key insight:</strong> At (0, 0) the eigenvalues are +1 and -1, giving
            a saddle point -- trajectories approach along one direction and flee along another.
            At (1, 1) the eigenvalues are purely imaginary, producing a center in the
            linearization. Since this is a non-hyperbolic case, the Hartman-Grobman theorem
            does not apply, and higher-order terms determine the true behavior.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Lyapunov */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Lyapunov Function Visualization
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the trajectory cut inward through the circles of V = x&#178; + y&#178; while
          the right panel shows V falling. Change the initial angle: every start converges.
        </p>
        <LyapunovDemo />
        <DeepDive title="Lyapunov Stability Theory" accentColor="cyan">
          <p>
            When linearization is inconclusive (e.g., eigenvalues on the imaginary axis),
            we can use <strong>Lyapunov&apos;s direct method</strong>. The idea is to find an
            energy-like function V(x) that decreases along solutions. If V is positive definite
            and its time derivative dV/dt is negative semi-definite, then the equilibrium is
            stable. If dV/dt is strictly negative definite, the equilibrium is asymptotically
            stable.
          </p>
          <p>
            Think of V as measuring the &quot;energy&quot; of the system. If energy always decreases,
            the system must settle down to equilibrium. The level curves of V act as nested
            barriers that trajectories can only cross inward, never outward.
          </p>
        </DeepDive>
        <DeepDive title="Lyapunov Function Visualization" accentColor="cyan">
          <p>
            Watch a trajectory cut inward through the level curves of V(x,y) = x&#178; + y&#178;.
            The right panel shows V decreasing monotonically over time, confirming that the
            origin is asymptotically stable. Adjust the initial angle to see how every
            starting direction converges.
          </p>
          <p>
            <strong>Key insight:</strong> The Lyapunov function V = x&#178; + y&#178; has level
            curves that are circles. Trajectories of the system cross these circles inward,
            and the time series of V(t) confirms it is strictly decreasing. This proves
            asymptotic stability of the origin without solving the ODE explicitly.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>In 1D, an equilibrium x* is stable when f&apos;(x*) &lt; 0 and unstable when f&apos;(x*) &gt; 0.</li>
          <li>In higher dimensions, the eigenvalues of the Jacobian classify each equilibrium.</li>
          <li>Hartman-Grobman: near a hyperbolic equilibrium, the linearization tells the truth.</li>
          <li>A Lyapunov function that always decreases proves stability without solving the ODE.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
