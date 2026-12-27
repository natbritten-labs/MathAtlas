import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { LiftTorusLoopDemo } from '@/components/AlgebraicTopology/Unwrap/LiftTorusLoopDemo';
import { OctagonWalkDemo } from '@/components/AlgebraicTopology/Unwrap/OctagonWalkDemo';
import { TreeDemo } from '@/components/AlgebraicTopology/Unwrap/TreeDemo';

export const metadata: Metadata = {
  title: 'The Universal Cover | Algebraic Topology | MathAtlas',
  description:
    'Lift loops from a torus to the plane, walk in the endless tree above a figure eight, and drag yourself over octagons above a surface with two handles.',
};

export default function TheUniversalCoverPage() {
  return (
    <AlgebraicTopologyPageLayout slug="the-universal-cover">
      <PageHeader title="The Universal Cover" theme="rose">
        <p>Some old computer games have a world whose right edge is joined to its left and whose top is joined to its bottom. If the player never notices the jumps, the world seems endless. Could every space be unwrapped like that, until there are no loops left to go round?</p>
      </PageHeader>

      <DemoSection title="Unwrap a Torus" try="Draw a loop from home and look where its path ends on the plane." demo={<LiftTorusLoopDemo />} minHeight={1000}>
        <Prose>
          The endless plane lies over the torus, one square for each visit. Draw a loop on the torus and it becomes a path from one dot to another. The dot where it ends is two whole numbers, and these know everything about the loop.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="The group of loops of the torus is ℤ × ℤ.">
          <p>The plane covers the torus. Send each loop at the base point to the end of its lift from the dot (0, 0). That end does not change when the loop is bent. If one loop is walked after another, the lift of the second starts where the first one ended, and it is the old lift shifted by a dot. So the ends add up.</p>
          <p>Every dot is reached: a straight line to it from (0, 0) goes down to a loop. And if two loops end at the same dot, their lifts are two paths in the plane with the same ends. In the plane one can be moved to the other along straight lines. Going down to the torus, this bends one loop into the other. So the map from loops to dots is one to one.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="The Tree over a Figure Eight" try="Tap a place to walk there. Then write a b a⁻¹ b⁻¹ with the buttons. Are you back?" demo={<TreeDemo />} minHeight={950}>
        <Prose>
          Two loops joined at a point unwrap to a tree in which every crossing has four roads. The tree never closes up, so each place in it is reached by exactly one word without turning back. The torus and the figure eight differ by a disc, and above the disc makes all the difference: on the plane <em>a b a</em><sup>−1</sup><em>b</em><sup>−1</sup> walks round one square, and in the tree it leads away from home.
        </Prose>
        <DeepDive title="The largest covering" accentColor="rose">
          <p>A covering that has no loops of its own, up to bending, is called <em>universal</em>. By the classification in <Link href="/algebraic-topology/covering-spaces" className={LINK}>Covering Spaces</Link> it belongs to the subgroup with one element, and it covers every other connected covering. A path-connected and locally path-connected space has one exactly when each point has a neighbourhood whose loops can be shrunk in the whole space. All cell complexes and all manifolds qualify.</p>
          <p>Its points can be described at once: they are the paths from the base point, up to bending with the ends held. The group π<sub>1</sub>(X) moves the universal covering about, with no point ever left in place except by the identity, and X is what remains when points that are moved into each other are counted as one. So a group is the same thing as a way to fold a space without loops into another space.</p>
          <p>The tree above is also a picture of the group itself: a place for each element and a road for each multiplication by a letter. For a free group that picture is a tree, and a group that moves some tree about without ever leaving a point or an edge in place must be free.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Octagons over Two Handles" try="Drag the disc to walk. Each side you cross writes a letter. Can you find a long way home?" demo={<OctagonWalkDemo />} minHeight={1050}>
        <Prose>
          A surface with two handles can be cut open to an octagon. To unwrap it we need to lay octagons side by side, eight at each corner. In the flat plane there is no room for that. In the <ModuleLink href="/hyperbolic-geometry/hyperbolic-tilings">hyperbolic plane</ModuleLink> there is, and the walls fit exactly. From where you stand, all tiles are the same size.
        </Prose>
        <Prose>
          Is a given loop on the surface one that can be shrunk? Walk it up here and see whether you are home. Max Dehn found in 1912 that you need not even look at the map. If a word comes back to its tile, then somewhere in it there are more than half of the letters of a walk round a corner. Replace them by the shorter rest and go on. If the word can’t be shortened like that and is not empty, the loop is not trivial.
        </Prose>
        <DeepDive title="Only three universal coverings of surfaces" accentColor="rose">
          <p>Every closed surface is covered by the sphere, the plane or the hyperbolic plane, according to the sign of its Euler characteristic. The sphere covers itself and the projective plane. The flat plane covers the torus and the Klein bottle. All others belong to the hyperbolic plane, which as a topological space is an ordinary plane.</p>
          <p>So for every closed surface except the first two, the universal covering is a plane, and it can be shrunk to a point. All that topology knows about such a surface up to homotopy is then contained in its group of loops. Spaces like this are called <em>aspherical</em>. What spheres in a space have to do with it is explained in <Link href="/algebraic-topology/higher-homotopy" className={LINK}>Higher Homotopy</Link>.</p>
          <p>Dehn’s method works because of the angle count in the hyperbolic tiling, and Mikhail Gromov turned this round in 1987: groups in which such a shortening rule works are the hyperbolic groups. See <ModuleLink href="/hyperbolic-geometry/hyperbolic-groups">Hyperbolic Groups</ModuleLink>.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Unwrapping a space gives a covering without loops of its own, on which the group of loops acts by moves.</li>
          <li>A loop can be shrunk below exactly when its path closes above.</li>
          <li>The torus unwraps to the flat plane, a figure eight to a tree, and surfaces with two or more handles to the hyperbolic plane.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/covering-spaces" className={LINK}>Covering Spaces</Link> for the smaller coverings, <ModuleLink href="/poincare-conjecture/the-fundamental-group">The Fundamental Group</ModuleLink> in the Poincaré Conjecture module for loops in three dimensions, and <ModuleLink href="/homotopy-type-theory/the-winding-number">The Winding Number</ModuleLink> for the same argument written as a program.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
