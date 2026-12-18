import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { StatusBoard } from '@/components/NavierStokes/StateOfTheProblem/StatusBoard';
import { ClaimMatrix } from '@/components/NavierStokes/StateOfTheProblem/ClaimMatrix';
import { ForcingLoophole } from '@/components/NavierStokes/StateOfTheProblem/ForcingLoophole';

export const metadata: Metadata = {
  title: 'The State of the Problem | The Navier–Stokes Problem | MathAtlas',
  description:
    'A dated record for December 2026 of what is proved, computed and claimed about the Navier–Stokes problem, a checker for which Clay statement a result would settle, and the role of the force.',
};

export default function StateOfTheProblemPage() {
  return (
    <NavierStokesPageLayout slug="the-state-of-the-problem">
      <PageHeader title="The State of the Problem" theme="violet">
        <p>
          As of 18 December 2026 there is no refereed solution of the Navier–Stokes problem, and no prize has been awarded. But two claims from the autumn of 2026 say that
          smooth flows can break down: one with a smooth outside force and one without any force. Both are still being examined. This page records what each says, what others
          have found so far, and what would follow if it holds up.
        </p>
      </PageHeader>

      <DemoSection
        title="The Record"
        intro="Every result and claim this module mentions, with its date, its source and how far it has been checked. Filter it to find what is settled."
        demo={<StatusBoard />}
        minHeight={900}
      >
        <Theorem kind="Status" name="18 December 2026" accent="violet">
          Open in the sense that matters for the prize: no refereed proof of any of the four statements. Claimed, with computer-checked parts and public discussion, but not yet
          accepted: breakdown with a smooth force, and breakdown with no force.
        </Theorem>
        <Prose>
          The Clay Mathematics Institute still listed the problem as active on that date. In September its response to the first claim was widely reported: the problem had
          apparently been settled, and its review would be deliberately unhurried. Its rules ask for publication in a refereed outlet and for at least two years to pass with
          general acceptance. OpenAI has said that it will not claim the prize.
        </Prose>
      </DemoSection>

      <DemoSection
        title="What Would It Settle?"
        intro="The official problem has four versions, and small differences decide which of them a result touches. Describe a result, or load a real one."
        demo={<ClaimMatrix />}
        minHeight={900}
      >
        <Prose>
          Two letters are worth comparing. Breakdown with a smooth force settles (C) or (D) and leaves open whether a fluid left alone can break down. Breakdown without a force
          settles the same statement and also disproves (A) or (B). So the second claim is the stronger one, although either would meet the wording of the prize.
        </Prose>
        <DeepDive title="What has been checked" accentColor="violet">
          <p>
            <strong>With a force.</strong> OpenAI published a 166-page proof on 8 September 2026 together with a version in the Lean proof assistant. Levent Alpöge and Tristan
            Buckmaster had announced related work on Euler with a force shortly before, and both groups built on a strategy of Diego Córdoba and Luis Martínez-Zoroa. Zhen Lei and
            Xiao Ren have since written a self-contained account in two parts and a shorter proof, which do not claim a new result but make the argument easier to check
            (arXiv:2609.35406, 2611.06869, 2611.41379).
          </p>
          <p>
            <strong>Without a force.</strong> Alpöge and Buckmaster posted 79 pages on 20 November 2026, with about 600,000 lines of Lean. Part of the proof rests on a large
            computation, and reports at the time said that its data had not been released. Terence Tao wrote that the strategy was broadly clear and that the write-up needed more
            work. We found no independent confirmation by 18 December 2026.
          </p>
          <p>
            <strong>What a Lean check tells you.</strong> Lean confirms that a formal proof follows from its axioms. It does not confirm that the formal statements say what the
            paper says. Alexander Bastounis, Fabian Circelli and Anders Hansen argued in October 2026 that the Lean version of the first proof does not match the written one
            (arXiv:2610.08144). That is an objection to the check, and not a refutation of the theorem.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Why the Force Matters"
        intro="Choose any motion you like, and some force will produce it. Shrink a vortex to a point and look at the force it takes."
        demo={<ForcingLoophole />}
        minHeight={900}
      >
        <Formula>f = ∂u/∂t + (u·∇)u − ν∇²u + ∇p</Formula>
        <Prose>
          Pick a velocity u that becomes singular, read this formula from right to left, and you have a forced solution that breaks down. The trouble is the force, which becomes
          singular too. The whole difficulty of the forced problem is to arrange the collapse so that the enormous terms on the right cancel, leaving a force that is smooth
          right through the final moment. In Lei and Ren’s account of the forced proof, rapid oscillations whose averaged square supplies the missing push do this job, the effect in the second demo of{' '}
          <LessonLink slug="non-uniqueness" />.
        </Prose>
        <DeepDive title="Finding singularities by machine" accentColor="violet">
          <p>
            Yongji Wang, Ching-Yao Lai, Javier Gómez-Serrano and Tristan Buckmaster trained neural networks in 2022 to find a self-similar blow-up profile for the Luo–Hou
            scenario of <LessonLink slug="euler-singularities" />. In September 2025 a larger team with Google DeepMind reported families of <em>unstable</em> singularities for
            flow in porous media and for the Boussinesq equations (arXiv:2509.14185). An unstable singularity is missed by ordinary simulation, because the slightest error
            steers the flow away from it.
          </p>
          <p>
            Many experts expect that if Navier–Stokes breaks down at all, it does so in an unstable way. The 2025 work was on simpler equations and was numerical: a very accurate
            profile is a starting point for a proof, and not a proof.
          </p>
        </DeepDive>
      </DemoSection>

      <Takeaways
        points={[
          'On 18 December 2026 the problem had no refereed solution and the prize had not been awarded.',
          'In two dimensions smoothness is a theorem. In three, weak solutions exist, singularities would be rare, and energy methods alone cannot finish the job.',
          'Two 2026 claims say that three-dimensional flows can break down, one with a smooth force and one with none. If correct, the second also shows that smoothness is false in general.',
          'A check by computer is only as good as the match between the formal statement and the one that people care about.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="the-problem" /> for the official statement, <LessonLink slug="averaged-equations" /> for the barrier to a proof of smoothness, and the status pages of{' '}
            <ModuleLink href="/riemann-hypothesis">The Riemann Hypothesis</ModuleLink> and <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
