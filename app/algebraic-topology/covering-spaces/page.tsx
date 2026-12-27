import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CoverAtlasDemo } from '@/components/AlgebraicTopology/Covers/CoverAtlasDemo';
import { SurfaceOverSurfaceDemo } from '@/components/AlgebraicTopology/Covers/SurfaceOverSurfaceDemo';
import { WireSheetsDemo } from '@/components/AlgebraicTopology/Covers/WireSheetsDemo';

export const metadata: Metadata = {
  title: 'Covering Spaces | Algebraic Topology | MathAtlas',
  description:
    'Wire the sheets of a covering space yourself, watch a point move on every sheet at once, and meet every covering with a given number of sheets.',
};

export default function CoveringSpacesPage() {
  return (
    <AlgebraicTopologyPageLayout slug="covering-spaces">
      <PageHeader title="Covering Spaces" theme="rose">
        <p>In a car park of several floors, drive once round the ramp and you are back at the same corner, one floor up. From above it looks as if you had made a closed loop. What do we learn about loops below from watching where they end above?</p>
      </PageHeader>

      <DemoSection title="Wire the Sheets" try="Press letters to walk below. Tap two strands of one colour to change the wiring. Which walks bring everybody home?" demo={<WireSheetsDemo />} minHeight={1150}>
        <Prose>
          Below is a figure eight with two loops, <em>a</em> and <em>b</em>. Above every point of it there are several floors. Close to any point the floors are just copies of what is below, but when you follow a loop you may come back on another floor. A loop thus becomes a shuffle of the floors, and one loop after another becomes one shuffle after another.
        </Prose>
        <Prose>
          A space that lies over another like this is a <em>covering</em>: every point below has a neighbourhood above which there is nothing but separate copies of it. The surface of the <ModuleLink href="/complex-analysis/many-valued-functions">square root or the logarithm</ModuleLink> is one, once its branch points are left out.
        </Prose>
        <TheoremProof kind="Theorem" name="Lifting" accent="rose" statement={<>Let <em>p</em> : Y → X be a covering, and let a path in X and a point of Y above its beginning be given. Then there is exactly one path in Y that starts there and lies above the given one. If two paths in X with the same ends can be bent into each other with the ends held, their lifts from the same point have the same end.</>}>
          <p>Cut the path into finitely many stretches, each so short that it lies in a neighbourhood that is covered by separate copies. The first stretch has to be lifted into the copy that contains the starting point, which can be done in just one way. Its end then says which copy the next stretch goes into, and so on.</p>
          <p>A bending is a map from a square. Cut the square into small tiles and lift tile by tile in the same way. The lifts of all the paths in between form a continuous family. Their ends all lie above one point, and the points above it are separate from each other, so the end can’t move.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="All the Coverings There Are" try="Choose the number of sheets and tap a covering. The loops that close from dot 1 are listed under it." demo={<CoverAtlasDemo />} minHeight={1150}>
        <Prose>
          How many ways are there to wire up <em>n</em> floors so that they hang together? For the figure eight, count wirings that differ only in the names of the floors as one. The answer is a finite list, and the program has made it. Each entry belongs to a family of subgroups of the group of loops. Bigger subgroups go with fewer floors.
        </Prose>
        <TheoremProof kind="Theorem" name="Classification of coverings" accent="rose" statement={<>Let X be path-connected, locally path-connected and semilocally simply connected, with a base point. Then the path-connected coverings with a chosen point above the base point, up to isomorphism, correspond one to one to the subgroups of π<sub>1</sub>(X). The number of sheets is the index of the subgroup. If no point is chosen above, coverings correspond to subgroups up to conjugation.</>}>
          <p>From a covering we get the subgroup H of those loops whose lift from the chosen point closes. The points above the base point are the ends of lifts, and two loops have lifts with the same end exactly when they differ by an element of H. So there are as many points as cosets of H, and that is the index.</p>
          <p>For the way back, take all paths in X that start at the base point, and call two of them equal if they end at the same place and the loop, out along one and back along the other, belongs to H. The classes are the points of the covering, and a class lies above the end of its paths. The two local conditions on X make sure that this set has a topology in which it is a covering: every point needs a neighbourhood whose loops shrink in X.</p>
          <p>Suppose two coverings give the same H. Send a point of the first to a point of the second by joining it to the chosen point, going down and lifting to the second. The choice of path does not matter, because both have the same H. This map and the one the other way are inverse to each other. Moving the chosen point to another one above the base point replaces H by a conjugate.</p>
        </TheoremProof>
        <DeepDive title="Moves of the covering" accentColor="rose">
          <p>A <em>deck transformation</em> is a map of the covering to itself that leaves every point above the same point below. If the covering is connected, such a map is known once we know where one point goes. The group of all of them is N(H)/H, where N(H) is the group of elements that carry H into itself by conjugation. If H is a normal subgroup, all floors look alike, the covering is called <em>regular</em>, and the moves form the group π<sub>1</sub>(X)/H.</p>
          <p>Anyone who has met field extensions will recognise the pattern: subgroups against intermediate fields, normal subgroups against normal extensions. In Alexander Grothendieck’s hands the two became one theory. See <ModuleLink href="/galois-theory">Galois Theory</ModuleLink> for the other half.</p>
        </DeepDive>
        <DeepDive title="Subgroups of free groups are free" accentColor="rose">
          <p>Here is a theorem of algebra that coverings prove in three lines. A free group on <em>r</em> letters is the group of a bunch of <em>r</em> circles. A subgroup belongs to a covering of that bunch. A covering of a network is a network, and the group of a network is free.</p>
          <p>The count comes free of charge. A covering with <em>n</em> sheets has <em>n</em> dots and <em>nr</em> edges, so the subgroup needs <em>nr</em> − <em>n</em> + 1 letters. A subgroup of index 3 in the free group on two letters needs four. Subgroups can need more letters than the group they lie in.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Surface over a Surface" try="Move the point below. Then add more turns." demo={<SurfaceOverSurfaceDemo />} minHeight={950}>
        <Prose>
          Coverings of surfaces are surfaces. Take a ring with <em>n</em> handles arranged evenly round it and divide out the turning. One stretch with one handle is left, bent into a ring itself: a surface with two holes. Counting corners, edges and triangles shows what is possible.
        </Prose>
        <Formula>χ(Y) = <em>n</em> · χ(X) for a covering with <em>n</em> sheets</Formula>
        <Prose>
          The surface with two handles has χ = −2. A covering with <em>n</em> sheets has χ = −2<em>n</em>, so it has <em>n</em> + 1 handles. A sphere has χ = 2 and can cover only itself and the projective plane, whose number is 1. A torus can cover only surfaces of number 0, the torus and the Klein bottle.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A loop below shuffles the sheets above, and lifts of paths are unique.</li>
          <li>For well-behaved spaces, connected coverings and subgroups of the group of loops are the same thing seen from two sides.</li>
          <li>With <em>n</em> sheets, the Euler characteristic is multiplied by <em>n</em>.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/the-universal-cover" className={LINK}>The Universal Cover</Link> for the largest covering of all, <ModuleLink href="/topology/winding-numbers">Winding Numbers</ModuleLink> for the line over the circle, and <ModuleLink href="/group-theory">Group Theory</ModuleLink> for cosets and index.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
