import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { EnergyBudget } from '@/components/NavierStokes/Energy/EnergyBudget';
import { TaylorGreenDecay } from '@/components/NavierStokes/Energy/TaylorGreenDecay';
import { EnergyMixer } from '@/components/NavierStokes/Energy/EnergyMixer';

export const metadata: Metadata = {
  title: 'Energy and Dissipation | The Navier–Stokes Problem | MathAtlas',
  description:
    'Stir a fluid and watch its energy account balance, check the solver against the exact Taylor–Green vortex, and see why a fixed amount of energy can hide any amount of sharp motion.',
};

export default function EnergyPage() {
  return (
    <NavierStokesPageLayout slug="energy-and-dissipation">
      <PageHeader title="Energy and Dissipation" theme="violet">
        <p>
          Stir a drink and stop. Within a minute the swirl has gone, and the drink is very slightly warmer. The Navier–Stokes equations contain that fact as an exact
          identity: energy is never created, only supplied from outside or turned into heat by viscosity. It is the most important thing known about the equations in
          three dimensions, and it is also where our knowledge nearly runs out.
        </p>
      </PageHeader>

      <DemoSection
        title="An Account That Balances"
        intro="Push the fluid as hard as you like. The pink dashed line is what you have supplied, green is the energy still moving and red is heat."
        demo={<EnergyBudget />}
        minHeight={800}
      >
        <Theorem kind="Theorem" name="The energy identity" accent="violet">
          For a smooth solution with force f, <span className="whitespace-nowrap">d/dt ½∫|u|² dx</span> = −ν∫|∇u|² dx + ∫f·u dx. With no force the energy can only fall.
        </Theorem>
        <Proof accent="violet">
          Take the dot product of the equations with u and integrate. The advection term contributes ∫u·(u·∇)u = ∫∇·(u|u|²/2) = 0, and the pressure term ∫u·∇p = −∫p∇·u = 0,
          both because ∇·u = 0. Integrating νu·Δu by parts gives −ν∫|∇u|².
        </Proof>
        <Prose>
          For an incompressible flow ∫|∇u|² equals ∫|ω|², so the loss is set by the enstrophy Z = ½∫|ω|²: energy falls at the rate 2νZ. Fluid that spins in fine detail
          loses its energy fastest.
        </Prose>
      </DemoSection>

      <DemoSection
        title="A Solution You Can Write Down"
        intro="Exact solutions of the Navier–Stokes equations are rare. This chequerboard of eddies is one, and it gives the solver a formula to be tested against."
        demo={<TaylorGreenDecay />}
        minHeight={800}
      >
        <Prose>
          The pattern fades without changing shape, like a single wave in the <ModuleLink href="/fourier">heat equation</ModuleLink>. Its three-dimensional version, studied
          by Taylor and Green in 1937, has no known formula: it folds itself into ever finer structures, and it is still a standard test for computer codes.
        </Prose>
      </DemoSection>

      <DemoSection
        title="What Energy Does Not Tell You"
        intro="You have one unit of energy to share out between eddies of five sizes. Try to keep the spin small, then try to make it large."
        demo={<EnergyMixer />}
        minHeight={980}
      >
        <Prose>
          A bound on energy is a bound on the total, not on how concentrated it is. A small region could hold a modest amount of energy moving at enormous speed.
          To rule out a singularity you must control something that sees concentration, such as the enstrophy, and in three dimensions stretching can make the enstrophy
          grow.
        </Prose>
        <DeepDive title="What is controlled for ever, and what is not" accentColor="violet">
          <p>
            Integrate the energy identity in time with no force. For every T, ½‖u(T)‖² + ν∫<sub>0</sub><sup>T</sup>‖∇u‖² dt = ½‖u<sub>0</sub>‖². Two facts follow in any dimension: the energy is bounded at
            every moment, and the enstrophy has a finite integral over all time. The second allows the enstrophy to be huge, or infinite, at isolated moments, as long as
            they are brief.
          </p>
          <p>
            These two bounds are strong enough to build the weak solutions of <LessonLink slug="weak-solutions" />. They are not strong enough to show those solutions are
            smooth, and <LessonLink slug="scaling-and-criticality" /> explains exactly how far short they fall.
          </p>
        </DeepDive>
      </DemoSection>

      <Takeaways
        points={[
          'With no force, the energy of a smooth flow falls at the rate ν∫|∇u|², and what is lost becomes heat.',
          'Advection and pressure move energy about but never create or destroy it.',
          <React.Fragment key="tg">
            The Taylor–Green vortex is an exact two-dimensional solution whose energy decays as e<sup>−4νm²t</sup>.
          </React.Fragment>,
          'A bounded energy allows any amount of enstrophy, so energy alone cannot rule out a singularity.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="turbulence" /> for how energy travels from large eddies to small ones, and <LessonLink slug="averaged-equations" /> for a proof that energy
            alone cannot settle the problem.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
