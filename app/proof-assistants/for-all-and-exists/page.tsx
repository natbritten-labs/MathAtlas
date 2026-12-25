import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { EvidenceFactory } from '@/components/ProofAssistants/Quantifiers/EvidenceFactory';
import { LengthInTheType } from '@/components/ProofAssistants/Quantifiers/LengthInTheType';
import { SwapTheQuantifiers } from '@/components/ProofAssistants/Quantifiers/SwapTheQuantifiers';

export const metadata: Metadata = {
  title: 'For All and There Exists: Dependent Types You Can Run | Proof Assistants | MathAtlas',
  description: 'A proof of “for all n” is a machine that makes evidence for any n. Run one, give lists types that know their length, and swap two quantifiers on a grid.',
};

export default function ForAllAndExistsPage() {
  return (
    <ProofAssistantsPageLayout slug="for-all-and-exists">
      <Opening title="For All and There Exists">
        Most theorems say something about every number, or that some number exists. In a proof assistant the first is a function whose answer is evidence, and the second is a pair: the thing itself, with evidence about it.
      </Opening>

      <Part
        title="An Evidence Factory"
        intro={<>Put in a number. Out comes another number, with a proof that it is the right one.</>}
        demo={<EvidenceFactory />}
        minHeight={900}
      >
        <Fact kind="Rule" name="For all, and there exists">
          A proof of <code>∀ n, P n</code> is a function that takes any <code>n</code> to a proof of <code>P n</code>. A proof of <code>∃ m, Q m</code> is a pair: a number <code>m</code>, called the <strong>witness</strong>, and a proof of <code>Q m</code>.
        </Fact>
        <Prose>The statement returned depends on the number put in. A function like that has a <strong>dependent type</strong>. An ordinary function type, and with it “if … then”, is the special case in which the answer’s type stays the same.</Prose>
      </Part>

      <Part
        title="A Length in the Type"
        intro={<>Dependent types are useful outside mathematics too. Here a list’s type says how long the list is, and mistakes with lengths cannot get past the checker.</>}
        demo={<LengthInTheType />}
        minHeight={800}
      >
        <Drawer title="Why don’t all programming languages do this?">
          <p>It has a price. The last example is refused although it is true, because the checker compares types by computing and does not know that addition can be done in either order. You have to supply the theorem. Programs with very exact types therefore carry proofs around with them.</p>
          <p>Rocq, Agda and Lean accept that price. They are programming languages as well as proof assistants. Rocq’s language was used to write CompCert, a compiler for C that comes with a proof that it compiles correctly.</p>
        </Drawer>
      </Part>

      <Part
        title="Swap the Quantifiers"
        intro={<>“Everybody knows some song” and “some song is known by everybody” use the same words. Press the squares and see when they part.</>}
        demo={<SwapTheQuantifiers />}
        minHeight={860}
      >
        <Prose>Swapping two quantifiers by accident is one of the commonest ways to state the wrong theorem. See <ModuleLink href="/proof-assistants/did-you-prove-the-right-thing">Did You Prove the Right Thing?</ModuleLink></Prose>
      </Part>

      <Closing
        points={[
          <>A proof of “for all” is a function. No list of examples can replace it.</>,
          <>A proof of “there exists” holds a witness and evidence about it.</>,
          <>Types may mention values. That is what lets a type state a theorem.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques/statements-and-quantifiers">Statements and Quantifiers</ModuleLink>, <ModuleLink href="/logic/quantifier-games">Quantifiers as Games</ModuleLink>, and <ModuleLink href="/homotopy-type-theory/rules-of-the-game">Rules of the Game</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
