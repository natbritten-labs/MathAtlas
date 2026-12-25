import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DirectProductBuilder } from '@/components/GroupTheory/Quotients/DirectProductBuilder';
import { NormalVsNonNormal } from '@/components/GroupTheory/Quotients/NormalVsNonNormal';
import { QuotientCollapse } from '@/components/GroupTheory/Quotients/QuotientCollapse';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function ProductsAndQuotientsPage() {
  return (
    <GroupTheoryPageLayout slug="products-and-quotients">
      <Opening title="Products and Quotients">
        Groups can be multiplied to make larger ones, and some can be divided to make smaller ones. Division asks more of the subgroup you divide by, and when it goes wrong you can point to the two products that disagree.
      </Opening>

      <Part title="Two Circles Make a Torus" intro="Each ring is a copy of one cyclic group, and the rings stand in a circle for the other. Turn on a twist and the steps along each ring change length." demo={<DirectProductBuilder />} minHeight={900}>
        <Prose>
          With no twist, the two parts ignore each other. With one, moving along <em>b</em> changes what <em>a</em> means. Twisting by −1 with two rings gives the symmetries of a polygon. Seven dots, three rings and a twist of 2 give the smallest group of odd order that is not abelian.
        </Prose>
        <Fact kind="Definition">
          In the <strong>direct product</strong> <em>G</em> × <em>H</em> the elements are pairs (<em>g</em>, <em>h</em>), multiplied in each place separately. In a <strong>semidirect product</strong> the second part acts on the first as it goes past.
        </Fact>
      </Part>

      <Part title="The Quotient Machine" intro="Drag sideways on the table, or use the slider. The members of each coset slide together in both pictures at once." demo={<QuotientCollapse />} minHeight={1200}>
        <Fact name="when a quotient exists">
          The cosets of <em>N</em> multiply like the elements of a group exactly when <em>gN</em> = <em>Ng</em> for every <em>g</em>. Such a subgroup is called <strong>normal</strong>, and the group of cosets is written <em>G</em>/<em>N</em>.
        </Fact>
        <Drawer title="Why normal is exactly enough">
          <p>
            Suppose <em>gN</em> = <em>Ng</em> always. Then (<em>aN</em>)(<em>bN</em>) = <em>a</em>(<em>Nb</em>)<em>N</em> = <em>a</em>(<em>bN</em>)<em>N</em> = <em>abN</em>, one coset, whichever members were chosen.
          </p>
          <p>
            Suppose instead that products of cosets never disagree. Take any <em>n</em> in <em>N</em> and any <em>g</em>. Both <em>e</em> and <em>n</em> are in the coset <em>N</em>, so <em>eg</em> and <em>ng</em> must be in the same coset. That says <em>ng</em> lies in <em>gN</em>, for every <em>n</em>, so <em>Ng</em> is contained in{' '}
            <em>gN</em>. They have the same size, so they are equal.
          </p>
        </Drawer>
      </Part>

      <Part title="Where Do the Products Land?" intro="Take one coset A and one coset B and multiply every member of the first by every member of the second. Tap cosets to change A and B." demo={<NormalVsNonNormal />} minHeight={960}>
        <Prose>
          Clocks are quotients. The whole numbers under addition are a group, the multiples of twelve are a normal subgroup, and the cosets are the hours. Nobody minds that 9 and 21 are the same hour, because sums never depend on which one you meant.
        </Prose>
        <Prose>
          Dividing by a normal subgroup forgets something about the group and keeps the rest. <LessonLink slug="building-blocks">Building Blocks</LessonLink> does it over and over until nothing is left to forget.
        </Prose>
      </Part>

      <Closing
        points={[
          'A direct product runs two groups side by side. A semidirect product lets one of them act on the other.',
          'A subgroup is normal when its left and right cosets agree.',
          'The cosets of a normal subgroup form a group, the quotient. For any other subgroup, some product of cosets has more than one answer.',
          'Every subgroup of an abelian group is normal, and so is every subgroup that has only two cosets.',
        ]}
      >
        <ModuleLink href="/rings-and-fields/quotient-rings">Quotient Rings</ModuleLink>, <ModuleLink href="/topology/gluing-and-quotients">Gluing and Quotients</ModuleLink> and <ModuleLink href="/number-theory/modular-arithmetic">Modular Arithmetic</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
