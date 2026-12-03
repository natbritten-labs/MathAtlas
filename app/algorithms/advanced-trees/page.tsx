import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { BTreeDiskAccessVisualizer } from '@/components/Algorithms/BTreeDiskAccessVisualizer';
import { PersistentTreeExplorer } from '@/components/Algorithms/PersistentTreeExplorer';
import { FingerTreeBuilder } from '@/components/Algorithms/FingerTreeBuilder';
import { VanEmdeBoasVisualizer } from '@/components/Algorithms/VanEmdeBoasVisualizer';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Advanced Tree Structures | Algorithms',
  description:
    'Explore B-trees for disk optimization, persistent trees for version control, finger trees for deques, and van Emde Boas trees for O(log log U) integer operations.',
};

export default function AdvancedTreesPage() {
  return (
    <AlgorithmsPageLayout slug="advanced-trees">
      {/* Introduction */}
      <PageHeader title="Beyond Binary: Specialized Tree Structures" theme="teal">
        <p>
          Binary search trees are all-rounders. Each tree here beats them at one job: fewer disk
          reads, keeping every old version, fast access at both ends, or O(log log U) integer lookups.
        </p>
      </PageHeader>

      {/* Demo 1: B-Trees */}
      <section className="space-y-4">
        <SectionHeader
          title="B-Trees & Disk Access"
          theme="teal"
          description={
            <p className="mb-0">
              Pick an order (max children per node) and search for a value. Raise the order and
              watch the tree get shorter, cutting the disk reads a search needs.
            </p>
          }
        />
        <BTreeDiskAccessVisualizer />
        <DeepDive title="B-Trees & Disk Access" accentColor="indigo">
          <p>
            Binary search trees are fundamental, but specialized applications demand
            specialized structures. <strong>B-trees</strong> minimize disk accesses,
            <strong> persistent trees</strong> preserve history efficiently,
            <strong> finger trees</strong> provide fast access to both ends, and
            <strong> van Emde Boas trees</strong> achieve O(log log U) for integers.
          </p>
          <p>
            Each structure optimizes for a specific access pattern: disk I/O, immutability,
            double-ended queues, or integer predecessor queries. Understanding when to use
            each is the mark of an advanced algorithm designer.
          </p>
          <p>
            B-trees store many keys per node, minimizing the height and thus disk accesses.
            A B-tree of order m has at most m children per node. With m=100 and millions of
            keys, we need only 2-3 disk reads for any search. This powers databases like
            PostgreSQL and file systems like NTFS.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Persistent Trees */}
      <section className="space-y-4">
        <SectionHeader
          title="Persistent Trees"
          theme="teal"
          description={
            <p className="mb-0">
              Insert and delete keys, then click back through the version history or compare two
              versions. Each update copies only the path to the change; the rest is shared.
            </p>
          }
        />
        <PersistentTreeExplorer />
        <DeepDive title="Persistent Trees" accentColor="indigo">
          <p>
            <strong>Persistent</strong> (immutable) data structures preserve all previous versions.
            Using <strong>path copying</strong>, we create new nodes only along the path to the
            modified node, sharing unchanged subtrees. This gives O(log n) space per update
            instead of O(n) for full copies.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Finger Trees */}
      <section className="space-y-4">
        <SectionHeader
          title="Finger Trees"
          theme="teal"
          description={
            <p className="mb-0">
              Push and pop at either end and watch the prefix and suffix fingers change. Both ends
              of the sequence stay within immediate reach.
            </p>
          }
        />
        <FingerTreeBuilder />
        <DeepDive title="Finger Trees" accentColor="indigo">
          <p>
            Finger trees provide <strong>O(1) amortized</strong> access to both ends,
            <strong> O(log n)</strong> concatenation and splitting. They achieve this by
            maintaining &quot;fingers&quot; (direct pointers) to the ends, with a recursive
            middle structure. Perfect for implementing sequences and priority queues.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Van Emde Boas Trees */}
      <section className="space-y-4">
        <SectionHeader
          title="Van Emde Boas Trees"
          theme="teal"
          description={
            <p className="mb-0">
              Pick a universe size, insert some integers, then search or ask for a successor or
              predecessor. The recursion trace shows how few levels each query visits.
            </p>
          }
        />
        <VanEmdeBoasVisualizer />
        <DeepDive title="Van Emde Boas Trees" accentColor="indigo">
          <p>
            vEB trees achieve <strong>O(log log U)</strong> for insert, delete, search,
            successor, and predecessor on integers in [0, U-1]. They work by recursively
            splitting the universe into √U clusters of size √U. For U = 2<sup>32</sup>,
            this means at most 5 recursions!
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>B-trees</strong>: Wide nodes minimize disk accesses — O(log<sub>m</sub> n)</li>
          <li><strong>Persistent trees</strong>: Path copying preserves history in O(log n) space</li>
          <li><strong>Finger trees</strong>: O(1) ends, O(log n) split/concat</li>
          <li><strong>Van Emde Boas</strong>: O(log log U) by recursive universe splitting</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
