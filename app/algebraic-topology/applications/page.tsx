import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { NecklaceDemo } from '@/components/AlgebraicTopology/Uses/NecklaceDemo';
import { RobotArmsDemo } from '@/components/AlgebraicTopology/Uses/RobotArmsDemo';
import { TwoCartsDemo } from '@/components/AlgebraicTopology/Uses/TwoCartsDemo';
import { WeatherDemo } from '@/components/AlgebraicTopology/Uses/WeatherDemo';

export const metadata: Metadata = {
  title: 'Applications | Algebraic Topology | MathAtlas',
  description:
    'Paint two weather maps and find two opposite places that agree on both, split a necklace fairly, drive a robot arm through its space of positions, and swap two carts.',
};

export default function ApplicationsPage() {
  return (
    <AlgebraicTopologyPageLayout slug="applications">
      <PageHeader title="Applications" theme="rose">
        <p>Somewhere on Earth, at this moment, there are two exactly opposite places with the same temperature and the same air pressure. Nobody has to measure anything to know it. What else can be known like that? Fair shares, robots and railway yards, to begin with.</p>
      </PageHeader>

      <DemoSection title="Two Places with the Same Weather" try="Paint hot and cold, high and low. The pair of places moves, but it never goes away." demo={<WeatherDemo />} minHeight={1100}>
        <Prose>
          The statement is true for any two quantities that change continuously over the globe. With three it would be false. Karol Borsuk proved it in 1933 and gave Stanisław Ulam the credit for the question.
        </Prose>
        <TheoremProof kind="Theorem" name="Borsuk and Ulam" accent="rose" statement={<>Let <em>f</em> : S<sup>n</sup> → ℝ<sup>n</sup> be continuous. Then <em>f</em>(<em>x</em>) = <em>f</em>(−<em>x</em>) for some <em>x</em>.</>}>
          <p>If not, <em>g</em>(<em>x</em>) = (<em>f</em>(<em>x</em>) − <em>f</em>(−<em>x</em>)) divided by its length is a continuous map from S<sup>n</sup> to S<sup>n−1</sup> with <em>g</em>(−<em>x</em>) = −<em>g</em>(<em>x</em>). For <em>n</em> = 1 this is impossible, because S<sup>0</sup> is two points, and S<sup>1</sup> is connected. Let <em>n</em> ≥ 2.</p>
          <p>As <em>g</em> respects opposite points, it gives a map ḡ from the projective space ℝP<sup>n</sup> to ℝP<sup>n−1</sup>. Take a path on S<sup>n</sup> from <em>x</em> to −<em>x</em>. It goes to a path from <em>g</em>(<em>x</em>) to −<em>g</em>(<em>x</em>). So ḡ sends a loop that lifts to an open path to another of the same kind. For the class <em>a</em> in H<sup>1</sup>(ℝP<sup>n−1</sup>; ℤ/2) that is 1 on such loops, the class ḡ<sup>∗</sup>(<em>a</em>) is therefore the same class <em>b</em> of ℝP<sup>n</sup>.</p>
          <p>In ℝP<sup>n</sup> the product of <em>n</em> copies of <em>b</em> is not zero. This follows from duality: <em>n</em> hyperplanes in general position meet in one point. In ℝP<sup>n−1</sup> the product of <em>n</em> copies of <em>a</em> lies in H<sup>n</sup>, which is 0. But ḡ<sup>∗</sup> respects products and sends <em>a</em><sup>n</sup> = 0 to <em>b</em><sup>n</sup> ≠ 0. That can’t be.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="A Fair Necklace" try="Drag the white dot to a place where the two lines cross, or cut the string by hand." demo={<NecklaceDemo />} minHeight={1050}>
        <Prose>
          Two thieves have an open necklace with beads of several kinds, an even number of each. They want to cut as seldom as possible and still share every kind equally. With <em>k</em> kinds, <em>k</em> cuts are always enough. If all beads of a kind hang together, fewer than <em>k</em> won’t do.
        </Prose>
        <Prose>
          With two kinds, every way to cut is a point on a ball. On one line red is shared fairly, on the other blue is. Each line meets every path from a point to its opposite, and so they have to cross.
        </Prose>
        <DeepDive title="From beads to a sphere" accentColor="rose">
          <p>Let the string have length 1 and allow cuts through beads at first. A point (x<sub>0</sub>, …, x<sub>k</sub>) of S<sup>k</sup> has squares that add up to 1. Cut the string into <em>k</em> + 1 pieces with these squares as lengths, and give piece <em>i</em> to the first thief if x<sub>i</sub> is positive and to the second if it is negative. Let <em>f</em> say how much of each of the <em>k</em> kinds the first one gets. This is continuous, because a piece changes hands only when its length is 0.</p>
          <p>The opposite point swaps the thieves. By the theorem there is a point with <em>f</em>(<em>x</em>) = <em>f</em>(−<em>x</em>): both get the same amount of each kind. That takes at most <em>k</em> cuts.</p>
          <p>If a cut goes through a bead of some kind, then, as the number of beads that each should get is a whole number, another cut goes through a bead of the same kind or the cut was not needed there. Two such cuts can be moved together, one bead losing what the other gains, until they lie between beads. The result was first proved by Charles Goldberg and Douglas West in 1985, and the proof with Borsuk and Ulam’s theorem is due to Noga Alon and West in 1986. For halving things in space with one flat cut see <ModuleLink href="/convexity-and-polytopes/three-theorems-about-crowds">Everything Balances Somewhere</ModuleLink>.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Space of a Robot Arm" try="Drag the chain, or drag the point on its space of positions. Change a length until the space changes shape." demo={<RobotArmsDemo />} minHeight={1050}>
        <Prose>
          A chain of rods with its ends held can take many positions. Collect them all, one point for each, and you have a new space. For four rods it consists of curves, for five it is a surface, and its holes are worked out from the lengths alone. If it is in two pieces, there are positions that no motion will ever join.
        </Prose>
        <Formula>the shape can change only where l<sub>1</sub> ± l<sub>2</sub> ± … ± l<sub>n</sub> = 0 for some choice of signs</Formula>
        <Prose>
          As long as no choice of signs makes that sum 0, the space of positions is a smooth manifold and small changes of the lengths do nothing to its shape. At the critical lengths it is pinched in a point, and past them it has a different shape.
        </Prose>
        <DeepDive title="Holes from lengths" accentColor="rose">
          <p>Let the lengths be l<sub>1</sub>, …, l<sub>n</sub>, no signed sum of them zero. Call a set of rods <em>short</em> if its total is less than half of the whole. Let the longest rod be fixed as the base, and let a<sub>k</sub> be the number of short sets with <em>k</em> + 1 rods that contain the longest one. Then the space of closed chains in the plane, up to moving it, has b<sub>k</sub> = a<sub>k</sub> + a<sub>n−3−k</sub>. A formula of this kind was found by Kevin Walker in the 1980s, and the general theorem was proved by Michael Farber and Dirk Schütz in 2007.</p>
          <p>For five equal rods, only the longest itself and the four pairs with it are short: a<sub>0</sub> = 1 and a<sub>1</sub> = 4. So the numbers are 1, 8, 1, and the space is a surface with four handles. Holes matter for control as well. Farber showed in 2003 that a rule which says how to move from any position to any other, and depends continuously on both, exists only if the space can be shrunk to a point.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Two Carts on a Track" try="Bring each cart to where the other one was. Watch the path on the space of positions." demo={<TwoCartsDemo />} minHeight={950}>
        <Prose>
          Two carts on a straight track can never change places. Add a siding and they can. All positions of the two carts together make a surface with a hole where they would crash. A full tour of the carts goes round the hole, and swapping them is half of a tour. Warehouses with many vehicles are planned in such spaces, and the loops in them are braids.
        </Prose>
        <Prose>
          Holes can be looked for in measurements as well, by joining points that lie close together and watching which holes last. That is persistent homology, and <ModuleLink href="/tda">Topological Data Analysis</ModuleLink> is about nothing else.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Every pair of continuous quantities on a globe takes equal values at some two opposite places.</li>
          <li>Turn a problem into a map between spheres, and a theorem can solve it at one stroke. The necklace is an example.</li>
          <li>The positions of a machine form a space, and its holes say what the machine can and can’t do.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/products-and-duality" className={LINK}>Products and Duality</Link> for the product used in the proof, <ModuleLink href="/topology/applications">Applications</ModuleLink> in the Topology module for more uses, and <ModuleLink href="/convexity-and-polytopes/adding-shapes">Adding Shapes</ModuleLink> for steering a robot among obstacles.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
