import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SoftLookupDemo } from '@/components/MachineLearning/Attention/SoftLookupDemo';
import { PronounDemo } from '@/components/MachineLearning/Attention/PronounDemo';
import { PositionsDemo } from '@/components/MachineLearning/Attention/PositionsDemo';
import { TransformerBlockDemo } from '@/components/MachineLearning/Attention/TransformerBlockDemo';

export const metadata: Metadata = {
  title: 'Attention and Transformers | Machine Learning | MathAtlas',
  description:
    'Attention as a soft dictionary lookup, a hand-built head that resolves pronouns, why attention ignores word order without positional encodings, and where GPT-2’s 124,439,808 parameters live.',
};

const LINK = 'text-module hover:underline';

export default function AttentionAndTransformersPage() {
  return (
    <MachineLearningPageLayout slug="attention-and-transformers">
      <PageHeader title="Attention and Transformers" theme="emerald">
        <p>
          To understand &ldquo;they&rdquo; in a sentence, you need to find what it refers to, which might be one word back or fifty. Attention lets every position in a sequence
          look at every other position and pull in what it needs, with the choice of where to look learned from data. Stacked with small networks in between, it makes the
          transformer, the architecture behind current language models.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Soft Lookup"
          theme="emerald"
          description={<p>Drag the query and the keys. Each key carries a value; the output blends the values according to how well each key matches the query.</p>}
        />
        <ClientOnly minHeight={900}>
          <SoftLookupDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A dictionary lookup finds the one key that equals the query and returns its value. Attention scores every key against the query with a dot product, turns the scores into
          weights with a softmax, and returns the weighted average of the values. For n queries at once, stacked as the rows of Q, with keys K and values V,
        </p>
        <Formula>Attention(Q, K, V) = softmax(QKᵀ / √d) V.</Formula>
        <TheoremProof
          kind="Proposition"
          name="why divide by √d"
          accent="emerald"
          statement={
            <>If the entries of q and k are independent with mean 0 and variance 1, then q·k has mean 0 and variance d, so q·k/√d has variance 1 whatever the dimension d.</>
          }
        >
          <p>
            q·k = Σ q<sub>i</sub>k<sub>i</sub> is a sum of d independent terms, each with mean E[q<sub>i</sub>]E[k<sub>i</sub>] = 0 and variance E[q<sub>i</sub>²] E[k<sub>i</sub>²]
            = 1. Variances of independent terms add, giving d; dividing by √d divides the variance by d.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Without the scaling, scores in high dimensions would be large, the softmax would put nearly all its weight on one key, and its gradients would vanish, the effect of the
          sharpness slider at its top. Dzmitry Bahdanau, Kyunghyun Cho and Yoshua Bengio introduced attention in 2014 to let a translation network look back at the source sentence;
          Ashish Vaswani and colleagues&apos; 2017 paper &ldquo;Attention Is All You Need&rdquo; built a model from attention alone.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Head That Finds the Referent"
          theme="emerald"
          description={<p>One attention head with hand-set weights. Read the highlighted row: where the pronoun looks. Then shuffle the words.</p>}
        />
        <ClientOnly minHeight={860}>
          <PronounDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In self-attention every token produces its own query, key and value by multiplying its vector by three learned matrices W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>. A
          head whose queries for plural pronouns line up with the keys of plural nouns makes &ldquo;they&rdquo; attend to &ldquo;mice&rdquo;; here the matrices are written by hand
          so the mechanism is visible, while a trained model finds such heads, and many less legible ones, on its own. A transformer runs several heads in parallel, each with its
          own matrices, and concatenates their outputs.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Shuffling exposes a property of the formula. If the tokens are permuted, Q, K and V are permuted the same way, and so are the rows and columns of the attention matrix:
          self-attention is permutation equivariant. On its own it treats a sentence as a bag of words, so &ldquo;dog bites man&rdquo; and &ldquo;man bites dog&rdquo; look the
          same. Something has to tell it where each token is.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Where Is Each Word?"
          theme="emerald"
          description={
            <p>The original transformer adds a fixed vector to each token according to its position. Compare the similarity curves from two different starting positions.</p>
          }
        />
        <ClientOnly minHeight={760}>
          <PositionsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each pair of coordinates of the sinusoidal encoding is a point on a circle, turning at its own frequency ω<sub>i</sub> as the position advances. Moving k positions
          rotates every pair by the angle kω<sub>i</sub>, whatever the starting position:
        </p>
        <Formula><span className="whitespace-nowrap">(sin((p + k)ω), cos((p + k)ω))</span> <span className="whitespace-nowrap">= R(kω) · (sin pω, cos pω),</span></Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          with R a fixed rotation matrix, so &ldquo;k places earlier&rdquo; is a linear map the network can learn, and dot products depend only on k. GPT-2 learned its position
          vectors instead. Many recent models use rotary position embeddings (Jianlin Su and colleagues, 2021), which apply exactly this rotation to the queries and keys
          themselves, or a distance penalty on the scores like the recency slider above (ALiBi; Ofir Press, Noah Smith and Mike Lewis, 2021).
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Inside a Transformer"
          theme="emerald"
          description={<p>Count the parameters of a GPT-2-shaped model of any size, and run one randomly initialised block on six tokens.</p>}
        />
        <ClientOnly minHeight={820}>
          <TransformerBlockDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A transformer block applies attention and then a small two-layer network to each position, each wrapped in a residual connection and a layer normalisation, so x ← x +
          Attention(LN(x)) and x ← x + MLP(LN(x)), the arrangement whose gradients behave well, as explained in{' '}
          <Link href="/machine-learning/backpropagation" className={LINK}>
            Backpropagation
          </Link>
          . A language model stacks dozens of blocks between an embedding table at the bottom and a softmax over the vocabulary at the top, with causal masking so that each
          position sees only the past. Attention compares every position with every other, so its cost grows with the square of the context length, which is why long contexts are
          expensive.
        </p>
        <DeepDive title="What do trained heads do?" accentColor="emerald">
          <p>
            Interpretability research has found heads with recognisable jobs. &ldquo;Induction heads&rdquo; (Catherine Olsson, Nelson Elhage and colleagues at Anthropic, 2022) look
            for an earlier occurrence of the current token and copy whatever followed it, a mechanism for continuing patterns seen earlier in the context. Other heads attend to the
            previous token, to matching brackets, or to syntactic relations like the subject of a verb. Most heads in a large model do not have a single tidy description, and
            explaining what large models compute remains an open research problem.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Attention is a differentiable lookup: softmax(QKᵀ/√d)V blends values by how well their keys match each query.</li>
          <li>The 1/√d keeps scores of unit variance, so the softmax neither saturates nor flattens as d grows.</li>
          <li>Self-attention is permutation equivariant; order must be supplied by positional encodings or biases.</li>
          <li>Sinusoidal encodings make a shift of k positions a fixed rotation, so similarity depends only on the offset.</li>
          <li>A transformer stacks attention and MLP blocks with residual connections; GPT-2 small has 124,439,808 parameters.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the matrix products and rotations,{' '}
          <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the parallel hardware attention is designed to use, and{' '}
          <ModuleLink href="/how-language-models-work/paying-attention">Paying Attention</ModuleLink> for the heads of a trained model.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
