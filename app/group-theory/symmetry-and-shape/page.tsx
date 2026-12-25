import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';
import { DihedralGenerator } from '@/components/GroupTheory/Symmetry/DihedralGenerator';
import { SymmetryComposition } from '@/components/GroupTheory/Symmetry/SymmetryComposition';
import { SymmetryExplorer } from '@/components/GroupTheory/Symmetry/SymmetryExplorer';

export default function SymmetryAndShapePage() {
  return (
    <GroupTheoryPageLayout slug="symmetry-and-shape">
      <Opening title="Symmetry and Shape">
        Look away while someone turns a cube. If it fills the same space as before, you cannot tell that they touched it, unless the faces are numbered. A symmetry is a move like that: something you can do to a thing that leaves it looking as it did. The moves are worth studying even
        after the cube has been put away.
      </Opening>

      <Part title="Turn It Until It Fits" intro="Drag the solid and let go when it fills its outline. Then do it again, a different way. How many positions can you find?" demo={<SymmetryExplorer />} minHeight={860}>
        <Prose>
          Each position is one symmetry, described by the turn that reaches it from the start. Leaving the solid alone counts as a symmetry too. Two turns in a row, about any two axes, always come to a single turn about some third axis, and that is not obvious until you have
          tried it.
        </Prose>
        <Fact kind="Counting turns">
          A solid can be set down with any of its <em>F</em> faces to the front, and then spun to any of the <em>k</em> positions that fit that face. So a cube has 6 × 4 = 24 turns, a tetrahedron 4 × 3 = 12, and a dodecahedron 12 × 5 = 60.
        </Fact>
        <Drawer title="Why two turns make one turn">
          <p>
            Leonhard Euler proved in 1775 that however a ball is moved about its centre, some line through the centre ends where it began. A move of a solid about a fixed point is therefore always a turn about an axis, and it does not matter whether it was carried out as one turn or as
            forty.
          </p>
          <p>
            In numbers, a turn is a 3 × 3 matrix that keeps lengths and does not swap left with right. For such a matrix 1 is always an eigenvalue, and the direction it belongs to is the axis. The demo finds the axis that way from the matrix of the position you reached.
          </p>
        </Drawer>
      </Part>

      <Part title="Two Mirrors" intro="Scribble anywhere on the picture. Then drag the ends of the blue and yellow mirrors and count the copies." demo={<DihedralGenerator />} minHeight={820}>
        <Prose>
          Reflect in one mirror and then in the other, and the result is not a reflection but a turn, by twice the angle between them. Two reflections, repeated in every order, make all of the copies you see. That is a first example of <em>generating</em> a group: everything grows out of
          a few moves done over and over.
        </Prose>
        <Fact kind="Definition">
          The <strong>dihedral group</strong> D<sub>n</sub> is the set of 2<em>n</em> symmetries of a regular polygon with <em>n</em> sides: <em>n</em> turns and <em>n</em> reflections. Two mirrors at an angle of 180°⁄<em>n</em> generate it.
        </Fact>
        <Prose>
          Some books write D<sub>2n</sub> for the same group, naming it by its size. What happens with mirrors that do not all pass through one point is the subject of <ModuleLink href="/symmetry/kaleidoscopes">Kaleidoscopes</ModuleLink>, and of the three-mirror demo in{' '}
          <LessonLink slug="groups-from-rules">Groups from Rules</LessonLink>.
        </Prose>
      </Part>

      <Part title="Does the Order Matter?" intro="Give the two cards a list of moves. The second does your list backwards. Can you find a list that is not the same both ways, and still leaves the cards alike?" demo={<SymmetryComposition />} minHeight={620}>
        <Prose>
          Socks then shoes is not shoes then socks. Turning a card and then flipping it over is not the same as flipping it and then turning it, because after the flip a left turn looks like a right turn from behind.
        </Prose>
        <Fact kind="Convention">
          In this module a product is read from left to right: <strong>ab</strong> means <strong>do a, then do b</strong>.
        </Fact>
        <Drawer title="The other convention">
          <p>
            Many books read products from right to left, so that ab means b first. They do it because they write a function to the left of what it acts on: in f(g(x)), g acts first. Both habits are common and neither is wrong, but mixing them makes nonsense, so check which one a book uses
            before comparing a formula with it.
          </p>
          <p>
            Reading left to right suits this module because the same string of letters can then be a list of instructions, a path through a diagram, and a sequence of turns of a puzzle, each read in the order it happens. With this choice, a flip and a turn satisfy sr = r<sup>−1</sup>s:
            flipping and then turning left is the same as turning right and then flipping.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A symmetry is a move that leaves a thing looking the same. Doing nothing is one of them.',
          'Two symmetries, one after the other, always make another.',
          'A few moves, repeated, can generate all the rest.',
          'The order in which two moves are done usually matters.',
        ]}
      >
        <ModuleLink href="/symmetry/wallpaper-groups">Wallpaper Groups</ModuleLink> for patterns that repeat for ever, and <ModuleLink href="/lie-groups/so3-rotations">Rotations in Space</ModuleLink> for all the turns of a ball at once.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
