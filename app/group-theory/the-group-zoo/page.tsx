import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { GroupFamilyGallery } from '@/components/GroupTheory/Zoo/GroupFamilyGallery';
import { GroupPropertiesCalculator } from '@/components/GroupTheory/Zoo/GroupPropertiesCalculator';
import { SmallGroupsAtlas } from '@/components/GroupTheory/Zoo/SmallGroupsAtlas';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function TheGroupZooPage() {
  return (
    <GroupTheoryPageLayout slug="the-group-zoo">
      <Opening title="The Group Zoo">
        How many groups are there with exactly sixteen elements? The answer is fourteen, and here they all are. For some orders there is just one group. For others there are billions, and nobody can predict the number from the order alone.
      </Opening>

      <Part title="All the Groups of an Order" intro="Slide to any order up to 63. Every group of that order is built from scratch and drawn. Dots of one colour have the same order." demo={<SmallGroupsAtlas />} minHeight={1300}>
        <Prose>
          In a name, × puts two groups side by side with nothing between them. The sign ⋊ means that the second part twists the first, and · means that the two are joined in a way that cannot be pulled apart. Those last two signs do not say everything, which is why a name can appear twice.
        </Prose>
        <Drawer title="How the groups are found">
          <p>
            Every group of an order up to 63, except the group of turns of the icosahedron, has a normal subgroup whose index is a prime <em>p</em>. So each one can be built from a group <em>N</em> that is <em>p</em> times smaller, by adding one more element <em>t</em>.
          </p>
          <p>
            Two choices settle the result: how <em>t</em> rearranges <em>N</em>, and which element of <em>N</em> the power <em>t<sup>p</sup></em> is. We try every pair of choices that fits together, for every <em>N</em>, and then throw out repeats by searching for an exact matching between any two that look alike.
          </p>
        </Drawer>
      </Part>

      <Part title="How Many of Each Order?" intro="Drag across the chart. Each step up the scale is ten times as many groups." demo={<GroupFamilyGallery />} minHeight={900}>
        <Prose>
          The peaks are the powers of 2. Almost all the groups that have ever been counted have order 1024, and mathematicians suspect that in the long run almost every finite group has a power of 2 for its order. Nobody has proved it.
        </Prose>
      </Part>

      <Part title="A Report on Any Group" intro="Type a name, a product such as D_5 × Z_3, or some permutations, and get its vital statistics. Tap a bar to light the elements of that order." demo={<GroupPropertiesCalculator />} minHeight={1000}>
        <Fact name="the 5/8 bound">
          If a finite group is not abelian, then two elements chosen at random commute with probability at most 5/8.
        </Fact>
        <Prose>
          The quaternion group reaches 5/8 exactly. So a group is either perfectly abelian or it falls well short: there is nothing in between. <LessonLink slug="conjugacy">Conjugacy</LessonLink> explains the classes, and <LessonLink slug="building-blocks">Building Blocks</LessonLink> the words simple and solvable.
        </Prose>
      </Part>

      <Closing
        points={[
          'The number of groups of an order depends on its prime factors far more than on its size.',
          'If the order is prime there is one group, and if it is the square of a prime there are two.',
          'Powers of 2 have by far the most groups.',
          'Counts of classes, subgroups and orders of elements tell groups apart quickly, though not always.',
        ]}
      >
        <ModuleLink href="/simple-groups">Simple Groups</ModuleLink> and <ModuleLink href="/representation-theory/character-tables">Character Tables</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
