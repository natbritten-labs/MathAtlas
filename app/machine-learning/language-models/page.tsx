import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { BpeDemo } from '@/components/MachineLearning/LanguageModels/BpeDemo';
import { CharModelDemo } from '@/components/MachineLearning/LanguageModels/CharModelDemo';
import { SamplingDemo } from '@/components/MachineLearning/LanguageModels/SamplingDemo';
import { ScalingDemo } from '@/components/MachineLearning/LanguageModels/ScalingDemo';

export const metadata: Metadata = {
  title: 'Language Models | Machine Learning | MathAtlas',
  description:
    'Byte-pair encoding learned live, n-gram and neural models of Alice in Wonderland scored in bits per character, temperature, top-k and top-p sampling, and the Chinchilla scaling law with two published fits.',
};

const LINK = 'text-module hover:underline';

export default function LanguageModelsPage() {
  return (
    <MachineLearningPageLayout slug="language-models">
      <PageHeader title="Language Models" theme="emerald">
        <p>
          A language model does one thing: given some text, it gives a probability for every possible next token. Everything else, from autocomplete to chat assistants, is built by
          choosing tokens from those probabilities one at a time. This lesson builds the pieces at small scale, on the first two chapters of Alice&apos;s Adventures in Wonderland,
          and then looks at what the published scaling laws say about the large ones.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Tokens" theme="emerald" description={<p>Byte-pair encoding, learned live. Slide the number of merges and watch words fuse into tokens.</p>} />
        <ClientOnly minHeight={560}>
          <BpeDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Models read tokens, not letters or words. Byte-pair encoding, a compression method of Philip Gage (1994) adapted for translation by Rico Sennrich, Barry Haddow and
          Alexandra Birch (2016), starts from single characters and repeatedly merges the most frequent adjacent pair into a new token. Frequent words end up as one token and rare
          words as several, and since every character remains in the vocabulary, no text is ever out of vocabulary. GPT-2 ran the same algorithm on bytes and stopped at a
          vocabulary of 50,257 tokens.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Predicting the Next Character"
          theme="emerald"
          description={<p>Two kinds of model of Alice in Wonderland, scored on text they never saw. Raise the n-gram order, then train the neural model.</p>}
        />
        <ClientOnly minHeight={760}>
          <CharModelDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          By the chain rule of probability, P(x₁, …, x<sub>n</sub>) = Π P(x
          <sub>t</sub> | x<sub>1</sub>, …, x<sub>t−1</sub>), so predicting each next symbol well is the same as assigning high probability to whole texts. The score is the average
          −log₂ of the probability given to what actually came next: bits per character, the{' '}
          <Link href="/machine-learning/information-theory" className={LINK}>
            cross-entropy
          </Link>{' '}
          of the model on the text. Claude Shannon estimated in 1951, using people as the predictors, that English carries roughly one bit per letter. An n-gram model just counts
          what followed each context of n − 1 characters; it cannot generalise from &ldquo;the rabbit&rdquo; to &ldquo;the white rabbit&rdquo;. Yoshua Bengio and colleagues&apos;
          neural language model (2003) embedded each symbol and fed the embeddings to a network, so similar contexts share what they learn. Today&apos;s models replace that small
          network with a deep{' '}
          <Link href="/machine-learning/attention-and-transformers" className={LINK}>
            transformer
          </Link>{' '}
          and the 5-character window with many thousands of tokens.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Choosing What to Say"
          theme="emerald"
          description={<p>Generation samples one character at a time from the model&apos;s distribution, after reshaping it. Try temperature 0, then 2.</p>}
        />
        <ClientOnly minHeight={720}>
          <SamplingDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Temperature T replaces each probability p<sub>i</sub> by one proportional to p<sub>i</sub>
          <sup>1/T</sup>: T below 1 sharpens the distribution, T above 1 flattens it, and T → 0 is greedy decoding. Ari Holtzman and colleagues showed in 2019 that greedy and beam
          search make neural text bland and repetitive, while pure sampling wanders into the unreliable tail of the distribution, and proposed nucleus (top-p) sampling as a
          compromise. The probabilities themselves are fixed by training; decoding settings only decide how to use them.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Scaling Laws"
          theme="emerald"
          description={<p>A fixed training budget can buy a bigger model or more data. Two published fits of the same law disagree about the exact split.</p>}
        />
        <ClientOnly minHeight={720}>
          <ScalingDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Jared Kaplan and colleagues (2020) found that a language model&apos;s loss falls as a power law in its parameter count N, its training tokens D and its compute. Jordan
          Hoffmann and colleagues at DeepMind (2022) fitted L(N, D) = E + A/N<sup>α</sup> + B/D<sup>β</sup> to over 400 training runs and concluded that N and D should grow
          together, about 20 tokens per parameter, far more data than the models of the time used; their 70-billion-parameter Chinchilla beat the 280-billion-parameter Gopher
          trained with the same compute. In 2024 Tamay Besiroglu, Ege Erdil, Matthew Barnett and Josh You at Epoch AI refitted the law to data reconstructed from the paper&apos;s
          figures and found the published constants inconsistent with Hoffmann and colleagues&apos; other two methods, and their own; the corrected fit agrees with about 20 tokens
          per parameter.
        </p>
        <TheoremProof
          kind="Proposition"
          name="the compute-optimal split"
          accent="emerald"
          statement={
            <>
              Minimising A/N<sup>α</sup> + B/D<sup>β</sup> subject to 6ND = C gives N* = G (C/6)<sup>β/(α+β)</sup> and D* = (C/6)/N*, where G = (αA / βB)<sup>1/(α+β)</sup>.
            </>
          }
        >
          <p>Substitute D = C/(6N) and differentiate with respect to N:</p>
          <Formula>
            <span className="whitespace-nowrap">−αA N<sup>−α−1</sup> + βB (C/6)<sup>−β</sup> N<sup>β−1</sup> = 0,</span> <span className="whitespace-nowrap">so N<sup>α+β</sup> = (αA / βB)(C/6)<sup>β</sup>.</span>
          </Formula>
          <p>
            Taking the (α + β)-th root gives N*. The function tends to infinity as N → 0 and as N → ∞ with a single stationary point, so this is the minimum. With α ≈ β, N* and D*
            both grow like √C.
          </p>
        </TheoremProof>
        <DeepDive title="What the scaling laws do not say" accentColor="emerald">
          <p>
            The fits predict loss on the training distribution, not any particular ability, and they say nothing about the cost of using a model. A smaller model trained far past
            the compute-optimal point is cheaper to run, so practice moved that way: Meta&apos;s Llama 3 8B (April 2024) was trained on over 15 trillion tokens, nearly 2,000 per
            parameter. Most frontier developers no longer publish their models&apos; sizes or data, so claims about how current systems scale are hard to check, and figures here
            will date. Turning a pretrained model into an assistant adds further training on human feedback, the subject of the{' '}
            <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A language model assigns a probability to every next token; the chain rule turns that into a probability for whole texts.</li>
          <li>Byte-pair encoding builds a vocabulary by merging frequent pairs; nothing is ever out of vocabulary.</li>
          <li>Models are scored by cross-entropy on unseen text; long n-gram contexts memorise, while neural models share across similar contexts.</li>
          <li>Temperature, top-k and top-p reshape the distribution before sampling, trading predictability against variety.</li>
          <li>Fitted scaling laws give a compute-optimal split of about 20 tokens per parameter; they predict loss, not abilities.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/information-theory">Information Theory</ModuleLink> for entropy and compression, <ModuleLink href="/probability">Probability</ModuleLink> for
          the chain rule, <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> for fine-tuning from feedback, and{' '}
          <ModuleLink href="/how-language-models-work">How Language Models Work</ModuleLink> for a trained transformer language model to explore, from tokens to sampling and fine-tuning.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Text: Lewis Carroll, Alice&apos;s Adventures in Wonderland (1865), chapters 1 and 2, public domain, from Project Gutenberg eBook #11, lower-cased and simplified
          punctuation.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
