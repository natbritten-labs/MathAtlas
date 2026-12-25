import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { AbelianComparison } from '@/components/GroupTheory/Tables/AbelianComparison';
import { CayleyTableBuilder } from '@/components/GroupTheory/Tables/CayleyTableBuilder';
import { TableColoring } from '@/components/GroupTheory/Tables/TableColoring';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function MultiplicationTablesPage() {
  return (
    <GroupTheoryPageLayout slug="multiplication-tables">
      <Opening title="Multiplication Tables">
        Write every product of a small group in a square and you have the whole of it on one page. The square is never a jumble. It obeys strict rules, and its patterns show what the group is made of.
      </Opening>

      <Part title="A Table Fills Itself In" intro="The row gives the first letter and the column the second. Put a letter in any open box and watch how many others are settled by it." demo={<CayleyTableBuilder />} minHeight={860}>
        <Fact kind="Fact" name="every row is a rearrangement">
          In a group table each element appears exactly once in every row and once in every column. If <em>ax</em> = <em>ay</em>, undo the <em>a</em> on both sides and <em>x</em> = <em>y</em>.
        </Fact>
        <Prose>
          With five or seven letters there is one group, however you fill it in. With six there are two, and with eight there are five. The other tables are the same groups with the letters renamed. Two groups that differ only in their names are called <strong>isomorphic</strong>, and from here on they count as one.
        </Prose>
      </Part>

      <Part title="Rearranged Until It Shows" intro="Move whole rows and columns about and the group does not change. Gather them by a subgroup, and blocks may appear." demo={<TableColoring />} minHeight={960}>
        <Prose>
          Each colour is a <strong>coset</strong>, a copy of the subgroup shifted by one element. In S<sub>4</sub> the subgroup Z<sub>2</sub> × Z<sub>2</sub> comes in two sorts. One gives clean blocks and the other stripes. <LessonLink slug="products-and-quotients">Products and Quotients</LessonLink> is about that
          difference.
        </Prose>
      </Part>

      <Part title="How Often Does Order Matter?" intro="In the first picture a square is lit when its row and column commute. In the second, each dot is a group. Tap one to look at it." demo={<AbelianComparison />} minHeight={960}>
        <Fact name="the five eighths bound">
          If more than 5/8 of the pairs of elements in a finite group commute, then all of them do.
        </Fact>
        <Drawer title="Why there is a gap">
          <p>
            Let <em>Z</em> be the <strong>centre</strong>, the elements that commute with everything. If the group is not abelian, <em>Z</em> is at most a quarter of it. A group in which the centre were a half or a third of everything would have to be abelian after all, because one element and the centre
            would generate it.
          </p>
          <p>
            An element outside the centre commutes with at most half of the group, since the elements that do commute with it form a subgroup that is not everything. So the share of commuting pairs is at most
          </p>
          <Formula>
            ¼ × 1 + ¾ × ½ = ⅝.
          </Formula>
          <p>
            The symmetries of a square reach the bound, and so do the quaternions. The share always equals the number of conjugacy classes divided by the order of the group, a fact noted by Paul Erdős and Pál Turán in the 1960s.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A table holds everything there is to know about a finite group.',
          'Each row and each column contains every element once.',
          'Rows and columns can be reordered freely. The right order brings out subgroups and cosets.',
          'A group either is abelian or has at most five eighths of its pairs commuting.',
        ]}
      >
        <LessonLink slug="conjugacy">Conjugacy</LessonLink> for the classes behind that share, and <ModuleLink href="/representation-theory/character-tables">Character Tables</ModuleLink> for a much smaller square that says nearly as much.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
