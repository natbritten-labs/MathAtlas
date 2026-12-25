import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CarriedTurn } from '@/components/GroupTheory/Conjugacy/CarriedTurn';
import { ClassEquation } from '@/components/GroupTheory/Conjugacy/ClassEquation';
import { RelabelledCycles } from '@/components/GroupTheory/Conjugacy/RelabelledCycles';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function ConjugacyPage() {
  return (
    <GroupTheoryPageLayout slug="conjugacy">
      <Opening title="Conjugacy">
        A quarter turn about one face of a cube and a quarter turn about another are different moves, but they are the same <em>kind</em> of move. Conjugacy makes that exact. It is what remains the same about a move when you look at it from somewhere else.
      </Opening>

      <Part title="The Same Turn, Somewhere Else" intro="The blue axis belongs to a turn x. Undo g, do x, then do g, and see what the three moves come to." demo={<CarriedTurn />} minHeight={900}>
        <Fact kind="Definition">
          Two elements <em>x</em> and <em>y</em> are <strong>conjugate</strong> if <em>y</em> = <em>g</em><sup>−1</sup><em>xg</em> for some <em>g</em>. All the conjugates of <em>x</em> together are its <strong>conjugacy class</strong>.
        </Fact>
        <Prose>
          The tetrahedron has a surprise. Its eight turns of 120° fall into two classes of four, although a mirror would exchange them. Conjugacy depends on which moves the group has, not on what we can see from outside.
        </Prose>
      </Part>

      <Part title="Change the Names" intro="In a group of permutations, conjugating by g rewrites every number i as the number that g sends it to. Type your own, or tap one of the shapes below the rings." demo={<RelabelledCycles />} minHeight={1000}>
        <Prose>
          This is how people solve puzzles. If you know a sequence that moves three pieces round and you need three others moved round, bring them to the same places, run the sequence, and undo the first step. You have conjugated. <LessonLink slug="the-cube-puzzle">The Cube Puzzle</LessonLink> runs on it.
        </Prose>
      </Part>

      <Part title="A Group in Pieces" intro="Every element is a dot, and every class is a disc. Conjugate by anything you like: the dots change places, but none ever leaves its disc." demo={<ClassEquation />} minHeight={900}>
        <Fact name="the size of a class">
          The number of conjugates of <em>x</em>, times the number of elements that commute with <em>x</em>, is the order of the group.
        </Fact>
        <Drawer title="Why groups of prime power order have a centre">
          <p>
            Two elements <em>g</em> and <em>k</em> carry <em>x</em> to the same place exactly when <em>gk</em><sup>−1</sup> commutes with <em>x</em>. So the places <em>x</em> can go to match the cosets of the subgroup that commutes with it, and there are as many of them as that subgroup has cosets. That is the theorem above.
          </p>
          <p>
            Now let the order be a power of a prime <em>p</em>. Each class has a size that divides it, so it is 1 or a multiple of <em>p</em>. Adding up,
          </p>
          <Formula>
            order = (classes of size 1) + (a multiple of <em>p</em>),
          </Formula>
          <p>and the number of classes of size one is itself a multiple of <em>p</em>. Since <em>e</em> is one of them, there are at least <em>p</em>, and every one lies in the centre.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Conjugate elements do the same thing in different places. Conjugate turns have the same angle.',
          'In the group of all permutations, a class is a list of cycle lengths.',
          'Classes cut a group into pieces, usually of unequal size, but each size divides the order of the group.',
          'An element forms a class by itself exactly when it commutes with everything.',
        ]}
      >
        <ModuleLink href="/representation-theory/character-tables">Character Tables</ModuleLink>, which have one column for each class, and <ModuleLink href="/combinatorics/partitions">Partitions</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
