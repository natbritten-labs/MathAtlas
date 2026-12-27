import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { BandsDemo } from '@/components/AlgebraicTopology/Cutting/BandsDemo';
import { DoodleDemo } from '@/components/AlgebraicTopology/Cutting/DoodleDemo';
import { SawDemo } from '@/components/AlgebraicTopology/Cutting/SawDemo';

export const metadata: Metadata = {
  title: 'Cut and Compute | Algebraic Topology | MathAtlas',
  description:
    'Saw a surface in two and put its homology together again from the parts and the cut. Glue surfaces along their rims, and count the regions of any scribble.',
};

export default function CutAndComputePage() {
  return (
    <AlgebraicTopologyPageLayout slug="cut-and-compute">
      <PageHeader title="Cut and Compute" theme="rose">
        <p>Nobody weighs an elephant in one go if they can weigh it leg by leg. Holes are harder: cut a ring in two, and neither half has a hole. Yet the hole is not lost. It hides in how the parts fit together, and there is a machine that finds it there.</p>
      </PageHeader>

      <DemoSection title="Saw and Reassemble" try="Move the saw through the surface. Read the numbers: parts, cut, whole." demo={<SawDemo />} minHeight={1100}>
        <Prose>
          The saw leaves two parts and some curves along the cut. Loops of the whole come from two sources. Some lie in one of the parts, but a loop that is not needed in one part may be the same as one in the other. And some are new: they cross the cut, go round through the second part and come back through the cut at another place.
        </Prose>
        <Formula>… → H<sub>k</sub>(A ∩ B) → H<sub>k</sub>(A) ⊕ H<sub>k</sub>(B) → H<sub>k</sub>(X) → H<sub>k−1</sub>(A ∩ B) → …</Formula>
        <TheoremProof kind="Theorem" name="Mayer and Vietoris" accent="rose" statement="Let X be a complex that is the union of two subcomplexes A and B. Then the sequence above, which goes on through all dimensions, is exact: at each place, what arrives is exactly what is sent to zero by the next map.">
          <p>The maps are these. A cycle <em>c</em> in the cut goes to (<em>c</em>, −<em>c</em>). A pair (<em>a</em>, <em>b</em>) goes to <em>a</em> + <em>b</em>. For the third map, take a cycle <em>z</em> of X and split it as <em>a</em> + <em>b</em>, with <em>a</em> in A and <em>b</em> in B. Then ∂<em>a</em> = −∂<em>b</em> lies in both, so it is a cycle in the cut. Send <em>z</em> to ∂<em>a</em>. Another splitting changes <em>a</em> by a chain in the cut, and ∂<em>a</em> by a rim there.</p>
          <p><em>At</em> H<sub>k</sub>(X): the class of <em>z</em> goes to zero if ∂<em>a</em> = ∂<em>c</em> for some <em>c</em> in the cut. Then <em>z</em> = (<em>a</em> − <em>c</em>) + (<em>b</em> + <em>c</em>) is a sum of a cycle in A and one in B. The other direction is clear.</p>
          <p><em>At the pair</em>: if <em>a</em> + <em>b</em> = ∂<em>w</em>, split <em>w</em> = <em>u</em> + <em>v</em>. Then <em>a</em> − ∂<em>u</em> = −(<em>b</em> − ∂<em>v</em>) lies in both parts, and it is a cycle <em>c</em> in the cut. So the pair has the same class as (<em>c</em>, −<em>c</em>).</p>
          <p><em>At the cut</em>: if <em>c</em> = ∂<em>a</em> in A and −<em>c</em> = ∂<em>b</em> in B, then <em>a</em> + <em>b</em> is a cycle of X that goes to <em>c</em>.</p>
        </TheoremProof>
        <DeepDive title="All spheres at once" accentColor="rose">
          <p>Let S<sup>n</sup> be the union of its upper and its lower half, which overlap along the equator S<sup>n−1</sup>. Each half can be shrunk to a point, so it has no homology above dimension 0. In the sequence, H<sub>k</sub>(S<sup>n</sup>) then sits between two zeros and H<sub>k−1</sub>(S<sup>n−1</sup>), for <em>k</em> ≥ 2, so the two are equal.</p>
          <p>Go down step by step to the circle. The result, for <em>n</em> ≥ 1, is that H<sub>k</sub>(S<sup>n</sup>) is ℤ for <em>k</em> = 0 and <em>k</em> = <em>n</em> and zero otherwise. Therefore spheres of different dimensions can’t be bent into each other, and ℝ<sup>m</sup> and ℝ<sup>n</sup> are not homeomorphic for <em>m</em> ≠ <em>n</em>: take out a point and what is left can be shrunk to a sphere.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Glue Along the Rim" try="Choose two pieces with one rim each. The whole surface follows from how the rim runs in both." demo={<BandsDemo />} minHeight={1050}>
        <Prose>
          Now run the machine forwards. The rim of a disc with bands is a loop, and it can be written in the loops of the bands. For bands that cross each other in the plain way, every letter appears once forwards and once backwards, so the rim is zero in homology. For a band with a half twist the rim runs round twice.
        </Prose>
        <Prose>
          Gluing makes the rim seen from one side equal to the rim seen from the other. All we have to do is to add this one equation. Two Möbius bands together make a Klein bottle, with 2<em>a</em> = 2<em>b</em> or 2<em>a</em> = −2<em>b</em>, depending on the direction.
        </Prose>
        <DeepDive title="Homology of a pair" accentColor="rose">
          <p>For a subcomplex A of X, let C<sub>k</sub>(X, A) be the chains of X where all that lies in A counts as zero. Their homology H<sub>k</sub>(X, A) sees chains whose rim lies in A. There is a long exact sequence … → H<sub>k</sub>(A) → H<sub>k</sub>(X) → H<sub>k</sub>(X, A) → H<sub>k−1</sub>(A) → …, in which the last map takes the rim.</p>
          <p>What lies deep inside A can be cut away without changing the groups of the pair. This is called <em>excision</em>. For complexes, H<sub>k</sub>(X, A) is also the homology of X with A squeezed to a point, for <em>k</em> ≥ 1.</p>
          <p>Samuel Eilenberg and Norman Steenrod showed in 1945 that a handful of such rules, together with invariance under bending and the homology of a point, already fix homology for all finite complexes. Any machine that follows the rules gives the same groups.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Scribble" try="Draw anything at all. How many regions does it make?" demo={<DoodleDemo />} minHeight={800}>
        <Prose>
          Draw a closed curve that doesn’t cross itself, and the page falls into an inside and an outside. Everybody believes it, and few can prove it. For a scribble with crossings, the number of regions is one more than the number of independent loops in the drawing. It does not matter where the loops lie.
        </Prose>
        <DeepDive title="What a space looks like from outside" accentColor="rose">
          <p>Let K be a closed subset of S<sup>n</sup>, not empty, not everything, and not too wild (locally contractible is enough). J. W. Alexander found around 1915 to 1922 that the homology of the rest is fixed by K alone. With one dimension of H<sub>0</sub> taken off on both sides, H<sub>i</sub>(S<sup>n</sup> ∖ K) is the cohomology H<sup>n−i−1</sup>(K).</p>
          <p>For a scribble K on the sphere, <em>n</em> = 2 and <em>i</em> = 0: the number of regions minus one is the rank of H<sup>1</sup>(K). For a circle that is 1. With a more careful cohomology theory the theorem holds for every closed K, and so <ModuleLink href="/topology/the-jordan-curve-theorem">Jordan’s curve theorem</ModuleLink> is true for the wildest curves.</p>
          <p>For a knot in S<sup>3</sup> it says that the space outside has H<sub>1</sub> = ℤ, for every knot. Homology can’t tell one knot from another. The <Link href="/algebraic-topology/gluing-groups" className={LINK}>group of loops</Link> can do much more.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Holes of the whole come from the parts, or from the ways through the cut.</li>
          <li>An exact sequence is bookkeeping: what enters each group is what the next map forgets.</li>
          <li>The number of regions cut out by a drawing is one more than its number of independent loops.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/homology" className={LINK}>Homology</Link> for the groups in the sequence, <ModuleLink href="/topology/the-jordan-curve-theorem">The Jordan Curve Theorem</ModuleLink> for a proof with less machinery, and <ModuleLink href="/hodge-conjecture/counting-holes">Counting Holes</ModuleLink> for surfaces grown handle by handle.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
