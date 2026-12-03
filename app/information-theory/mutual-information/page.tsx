import type { Metadata } from 'next';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { JointDistributionDemo } from '@/components/InformationTheory/MutualInformation/JointDistributionDemo';
import { VennDiagramDemo } from '@/components/InformationTheory/MutualInformation/VennDiagramDemo';
import { ChannelMutualInfo } from '@/components/InformationTheory/MutualInformation/ChannelMutualInfo';

export const metadata: Metadata = {
  title: 'Joint, Conditional & Mutual Information | Information Theory | MathAtlas',
  description:
    'Joint entropy H(X,Y), conditional entropy H(X|Y), and mutual information I(X;Y) — how observing one variable reduces uncertainty about another.',
};

export default function MutualInformationPage() {
  return (
    <InformationTheoryPageLayout slug="mutual-information">
      <PageHeader title="Joint, Conditional & Mutual Information" theme="amber">
        <p>
          Pair two random variables and you can ask how much one tells you about the other.
          That overlap, measured in bits, is the <strong>mutual information</strong>.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="A Joint Distribution by Hand"
          description="Drag any cell of the heatmap to move probability and watch the six entropy readouts update. Try the Y = X preset to push I(X ; Y) up to log₂ n, and Independent to drop it to zero."
          theme="amber"
        />
        <JointDistributionDemo />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            One distribution gives you entropy. <em>Two</em> distributions, paired
            together, give you the entire grammar of information theory: joint
            entropy, conditional entropy, and the centerpiece of this lesson —
            mutual information. The objects are easy to write down, and they
            satisfy a single accounting identity that everything else in the
            module rests on.
          </p>
          <p>
            For a pair of discrete random variables (X, Y) with joint distribution
            p(x, y), the joint entropy is H(X, Y) = −ΣΣ p(x, y) log p(x, y), and
            the conditional entropy is H(X | Y) = H(X, Y) − H(Y). Their difference
            is the <strong>mutual information</strong>:
          </p>
          <p className="font-mono text-center">
            I(X ; Y) = H(X) + H(Y) − H(X, Y) = H(X) − H(X | Y) = H(Y) − H(Y | X).
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Joint distribution P(X, Y):</strong> a 2-D table of
              nonnegative numbers summing to 1. Row sums give the marginal
              P(X); column sums give P(Y).
            </li>
            <li>
              <strong>Joint entropy H(X, Y) = E[−log p(X, Y)]:</strong> the
              entropy of the joint distribution viewed as one big distribution
              over pairs. It is bounded above by H(X) + H(Y), with equality
              if and only if X and Y are independent.
            </li>
            <li>
              <strong>Conditional entropy H(X | Y) = H(X, Y) − H(Y):</strong>
              the average uncertainty left in X once you know Y. Equivalently,
              the expected entropy of the conditional distributions p(x | y)
              averaged over y. It is always nonnegative and at most H(X).
            </li>
            <li>
              <strong>Chain rule:</strong> H(X, Y) = H(X) + H(Y | X) =
              H(Y) + H(X | Y). Decompose the uncertainty in (X, Y) any way
              you like.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="The Information Venn Diagram"
          description="Slide the agreement q toward 1 and the circles merge; slide it to 1/2 and they separate. The overlap is I(X ; Y), and the crescents are H(X | Y) and H(Y | X)."
          theme="amber"
        />
        <VennDiagramDemo />
        <DeepDive title="Mutual information" accentColor="amber">
          <p>
            In words: I(X ; Y) is the number of bits of uncertainty about X that
            you eliminate by observing Y. It is symmetric in X and Y, always
            nonnegative, and equals zero exactly when X and Y are independent.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Mutual information I(X ; Y):</strong> the reduction in
              uncertainty about X you gain by observing Y. Symmetric in X and Y,
              nonnegative, and zero iff X &perp; Y. Equivalently, the KL
              divergence from p(x, y) to p(x) p(y) — a measure of how far the
              joint is from being independent.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Mutual Information Through a Noisy Channel"
          description="Change the noise ε and watch I(X ; Y) plotted against the input bias p. The curve always peaks at p = 1/2, at the channel capacity 1 − H(ε)."
          theme="amber"
        />
        <ChannelMutualInfo />
        <DeepDive title="Channel capacity (preview)" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>Channel capacity (preview):</strong> for a noisy channel
              that produces Y from X, the maximum I(X ; Y) over all input
              distributions p(x) is the channel capacity C. Lesson 5 promotes
              this number into a coding theorem: C bits per channel use is the
              best you can ever do.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>I(X ; Y) is the bits of uncertainty about X removed by observing Y.</li>
          <li>It is symmetric, nonnegative, and zero exactly when X and Y are independent.</li>
          <li>The chain rule H(X, Y) = H(X) + H(Y | X) builds joint entropy one variable at a time.</li>
          <li>For the binary symmetric channel, I(X ; Y) peaks at p = 1/2 with value 1 − H(&epsilon;).</li>
        </ul>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
