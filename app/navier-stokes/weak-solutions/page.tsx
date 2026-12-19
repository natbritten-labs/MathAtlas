import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { TruncatedFlows } from '@/components/NavierStokes/WeakSolutions/TruncatedFlows';
import { WeakFormTester } from '@/components/NavierStokes/WeakSolutions/WeakFormTester';
import { VanishingViscosity } from '@/components/NavierStokes/WeakSolutions/VanishingViscosity';

export const metadata: Metadata = {
  title: 'Weak Solutions | The Navier–Stokes Problem | MathAtlas',
  description:
    'Leray’s 1934 solutions of the Navier–Stokes equations as limits of truncated flows, a live test of what a weak solution is, and energy loss that survives when viscosity goes to zero.',
};

export default function WeakSolutionsPage() {
  return (
    <NavierStokesPageLayout slug="weak-solutions">
      <PageHeader title="Weak Solutions" theme="violet">
        <p>
          In 1934 Jean Leray could not prove that fluids in three dimensions stay smooth, so he changed the question. He widened the idea of a solution to allow rough
          ones, and proved that at least one always exists, for all time, from any start with finite energy. He called them “turbulent solutions”, suspecting that
          breakdown and turbulence were connected. Eberhard Hopf extended the result to flows in containers in 1951. It remains the best general existence theorem we have.
        </p>
      </PageHeader>

      <DemoSection
        title="Building a Solution From Easier Ones"
        intro="Keep only the waves longer than some limit, and the equations become a finite system that can never blow up. Here are three such limits from the same start."
        demo={<TruncatedFlows />}
        minHeight={760}
      >
        <Theorem name="Leray, 1934; Hopf, 1951" accent="violet">
          For every divergence-free u<sub>0</sub> with finite energy there is a weak solution u of the Navier–Stokes equations on ℝ³ for all t ≥ 0, with{' '}
          <span className="whitespace-nowrap">½‖u(t)‖² + ν∫<sub>0</sub><sup>t</sup>‖∇u‖² ds ≤ ½‖u<sub>0</sub>‖².</span>
        </Theorem>
        <Prose>
          Note the “≤” where a smooth flow has “=”. Some energy might vanish in the limit without passing through viscosity. The theorem also says nothing about there being
          only one such solution, which is the subject of <LessonLink slug="non-uniqueness" />.
        </Prose>
        <DeepDive title="Why the limit exists, and what it loses" accentColor="violet">
          <p>
            All the truncated flows obey the same energy bound, so they lie in a bounded set. In an infinite-dimensional space that is not enough to pick out a convergent
            sequence in the usual sense, but it does give a weakly convergent one: every average against a fixed smooth function settles down. Products are the danger, since
            the weak limit of a square need not be the square of the weak limit.
          </p>
          <p>
            The bound on ∫‖∇u‖² rescues the product. It prevents energy from escaping to infinitely fine waves for most times, which gives strong convergence of u itself, and
            uu then converges to the right thing. What cannot be recovered is the gradient, so smoothness may be lost. The ideas of weak convergence and Lᵖ spaces are in{' '}
            <ModuleLink href="/measure-theory">Measure Theory</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="What “Weak” Means"
        intro="How can something with a jump solve a differential equation? Do not ask for derivatives at a point. Multiply by a smooth bump, integrate, and ask for the total to be zero, wherever the bump is."
        demo={<WeakFormTester />}
        minHeight={860}
      >
        <Prose>
          Integration by parts moves every derivative from u, which may not have any, onto the bump, which has as many as you like. A smooth function passes all the tests
          exactly when it solves the equation in the ordinary way. For Navier–Stokes the bumps are divergence-free vector fields, and the pressure drops out of the test.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Energy Can Vanish Into a Shock"
        intro="Why would Leray’s theorem have an inequality? Take a wave that breaks, and make the fluid thinner and thinner."
        demo={<VanishingViscosity />}
        minHeight={720}
      >
        <Prose>
          For Burgers’ equation the lost energy can be computed. Lars Onsager suggested in 1949 that turbulence does something similar: that rough solutions of the equations
          without viscosity could dissipate energy all the same. Philip Isett proved in 2018 that such solutions exist right up to the roughness Onsager predicted.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'A weak solution is one that balances when averaged against every smooth test function, even where it has no derivatives.',
          'Leray proved in 1934 that weak solutions exist for all time from any start with finite energy.',
          'They are limits of truncated or smoothed flows that share one energy bound.',
          'Nobody has shown that they are always smooth, and recent work suggests that one start can have more than one of them.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="burgers-and-blow-up" /> for shocks, and <LessonLink slug="partial-regularity" /> for how rough a weak solution can be.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
