'use client';

import { FluidsPageLayout } from '@/components/Fluids/FluidsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TermByTermBreakdown } from '@/components/Fluids/NavierStokes/TermByTermBreakdown';
import { MaterialDerivativeDemo } from '@/components/Fluids/NavierStokes/MaterialDerivativeDemo';
import { DimensionlessNumbers } from '@/components/Fluids/NavierStokes/DimensionlessNumbers';

export default function NavierStokesPage() {
  return (
    <FluidsPageLayout slug="navier-stokes">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Governing Equations of Fluid Motion
        </h2>
        <p className="text-foreground/80">
          One equation &mdash; Newton&apos;s second law for a fluid &mdash; governs everything
          from ocean currents to airflow over a wing. Take it apart one term at a time.
        </p>
      </section>

      {/* Demo 1: Term-by-Term Breakdown */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Term-by-Term Breakdown
        </h2>
        <p className="text-foreground/80 mb-4">
          Select one term at a time to see its contribution to the acceleration of a shear
          layer with an embedded vortex. Each term draws a distinct pattern.
        </p>
        <TermByTermBreakdown />
        <DeepDive title="The Governing Equations of Fluid Motion" accentColor="blue">
          <p>
            The Navier-Stokes equations describe how the velocity field of a fluid evolves
            over time. They are a statement of Newton&apos;s second law applied to a
            continuous medium: the acceleration of each fluid parcel equals the sum of all
            forces acting on it.
          </p>
          <div className="bg-muted/50 rounded-xl p-6 text-center">
            <div className="font-mono text-lg md:text-xl tracking-wide text-foreground mb-3">
              &rho;(&part;v/&part;t + (v&middot;&nabla;)v) = &minus;&nabla;p + &mu;&nabla;&sup2;v + f
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 text-xs text-muted-foreground">
              <div>
                <span className="font-mono text-orange-500 font-semibold">(v&middot;&nabla;)v</span>
                <p>Advection</p>
              </div>
              <div>
                <span className="font-mono text-blue-500 font-semibold">&minus;&nabla;p</span>
                <p>Pressure gradient</p>
              </div>
              <div>
                <span className="font-mono text-green-500 font-semibold">&mu;&nabla;&sup2;v</span>
                <p>Viscous diffusion</p>
              </div>
              <div>
                <span className="font-mono text-red-500 font-semibold">f</span>
                <p>External forces</p>
              </div>
            </div>
          </div>
          <p>
            For incompressible flow, these are coupled with the continuity equation
            &nabla;&middot;v = 0, which enforces conservation of mass. Together, they form
            a system of nonlinear partial differential equations that governs everything
            from ocean currents to airflow over a wing.
          </p>
          <p>
            Each term in the Navier-Stokes equations contributes a different physical
            effect.
          </p>
          <p>
            <strong>Advection (v&middot;&nabla;)v</strong> &mdash; The fluid carries its own
            momentum. Faster-moving fluid sweeps velocity downstream, creating the
            nonlinearity that makes turbulence possible.
          </p>
          <p>
            <strong>Pressure &minus;&nabla;p</strong> &mdash; Fluid accelerates from high to
            low pressure. The pressure field adjusts instantaneously to keep the flow
            incompressible.
          </p>
          <p>
            <strong>Viscosity &mu;&nabla;&sup2;v</strong> &mdash; Internal friction diffuses
            momentum from fast regions to slow regions. It smooths out sharp velocity
            gradients, like stirring honey.
          </p>
          <p>
            <strong>External Force f</strong> &mdash; Body forces like gravity or
            electromagnetic forces act uniformly on the fluid. They drive large-scale
            circulation patterns.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Material Derivative */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Material Derivative: Following the Flow
        </h2>
        <p className="text-foreground/80 mb-4">
          Follow a parcel through the nozzle. The flow pattern never changes, yet the parcel
          speeds up as it enters the throat &mdash; because it moves somewhere faster.
        </p>
        <MaterialDerivativeDemo />
        <DeepDive title="Material Derivative" accentColor="blue">
          <p>
            A key subtlety in fluid mechanics is the distinction between the{' '}
            <strong>Eulerian</strong> description (measuring at a fixed point) and the{' '}
            <strong>Lagrangian</strong> description (following a fluid parcel). The
            material derivative Dv/Dt = &part;v/&part;t + (v&middot;&nabla;)v captures
            how a parcel&apos;s velocity changes as it moves through a spatially varying
            field.
          </p>
          <p>
            <strong>Key insight:</strong> In the nozzle above, the flow is{' '}
            <em>steady</em> (&part;v/&part;t = 0 everywhere), yet each fluid parcel
            accelerates as it enters the throat. This is the convective acceleration
            (v&middot;&nabla;)v &mdash; the velocity changes not because the flow pattern
            changes in time, but because the parcel moves to a location with a
            different velocity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Reynolds Number */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Reynolds Number
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the four physical parameters and watch the flow move between regimes:
          smooth and laminar at low Re, chaotic and turbulent at high Re.
        </p>
        <DimensionlessNumbers />
        <DeepDive title="The Reynolds Number" accentColor="blue">
          <p>
            The Reynolds number Re = &rho;UL/&mu; is the ratio of inertial forces
            (advection) to viscous forces (diffusion). It determines the character of the
            flow: low Re gives smooth, predictable laminar flow, while high Re produces
            chaotic, unpredictable turbulence.
          </p>
          <p>
            <strong>Laminar (Re &lt; 2300)</strong> &mdash; Viscosity dominates. Fluid flows
            in smooth parallel layers with a parabolic velocity profile. Disturbances are
            damped out.
          </p>
          <p>
            <strong>Transitional (2300&ndash;4000)</strong> &mdash; Intermittent
            &ldquo;turbulent slugs&rdquo; appear and disappear. The flow switches
            unpredictably between laminar and turbulent.
          </p>
          <p>
            <strong>Turbulent (Re &gt; 4000)</strong> &mdash; Inertia dominates. Chaotic
            mixing, eddies at all scales, and enhanced transport characterize fully
            turbulent flow.
          </p>
        </DeepDive>
        <DeepDive title="The Millennium Prize Problem" accentColor="blue">
          <p>
            The Navier-Stokes equations have been used by engineers and physicists for
            nearly 200 years, yet a fundamental mathematical question remains open:
          </p>
          <blockquote className="border-l-4 border-blue-400 dark:border-blue-500 pl-4 py-2 bg-muted/50 rounded-r-lg">
            <p className="text-foreground italic">
              &ldquo;Do smooth, physically reasonable solutions to the 3D incompressible
              Navier-Stokes equations always exist, and if they exist, are they smooth
              for all time?&rdquo;
            </p>
          </blockquote>
          <p>
            In other words: given smooth initial conditions, can the velocity field develop
            a singularity (blow up to infinity) in finite time? There is no accepted answer yet. This is one
            of the seven <strong>Millennium Prize Problems</strong> posed by the Clay
            Mathematics Institute in 2000, with a prize of{' '}
            <strong className="text-module">$1,000,000</strong> for
            a correct proof or counterexample.
          </p>
          <p>
            The difficulty stems from the nonlinear advection term (v&middot;&nabla;)v.
            It can transfer energy to ever-smaller scales, potentially concentrating
            velocity gradients without bound. Proving that this cannot happen &mdash; or
            finding a case where it does &mdash; remains one of the greatest open
            problems in mathematics and physics.
          </p>
        </DeepDive>
      </section>
    </FluidsPageLayout>
  );
}
