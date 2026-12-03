import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WeatherChain } from '@/components/LinearAlgebra/PageRank/WeatherChain';
import { RankTheAtlas } from '@/components/LinearAlgebra/PageRank/RankTheAtlas';
import { WhatSetsTheSpeed } from '@/components/LinearAlgebra/PageRank/WhatSetsTheSpeed';
import { ATLAS_EDGES, getAtlasNodes } from '@/lib/atlas-graph';

export const metadata: Metadata = {
  title: 'Markov Chains and PageRank | Linear Algebra | MathAtlas',
  description:
    'Multiply by a stochastic matrix again and again and the probabilities settle on a steady state, the eigenvector for eigenvalue 1. Pour weather between three tanks, rank the modules of this atlas by their links with PageRank, and see how the second eigenvalue sets the speed.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function MarkovAndPageRankPage() {
  const modules = getAtlasNodes().map((m) => ({ id: m.id, title: m.title }));
  const links = ATLAS_EDGES.map((e) => ({ source: e.source, target: e.target }));

  return (
    <LinearAlgebraPageLayout slug="markov-and-pagerank">
      <PageHeader title="Markov Chains and PageRank" theme="indigo">
        <p>
          A Markov chain moves probability around with a matrix: today’s chances of sun, cloud and rain, multiplied by the matrix, give tomorrow’s. Multiply again
          and again and the chances settle on a steady state, which is an eigenvector with eigenvalue 1. Google’s PageRank is the same idea applied to the links
          of the web; here it ranks the modules of this atlas by their links to one another.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Weather that Remembers One Day"
          theme="indigo"
          description={
            <p>
              Press Play to pour the probability from tank to tank, one day per step, and pick a different starting day: it settles in the same place every time.
              Then move the sliders, try Strict rotation, and switch to One day at a time.
            </p>
          }
        />
        <WeatherChain />
        <DeepDive title="Stochastic matrices, and why λ = 1 is always there" accentColor="indigo">
          <p>
            <strong>The set-up.</strong> A Markov chain on n states is a matrix M with non-negative entries whose columns each add up to 1 (column-stochastic):
            M<sub>ij</sub> is the probability of moving to state i from state j. If p lists today’s probabilities, then tomorrow’s are Mp, since the chance of
            being in state i tomorrow is the sum over j of (chance of j today) × (chance of moving from j to i). The entries of Mp still add up to 1, so the
            chain only moves probability around; it never makes or loses any. The chain “remembers one day”: tomorrow depends on today and not on how today was
            reached.
          </p>
          <p>
            <strong>Why 1 is an eigenvalue.</strong> The rows of Mᵀ add up to 1, so Mᵀ times the all-ones vector is the all-ones vector: 1 is an eigenvalue of
            Mᵀ. A matrix and its transpose have the same characteristic polynomial, so 1 is an eigenvalue of M too, and an eigenvector π with Mπ = π, scaled
            so its entries add up to 1, is a steady state. No eigenvalue is bigger than 1 in size, because multiplying by M never increases the sum of the absolute
            values of a vector’s entries. The demo finds π exactly by solving (M − I)π = 0 with one of the equations (which is redundant, since the rows of M − I
            add up to zero) replaced by π<sub>1</sub> + π<sub>2</sub> + π<sub>3</sub> = 1.
          </p>
          <p>
            <strong>How fast it settles.</strong> If M has eigenvectors π, v<sub>2</sub>, v<sub>3</sub>, write the start as
            p<sub>0</sub> = π + c<sub>2</sub>v<sub>2</sub> + c<sub>3</sub>v<sub>3</sub>. Then after k days
            p<sub>k</sub> = π + c<sub>2</sub>λ<sub>2</sub><sup>k</sup>v<sub>2</sub> + c<sub>3</sub>λ<sub>3</sub><sup>k</sup>v<sub>3</sub>, and the distance to π shrinks like |λ<sub>2</sub>|<sup>k</sup>, where λ<sub>2</sub> is the next-largest eigenvalue in
            size. This is repeated multiplication, the same as in{' '}
            <Link href="/linear-algebra/eigenvectors" className={LINK}>
              Eigenvectors
            </Link>
            , with the eigenvalue 1 as the one that survives.
          </p>
          <p>
            <strong>History.</strong> Andrey Markov introduced these chains in 1906, partly to show that the law of large numbers does not need independent
            events: in a chain each step depends on the last, yet the fraction of time spent in each state still settles down, as the One day at a time view
            shows. In 1913 he analysed the sequence of vowels and consonants in the first 20,000 letters of Pushkin’s Eugene Onegin as a two-state chain. See also{' '}
            <Link href="/probability" className={LINK}>
              Probability
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Rank the Atlas"
          theme="indigo"
          description={
            <p>
              Press Play to run power iteration from equal shares and watch the ranking form. Slide the damping from 0 to 0.99, tap a module to see its links, and
              set the random surfer loose.
            </p>
          }
        />
        <RankTheAtlas modules={modules} links={links} />
        <DeepDive title="PageRank: a random surfer and a sparse matrix" accentColor="indigo">
          <p>
            <strong>The random surfer.</strong> Imagine someone clicking through the web at random. On each page, with probability d they click one of the
            page’s links, chosen at random, and otherwise they get bored and jump to any page at all. A page with no links out (a dangling page) always jumps. The
            PageRank of a page is the fraction of time the surfer spends there in the long run: a page ranks highly if highly ranked pages link to it, and a link
            from a page with few links counts for more than one from a page with many.
          </p>
          <p>
            <strong>The matrix.</strong> Let S be the link matrix, with S<sub>ij</sub> = 1/(number of links out of j) when j links to i, and each dangling column
            replaced by 1/n. The surfer’s chain is the Google matrix G = dS + (1 − d)/n · J, where J is the all-ones matrix, and PageRank is its steady state.
            Sergey Brin and Lawrence Page described it in their 1998 paper “The Anatomy of a Large-Scale Hypertextual Web Search Engine”, which suggested d =
            0.85. They wrote the formula so that the scores add up to the number of pages rather than to 1; the ranking is the same.
          </p>
          <p>
            <strong>Why power iteration.</strong> The web graph has billions of pages, so G could never be written down: it has no zero entries at all. But Gp is
            cheap without it. Sp needs one pass over the links, since each page has only a handful; Jp is every entry equal to the sum of p, which is 1; and the
            dangling pages add one shared constant. So each step of power iteration costs about as much as reading the list of links once, and since each step
            shrinks the error by at least the factor d, about 142 steps reach 10<sup>−10</sup> at d = 0.85, however large the web.
          </p>
          <p>
            <strong>This atlas.</strong> The demo’s graph is the See also links between this site’s modules, the same links drawn on the atlas map. It has no
            dangling modules, and the ranking it gives is a measure of how central each module is to the others, by the site’s own cross-references. See also{' '}
            <Link href="/graph-theory" className={LINK}>
              Graph Theory
            </Link>{' '}
            and its{' '}
            <Link href="/graph-theory/random-networks" className={LINK}>
              random networks
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Sets the Speed"
          theme="indigo"
          description={
            <p>
              Compare each error line with its dashed prediction, then switch graphs: the cycle never settles without damping, and the damping slider pulls every
              eigenvalue except 1 inside the circle of radius d.
            </p>
          }
        />
        <WhatSetsTheSpeed />
        <DeepDive title="Perron–Frobenius, and the two ways convergence fails" accentColor="indigo">
          <p>
            <strong>Perron’s theorem (1907).</strong> Oskar Perron proved that a matrix with all entries positive has a largest eigenvalue that is real,
            positive and simple, with an eigenvector whose entries are all positive, and every other eigenvalue is strictly smaller in size. For a stochastic
            matrix with positive entries that eigenvalue is 1: the steady state is unique, every page gets a positive share, and from any start the chain
            converges to it.
          </p>
          <p>
            <strong>Frobenius’s extension (1912).</strong> Georg Frobenius extended this to non-negative matrices that are irreducible, meaning every state can
            reach every other. The steady state is still unique and positive, but other eigenvalues may now lie on the unit circle: a chain with period p (like the
            cycle, which returns to each page every 5 steps) has all p-th roots of unity as eigenvalues, and the probability goes round for ever. So convergence
            can fail in two ways. A reducible chain has traps or separate parts: the probability drains into them, and with two separate closed parts there are many
            steady states. A periodic chain has eigenvalues on the unit circle and never settles.
          </p>
          <p>
            <strong>Damping fixes both.</strong> Every entry of G is at least (1 − d)/n, so Perron’s theorem applies. More precisely, for any vector x whose entries
            add up to zero (the difference between two distributions), Jx = 0, so Gx = dSx and the sum of absolute values shrinks by at least the factor d. Every
            eigenvalue other than 1 therefore has size at most d. In fact the eigenvalues of G are exactly 1, dλ<sub>2</sub>, …, dλ<sub>n</sub>, where λ
            <sub>2</sub>, …, λ<sub>n</sub> are the other eigenvalues of S: the demo’s complex plane shows each hollow dot pulled in towards 0 by the factor d.
            The bound |λ<sub>2</sub>| ≤ d for the Google matrix was published by Taher Haveliwala and Sepandar Kamvar in 2003.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>A Markov chain multiplies today’s probabilities by a matrix whose columns add up to 1 to get tomorrow’s.</li>
          <li>A steady state is an eigenvector with eigenvalue 1, and repeated multiplication finds it: this is power iteration.</li>
          <li>PageRank is the steady state of a random surfer who follows links with probability d and otherwise jumps anywhere.</li>
          <li>The error shrinks like |λ₂|ᵏ; damping makes every |λ| other than 1 at most d, which rules out traps and cycles.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
