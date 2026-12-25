import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AuditLab } from '@/components/ProofAssistants/Statement/AuditLab';
import { JunkValues } from '@/components/ProofAssistants/Statement/JunkValues';
import { WhatPrimeMeans } from '@/components/ProofAssistants/Statement/WhatPrimeMeans';

export const metadata: Metadata = {
  title: 'Did You Prove the Right Thing? Checking the Statement | Proof Assistants | MathAtlas',
  description: 'A perfect proof of the wrong theorem is worth nothing. Audit formal versions of famous theorems, change what “prime” means, and divide by zero.',
};

export default function StatementPage() {
  return (
    <ProofAssistantsPageLayout slug="did-you-prove-the-right-thing">
      <Opening title="Did You Prove the Right Thing?">
        A checker compares a proof with a statement. It has no idea what you wanted to say. A correct proof of the wrong statement is accepted like any other, and only a reader can notice.
      </Opening>

      <Part
        title="The Statement Audit"
        intro={<>Four formal versions of each famous theorem, and one of them is right. The version on show looks like Euclid’s theorem and says almost nothing.</>}
        demo={<AuditLab />}
        minHeight={860}
      >
        <Fact kind="Warning" name="Vacuous truth">
          “If A then B” is true whenever <strong>A is false</strong>. A theorem whose conditions can never be met is correct, easy to prove, and empty. The first check of any formal statement is to find one case that meets its conditions.
        </Fact>
      </Part>

      <Part
        title="What Does “Prime” Mean Here?"
        intro={<>In this file every odd number counts as prime. Four of the six statements do not mind. Press numbers to invent meanings of your own.</>}
        demo={<WhatPrimeMeans />}
        minHeight={860}
      >
        <Prose>This is why small tests are placed beside a new definition: 2 is prime, 4 is not, 1 is not. They prove nothing important. They show that the word means what it should.</Prose>
      </Part>

      <Part
        title="Dividing by Zero"
        intro={<>In most proof assistants every calculation gives an answer, even when there is no sensible one. The rules of school algebra then need care.</>}
        demo={<JunkValues />}
        minHeight={820}
      >
        <Drawer title="Why not forbid it?">
          <p>One could demand a proof that b is not zero each time something is divided by b. Then every formula would have to carry such proofs around, and simple algebra would become tiring to read and write. Most libraries let the operation return something harmless and put the condition into the theorems that need it.</p>
          <p>So the statement “1 / 0 = 0” in Mathlib is no discovery. It is a convention about a symbol, and mathematicians reading a formal statement must know about it.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>The checker vouches for the proof. The statement is your responsibility.</>,
          <>Look for conditions that are never met, quantifiers in the wrong order, and words with a surprising definition.</>,
          <>Trying small cases takes a minute, and it catches many bad statements.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques/statements-and-quantifiers">Statements and Quantifiers</ModuleLink>, <ModuleLink href="/logic/quantifier-games">Quantifiers as Games</ModuleLink>, and <ModuleLink href="/proof-assistants/for-all-and-exists">For All and There Exists</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
