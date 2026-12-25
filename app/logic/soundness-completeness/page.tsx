import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CompletenessExplorerDemo } from '@/components/Logic/Completeness/CompletenessExplorerDemo';
import { ModelsTheoriesDemo } from '@/components/Logic/Completeness/ModelsTheoriesDemo';
import { WorldOfWords } from '@/components/Logic/Completeness/WorldOfWords';

export const metadata: Metadata = {
  title: 'True and Provable: Soundness and Completeness | Mathematical Logic | MathAtlas',
  description: 'Watch provable formulas fill up the column of true ones, sieve 512 small worlds with axioms, and build a world out of sentences as Henkin did.',
};

export default function SoundnessCompletenessPage() {
  return (
    <LogicPageLayout slug="soundness-completeness">
      <Opening title="True and Provable">
        “True in every world” speaks about all worlds at once. “Provable” speaks about marks on paper. Nothing obvious makes the two agree. Yet for first-order logic they agree exactly.
      </Opening>

      <Part
        title="Proofs Catch Up With Truth"
        intro={<>Each dot is a formula, and it lights up when it gets a proof. Allow deeper proofs, or spoil the rules, and see which dots light.</>}
        demo={<CompletenessExplorerDemo />}
        minHeight={940}
      >
        <Fact name="Soundness and completeness">
          <strong>Sound:</strong> whatever can be proved is true in every world. <strong>Complete:</strong> whatever is true in every world can be proved.
        </Fact>
        <Prose>Soundness is the easy half: check that no rule leads from truth to falsehood. Completeness is the surprising half. It says that nobody forgot a rule.</Prose>
      </Part>

      <Part
        title="Axioms as a Sieve"
        intro={<>Switch on axioms about an arrow R, and the pictures that break them go dark. Then test a claim against those that are left.</>}
        demo={<ModelsTheoriesDemo />}
        minHeight={1040}
      >
        <Fact kind="Theorem" name="Gödel, 1929">
          A first-order sentence follows from some axioms in every world exactly when it can be proved from them.
        </Fact>
        <Prose>Kurt Gödel proved this in a doctoral thesis, two years before the incompleteness theorems. The names sound like opposites, but there is no conflict. Completeness is about sentences that hold in all worlds. Incompleteness is about one world, the whole numbers, and about axioms that cannot pin it down.</Prose>
      </Part>

      <Part
        title="A World Made of Words"
        intro={<>Why does a theory without contradictions have a world at all? Because you can build one from its own names. Settle one sentence after another.</>}
        demo={<WorldOfWords />}
        minHeight={960}
      >
        <Drawer title="How this proves completeness">
          <p>Suppose a sentence cannot be proved from the axioms. Then the axioms together with its denial contain no contradiction. Go through all sentences in turn and add each one, or else its denial, so that no contradiction appears. Whenever “there is” is added, give the thing a name.</p>
          <p>At the end, let the names be the things, and let a fact be true if it is in the book. One checks, sign by sign, that every sentence in the book is true in this world. The world obeys the axioms, and the sentence fails in it. So the sentence was not true in every world.</p>
          <p>Leon Henkin published this proof in 1949. If the theory uses =, names that the book calls equal are glued together.</p>
        </Drawer>
        <Drawer title="Two strange consequences">
          <p>A proof is finite, so it uses only finitely many axioms. Hence if every finite part of a theory has a world, the whole theory has one. This is called compactness. Take the true sentences about whole numbers and add “<em>c</em> is larger than 0”, “<em>c</em> is larger than 1”, and so on for ever. Each finite part has a world, so there is a world with a number larger than all of these.</p>
          <p>And the names can be listed one after another. So a theory in a language that can be listed has a world that can be listed too, if it has any. That holds even for set theory, which proves that some sets cannot be listed. Thoralf Skolem pointed out this puzzle in 1922. The way out is that the missing list lies outside that world.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Sound rules prove only what holds in every world. Complete rules prove all of it.</>,
          <>To show that something has no proof, show one world where it fails.</>,
          <>A theory with no contradiction always describes some world, and that world can be made from names.</>,
        ]}
      >
        <ModuleLink href="/model-theory">Model Theory</ModuleLink>, <ModuleLink href="/logic/tableaux">Trees That Search for a Counterexample</ModuleLink>, <ModuleLink href="/logic/incompleteness">Gödel’s Incompleteness Theorems</ModuleLink>, and <ModuleLink href="/set-theory">Set Theory</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
