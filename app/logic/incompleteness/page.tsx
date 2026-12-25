import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GodelNumberingDemo } from '@/components/Logic/Incompleteness/GodelNumberingDemo';
import { SelfReferenceMachineDemo } from '@/components/Logic/Incompleteness/SelfReferenceMachineDemo';
import { IncompletenessLandscapeDemo } from '@/components/Logic/Incompleteness/IncompletenessLandscapeDemo';
import { HydraGame } from '@/components/Logic/Incompleteness/HydraGame';

export const metadata: Metadata = {
  title: 'Gödel’s Incompleteness Theorems: Codes, a Printing Machine and a Hydra | Mathematical Logic | MathAtlas',
  description: 'Turn formulas into numbers, run a machine that cannot print every truth, move a theory around the conditions of Gödel’s theorem, and fight a hydra.',
};

export default function IncompletenessPage() {
  return (
    <LogicPageLayout slug="incompleteness">
      <Opening title="Gödel’s Incompleteness Theorems">
        In the 1920s many hoped for a list of axioms that would settle every question about whole numbers. In 1931 Kurt Gödel showed that no such list exists.
      </Opening>

      <Part
        title="Formulas Become Numbers"
        intro={<>Arithmetic talks about numbers. To make it talk about formulas, give every formula a number, and make sure that you can get the formula back.</>}
        demo={<GodelNumberingDemo />}
        minHeight={900}
      >
        <Prose>Any code will do, as long as a machine can work it out in both directions. This one relies on the fact that every whole number above 1 is a product of primes in only one way.</Prose>
      </Part>

      <Part
        title="A Machine That Cannot Print Every Truth"
        intro={<>Here is the heart of the proof, with a printer in place of arithmetic. The idea is Raymond Smullyan’s. It prints sentences about what it prints. Can it print all the true ones and no false one?</>}
        demo={<SelfReferenceMachineDemo />}
        minHeight={960}
      >
        <Prose>Replace “prints” by “proves”, and the troublemaker says: “I have no proof.” If the theory proves only truths, this sentence is true and unproved. You can watch the real sentence being built in <ModuleLink href="/logic/building-godels-sentence">Building Gödel’s Sentence</ModuleLink>.</Prose>
      </Part>

      <Part
        title="What the Theorem Needs"
        intro={<>The theorem has conditions, and each of them matters. Change the axioms, and try to leave the middle without spoiling the theory.</>}
        demo={<IncompletenessLandscapeDemo />}
        minHeight={860}
      >
        <Fact name="First incompleteness theorem">
          If a theory is consistent, a program can list its axioms, and it contains enough arithmetic, then some sentence of its language is neither proved nor refuted by it.
        </Fact>
        <Prose>Gödel’s proof of 1931 assumed slightly more than consistency. J. Barkley Rosser showed in 1936 that consistency is enough.</Prose>
        <Fact name="Second incompleteness theorem">
          If such a theory contains somewhat more arithmetic, for example all of Peano’s axioms, then it cannot prove the sentence that expresses its own consistency.
        </Fact>
        <Drawer title="What the theorem does not say">
          <p><strong>It does not say that some truths can never be proved.</strong> The missing sentence is missing from one theory. A stronger theory proves it. That one then misses another.</p>
          <p><strong>It does not say that mathematics is uncertain.</strong> The theorem is itself proved, by ordinary means.</p>
          <p><strong>It says nothing about minds.</strong> People sometimes argue that a person can see the truth of Gödel’s sentence and a machine cannot, so minds are not machines. But we know that the sentence is true only if we know that the theory is consistent. A machine given that same assumption draws the same conclusion.</p>
          <p><strong>It does not apply to everything.</strong> Geometry in Alfred Tarski’s form, and arithmetic with addition only, are complete. Their axioms can be listed. They are too weak to describe their own proofs.</p>
        </Drawer>
      </Part>

      <Part
        title="A Truth Out of Reach: the Hydra"
        intro={<>Gödel’s sentence looks made up. This is a statement with a plot. Cut off the heads one by one. The hydra grows back, and you win all the same.</>}
        demo={<HydraGame />}
        minHeight={940}
      >
        <Fact kind="Theorem" name="Kirby and Paris, 1982">
          Whatever heads you cut, and however many copies grow, the hydra dies after finitely many cuts. Peano arithmetic cannot prove this, not even for ways of fighting that a program could follow.
        </Fact>
        <Drawer title="Why you always win, and why the proof needs more than Peano’s axioms">
          <p>Give each hydra an infinite number, built from powers of ω. When you cut a head, one power is replaced by any finite number of smaller powers, so the total goes down. These numbers, the ordinals below ε<sub>0</sub>, have a remarkable property: no descending list of them goes on for ever.</p>
          <p>That last fact is the step beyond Peano’s axioms. In 1936 Gerhard Gentzen used it to prove that Peano arithmetic is consistent. Laurie Kirby and Jeff Paris showed that the hydra needs it too. For each single hydra, Peano arithmetic can prove that a given way of fighting ends. It cannot prove it for all hydras at once.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Formulas and proofs can be coded as numbers, so arithmetic can talk about its own proofs.</>,
          <>A sentence that says “I have no proof” is true and unproved in any theory of this kind that proves only truths.</>,
          <>All the conditions are needed: consistency, axioms a program can list, and enough arithmetic.</>,
          <>Some natural statements, such as the fate of the hydra, are out of reach of Peano’s axioms.</>,
        ]}
      >
        <ModuleLink href="/logic/building-godels-sentence">Building Gödel’s Sentence</ModuleLink>, <ModuleLink href="/logic/what-cannot-be-decided">What Cannot Be Decided</ModuleLink>, <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink>, and <ModuleLink href="/set-theory">Set Theory</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
