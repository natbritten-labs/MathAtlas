import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SkipGramDemo } from '@/components/MachineLearning/Embeddings/SkipGramDemo';
import { CountingDemo } from '@/components/MachineLearning/Embeddings/CountingDemo';
import { AnalogyDemo } from '@/components/MachineLearning/Embeddings/AnalogyDemo';

export const metadata: Metadata = {
  title: 'Embeddings | Machine Learning | MathAtlas',
  description:
    'Words as vectors: skip-gram with negative sampling trained live, the same structure found by counting and PMI, and an honest look at king − man + woman.',
};

const LINK = 'text-module hover:underline';

export default function EmbeddingsPage() {
  return (
    <MachineLearningPageLayout slug="embeddings">
      <PageHeader title="Embeddings" theme="emerald">
        <p>
          Networks work with numbers, and words are not numbers. Giving each word an arbitrary index tells the network nothing; giving it a list of a few hundred numbers chosen
          so that related words get similar lists tells it a great deal. Those lists are embeddings, and they are learned from nothing more than which words appear near which.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Learning Vectors From Context"
          theme="emerald"
          description={<p>Skip-gram training on a small constructed corpus, live. Watch the kinds of word sort themselves out.</p>}
        />
        <ClientOnly minHeight={980}>
          <SkipGramDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The distributional hypothesis, stated by Zellig Harris in 1954 and summed up by J. R. Firth in 1957 as &ldquo;you shall know a word by the company it keeps&rdquo;, says
          that words used in similar contexts have similar meanings. The skip-gram model of Tomas Mikolov and colleagues (2013) turns this into a training task: give every word w
          two vectors, v<sub>w</sub> as a centre word and u<sub>c</sub> as a context word, and for each word pair actually seen within a small window, raise σ(v<sub>w</sub>·u
          <sub>c</sub>), while lowering it for k randomly drawn &ldquo;negative&rdquo; words. This is{' '}
          <Link href="/machine-learning/classification" className={LINK}>
            logistic regression
          </Link>{' '}
          with the features themselves being learned. The corpus here is constructed, with sentences generated from a small grammar, so that the structure the vectors find is
          known in advance; the published word2vec vectors were trained on about 100 billion words of news text.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Counting Gets There Too"
          theme="emerald"
          description={<p>Each word&apos;s row of co-occurrence counts is already a vector. Compare raw counts with pointwise mutual information.</p>}
        />
        <ClientOnly minHeight={820}>
          <CountingDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Pointwise mutual information compares how often two words actually co-occur with how often they would by chance,
        </p>
        <Formula>
          PMI(w, c) = log [ P(w, c) / (P(w) P(c)) ],
        </Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          and PPMI clips negative values to zero. Compressing the PPMI matrix to a few dimensions, by its eigenvectors here or by the singular value decomposition in latent
          semantic analysis (Scott Deerwester and colleagues, 1990), gives embeddings very like skip-gram&apos;s. That is no coincidence.
        </p>
        <TheoremProof
          kind="Theorem"
          name="Levy and Goldberg, 2014"
          accent="emerald"
          statement={
            <>
              If the vectors are unconstrained (enough dimensions), skip-gram with k negative samples drawn by frequency is minimised when v<sub>w</sub>·u<sub>c</sub> = PMI(w, c) −
              log k for every pair that occurs.
            </>
          }
        >
          <p>
            Write x = v<sub>w</sub>·u<sub>c</sub>, #(w, c) for the number of times the pair occurs, and D for the total number of pairs. The pair is a positive example #(w, c)
            times, and a negative example about k·#(w)#(c)/D times in expectation. Its share of the loss is
          </p>
          <Formula>−#(w, c) log σ(x) − k #(w)#(c)/D · log σ(−x).</Formula>
          <p>
            Since d/dx log σ(x) = σ(−x) and d/dx log σ(−x) = −σ(x), the derivative is zero when #(w, c)σ(−x) = k#(w)#(c)/D · σ(x), that is, when e<sup>x</sup> = #(w, c)D /
            (k#(w)#(c)). Taking logarithms gives x = PMI(w, c) − log k.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="King − Man + Woman"
          theme="emerald"
          description={<p>The famous analogy, computed on the PPMI vectors. Then switch off the rule that benchmark code quietly applies.</p>}
        />
        <ClientOnly minHeight={760}>
          <AnalogyDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Mikolov and colleagues reported in 2013 that vector arithmetic answers analogies: the word nearest v<sub>king</sub> − v<sub>man</sub> + v<sub>woman</sub> is
          &ldquo;queen&rdquo;. The result is real, but standard evaluation code excludes the three input words from the answers, and without that rule the nearest word is often
          one of the inputs themselves. Malvina Nissim, Rik van Noord and Rob van der Goot (2020) showed that several widely reported analogies, including ones read as
          evidence of social bias in the vectors, depended on this exclusion. Biases learned from text are well documented by other measures (Tolga Bolukbasi and colleagues,
          2016; Aylin Caliskan, Joanna Bryson and Arvind Narayanan, 2017), so the lesson is about method: report what the arithmetic actually lands on.
        </p>
        <DeepDive title="From word vectors to contextual embeddings" accentColor="emerald">
          <p>
            A word2vec vector is the same for &ldquo;bank&rdquo; in &ldquo;river bank&rdquo; and in &ldquo;bank loan&rdquo;. Modern language models start from a learned
            embedding table of exactly this kind, one vector per token, and then their{' '}
            <Link href="/machine-learning/attention-and-transformers" className={LINK}>
              attention layers
            </Link>{' '}
            rewrite each vector using its neighbours, so the representation of a word depends on its sentence. Embedding models built this way map whole passages to single
            vectors, and nearest-neighbour search over those vectors is how many search and retrieval systems find relevant documents.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>An embedding is a learned vector per word (or token), with similar words getting similar vectors.</li>
          <li>Skip-gram learns them by predicting which words appear near which, using negative sampling.</li>
          <li>Counting co-occurrences and reweighting by PMI finds the same structure; skip-gram implicitly factorises shifted PMI.</li>
          <li>Vector arithmetic captures some relations, but analogy benchmarks exclude the inputs, which flatters the results.</li>
          <li>Modern models start from an embedding table and make each vector depend on its context.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for low-rank factorisation, and <ModuleLink href="/information-theory">Information Theory</ModuleLink>{' '}
          for mutual information.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
