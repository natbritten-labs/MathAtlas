import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SurpriseDemo } from '@/components/MachineLearning/InformationTheory/SurpriseDemo';
import { CrossEntropyDemo } from '@/components/MachineLearning/InformationTheory/CrossEntropyDemo';
import { KlDirectionDemo } from '@/components/MachineLearning/InformationTheory/KlDirectionDemo';

export const metadata: Metadata = {
  title: 'Information Theory in Machine Learning | Machine Learning | MathAtlas',
  description:
    'Entropy as average surprise on the letters of Alice in Wonderland, cross-entropy as entropy plus KL divergence, and why fitting one direction of KL covers every mode while the other picks one.',
};

const LINK = 'text-module hover:underline';

export default function InformationTheoryPage() {
  return (
    <MachineLearningPageLayout slug="information-theory">
      <PageHeader title="Information Theory in Machine Learning" theme="emerald">
        <p>
          A classifier does not say &ldquo;dog&rdquo;; it says &ldquo;87% dog&rdquo;. A language model gives a probability to every possible next token. The loss almost every such
          model is trained on, cross-entropy, comes from Claude Shannon&apos;s 1948 theory of communication, and it measures something concrete: how many bits you would need to
          send the data if you coded it using the model&apos;s probabilities.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Entropy: Average Surprise"
          theme="emerald"
          description={<p>The letters of Alice in Wonderland, as a probability distribution. Tap a bar, then cool the distribution down or heat it up.</p>}
        />
        <ClientOnly minHeight={620}>
          <SurpriseDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          An outcome of probability p carries −log₂ p bits of surprise: a fair coin flip is 1 bit, a 1-in-1,024 event is 10. Entropy H(p) = −Σ p<sub>i</sub> log₂ p<sub>i</sub> is
          the average surprise. Shannon&apos;s source coding theorem makes it operational: no code can average fewer than H bits per symbol, and codes exist that come within one
          bit, such as David Huffman&apos;s 1952 code, which gives each symbol about −log₂ p bits. The full story is in the{' '}
          <ModuleLink href="/information-theory/source-coding">Information Theory module</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Cross-Entropy and KL Divergence"
          theme="emerald"
          description={<p>Estimate the letter frequencies from the start of the book and pay for every mistake. Start at k = 0 with a short sample.</p>}
        />
        <ClientOnly minHeight={640}>
          <CrossEntropyDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          If the data come from p but you code them with a model q, each outcome costs −log₂ q bits, so the average cost is the cross-entropy H(p, q) = −Σ p<sub>i</sub> log₂ q
          <sub>i</sub>. The excess over the best possible, H(p, q) − H(p), is the Kullback–Leibler divergence KL(p‖q), introduced by Solomon Kullback and Richard Leibler in 1951.
          The{' '}
          <Link href="/machine-learning/classification" className={LINK}>
            log-loss of a classifier
          </Link>{' '}
          and the{' '}
          <Link href="/machine-learning/language-models" className={LINK}>
            bits per character of a language model
          </Link>{' '}
          are both cross-entropies.
        </p>
        <TheoremProof
          kind="Theorem"
          name="Gibbs' inequality"
          accent="emerald"
          statement={
            <>
              For distributions p and q on the same outcomes, H(p, q) = H(p) + KL(p‖q), and KL(p‖q) ≥ 0, with equality only when q = p. So the model with the lowest cross-entropy
              on data from p is p itself.
            </>
          }
        >
          <p>
            The first part is algebra: −Σ p log q = −Σ p log p + Σ p log(p/q). For the second, use ln x ≤ x − 1, with equality only at x = 1. Summing over outcomes with p
            <sub>i</sub> &gt; 0:
          </p>
          <Formula>
            <span className="whitespace-nowrap">−KL(p‖q) · ln 2 = Σ p<sub>i</sub> ln(q<sub>i</sub>/p<sub>i</sub>)</span> <span className="whitespace-nowrap">≤ Σ p<sub>i</sub>(q<sub>i</sub>/p<sub>i</sub> − 1)</span> <span className="whitespace-nowrap">= Σ q<sub>i</sub> − 1 ≤ 0.</span>
          </Formula>
          <p>
            Equality needs q<sub>i</sub> = p<sub>i</sub> wherever p<sub>i</sub> &gt; 0, and no mass of q elsewhere: q = p.
          </p>
        </TheoremProof>
        <DeepDive title="Why minimising cross-entropy is maximum likelihood" accentColor="emerald">
          <p>
            Given training examples x<sub>1</sub>, …, x<sub>n</sub>, the average log-loss of a model q is −(1/n) Σ log q(x<sub>i</sub>). That is the cross-entropy between the
            empirical distribution of the data (probability 1/n on each example) and q, and it is minus the average log-likelihood. So &ldquo;minimise cross-entropy&rdquo;,
            &ldquo;minimise KL from the data to the model&rdquo; and &ldquo;maximise likelihood&rdquo; are one instruction. The entropy of the data is a constant the model cannot
            change, which is why a language model&apos;s loss levels off above zero however large it gets: the text itself is uncertain. Fitted scaling laws estimate that floor as
            the constant E.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Which Way Round?"
          theme="emerald"
          description={<p>KL is not symmetric. Fit a single Gaussian to a two-bump distribution in each direction, and pull the bumps apart.</p>}
        />
        <ClientOnly minHeight={620}>
          <KlDirectionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          KL(p‖q) averages log(p/q) over p, so it is huge wherever the truth has mass and the model does not: the fit must cover every bump, even at the price of putting mass in
          the gaps. This is the direction maximum likelihood minimises, and why a likelihood-trained model can produce blurry or in-between samples. KL(q‖p) averages over q, so the
          model is free to ignore whole regions of the truth, as long as it stays where the truth is high. Variational inference, which approximates a complicated posterior
          distribution by a simple one, minimises this direction, and so tends to underestimate uncertainty. The{' '}
          <ModuleLink href="/information-theory/kl-divergence">Information Theory module</ModuleLink> treats KL divergence in its own right.
        </p>
        <DeepDive title="Bits or nats" accentColor="emerald">
          <p>
            With log₂, information is measured in bits; with the natural logarithm, in nats, and 1 nat = 1/ln 2 ≈ 1.44 bits. Training code almost always uses natural logarithms, so
            the loss a framework prints is in nats per token. Dividing by ln 2 converts it to bits, and dividing the bits per token by the average characters per token gives bits
            per character, the unit Shannon used.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>An outcome of probability p carries −log₂ p bits of surprise; entropy is the average, and the least number of bits per symbol any code can achieve.</li>
          <li>Coding data from p with a model q costs the cross-entropy H(p, q) = H(p) + KL(p‖q); only the KL part depends on the model.</li>
          <li>KL(p‖q) ≥ 0 with equality only at q = p, so minimising cross-entropy, or maximising likelihood, pulls the model towards the truth.</li>
          <li>A model that gives probability 0 to something that happens pays an infinite cross-entropy; smoothing exists to prevent it.</li>
          <li>KL(p‖q) makes a model cover every mode; KL(q‖p) lets it pick one.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/information-theory">Information Theory</ModuleLink> for entropy, coding and channels, and{' '}
          <ModuleLink href="/statistics">Statistics</ModuleLink> for maximum likelihood.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
