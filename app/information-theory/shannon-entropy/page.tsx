import type { Metadata } from 'next';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EntropyDistributionDemo } from '@/components/InformationTheory/ShannonEntropy/EntropyDistributionDemo';
import { BinaryEntropyCurve } from '@/components/InformationTheory/ShannonEntropy/BinaryEntropyCurve';
import { SelfInformationDemo } from '@/components/InformationTheory/ShannonEntropy/SelfInformationDemo';
import { EntropyOfText } from '@/components/InformationTheory/ShannonEntropy/EntropyOfText';

export const metadata: Metadata = {
  title: 'Shannon Entropy | Information Theory | MathAtlas',
  description:
    'Shannon entropy H(X) = −Σ p log p. The fundamental measure of uncertainty in a probability distribution.',
};

export default function ShannonEntropyPage() {
  return (
    <InformationTheoryPageLayout slug="shannon-entropy">
      <PageHeader title="Shannon Entropy" theme="amber">
        <p>
          How much information is in a message? Claude Shannon answered in 1948 with one
          number, the <strong>entropy</strong> of a probability distribution: the average
          surprise of an outcome, measured in bits.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Drag a Distribution"
          description="Drag any bar up or down; the others rescale so the total stays 1. Entropy peaks when every outcome is equally likely and drops to zero as one outcome takes over."
          theme="amber"
        />
        <EntropyDistributionDemo />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            In 1948, Claude Shannon asked a deceptively simple question: how much
            information is in a message? He answered by defining a single quantity —
            the <strong>entropy</strong> of a probability distribution — that turned
            out to be the right answer to almost every question about information,
            coding, and communication. Compression bounds, channel capacity,
            machine learning loss functions, even thermodynamic free energy: they
            are all entropy in disguise.
          </p>
          <p>
            The formula is short. For a discrete random variable X taking values
            with probabilities p₁, p₂, …, p<sub>n</sub>, the Shannon entropy is
            H(X) = −Σᵢ pᵢ log pᵢ. The base of the logarithm chooses the unit:
            base 2 gives bits, base e gives nats, base 10 gives hartleys.
            The convention 0 log 0 = 0 (from continuity) makes the formula well
            defined when some outcomes are impossible.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Probability distribution:</strong> a finite list p₁, …, p<sub>n</sub>{' '}
              of nonnegative numbers summing to 1. The math objects of information
              theory are functions of these distributions.
            </li>
            <li>
              <strong>Entropy H(X):</strong> the expected value of the
              self-information, E[−log p(X)]. It measures the average uncertainty
              you have about a sample from X — equivalently, the average number
              of bits needed to identify it.
            </li>
            <li>
              <strong>Maximum entropy:</strong> for a discrete X with k possible
              values, H(X) ≤ log k, with equality if and only if X is uniform.
              This is one of the most useful inequalities in all of statistics.
            </li>
            <li>
              <strong>Units (bit / nat / hartley):</strong> just a choice of
              logarithm base (2, e, 10). One bit ≈ 0.693 nats ≈ 0.301 hartleys.
              Engineers tend to use bits; theorists tend to use nats because
              natural logs play nicely with calculus.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="The Binary Entropy Curve"
          description="Drag the marker to set a coin's bias p. A fair coin gives exactly 1 bit; a coin that always lands the same way gives 0."
          theme="amber"
        />
        <BinaryEntropyCurve />
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Self-Information"
          description="Click the named benchmarks to place well-known events on the curve I(x) = −log p(x). The rarer the event, the more bits it carries."
          theme="amber"
        />
        <SelfInformationDemo />
        <DeepDive title="Self-information" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>Self-information I(x) = −log p(x):</strong> a per-outcome
              quantity. Rare outcomes carry more bits because observing them
              reduces your uncertainty more.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Entropy of Real Text"
          description="Switch between the text samples. English sits near 4.1 bits per letter, below the 4.70-bit ceiling of a uniform alphabet, and that gap is the redundancy compression exploits."
          theme="amber"
        />
        <EntropyOfText />
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>Entropy is the average uncertainty in a distribution, measured in bits.</li>
          <li>The uniform distribution has the most entropy, log₂ k; a certain outcome has none.</li>
          <li>Rare events carry more self-information than common ones.</li>
          <li>English has about 4.1 bits per letter, below the 4.7-bit ceiling.</li>
        </ul>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
