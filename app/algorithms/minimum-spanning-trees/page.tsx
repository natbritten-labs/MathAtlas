import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MstBuildDemo } from '@/components/Algorithms/SpanningTrees/MstBuildDemo';
import { CutPropertyDemo } from '@/components/Algorithms/SpanningTrees/CutPropertyDemo';
import { ClusterDemo } from '@/components/Algorithms/SpanningTrees/ClusterDemo';

export const metadata: Metadata = {
  title: 'Minimum Spanning Trees | Algorithms | MathAtlas',
  description:
    'Run Kruskal’s and Prim’s algorithms on points you drag, test the cut property on any split you choose, and find clusters by cutting the longest edges of a minimum spanning tree.',
};

const LINK = 'text-module hover:underline';

export default function MinimumSpanningTreesPage() {
  return (
    <AlgorithmsPageLayout slug="minimum-spanning-trees">
      <div className="space-y-12">
        <PageHeader title="Minimum Spanning Trees">
          <p>
            To join a set of towns to an electricity network, every town must be connected to every other, directly or through others, and cable costs money. The cheapest network
            never contains a cycle, since removing any cable from a cycle keeps everything connected and saves its cost. So the answer is a tree that spans every town, of least total
            length: a minimum spanning tree. Among the many possible trees (for n towns all joined to each other, Cayley’s formula counts nⁿ⁻² of them), two simple greedy rules find
            the best.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Kruskal and Prim"
            description={<p>Step through both algorithms on the same points. Drag points to change the distances and run again.</p>}
          />
          <ClientOnly minHeight={680}>
            <MstBuildDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Kruskal’s algorithm (Joseph Kruskal, 1956) sorts the edges and keeps each one that joins two separate pieces; telling whether two points are already in the same piece is the
            job of a <ModuleLink href="/data-structures/union-find">union–find structure</ModuleLink>, which makes the check nearly constant time, so sorting dominates and the total is O(E log E). Prim’s algorithm (Robert Prim, 1957, found
            earlier by Vojtěch Jarník in 1930) grows one tree, using a priority queue exactly as Dijkstra’s algorithm does, in O(E log V). The oldest method is Otakar Borůvka’s, from
            1926, devised for planning an electricity network in Moravia: in each round every piece adds its shortest outgoing edge, so the number of pieces at least halves.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Why Greed Works: the Cut Property"
            description={
              <p>
                Split the points into two groups any way you like. Of the edges crossing between the groups, the shortest is always in the minimum spanning tree. Try to find a split
                where it is not.
              </p>
            }
          />
          <ClientOnly minHeight={600}>
            <CutPropertyDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="the cut property"
            statement={
              <>
                Suppose all edge weights are different. For any split of the vertices into two non-empty groups, the lightest edge crossing between them belongs to every minimum
                spanning tree.
              </>
            }
          >
            <p>
              Let e be the lightest crossing edge and suppose a minimum spanning tree T does not contain it. Adding e to T makes a cycle. The cycle crosses from one group to the
              other along e, so to get back it must cross again along some other edge f, which is heavier than e. Removing f from T + e breaks the cycle and leaves a spanning tree
              lighter than T, a contradiction. (With equal weights the same argument shows that some minimum spanning tree contains e.)
            </p>
          </TheoremProof>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Both algorithms are this theorem applied over and over. Each edge Kruskal keeps is the lightest crossing the split between its piece and everything else; each edge Prim adds
            is the lightest crossing the split between its tree and the rest. So every edge either one chooses belongs to the minimum spanning tree.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Clustering by Cutting the Tree"
            description={
              <p>
                Delete the k − 1 longest edges of the tree and it falls into k groups. Choose k, generate new clumps of points, or add a bridge of points between two clumps.
              </p>
            }
          />
          <ClientOnly minHeight={680}>
            <ClusterDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            These groups are exactly the ones found by single-linkage clustering, which keeps merging the two groups whose closest members are nearest (John Gower and Gavin Ross
            pointed out the connection in 1969). Among all ways of splitting the points into k groups, it maximises the smallest distance between points in different groups. It also
            shows why that goal can mislead: a thin trail of points joins any two clumps.
          </p>
          <DeepDive title="How fast can a minimum spanning tree be found?" accentColor="indigo">
            <p>
              The answer is not known exactly. David Karger, Philip Klein and Robert Tarjan found a randomised algorithm in 1995 that takes O(E) time on average, using random sampling
              and Borůvka rounds. The fastest known deterministic algorithm, Bernard Chazelle’s from 2000, takes O(E·α(E, V)) time, where α is the inverse Ackermann function, which is
              at most 4 for any graph that could ever be stored. Seth Pettie and Vijaya Ramachandran then described a deterministic algorithm in 2002 that is provably optimal, yet
              nobody knows what its running time is: it is somewhere between linear and Chazelle’s bound.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>A minimum spanning tree connects every vertex at least total cost; Kruskal’s and Prim’s algorithms find one greedily in O(E log V) time.</li>
            <li>The cut property makes greed safe: the lightest edge across any split belongs to the minimum spanning tree.</li>
            <li>Kruskal’s algorithm needs a fast way to tell whether two vertices are already connected; Prim’s uses a priority queue, like Dijkstra’s.</li>
            <li>Removing the longest k − 1 tree edges gives single-linkage clustering into k groups.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/greedy-algorithms" className={LINK}>
              Greedy Algorithms
            </Link>{' '}
            for greedy rules that fail,{' '}
            <Link href="/algorithms/shortest-paths" className={LINK}>
              Shortest Paths
            </Link>
            , and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for trees and Cayley’s formula.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
