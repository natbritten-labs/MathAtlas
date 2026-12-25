import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TruthTableDemo } from '@/components/Logic/Propositional/TruthTableDemo';
import { ConnectiveExplorerDemo } from '@/components/Logic/Propositional/ConnectiveExplorerDemo';
import { EquivalenceCheckerDemo } from '@/components/Logic/Propositional/EquivalenceCheckerDemo';

export const metadata: Metadata = {
  title: 'Propositional Logic: Truth Tables and Connectives | Mathematical Logic | MathAtlas',
  description: 'Type a formula and flip its letters, find which connectives can express every truth table, and compare two formulas row by row.',
};

export default function PropositionalLogicPage() {
  return (
    <LogicPageLayout slug="propositional-logic">
      <Opening title="And, Or, Not, If">
        Some arguments are right whatever they are about. To see why, strip a sentence down to letters and a few small words, and look at every case there is.
      </Opening>

      <Part
        title="A Formula Is a Small Machine"
        intro={<>Each letter stands for a claim that is true or false. The signs combine them: <strong>¬</strong> not, <strong>∧</strong> and, <strong>∨</strong> or, <strong>→</strong> if … then, <strong>↔</strong> exactly when.</>}
        demo={<TruthTableDemo />}
        minHeight={980}
      >
        <Fact kind="Rule" name={<>the meaning of “if”</>}>
          <em>p</em> → <em>q</em> is false only when <em>p</em> is true and <em>q</em> is false. So it says the same as ¬<em>p</em> ∨ <em>q</em>.
        </Fact>
        <Prose>This “if” is a promise: “if it rains, I will bring an umbrella” is broken only on a rainy day without an umbrella. On a dry day the promise is kept, whatever I carry. It says nothing about causes.</Prose>
      </Part>

      <Part
        title="Which Signs Are Enough?"
        intro={<>Two letters can be true or false in four ways, so there are only 16 truth tables on two letters. Choose some signs and see which of the 16 they can make.</>}
        demo={<ConnectiveExplorerDemo />}
        minHeight={920}
      >
        <Fact name="Emil Post">
          A set of connectives can express every truth table exactly when it avoids all five of these: every one of its members keeps true, every one keeps false, every one is monotone, every one is its own dual, every one is affine.
        </Fact>
        <Drawer title="One sign is enough">
          <p>Take “not both”, written ↑. Then ¬p is p ↑ p, and p ∧ q is (p ↑ q) ↑ (p ↑ q). With “not” and “and” you can write any table: describe each true row, and join the descriptions with “or”, which is itself ¬(¬p ∧ ¬q).</p>
          <p>Charles Sanders Peirce knew in 1880 that one sign can be enough, but did not publish it. Henry Sheffer’s paper of 1913 made the fact famous, and signs like this one are often called Sheffer strokes. Chips use the same fact: a memory chip or a processor can be built from NAND gates alone. See <ModuleLink href="/how-computers-work/logic-gates">Logic Gates</ModuleLink>.</p>
        </Drawer>
      </Part>

      <Part
        title="When Two Sentences Say the Same"
        intro={<>Draw a truth table as a picture, one square per row. Two formulas say the same thing exactly when their pictures match.</>}
        demo={<EquivalenceCheckerDemo />}
        minHeight={900}
      >
        <Prose>“If p then q” and its converse “if q then p” are different claims, and mixing them up is the oldest mistake in logic. “If p then q” and “if not q then not p” are the same claim. That is why <ModuleLink href="/proof-techniques">a proof</ModuleLink> may start from the wrong end and turn everything around.</Prose>
      </Part>

      <Closing
        points={[
          <>A formula takes true and false in at its letters and gives one of them out at the top.</>,
          <>A tautology is true in every row. Its shape is enough to make it true.</>,
          <>A few signs express every truth table, and a single one can be enough.</>,
          <>Equivalent formulas have the same table, so either can replace the other.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for these patterns in everyday mathematics, and <ModuleLink href="/how-computers-work/logic-gates">Logic Gates</ModuleLink> for the same signs in silicon.
      </Closing>
    </LogicPageLayout>
  );
}
