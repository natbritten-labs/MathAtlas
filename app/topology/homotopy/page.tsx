import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { StraightLineHomotopy } from '@/components/Topology/Homotopy/StraightLineHomotopy';
import { ContractibleSpaces } from '@/components/Topology/Homotopy/ContractibleSpaces';
import { SameHoles } from '@/components/Topology/Homotopy/SameHoles';

export const metadata: Metadata = {
  title: 'Homotopy | Topology | MathAtlas',
  description:
    'Deform one path into another: the straight-line homotopy scrubbed live and blocked by a puncture, contractible regions and trees shrunk to a point, and shapes with the same holes squeezed down to the same bouquet of circles.',
};

const LINK = 'text-module hover:underline';

export default function HomotopyPage() {
  return (
    <TopologyPageLayout slug="homotopy">
      <PageHeader title="Homotopy" theme="purple">
        <p>
          A homeomorphism asks for a perfect match between two spaces. A <strong>homotopy</strong> asks for less: a continuous deformation of one map into another, through a
          family of maps indexed by a time s from 0 to 1. Homotopy cannot tell a disc from a point, or a letter P from a circle, but it still sees holes. That trade, giving up
          fine detail for something computable, is the start of algebraic topology.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Sliding One Path Into Another"
          theme="purple"
          description={
            <p>
              Two paths from A to B. Slide each point of the sky path straight towards the matching point of the amber one. In the plane this always works; put a hole in the plane and
              it may not.
            </p>
          }
        />
        <ClientOnly minHeight={660}>
          <StraightLineHomotopy />
        </ClientOnly>
        <DeepDive title="Homotopies, and why the winding number decides" accentColor="purple">
          <p>
            A homotopy between maps f, g : X → Y is a continuous map H : X × [0, 1] → Y with H(x, 0) = f(x) and H(x, 1) = g(x). For paths with fixed ends we also ask that
            H(0, s) = A and H(1, s) = B for every s. In any convex set, H(t, s) = (1 − s)γ₀(t) + sγ₁(t) is such a homotopy, because every segment between two points of the set
            stays in it.
          </p>
          <p>
            In the plane with a point p removed, the straight-line formula fails as soon as one of the segments passes through p, but another homotopy may still exist. The test is
            the loop that runs along γ₀ and back along γ₁. The paths are homotopic with ends fixed exactly when that loop winds zero times round p. One direction is easy: winding
            numbers do not change under homotopy (see{' '}
            <Link href="/topology/winding-numbers" className={LINK}>
              Winding Numbers and Degree
            </Link>
            ). The other is the calculation of the fundamental group of the circle.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Shrinking to a Point"
          theme="purple"
          description={
            <p>
              A space is <strong>contractible</strong> when the identity map is homotopic to a constant: the whole space can be shrunk to one of its points without leaving it. Drag the
              centre of a region, or grow a tree, and watch where shrinking succeeds.
            </p>
          }
        />
        <ClientOnly minHeight={660}>
          <ContractibleSpaces />
        </ClientOnly>
        <DeepDive title="Star-shaped, contractible, and not" accentColor="purple">
          <p>
            A region is star-shaped about c when every segment from c to a point of the region stays inside. Then H(x, s) = (1 − s)x + sc contracts it. The centres that work form
            the kernel, which for a polygon is the intersection of the inner half-planes of its edges. A star has a pentagonal kernel; a crescent has none, but it is still
            contractible, since it is homeomorphic to a disc. Contractible is a topological property and star-shaped is not.
          </p>
          <p>
            A tree is contractible: send each point back along the unique path to the root, at a speed proportional to its distance. A graph with a cycle is not, and neither is the
            circle, though proving it needs a tool that sees the hole. The fundamental group is that tool: a contractible space has every loop shrinkable, and the circle has a loop
            that is not. The sphere is also not contractible, but its loops all shrink; telling it apart from a point takes higher homotopy groups (see{' '}
            <ModuleLink href="/algebraic-topology/higher-homotopy">Algebraic Topology</ModuleLink>).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Same Holes, Same Homotopy Type"
          theme="purple"
          description={
            <p>
              Pick two shapes. Each is squeezed onto its centre line, then a spanning tree is pulled into one point. What is left is a bouquet of circles, one for each loop the graph
              has.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <SameHoles />
        </ClientOnly>
        <DeepDive title="Homotopy equivalence and graphs" accentColor="purple">
          <p>
            Spaces X and Y are homotopy equivalent when there are maps f : X → Y and g : Y → X with g ∘ f homotopic to the identity of X and f ∘ g homotopic to the identity of Y. A{' '}
            <em>deformation retraction</em> of X onto a subspace A, a homotopy from the identity of X to a map onto A that keeps A fixed throughout, is the most common way to find
            one. A thick letter retracts onto its centre line, an annulus onto its core circle, and a punctured plane onto a circle around the puncture.
          </p>
          <p>
            For a connected graph, collapsing a spanning tree (a contractible subgraph) to a point is a homotopy equivalence, and what remains is a bouquet of E − V + 1 circles.
            Since bouquets of different sizes have different fundamental groups (free groups on different numbers of letters), two connected graphs are homotopy equivalent exactly
            when they have the same E − V + 1. The letter P, the letter A, the annulus and the circle all have one loop; B, the theta graph and the figure eight have two.
          </p>
          <p>
            <strong>History.</strong> The word homotopy is usually traced to Max Dehn and Poul Heegaard’s encyclopedia article of 1907; Poincaré had already used deformations of
            loops in <em>Analysis Situs</em> (1895). Witold Hurewicz introduced homotopy equivalence, and with it the idea of homotopy type, in 1935. In{' '}
            <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink> the same ideas become a foundation for mathematics, with paths standing for proofs of equality.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A homotopy is a continuous family of maps; in a convex set the straight-line homotopy joins any two paths with the same ends.</li>
          <li>In a punctured plane two paths are homotopic exactly when the loop formed by one and the other reversed winds zero times round the hole.</li>
          <li>Contractible spaces shrink to a point: discs, star-shaped regions, trees. A circle and a graph with a cycle do not.</li>
          <li>Homotopy equivalence sees holes, not shape: a connected graph is equivalent to a bouquet of E − V + 1 circles.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/fundamental-group" className={LINK}>
            The Fundamental Group
          </Link>{' '}
          for loops up to homotopy, <ModuleLink href="/homotopy-type-theory/equality-is-a-space">Homotopy Type Theory</ModuleLink> for homotopy as logic,{' '}
          <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink> for invariants that homotopy cannot change, and{' '}
          <ModuleLink href="/graph-theory/trees">Graph Theory</ModuleLink> for spanning trees.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
