import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RunAProof } from '@/components/ProofAssistants/Programs/RunAProof';
import { AskAnAxiom } from '@/components/ProofAssistants/Programs/AskAnAxiom';
import { ListThePrograms } from '@/components/ProofAssistants/Programs/ListThePrograms';

export const metadata: Metadata = {
  title: 'Functions That Prove: Run a Proof as a Program | Proof Assistants | MathAtlas',
  description: 'A proof of “p and q implies q and p” is a program that swaps a pair. Run proofs step by step, see an axiom stop one, and list every program of a type.',
};

export default function FunctionsThatProvePage() {
  return (
    <ProofAssistantsPageLayout slug="functions-that-prove">
      <Opening title="Functions That Prove">
        A proof that <em>p</em> implies <em>q</em> is a function: give it evidence for <em>p</em> and it returns evidence for <em>q</em>. This is not a figure of speech. You can run it.
      </Opening>

      <Part
        title="Run a Proof"
        intro={<>Step through a proof while it works on real input. The yellow part is about to be replaced.</>}
        demo={<RunAProof />}
        minHeight={760}
      >
        <Fact kind="Rule" name="Computing with a function">
          <code>(fun x =&gt; body) a</code> computes to <code>body</code> with <code>a</code> written in place of <code>x</code>. In a proof this says: if you proved <em>q</em> under the assumption <em>p</em>, and you have a proof of <em>p</em>, put it wherever the assumption was used.
        </Fact>
        <Prose>The type at the bottom never changes. A step of computation turns one proof of a statement into another proof of the same statement. The bare rules of this game are in <ModuleLink href="/theory-of-computation/lambda-calculus">Lambda Calculus</ModuleLink>.</Prose>
      </Part>

      <Part
        title="A Word That Will Not Run"
        intro={<>Two proofs that a number is either zero or not. Ask each of them which.</>}
        demo={<AskAnAxiom />}
        minHeight={820}
      >
        <Drawer title="What a constructive proof promises">
          <p>If this small system is used without axioms, a finished proof of “<em>p</em> or <em>q</em>” always computes to one of the two, with its evidence. A proof that something exists computes to an example. That is why some mathematicians and many programmers prefer such proofs.</p>
          <p>Classical proofs are equally valid under their axioms, and often far shorter. Lean and Rocq let you mix the two styles, and will tell you which axioms a theorem has used.</p>
        </Drawer>
      </Part>

      <Part
        title="How Many Proofs Are There?"
        intro={<>If proofs are programs, one statement can have several. The page writes out every program of a type, shortest first.</>}
        demo={<ListThePrograms />}
        minHeight={720}
      />

      <Closing
        points={[
          <>A proof of an implication is a function from evidence to evidence.</>,
          <>A proof by induction is a loop. Run on a number, it goes round that many times.</>,
          <>An axiom has a type and no definition. It proves things, and it cannot be run.</>,
        ]}
      >
        <ModuleLink href="/logic/proofs-are-programs">Proofs Are Programs</ModuleLink>, <ModuleLink href="/theory-of-computation/lambda-calculus">Lambda Calculus</ModuleLink>, and <ModuleLink href="/proof-techniques/existence-proofs">Existence Proofs</ModuleLink> for proofs with and without an example.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
