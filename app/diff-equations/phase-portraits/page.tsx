'use client';

import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PhasePortraitDemo } from '@/components/DiffEquations/PhasePortraits/PhasePortraitDemo';
import { NullclineDemo } from '@/components/DiffEquations/PhasePortraits/NullclineDemo';
import { LinearSystemClassifier } from '@/components/DiffEquations/PhasePortraits/LinearSystemClassifier';

export default function PhasePortraitsPage() {
  return (
    <DiffEquationsPageLayout slug="phase-portraits">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Phase Plane
        </h2>
        <p className="text-foreground/80">
          Plot two state variables against each other instead of against time, and a system&apos;s
          whole story appears at once: spirals, saddles, nodes, and centers.
        </p>
      </section>

      {/* Demo 1: Phase Portrait */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Phase Portrait Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a preset system, then click anywhere on the plane to launch trajectories. Notice
          how each preset has its own shape: spiraling in, fleeing out, or circling forever.
        </p>
        <PhasePortraitDemo />
        <DeepDive title="Phase Portrait Visualizer" accentColor="cyan">
          <p>
            A <strong>phase portrait</strong> captures the complete qualitative behavior of a
            two-dimensional autonomous system. Instead of plotting solutions against time, we
            plot the state variables against each other, revealing the geometry of the flow:
            spirals, saddles, nodes, and centers emerge as trajectories weave through the
            phase plane.
          </p>
          <p>
            Every point in the phase plane represents a state of the system, and the vector
            field assigns a velocity to each state. By tracing trajectories from different
            initial conditions, we see how the system evolves without solving a single
            equation analytically.
          </p>
          <p>
            Explore classic 2D linear systems by selecting a preset and clicking on the phase
            plane to launch trajectories from different initial conditions. The vector field
            arrows show the instantaneous direction of motion at each point; trajectories
            are integrated forward using the fourth-order Runge-Kutta method.
          </p>
          <p>
            <strong>Key insight:</strong> The qualitative shape of trajectories -- whether
            they spiral inward, diverge outward, or orbit in closed loops -- is determined
            entirely by the eigenvalues of the coefficient matrix. Real eigenvalues produce
            nodes and saddles; complex eigenvalues produce spirals and centers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Nullclines */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Nullcline Analysis
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to add trajectories. On the <span className="text-red-400">red</span> nullcline
          the flow is purely vertical, on the <span className="text-blue-400">blue</span> one
          purely horizontal, and equilibria sit where they cross.
        </p>
        <NullclineDemo />
        <DeepDive title="Nullcline Analysis" accentColor="cyan">
          <p>
            <strong>Nullclines</strong> are curves where one component of the velocity is
            zero. On an <span className="text-red-400">x-nullcline</span>, the horizontal
            velocity vanishes (dx/dt = 0), so the flow is purely vertical. On a{' '}
            <span className="text-blue-400">y-nullcline</span>, the vertical velocity
            vanishes (dy/dt = 0), so the flow is purely horizontal. Equilibria occur where
            nullclines intersect.
          </p>
          <p>
            <strong>Key insight:</strong> Nullclines partition the phase plane into regions
            where the signs of dx/dt and dy/dt are constant. By checking which direction the
            flow moves in each region, you can sketch the qualitative behavior of the system
            without solving anything -- a technique called <em>qualitative analysis</em>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Linear System Classifier */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Linear System Classifier
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the a, b, c, d sliders and watch the dot travel across the trace-determinant
          diagram. Crossing a boundary changes the portrait: node to spiral, stable to unstable,
          or into a saddle.
        </p>
        <LinearSystemClassifier />
        <DeepDive title="Linear System Classifier" accentColor="cyan">
          <p>
            For a linear system <strong>x&apos; = Ax</strong>, the behavior near the origin
            is completely determined by the <strong>trace</strong> and{' '}
            <strong>determinant</strong> of the matrix A. The trace-determinant plane provides
            a complete classification: the parabola det = tr&sup2;/4 separates real eigenvalues
            (nodes) from complex eigenvalues (spirals), while the sign of the trace determines
            stability, and the sign of the determinant distinguishes saddles from all other types.
          </p>
          <p>
            <strong>Key insight:</strong> Move the sliders and watch the dot on the
            trace-determinant diagram traverse different classification regions. Crossing the
            parabola transitions between nodes and spirals; crossing the trace = 0 axis
            switches between stable and unstable; crossing the det = 0 axis produces a
            saddle point. This classification extends to nonlinear systems near hyperbolic
            equilibria via <em>linearization</em>.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A phase portrait shows how a 2D system behaves without solving it.</li>
          <li>Nullclines split the plane into regions of similar flow; equilibria sit where they cross.</li>
          <li>The trace and determinant of A classify every linear system.</li>
          <li>Real eigenvalues give nodes and saddles; complex ones give spirals and centers.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
