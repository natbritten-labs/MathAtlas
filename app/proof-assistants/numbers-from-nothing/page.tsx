import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GrowAType } from '@/components/ProofAssistants/Inductive/GrowAType';
import { BuildAnOperation } from '@/components/ProofAssistants/Inductive/BuildAnOperation';
import { ReadTheRecursor } from '@/components/ProofAssistants/Inductive/ReadTheRecursor';

export const metadata: Metadata = {
  title: 'Numbers from Nothing: Inductive Types | Proof Assistants | MathAtlas',
  description: 'Define a type by listing the ways to build its members. Grow numbers, words and trees, invent addition and factorials from two lines, and read the induction rule.',
};

export default function NumbersFromNothingPage() {
  return (
    <ProofAssistantsPageLayout slug="numbers-from-nothing">
      <Opening title="Numbers from Nothing">
        The kernel does not know what a number is. It knows one way to make new types: list the ways to build a member. Numbers, truth values, “and”, “or”, equality, lists and trees all come from this one device.
      </Opening>

      <Part
        title="Grow a Type"
        intro={<>Choose how many constructors there are and what each one needs. Then let the type grow, round by round.</>}
        demo={<GrowAType />}
        minHeight={860}
      >
        <Fact kind="Definition" name="The natural numbers">
          <code>Nat</code> has two constructors: <code>zero : Nat</code> and <code>succ : Nat → Nat</code>. Every number is built with these, and in only one way. The number 3 is <code>succ (succ (succ zero))</code>.
        </Fact>
        <Prose>Richard Dedekind and Giuseppe Peano described numbers in this way in the 1880s, by a list of axioms. Here nothing is assumed. That zero is not a successor, and that different numbers have different successors, can be <ModuleLink href="/proof-assistants/equality">proved</ModuleLink> from the definition.</Prose>
      </Part>

      <Part
        title="Build an Operation"
        intro={<>A function on numbers needs two lines: what to answer at zero, and how to get from the answer for k to the answer for its successor.</>}
        demo={<BuildAnOperation />}
        minHeight={780}
      />

      <Part
        title="Read the Induction Rule"
        intro={<>For every new type the kernel works out one rule for using its members. For numbers you know it by name.</>}
        demo={<ReadTheRecursor />}
        minHeight={860}
      >
        <Drawer title="Why some definitions are refused">
          <p>A definition is refused if a constructor takes a function <em>out of</em> the type being defined. Such a type could contain a version of the liar paradox. You can switch this safeguard off in <ModuleLink href="/proof-assistants/trying-to-cheat">Trying to Cheat</ModuleLink> and see it happen.</p>
          <p>Rocq and Lean allow more than our kernel does, for example types whose members hold lists of members, and several types defined together. Each extra kind makes the kernel longer. The Lean bug of July 2026 was in the code for one of them: see <ModuleLink href="/proof-assistants/when-the-checker-was-wrong">When the Checker Was Wrong</ModuleLink>.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>An inductive type is given by its constructors. It has the members they build and no others.</>,
          <>From the definition the kernel derives one rule, which serves for recursion, for case analysis and for induction.</>,
          <>With no way to start, the type is empty. That is how False is defined.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques/mathematical-induction">Mathematical Induction</ModuleLink>, <ModuleLink href="/homotopy-type-theory/spaces-from-scratch">Spaces from Scratch</ModuleLink> for types with paths among their constructors, and <ModuleLink href="/set-theory">Set Theory</ModuleLink> for building the numbers out of sets.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
