import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EntropyExplorer } from '@/components/MachineLearning/InformationTheory/EntropyExplorer';
import { KLDivergenceDemo } from '@/components/MachineLearning/InformationTheory/KLDivergenceDemo';
import { CrossEntropyClassification } from '@/components/MachineLearning/InformationTheory/CrossEntropyClassification';

export const metadata: Metadata = {
  title: 'Information Theory in ML | Machine Learning | MathAtlas',
  description:
    'Entropy, KL divergence, and cross-entropy — the units of belief, the cost of being wrong, and why log-loss is the natural objective for classification.',
};

export default function InformationTheoryPage() {
  return (
    <MachineLearningPageLayout slug="information-theory">
      <PageHeader title="Information Theory in ML" theme="emerald">
        <p>
          A classifier doesn&apos;t say &quot;dog&quot;; it says &quot;87% dog.&quot; Shannon&apos;s 1948
          measures of information turn out to be exactly how we score those guesses.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Entropy Explorer"
          description="Drag the bars to reshape the distribution. Entropy peaks at log₂(k) when the bars are even and drops to zero on a single tall bar."
          theme="emerald"
        />
        <EntropyExplorer />
        <DeepDive title="Entropy, KL, and cross-entropy" accentColor="emerald">
          <p>
            Machine learning models output distributions, not numbers. A classifier doesn&apos;t
            say &quot;dog&quot; — it says &quot;87% dog, 11% wolf, 2% other.&quot; Once predictions are
            distributions, the natural way to score them is the same machinery Claude Shannon
            built in 1948 to measure information: entropy, cross-entropy, and the KL divergence.
            These three quantities are not separate inventions — they sit on the same
            mathematical scaffold, and once you see it the loss function falls out for free.
          </p>
          <p>
            <strong>Shannon entropy</strong> H(p) = − Σ p log p measures how much uncertainty a
            distribution carries. Maximum entropy is uniformity; a one-hot distribution has zero
            entropy because there&apos;s nothing to learn. <strong>KL divergence</strong> KL(p ‖ q)
            = Σ p log(p/q) measures how far q is from p — but in a one-sided way: it&apos;s the
            number of extra bits you spend coding samples from p with a code optimized for q.
            KL is asymmetric, always non-negative, and zero only when p = q.
            <strong> Cross-entropy</strong> H(p, q) = − Σ p log q is just H(p) + KL(p ‖ q):
            minimizing it is exactly minimizing KL when the true distribution p is fixed. That
            is why classifiers are trained with log-loss.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Shannon entropy:</strong> H(p) = − Σ p<sub>i</sub> log p<sub>i</sub>. Units are bits when
              the log is base 2, nats when natural. H ≥ 0 always; H = 0 iff p is one-hot;
              H = log(k) (its maximum over k classes) iff p is uniform.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="KL Divergence Between Two Gaussians"
          description="Drag the means and variances, then flip the order. KL(p ‖ q) and KL(q ‖ p) are usually different."
          theme="emerald"
        />
        <KLDivergenceDemo />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>KL divergence:</strong> KL(p ‖ q) = Σ p<sub>i</sub> log(p<sub>i</sub> / q<sub>i</sub>). Always ≥ 0
              (Gibbs&apos; inequality), and zero iff p = q. Asymmetric — KL(p ‖ q) ≠ KL(q ‖ p)
              in general — so it is not a metric, but a one-sided &quot;cost of using q when the
              truth is p.&quot;
            </li>
            <li>
              <strong>Gaussian closed forms:</strong> the differential entropy of N(μ, σ²)
              is ½ log(2πe σ²) (depends only on σ); the KL between two univariate Gaussians is
              log(σ<sub>q</sub>/σ<sub>p</sub>) + (σ<sub>p</sub>² + (μ<sub>p</sub> − μ<sub>q</sub>)²)/(2σ<sub>q</sub>²) − 1/2. These are the workhorses of
              variational inference, where divergences between Gaussians appear in every
              ELBO.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Cross-Entropy as Classification Loss"
          description="Slide the predicted probability and watch −log p shoot up near zero. In multi-class mode the sliders feed a softmax and the loss becomes −log q[true]."
          theme="emerald"
        />
        <CrossEntropyClassification />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Cross-entropy:</strong> H(p, q) = − Σ p<sub>i</sub> log q<sub>i</sub> = H(p) + KL(p ‖ q).
              When p is the (fixed) true distribution, minimizing H(p, q) over q is exactly
              minimizing KL(p ‖ q). For one-hot labels, H(p, q) collapses to −log q[true] —
              the log-loss every classifier optimizes.
            </li>
            <li>
              <strong>Softmax:</strong> the canonical map from real-valued logits z to a
              probability distribution: q<sub>i</sub> = exp(z<sub>i</sub>) / Σ<sub>j</sub> exp(z<sub>j</sub>). Composed with
              cross-entropy, the gradient against z simplifies to q − p — the classic
              &quot;softmax-cross-entropy&quot; result that makes training neural networks tractable.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>Entropy measures uncertainty; uniform is maximum, one-hot is zero.</li>
          <li>KL divergence is non-negative, asymmetric, and zero only when the distributions match.</li>
          <li>Cross-entropy = entropy + KL, so minimizing it minimizes KL.</li>
          <li>For one-hot labels, cross-entropy is −log q[true class]: the log-loss.</li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
