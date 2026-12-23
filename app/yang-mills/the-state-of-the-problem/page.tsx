import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { HowFar } from '@/components/YangMills/State/HowFar';
import { StatusBoard } from '@/components/YangMills/State/StatusBoard';
import { WhatCounts } from '@/components/YangMills/State/WhatCounts';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';
import { STATUS_DATE } from '@/lib/yang-mills/status';

export const metadata: Metadata = {
  title: 'The State of the Problem | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'What is proved, what is measured and what is claimed about Yang–Mills existence and the mass gap, with dates and sources, including the four-dimensional construction announced in October 2026.',
};

export default function StatePage() {
  return (
    <YangMillsPageLayout slug="the-state-of-the-problem">
      <PageHeader title="The State of the Problem" theme="orange">
        <p>
          The problem has two halves: construct quantum Yang–Mills theory in four dimensions, and prove that it has a mass gap. In the autumn of 2026 there was a large step on the first half, which is still being examined. The second half is open. This page was checked
          against its sources on {STATUS_DATE}, and parts of it will go out of date.
        </p>
      </PageHeader>

      <Section
        title="A Dated Record"
        intro="Sort the history by kind of evidence. Press an entry to read what it showed and where it was published."
        demo={<StatusBoard />}
        minHeight={900}
      >
        <DeepDive title="What the 2026 construction does and does not show" accentColor="orange">
          <p>
            The proof announced by OpenAI on 26 October 2026 is about a million lines of Lean, a language in which a computer checks every step. A computer can confirm that the steps are valid. People have to judge whether the theorem that was proved is the one
            that was wanted. That was the task of the Yang–Mills group: Michael Douglas, David Gross, Arthur Jaffe, Igor Klebanov and Nikita Nekrasov. OpenAI asked Gross to
            take charge of the proof and its release, and he chose the others. They used OpenAI’s software to help them analyse it. The group says that it has no present connection with the Clay Institute, though Jaffe is an author of the official problem. It also says that it does not yet claim to understand the proof fully.
          </p>
          <p>
            Their assessment of 10 November reads: “In our judgment the submission proves that a relativistic quantum field theory satisfying the Wightman axioms can be constructed as a scaling limit of four-dimensional Wilson lattice gauge theory for any simple compact gauge group. It does not prove that the infinite-volume
            limit is unique or that there is a mass gap.” They add that it “provides no evidence for or against a mass gap”.
          </p>
          <p>
            The limit is taken along a subsequence of growing boxes. What comes out may be a mixture of several theories, called pure phases, and each phase satisfies the axioms. Most physicists expect only one phase and only one limit. That has not been proved, and a proof of
            a uniform gap on the lattice would be a natural way to get it. Critics point to the official
            statement of the problem, which says that a limit found by compactness alone is not enough unless other methods show that it has the right properties. The group answers that this submission does establish such properties, the axioms among them.
          </p>
        </DeepDive>
        <Prose>
          The construction follows a strategy from the 1980s, associated above all with Tadeusz Bałaban, of averaging over short distances one scale at a time. Mathematicians are now working to turn it into an argument that people can read.
        </Prose>
      </Section>

      <Section
        title="How Far the Proofs Reach"
        intro="Slide β from strong coupling towards the continuum, and see where the gap is a theorem and where it is a measurement."
        demo={<HowFar />}
        minHeight={780}
      >
        <Theorem accent="orange" name="Shen, Zhu and Zhu 2022">
          Let d ≥ 2 and take SU(N) lattice Yang–Mills theory on ℤ<sup>d</sup> with weight exp(Nβ′ Re Σ Tr U<sub>p</sub>). If |β′| &lt; 1/(16(d − 1)), the infinite-volume measure is unique and correlations of local observables decay exponentially.
        </Theorem>
        <Prose>
          The method is to let the field evolve randomly. When β′ is small, the curvature of the group SU(N) pulls any two evolutions together faster than the action can push them apart, so both forget how they started. The argument needs the curvature to win, and
          at weak coupling it does not. The statement needed is that the gap in lattice units is positive for every β and shrinks at exactly the rate that <Lesson slug="asymptotic-freedom">asymptotic freedom</Lesson> predicts.
        </Prose>
      </Section>

      <Section
        title="What Would Count?"
        intro="Tick what a claimed solution establishes. Start from one of the known cases, or make up your own."
        demo={<WhatCounts />}
        minHeight={720}
      >
        <Prose>
          The Clay Institute’s rules ask for publication, at least two years’ wait and general acceptance before it will consider a solution. A counterexample would also settle the question: a proof that some compact simple group has no gap would be a
          solution in the other direction, though nobody expects one.
        </Prose>
        <DeepDive title="Ideas about why there is a gap" accentColor="orange">
          <p>
            Feynman argued in 1981 that in three dimensions the space of connections, once gauge copies are identified, is so curved and so bounded in its low-energy directions that the field cannot spread out, much as a particle in a box cannot have energy close to zero. Isadore Singer had begun to
            study the geometry of that space. No one has turned the picture into estimates that survive the continuum limit.
          </p>
          <p>
            Other approaches look for a neighbouring theory that can be controlled: many colours, a lattice with different couplings in different directions, supersymmetric relatives in which condensation of monopoles gives a gap, or an equation for loops alone. Each gives part of the picture and leaves the step
            to weak coupling undone.
          </p>
        </DeepDive>
        <Prose>
          For two other Millennium problems, one settled and one with a computer-checked proof waiting to be refereed, see <ModuleLink href="/poincare-conjecture">The Poincaré Conjecture</ModuleLink> and <ModuleLink href="/birch-swinnerton-dyer">Birch and Swinnerton-Dyer</ModuleLink>.
        </Prose>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>On {STATUS_DATE} the Clay Institute listed Yang–Mills existence and mass gap as unsolved.</li>
          <li>A construction in four dimensions, announced in October 2026, is a proof in the judgement of one expert group. No journal review had been reported by {STATUS_DATE}, and it leaves uniqueness and the gap open.</li>
          <li>On a lattice the gap is proved at strong coupling only, at spacings of about a proton’s radius.</li>
          <li>Simulations measure the gap where it has not been proved, and they agree that it is there.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
