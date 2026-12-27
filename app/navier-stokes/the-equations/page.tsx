import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { TermToggles } from '@/components/NavierStokes/TheEquations/TermToggles';
import { PressureProjection } from '@/components/NavierStokes/TheEquations/PressureProjection';
import { CylinderWake } from '@/components/NavierStokes/TheEquations/CylinderWake';

export const metadata: Metadata = {
  title: 'The Equations | The Navier–Stokes Problem | MathAtlas',
  description:
    'Switch advection, pressure, viscosity and force on and off in a live Navier–Stokes solver, see what the pressure removes, and measure the Strouhal number of a vortex street.',
};

export default function TheEquationsPage() {
  return (
    <NavierStokesPageLayout slug="the-equations">
      <PageHeader title="The Equations" theme="violet">
        <p>
          The Navier–Stokes equations are Newton’s second law for a fluid. A small parcel speeds up or slows down because it is pushed by pressure, dragged by its
          neighbours through viscosity, and perhaps stirred from outside. Navier derived the viscous term in 1822 from a picture of interacting molecules; Stokes reached
          it in 1845 by treating the fluid as continuous, which is how it is taught now. Each term has a job, and you can see the job by taking the term away.
        </p>
      </PageHeader>

      <DemoSection
        title="Four Terms, Four Switches"
        intro="The same stirrable fluid, with each term on its own switch. Turn one off, and compare the vorticity and the divergence with what you had before."
        demo={<TermToggles />}
        minHeight={860}
      >
        <Formula>∂u/∂t = −(u·∇)u − ∇p + νΔu + f, &nbsp;&nbsp; ∇·u = 0</Formula>
        <Prose>
          Advection, (u·∇)u, says that the fluid carries its own velocity with it. It is the only nonlinear term, and all the difficulty is there. Viscosity, νΔu, evens
          out differences between neighbours, as in the <ModuleLink href="/partial-differential-equations/heat">heat equation</ModuleLink>. The constant ν is the kinematic viscosity: about one
          millionth of a square metre per second for water.
        </Prose>
      </DemoSection>

      <DemoSection
        title="What Pressure Is For"
        intro="An incompressible fluid cannot pile up anywhere. Mix a spinning motion with a spreading one, and see which part the pressure allows."
        demo={<PressureProjection />}
        minHeight={700}
      >
        <Prose>
          Pressure has no equation of its own. At every instant it takes whatever value is needed to keep the divergence zero, and to do that it must respond to the whole
          fluid at once. Subtracting the gradient part is called the Leray projection, and it makes the equations non-local: what happens here depends immediately on what
          happens everywhere.
        </Prose>
        <DeepDive title="Finding the pressure from the velocity" accentColor="violet">
          <p>
            Take the divergence of the equations. Because ∇·u = 0, the time derivative and the viscous term both drop out, leaving −Δp = ∇·((u·∇)u) when the force has no
            divergence. This is Poisson’s equation, and its solution at a point is an integral over all the fluid. In Fourier series it is simple: the component of each
            wave along its own direction of travel is removed, <span className="whitespace-nowrap">û − k(k·û)/|k|²</span>.
          </p>
          <p>
            Divergence, gradient and the theorem behind the split are in <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink>; the waves are in{' '}
            <ModuleLink href="/fourier">Fourier</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="The Reynolds Number"
        intro="Change the speed, the size and the viscosity together and the flow can look exactly the same. Only the combination Re = UL/ν matters. Put a cylinder in a stream and turn it up."
        demo={<CylinderWake />}
        minHeight={720}
      >
        <Formula>Re = UL/ν = (strength of advection) / (strength of viscosity)</Formula>
        <Prose>
          Osborne Reynolds used this ratio in 1883 to predict when flow in a pipe turns turbulent. The vortex street is named after Theodore von Kármán, who analysed its
          stability in 1911 and 1912, and the dimensionless frequency after Vincenc Strouhal, who studied singing wires in 1878. For more on wakes, lift and drag see{' '}
          <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink>.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'The equations are Newton’s second law for a parcel of fluid: advection, pressure, viscosity and any outside force.',
          'Advection is the only nonlinear term. Without it every solution stays smooth.',
          'Pressure removes exactly the part of the motion that would compress the fluid, and it acts everywhere at once.',
          'The Reynolds number UL/ν compares advection with viscosity. A cylinder wake is steady below about 47 and sheds vortices above it.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="scaling-and-criticality" /> for what rescaling does to every term, and <LessonLink slug="turbulence" /> for what happens when the Reynolds
            number is very large.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
