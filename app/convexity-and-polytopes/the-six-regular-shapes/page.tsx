import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { RoundAnEdgeDemo } from '@/components/ConvexityAndPolytopes/SixShapes/RoundAnEdgeDemo';
import { ShellsDemo } from '@/components/ConvexityAndPolytopes/SixShapes/ShellsDemo';
import { SixShapesDemo } from '@/components/ConvexityAndPolytopes/SixShapes/SixShapesDemo';

export const metadata: Metadata = {
  title: 'The Six Regular Shapes | Convexity and Polytopes | MathAtlas',
  description:
    'Turn the 5-cell, tesseract, 16-cell, 24-cell, 120-cell and 600-cell in all six planes, slice them with our space, and see why there are exactly six.',
};

export default function TheSixRegularShapesPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="the-six-regular-shapes">
      <PageHeader title="The Six Regular Shapes" theme="rose">
        <p>In space there are five perfectly regular solids. In four dimensions there are six such shapes, and one of them has no relative anywhere else. Here they all are, worked out from their symmetry, for you to pick up.</p>
      </PageHeader>

      <DemoSection title="The Fourth Dimension in Your Hands" try="Drag to turn the shape through the fourth dimension. Pick the 120-cell, then take one slice and move it." demo={<SixShapesDemo />} minHeight={1300}>
        <Prose>
          In our space, a turn goes round a line. That is an accident of having three dimensions. What really turns is a flat plane: two directions swing into each other, and the others stay as they are. Out of four directions you can choose two in six ways, so there are six planes to turn in. The buttons <em>xy</em>, <em>xz</em> and <em>yz</em> are the turns you know. The other three mix in the fourth direction, <em>w</em>, and there the shape seems to turn itself inside out.
        </Prose>
        <Prose>
          It does no such thing. It is as stiff as a cube all the time. When a wire cube turns, its shadow on the wall also has faces that shrink, cross over and grow, and nobody thinks that the cube has changed.
        </Prose>
        <Prose>
          Ludwig Schläfli, a Swiss schoolteacher and later professor, found all six before 1853. Hardly anyone would print his work, and most of it came out in 1901, after his death. By then others had found the six again.
        </Prose>
        <DeepDive title="How the 600-cell is built here" accentColor="rose">
          <p>Its 120 corners can be written down with nothing worse than the golden ratio <em>φ</em> = (1 + √5)/2. Take the 16 points (±½, ±½, ±½, ±½), the 8 points like (±1, 0, 0, 0), and the 96 points that come from (±<em>φ</em>/2, ±½, ±1/(2<em>φ</em>), 0) by an even number of swaps. All lie at distance 1 from the middle.</p>
          <p>The program then wraps them as in <Link href="/convexity-and-polytopes/shrink-wrapping" className={LINK}>Shrink-Wrap</Link>, only one dimension higher, and finds 600 tetrahedra without being told. A corner in the middle of each gives the 120-cell. The tests of this module check the counts, that all edges are equally long, and that V − E + F − C = 0 for all six.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Why Six?" try="Close the gap for five tetrahedra. Then put three, four and five of each solid round the edge." demo={<RoundAnEdgeDemo />} minHeight={1000}>
        <Prose>
          Build a regular shape of four dimensions from regular solids, face to face. Round every edge there must be the same number of them, at least three. Together they must leave a gap, because the gap is what lets them lean into the fourth dimension and close up. So the angle of the solid decides everything, and there are only a few cases to try.
        </Prose>
        <TheoremProof kind="Theorem" name="Schläfli" accent="rose" statement="There are exactly six convex regular shapes in four dimensions.">
            <p>A regular solid whose faces have <em>p</em> sides, with <em>q</em> of them at each corner, has the angle 2 arcsin(cos(π/<em>q</em>) / sin(π/<em>p</em>)) between neighbouring faces. That is about 70.5° for the tetrahedron, 90° for the cube, 109.5° for the octahedron, 116.6° for the dodecahedron and 138.2° for the icosahedron.</p>
            <p>If <em>r</em> ≥ 3 of them go round each edge, <em>r</em> times the angle must be less than 360°. For the tetrahedron <em>r</em> can be 3, 4 or 5. For the cube 4 is already too many, and for the octahedron and the dodecahedron only 3 will do. Three icosahedra need more than 414°, which is too much. That leaves six cases.</p>
            <p>Each case gives at most one shape, because once the solids round one edge are in place there is only one way to go on. And each does give one: the six are constructed above from coordinates.</p>
        </TheoremProof>
        <Prose>
          In five dimensions and more, the same argument leaves only three: the relatives of the tetrahedron, the cube and the octahedron. So no dimension above three has more of them than four has, and the 24-cell is the only one of its shapes with no counterpart above or below.
        </Prose>
      </DemoSection>

      <DemoSection title="One Shell at a Time" try="Put on all nine shells of the 120-cell. Then compare the 600-cell." demo={<ShellsDemo />} minHeight={1000}>
        <Prose>
          How do 120 dodecahedra fit together with no gap and no overlap? Start with one. Put twelve more on its twelve faces. In our space they would leave thin cracks between them, but in the fourth dimension they lean together and the cracks close. Go on, and after the middle the shells grow smaller again, until one last dodecahedron closes the shape on the far side.
        </Prose>
        <Prose>
          The 120-cell has a famous cousin. Glue the opposite faces of a single dodecahedron with a twist of a tenth of a turn, and you get a closed space that a 120-cell covers exactly, cell upon cell. The <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> module tells what that space did to Poincaré’s first guess.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A turn happens in a plane, and four dimensions have six planes to turn in.</li>
          <li>There are six regular shapes of four dimensions because only six arrangements of regular solids leave a gap round an edge.</li>
          <li>The 24-cell has no counterpart in any other dimension, and from five dimensions on there are always just three.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/the-five-solids" className={LINK}>Why Only Five</Link> for the same argument in space, <ModuleLink href="/sphere-packing/kissing-numbers">Kissing Numbers</ModuleLink> for the 24 neighbours that the 24-cell gives to every ball, and <ModuleLink href="/symmetry">Symmetry</ModuleLink> for the mirrors.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
