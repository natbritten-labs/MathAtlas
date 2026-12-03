import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { MonoidExplorer } from '@/components/Algorithms/MonoidExplorer';
import { FoldAlgebraStepper } from '@/components/Algorithms/FoldAlgebraStepper';
import { SegmentTreeMonoidBuilder } from '@/components/Algorithms/SegmentTreeMonoidBuilder';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Algebraic Foundations | Algorithms',
  description:
    'Discover the hidden algebraic structures in algorithms: monoids, semigroups, and how they power segment trees and parallel computation.',
};

export default function AlgebraicFoundationsPage() {
  return (
    <AlgorithmsPageLayout slug="algebraic-foundations">
      {/* Introduction */}
      <PageHeader title="The Algebra Hiding in Your Data Structures" theme="indigo">
        <p>
          Data structures aren&apos;t just containers &mdash; they have <strong>algebraic structure</strong>.
          One simple idea, the <strong>monoid</strong>, explains why folds run in parallel and why one
          segment tree works for many operations.
        </p>
      </PageHeader>

      {/* Demo 1: Monoid Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="Exploring Monoids"
          theme="indigo"
          description={
            <p className="mb-0">
              Pick a monoid, enter your own values if you like, and watch the fold combine them one
              step at a time. Try Sum, Max, GCD, and String: only the operation changes.
            </p>
          }
        />
        <MonoidExplorer />
        <DeepDive title="Exploring Monoids" accentColor="indigo">
          <p>
            The key concept is the <strong>monoid</strong>: a set with an associative operation and an identity
            element. This simple abstraction appears everywhere: segment trees, parallel reduction, prefix sums,
            and even distributed computing. Once you see it, you&apos;ll recognize it throughout computer science.
          </p>
          <p>
            A <strong>monoid</strong> is a set with an associative binary operation and an identity element.
            Common examples: (numbers, +, 0), (numbers, max, -∞), (strings, concat, &quot;&quot;). Try different
            monoids and see how the fold operation works with each.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Fold Algebra */}
      <section className="space-y-4">
        <SectionHeader
          title="Left Fold, Right Fold, and Parallelism"
          theme="indigo"
          description={
            <p className="mb-0">
              Choose a fold direction and step or play through it. Left, right, and parallel folds
              all reach the same answer, but the parallel fold needs only O(log n) depth.
            </p>
          }
        />
        <FoldAlgebraStepper />
        <DeepDive title="Left Fold, Right Fold, and Parallelism" accentColor="indigo">
          <p>
            <strong>Associativity</strong> means we can group operations any way we want and get the same
            result. Watch how left-to-right folding, right-to-left folding, and parallel folding all compute
            the same answer &mdash; but parallel folding uses only O(log n) depth instead of O(n).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Segment Tree */}
      <section className="space-y-4">
        <SectionHeader
          title="Segment Trees Over Any Monoid"
          theme="indigo"
          description={
            <p className="mb-0">
              Set a left and right bound and press Show Query Path. Then switch the operation from
              Sum to Max to GCD: the tree and the path stay exactly the same.
            </p>
          }
        />
        <SegmentTreeMonoidBuilder />
        <DeepDive title="Segment Trees Over Any Monoid" accentColor="indigo">
          <p>
            A <strong>segment tree</strong> answers range queries in O(log n) time. The key insight: the
            same tree structure works for <em>any</em> monoid! Swap the operation from Sum to Max to GCD,
            and the algorithm remains identical. This is the power of algebraic abstraction.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>A <strong>monoid</strong> has an associative operation and identity element</li>
          <li>Associativity enables <strong>parallelism</strong>: group operations any way</li>
          <li>Segment trees are <strong>monoid-agnostic</strong>: same structure, any operation</li>
          <li>This pattern appears in prefix sums, distributed computing, and beyond</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
