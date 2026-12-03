import Link from 'next/link';
import type { Metadata } from 'next';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { KLAsymmetryDemo } from '@/components/InformationTheory/KLDivergence/KLAsymmetryDemo';
import { CrossEntropyAsCoding } from '@/components/InformationTheory/KLDivergence/CrossEntropyAsCoding';
import { GaussianKLDemo } from '@/components/InformationTheory/KLDivergence/GaussianKLDemo';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'KL Divergence | Information Theory | MathAtlas',
  description:
    'D(p ‖ q) = Σ p log(p/q): the extra bits paid for coding samples from p with a code optimal for q. Cross-entropy, the asymmetry of KL, and the Gaussian closed form.',
};

export default function KLDivergencePage() {
  return (
    <InformationTheoryPageLayout slug="kl-divergence">
      <PageHeader title="KL Divergence" theme="orange">
        <p>
          Code data from p with a code built for q and you pay extra bits on every symbol.
          That cost is the <strong>Kullback-Leibler divergence</strong>, and it depends on which
          way round you ask.
        </p>
        <p className="text-sm text-muted-foreground">
          See also:{' '}
          <Link
            href="/machine-learning/information-theory"
            className="text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Information Theory in ML
          </Link>{' '}
          for KL and cross-entropy as the loss function for classification, and{' '}
          <Link
            href="/information-theory/shannon-entropy"
            className="text-module hover:underline"
          >
            Shannon Entropy
          </Link>{' '}
          for the H(p) you are subtracting from H(p, q).
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="The Asymmetry of KL"
          description="Choose p or q to edit, then drag its bars and watch D(p ‖ q) and D(q ‖ p) drift apart. Try the Support Mismatch preset: when q calls a symbol impossible that p still uses, KL is infinite."
          theme="orange"
        />
        <KLAsymmetryDemo />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            Suppose you build the perfect compression code for a distribution{' '}
            <strong>q</strong> — the code lengths −log₂ q(x) are minimal in
            expectation under q. Then the world hands you data sampled from a
            different distribution, <strong>p</strong>. How many extra bits per
            symbol do you pay? The answer is the{' '}
            <strong>Kullback-Leibler divergence</strong>:
          </p>
          <p className="font-mono text-center text-base">
            D(p ‖ q) = Σ p(x) log [p(x) / q(x)]
          </p>
          <p>
            KL is always nonnegative (Gibbs&apos; inequality), zero if and only if
            p equals q, and — crucially — <strong>asymmetric</strong>: in general
            D(p ‖ q) does not equal D(q ‖ p), so KL is not a metric. It
            is a one-sided cost, and the side it sees from matters.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Relative entropy D(p ‖ q) = Σ p log(p/q):</strong>{' '}
              the average extra bits paid when symbols drawn from p are encoded
              with a code optimized for q. Always ≥ 0 (Gibbs&apos; inequality),
              equal to zero only when p = q. If there is any x with p(x) &gt; 0
              and q(x) = 0, the divergence is infinite — q has declared an
              event impossible that p still produces.
            </li>
            <li>
              <strong>Asymmetry:</strong> in general D(p ‖ q) ≠
              D(q ‖ p). The two have different operational meanings —
              D(p ‖ q) is the cost of using q when nature produces p;
              D(q ‖ p) is the cost of using p when nature produces q.
              Variational inference uses the &quot;reverse&quot; direction to
              fit zero-forcing approximations.
            </li>
            <li>
              <strong>Not a metric:</strong> KL fails the symmetry axiom and
              the triangle inequality, so it does not metrize the simplex.
              Symmetrized variants such as the Jensen-Shannon divergence
              (½ D(p ‖ m) + ½ D(q ‖ m), m = ½(p + q)) restore
              symmetry; the square root of JS is even a true metric.
            </li>
            <li>
              <strong>Gibbs&apos; inequality:</strong> the proof that
              D(p ‖ q) ≥ 0 reduces to the concavity of log via Jensen.
              Equivalently, log x ≤ x − 1, which gives the bound directly. The
              same inequality is the engine behind the maximum-entropy theorem,
              the data-processing inequality, and the convergence of EM.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Cross-Entropy as Wasted Bits"
          description="Slide the morph slider to move q toward p. The Huffman code built for q wastes D(p ‖ q) bits per symbol, and the waste shrinks to zero as q reaches p."
          theme="orange"
        />
        <CrossEntropyAsCoding />
        <DeepDive title="Cross-entropy" accentColor="amber">
          <p>
            That is the entire object. It is the gap between the average code
            length you actually achieve, called the <strong>cross-entropy</strong>{' '}
            H(p, q) = −Σ p log q, and the optimal rate H(p) you would have hit
            with a code matched to p. The bookkeeping lines up exactly:
          </p>
          <p className="font-mono text-center text-base">
            H(p, q) = H(p) + D(p ‖ q)
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Cross-entropy H(p, q) = H(p) + D(p ‖ q):</strong>{' '}
              the actual rate you pay coding p with a q-tuned code. Because
              H(p) is fixed (it depends only on the source), minimizing H(p, q)
              over q is exactly minimizing D(p ‖ q). That is why log-loss
              is the canonical training objective in classification.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="KL Between Two Gaussians"
          description={<MathText>{'Slide the means and variances, then use the swap buttons. Swapping means leaves KL unchanged when σ_p = σ_q; swapping variances usually changes it.'}</MathText>}
          theme="orange"
        />
        <GaussianKLDemo />
        <DeepDive title="Gaussian closed form" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>Gaussian closed form:</strong> for two univariate
              normals,
              {' '}<span className="font-mono">
                D(N(μ<sub>p</sub>, σ<sub>p</sub>²) ‖ N(μ<sub>q</sub>, σ<sub>q</sub>²)) =
                log(σ<sub>q</sub>/σ<sub>p</sub>) + (σ<sub>p</sub>² + (μ<sub>p</sub> − μ<sub>q</sub>)²)/(2σ<sub>q</sub>²) − 1/2
              </span>.
              The asymmetry sits in the variances: σ<sub>p</sub> and σ<sub>q</sub> play different
              roles. Multivariate Gaussians have a similarly clean form
              involving the covariance trace and a log-determinant.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>D(p ‖ q) is the extra bits per symbol paid for coding p with a code built for q.</li>
          <li>Cross-entropy H(p, q) = H(p) + D(p ‖ q), so minimizing one over q minimizes the other.</li>
          <li>KL is nonnegative, zero only when p = q, and asymmetric.</li>
          <li>If q gives zero probability to a symbol p produces, KL is infinite.</li>
        </ul>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
