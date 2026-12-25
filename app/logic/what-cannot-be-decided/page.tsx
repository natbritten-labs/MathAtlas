import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AddingIsDecided } from '@/components/Logic/Undecidable/AddingIsDecided';
import { WangTiles } from '@/components/Logic/Undecidable/WangTiles';
import { LiarNetwork } from '@/components/Logic/Undecidable/LiarNetwork';

export const metadata: Metadata = {
  title: 'What Cannot Be Decided: Addition, Wang Tiles and Liars | Mathematical Logic | MathAtlas',
  description: 'Settle any claim about adding whole numbers, watch the method end at multiplication, lay tiles whose fate no program can always tell, and untangle liars.',
};

export default function WhatCannotBeDecidedPage() {
  return (
    <LogicPageLayout slug="what-cannot-be-decided">
      <Opening title="What Cannot Be Decided">
        Is there a method that takes any mathematical claim and says true or false? David Hilbert called this the main problem of logic. For some kinds of claim the answer is yes. The border between yes and no runs in a surprising place.
      </Opening>

      <Part
        title="Adding Can Be Settled"
        intro={<>Here is a method that works, for every claim about whole numbers that uses only addition. Type one, and get an answer that covers all numbers at once.</>}
        demo={<AddingIsDecided />}
        minHeight={1080}
      >
        <Fact kind="Theorem" name="Presburger, 1929">
          There is a program that decides, for every first-order sentence about + and &lt; on whole numbers, whether it is true.
        </Fact>
        <Drawer title="Why multiplication breaks everything">
          <p>With both + and ·, a formula can describe a long calculation of any program, packed into one number. So “this program stops at some time” becomes a sentence of arithmetic. If a method could settle all such sentences, it could tell which programs stop. In 1936 Alan Turing showed that nothing can do that.</p>
          <p>In the same year, and a little earlier, Alonzo Church reached the same conclusion by another road. There is no method that decides which first-order sentences follow from no assumptions at all.</p>
          <p>Even much simpler questions are out of reach. In 1970 Yuri Matiyasevich completed work by Martin Davis, Hilary Putnam and Julia Robinson. No program can tell, for every equation between polynomials, whether it has a solution in whole numbers.</p>
        </Drawer>
      </Part>

      <Part
        title="Tiles That Compute"
        intro={<>Square tiles, colored edges, and one rule: colors must match. Can a given set cover the whole plane? Change the tiles and try.</>}
        demo={<WangTiles />}
        minHeight={1040}
      >
        <Fact kind="Theorem" name="Berger, 1966">
          No program can tell, for every finite set of such tiles, whether it covers the plane.
        </Fact>
        <Prose>Hao Wang invented these tiles in 1961 while studying sentences of the form ∀∃∀. Wang guessed that tiles which cover the plane can always do so in a repeating pattern. Then a method would exist: look for an impossible square and for a repeating block at the same time. Robert Berger found tiles that never repeat, and showed that a row of tiles can act as one step of a computer.</Prose>
      </Part>

      <Part
        title="Truth Cannot Define Itself"
        intro={<>“This sentence is false.” Is it true? Build your own web of sentences that praise and accuse each other, and see which can be sorted out.</>}
        demo={<LiarNetwork />}
        minHeight={1000}
      >
        <Fact name="Tarski’s theorem">
          No formula of arithmetic is true of exactly the codes of the true sentences of arithmetic.
        </Fact>
        <Drawer title="The liar, put to work">
          <p>Suppose some formula True(<em>x</em>) did this. By the diagonal lemma there is a sentence L that holds exactly when True fails for the code of L. If L is true, then True holds for its code, so L is false. If L is false, then True fails for it, so L is true. Either way there is a contradiction, so there is no such formula.</p>
          <p>“Provable” does have a formula. So “true” and “provable” cannot be the same thing, whatever axioms you choose, as long as a program can list them. This is a short road to incompleteness. Alfred Tarski published it in the 1930s, and Gödel had seen it as well.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Claims about addition alone can be settled by a program. With multiplication added, that ends.</>,
          <>No program can tell which sets of tiles cover the plane, or which sentences are laws of first-order logic.</>,
          <>Arithmetic can say “provable” of its own sentences. It cannot say “true”.</>,
        ]}
      >
        <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink>, <ModuleLink href="/logic/incompleteness">Gödel’s Incompleteness Theorems</ModuleLink>, <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>, and <ModuleLink href="/logic/knights-and-liars">Honest People and Liars</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
