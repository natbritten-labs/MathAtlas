import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { MirrorsDemo } from '@/components/ConvexityAndPolytopes/Workshop/MirrorsDemo';
import { TwistCapDemo } from '@/components/ConvexityAndPolytopes/Workshop/TwistCapDemo';
import { WorkshopDemo } from '@/components/ConvexityAndPolytopes/Workshop/WorkshopDemo';

export const metadata: Metadata = {
  title: 'The Polyhedron Workshop | Convexity and Polytopes | MathAtlas',
  description:
    'Cut corners, raise pyramids and take duals on a live solid, reach the Archimedean and Catalan solids by hand, and make a whole family from three mirrors.',
};

export default function CuttingCornersPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="cutting-corners">
      <PageHeader title="The Polyhedron Workshop" theme="rose">
        <p>What do you get if you saw the corners off a cube? Keep sawing and you will meet some very old friends. With four or five simple tools you can reach every solid on Archimedes’ list, and as many without a name as you like.</p>
      </PageHeader>

      <DemoSection title="The Workshop" try="Drag a white handle to cut the corners off the cube. Keep the result, then swap faces and corners, or unfold it." demo={<WorkshopDemo />} minHeight={1500}>
        <Prose>
          A solid here is a list of corners and a list of faces, and each tool turns one such list into another. Cutting puts a new face at every corner. Raising does the opposite and puts a new corner over every face. They are partners: cut, then swap, and you have the same solid as if you had swapped first and then raised.
        </Prose>
        <Prose>
          John Conway gave each tool a letter, so that a football is <em>tI</em>, a truncated icosahedron. After each step the program evens the solid out. It moves the corners until every edge touches one round ball, with the touching points balanced round its middle. There is only one way to do that, up to turning the solid and mirror images. Euler’s count in the last number box never moves from 2, whatever you do. <Link href="/convexity-and-polytopes/eulers-formula" className={LINK}>Euler’s Formula from Solids</Link> says why.
        </Prose>
        <DeepDive title="Why cutting and raising are partners" accentColor="rose">
          <p>Write <em>d</em> for swapping faces and corners. In <em>d</em>P there is a corner for every face of P, a face for every corner, and an edge for every edge. Two swaps bring back the same pattern.</p>
          <p>Now raise a pyramid on every face of <em>d</em>P. The result has a triangle for each side of each face, and swapping turns these into corners, one for each end of each edge of P. Those are just the corners that appear when P has its corners cut. So <em>t</em>P = <em>dkd</em>P, and in the same way the solid you get by cutting up to the middle of the edges is the same for P and for <em>d</em>P. A cube and an octahedron both end in the cuboctahedron.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Three Mirrors" try="Drag the point about in the triangle. Then visit the white dots one by one." demo={<MirrorsDemo />} minHeight={1150}>
        <Prose>
          Stand three mirrors together so that they meet in a point, at just the right angles, and put a small lamp between them. The lamp and all its reflections are the corners of a solid. Move the lamp and the solid flows from one shape into another. The seven white dots are the places where all the edges come out equally long, and between them they give nearly the whole of Archimedes’ list.
        </Prose>
        <Prose>
          Only the two snub solids are missing. They have turns but no mirrors, so no kaleidoscope can show them. In the workshop above they need the tool that twists.
        </Prose>
      </DemoSection>

      <DemoSection title="Thirteen or Fourteen?" try="Turn the cap by an eighth and compare the numbers." demo={<TwistCapDemo />} minHeight={900}>
        <Prose>
          Ask for regular faces and for corners that all look alike, leave out the five regular solids and the endless rows of prisms and antiprisms, and most books say that thirteen are left. This solid is the fourteenth. Duncan Sommerville described it in 1905. J. C. P. Miller came upon it again around 1930, when he put a paper model together wrongly.
        </Prose>
        <TheoremProof kind="Theorem" name="the Archimedean solids" accent="rose" statement="Apart from the regular solids, the prisms and the antiprisms, there are exactly thirteen convex solids with regular faces in which a symmetry carries any corner to any other. If the corners need only look alike close up, there are fourteen.">
          <p>The angles that meet at a corner must add up to less than 360°, so only finitely many patterns of faces are possible, apart from the two endless rows. For each pattern, follow the faces from corner to corner. An odd-sided face, for example, must have the same neighbours on every side or alternate them, and with an odd number of sides it cannot alternate. That rules out most patterns.</p>
          <p>Each pattern that survives can be continued in only one way, except the pattern of a triangle and three squares. There the last cap fits in two ways. One gives the rhombicuboctahedron and the other the solid with the twisted cap, whose corners fall into two kinds. (The full check goes through the cases one at a time and is left out here.)</p>
        </TheoremProof>
        <Prose>
          If you ask only for regular faces and allow the corners to differ, there are 92 more, and this one is among them. Norman Johnson listed them in the 1960s, and Victor Zalgaller proved with the help of a computer that his list is complete.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A handful of tools turn the regular solids into all the others with regular faces and equal corners.</li>
          <li>Cutting corners and raising pyramids are the same operation, seen before and after swapping faces with corners.</li>
          <li>“All corners alike” has two meanings, and one solid can tell them apart.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/the-five-solids" className={LINK}>Why Only Five</Link> for where it all starts, <Link href="/convexity-and-polytopes/unfolding" className={LINK}>Cut It Open, Lay It Flat</Link> for nets, and <ModuleLink href="/group-theory/symmetry-and-shape">Symmetry and Shape</ModuleLink> in Group Theory for the turns of a solid.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
