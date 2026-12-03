import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { DynamicArrayPotentialDemo } from '@/components/Algorithms/DynamicArrayPotentialDemo';
import { SplayTreeAmortization } from '@/components/Algorithms/SplayTreeAmortization';
import { BinaryCounterDemo } from '@/components/Algorithms/BinaryCounterDemo';
import { PotentialMethodBuilder } from '@/components/Algorithms/PotentialMethodBuilder';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Amortized Analysis | Algorithms',
  description:
    'Master the potential method and accounting method for proving that expensive operations "pay for themselves" over time.',
};

export default function AmortizedAnalysisPage() {
  return (
    <AlgorithmsPageLayout slug="amortized-analysis">
      {/* Introduction */}
      <PageHeader title="When Worst-Case Isn&apos;t the Whole Story" theme="orange">
        <p>
          Some operations are expensive, but they &quot;pay for themselves&quot; by making later ones
          cheap. <strong>Amortized analysis</strong> spreads the cost over a whole sequence of
          operations.
        </p>
      </PageHeader>

      {/* Demo 1: Dynamic Array */}
      <section className="space-y-4">
        <SectionHeader
          title="Dynamic Arrays"
          theme="orange"
          description={
            <p className="mb-0">
              Set the number of insertions and watch the potential <strong>Φ = 2n - capacity</strong>{' '}
              build up on cheap inserts, then pay for each costly copy when the array doubles.
            </p>
          }
        />
        <DynamicArrayPotentialDemo />
        <DeepDive title="Dynamic Arrays" accentColor="indigo">
          <p>
            The <strong>potential method</strong> assigns &quot;potential energy&quot; to data structure
            states. Expensive operations drain potential that cheap operations accumulated.
            If potential never goes negative, total actual cost ≤ total amortized cost.
          </p>
          <p>
            Inserting into a full array requires copying all n elements — an O(n) operation.
            But with the potential function <strong>Φ = 2n - capacity</strong>, each insert
            has amortized cost O(1). Watch the potential rise and fall!
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Binary Counter */}
      <section className="space-y-4">
        <SectionHeader
          title="Binary Counter"
          theme="orange"
          description={
            <p className="mb-0">
              Increment the counter step by step, or press Run All. Some increments flip many bits,
              but the average number of flips per increment stays below 2.
            </p>
          }
        />
        <BinaryCounterDemo />
        <DeepDive title="Binary Counter" accentColor="indigo">
          <p>
            Incrementing a binary counter can flip many bits (like 0111 → 1000 flips 4 bits).
            But with <strong>Φ = number of 1-bits</strong>, the amortized cost per increment is
            just O(1). Each 1→0 flip uses potential saved by a previous 0→1 flip.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Splay Trees */}
      <section className="space-y-4">
        <SectionHeader
          title="Splay Tree Amortization"
          theme="orange"
          description={
            <p className="mb-0">
              Click keys to access them and watch each one rotate up to the root. Single accesses
              can be slow; compare their actual cost with the total amortized cost.
            </p>
          }
        />
        <SplayTreeAmortization />
        <DeepDive title="Splay Tree Amortization" accentColor="indigo">
          <p>
            Splay trees move accessed nodes to the root, potentially requiring O(n) rotations.
            The rank-based potential function <strong>Φ = Σ log₂(size(x))</strong> proves
            that each access costs O(log n) amortized.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Potential Method Builder */}
      <section className="space-y-4">
        <SectionHeader
          title="The Potential & Accounting Methods"
          theme="orange"
          description={
            <p className="mb-0">
              Push and multipop on the stack to see the potential method at work, then switch to
              the accounting method and watch stored credits pay for the same costs.
            </p>
          }
        />
        <PotentialMethodBuilder />
        <DeepDive title="The Potential & Accounting Methods" accentColor="indigo">
          <p>
            Explore different amortized analysis techniques: the <strong>potential method</strong>{' '}
            uses energy functions, while the <strong>accounting method</strong> assigns credits
            to operations. Both prove the same O(1) amortized bounds!
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>Amortized cost</strong> = actual cost + ΔΦ, where Φ maps states to non-negative reals</li>
          <li><strong>Dynamic arrays</strong>: Φ = 2n - capacity → O(1) insert</li>
          <li><strong>Binary counter</strong>: Φ = #ones → O(1) increment</li>
          <li><strong>Splay trees</strong>: Φ = Σ rank → O(log n) access</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
