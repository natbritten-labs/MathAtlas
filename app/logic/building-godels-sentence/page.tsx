import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { OwnSentence } from '@/components/Logic/Godel/OwnSentence';
import { ProofNumber } from '@/components/Logic/Godel/ProofNumber';
import { WhereConsistencyEnters } from '@/components/Logic/Godel/WhereConsistencyEnters';

export const metadata: Metadata = {
  title: 'Building Gödel’s Sentence, Step by Step | Mathematical Logic | MathAtlas',
  description: 'Choose a property of numbers and build a sentence that claims it of its own code, check a proof written as one long number, and see where consistency is used.',
};

export default function BuildingGodelsSentencePage() {
  return (
    <LogicPageLayout slug="building-godels-sentence">
      <Opening title="Building Gödel’s Sentence">
        How can a sentence about numbers talk about itself? It is not magic, and it is not circular. It is a construction in four steps, and here you can carry it out on any property you like.
      </Opening>

      <Part
        title="A Sentence About Its Own Number"
        intro={<>Pick a property. You get a sentence that claims this property of its own code. Then compare what it says with what is so.</>}
        demo={<OwnSentence />}
        minHeight={1000}
      >
        <Fact name="The diagonal lemma">
          For every property φ of numbers that the theory can express, there is a sentence G such that the theory proves: G holds exactly when the code of G has the property φ.
        </Fact>
        <Prose>The trick works in plain English too. Take the instruction: write this down, then write it again in quotation marks, “write this down, then write it again in quotation marks”. A program that prints its own text is built in the same way.</Prose>
      </Part>

      <Part
        title="One Number, One Proof"
        intro={<>Take φ to be “has no proof”. For this, arithmetic must be able to talk about proofs. So here is a proof as a number, and a calculation that checks it.</>}
        demo={<ProofNumber />}
        minHeight={960}
      >
        <Fact kind="Fact">
          “The number <em>p</em> is the code of a proof of the formula with code <em>s</em>” can be decided by a calculation that always ends. So arithmetic can express it, and can prove each case that is so and refute each case that is not.
        </Fact>
        <Prose>The harder statement is “there is a proof of <em>s</em>”. To confirm it, you show a number. To refute it, you would have to look at all numbers. This is where Gödel’s sentence lives.</Prose>
      </Part>

      <Part
        title="Where Consistency Enters"
        intro={<>Suppose that the sentence had a proof, or a refutation. Put one on the list of numbers and see what the theory is then forced to say.</>}
        demo={<WhereConsistencyEnters />}
        minHeight={960}
      >
        <Drawer title="Which theories, exactly?">
          <p>The argument works for any theory T that meets three conditions. T proves the seven axioms of Raphael Robinson’s arithmetic Q, which you can open in the second demo. A program can list the axioms of T. And T is consistent.</p>
          <p>Q is weak. It cannot even prove that <em>x</em> + <em>y</em> = <em>y</em> + <em>x</em> for all numbers. But for each relation that a program can decide, there is a formula that Q proves in every case where the relation holds, and refutes in every case where it does not. One says that the relation is <strong>representable</strong>. “<em>p</em> codes a proof in T of the formula with code <em>s</em>” is such a relation, because checking always ends. “There is a proof of <em>s</em>” is not one.</p>
          <p>The sign D is a shorthand. Arithmetic has only 0, S, + and ·. Written out, “D(<em>m</em>) has the property φ” says: there is a <em>y</em> that is the value of D at <em>m</em>, and <em>y</em> has the property φ. For each single number <em>m</em>, the theory proves which <em>y</em> that is. The diagonal lemma needs no more.</p>
        </Drawer>
        <Drawer title="The first theorem, in full">
          <p>Let G say “there is no proof of G”.</p>
          <p><strong>G has no proof.</strong> If some number <em>p</em> were a proof of G, the theory could check it and would prove “there is a proof of G”. That is the denial of G. So it would prove G and its denial.</p>
          <p><strong>G has no refutation.</strong> A refutation would prove “there is a proof of G”. We have just seen that there is none. So the theory would claim that a proof exists, although it refutes this for 0, for 1, for 2 and so on. A theory that does this is called ω-inconsistent. It need not contradict itself, and so Gödel had to rule it out separately in 1931.</p>
        </Drawer>
        <Drawer title="Rosser’s improvement, and the second theorem">
          <p>In 1936 J. Barkley Rosser changed the sentence and removed the extra assumption. Rosser’s sentence says that every proof of it is beaten by a refutation with a smaller number. Suppose there is a proof, number <em>p</em>. A consistent theory has no refutation as well, so the theory can check all numbers below <em>p</em> and find none. Then it proves that this proof is not beaten, which is the denial of the sentence. Now suppose there is a refutation, number <em>q</em>. A consistent theory has no proof as well, so the theory can check all numbers up to <em>q</em> and find none. It then knows that any proof would come after <em>q</em>. But that is what the sentence says, so the theory proves it, and contradicts itself.</p>
          <p>The second theorem comes from carrying out the first argument inside the theory. Q is too weak for that, but Peano arithmetic is strong enough. The theory can prove “if I am consistent, then G has no proof”. The second half is G itself. If the theory could also prove “I am consistent”, it would prove G. It cannot, if it is consistent.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A sentence cannot contain its own code, but it can contain a recipe that produces it.</>,
          <>Checking a proof is a calculation on numbers, and so arithmetic can speak about proofs.</>,
          <>“I have no proof” cannot be proved by a consistent theory. Rosser’s sentence cannot be refuted either.</>,
        ]}
      >
        <ModuleLink href="/logic/incompleteness">Gödel’s Incompleteness Theorems</ModuleLink>, <ModuleLink href="/logic/what-cannot-be-decided">What Cannot Be Decided</ModuleLink>, <ModuleLink href="/logic/modal-logic">Possible Worlds</ModuleLink>, and <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
