import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { RecursionTreeAnimator } from '@/components/Algorithms/RecursionTreeAnimator';
import { MasterTheoremVisualizer } from '@/components/Algorithms/MasterTheoremVisualizer';
import { GeometricSeriesBuilder } from '@/components/Algorithms/GeometricSeriesBuilder';
import { AkraBazziExplorer } from '@/components/Algorithms/AkraBazziExplorer';
import { RecurrenceSolver } from '@/components/Algorithms/RecurrenceSolver';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Recurrences & Master Theorem | Algorithms',
  description:
    'Master the analysis of divide-and-conquer algorithms through recursion trees, the Master Theorem, and characteristic equations.',
};

export default function RecurrencesPage() {
  return (
    <AlgorithmsPageLayout slug="recurrences">
      {/* Introduction */}
      <PageHeader title="Analyzing Recursive Algorithms" theme="amber">
        <p>
          Divide-and-conquer algorithms split a problem, solve the pieces, and combine the results.
          A <strong>recurrence relation</strong> like T(n) = aT(n/b) + f(n) captures their cost, and
          the demos below show how to solve one.
        </p>
      </PageHeader>

      {/* Demo 1: Recursion Tree Animator */}
      <section className="space-y-4">
        <SectionHeader
          title="Recursion Tree Visualization"
          theme="amber"
          description={
            <p className="mb-0">
              Pick a preset like Merge Sort or Strassen, or set a, b, and d yourself. Watch where the
              work piles up: at the root, at the leaves, or evenly across the levels.
            </p>
          }
        />
        <RecursionTreeAnimator />
        <DeepDive title="Recursion Tree Visualization" accentColor="indigo">
          <p>
            Every divide-and-conquer recurrence T(n) = aT(n/b) + f(n) corresponds to a
            <strong> recursion tree</strong>. At each level, the problem splits into <em>a</em>{' '}
            subproblems of size <em>n/b</em>. Watch how work distributes across levels!
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Master Theorem Visualizer */}
      <section className="space-y-4">
        <SectionHeader
          title="The Master Theorem"
          theme="amber"
          description={
            <p className="mb-0">
              Pick an example or set a, b, and d, and see which of the three cases applies. Each
              case comes from comparing f(n) to n<sup>log<sub>b</sub>(a)</sup>.
            </p>
          }
        />
        <MasterTheoremVisualizer />
        <DeepDive title="The Master Theorem" accentColor="indigo">
          <p>
            The <strong>Master Theorem</strong> provides a powerful shortcut for recurrences of
            the form T(n) = aT(n/b) + f(n). By comparing the work at different levels of the
            recursion tree, we can immediately determine if the algorithm is O(n), O(n log n),
            O(n&sup2;), or something else entirely.
          </p>
          <p>
            The Master Theorem has three cases based on comparing f(n) to n<sup>log<sub>b</sub>(a)</sup>.
            This determines whether work is dominated by leaves (Case 1), balanced across
            levels (Case 2), or dominated by the root (Case 3).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Geometric Series Builder */}
      <section className="space-y-4">
        <SectionHeader
          title="Why Three Cases? Geometric Series"
          theme="amber"
          description={
            <p className="mb-0">
              Adjust a, b, and d and watch the work per level form a geometric series with ratio
              r = a/b<sup>d</sup>. Notice what changes as r crosses 1.
            </p>
          }
        />
        <GeometricSeriesBuilder />
        <DeepDive title="Why Three Cases? Geometric Series" accentColor="indigo">
          <p>
            The total work is a <strong>geometric series</strong> with ratio r = a/b<sup>d</sup>.
            When r &lt; 1, the series converges (root dominates). When r &gt; 1, it diverges
            (leaves dominate). When r = 1, all terms are equal (balanced).
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Akra-Bazzi Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="Beyond Master Theorem (Akra-Bazzi)"
          theme="amber"
          description={
            <p className="mb-0">
              Try the T(n/2) + T(n/3) preset, or add subproblems of your own sizes. The demo finds
              the exponent p that sets the growth rate.
            </p>
          }
        />
        <AkraBazziExplorer />
        <DeepDive title="Beyond Master Theorem (Akra-Bazzi)" accentColor="indigo">
          <p>
            What if subproblems have <strong>different sizes</strong>? The Akra-Bazzi method
            handles T(n) = T(n/2) + T(n/3) + f(n) by finding p where the sum of
            a<sub>i</sub>/b<sub>i</sub><sup>p</sup> equals 1.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Recurrence Solver */}
      <section className="space-y-4">
        <SectionHeader
          title="Linear Recurrences & Characteristic Equations"
          theme="amber"
          description={
            <p className="mb-0">
              Pick Fibonacci or another preset and look at the roots of its characteristic equation.
              The largest root sets the growth rate &mdash; for Fibonacci, the golden ratio.
            </p>
          }
        />
        <RecurrenceSolver />
        <DeepDive title="Linear Recurrences & Characteristic Equations" accentColor="indigo">
          <p>
            For recurrences like Fibonacci (T(n) = T(n-1) + T(n-2)), the{' '}
            <strong>characteristic equation</strong> method finds closed-form solutions.
            The roots determine exponential growth rates like the golden ratio.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>Recursion trees</strong> show how work distributes across levels</li>
          <li><strong>Master Theorem</strong> solves T(n) = aT(n/b) + f(n); a geometric series explains its three cases</li>
          <li><strong>Akra-Bazzi</strong> extends to unequal subproblem sizes</li>
          <li><strong>Characteristic equations</strong> solve linear recurrences like Fibonacci</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
