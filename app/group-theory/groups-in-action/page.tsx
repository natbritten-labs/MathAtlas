import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NecklaceCounter } from '@/components/GroupTheory/Actions/NecklaceCounter';
import { PaintedSolid } from '@/components/GroupTheory/Actions/PaintedSolid';
import { SolidFromAPoint } from '@/components/GroupTheory/Actions/SolidFromAPoint';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function GroupsInActionPage() {
  return (
    <GroupTheoryPageLayout slug="groups-in-action">
      <Opening title="Groups in Action">
        A group earns its keep by moving something: beads, painted faces, points in space. Two questions can be asked of anything it moves. Where can this go, and which moves leave it alone? The answers are tied together so tightly that one gives you the other.
      </Opening>

      <Part title="One Point, Many Corners" intro="Drag the white point over the sphere. A group of turns copies it to every place it can reach, and the copies become the corners of a solid." demo={<SolidFromAPoint />} minHeight={1000}>
        <Fact kind="Definition">
          The <strong>orbit</strong> of a thing is the set of places the group can send it. Its <strong>stabiliser</strong> is the set of moves that leave it where it is.
        </Fact>
        <Prose>
          Away from the axes, the point has as many images as there are turns. On an axis it has fewer, and the corners merge. A football, a cuboctahedron and an icosahedron are all the orbit of one point, in different positions.
        </Prose>
      </Part>

      <Part title="Paint a Solid" intro="Tap faces to paint them. The second picture shows every way your painted solid can sit in the space it came from." demo={<PaintedSolid />} minHeight={900}>
        <Fact name="orbit and stabiliser">
          The size of the orbit times the size of the stabiliser is the order of the group.
        </Fact>
        <Drawer title="Why the two sizes multiply to the order">
          <p>
            Fix one painting <em>x</em>, and call its stabiliser <em>H</em>. Do a move <em>h</em> of <em>H</em> first and any move <em>g</em> after it. The first changes nothing, so <em>hg</em> sends <em>x</em> where <em>g</em> does.
          </p>
          <p>
            The other way round, if <em>g</em> and <em>k</em> send <em>x</em> to the same place, then <em>kg</em><sup>−1</sup> brings <em>x</em> back to itself, so it is some <em>h</em> in <em>H</em>, and <em>k</em> = <em>hg</em>.
          </p>
          <p>
            So the moves that send <em>x</em> to one particular place make up exactly one coset <em>Hg</em>. There is a coset for each place in the orbit, and every coset has the size of <em>H</em>. <LessonLink slug="subgroups-and-cosets">Subgroups and Cosets</LessonLink> shows the cosets themselves.
          </p>
        </Drawer>
      </Part>

      <Part title="How Many Necklaces?" intro="Tap beads to paint them. Two rings count as one if a move turns the first into the second. The small rings are the moves: beads of one colour there are carried into one another." demo={<NecklaceCounter />} minHeight={1300}>
        <Fact name="Burnside’s lemma">
          The number of orbits is the average, over all the moves in the group, of the number of things each move leaves unchanged.
        </Fact>
        <Drawer title="Why an average counts orbits">
          <p>
            Count the pairs made of a move <em>g</em> and a pattern <em>x</em> that <em>g</em> leaves unchanged. Going through the moves, there are as many pairs as the numbers in the small rings add up to.
          </p>
          <p>
            Now go through the patterns instead. Each <em>x</em> is in as many pairs as its stabiliser has moves, and that is the order of the group divided by the size of its orbit. An orbit with <em>k</em> patterns therefore gives <em>k</em> · (order ÷ <em>k</em>) pairs, which is the order, whatever <em>k</em> is. So
          </p>
          <Formula>
            (sum over the moves) = (number of orbits) × (order of the group).
          </Formula>
          <p>
            The lemma is named after William Burnside, whose book of 1897 made it known, but it is not Burnside’s. Georg Frobenius had published it ten years earlier, and Augustin-Louis Cauchy knew a case of it in 1845.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'The orbit of a thing is everywhere it can be sent. Its stabiliser is the moves that leave it alone.',
          'Orbit times stabiliser is the order of the group: more symmetry means fewer views.',
          'The number of different patterns is the average number that a move leaves unchanged.',
        ]}
      >
        <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> and <ModuleLink href="/symmetry">Symmetry</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
