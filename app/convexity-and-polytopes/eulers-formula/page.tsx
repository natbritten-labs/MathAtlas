import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { MissingAngleDemo } from '@/components/ConvexityAndPolytopes/Euler/MissingAngleDemo';
import { OrderDemo } from '@/components/ConvexityAndPolytopes/Euler/OrderDemo';
import { SweepDemo } from '@/components/ConvexityAndPolytopes/Euler/SweepDemo';

export const metadata: Metadata = {
  title: 'Euler’s Formula from Solids | Convexity and Polytopes | MathAtlas',
  description:
    'Three ways to see why V − E + F = 2: add up missing angles, order a solid by its numbers, and sweep a level plane over it.',
};

export default function EulersFormulaPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="eulers-formula">
      <PageHeader title="Euler’s Formula from Solids" theme="rose">
        <p>Count the corners of any solid without dents, take away the edges, add the faces. You always get 2. Leonhard Euler noticed it in 1750 and wrote to a friend that he was surprised nobody had seen it before. Here are three ways to look at that 2.</p>
      </PageHeader>

      <DemoSection title="Two Full Turns" try="Drag a corner out into a spike and watch the total. Then look at the ring." demo={<MissingAngleDemo />} minHeight={1050}>
        <Prose>
          Lay the faces round one corner flat. They do not reach all the way round, and the gap says how sharp the corner is. René Descartes knew what happens when you add up all the gaps: they make 720°, whatever the solid. His notes were lost for two centuries, and only a copy by Leibniz survived.
        </Prose>
        <TheoremProof kind="Theorem" name="Descartes" accent="rose" statement="The missing angles of a solid with flat faces add up to 360° · (V − E + F). Without a tunnel that is 720°.">
          <p>A face with <em>k</em> sides has angles that add up to (<em>k</em> − 2) · 180°. Add this over all faces. The sides give 2E, because each edge is a side of two faces, so all angles together make 180° · (2E − 2F) = 360° · (E − F).</p>
          <p>If nothing were missing, the angles at the corners would make 360° · V. So what is missing is 360° · V − 360° · (E − F) = 360° · (V − E + F). By Euler’s formula, V − E + F = 2 if there is no tunnel.</p>
        </TheoremProof>
        <Prose>
          The same thing holds for smooth surfaces. There the missing angle is spread out as curvature, and the theorem bears the names of Gauss and Bonnet. A ball has as much of it as any lumpy potato.
        </Prose>
      </DemoSection>

      <DemoSection title="Counting by Sweeping" try="Press play and see where the count changes. Then do the same with the ring." demo={<SweepDemo />} minHeight={1000}>
        <Prose>
          Tip the solid so that no two corners are level, and let the water rise. Count an edge or a face when it goes under completely. Then the count of V − E + F moves only twice: at the first corner and at the last.
        </Prose>
        <TheoremProof kind="Theorem" name="Euler" accent="rose" statement="For every convex solid, V − E + F = 2.">
          <p>Give every edge and every face to its highest corner. Cut the solid just below a corner <em>v</em> that is neither the lowest nor the highest. The edges that come up to <em>v</em> from below meet this cut in points, and the faces whose highest corner is <em>v</em> meet it in the stretches between neighbouring points. Since there are no dents, the <em>k</em> edges from below are neighbours of one another round <em>v</em>, and there are <em>k</em> − 1 faces between them. So <em>v</em> adds 1 − <em>k</em> + (<em>k</em> − 1) = 0.</p>
          <p>The lowest corner is the highest corner of nothing, so it adds 1. At the highest corner all <em>k</em> edges come from below, with a face between any two neighbours all the way round, so it adds 1 − <em>k</em> + <em>k</em> = 1. In all that makes 2.</p>
        </TheoremProof>
        <Prose>
          There are other roads to the same formula: through drawings of dots and lines in <ModuleLink href="/graph-theory/planar">planar graphs</ModuleLink>, and through surfaces in <ModuleLink href="/topology/basics">Topology</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Made to Order" try="Tap a dot between the dashed lines. Then ask for 5 corners and 8 faces, which cannot be had." demo={<OrderDemo />} minHeight={1000}>
        <Prose>
          Suppose you want a solid with 11 corners and 9 faces. Is there one? In 1906 Ernst Steinitz gave the full answer. Euler’s formula tells you the edges, and then there are only two more demands: every corner needs at least three edges, and every face at least three sides.
        </Prose>
        <Formula>
          a convex solid with V corners and F faces exists exactly when V ≤ 2F − 4 and F ≤ 2V − 4
        </Formula>
        <DeepDive title="Why these two are enough" accentColor="rose">
          <p>Every corner has at least three edge ends, so 3V ≤ 2E. Put in E = V + F − 2 and you get V ≤ 2F − 4. Every face has at least three sides, and that gives F ≤ 2V − 4 in the same way. So the conditions are needed.</p>
          <p>Now build. A pyramid on <em>n</em> sides has V = F = <em>n</em> + 1, and that settles all the orders with V = F, from 4 up. Cutting off a corner where three faces meet adds 2 to V and 1 to F. The new corners again have three faces each, so you can go on. Raising a low pyramid on a triangle adds 1 to V and 2 to F, and leaves new triangles. With these two moves every allowed pair is reached from a pyramid. The demo does just that, and the tests of this module check every order up to 14.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>V − E + F is 2 for every convex solid, and 0 for a ring.</li>
          <li>The angles missing at the corners always add up to two full turns.</li>
          <li>Together with “at least three”, Euler’s formula decides which numbers of corners and faces are possible.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/four-color-theorem/eulers-formula-planarity">Euler’s formula for maps</ModuleLink> in the Four Color Theorem, and <Link href="/convexity-and-polytopes/rigid-or-floppy" className={LINK}>Rigid or Floppy</Link>, where it proves that solids are stiff. In more dimensions the rule goes on, as <Link href="/convexity-and-polytopes/how-many-faces" className={LINK}>How Many Faces?</Link> shows.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
