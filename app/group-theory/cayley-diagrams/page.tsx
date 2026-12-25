import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CayleyDiagramBuilder } from '@/components/GroupTheory/Cayley/CayleyDiagramBuilder';
import { CayleyDiagramExplorer } from '@/components/GroupTheory/Cayley/CayleyDiagramExplorer';
import { PathTracer } from '@/components/GroupTheory/Cayley/PathTracer';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function CayleyDiagramsPage() {
  return (
    <GroupTheoryPageLayout slug="cayley-diagrams">
      <Opening title="Cayley Diagrams">
        Draw a dot for every element of a group. Pick a few moves, and from every dot draw an arrow to where each move takes you. The whole group is now a map, and you can get to know it by looking, or by walking about in it.
      </Opening>

      <Part title="Choose the Moves" intro="Tap a dot to make that element a generator, or tap it again to drop it. Drag a dot to pull the diagram about, and drag the background to turn it." demo={<CayleyDiagramBuilder />} minHeight={960}>
        <Fact kind="Definition">
          The <strong>Cayley diagram</strong> of a group with a chosen set of generators has a dot for each element <em>g</em> and, for each generator <em>s</em>, an arrow from <em>g</em> to <em>gs</em>. The generators generate the group exactly when the diagram is in one piece.
        </Fact>
        <Prose>
          The same group looks different with different generators. S<sub>4</sub> can be a solid with squares and hexagons or a tangle, and both are true pictures of it. What no choice can change is that every dot has the same view: stand on any one of them and the map around you is identical.
        </Prose>
      </Part>

      <Part title="Spell a Path" intro="A word in the generators is a list of directions. Walk it, and see where it leads." demo={<PathTracer />} minHeight={860}>
        <Prose>
          Because the view is the same from every dot, a word that brings you home from one place brings you home from everywhere. A group is known completely once you know which words do that. <LessonLink slug="groups-from-rules">Groups from Rules</LessonLink> turns this round, and starts from the words.
        </Prose>
      </Part>

      <Part title="Diagrams That Never End" intro="An infinite group has a map with no edge. Start at the white dot and let it grow. Tap any dot to see the way back." demo={<CayleyDiagramExplorer />} minHeight={1120}>
        <Prose>
          The curves count how much of a group lies within a given distance. In the grid the count goes up like the square of the distance, and in the Heisenberg group like its fourth power, although each has only two generators. In the others it multiplies at every step, so the outermost layer is always a
          good part of the whole.
        </Prose>
        <Drawer title="What growth knows about a group">
          <p>
            Changing the generators changes the counts but not the kind of growth. In 1981 Mikhail Gromov proved that a group whose growth is bounded by some power of the distance must contain a nilpotent subgroup of finite index, which roughly means that it is close to being a Heisenberg group or a grid. A
            purely geometric fact about the map pins down the algebra.
          </p>
          <p>
            John Milnor asked in 1968 whether anything lies between powers and exponentials. Rostislav Grigorchuk found a group that does, and showed in the early 1980s that it grows faster than every power and slower than every exponential.
          </p>
          <p>The discs are maps of the hyperbolic plane, in which every tile is the same size. They only look smaller near the rim, where the map has to squeeze an endless amount of room into a small space.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Dots are elements and arrows are multiplication on the right by a generator.',
          'The diagram is in one piece exactly when the chosen elements generate the group. Otherwise the pieces are identical.',
          'A closed walk is a relation, and it closes from every starting point.',
          'Infinite groups have a geometry of their own: flat, tree-like or hyperbolic.',
        ]}
      >
        <ModuleLink href="/hyperbolic-geometry/hyperbolic-groups">Hyperbolic Groups</ModuleLink>, <ModuleLink href="/topology/fundamental-group">The Fundamental Group</ModuleLink> for loops on surfaces, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
