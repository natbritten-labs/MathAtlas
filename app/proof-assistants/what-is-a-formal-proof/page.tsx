import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CheckAProof } from '@/components/ProofAssistants/Formal/CheckAProof';
import { UnfoldOneLine } from '@/components/ProofAssistants/Formal/UnfoldOneLine';
import { SixtyYears } from '@/components/ProofAssistants/Formal/SixtyYears';
import { LACKS } from '@/lib/proof-assistants/facts';

export const metadata: Metadata = {
  title: 'What Is a Formal Proof? Write One and Have It Checked | Proof Assistants | MathAtlas',
  description: 'Write a proof in your browser and have it checked as you type. See what a proof assistant is, how one written line unfolds, and where Automath, LCF, Rocq, Isabelle and Lean came from.',
};

export default function WhatIsAFormalProofPage() {
  return (
    <ProofAssistantsPageLayout slug="what-is-a-formal-proof">
      <Opening title="What Is a Formal Proof?">
        A proof on paper is written to convince a reader, and it leaves out what a reader can fill in. A formal proof leaves out nothing. Every step names the rule it uses, so checking it takes no insight at all. A computer can do it.
      </Opening>

      <Part
        title="Write a Proof and Have It Checked"
        intro={<>This proof has a mistake in it. Find the two words to swap, then try the other examples or a claim of your own.</>}
        demo={<CheckAProof />}
        minHeight={760}
      >
        <Fact kind="Definition" name="Formal proof">
          A <strong>formal proof</strong> of a statement is an object, built by a fixed list of rules, for which a mechanical check decides whether it is a proof of exactly that statement. Finding one may be as hard as you like. Checking one is routine.
        </Fact>
        <Prose>
          A <strong>proof assistant</strong> is a program for writing such proofs. It is a different thing from an automatic prover, which looks for proofs by itself, though most assistants have some provers built in. For the rules of a proof written by hand, see <ModuleLink href="/logic/natural-deduction">What a Proof Is</ModuleLink>.
        </Prose>
        <Drawer title="What our small checker leaves out">
          <p>The checker in this module is real: it decides, and it can say no. It works in the style of Lean and Rocq, in a few hundred lines. It is meant for reading and not for research. These are the main things Lean has that it lacks.</p>
          <ul>{LACKS.map((l) => <li key={l.what}><strong>{l.what[0].toUpperCase() + l.what.slice(1)}.</strong> {l.why}</li>)}</ul>
        </Drawer>
      </Part>

      <Part
        title="One Line, Unfolded"
        intro={<>What you type is short because the assistant fills in the rest. The words it added are in yellow. Move the slider to see more, or to go back to what was typed.</>}
        demo={<UnfoldOneLine />}
        minHeight={620}
      >
        <Prose>Two programs are at work here. The <strong>elaborator</strong> turns what you wrote into a complete proof. It is large and clever, and it can make mistakes. The <ModuleLink href="/proof-assistants/the-kernel">kernel</ModuleLink> reads the complete proof and says yes or no. Only the kernel has to be trusted.</Prose>
      </Part>

      <Part
        title="Sixty Years of Checkers"
        intro={<>The first language in which a machine could check whole books of mathematics dates from 1967. Pick a system to see what it added.</>}
        demo={<SixtyYears />}
        minHeight={720}
      />

      <Closing
        points={[
          <>A formal proof is complete, so checking it is mechanical.</>,
          <>A proof assistant helps you write one. It does not have to be clever, and its checker must not be.</>,
          <>A checker answers one question: does this proof prove this statement? It cannot say whether the statement is the one you wanted.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques/what-is-a-proof">What Is a Proof?</ModuleLink>, <ModuleLink href="/logic/machines-that-prove">Machines That Prove</ModuleLink> for programs that search, and <ModuleLink href="/proof-techniques/proofs-and-computers">Proofs and Computers</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
