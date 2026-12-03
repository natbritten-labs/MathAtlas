import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { SkipListExplorer } from '@/components/Algorithms/SkipListExplorer';
import { BloomFilterAnalyzer } from '@/components/Algorithms/BloomFilterAnalyzer';
import { CountMinSketchDemo } from '@/components/Algorithms/CountMinSketchDemo';
import { HyperLogLogVisualizer } from '@/components/Algorithms/HyperLogLogVisualizer';
import { HashQualityTester } from '@/components/Algorithms/HashQualityTester';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Probabilistic Data Structures | Algorithms',
  description:
    'Explore skip lists, Bloom filters, Count-Min sketches, and HyperLogLog — trading certainty for massive space and time savings.',
};

export default function ProbabilisticStructuresPage() {
  return (
    <AlgorithmsPageLayout slug="probabilistic-structures">
      {/* Introduction */}
      <PageHeader title="Trading Certainty for Efficiency" theme="fuchsia">
        <p>
          Sometimes &quot;probably correct&quot; is good enough &mdash; especially when it means using
          100× less memory. <strong>Probabilistic data structures</strong> trade a little certainty for
          a lot of speed and space.
        </p>
      </PageHeader>

      {/* Demo 1: Skip List */}
      <section className="space-y-4">
        <SectionHeader
          title="Skip Lists"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Set the promotion probability p, press Rebuild for new coin flips, and search for a
              key. The search runs along the express lanes and drops down when it would overshoot.
            </p>
          }
        />
        <SkipListExplorer />
        <DeepDive title="Skip Lists" accentColor="indigo">
          <p>
            In this section, you&apos;ll explore structures that use randomization to achieve
            remarkable efficiency: skip lists for O(log n) expected search, Bloom filters
            for constant-space set membership, Count-Min sketches for stream frequency
            estimation, and HyperLogLog for counting unique elements with just bytes of memory.
          </p>
          <p>
            Skip lists achieve expected O(log n) search by randomly promoting nodes to
            &quot;express lanes.&quot; With probability p, a node appears at each higher level.
            No rotations needed — just coin flips!
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Bloom Filter */}
      <section className="space-y-4">
        <SectionHeader
          title="Bloom Filters"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Add a few words, then query words you never added. Shrink the filter or change the
              number of hash functions and watch false positives appear &mdash; but never a false
              negative.
            </p>
          }
        />
        <BloomFilterAnalyzer />
        <DeepDive title="Bloom Filters" accentColor="indigo">
          <p>
            A <strong>Bloom filter</strong> tests set membership using k hash functions
            and m bits. It may say &quot;probably yes&quot; when the answer is no
            (false positive), but never says &quot;no&quot; when the answer is yes.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Count-Min Sketch */}
      <section className="space-y-4">
        <SectionHeader
          title="Count-Min Sketch"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Load the sample stream or add your own items, then estimate a count and compare it
              with the actual one. Make the rows narrower and the estimates drift high.
            </p>
          }
        />
        <CountMinSketchDemo />
        <DeepDive title="Count-Min Sketch" accentColor="indigo">
          <p>
            Process a stream of items and estimate frequencies using constant space.
            The <strong>Count-Min Sketch</strong> uses d hash functions and w counters
            per row, guaranteeing estimates within ε·N of the true count.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: HyperLogLog */}
      <section className="space-y-4">
        <SectionHeader
          title="HyperLogLog Cardinality"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Add 10 or 100 random items at a time and compare the estimate with the actual count
              of distinct items. Raise the precision for a tighter estimate.
            </p>
          }
        />
        <HyperLogLogVisualizer />
        <DeepDive title="HyperLogLog Cardinality" accentColor="indigo">
          <p>
            Count unique elements in a stream using just <strong>log log n</strong> space!
            HyperLogLog observes the maximum number of leading zeros in hashes — if you&apos;ve
            seen a long run of zeros, you&apos;ve probably seen many items.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Hash Quality */}
      <section className="space-y-4">
        <SectionHeader
          title="Hash Function Quality"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Pick a hash function and see how evenly it fills the buckets and how far one changed
              bit spreads. Then shrink the hash space to see how soon collisions arrive.
            </p>
          }
        />
        <HashQualityTester />
        <DeepDive title="Hash Function Quality" accentColor="indigo">
          <p>
            All these structures depend on good hash functions. Test for <strong>uniformity</strong>,
            <strong> avalanche effect</strong>, and explore the <strong>birthday paradox</strong>
            that determines collision probability.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>Skip lists</strong> — O(log n) expected search with simple randomization</li>
          <li><strong>Bloom filters</strong> — constant space for set membership (no false negatives)</li>
          <li><strong>Count-Min Sketch</strong> — stream frequency with bounded error</li>
          <li><strong>HyperLogLog</strong> — cardinality estimation with just bytes of memory</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
