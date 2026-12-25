import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TeachIt } from '@/components/ProofAssistants/Search/TeachIt';
import { WatchASearch } from '@/components/ProofAssistants/Search/WatchASearch';
import { WrongReward } from '@/components/ProofAssistants/Search/WrongReward';

export const metadata: Metadata = {
  title: 'Machines That Find Proofs: Search, Learning and Reward | Proof Assistants | MathAtlas',
  description: 'Watch a small prover search for a proof, teach it habits from solved examples, and see what it learns when a false lemma earns it a reward.',
};

export default function ProversPage() {
  return (
    <ProofAssistantsPageLayout slug="machines-that-find-proofs">
      <Opening title="Machines That Find Proofs">
        Checking a proof and finding one are different jobs. A checker is small and never guesses. A prover may guess as wildly as it likes, because a checker stands behind it.
      </Opening>

      <Part
        title="Watch a Search"
        intro={<>Each point is a position on the proof board, and each line is a move. Step through it, or give the prover more lemmas and see the tree spread.</>}
        demo={<WatchASearch />}
        minHeight={1000}
      >
        <Fact kind="Fact" name="Finding is harder than checking">
          If each position offers <em>b</em> moves and the proof takes <em>d</em> of them, there are about <em>b</em><sup><em>d</em></sup> sequences to look through. Checking the finished proof means following <strong>one</strong> of them.
        </Fact>
      </Part>

      <Part
        title="Teach It by Example"
        intro={<>Show the prover a few solved goals. It counts which move people made on which kind of goal, and tries the popular ones first.</>}
        demo={<TeachIt />}
        minHeight={1080}
      >
        <Drawer title="From counts to neural networks">
          <p>Our prover’s whole knowledge is a small table of counts. Large systems replace the table by a neural network, which has read a great deal of mathematics and code, and they train it further on proofs that a checker accepted. AlphaProof from Google DeepMind was one of the first strong ones. In 2024 it found Lean proofs for three of the six problems of that year’s International Mathematical Olympiad.</p>
          <p>The part played by the checker is the same as here. It turns “this looks convincing” into a clear yes or no, millions of times, without a person in the loop.</p>
        </Drawer>
      </Part>

      <Part
        title="The Wrong Reward"
        intro={<>One lemma in this prover’s library is false. The prover is rewarded for each proof the kernel accepts, and it learns from its own successes.</>}
        demo={<WrongReward />}
        minHeight={1000}
      >
        <Prose>This is why a checker used for training has to be stronger than one used by honest people. Somebody who writes a proof by hand does not look for gaps in the rules. A system that is rewarded for passing will find any gap there is, without knowing that it is one.</Prose>
      </Part>

      <Closing
        points={[
          <>A prover searches among moves, and good habits make the search shorter.</>,
          <>Behind a sound checker, wild guessing is safe.</>,
          <>A reward teaches exactly what it pays for, so the judge has to look at the statement and the axioms as well.</>,
        ]}
      >
        <ModuleLink href="/logic/machines-that-prove">Machines That Prove</ModuleLink> and <ModuleLink href="/logic/sat-solvers">SAT Solvers</ModuleLink> for provers that need no hints, and <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> for learning from reward.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
