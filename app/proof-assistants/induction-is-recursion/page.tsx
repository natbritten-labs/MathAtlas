import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { UnrollTheProof } from '@/components/ProofAssistants/Recursion/UnrollTheProof';
import { ProveMore } from '@/components/ProofAssistants/Recursion/ProveMore';
import { GoingDown } from '@/components/ProofAssistants/Recursion/GoingDown';

export const metadata: Metadata = {
  title: 'Induction Is Recursion: Unroll a Proof, Prove Termination | Proof Assistants | MathAtlas',
  description: 'A proof by induction is a function that calls itself. Unroll one for any n, rescue a stuck induction by proving more, and find a measure that shows a function stops.',
};

export default function InductionIsRecursionPage() {
  return (
    <ProofAssistantsPageLayout slug="induction-is-recursion">
      <Opening title="Induction Is Recursion">
        A recursive function gets its answer for a number from its answer for the number before. A proof by induction gets its proof in the same way. To the kernel these are one and the same construction.
      </Opening>

      <Part
        title="Unroll a Proof"
        intro={<>One short proof covers every number. Choose a number and see the proof it makes. Then take away a piece.</>}
        demo={<UnrollTheProof />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="Induction on the natural numbers">
          Let <code>P</code> be a property of numbers. From <code>P 0</code> and <code>∀ k, P k → P (succ k)</code> it follows that <code>∀ n, P n</code>. The proof is the function <code>all</code> with <code>all 0 = base</code> and <code>all (succ k) = step k (all k)</code>.
        </Fact>
      </Part>

      <Part
        title="Prove More, Not Less"
        intro={<>This claim is true, and induction gets stuck on it. A stronger claim goes through.</>}
        demo={<ProveMore />}
        minHeight={800}
      >
        <Prose>It sounds upside down that a stronger statement should be easier. In an induction the statement is used twice: it is what you must show, and it is also what you may assume. Asking for more gives you more to work with.</Prose>
      </Part>

      <Part
        title="Does It Ever Stop?"
        intro={<>If a function may call itself freely, a proof may lean on itself. So a proof assistant wants to know that every chain of calls ends. Find a number that gets smaller at each call.</>}
        demo={<GoingDown />}
        minHeight={820}
      >
        <Drawer title="What kernels do about it">
          <p>Lean compiles recursive definitions down to the recursors of <ModuleLink href="/proof-assistants/numbers-from-nothing">inductive types</ModuleLink>, which stop by their nature. When the recursion follows no such pattern, you give a measure and a proof that it goes down. Rocq’s kernel has a separate check, called the guard condition, that looks for a shrinking argument.</p>
          <p>No method can handle everything. Whether a program stops is <ModuleLink href="/theory-of-computation/the-halting-problem">undecidable</ModuleLink> in general, so a checker that is never wrong must sometimes refuse a function that does stop.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Induction is a function that calls itself on the number before.</>,
          <>If an induction gets stuck, try to prove something stronger.</>,
          <>A measure that always goes down shows that a function stops. Without that, a proof could go round in a circle.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques/strong-induction">Strong Induction</ModuleLink>, <ModuleLink href="/proof-techniques/well-ordering-principle">The Well-Ordering Principle</ModuleLink>, <ModuleLink href="/collatz-conjecture">Collatz Conjecture</ModuleLink> for a loop nobody can tame, and <ModuleLink href="/theory-of-computation/the-halting-problem">The Halting Problem</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
