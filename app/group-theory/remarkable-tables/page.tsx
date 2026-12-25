import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { LargerGroupsShowcase } from '@/components/GroupTheory/Remarkable/LargerGroupsShowcase';
import { Order8Gallery } from '@/components/GroupTheory/Remarkable/Order8Gallery';
import { QuaternionTable } from '@/components/GroupTheory/Remarkable/QuaternionTable';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function RemarkableTablesPage() {
  return (
    <GroupTheoryPageLayout slug="remarkable-tables">
      <Opening title="Remarkable Tables">
        Some tables deserve a longer look: one that a belt can feel and a box cannot, a set of five that are easy to confuse, and some so large that they are best looked at as pictures.
      </Opening>

      <Part title="The Box on Two Ribbons" intro="The box starts with one full turn in its ribbons. Drag to look round it. Turn it, then shake the ribbons out while the box stays where it is." demo={<QuaternionTable />} minHeight={900}>
        <Fact kind="Definition">
          The <strong>quaternion group</strong> Q<sub>8</sub> has the elements 1, −1, <em>i</em>, −<em>i</em>, <em>j</em>, −<em>j</em>, <em>k</em> and −<em>k</em>, with <em>i</em><sup>2</sup> = <em>j</em><sup>2</sup> = <em>k</em><sup>2</sup> = −1, <em>ij</em> = <em>k</em> and <em>ji</em> = −<em>k</em>.
        </Fact>
        <Prose>
          Seen by itself, the box has only four positions here, and its table is the small one of Z<sub>2</sub> × Z<sub>2</sub>. The ribbons tell each position in two versions, a full turn apart. Two full turns come undone and one does not. Electrons behave like the ribbons: a full turn changes the sign
          of their wave function.
        </Prose>
        <Drawer title="What the shaking does">
          <p>
            Each point along a ribbon has been turned by some amount, from nothing at the wall to the whole turn at the box. That makes a path in the space of all turns. Shaking may bend the path but not move its ends. In that space a path which goes once round a full turn cannot be drawn together, while one that goes
            round twice can.
          </p>
          <p>
            Here the paths are kept as unit quaternions, which are points on a sphere in four dimensions, and shaking pulls each path tight. The demonstration is known as the belt trick or the plate trick, and is usually credited to Paul Dirac.
          </p>
        </Drawer>
      </Part>

      <Part title="Telling Groups Apart" intro="There are five groups of order eight. Choose questions and the groups that answer alike are piled together. Then try order 16 or 32." demo={<Order8Gallery />} minHeight={960}>
        <Prose>
          The symmetries of a square and the quaternion group have the same classes, the same centre and the same number of squares. They differ in the orders of their elements: a square has five symmetries of order two, and the quaternions have only one. At order 16 even the orders stop being enough.
        </Prose>
      </Part>

      <Part title="Tables as Pictures" intro="Every square is one product. Move the lens over it, change what the squares show, and change the order in which the elements are listed." demo={<LargerGroupsShowcase />} minHeight={900}>
        <Prose>
          The largest table here belongs to a group of order 168, the second smallest of the simple groups that are not cyclic. <LessonLink slug="building-blocks">Building Blocks</LessonLink> explains why it cannot be taken apart.
        </Prose>
      </Part>

      <Closing
        points={[
          'The quaternion group is a double version of the half-turns of a box. A ribbon can feel the difference.',
          'There are five groups of order eight: three abelian, the symmetries of a square, and the quaternions.',
          'Two groups are different if they answer any question about structure differently. Agreeing on many questions proves nothing.',
          'Large tables show subgroups as blocks within blocks when their elements are listed well.',
        ]}
      >
        <ModuleLink href="/lie-groups/su2-quaternions">SU(2) and Quaternions</ModuleLink>, <ModuleLink href="/quantum-mechanics/spin">Spin</ModuleLink> and <ModuleLink href="/topology/fundamental-group">The Fundamental Group</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
