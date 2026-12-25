import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ProgramsAsTheorems } from '@/components/Logic/Programs/ProgramsAsTheorems';
import { RunAProof } from '@/components/Logic/Programs/RunAProof';
import { TheTurncoat } from '@/components/Logic/Programs/TheTurncoat';

export const metadata: Metadata = {
  title: 'Proofs Are Programs: The Curry–Howard Correspondence | Mathematical Logic | MathAtlas',
  description: 'Type a small program and read off the theorem it proves, run a proof until no detours are left, and argue with a program that goes back on its word.',
};

export default function ProofsAreProgramsPage() {
  return (
    <LogicPageLayout slug="proofs-are-programs">
      <Opening title="Proofs Are Programs">
        A proof of “if A then B” turns any proof of A into a proof of B. A function from A to B turns any value of type A into a value of type B. These are not merely similar. They are the same thing, written twice.
      </Opening>

      <Part
        title="Type a Program, Read a Theorem"
        intro={<>Write a small program. Its type is a theorem, and the program is the proof. The same tree can be read both ways.</>}
        demo={<ProgramsAsTheorems />}
        minHeight={980}
      >
        <Fact name="Curry and Howard">
          Function types are “if … then”, pairs are “and”, choices are “or”. A program of a type is a constructive proof of the matching formula, and the other way round.
        </Fact>
        <Prose>Haskell Curry noticed the pattern in 1934. William Howard worked it out for natural deduction in notes that were passed around from 1969 and printed in 1980. Proof assistants such as Rocq and Lean are built on it: there, to check a proof is to check the type of a program.</Prose>
      </Part>

      <Part
        title="Run a Proof"
        intro={<>If a proof is a program, you can run it. Each step removes a detour, such as a lemma that is proved and then used.</>}
        demo={<RunAProof />}
        minHeight={940}
      >
        <Fact kind="Fact">
          Every program with a type stops, whatever order you choose, and always with the same result. Every proof can be made direct.
        </Fact>
        <Drawer title="Why this shows that logic is consistent">
          <p>Suppose there were a proof of ⊥ from nothing. As a program, it could be run until no detours are left. But a direct proof ends by building something with a rule for its main sign, and ⊥ has no such rule. So there is no such proof.</p>
          <p>Gerhard Gentzen found this argument for logic, before there were computers to run programs. The same idea shows why a constructive proof of “A or B” must contain a decision: run it, and it ends in inl or inr.</p>
          <p>The other side of the coin is that such a language cannot express every program. A language in which everything stops must leave some computable functions out.</p>
        </Drawer>
      </Part>

      <Part
        title="The Program That Goes Back on Its Word"
        intro={<>What does “A or not A” compute, when nobody knows which? Ask the program, and then try to catch it lying.</>}
        demo={<TheTurncoat />}
        minHeight={760}
      >
        <Prose>For a long time, people thought that proofs by contradiction had no meaning as programs. In 1990 Timothy Griffin noticed that a well-known programming trick has exactly the right type. The trick saves a moment and jumps back to it. So classical logic computes too, but its answers may change under your hands.</Prose>
      </Part>

      <Closing
        points={[
          <>A type is a claim, and a program of that type is a proof of it.</>,
          <>Running a program is the same as removing detours from a proof.</>,
          <>“A or not A” corresponds to a program that may jump back and change its answer.</>,
        ]}
      >
        <ModuleLink href="/logic/natural-deduction">What a Proof Is</ModuleLink>, <ModuleLink href="/proof-assistants">Proof Assistants</ModuleLink>, <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink>, <ModuleLink href="/category-theory">Category Theory</ModuleLink>, and <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
