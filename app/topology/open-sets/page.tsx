import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { BuildTopology } from '@/components/Topology/OpenSets/BuildTopology';
import { TopologyBrowser } from '@/components/Topology/OpenSets/TopologyBrowser';
import { ClosureLab } from '@/components/Topology/OpenSets/ClosureLab';

export const metadata: Metadata = {
  title: 'Open Sets and Topological Spaces | Topology | MathAtlas',
  description:
    'The axioms of a topology checked live as you build one on a few points, all 355 topologies on four points enumerated and sorted up to relabelling, and interior, closure and boundary computed on finite spaces and the real line.',
};

const LINK = 'text-module hover:underline';

export default function OpenSetsPage() {
  return (
    <TopologyPageLayout slug="open-sets">
      <PageHeader title="Open Sets and Topological Spaces" theme="purple">
        <p>
          To say what continuous deformation means without measuring anything, topology keeps one piece of structure: which sets count as <strong>open</strong>. On the
          real line an open set is one that contains a little interval around each of its points, so it has no edge points of its own. Strip away the distances and keep
          only the rules such sets obey, and you get the definition of a <strong>topological space</strong>: a set X and a collection of subsets, called open, such that
          the empty set and X are open, any union of open sets is open, and the intersection of two open sets is open.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Build a Topology"
          theme="purple"
          description={
            <p>
              Choose which subsets of a few points are open by clicking them. The page checks the axioms on every click, and when one fails it shows the sets that break
              it. Close the family up to get the smallest topology containing your choice.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <BuildTopology />
        </ClientOnly>
        <DeepDive title="The axioms, and where they came from" accentColor="purple">
          <p>
            Arbitrary unions but only finite intersections: the asymmetry is forced by the real line. The intervals (−1/n, 1/n) are all open, but their intersection is the
            single point {'{0}'}, which is not. On a finite set the difference disappears, and it is enough to check unions and intersections of two sets at a time, which
            is what the demo does.
          </p>
          <p>
            Felix Hausdorff gave the first axioms for a topological space in <em>Grundzüge der Mengenlehre</em> (1914), in terms of neighbourhoods rather than open
            sets, and his axioms included the separation property now named after him: any two points have disjoint neighbourhoods. The definition by open sets
            used today, without Hausdorff’s separation axiom, was settled in the 1920s and 1930s, through work of Kazimierz Kuratowski, Pavel Alexandrov and others, and
            became standard through Bourbaki and through John Kelley’s textbook <em>General Topology</em> (1955). Kuratowski’s 1922 paper gave an equivalent route: start
            from a closure operation on sets obeying four rules (the closure of ∅ is ∅, every set lies in its closure, closing twice is closing once, and the closure of a
            union is the union of the closures), and call a set closed when it equals its closure.
          </p>
          <p>
            Closing up a family is how topologies are usually given in practice. A <strong>basis</strong> is a family whose unions are exactly the open sets: the open
            intervals for the line, the open discs for the plane. Any family at all generates a topology, the smallest one containing it, and that is the button here.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Every Topology on Four Points"
          theme="purple"
          description={
            <p>
              On n points there are only finitely many topologies, and the page finds them all by testing every family of subsets. Then it sorts them up to relabelling the
              points, which is homeomorphism for finite spaces, and draws each kind as a diagram of which points lie in the closure of which.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <TopologyBrowser />
        </ClientOnly>
        <DeepDive title="Finite topologies are partial orders, and why the counts are hard" accentColor="purple">
          <p>
            In a finite space each point x has a smallest open set containing it, U<sub>x</sub>, the intersection of all open sets around x. Write x ≤ y when y ∈ U<sub>x</sub>.
            This relation is reflexive and transitive, a <strong>preorder</strong>, and the topology can be read back from it: the open sets are exactly the sets that
            contain everything above each of their points. Topologies on a finite set and preorders on it are the same thing, as Pavel Alexandrov observed in 1937. The
            T₀ topologies, where any two points are told apart by some open set, correspond to partial orders, which is why the T₀ column agrees with the count of
            labelled partial orders.
          </p>
          <p>
            Separation axioms grade how well open sets tell points apart. T₀: for two points, some open set contains one and not the other. T₁: each point has an open set
            avoiding any other given point, which makes single points closed. Hausdorff (T₂): any two points have disjoint open neighbourhoods. On a finite set T₁ already
            forces every point to be open, so the discrete topology is the only Hausdorff one, as the table shows. The interesting finite spaces are all non-Hausdorff, and
            they are not just curiosities: Michael McCord showed in 1966 that every finite simplicial complex has a finite space with the same homotopy and homology groups.
          </p>
          <p>
            Nobody knows a formula for the number of topologies on n points. The sequence 1, 4, 29, 355, 6942, … (OEIS A000798) has been computed much further by
            counting preorders cleverly rather than testing families, and its logarithm to base 2 grows like n²/4 (Kleitman and Rothschild, 1970). The counts up to homeomorphism, 1, 3, 9, 33, 139, … (OEIS A001930), are harder still,
            since relabelling has to be divided out. The page’s brute force is fine up to four points and would already be slow at six.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Interior, Closure and Boundary"
          theme="purple"
          description={
            <p>
              Every set A has a largest open set inside it, its <strong>interior</strong>, and a smallest closed set containing it, its <strong>closure</strong>. What is in
              the closure but not the interior is the <strong>boundary</strong>. Compute all three on four points under any topology, or on the real line.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ClosureLab />
        </ClientOnly>
        <DeepDive title="Closed sets, limit points, and the rationals" accentColor="purple">
          <p>
            A set is <strong>closed</strong> when its complement is open. Closed is not the opposite of open: [0, 1) is neither, and ∅ and the whole space are both. A
            point lies in the closure of A exactly when every open set around it meets A; on the line, exactly when it is a limit of a sequence in A. That is why the
            missing point of (0, 1) ∪ (1, 2) and the endpoint of [0, 1) belong to the closure.
          </p>
          <p>
            The rationals are the extreme case. Every interval contains rationals and irrationals, so ℚ ∩ [0, 2] has empty interior and closure [0, 2], and every point of
            [0, 2] is a boundary point. A set whose closure is everything is called <strong>dense</strong>. Density is a topological property, which is why it appears in
            places far from geometry, for instance in approximation theorems of analysis; see <ModuleLink href="/real-analysis">Real Analysis</ModuleLink>.
          </p>
          <p>
            The boundary of A is the closure of A minus its interior. It is always closed, and it is the same for A and its complement, which matches the picture of a
            boundary as the edge shared by a region and its outside.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A topology says which sets are open: ∅ and the whole space, closed under all unions and finite intersections.</li>
          <li>There are 1, 4, 29 and 355 topologies on one to four labelled points, and 1, 3, 9 and 33 up to relabelling.</li>
          <li>On a finite set a topology is a preorder, and only the discrete topology is Hausdorff.</li>
          <li>Interior, closure and boundary are defined from open sets alone; on the line the rationals have empty interior and closure everything.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/metric-spaces" className={LINK}>
            Metric Spaces
          </Link>{' '}
          for open sets made from distances,{' '}
          <Link href="/topology/continuity" className={LINK}>
            Continuity
          </Link>{' '}
          for maps defined by open sets, and <ModuleLink href="/set-theory">Set Theory</ModuleLink> for unions, intersections and complements.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
