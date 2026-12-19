import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { ScalingSymmetry } from '@/components/NavierStokes/Scaling/ScalingSymmetry';
import { CriticalityCalculator } from '@/components/NavierStokes/Scaling/CriticalityCalculator';
import { ConcentrationGame } from '@/components/NavierStokes/Scaling/ConcentrationGame';

export const metadata: Metadata = {
  title: 'Scaling and Criticality | The Navier–Stokes Problem | MathAtlas',
  description:
    'Shrink a flow by half and find the speed and clock that keep it a solution, calculate which norms are critical, and see why energy is too weak to prevent blow-up in three dimensions.',
};

export default function ScalingPage() {
  return (
    <NavierStokesPageLayout slug="scaling-and-criticality">
      <PageHeader title="Scaling and Criticality" theme="violet">
        <p>
          Film a swirl of water, shrink the picture to half its size and play it four times as fast. What you see is another perfectly good solution of the
          Navier–Stokes equations. This symmetry looks innocent, but it is the best single explanation of why three dimensions is hard. Any bound you hope to use
          against a singularity must still mean something after you have zoomed in a thousand times, and energy does not.
        </p>
      </PageHeader>

      <DemoSection
        title="Shrink a Flow"
        intro="On the right is a copy of the flow at half the size. Choose how fast it moves and how fast its clock runs, and find the setting that keeps the two in step."
        demo={<ScalingSymmetry />}
        minHeight={900}
      >
        <Theorem kind="Symmetry" name="Navier–Stokes scaling" accent="violet">
          If u(x, t) solves the Navier–Stokes equations with pressure p(x, t), then for every λ &gt; 0 so does{' '}
          <span className="whitespace-nowrap">u<sub>λ</sub>(x, t) = λ u(λx, λ²t)</span>, with pressure <span className="whitespace-nowrap">λ² p(λx, λ²t)</span> and the same
          viscosity.
        </Theorem>
        <Prose>
          Every term of the equations picks up the same factor λ³: one λ from the speed and two more from a time derivative, or from two space derivatives, or from a
          second speed and one space derivative.
        </Prose>
      </DemoSection>

      <DemoSection
        title="What Survives Zooming In"
        intro="Pick something you might measure about a flow, and see what happens to it when the flow is shrunk. Compare two dimensions with three."
        demo={<CriticalityCalculator />}
        minHeight={800}
      >
        <Formula>
          energy of u<sub>λ</sub> = λ<sup>2−d</sup> × energy of u
        </Formula>
        <Prose>
          In two dimensions energy is critical. In three it scales like 1/λ, so a flow a thousand times smaller has a thousandth of the energy: a tiny, violent solution
          could be hiding in a corner of any flow and the energy would hardly register it. Terence Tao has called the problem “supercritical” for this reason.
        </Prose>
        <DeepDive title="The ladder of critical spaces" accentColor="violet">
          <p>
            Smallness in a critical norm is enough for smoothness. Hiroshi Fujita and Tosio Kato proved it for Ḣ<sup>1/2</sup> in 1964, Kato for L³ in 1984, and Herbert Koch and
            Daniel Tataru for the much larger space BMO⁻¹ in 2001. These results cover flows that are small at the start, whatever their size in other senses.
          </p>
          <p>
            In 2003 Luis Escauriaza, Gregory Seregin and Vladimír Šverák removed the smallness in one direction: if the L³ norm merely stays bounded up to time T, the
            solution is smooth at T. So a singularity must send a critical norm to infinity. What is missing is any critical quantity known in advance to stay bounded. For
            Lᵖ norms see <ModuleLink href="/measure-theory">Measure Theory</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Squeeze It"
        intro="Here is one unit of energy in a ball of fluid. Squeeze the ball, and compare the time it takes to turn over with the time viscosity needs to smooth it out."
        demo={<ConcentrationGame />}
        minHeight={760}
      >
        <Prose>
          This is the whole difference between dimensions in one chart. Viscosity beats advection at small scales only if the Reynolds number of small pieces does not
          grow, and in three dimensions the energy bound allows it to grow like 1/√ℓ.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'If u is a solution, so is λu(λx, λ²t): smaller, faster, and quicker by the square.',
          'A quantity is critical if this rescaling leaves it unchanged, supercritical if zooming in makes it smaller.',
          'Energy is critical in two dimensions and supercritical in three.',
          'A bound on a critical or subcritical quantity would prove smoothness. In three dimensions none is known to hold for all flows.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="two-dimensions-is-solved" /> for critical energy at work, and <LessonLink slug="partial-regularity" /> for what scaling can still prove in
            three dimensions.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
