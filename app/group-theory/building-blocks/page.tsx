import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClassSums } from '@/components/GroupTheory/Blocks/ClassSums';
import { CommutatorSeries } from '@/components/GroupTheory/Blocks/CommutatorSeries';
import { TakeApart } from '@/components/GroupTheory/Blocks/TakeApart';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function BuildingBlocksPage() {
  return (
    <GroupTheoryPageLayout slug="building-blocks">
      <Opening title="Building Blocks">
        A whole number breaks into primes in only one way. Finite groups break up too, and the pieces are called simple groups. You may start wherever you like and take any route, and at the end the same pieces are on the table.
      </Opening>

      <Part title="Take a Group Apart" intro="Each line goes from a group to a largest normal subgroup of it, and its colour is the piece that comes off. Tap a subgroup to go down through it instead." demo={<TakeApart />} minHeight={950}>
        <Fact name="Jordan and Hölder">
          All the routes from a finite group down to the identity give the same simple pieces, the same number of times each, though perhaps in a different order.
        </Fact>
        <Prose>
          The pieces do not tell you the group. Five different groups have order eight, and every one of them breaks into three copies of <em>Z</em><sub>2</sub>. How the pieces are joined matters as much as what they are. Camille Jordan proved that the orders of the pieces agree, around 1870, and Otto Hölder that the pieces themselves do, in 1889.
        </Prose>
      </Part>

      <Part title="Five Numbers That Cannot Be Combined" intro="A normal subgroup is made of whole conjugacy classes, and its size divides the order. Put classes together and see which totals are allowed." demo={<ClassSums />} minHeight={950}>
        <Fact name="the turns of an icosahedron">
          <em>A</em><sub>5</sub> has classes of 1, 12, 12, 15 and 20 elements. No sum of them that includes the 1 divides 60, apart from 1 and 60. So <em>A</em><sub>5</sub> is simple.
        </Fact>
        <Prose>
          It is the smallest simple group that is not cyclic. The finite simple groups are the cyclic groups of prime order, the alternating groups from <em>A</em><sub>5</sub> on, sixteen families of matrix groups known as the groups of Lie type, and 26 exceptions called sporadic. (The Tits group belongs to one of the families only just, and some lists count it as a 27th exception.) The proof that nothing is missing fills tens of thousands of pages by about a hundred authors. It was announced around 1983, and the last serious gap was closed by Michael Aschbacher and Stephen Smith in 2004. The full story is in <ModuleLink href="/simple-groups/the-proof">Simple Groups</ModuleLink>.
        </Prose>
      </Part>

      <Part title="Groups That Dissolve" intro="Take the commutators of all pairs of elements, and keep the subgroup they make. Then do it again. The table shows every commutator, coloured by how deep it lies." demo={<CommutatorSeries />} minHeight={950}>
        <Fact kind="Definition">
          A group is <strong>solvable</strong> if taking commutators again and again brings it down to the identity. For a finite group this means that all its simple pieces are cyclic.
        </Fact>
        <Drawer title="Why the word is solvable">
          <p>
            Évariste Galois attached a group to every polynomial equation: the ways of shuffling its solutions that no equation with rational coefficients can detect. He showed that the solutions can be written with +, −, ×, ÷ and roots exactly when that group is solvable.
          </p>
          <p>
            All the permutations of two, three or four things make solvable groups, and there are formulas for equations of degree two, three and four. The group of all permutations of five things is not solvable, because <em>A</em><sub>5</sub> inside it never shrinks. There are equations of degree five with exactly that group, and so there can be no such formula for all of them.
          </p>
        </Drawer>
        <Prose>
          <ModuleLink href="/galois-theory/solvability">Solvability</ModuleLink> follows the equations. Walter Feit and John Thompson proved in 1963 that every group of odd order is solvable, in a paper of 255 pages. <LessonLink slug="sylow-theorems">Sylow Theorems</LessonLink> crosses out many orders with much less work.
        </Prose>
      </Part>

      <Closing
        points={[
          'Every finite group breaks into simple pieces, and the pieces do not depend on the route.',
          'Different groups can have the same pieces.',
          'A normal subgroup is a union of classes, and that is enough to prove that the icosahedron’s group is simple.',
          'A solvable group shrinks to nothing under commutators. All permutations of five things do not.',
        ]}
      >
        <ModuleLink href="/simple-groups/what-are-simple-groups">What Are Simple Groups?</ModuleLink> and <ModuleLink href="/galois-theory/solvability">Solvability</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
