import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CheckItAgain } from '@/components/ProofAssistants/Library/CheckItAgain';
import { FamousTheorems } from '@/components/ProofAssistants/Library/FamousTheorems';
import { StarMap } from '@/components/ProofAssistants/Library/StarMap';

export const metadata: Metadata = {
  title: 'The Library: A Map of Mathlib | Proof Assistants | MathAtlas',
  description: 'Explore the real import graph of Lean’s Mathlib, 8,791 files in all. See what famous theorems stand on, and how fast the whole library could be checked again.',
};

export default function LibraryPage() {
  return (
    <ProofAssistantsPageLayout slug="the-library">
      <Opening title="The Library">
        Nobody proves a modern theorem from nothing. Lean’s library Mathlib is a shared body of checked mathematics, written by hundreds of people since 2017. This is what it looked like on 25 December 2026.
      </Opening>

      <Part
        title="Mathlib as a Night Sky"
        intro={<>Every point is a file. The starting points are in the middle, and everything rests on files closer in. Blue is all that the irrationality of √2 rests on.</>}
        demo={<StarMap />}
        minHeight={1080}
      >
        <Fact kind="Definition" name="Depth">
          A file that imports nothing has depth 0. Any other file has depth <strong>one more than the deepest file it imports</strong>. So depth is the length of the longest chain of imports below it, and files of equal depth never need each other.
        </Fact>
      </Part>

      <Part
        title="What Famous Theorems Stand On"
        intro={<>Theorems from a well-known list of one hundred, with the number of files below each. Old and easy are not the same as near the ground.</>}
        demo={<FamousTheorems />}
        minHeight={1080}
      >
        <Drawer title="Why one library">
          <p>Two groups may each prove a fine theorem and find that their definitions of “group” or “continuous” do not fit together. Mathlib has one definition of each, and every new file must agree with it. This is a great deal of work, much of it done by volunteers who review each addition.</p>
          <p>It pays off when a large proof is written, because thousands of facts are ready and fit each other. It also pays off for trust: a definition that many people have used for years is less likely to be wrong than one invented last week.</p>
        </Drawer>
      </Part>

      <Part
        title="Checking It All Again"
        intro={<>Checking can be shared out, because files at the same depth do not wait for one another. There is a limit to it, though.</>}
        demo={<CheckItAgain />}
        minHeight={900}
      >
        <Prose>A proof checked by a computer can be checked again by anybody, on other hardware, as often as they like. This is new. The referee’s work on an ordinary proof cannot be replayed at all.</Prose>
      </Part>

      <Closing
        points={[
          <>A formal theorem carries everything below it, and all of that is checked too.</>,
          <>Shared definitions make a library more than a pile of proofs.</>,
          <>More workers help until one long chain of files is all that is left.</>,
        ]}
      >
        <ModuleLink href="/fermats-last-theorem/checked-by-machine">Checked by Machine</ModuleLink>, a proof that builds on this library, and <ModuleLink href="/logic/machines-that-prove">Machines That Prove</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
