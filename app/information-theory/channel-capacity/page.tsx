import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BinarySymmetricChannelDemo } from '@/components/InformationTheory/ChannelCapacity/BinarySymmetricChannelDemo';
import { BinaryErasureChannelDemo } from '@/components/InformationTheory/ChannelCapacity/BinaryErasureChannelDemo';
import { CapacityCurves } from '@/components/InformationTheory/ChannelCapacity/CapacityCurves';

export const metadata: Metadata = {
  title: 'Channel Capacity | Information Theory | MathAtlas',
  description:
    'Shannon\'s noisy channel coding theorem: C = max I(X;Y). Binary symmetric and binary erasure channels visualized.',
};

export default function ChannelCapacityPage() {
  return (
    <InformationTheoryPageLayout slug="channel-capacity">
      <PageHeader title="Channel Capacity" theme="orange">
        <p>
          Every noisy channel has a speed limit called its <strong>capacity</strong>. Below it,
          long enough codes make errors as rare as you like; above it, errors are unavoidable.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Binary Symmetric Channel"
          description="Slide the crossover probability p and watch bits flip in the stream; outlined cells mark the bits the channel changed. Capacity falls as p climbs and hits zero at p = 1/2."
          theme="orange"
        />
        <BinarySymmetricChannelDemo />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            Shannon&apos;s second great theorem — the <strong>noisy channel
            coding theorem</strong> — answers a question that for decades had
            seemed obviously hopeless: how much information can you reliably push
            through a channel that corrupts what it carries? The intuitive answer
            had always been &ldquo;less and less, and eventually nothing.&rdquo;
            Shannon showed in 1948 that the truth is sharper and stranger. Every
            channel has a single number — its <strong>capacity</strong> C — and
            below that rate you can communicate with arbitrarily small error.
            Above it, errors are inevitable.
          </p>
          <p>
            The capacity is the maximum mutual information between input X and
            output Y, taken over every input distribution:{' '}
            <strong>C = max<sub>P(X)</sub> I(X;Y)</strong>. For the two
            fundamental binary models, the formulas are clean. The binary
            symmetric channel (BSC), which flips each bit with probability p,
            has <strong>C = 1 − H(p)</strong>. The binary erasure channel
            (BEC), which deletes each bit with probability ε but tells you which
            ones are missing, has <strong>C = 1 − ε</strong>. The shapes of the
            two curves reveal the difference between &ldquo;you don&apos;t know
            which bits are wrong&rdquo; and &ldquo;you know exactly where the
            gaps are.&rdquo;
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Discrete memoryless channel:</strong> a transition matrix
              P(Y | X) on input alphabet 𝒳 and output alphabet 𝒴, applied
              independently to each symbol.
            </li>
            <li>
              <strong>Mutual information I(X;Y):</strong> the reduction in
              uncertainty about X you gain by observing Y. Equivalently
              H(Y) − H(Y|X) or H(X) − H(X|Y). Symmetric in X and Y.
            </li>
            <li>
              <strong>Capacity C = max<sub>P(X)</sub> I(X;Y):</strong> the
              supremum of mutual information over input distributions. A
              property of the channel alone — the maximum is over the
              transmitter&apos;s strategy.
            </li>
            <li>
              <strong>Coding theorem (achievability):</strong> for any rate
              R &lt; C and any ε &gt; 0, there exists a block length n and a
              codebook of size 2<sup>nR</sup> with maximum decoding error
              below ε. The proof uses random codes and the asymptotic
              equipartition property.
            </li>
            <li>
              <strong>Converse:</strong> for any rate R &gt; C, the average
              decoding error is bounded away from zero no matter how clever
              the code. Reliable communication above capacity is impossible.
            </li>
            <li>
              <strong>BSC capacity 1 − H(p):</strong> follows because the
              uniform input maximizes H(Y) (which equals 1 bit) while
              H(Y|X) = H(p) for any input. The capacity-achieving distribution
              is uniform over {'{'}0, 1{'}'}.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Binary Erasure Channel"
          description="Slide the erasure probability ε. Each bit arrives intact or as a known '?', and capacity falls in a straight line, C = 1 − ε."
          theme="orange"
        />
        <BinaryErasureChannelDemo />
        <DeepDive title="BEC capacity" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>BEC capacity 1 − ε:</strong> with probability 1 − ε the
              receiver learns the bit; with probability ε it learns nothing.
              On average it learns 1 − ε bits per use.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Capacity Curves Side by Side"
          description="Drag the noise slider to compare the two channels at any noise level. The BSC curve bottoms out at p = 1/2 and climbs back at p = 1, where the receiver can just invert every bit."
          theme="orange"
        />
        <CapacityCurves />
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>Capacity is the maximum mutual information between input and output: C = max I(X;Y).</li>
          <li>Below capacity, reliable communication is possible; above it, errors are unavoidable.</li>
          <li>BSC capacity 1 − H(p) hits zero only at p = 1/2: half-noise is the worst noise.</li>
          <li>BEC capacity 1 − ε falls in a straight line, because the receiver knows where the gaps are.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/error-correcting-codes/the-shannon-limit">The Shannon Limit</ModuleLink>{' '}
          for how close real codes have come to capacity.
        </p>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
