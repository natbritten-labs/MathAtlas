import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { UnionFindStepper } from '@/components/Algorithms/UnionFindStepper';
import { AckermannExplorer } from '@/components/Algorithms/AckermannExplorer';
import { PathCompressionDemo } from '@/components/Algorithms/PathCompressionDemo';
import { UnionFindApplications } from '@/components/Algorithms/UnionFindApplications';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Union-Find & Inverse Ackermann | Algorithms',
  description:
    'Master the Union-Find data structure with path compression and union by rank, achieving O(α(n)) amortized time.',
};

export default function UnionFindPage() {
  return (
    <AlgorithmsPageLayout slug="union-find">
      {/* Introduction */}
      <PageHeader title="Nearly Constant-Time Set Operations" theme="cyan">
        <p>
          <strong>Union-Find</strong> keeps track of which items belong together. Two simple tricks
          make its operations so fast that, for any real input, they are effectively constant time.
        </p>
      </PageHeader>

      {/* Demo 1: Union-Find Stepper */}
      <section className="space-y-4">
        <SectionHeader
          title="Union-Find Operations"
          theme="cyan"
          description={
            <p className="mb-0">
              Pick x and y, then press Union to merge their sets or Find to walk up to the root.
              Toggle path compression and watch finds flatten the trees.
            </p>
          }
        />
        <UnionFindStepper />
        <DeepDive title="Union-Find Operations" accentColor="indigo">
          <p>
            The <strong>Union-Find</strong> (or Disjoint Set Union) data structure maintains
            a collection of disjoint sets with incredibly fast operations: union two sets,
            or find which set an element belongs to.
          </p>
          <p>
            With <strong>path compression</strong> and <strong>union by rank</strong>,
            Union-Find achieves O(α(n)) amortized time per operation, where α is the
            <strong> inverse Ackermann function</strong> — a function that grows so slowly
            it&apos;s effectively constant for all practical inputs.
          </p>
          <p>
            Perform <strong>Find</strong> and <strong>Union</strong> operations interactively.
            Watch how trees form and flatten. Toggle path compression to see its effect
            on tree structure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Ackermann Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="The Ackermann Function"
          theme="cyan"
          description={
            <p className="mb-0">
              Click cells in the table to see how fast A(m, n) explodes. Its inverse α(n) is at
              most 4 for any input you could ever store.
            </p>
          }
        />
        <AckermannExplorer />
        <DeepDive title="The Ackermann Function" accentColor="indigo">
          <p>
            The Ackermann function A(m, n) grows faster than any primitive recursive function.
            Its inverse α(n) grows so slowly that α(10<sup>80</sup>) = 4. This is why
            O(α(n)) is effectively O(1).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Path Compression */}
      <section className="space-y-4">
        <SectionHeader
          title="Path Compression Analysis"
          theme="cyan"
          description={
            <p className="mb-0">
              Set the number of elements and unions, then switch path compression on and off.
              Compare the total path lengths in the two runs.
            </p>
          }
        />
        <PathCompressionDemo />
        <DeepDive title="Path Compression Analysis" accentColor="indigo">
          <p>
            Compare Union-Find with and without path compression. See how compression
            dramatically reduces total path lengths across a sequence of operations,
            leading to the O(α(n)) amortized bound.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Applications */}
      <section className="space-y-4">
        <SectionHeader
          title="Real Applications"
          theme="cyan"
          description={
            <p className="mb-0">
              Step through <strong>Kruskal&apos;s MST algorithm</strong> as it skips edges that would
              close a cycle, or switch to <strong>connected components</strong> and click grid cells
              to reshape the regions.
            </p>
          }
        />
        <UnionFindApplications />
        <DeepDive title="Real Applications" accentColor="indigo">
          <p>
            Union-Find powers <strong>Kruskal&apos;s MST algorithm</strong> (detecting cycles)
            and <strong>connected component</strong> detection. See both in action!
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>Union by rank</strong>: attach smaller trees under larger ones</li>
          <li><strong>Path compression</strong>: flatten trees during find operations</li>
          <li><strong>O(α(n))</strong>: effectively O(1) for all practical purposes</li>
          <li><strong>Applications</strong>: MST algorithms, connected components, equivalence classes</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
