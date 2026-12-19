import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { KnnDemo } from '@/components/MachineLearning/NeighboursTrees/KnnDemo';
import { DecisionTreeDemo } from '@/components/MachineLearning/NeighboursTrees/DecisionTreeDemo';
import { RandomForestDemo } from '@/components/MachineLearning/NeighboursTrees/RandomForestDemo';

export const metadata: Metadata = {
  title: 'Nearest Neighbours and Trees | Machine Learning | MathAtlas',
  description:
    'Classifiers with no gradients: k nearest neighbours and the Cover–Hart bound, decision trees grown on Gini impurity, and random forests with out-of-bag error, all computed live.',
};

const LINK = 'text-module hover:underline';

export default function NearestNeighboursAndTreesPage() {
  return (
    <MachineLearningPageLayout slug="nearest-neighbours-and-trees">
      <PageHeader title="Nearest Neighbours and Trees" theme="emerald">
        <p>
          Not every learner has weights and a loss to descend. Two of the simplest ideas in machine learning answer a new case by looking it up: find the most similar examples and copy
          their answer, or ask a short series of yes-or-no questions about it. Both are still in daily use, and ensembles of trees are often among the strongest models for a
          spreadsheet of data.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Ask the Neighbours"
          theme="emerald"
          description={<p>Move the yellow query point and change k. The chart scores every k three ways, and only one of them needs data the model has not seen.</p>}
        />
        <ClientOnly minHeight={900}>
          <KnnDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The k-nearest-neighbour rule, introduced by Evelyn Fix and Joseph Hodges in a 1951 report for the US Air Force, does no training at all: it keeps the data and, for each
          new point, takes a majority vote among the k closest training points. Small k follows every wrinkle of the data, noise included; large k averages it away along with
          the real structure. The choice of k is the same trade-off as the polynomial degree in{' '}
          <Link href="/machine-learning/overfitting-and-generalisation" className={LINK}>
            Overfitting and Generalisation
          </Link>
          , and leave-one-out cross-validation is cheap here because removing one point from a k-NN model costs nothing.
        </p>
        <TheoremProof
          kind="Theorem"
          name="Cover and Hart, 1967"
          accent="emerald"
          statement={
            <>
              For two classes, let R* be the Bayes error, the lowest error any classifier can reach. As the number of training points grows, the error R of the 1-nearest-neighbour
              rule tends to a limit with R* ≤ R ≤ 2R*(1 − R*).
            </>
          }
        >
          <p>
            Write η(x) for the probability that a point at x has label 1. With enough data the nearest neighbour of x lies arbitrarily close to x (under mild conditions on η), so its
            label is an independent draw with the same probability. The rule errs when the two labels differ, which happens with probability 2η(1 − η). The best possible error at x
            is r(x) = min(η, 1 − η), and 2η(1 − η) = 2r(1 − r). Averaging over x,
          </p>
          <Formula>R = E[2r(1 − r)] = 2R* − 2E[r²] ≤ 2R* − 2(R*)²,</Formula>
          <p>
            since E[r²] ≥ (E r)² = (R*)². For the lower bound, r ≤ ½ gives 2r(1 − r) ≥ r. So a rule with no parameters at all is, in the limit, at most twice as wrong as the best
            possible classifier.
          </p>
        </TheoremProof>
        <DeepDive title="Why neighbours fail in high dimensions" accentColor="emerald">
          <p>
            The theorem is about the limit of infinite data, and in many dimensions that limit is very far away. To capture 1% of points spread uniformly through a unit cube in d
            dimensions, a neighbourhood shaped like a smaller cube needs edge length 0.01<sup>1/d</sup>: 0.1 in two dimensions, but 0.63 in ten and 0.95 in a hundred. The
            &ldquo;nearest&rdquo; neighbours of a point are then not near at all, and distances between random points bunch up around the same value. This curse of dimensionality,
            Richard Bellman&apos;s phrase, is why k-NN works on raw pixels only when the data occupy far fewer dimensions than the pixel count, the idea behind{' '}
            <Link href="/machine-learning/manifold-hypothesis" className={LINK}>
              the manifold hypothesis
            </Link>
            , and why learned{' '}
            <Link href="/machine-learning/embeddings" className={LINK}>
              embeddings
            </Link>{' '}
            usually come first.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Twenty Questions"
          theme="emerald"
          description={<p>Grow the tree one level at a time and read the same tree in the plane, as rectangles, and below it, as questions.</p>}
        />
        <ClientOnly minHeight={1000}>
          <DecisionTreeDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A decision tree splits the data with one question at a time: is x below 0.31? At each node the CART algorithm of Leo Breiman, Jerome Friedman, Richard Olshen and Charles
          Stone (1984) tries every coordinate and every threshold and keeps the split that leaves the two halves purest. Purity is measured by the Gini impurity of the class
          proportions p<sub>k</sub> at a node,
        </p>
        <Formula>G = 1 − Σ p<sub>k</sub>²,</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          the chance that two points drawn at random from the node have different labels. It is 0 for a pure node and ½ for an even two-class mix. Trees are easy to read, need no
          scaling of the inputs and cope with mixed kinds of data, but a deep tree will keep splitting until each training point has a leaf to itself, and the greedy search can
          miss a good split that only pays off one level down, as the checkerboard shows.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Forest Votes"
          theme="emerald"
          description={<p>Each tree is deliberately overfitted and slightly random. Add trees and watch the test error and its free estimate, the out-of-bag error.</p>}
        />
        <ClientOnly minHeight={900}>
          <RandomForestDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Breiman&apos;s bagging (1996) trains each tree on a bootstrap sample, n points drawn with replacement from the n training points, and averages their votes; random forests
          (Breiman, 2001, building on Tin Kam Ho&apos;s random decision forests of 1995) also restrict each split to a random subset of the features. Averaging B identically
          distributed predictions with variance σ² and pairwise correlation ρ gives variance
        </p>
        <Formula>ρσ² + (1 − ρ)σ²/B,</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          so more trees remove the second term but never the first: the randomness is there to keep ρ small. A bootstrap sample misses each point with probability (1 − 1/n)
          <sup>n</sup> → 1/e ≈ 37%, so every point has a few dozen trees that never saw it, and their vote gives an honest error estimate without setting aside any data.
        </p>
        <DeepDive title="Boosting, and trees on tabular data" accentColor="emerald">
          <p>
            Boosting builds trees one after another instead of independently, each fitted to what the ensemble so far gets wrong: Jerome Friedman&apos;s gradient boosting (2001)
            fits each new tree to the negative gradient of the loss, which is gradient descent in the space of functions. Implementations such as XGBoost (Tianqi Chen and Carlos
            Guestrin, 2016) became the standard tool for data that arrive as rows and columns. A 2022 benchmark by Léo Grinsztajn, Edouard Oyallon and Gaël Varoquaux found that
            tree ensembles still beat deep networks on typical medium-sized tables; networks win where the inputs have structure that{' '}
            <Link href="/machine-learning/convolutions-equivariance" className={LINK}>
              convolutions
            </Link>{' '}
            or{' '}
            <Link href="/machine-learning/attention-and-transformers" className={LINK}>
              attention
            </Link>{' '}
            can exploit.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>k-NN stores the data and votes among the k closest points; k trades following the data against smoothing it.</li>
          <li>With unlimited data, 1-NN is at most twice as wrong as the best possible classifier (Cover and Hart).</li>
          <li>Decision trees ask one threshold question at a time, chosen greedily to reduce Gini impurity; deep trees memorise.</li>
          <li>Random forests average many decorrelated, overfitted trees; out-of-bag error estimates test error for free.</li>
          <li>Training error is no guide to any of these choices: leave-one-out, held-out and out-of-bag error are.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/statistics">Statistics</ModuleLink> for the bootstrap, and <ModuleLink href="/probability">Probability</ModuleLink> for the variance of an
          average.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
