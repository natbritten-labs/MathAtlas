import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { VorticityCarried } from '@/components/NavierStokes/Vorticity/VorticityCarried';
import { VortexStretching } from '@/components/NavierStokes/Vorticity/VortexStretching';
import { GradientModel } from '@/components/NavierStokes/Vorticity/GradientModel';

export const metadata: Metadata = {
  title: 'Vorticity and Stretching | The Navier–Stokes Problem | MathAtlas',
  description:
    'Follow drops of fluid that keep their spin in two dimensions, stretch a vortex tube until it spins faster, and watch a velocity-gradient model that stands still in 2D and blows up in 3D.',
};

export default function VorticityPage() {
  return (
    <NavierStokesPageLayout slug="vorticity">
      <PageHeader title="Vorticity and Stretching" theme="violet">
        <p>
          Put a tiny paddle wheel in a moving fluid. How fast it turns, and about which axis, is the vorticity ω = ∇×u at that point (twice the rate of turning, to be
          exact). Vorticity is the best way to see what separates two dimensions from three. In a flat flow, spin is carried about like a dye and never increases. In
          three dimensions a spinning column can be pulled longer and thinner, and like a skater pulling in their arms it turns faster.
        </p>
      </PageHeader>

      <DemoSection
        title="In Two Dimensions, Spin Is Carried"
        intro="Three marked drops ride the flow, and the chart records the vorticity at each. Move them, and switch viscosity on and off."
        demo={<VorticityCarried />}
        minHeight={820}
      >
        <Prose>
          With no viscosity each line on the chart stays flat: in 2D, vorticity is a label attached to the fluid. It follows that the largest value can never rise, which is
          why <LessonLink slug="two-dimensions-is-solved" /> has a happy ending.
        </Prose>
      </DemoSection>

      <DemoSection
        title="In Three Dimensions, It Can Be Stretched"
        intro="A tube of spinning fluid sits in a flow that pulls it out along its axis and squeezes it from the sides. The contest is between stretching and viscosity."
        demo={<VortexStretching />}
        minHeight={900}
      >
        <Formula>∂ω/∂t + (u·∇)ω = (ω·∇)u + νΔω</Formula>
        <Prose>
          The term (ω·∇)u on the right is vortex stretching. In a flat flow ω points straight out of the plane and nothing varies in that direction, so the term is zero. In
          three dimensions it is there, and it is the reason the Millennium problem is open. The steady balance of stretching and viscosity was found by Jan Burgers in
          1948.
        </Prose>
        <DeepDive title="Where the vorticity equation comes from" accentColor="violet">
          <p>
            Take the curl of the Navier–Stokes equations. The pressure disappears, because the curl of a gradient is zero. Expanding the curl of (u·∇)u gives
            (u·∇)ω − (ω·∇)u once ∇·u = 0 and ∇·ω = 0 are used. The first piece is carrying and the second, moved across, is stretching.
          </p>
          <p>
            The pressure has gone, but its long reach has not. To advance ω you need u, and u is recovered from ω by the Biot–Savart law, an integral over the whole fluid.
            Curl and these identities are covered in <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="A Gradient That Feeds on Itself"
        intro="In the tube the strain was fixed from outside. What if a drop’s own velocity gradient sets the strain? This simplified equation answers in both dimensions."
        demo={<GradientModel />}
        minHeight={860}
      >
        <Prose>
          Patrick Vieillefosse studied this “restricted Euler” equation in 1982. What it leaves out is the non-local part of the pressure, through which the rest of the fluid
          pushes back on the drop. Whether that push is always enough to prevent a runaway is, in essence, the open question. Models that keep more of the physics appear in{' '}
          <LessonLink slug="euler-singularities" />.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'Vorticity ω = ∇×u measures how fast each bit of fluid is spinning.',
          'In 2D it is carried with the fluid and spread by viscosity, so its largest value never grows.',
          'In 3D the term (ω·∇)u can strengthen it. Under a steady pull the growth is exponential, and viscosity halts it at Burgers’ vortex.',
          'Finite-time blow-up needs the strain to grow with the vorticity. A model with that feedback does blow up in 3D and stands still in 2D.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="partial-regularity" /> for the theorem that blow-up must show itself in the vorticity, and{' '}
            <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink> for circulation and lift.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
