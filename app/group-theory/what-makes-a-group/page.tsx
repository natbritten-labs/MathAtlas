import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { AssociativityChecker } from '@/components/GroupTheory/Axioms/AssociativityChecker';
import { ClosureVisualizer } from '@/components/GroupTheory/Axioms/ClosureVisualizer';
import { IdentityInverseFinder } from '@/components/GroupTheory/Axioms/IdentityInverseFinder';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function WhatMakesAGroupPage() {
  return (
    <GroupTheoryPageLayout slug="what-makes-a-group">
      <Opening title="What Makes a Group">
        Turns of a cube, hours on a clock and shuffles of a pack of cards have little to do with one another, except that in each case two things of a kind combine to give a third. Forget what the things are and keep only the rules that combining obeys. There turn out to be four, and here you
        can break each of them.
      </Opening>

      <Part title="Does It Stay Inside?" intro="Tap numbers to choose a set. Combining two chosen numbers should always give a chosen number. Red lines show where it does not." demo={<ClosureVisualizer />} minHeight={860}>
        <Prose>
          Under addition, the sets that work are evenly spaced: every third number, or every fourth. Under multiplication they are stranger. Modulo 15, try 3, 6, 9 and 12. The number 1 is not among them, and yet they form a group.
        </Prose>
      </Part>

      <Part title="Mend This Table" intro="Four letters and a rule for combining them, written as a table. The row is the first letter and the column the second. Tap boxes until all four axioms hold." demo={<IdentityInverseFinder />} minHeight={860}>
        <Fact kind="Definition">
          A <strong>group</strong> is a set with a rule that combines any two of its elements, such that the result is always in the set; some element e has <em>e</em><em>a</em> = <em>a</em><em>e</em> = <em>a</em> for every <em>a</em>; every <em>a</em> has an inverse <em>b</em> with{' '}
          <em>ab</em> = <em>ba</em> = <em>e</em>; and (<em>ab</em>)<em>c</em> = <em>a</em>(<em>bc</em>) for all <em>a</em>, <em>b</em> and <em>c</em>.
        </Fact>
        <Drawer title="There is only one identity, and only one inverse">
          <p>Suppose e and f both leave everything alone. Then ef = f because e does nothing, and ef = e because f does nothing. So e = f.</p>
          <p>Suppose b and c both undo a. Then the associative law gives</p>
          <Formula>
            <em>b</em> = <em>b</em>(<em>ac</em>) = (<em>ba</em>)<em>c</em> = <em>c</em>.
          </Formula>
          <p>
            That is why we may speak of <em>the</em> identity and <em>the</em> inverse a<sup>−1</sup>. The second argument needs the brackets to move. In a rule that is not associative, an element can have several inverses.
          </p>
        </Drawer>
      </Part>

      <Part title="When Brackets Matter" intro="Each point of the cube is a choice of a, b and c. It lights up when (ab)c and a(bc) differ. Pick a rule, or write one with the sliders." demo={<AssociativityChecker />} minHeight={860}>
        <Prose>
          Moves are always associative, which is why this axiom is easy to overlook. Doing a, then b, then c is the same three moves however you group them in your head. Subtraction is not: (5 − 3) − 1 is 1, but 5 − (3 − 1) is 3.
        </Prose>
        <Drawer title="Where the axioms came from">
          <p>
            Évariste Galois used the word <em>groupe</em> around 1830 for sets of rearrangements of the roots of an equation, and he needed only closure, because rearrangements are associative without being asked. In 1854 Arthur Cayley wrote down groups as abstract symbols with a table. Axioms
            much like the ones above were settled in the 1880s, by Walther von Dyck and Heinrich Weber among others.
          </p>
          <p>
            John Graves found the octonions in December 1843, two months after William Rowan Hamilton found the quaternions, and Cayley found them independently in 1845. Hamilton is credited with the word <em>associative</em>, which he needed once there was something that was not.
          </p>
        </Drawer>
        <Prose>
          What the axioms leave out is as telling as what they contain. They do not ask that <em>ab</em> = <em>ba</em>. Groups in which that holds as well are called <strong>abelian</strong>, after Niels Henrik Abel, and{' '}
          <LessonLink slug="multiplication-tables">Multiplication Tables</LessonLink> measures how far from it a group can be.
        </Prose>
      </Part>

      <Closing
        points={[
          'A group is a set with a rule for combining, which stays inside the set, is associative, and has an identity and inverses.',
          'What the elements are does not matter. Only the table does.',
          'The identity is unique, and so is each inverse.',
          'An operation can have a neat table and still fail to be associative.',
        ]}
      >
        <ModuleLink href="/rings-and-fields/ring-fundamentals">Ring Fundamentals</ModuleLink> for sets with two operations, and <ModuleLink href="/number-theory">Number Theory</ModuleLink> for clocks and remainders.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
