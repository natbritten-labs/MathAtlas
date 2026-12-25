import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { MirrorTriangles } from '@/components/GroupTheory/Rules/MirrorTriangles';
import { RulesToGroup } from '@/components/GroupTheory/Rules/RulesToGroup';
import { SurfaceLoops } from '@/components/GroupTheory/Rules/SurfaceLoops';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function GroupsFromRulesPage() {
  return (
    <GroupTheoryPageLayout slug="groups-from-rules">
      <Opening title="Groups from Rules">
        A few letters and a few equations are enough to make a group. Say that <em>a</em> done four times is nothing, that <em>b</em> done twice is nothing, and how the two get along, and the whole multiplication table is already decided. Finding out what you have decided can be easy, hard, or impossible.
      </Opening>

      <Part title="Three Rules Make a Cube" intro="Write rules that must equal the identity. The diagram draws every arrow they need, and joins up dots that turn out to be the same." demo={<RulesToGroup />} minHeight={1000}>
        <Fact kind="Definition">
          A <strong>presentation</strong> gives generators and rules. The group it describes is the largest one in which the generators obey those rules.
        </Fact>
        <Prose>
          The method is coset enumeration, published by John Todd and Harold Coxeter in 1936 and one of the first pieces of group theory to be given to a computer. If the group is finite, it always finishes in the end, but there is no telling how long that will take. Try the rules called A trick: two innocent equations that collapse everything.
        </Prose>
      </Part>

      <Part title="A Loop on a Surface with Two Holes" intro="Each letter crosses the side of that colour into the next octagon. A word equals the identity exactly when its path comes home. Dehn found a way to tell by looking at the word alone." demo={<SurfaceLoops />} minHeight={1000}>
        <Fact name="Dehn, 1912">
          In the group of the surface with two holes, a word that is not empty, has no letter beside its own inverse, and equals the identity must contain more than half of the rule <em>aba</em><sup>−1</sup><em>b</em><sup>−1</sup><em>cdc</em><sup>−1</sup><em>d</em><sup>−1</sup>, read round in either direction from any starting place.
        </Fact>
        <Drawer title="Where the octagons come from">
          <p>
            Cut a surface with two holes along four loops <em>a</em>, <em>b</em>, <em>c</em> and <em>d</em> that share one point. It opens out into an octagon whose sides are glued in pairs, and the word round its boundary is the rule.
          </p>
          <p>
            Now unroll the surface, so that crossing a side leads to a new copy of the octagon instead of back into the old one. All eight corners of the octagon are the same point of the surface, so eight octagons meet at every corner. Each must have an angle of 45° there. The corners of a flat regular octagon are 135°, but in the hyperbolic plane an octagon of the right size has 45° corners.
          </p>
          <p>
            Going round a corner spells the rule. Pulling a path across a corner exchanges one part of the rule for the rest of it, and doing that only when the path gets shorter is Dehn’s whole method.
          </p>
        </Drawer>
        <Prose>
          Dehn asked in the same years whether every group given by rules has a method like this. The answer is no. Pyotr Novikov proved in 1955, and William Boone independently a few years later, that there are finite lists of rules for which no procedure can decide which words equal the identity.
        </Prose>
      </Part>

      <Part title="Three Mirrors" intro="Stand three mirrors in a triangle. Choose the angles, and the reflections fill a sphere, a plane, or the hyperbolic plane. Drag the white dot to change the pattern." demo={<MirrorTriangles />} minHeight={1000}>
        <Fact name="the three spaces">
          Mirrors at angles 180°/<em>p</em>, 180°/<em>q</em> and 180°/<em>r</em> generate a finite group exactly when 1/<em>p</em> + 1/<em>q</em> + 1/<em>r</em> is more than 1.
        </Fact>
        <Prose>
          The only rules needed are that each reflection undoes itself and that two mirrors at an angle of 180°/<em>p</em> make a turn that comes round after <em>p</em> times. Put (<em>p</em>, <em>q</em>, <em>r</em>) = (2, 3, 4) into the first demo as three generators, and out come the 48 symmetries of a cube. <LessonLink slug="cayley-diagrams">Cayley Diagrams</LessonLink> shows more infinite groups and how fast they grow.
        </Prose>
      </Part>

      <Closing
        points={[
          'Generators and rules decide a group completely, even when nobody has yet worked out which group it is.',
          'Coset enumeration draws a finite group from its rules. On an infinite one it never finishes.',
          'Some groups have a simple test for which words are the identity. Others have none at all.',
          'Three reflections give a finite group, a flat pattern or a hyperbolic one, depending on the angles.',
        ]}
      >
        <ModuleLink href="/topology/fundamental-group">The Fundamental Group</ModuleLink>, <ModuleLink href="/hyperbolic-geometry/hyperbolic-groups">Hyperbolic Groups</ModuleLink> and <ModuleLink href="/knot-theory/the-knot-group">The Knot Group</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
