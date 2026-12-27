import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { Characteristics } from '@/components/NavierStokes/Burgers/Characteristics';
import { ViscosityWins } from '@/components/NavierStokes/Burgers/ViscosityWins';
import { FractalBurgers } from '@/components/NavierStokes/Burgers/FractalBurgers';

export const metadata: Metadata = {
  title: 'Burgers and Blow-Up | The Navier–Stokes Problem | MathAtlas',
  description:
    'Shape a wave and predict the moment it breaks, add viscosity and check the solver against the exact Cole–Hopf solution, then weaken the friction until waves can break again.',
};

export default function BurgersPage() {
  return (
    <NavierStokesPageLayout slug="burgers-and-blow-up">
      <PageHeader title="Burgers and Blow-Up" theme="violet">
        <p>
          Before asking whether a hard equation can break down, look at an easy one that does. Throw away the pressure and all but one dimension of space, and
          Navier–Stokes becomes Burgers’ equation. Without viscosity its smooth waves steepen and break at a time you can calculate in advance. With viscosity they never
          do. Everything that is unknown in three dimensions can be worked out here by hand.
        </p>
      </PageHeader>

      <DemoSection
        title="A Wave That Breaks"
        intro="Each point of the wave moves at a speed equal to its own height, so high points overtake low ones. Shape the wave and see when it breaks."
        demo={<Characteristics />}
        minHeight={900}
      >
        <Theorem name="Breaking time" accent="violet">
          Let u<sub>0</sub> be smooth and periodic. The solution of <span className="whitespace-nowrap">∂u/∂t + u ∂u/∂x = 0</span> starting from u<sub>0</sub> is smooth until exactly{' '}
          <span className="whitespace-nowrap">T* = 1/max(−u<sub>0</sub>′)</span>, when its slope becomes infinite.
        </Theorem>
        <Proof accent="violet">
          Along a path moving with speed u the equation says du/dt = 0, so u keeps its value and the path is the straight line x = ξ + u<sub>0</sub>(ξ)t. Differentiating
          u(x, t) = u<sub>0</sub>(ξ) gives the slope u<sub>0</sub>′(ξ)/(1 + u<sub>0</sub>′(ξ)t). The denominator first reaches zero at t = 1/max(−u<sub>0</sub>′).
        </Proof>
        <Prose>
          The slope s of each point obeys ds/dt = −s², the same equation as the runaway growth in <LessonLink slug="the-problem" />. The velocity itself stays bounded: it is
          the gradient that becomes infinite.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Viscosity Stops It"
        intro="Add friction, however little, and the steepening halts. The dots are an exact formula, independent of the solver."
        demo={<ViscosityWins />}
        minHeight={700}
      >
        <Formula>∂u/∂t + u ∂u/∂x = ν ∂²u/∂x²</Formula>
        <Prose>
          Jan Burgers studied this equation in the 1940s as a toy for turbulence. Around 1950 Eberhard Hopf and Julian Cole found, independently, that a change of variable
          turns it into the <ModuleLink href="/partial-differential-equations/heat">heat equation</ModuleLink>, so it can be solved exactly.
        </Prose>
        <DeepDive title="Why Burgers is easy and Navier–Stokes is not" accentColor="violet">
          <p>
            At the point where u is largest, ∂u/∂x = 0 and ∂²u/∂x² ≤ 0, so the maximum can only fall. This is the maximum principle. A bound on max|u| is subcritical in the
            sense of <LessonLink slug="scaling-and-criticality" />, and it controls everything else.
          </p>
          <p>
            In Navier–Stokes the pressure destroys the argument. At the point where the speed is greatest, −∇p may push the fluid faster still, and it depends on the whole
            flow. So there is no maximum principle for u, and the best bound left is the energy.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="How Much Friction Is Enough?"
        intro="Ordinary viscosity damps a wave of wavenumber k at the rate νk². Weaken it to νk²ᵅ and look for the point where waves begin to break again."
        demo={<FractalBurgers />}
        minHeight={760}
      >
        <Prose>
          The borderline is α = ½, and it is where scaling makes the bound on max|u| critical. Below it lies the supercritical world, where Navier–Stokes lives in three
          dimensions. In Burgers’ equation, supercritical does mean that solutions can blow up. Whether it does for Navier–Stokes is the question.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          <>
            Without viscosity, a Burgers wave with a falling part breaks at T* = 1/max(−u<sub>0</sub>′).
          </>,
          'With ordinary viscosity it never breaks, because the largest velocity can only fall.',
          'Weaken the friction to νk²ᵅ and waves can break when α is below ½, but never when α is ½ or more.',
          'A computation that runs out of resolution looks like a blow-up. Only a proof can tell them apart.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="euler-singularities" /> for models closer to real fluids, and <LessonLink slug="weak-solutions" /> for what happens after the wave breaks.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
