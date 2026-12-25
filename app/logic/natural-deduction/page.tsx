import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ProofTreeBuilderDemo } from '@/components/Logic/Deduction/ProofTreeBuilderDemo';
import { ClassicProofsDemo } from '@/components/Logic/Deduction/ClassicProofsDemo';
import { StagesOfKnowledge } from '@/components/Logic/Deduction/StagesOfKnowledge';

export const metadata: Metadata = {
  title: 'What a Proof Is: A Proof Assistant You Can Use | Mathematical Logic | MathAtlas',
  description: 'Build natural deduction proofs by dragging facts and rules onto goals, break a proof and see where the checker stops, and find out why “p or not p” needs a special rule.',
};

export default function NaturalDeductionPage() {
  return (
    <LogicPageLayout slug="natural-deduction">
      <Opening title="What a Proof Is">
        A proof should convince someone who trusts nobody. So break it into steps that are too small to argue about. Then even a machine can check it, without understanding a word.
      </Opening>

      <Part
        title="Your Own Proof Assistant"
        intro={<>It rains. If it rains, the roads are full. If the roads are full, the bus is late. Prove that the bus is late: drag one fact onto another, and see what they give together.</>}
        demo={<ProofTreeBuilderDemo />}
        minHeight={1000}
      >
        <Fact kind="Rule" name="Modus ponens, and its partner">
          From “if A then B” and A, you may conclude B. To prove “if A then B”, suppose A and prove B.
        </Fact>
        <Prose>Every sign has rules like these: one kind for proving it, one kind for using it. Gerhard Gentzen set them out in 1934 and called the system natural deduction, because it follows how people reason. Stanisław Jaśkowski published a similar system in the same year, found independently.</Prose>
        <Drawer title="The rules, sign by sign">
          <p><strong>And.</strong> To prove “A and B”, prove both. From it, take either part.</p>
          <p><strong>Or.</strong> To prove “A or B”, prove one of them. To use it, show that your goal follows in both cases.</p>
          <p><strong>Not.</strong> To prove “not A”, suppose A and reach a contradiction. From A and “not A” together, anything follows.</p>
          <p><strong>For all.</strong> To prove it, take a thing about which you assume nothing. To use it, name any thing you like.</p>
          <p><strong>There is.</strong> To prove it, give an example. To use it, call the thing by a new name, and assume nothing else about it.</p>
          <p><strong>Contradiction.</strong> To prove A, suppose “not A” and reach a contradiction. This rule stands apart from the others, and the last demo on this page shows why.</p>
        </Drawer>
      </Part>

      <Part
        title="Break a Proof"
        intro={<>These proofs are correct. Change a line, or hide a mistake and look for it yourself.</>}
        demo={<ClassicProofsDemo />}
        minHeight={760}
      >
        <Prose>Checking is easy and finding is hard. The checker reads each line once. The prover may have looked at thousands of possibilities to find those lines.</Prose>
      </Part>

      <Part
        title="Logic Without a Judge"
        intro={<>Suppose “true” means “established by now”. Which laws survive? Build a small history of discoveries in which “<em>p</em> or not <em>p</em>” is not established.</>}
        demo={<StagesOfKnowledge />}
        minHeight={760}
      >
        <Fact kind="Fact">
          “<em>p</em> or not <em>p</em>” has no proof that avoids the rule of contradiction. Neither does “if not not <em>p</em>, then <em>p</em>”.
        </Fact>
        <Drawer title="Why would anyone do without that rule?">
          <p>L. E. J. Brouwer objected to it from 1908 onwards. If you say that something exists, Brouwer thought, you should be able to produce it. A proof that shows only that its absence is absurd does not do that.</p>
          <p>Constructive logic, also called intuitionistic logic, is what remains when the rule is dropped. It proves less. But what it proves says more, because a constructive proof of “there is” always contains an example, and one of “A or B” contains a decision.</p>
          <p>Nothing is lost for good. In 1929 Valery Glivenko showed that a formula built from connectives is a classical law exactly when its double negation is a constructive one. Type ¬¬( ) around any classical law in the demo and search again.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A proof is a tree of steps, and each step is an instance of a small rule.</>,
          <>A supposition may be used only inside its own part of the proof.</>,
          <>Checking a proof needs no insight. A short program can do it.</>,
          <>Without the rule of contradiction, “A or not A” is no longer a law.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink>, <ModuleLink href="/logic/proofs-are-programs">Proofs Are Programs</ModuleLink>, <ModuleLink href="/logic/machines-that-prove">Machines That Prove</ModuleLink>, and <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
