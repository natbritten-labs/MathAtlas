import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { FloodDemo } from '@/components/AlgebraicTopology/Flood/FloodDemo';
import { GradientLinesDemo } from '@/components/AlgebraicTopology/Flood/GradientLinesDemo';
import { ReebDemo } from '@/components/AlgebraicTopology/Flood/ReebDemo';

export const metadata: Metadata = {
  title: 'Flooding a Landscape | Algebraic Topology | MathAtlas',
  description:
    'Sculpt a surface and flood it, follow the lines of steepest fall between its pits, passes and peaks, and shrink every level curve to a point.',
};

export default function FloodingALandscapePage() {
  return (
    <AlgebraicTopologyPageLayout slug="flooding-a-landscape">
      <PageHeader title="Flooding a Landscape" theme="rose">
        <p>It rains on a strange island. Lakes form, join up, and close round hills. If you only wrote down the moments when something happened, a new lake here, two lakes joining there, could you tell from the diary what the land looks like?</p>
      </PageHeader>

      <DemoSection title="The Water Rises" try="Raise the water. Then pull out a hill of your own and flood it again." demo={<FloodDemo />} minHeight={1150}>
        <Prose>
          Between events the wet part only grows a little, and its shape in the sense of topology stays the same. It changes at three kinds of places. At a pit a new piece appears. At a pass a strip is laid down, which joins two pieces or closes a loop. At a peak a lid is put on, which fills a loop or closes a hollow. So a surface with a height on it comes with its own building plan.
        </Prose>
        <TheoremProof kind="Theorem" name="Morse inequalities" accent="rose" statement={<>Let M be a closed manifold with a smooth height whose critical points are not degenerate, and let c<sub>k</sub> be the number of those of index <em>k</em>, the number of directions in which the height falls. Then c<sub>k</sub> ≥ b<sub>k</sub> for every <em>k</em>, and c<sub>0</sub> − c<sub>1</sub> + c<sub>2</sub> − … = χ(M).</>}>
          <p>Let M<sub>t</sub> be the part below height <em>t</em>. If no critical point lies between two heights, the flow along the slope pushes one part on to the other. When <em>t</em> passes a critical point of index <em>k</em>, M<sub>t</sub> changes, up to homotopy, by gluing on one cell of dimension <em>k</em>. We take both facts from calculus: near a critical point the height can be written as −x<sub>1</sub><sup>2</sup> − … − x<sub>k</sub><sup>2</sup> + x<sub>k+1</sub><sup>2</sup> + … in suitable coordinates, by a lemma of Marston Morse.</p>
          <p>Gluing one cell of dimension <em>k</em> does one of two things. If its rim is not a rim already (nor is any multiple), a hole of dimension <em>k</em> − 1 is filled and b<sub>k−1</sub> drops by 1. If not, b<sub>k</sub> grows by 1. Either way the alternating sum of the Betti numbers changes by (−1)<sup>k</sup>. That gives the equation.</p>
          <p>Each critical point of index <em>k</em> raises b<sub>k</sub> by at most 1, and no other kind of point raises it at all. We start from nothing, so in the end b<sub>k</sub> is at most c<sub>k</sub>.</p>
        </TheoremProof>
        <Prose>
          So a torus can never have fewer than four critical points of this kind, whatever its form: one pit, two passes, one peak.
        </Prose>
      </DemoSection>

      <DemoSection title="Lines of Steepest Fall" try="Change which way is up. The points and lines change. Does the homology?" demo={<GradientLinesDemo />} minHeight={1100}>
        <Prose>
          The inequalities leave a question open: which passes are needed, and which ones cancel against a pit or a peak? The lines of steepest fall know. From each pass two of them run down. Count the pits where they end with signs, do the same one dimension higher, and you have the boundary maps of a chain complex with one cell for each critical point.
        </Prose>
        <DeepDive title="Why the squares cancel" accentColor="rose">
          <p>For the count to make sense, the ways down from one critical point must not run along the ways up from another by accident. Stephen Smale showed that a small change of the slope takes care of this. In the demo a line that runs into another pass is such an accident, and you can turn it away.</p>
          <p>Take a point <em>p</em> of index <em>k</em> + 1 and a point <em>q</em> of index <em>k</em> − 1. The lines of steepest fall from <em>p</em> to <em>q</em> come in families with one parameter. Each family that is not a circle has two ends, and at each end the line breaks in two at a point of index <em>k</em> in between. So broken lines come in pairs, with opposite signs, and that is ∂∂ = 0.</p>
          <p>Edward Witten derived this complex in 1982 from quantum mechanics, and Andreas Floer built the same thing a few years later where points are loops or fields and the space has infinitely many dimensions. For Smale’s use of handles in dimension five and more, see <ModuleLink href="/poincare-conjecture/higher-dimensions-first">Higher Dimensions First</ModuleLink>.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Skeleton of a Surface" try="Slide the level and watch the dots. Pull out horns until the skeleton looks like a tree with loops." demo={<ReebDemo />} minHeight={1000}>
        <Prose>
          Shrink every curve at every height to a point. The surface collapses to a network, its <em>Reeb graph</em>. It has an end for each pit and peak, and a fork for each pass. For a closed surface with two sides, the number of independent loops in it is exactly the number of handles.
        </Prose>
        <Formula>passes − pits − peaks + 2 = 2<em>g</em>, and the skeleton has <em>g</em> loops</Formula>
        <DeepDive title="Counting the loops, and a theorem of Reeb" accentColor="rose">
          <p>On such a surface each pass of a height in general position is a fork of three arcs, and each pit or peak is an end of one. So the network has <em>c</em> = c<sub>0</sub> + c<sub>1</sub> + c<sub>2</sub> points and (c<sub>0</sub> + 3c<sub>1</sub> + c<sub>2</sub>)/2 arcs. Being connected, it has arcs − points + 1 = (c<sub>1</sub> − c<sub>0</sub> − c<sub>2</sub>)/2 + 1 loops. The bracket is −χ = 2<em>g</em> − 2, so the number of loops is <em>g</em>. On surfaces with one side this fails, because a level curve may pass a critical point without splitting.</p>
          <p>Georges Reeb also proved that a closed manifold with a height that has just two critical points is homeomorphic to a sphere. In 1956 John Milnor used this to recognise manifolds of dimension seven as spheres, although calculus on them is different from calculus on the ordinary sphere.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>The topology below a level changes only at pits, passes and peaks, by one cell each time.</li>
          <li>The number of critical points of each kind is at least the number of holes of that dimension.</li>
          <li>Critical points and the lines between them are enough to compute the homology.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for slopes and curvature, <ModuleLink href="/tda/persistent-homology">Persistent Homology</ModuleLink> for what the diary of births and deaths does with data, and <Link href="/algebraic-topology/maps-have-degrees" className={LINK}>Maps Have Degrees</Link> for the index of a point.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
