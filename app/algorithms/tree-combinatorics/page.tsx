import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { CatalanTreeEnumerator } from '@/components/Algorithms/CatalanTreeEnumerator';
import { GeneratingFunctionBuilder } from '@/components/Algorithms/GeneratingFunctionBuilder';
import { RecurrenceExplorer } from '@/components/Algorithms/RecurrenceExplorer';
import { PartitionLatticePlotter } from '@/components/Algorithms/PartitionLatticePlotter';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Combinatorics of Trees | Algorithms',
  description:
    'Explore Catalan numbers, generating functions, and the surprising connections between binary trees, Dyck paths, and parenthesizations.',
};

export default function TreeCombinatoricsPage() {
  return (
    <AlgorithmsPageLayout slug="tree-combinatorics">
      {/* Introduction */}
      <PageHeader title="Counting Trees and Structures" theme="emerald">
        <p>
          How many binary trees have n nodes? How many ways can you parenthesize an expression? Both
          questions lead to the <strong>Catalan numbers</strong>, one of the most common sequences in
          combinatorics.
        </p>
      </PageHeader>

      {/* Demo 1: Catalan Tree Enumerator */}
      <section className="space-y-4">
        <SectionHeader
          title="Catalan Structures and Bijections"
          theme="emerald"
          description={
            <p className="mb-0">
              Set n and click through the structures one by one. Each binary tree has a matching
              Dyck path and a matching set of balanced parentheses.
            </p>
          }
        />
        <CatalanTreeEnumerator />
        <DeepDive title="Catalan Structures and Bijections" accentColor="indigo">
          <p>
            The <strong>nth Catalan number</strong> C<sub>n</sub> counts binary trees with n internal
            nodes, Dyck paths of length 2n, and balanced parenthesizations with n pairs. These are
            all in <em>bijection</em> &mdash; select any structure and see its counterparts!
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Generating Function Builder */}
      <section className="space-y-4">
        <SectionHeader
          title="Generating Functions"
          theme="emerald"
          description={
            <p className="mb-0">
              Slide to show more terms of the series, then turn on the derivation to watch
              C(x) = 1 + x&middot;C(x)² turn into a formula for every Catalan number.
            </p>
          }
        />
        <GeneratingFunctionBuilder />
        <DeepDive title="Generating Functions" accentColor="indigo">
          <p>
            Even more remarkably, <strong>generating functions</strong> let us solve counting
            problems algebraically. Instead of counting directly, we encode counts as coefficients
            of a power series, then manipulate the series to extract formulas automatically.
          </p>
          <p>
            The generating function C(x) = Σ C<sub>n</sub>x<sup>n</sup> satisfies the equation
            C(x) = 1 + x·C(x)². Solving this quadratic algebraically derives the closed form
            for Catalan numbers &mdash; no counting required!
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Recurrence Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="Memoization as DAG"
          theme="emerald"
          description={
            <p className="mb-0">
              Pick Fibonacci, Catalan, or binomial, set n, and play the computation. Watch how few
              unique subproblems the memoized DAG actually needs.
            </p>
          }
        />
        <RecurrenceExplorer />
        <DeepDive title="Memoization as DAG" accentColor="indigo">
          <p>
            Many counting recurrences (Fibonacci, Catalan, binomial coefficients) have overlapping
            subproblems. <strong>Memoization</strong> transforms exponential recursive trees into
            polynomial DAGs. Watch the computation unfold and count the actual work done.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Partition Lattice */}
      <section className="space-y-4">
        <SectionHeader
          title="Set Partitions and Bell Numbers"
          theme="emerald"
          description={
            <p className="mb-0">
              Change the set size n. The Stirling triangle counts partitions by number of blocks,
              and each row adds up to a Bell number.
            </p>
          }
        />
        <PartitionLatticePlotter />
        <DeepDive title="Set Partitions and Bell Numbers" accentColor="indigo">
          <p>
            The <strong>Bell number</strong> B<sub>n</sub> counts ways to partition a set of n
            elements into non-empty subsets. The <strong>Stirling numbers</strong> S(n,k) refine
            this count by number of blocks. These appear in clustering and database optimization.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>Catalan numbers</strong> count trees, paths, parenthesizations, and more</li>
          <li><strong>Generating functions</strong> solve recurrences algebraically</li>
          <li><strong>Memoization</strong> exploits overlapping subproblems for efficiency</li>
          <li><strong>Bell and Stirling numbers</strong> count set partitions</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
