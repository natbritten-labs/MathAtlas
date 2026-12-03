import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { DecisionTreeBuilder } from '@/components/Algorithms/DecisionTreeBuilder';
import { EntropyVisualizer } from '@/components/Algorithms/EntropyVisualizer';
import { OptimalBSTBuilder } from '@/components/Algorithms/OptimalBSTBuilder';
import { SortingLowerBoundProof } from '@/components/Algorithms/SortingLowerBoundProof';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Information-Theoretic Bounds | Algorithms',
  description:
    'Discover why comparison-based sorting must be Ω(n log n) using entropy, decision trees, and adversary arguments.',
};

export default function InformationTheoryPage() {
  return (
    <AlgorithmsPageLayout slug="information-theory">
      {/* Introduction */}
      <PageHeader title="Information Theory Meets Algorithms" theme="violet">
        <p>
          How many questions do you need to find a needle in a haystack? Information theory gives a
          precise answer &mdash; the <strong>entropy</strong> &mdash; and with it, hard limits on how fast
          any algorithm can be.
        </p>
      </PageHeader>

      {/* Demo 1: Decision Tree Builder */}
      <section className="space-y-4">
        <SectionHeader
          title="Decision Trees and Lower Bounds"
          theme="violet"
          description={
            <p className="mb-0">
              Switch between binary search and sorting three elements. Each path from the root is
              one run of the algorithm, so compare the tree&apos;s depth with log₂ of its leaves.
            </p>
          }
        />
        <DecisionTreeBuilder />
        <DeepDive title="Decision Trees and Lower Bounds" accentColor="indigo">
          <p>
            This beautiful connection between information and computation reveals fundamental
            limits on what algorithms can achieve.
          </p>
          <p>
            Every comparison-based algorithm is a <strong>decision tree</strong>: internal
            nodes are comparisons, and leaves are outcomes. With n! possible orderings,
            a sorting tree needs depth at least ⌈log₂(n!)⌉.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Entropy Visualizer */}
      <section className="space-y-4">
        <SectionHeader
          title="Shannon Entropy"
          theme="violet"
          description={
            <p className="mb-0">
              Try the Uniform, Skewed, and Nearly Certain presets, or move the sliders. The more
              predictable the outcome, the lower the entropy.
            </p>
          }
        />
        <EntropyVisualizer />
        <DeepDive title="Shannon Entropy" accentColor="indigo">
          <p>
            Entropy <strong>H(X) = -Σ p(x) log₂ p(x)</strong> measures the average
            &quot;bits of surprise&quot; in a distribution. It&apos;s the theoretical minimum for
            the expected number of yes/no questions to identify an outcome.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Optimal BST Builder */}
      <section className="space-y-4">
        <SectionHeader
          title="Optimal Binary Search Trees"
          theme="violet"
          description={
            <p className="mb-0">
              Pick a frequency preset and compare the optimal tree&apos;s cost with a balanced
              tree&apos;s. Frequently searched keys move toward the root.
            </p>
          }
        />
        <OptimalBSTBuilder />
        <DeepDive title="Optimal Binary Search Trees" accentColor="indigo">
          <p>
            When some keys are accessed more frequently, a <strong>balanced</strong> BST
            isn&apos;t optimal. Dynamic programming finds the tree minimizing expected
            search cost — frequently accessed keys should be near the root.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Adversary Argument */}
      <section className="space-y-4">
        <SectionHeader
          title="The Adversary Argument"
          theme="violet"
          description={
            <p className="mb-0">
              Choose n, pick two elements, and press Ask. The adversary answers so as to keep as
              many orderings alive as possible &mdash; count how many questions you need.
            </p>
          }
        />
        <SortingLowerBoundProof />
        <DeepDive title="The Adversary Argument" accentColor="indigo">
          <p>
            An <strong>adversary</strong> proves lower bounds by answering each query
            to maximize remaining possibilities. If the adversary can always keep half
            the options, any algorithm needs ⌈log₂(n!)⌉ comparisons to sort.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>Decision trees</strong> model comparison-based algorithms</li>
          <li><strong>Entropy</strong> bounds expected comparisons from below</li>
          <li><strong>Optimal BSTs</strong> minimize cost for non-uniform distributions</li>
          <li><strong>Adversary arguments</strong> prove lower bounds constructively</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
