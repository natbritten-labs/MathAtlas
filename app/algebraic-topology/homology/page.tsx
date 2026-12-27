import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { SeeTheFillingDemo } from '@/components/AlgebraicTopology/Homology/SeeTheFillingDemo';
import { SlicesDemo } from '@/components/AlgebraicTopology/Homology/SlicesDemo';
import { SpaceCalculatorDemo } from '@/components/AlgebraicTopology/Homology/SpaceCalculatorDemo';

export const metadata: Metadata = {
  title: 'Homology | Algebraic Topology | MathAtlas',
  description:
    'Drag loops on a surface and see the patch between them light up, slice a surface into curves that add to zero, and read off the holes of products and suspensions.',
};

export default function HomologyPage() {
  return (
    <AlgebraicTopologyPageLayout slug="homology">
      <PageHeader title="Homology" theme="rose">
        <p>Put two rubber bands on a pretzel. Are they round the same hole? You could try to slide one on to the other. But there is a gentler question, with an answer that a computer can always find: is there a piece of the surface whose rim is made of the two bands together?</p>
      </PageHeader>

      <DemoSection title="See What Lies Between" try="Drag the balls. Bring a loop round the waist, between the two handles. Then compare two loops." demo={<SeeTheFillingDemo />} minHeight={1050}>
        <Prose>
          Two loops count as the same class when their difference is the rim of a patch. The patch may be large, it may have holes and handles of its own, and parts of it may be counted twice. When there is one, it lights up. When there is none, that has been worked out as well, by solving a system of equations in whole numbers.
        </Prose>
        <Prose>
          The loop round the waist is the surprise. It cuts the surface into two halves, so it is a rim and counts as nothing. But no one can pull it in to a point. <em>Homology</em> is more forgiving than <ModuleLink href="/topology/homotopy">homotopy</ModuleLink>, and that is why it can be computed.
        </Prose>
        <DeepDive title="Loops up to order" accentColor="rose">
          <p>If a loop can be shrunk to a point, it is a rim: the shrinking sweeps out a disc. So each element of π<sub>1</sub>(X) has a class in H<sub>1</sub>(X). For a path-connected space this map is onto, and what it forgets is exactly the order of multiplication: H<sub>1</sub>(X) is π<sub>1</sub>(X) with the rule <em>xy</em> = <em>yx</em> added. This is the first case of a theorem of Witold Hurewicz, and the others are in <Link href="/algebraic-topology/higher-homotopy" className={LINK}>Higher Homotopy</Link>.</p>
          <p>The loop round the waist of the surface with two handles spells <em>a b a</em><sup>−1</sup><em>b</em><sup>−1</sup>. It is not trivial in the group, but it is when letters commute. There are even spaces whose loops all vanish in H<sub>1</sub> although some can’t be shrunk, and <ModuleLink href="/poincare-conjecture/poincares-homology-sphere">Poincaré’s homology sphere</ModuleLink> is one of them.</p>
        </DeepDive>
        <DeepDive title="One definition for all spaces" accentColor="rose">
          <p>To be sure that homology belongs to the space and not to the way it was cut up, define it without cutting. A <em>singular simplex</em> in X is any continuous map from a standard simplex to X. Let C<sub>k</sub>(X) be the free group on all of them, with ∂ given by the same formula as before. These groups are absurdly large, but their homology is H<sub>k</sub>(X), and it is defined for every space.</p>
          <p>A continuous map X → Y sends singular simplices to singular simplices, so it gives maps H<sub>k</sub>(X) → H<sub>k</sub>(Y). If two maps can be bent into each other, cut the prism (simplex × interval) into simplices and sum them up with signs. This gives an operator P with ∂P + P∂ = <em>g</em> − <em>f</em>. On a cycle, the difference of the two images is then a rim, so <em>f</em> and <em>g</em> give the same map on homology. Hence spaces that can be bent into each other have the same homology.</p>
          <p>That the small complexes of triangles or cells give the same groups is proved by comparing long exact sequences, one dimension at a time. See <Link href="/algebraic-topology/cut-and-compute" className={LINK}>Cut and Compute</Link>.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Curves with the Same Colour" try="Slide the bold slice through the surface. Watch what happens to the colours when curves join." demo={<SlicesDemo />} minHeight={950}>
        <Prose>
          Cut a surface like a loaf. Every slice shows some curves, and curves of the same class are given one colour. While you slide the knife the curves move without changing class. At a pass they join or part, and there the classes add up. All the curves of one slice together are always zero, being the rim of what lies below.
        </Prose>
      </DemoSection>

      <DemoSection title="A Pocket Calculator for Spaces" try="Build a space by multiplying, joining and suspending. Can you make a space with holes only in dimensions 2 and 5?" demo={<SpaceCalculatorDemo />} minHeight={950}>
        <Prose>
          Some constructions act on homology in a simple way. Join two spaces at a point and the groups are placed side by side. Suspend a connected space and every group above dimension 0 moves up one dimension. Products mix the groups of the two factors. And from the groups one number comes out again that you know already.
        </Prose>
        <TheoremProof kind="Theorem" name="Euler and Poincaré" accent="rose" statement={<>For a space made of finitely many cells, the number of cells of even dimension minus the number of cells of odd dimension equals b<sub>0</sub> − b<sub>1</sub> + b<sub>2</sub> − …, where b<sub>k</sub> is the rank of H<sub>k</sub>.</>}>
          <p>Let there be n<sub>k</sub> cells of dimension <em>k</em>, and let r<sub>k</sub> be the rank of ∂<sub>k</sub>. The cycles have rank n<sub>k</sub> − r<sub>k</sub>, and the boundaries among them have rank r<sub>k+1</sub>. So b<sub>k</sub> = n<sub>k</sub> − r<sub>k</sub> − r<sub>k+1</sub>.</p>
          <p>In the alternating sum over all <em>k</em>, each rank r<sub>k</sub> appears twice: once from b<sub>k</sub> and once from b<sub>k−1</sub>, with opposite signs. All ranks cancel, and the alternating sum of the n<sub>k</sub> is left.</p>
        </TheoremProof>
        <Prose>
          The first number depends on how the space was cut up, or so it seems. The second does not. So Euler’s number belongs to the space.
        </Prose>
        <DeepDive title="Homology of products" accentColor="rose">
          <p>For Betti numbers there is an easy rule. Write the Betti numbers of a space as the coefficients of a polynomial. The polynomial of a product is the product of the polynomials. A torus has (1 + <em>t</em>)(1 + <em>t</em>) = 1 + 2<em>t</em> + <em>t</em><sup>2</sup>.</p>
          <p>With whole numbers there is a correction. By the theorem of Hermann Künneth, H<sub>n</sub>(X × Y) is the sum of all H<sub>i</sub>(X) ⊗ H<sub>j</sub>(Y) with <em>i</em> + <em>j</em> = <em>n</em>, plus all Tor(H<sub>i</sub>(X), H<sub>j</sub>(Y)) with <em>i</em> + <em>j</em> = <em>n</em> − 1. The second part is there only if both spaces have torsion with a common factor. The product of two projective planes shows it: H<sub>1</sub> is ℤ/2 ⊕ ℤ/2 and H<sub>2</sub> is ℤ/2, and the second part puts another ℤ/2 into H<sub>3</sub>, although neither factor has anything above dimension 1.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Two cycles have the same class when together they are the rim of something.</li>
          <li>Homology forgets the order in which loops are run. That makes it weaker than the group of loops, and possible to compute.</li>
          <li>The alternating sum of the Betti numbers is the Euler characteristic, however the space is cut up.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/chain-complexes" className={LINK}>The Boundary Operator</Link> for the calculation, <ModuleLink href="/topology/surfaces">Surfaces</ModuleLink> for the shapes, and <Link href="/algebraic-topology/products-and-duality" className={LINK}>Products and Duality</Link> for spaces that homology alone can’t tell apart.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
