import type { Metadata } from 'next';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SIRModelDemo } from '@/components/DiffEquations/Applications/SIRModelDemo';
import { RLCCircuitDemo } from '@/components/DiffEquations/Applications/RLCCircuitDemo';
import { OrbitMechanicsDemo } from '@/components/DiffEquations/Applications/OrbitMechanicsDemo';
import { DoublePendulumDemo } from '@/components/DiffEquations/Applications/DoublePendulumDemo';

export const metadata: Metadata = {
  title: 'Applications Gallery | Differential Equations',
  description:
    'Explore real-world applications of differential equations: epidemic modeling, electrical circuits, orbital mechanics, and chaotic double pendulums.',
};

export default function ApplicationsPage() {
  return (
    <DiffEquationsPageLayout slug="applications">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Differential Equations in the Real World
        </h2>
        <p className="text-foreground/80">
          Epidemics, circuits, planets, and pendulums all run on the same equations. Adjust the
          parameters in each demo below and watch the theory play out.
        </p>
      </section>

      {/* Demo 1: SIR Model */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          SIR Epidemic Model
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the infection rate &beta; and recovery rate &gamma;. When R<sub>0</sub>&nbsp;=&nbsp;&beta;/&gamma;
          rises above 1 the epidemic spikes; below 1 it dies out.
        </p>
        <SIRModelDemo />
        <DeepDive title="SIR Epidemic Model" accentColor="cyan">
          <p>
            Every topic in this module -- direction fields, second-order oscillators, phase portraits,
            stability analysis, and chaos -- finds direct expression in real-world systems. This gallery
            showcases four applications that connect ODE theory to <strong>epidemiology</strong>,{' '}
            <strong>electrical engineering</strong>, <strong>celestial mechanics</strong>, and{' '}
            <strong>nonlinear dynamics</strong>.
          </p>
          <p>
            The SIR model is a system of three coupled first-order ODEs describing the spread of an
            infectious disease through a population. The variables <strong>S</strong> (susceptible),{' '}
            <strong>I</strong> (infected), and <strong>R</strong> (recovered) satisfy
            dS/dt&nbsp;=&nbsp;-&beta;SI, dI/dt&nbsp;=&nbsp;&beta;SI&nbsp;-&nbsp;&gamma;I,
            dR/dt&nbsp;=&nbsp;&gamma;I. The basic reproduction number R<sub>0</sub>&nbsp;=&nbsp;&beta;/&gamma;
            determines whether an epidemic occurs: when R<sub>0</sub>&nbsp;&gt;&nbsp;1 the disease
            spreads exponentially before burning out.
          </p>
          <p>
            <strong>Connection to theory:</strong> This is a nonlinear autonomous system whose phase
            portrait (shown in the S-I plane) reveals a single trajectory for each set of initial
            conditions. The nullcline S&nbsp;=&nbsp;&gamma;/&beta; marks the peak of the infection
            curve -- exactly the kind of qualitative analysis studied in the phase portraits module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: RLC Circuit */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          RLC Circuit Oscillations
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust resistance, inductance, and capacitance. Resistance acts like damping: raise it
          and the ringing charge settles without oscillating.
        </p>
        <RLCCircuitDemo />
        <DeepDive title="RLC Circuit Oscillations" accentColor="cyan">
          <p>
            An RLC circuit obeys the second-order ODE Lq&Prime;&nbsp;+&nbsp;Rq&prime;&nbsp;+&nbsp;q/C&nbsp;=&nbsp;V(t),
            which is mathematically identical to the spring-mass system mx&Prime;&nbsp;+&nbsp;bx&prime;&nbsp;+&nbsp;kx&nbsp;=&nbsp;F(t).
            Resistance R plays the role of damping, inductance L acts as inertia, and
            capacitance C corresponds to the spring compliance. The same three regimes appear:
            underdamped (oscillatory), critically damped, and overdamped.
          </p>
          <p>
            <strong>Connection to theory:</strong> This is the same characteristic equation
            Lr<sup>2</sup>&nbsp;+&nbsp;Rr&nbsp;+&nbsp;1/C&nbsp;=&nbsp;0 from the second-order
            oscillators module. The discriminant R<sup>2</sup>&nbsp;-&nbsp;4L/C determines the
            damping regime, exactly as b<sup>2</sup>&nbsp;-&nbsp;4mk does for the mechanical
            spring-mass system.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Orbit Mechanics */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Orbital Mechanics
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the initial velocity and watch the orbit go from circle to ellipse, then
          escape on a parabola or hyperbola once the energy reaches zero.
        </p>
        <OrbitMechanicsDemo />
        <DeepDive title="Orbital Mechanics" accentColor="cyan">
          <p>
            The two-body gravitational problem reduces to a second-order ODE for the radial
            coordinate: r&Prime;&nbsp;=&nbsp;-GM/r<sup>2</sup>&nbsp;+&nbsp;L<sup>2</sup>/(m<sup>2</sup>r<sup>3</sup>).
            The initial velocity determines the total energy and therefore the orbit type:
            circular, elliptical, parabolic, or hyperbolic. This is a conservative system where
            kinetic and potential energy trade off while total energy stays constant.
          </p>
          <p>
            <strong>Connection to theory:</strong> Orbital mechanics illustrates stability analysis
            in a central force field. Circular orbits are equilibria of the effective radial
            potential. Small perturbations yield closed (elliptical) orbits -- an example of stable
            oscillation about an equilibrium, just as in the stability module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Double Pendulum */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Chaotic Double Pendulum
        </h2>
        <p className="text-foreground/80 mb-4">
          Two pendulums start 0.001 radians apart. Set a small starting angle &theta;<sub>2</sub>{' '}
          and they swing together; set a large one and they tumble and soon go separate ways.
        </p>
        <DoublePendulumDemo />
        <DeepDive title="Chaotic Double Pendulum" accentColor="cyan">
          <p>
            The double pendulum is governed by a system of two coupled, nonlinear second-order ODEs
            derived from the Lagrangian. For small angles the system is nearly integrable and periodic;
            for large angles it exhibits <strong>deterministic chaos</strong>. Two pendulums with
            initial angles differing by just 0.001 radians rapidly diverge -- the hallmark of
            sensitive dependence on initial conditions.
          </p>
          <p>
            <strong>Connection to theory:</strong> This demonstration ties together nonlinear
            dynamics, bifurcations, and chaos. At small angles the linearized system predicts
            two normal modes; at large angles the full nonlinear equations produce the same kind
            of sensitive dependence seen in the Lorenz attractor module. The transition between
            regular and chaotic motion is itself a bifurcation.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>SIR epidemics spread when R<sub>0</sub>&nbsp;&gt;&nbsp;1 and burn out when R<sub>0</sub>&nbsp;&lt;&nbsp;1.</li>
          <li>An RLC circuit obeys the same equation as a spring-mass oscillator.</li>
          <li>In orbital mechanics, the total energy decides the orbit type.</li>
          <li>The double pendulum moves from regular to chaotic motion as the swing grows.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
