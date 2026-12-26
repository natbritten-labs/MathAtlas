import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CauchyArmDemo } from '@/components/ConvexityAndPolytopes/Rigid/CauchyArmDemo';
import { SteffenDemo } from '@/components/ConvexityAndPolytopes/Rigid/SteffenDemo';
import { SticksDemo } from '@/components/ConvexityAndPolytopes/Rigid/SticksDemo';

export const metadata: Metadata = {
  title: 'Rigid or Floppy | Convexity and Polytopes | MathAtlas',
  description:
    'Pull at frames of rods and joints, bend Steffen’s flexible polyhedron while every edge and its volume stay the same, and see Cauchy’s proof that solids with no dents are rigid.',
};

export default function RigidOrFloppyPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="rigid-or-floppy">
      <PageHeader title="Rigid or Floppy" theme="rose">
        <p>Glue a cardboard box shut and it feels stiff, although every edge is a hinge. Is that the cardboard, or is it the geometry? For shapes with no dents it is the geometry. For shapes with dents, people believed the same for two hundred years, and they were wrong.</p>
      </PageHeader>

      <DemoSection title="Sticks and Joints" try="Pull a joint of the wall. Then add rods until nothing gives." demo={<SticksDemo />} minHeight={950}>
        <Prose>
          Start in the plane. A square of four rods folds up at a touch, and one more rod across the middle makes it stiff. That is why there are triangles in every roof and crane. James Clerk Maxwell put the counting into a rule in 1864: a frame of <em>n</em> joints in the plane needs 2<em>n</em> − 3 rods to be rigid, and in space 3<em>n</em> − 6.
        </Prose>
        <Prose>
          The rule says how many, not where. The last frame above has the right number, and still trembles.
        </Prose>
      </DemoSection>

      <DemoSection title="A Solid That Bends" try="Let it move and watch the three numbers. Then show which edges bend." demo={<SteffenDemo />} minHeight={1100}>
        <Prose>
          A solid whose faces are all triangles has exactly 3V − 6 edges. That follows from Euler’s formula, and it is just the number that Maxwell’s rule asks for. So one would expect such solids to be stiff, and Leonhard Euler guessed in 1766 that all closed solids are. In 1977 Robert Connelly found one that is not. Klaus Steffen soon found this simpler one. You can build it from card.
        </Prose>
        <Prose>
          When it bends, air should be pushed out or sucked in. It is not. In 1995 Idzhad Sabitov proved that the volume of a flexible solid never changes. A simpler proof with Connelly and Anke Walz followed in 1997. The volume is a root of an equation whose numbers depend only on the lengths of the edges, and roots cannot slide.
        </Prose>
        <DeepDive title="How it is put together" accentColor="rose">
          <p>In 1897 Raoul Bricard had found octahedra that bend, but their faces pass through one another, so they can be made of rods and not of card. Take out two neighbouring faces that are in the way, and what is left is a crumpled cap that still bends. Two such caps, a pair of mirror twins, are glued together here, with two plain triangles to close the gap.</p>
          <p>The program places the joints by solving for the points at given distances from three others, for every frame of the animation. The tests of this module check that all 21 lengths and the volume hold through the whole motion and that no edge runs through a face.</p>
          <p>Is Steffen’s solid with 9 corners the smallest? A preprint of October 2024 by Matteo Gallet, Georg Grasegger, Jan Legerský and Josef Schicho gives one with 8.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Open the Chain" try="Drag the ringed dots to open some joints, and try to bring the two ends closer together." demo={<CauchyArmDemo />} minHeight={1050}>
        <Prose>
          So why is a shape with no dents rigid? In 1813 Augustin-Louis Cauchy proved it, with one small observation about chains and one use of Euler’s formula. The observation is what you see here: open the joints of a chain that has no dents, and its ends can only move apart.
        </Prose>
        <TheoremProof kind="Theorem" name="Cauchy, 1813" accent="rose" statement="If two convex solids have the same faces, put together in the same way, then they are the same solid, up to moving it and mirror images.">
          <p>Suppose the angles at some edges differ. Mark an edge + if its angle is larger in the first solid and − if it is smaller. Walk round any corner that has marked edges and count how often the sign changes. A small ball round the corner cuts the faces in a chain of arcs, and the lemma, which holds on a ball too, applies to it. With no change of sign the chain would close up differently in the two solids. With two changes, the line that parts the + from the − would be longer in the first solid and also shorter. So there are at least four changes at each such corner.</p>
          <p>Now count the same changes face by face. Keep only the marked edges, and say that they form a map with V corners, E edges and F faces, in one piece. A face with <em>k</em> sides has at most <em>k</em> changes of sign, and at most <em>k</em> − 1 if <em>k</em> is odd. In every case that is at most 2<em>k</em> − 4. Add this up over all faces: the sides give 2E in all, so there are at most 4E − 4F changes.</p>
          <p>Hence 4V ≤ 4E − 4F, or V − E + F ≤ 0. But Euler’s formula says 2. So no edge was marked at all, all angles agree, and the solids are the same. (If the marked edges form several pieces, Euler’s number is larger still.)</p>
        </TheoremProof>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A frame needs enough rods in good places. Counting them is only half of the answer.</li>
          <li>A closed solid with no dents cannot bend at its edges (Cauchy, 1813).</li>
          <li>With dents, a few solids can bend, but their volume never changes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/eulers-formula" className={LINK}>Euler’s Formula from Solids</Link>, which carries the proof, and <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the rank of a table, which is how the ways to bend are counted.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
