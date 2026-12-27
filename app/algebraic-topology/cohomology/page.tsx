import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { ColourWheelDemo } from '@/components/AlgebraicTopology/Cohomology/ColourWheelDemo';
import { ImpossibleStairsDemo } from '@/components/AlgebraicTopology/Cohomology/ImpossibleStairsDemo';
import { TorsionMovesDemo } from '@/components/AlgebraicTopology/Cohomology/TorsionMovesDemo';

export const metadata: Metadata = {
  title: 'Cohomology | Algebraic Topology | MathAtlas',
  description:
    'Build an impossible triangle from cubes and measure by how much it fails, colour a sheet with holes, and see the same number read forwards and backwards.',
};

export default function CohomologyPage() {
  return (
    <AlgebraicTopologyPageLayout slug="cohomology">
      <PageHeader title="Cohomology" theme="rose">
        <p>The famous impossible triangle is drawn without a single mistake. Look at any corner of it and all is well. Only when you go round once does it turn out that something can’t be. So the fault is nowhere in particular. Is there a mathematics for things that are right everywhere and wrong as a whole?</p>
      </PageHeader>

      <DemoSection title="Impossible Figures" try="Lay cubes until the drawing closes. Which closed drawings can be built, and which can’t?" demo={<ImpossibleStairsDemo />} minHeight={1100}>
        <Prose>
          Each step in the drawing says how much nearer or farther the next cube is. That is a rule on edges. A depth for every cube would be a rule on corners. If we have depths, the steps are their differences. But not every set of steps comes from depths. Add up the steps on the way round: if the total is not zero, no depths will do.
        </Prose>
        <Prose>
          Rules on edges, taken as equal when they differ by depths, form a group named H<sup>1</sup>, <em>cohomology</em>. The impossible triangle is not nonsense. It is an element of H<sup>1</sup> of a ring, and not the zero one.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement={<>Let X be a connected complex, and let <em>s</em> give a number to each directed edge, with opposite numbers for opposite directions. There is a rule <em>h</em> on corners with <em>s</em>(<em>uv</em>) = <em>h</em>(<em>v</em>) − <em>h</em>(<em>u</em>) for all edges exactly when <em>s</em> adds up to 0 along every closed walk.</>}>
          <p>If there is such an <em>h</em>, the sum along a walk is <em>h</em>(end) − <em>h</em>(beginning), and that is 0 for a closed walk.</p>
          <p>Conversely, choose a corner <em>o</em> and let <em>h</em>(<em>v</em>) be the sum of <em>s</em> along some walk from <em>o</em> to <em>v</em>. Two walks to <em>v</em> together, one of them backwards, make a closed walk with sum 0, so they give the same value. Adding the edge <em>uv</em> to a walk to <em>u</em> gives a walk to <em>v</em>, so <em>h</em>(<em>v</em>) = <em>h</em>(<em>u</em>) + <em>s</em>(<em>uv</em>).</p>
        </TheoremProof>
        <DeepDive title="The definition" accentColor="rose">
          <p>A <em>cochain</em> of dimension <em>k</em> is a rule <em>f</em> that gives a number to each cell of dimension <em>k</em>, and adds up over sums of cells. Its coboundary is the rule δ<em>f</em> on cells of dimension <em>k</em> + 1 with (δ<em>f</em>)(<em>c</em>) = <em>f</em>(∂<em>c</em>). Because ∂∂ = 0, also δδ = 0. Then</p>
          <Formula>H<sup>k</sup> = rules with δ<em>f</em> = 0 ⁄ rules of the form δ<em>g</em></Formula>
          <p>In dimension 1, δ<em>f</em> = 0 says that <em>f</em> adds up to 0 round each triangle. So <em>f</em> is right in every small place, and its class says whether it is right as a whole. A map X → Y takes rules on Y back to rules on X, so for cohomology all arrows turn round.</p>
          <p>Roger Penrose used multiplication in his article of 1992: there the numbers are ratios of distances, and he considers the class of the triangle in H<sup>1</sup> of a ring with positive numbers as coefficients. Taking logarithms turns that into addition.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Colour for Every Point" try="Draw a loop and read how often the colours run through the wheel. Move the holes, fill them, change their numbers." demo={<ColourWheelDemo />} minHeight={1000}>
        <Prose>
          Here is a more colourful kind of class. Give every point of a sheet a place on the colour wheel. Go round a loop, and the colours run through the wheel some whole number of times. Round a hole this number may be anything. Where there is no hole it must be 0, as the loop can be pulled in and a whole number can’t change little by little.
        </Prose>
        <Prose>
          So maps to a circle, up to bending, are the same as classes in H<sup>1</sup> with whole numbers. This holds for every space made of cells.
        </Prose>
        <DeepDive title="Flows, forms and integrals" accentColor="rose">
          <p>On a smooth manifold one can use calculus. The rules are then differential forms, δ becomes the derivative d of forms, and the value of a form on a cell is its integral. That δ and ∂ belong together is Stokes’ theorem. Georges de Rham proved in 1931 that closed forms modulo derivatives of forms give the same groups as rules on cells do, with real numbers as coefficients.</p>
          <p>For the sheet with holes, the class of the colours is the derivative of the angle, a closed form that is not the derivative of any function on the sheet. Its integrals round the holes are the numbers in the demo, times 2π. See <ModuleLink href="/hodge-conjecture/integrals-that-see-holes">Integrals That See Holes</ModuleLink>.</p>
          <p>For the circle one step up there is nothing as simple. The space whose maps classify H<sup>2</sup> is the infinite complex projective space, and in general there is a space K(ℤ, <em>n</em>) for each <em>n</em>, whose maps give H<sup>n</sup>.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Where the Twist Goes" try="Choose how often the rim runs round, and a value for the disc. Can a rule on the loop explain it?" demo={<TorsionMovesDemo />} minHeight={900}>
        <Prose>
          Is cohomology just homology written backwards? Nearly. The matrices are the same, with rows and columns swapped. The number of holes comes out equal in each dimension. But the twists move: torsion that sits in dimension <em>k</em> in homology sits in dimension <em>k</em> + 1 in cohomology.
        </Prose>
        <Formula>H<sup>k</sup>(X) ≅ ℤ<sup>b</sup> ⊕ torsion of H<sub>k−1</sub>(X), with <em>b</em> = rank H<sub>k</sub>(X)</Formula>
        <Prose>
          If it carries no more than that, why bother? Because rules can be multiplied, and sums of cells can’t. What this adds is the topic of <Link href="/algebraic-topology/products-and-duality" className={LINK}>Products and Duality</Link>.
        </Prose>
        <DeepDive title="The universal coefficient theorem" accentColor="rose">
          <p>For any space X and any abelian group G of coefficients there is an exact sequence 0 → Ext(H<sub>k−1</sub>(X), G) → H<sup>k</sup>(X; G) → Hom(H<sub>k</sub>(X), G) → 0. The map on the right evaluates a rule on cycles. The sequence splits, though not in a natural way. For G = ℤ and finitely generated homology, Hom sees only the free part and Ext(ℤ/<em>p</em>, ℤ) = ℤ/<em>p</em>, and this gives the formula above.</p>
          <p>For a finite complex this can be read off the reduced matrix. Where ∂ sends a cell <em>D</em> to <em>d</em> times <em>a</em>, δ sends the rule “1 on <em>a</em>” to <em>d</em> times the rule “1 on <em>D</em>”. In homology the ℤ/<em>d</em> is attached to <em>a</em>, in cohomology to <em>D</em>, one dimension higher.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Cohomology measures how something that is right in every small place can fail as a whole.</li>
          <li>A map to the circle, up to bending, is a class in H<sup>1</sup>.</li>
          <li>Homology and cohomology have the same ranks, but torsion moves up one dimension.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/homology" className={LINK}>Homology</Link> for the other side, <ModuleLink href="/hodge-conjecture">The Hodge Conjecture</ModuleLink> for cohomology made of integrals, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for the angle round a hole.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
