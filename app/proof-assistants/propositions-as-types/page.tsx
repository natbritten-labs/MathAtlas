import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { FitThePieces } from '@/components/ProofAssistants/Types/FitThePieces';
import { CountTheMembers } from '@/components/ProofAssistants/Types/CountTheMembers';
import { TwoReadings } from '@/components/ProofAssistants/Types/TwoReadings';

export const metadata: Metadata = {
  title: 'Propositions as Types: Curry–Howard Made Playable | Proof Assistants | MathAtlas',
  description: 'Fit typed pieces together until one of them proves a theorem. See why a statement is a type, a proof is a member of it, and an empty type is a false statement.',
};

export default function PropositionsAsTypesPage() {
  return (
    <ProofAssistantsPageLayout slug="propositions-as-types">
      <Opening title="Propositions as Types">
        Programmers use types to say what kind of thing a value is: a number, a list, a function from numbers to lists. A statement can be a type too. Its members are its proofs. Then checking a proof is the same job as checking that a program fits together.
      </Opening>

      <Part
        title="Fit the Pieces"
        intro={<>Every piece has a type, written after the colon. Give a function something it accepts and you get a new piece. Keep going until you have the type at the top.</>}
        demo={<FitThePieces />}
        minHeight={620}
      >
        <Fact kind="Correspondence" name="Curry and Howard">
          <span className="grid grid-cols-[minmax(6.5rem,auto)_1fr] gap-x-5 gap-y-1">
            <span>a statement</span><span>is a type</span>
            <span>a proof of it</span><span>is a member of that type</span>
            <span><em>p</em> implies <em>q</em></span><span>is the type of functions from <em>p</em> to <em>q</em></span>
            <span><em>p</em> and <em>q</em></span><span>is the type of pairs</span>
            <span><em>p</em> or <em>q</em></span><span>is a labeled choice</span>
            <span>a false statement</span><span>is a type with no members</span>
          </span>
        </Fact>
      </Part>

      <Part
        title="Count the Members"
        intro={<>If a statement is a type, you can ask how many members it has. Let each letter stand for a type with a few members and count.</>}
        demo={<CountTheMembers />}
        minHeight={780}
      >
        <Drawer title="Does this make all mathematics constructive?">
          <p>No. The correspondence says which proofs count as programs. It does not say that other proofs are bad. In Lean, a proof may use excluded middle or the axiom of choice, and most of its library does. Such a proof is still an object with a type, and the kernel checks it in the same way. What you lose is the promise that you can run it: see <ModuleLink href="/proof-assistants/functions-that-prove">Functions That Prove</ModuleLink>.</p>
          <p>In Lean, statements live in a separate universe called Prop, where only the existence of a proof matters. Counting proofs there would always give 0 or 1. The demo counts members of ordinary types built in the same way.</p>
        </Drawer>
      </Part>

      <Part
        title="One Object, Two Readings"
        intro={<>Press any line. The same part lights up in both columns, once as an instruction and once as a step of an argument.</>}
        demo={<TwoReadings />}
        minHeight={620}
      >
        <Prose>Haskell Curry noticed the match for simple cases in the 1930s, and William Howard worked it out in notes of 1969 that circulated for years before they were printed in 1980. Nicolaas de Bruijn came to the same idea on his own while designing Automath.</Prose>
      </Part>

      <Closing
        points={[
          <>A statement is a type, and a proof is a member of it.</>,
          <>To check a proof is to check a type. That is a mechanical task.</>,
          <>A false statement is an empty type. A checker that lets something into an empty type is broken.</>,
        ]}
      >
        <ModuleLink href="/logic/proofs-are-programs">Proofs Are Programs</ModuleLink> in Logic, <ModuleLink href="/homotopy-type-theory/rules-of-the-game">Rules of the Game</ModuleLink> for the same rules in another setting, and <ModuleLink href="/category-theory/products-coproducts">Products and Coproducts</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
