'use client';

import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PredatorPreyDemo } from '@/components/DiffEquations/Nonlinear/PredatorPreyDemo';
import { VanDerPolDemo } from '@/components/DiffEquations/Nonlinear/VanDerPolDemo';
import { PendulumPhaseDemo } from '@/components/DiffEquations/Nonlinear/PendulumPhaseDemo';

export default function NonlinearSystemsPage() {
  return (
    <DiffEquationsPageLayout slug="nonlinear">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Nonlinear Systems
        </h2>
        <p className="text-foreground/80">
          Most real systems are nonlinear, and they can do things linear ones never can: settle
          onto a single rhythm from any start, or swing over the top.
        </p>
      </section>

      {/* Demo 1: Predator-Prey */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Lotka-Volterra Predator-Prey Model
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the phase portrait to pick starting populations and press Play. Every start
          gives a closed loop, but the size of the loop depends on where you click.
        </p>
        <PredatorPreyDemo />
        <DeepDive title="Lotka-Volterra Predator-Prey Model" accentColor="cyan">
          <p>
            Most real-world differential equations are <strong>nonlinear</strong>. Unlike linear
            systems, nonlinear systems can exhibit dramatically different behavior: closed orbits
            that are not ellipses, <strong>limit cycles</strong> that attract or repel nearby
            trajectories, and sensitive dependence on parameters. In this section, we explore
            three classic nonlinear systems that reveal the richness of nonlinear dynamics.
          </p>
          <p>
            A central result is the <strong className="text-sky-600 dark:text-sky-400">
            Poincare-Bendixson theorem</strong>: in two-dimensional autonomous systems, the only
            possible long-term behaviors are convergence to an equilibrium, convergence to a
            limit cycle, or escape to infinity. There is no chaos in the plane -- that requires
            at least three dimensions.
          </p>
          <p>
            The Lotka-Volterra equations model the interaction between prey (x) and predators (y).
            Prey grow exponentially in the absence of predators, while predators decline without
            prey. Their interaction creates <strong>closed orbits</strong> in the phase plane --
            perpetual oscillations where prey and predator populations rise and fall in a delayed cycle.
          </p>
          <div className="bg-gray-100 dark:bg-gray-800/50 rounded-lg p-3 font-mono text-sm text-sky-700 dark:text-sky-300">
            dx/dt = alpha · x - beta · x · y &nbsp;&nbsp;(prey growth minus predation)<br />
            dy/dt = delta · x · y - gamma · y &nbsp;&nbsp;(predator growth minus death)
          </div>
          <p>
            <strong>Key insight:</strong> This is a <strong>conservative system</strong> -- it
            has a conserved quantity (the Lotka-Volterra integral), so trajectories form closed
            orbits. The equilibrium point at (gamma/delta, alpha/beta) is a center, not a
            spiral. Energy is neither added nor dissipated, so oscillations persist forever
            without damping or growing. Click different starting points to see orbits of
            different amplitudes.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Van der Pol */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Van der Pol Oscillator
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play and watch trajectories from inside and outside spiral onto the same loop,
          the limit cycle. Raise mu to turn smooth swings into sudden jumps.
        </p>
        <VanDerPolDemo />
        <DeepDive title="Van der Pol Oscillator" accentColor="cyan">
          <p>
            The Van der Pol oscillator is a <strong>dissipative system</strong> with a
            remarkable property: it has a <strong className="text-sky-600 dark:text-sky-400">
            stable limit cycle</strong>. Trajectories starting inside the limit cycle spiral
            outward, and trajectories starting outside spiral inward -- all converging to the
            same periodic orbit. The parameter mu controls the strength of the nonlinear damping.
          </p>
          <div className="bg-gray-100 dark:bg-gray-800/50 rounded-lg p-3 font-mono text-sm text-sky-700 dark:text-sky-300">
            x&apos;&apos; - μ(1 - x<sup>2</sup>)x&apos; + x = 0<br />
            System form: dx/dt = y, &nbsp; dy/dt = μ(1 - x<sup>2</sup>)y - x
          </div>
          <p>
            <strong>Key insight:</strong> For small mu, oscillations are nearly sinusoidal.
            As mu increases, the system exhibits <strong>relaxation oscillations</strong> --
            long periods of slow change punctuated by rapid jumps. The limit cycle exists for
            all mu &gt; 0 and is guaranteed by the Poincare-Bendixson theorem: the origin is
            an unstable equilibrium, and trajectories are bounded, so they must converge to a
            periodic orbit.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Nonlinear Pendulum */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Nonlinear Pendulum Phase Portrait
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the phase portrait to pick a starting state, then press Play. Small pushes swing
          it back and forth; big ones send it over the top. The separatrix is the dividing line.
        </p>
        <PendulumPhaseDemo />
        <DeepDive title="Nonlinear Pendulum Phase Portrait" accentColor="cyan">
          <p>
            The simple pendulum is one of the most important nonlinear systems. Its phase
            portrait reveals three qualitatively different types of motion:
            <strong> libration</strong> (back-and-forth swinging),
            <strong> rotation</strong> (going over the top), and the
            <strong className="text-sky-600 dark:text-sky-400"> separatrix</strong> -- the
            critical energy level that divides the two regimes.
          </p>
          <div className="bg-gray-100 dark:bg-gray-800/50 rounded-lg p-3 font-mono text-sm text-sky-700 dark:text-sky-300">
            θ&apos;&apos; + (g/L) sin(θ) = 0<br />
            System form: dθ/dt = ω, &nbsp; dω/dt = -(g/L) sin(θ)
          </div>
          <p>
            <strong>Key insight:</strong> The pendulum is a <strong>conservative
            system</strong> (Hamiltonian), so its phase portrait consists of level curves of
            the energy function E = (1/2)ω<sup>2</sup> - (g/L)cos(θ). The saddle points at
            θ = ±π correspond to the unstable upright equilibrium. The separatrix
            connects these saddle points and represents the trajectory where the pendulum
            just barely reaches the top with zero velocity.
          </p>
        </DeepDive>
        <DeepDive title="Conservative vs. Dissipative Systems" accentColor="cyan">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-sky-50 dark:bg-sky-900/15 rounded-lg p-4 border border-sky-200 dark:border-sky-800/40">
              <h3 className="font-semibold text-sky-700 dark:text-sky-400 mb-2">
                Conservative Systems
              </h3>
              <ul className="space-y-1 text-sm">
                <li>Preserve a conserved quantity (energy, integral of motion)</li>
                <li>Phase portraits show closed orbits (not limit cycles)</li>
                <li>Orbits depend on initial conditions -- different ICs give different orbits</li>
                <li>Examples: pendulum, Lotka-Volterra, Hamiltonian systems</li>
              </ul>
            </div>
            <div className="bg-primary/10 rounded-lg p-4 border border-primary/30">
              <h3 className="font-semibold text-module mb-2">
                Dissipative Systems
              </h3>
              <ul className="space-y-1 text-sm">
                <li>Energy is added or removed by nonlinear mechanisms</li>
                <li>Can have limit cycles -- isolated periodic orbits that attract neighbors</li>
                <li>Long-term behavior is independent of initial conditions (within basin)</li>
                <li>Examples: Van der Pol, biological oscillators, electronic circuits</li>
              </ul>
            </div>
          </div>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Limit cycles are isolated periodic orbits that only nonlinear systems can have.</li>
          <li>Poincar&eacute;-Bendixson: in the plane there is no chaos; that needs three dimensions.</li>
          <li>Conservative systems give families of closed orbits; dissipative ones can attract to one.</li>
          <li>A separatrix divides the phase plane into regions of different behavior.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
