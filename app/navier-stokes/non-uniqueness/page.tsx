import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { ManyWeakSolutions } from '@/components/NavierStokes/NonUniqueness/ManyWeakSolutions';
import { OscillationsMakeStress } from '@/components/NavierStokes/NonUniqueness/OscillationsMakeStress';
import { LeavingTheStart } from '@/components/NavierStokes/NonUniqueness/LeavingTheStart';

export const metadata: Metadata = {
  title: 'Non-Uniqueness | The Navier–Stokes Problem | MathAtlas',
  description:
    'Build endless weak solutions from one start, see how fast oscillations leave a lasting average force, and watch solutions peel away from an unstable state at time zero.',
};

export default function NonUniquenessPage() {
  return (
    <NavierStokesPageLayout slug="non-uniqueness">
      <PageHeader title="Non-Uniqueness" theme="violet">
        <p>
          An equation of motion ought to predict one future. Smooth solutions of Navier–Stokes do: while a flow stays smooth, nothing else can happen. Weak solutions always
          exist, but since 2017 mathematicians have found that some kinds are far from unique. This lesson shows the two mechanisms behind those results.
        </p>
      </PageHeader>

      <DemoSection
        title="One Start, Endless Solutions"
        intro="Burgers’ equation without viscosity, starting from a step that rises. Choose a middle value and get another weak solution, as valid as the last."
        demo={<ManyWeakSolutions />}
        minHeight={820}
      >
        <Prose>
          The weak equation only balances momentum, and a balance can be met in many ways. For Burgers’ equation the cure has long been known: demand that no energy is created,
          and exactly one solution is left, the fan. Jean Leray and Eberhard Hopf asked for the same kind of thing in their weak solutions of Navier–Stokes, an energy that
          never exceeds what it started with less what friction has used (see <LessonLink slug="weak-solutions" />). Whether that is enough to leave only one solution was
          open for more than eighty years.
        </Prose>
      </DemoSection>

      <DemoSection
        title="How to Build a Wild Solution"
        intro="A wave fast enough to look like nothing still has a square, and its square has an average. That average acts on the flow as a force."
        demo={<OscillationsMakeStress />}
        minHeight={900}
      >
        <Formula>
          w = √(2R) cos(λx), <span className="whitespace-nowrap">w² = R + R cos(2λx)</span>
        </Formula>
        <Prose>
          This is the idea behind <em>convex integration</em>, which John Nash introduced in 1954 to crumple a sphere into a tiny ball without stretching it, and which Camillo
          De Lellis and László Székelyhidi brought to fluids. Start with a flow that fails to solve the equations by some error. Add fast ripples whose averaged square cancels
          the error. They leave a smaller error at a higher frequency, so repeat without end.
        </Prose>
        <Theorem name="Buckmaster and Vicol, Annals of Mathematics, 2019" accent="violet">
          Weak solutions of the 3D Navier–Stokes equations with finite kinetic energy are not unique. A flow that starts from rest, with no force, can even begin to move.
        </Theorem>
        <DeepDive title="What these solutions are not" accentColor="violet">
          <p>
            The solutions built this way have bounded energy at every moment, but they are too rough to control how much energy friction uses. They do not obey Leray’s energy
            inequality, so they are not Leray–Hopf solutions. Nobody expects to see one in a tank of water.
          </p>
          <p>
            For Euler the same method went much further. In 2018 Philip Isett used it to prove a conjecture of Lars Onsager from 1949: a flow with no viscosity can lose
            energy if it is rough enough, and the threshold is one third of a derivative, the roughness that Kolmogorov’s theory of{' '}
            <LessonLink slug="turbulence">turbulence</LessonLink> predicts.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Leaving an Unstable Start"
        intro="Two equations small enough to solve by hand. Every solution begins at zero, and then they part. Choose which one you follow."
        demo={<LeavingTheStart />}
        minHeight={820}
      >
        <Proof label="Why one logarithmic clock is enough" accent="violet">
          Put τ = ln t in y′ = (y − y³)/t. Then dy/dτ = y − y³, in which time no longer appears. Near y = 0 a solution grows like e<sup>τ</sup>, so every solution tends to 0 as
          τ → −∞, which is the moment t = 0. Shifting τ turns one solution into another, and all of them share the starting value 0.
        </Proof>
        <Prose>
          Navier–Stokes has the same structure because of its <LessonLink slug="scaling-and-criticality">scaling symmetry</LessonLink>. A flow of the form U(x/√t)/√t stands
          still on the logarithmic clock. Hao Jia and Vladimír Šverák proposed in the 2010s that if such a state is unstable, a second solution can leave it at time zero. In
          2022 Dallas Albritton, Elia Brué and Maria Colombo carried this out for an unstable vortex ring, held in place by a force. They obtained two different Leray–Hopf
          solutions that start from rest and feel exactly the same force.
        </Prose>
        <DeepDive title="Without a force" accentColor="violet">
          <p>
            In September 2025 Thomas Hou, Yixuan Wang and Changhe Yang posted a computer-assisted proof that Leray–Hopf solutions are not unique even with no force
            (arXiv:2509.25116). They compute a self-similar flow with great precision and then prove that a true one, with an unstable direction, lies close by. A check in the
            Lean proof assistant was announced in December 2026 (arXiv:2612.04720). As of 18 December 2026 we know of no refereed version.
          </p>
          <p>
            None of this settles the Clay problem. The non-unique solutions start from velocities, or feel forces, that are singular at time zero. If the start is smooth and the
            flow stays smooth, every Leray–Hopf solution agrees with it, a result called weak–strong uniqueness. But it does raise the stakes: if smooth flows can break down, the
            equations may not say what happens next.
          </p>
        </DeepDive>
      </DemoSection>

      <Takeaways
        points={[
          'Weak solutions of some equations are wildly non-unique unless an extra condition, such as an energy rule, is added.',
          'Fast oscillations average to zero, but their squares do not. Convex integration uses this to build finite-energy solutions of Navier–Stokes that start from rest.',
          'Leray–Hopf solutions are not unique when a force is allowed. Without a force there is a computer-assisted proof, not refereed as of December 2026.',
          'While a solution stays smooth it is the only one.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="weak-solutions" /> for what “weak” means, <LessonLink slug="the-state-of-the-problem" /> for the dated record, and{' '}
            <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for uniqueness in ordinary equations.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
