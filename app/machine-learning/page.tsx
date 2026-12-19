import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { MachineLearningIcon } from '@/components/shared/ModuleIcons';
import { MACHINE_LEARNING_PAGES } from '@/lib/machine-learning-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Machine Learning | MathAtlas',
  description:
    'How does a machine learn from examples? Train models live in the browser: least squares, gradient descent, logistic regression, overfitting and double descent, nearest neighbours, decision trees and random forests, kernels and SVMs, PCA on handwritten digits, neural networks, backpropagation, convolutional networks, word embeddings, attention, transformers, BPE tokenisers and character-level language models.',
  keywords: [
    'machine learning',
    'neural networks',
    'gradient descent',
    'loss function',
    'Adam optimiser',
    'linear regression',
    'logistic regression',
    'cross-entropy',
    'calibration',
    'overfitting',
    'bias–variance tradeoff',
    'cross-validation',
    'double descent',
    'k-nearest neighbours',
    'decision tree',
    'random forest',
    'kernel trick',
    'support vector machine',
    'principal component analysis',
    'universal approximation',
    'backpropagation',
    'automatic differentiation',
    'vanishing gradients',
    'convolutional neural network',
    'translation equivariance',
    'word embeddings',
    'word2vec',
    'attention',
    'transformer',
    'tokenisation',
    'byte-pair encoding',
    'language model',
    'temperature sampling',
    'scaling laws',
    'Chinchilla',
    'KL divergence',
    't-SNE',
    'Isomap',
    'manifold hypothesis',
  ],
  ...moduleShareMetadata('machine-learning'),
};

export default function MachineLearningOverview() {
  return (
    <ModuleOverviewLayout
      name="Machine Learning"
      route="/machine-learning"
      accentColor="emerald"
      icon={<MachineLearningIcon size={64} />}
      pages={MACHINE_LEARNING_PAGES}
    >
      <p className="text-lg text-foreground/80">
        How does a machine learn from examples, and what is actually going on inside a neural network or a language model? Here, learning means one thing: choose a model with
        adjustable numbers, measure how wrong it is with a loss, and adjust the numbers to make the loss smaller. Everything else follows from that, and you can watch all of it
        happen in <strong>{demoCount(getModule('machine-learning'))} interactive demonstrations</strong> where small models train live in your browser: lines and curves, classifiers
        on points you place, trees and kernel machines, a neural network bending its decision regions around a spiral, a convolutional network learning to read handwritten
        digits, word vectors forming from text, and a character-level language model trained on Alice in Wonderland. Along the way: why models overfit, why more parameters can
        help anyway, what backpropagation really computes, and how a transformer turns text into a prediction of what comes next.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for projections, eigenvectors and the SVD,{' '}
        <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for the chain rule that backpropagation organises,{' '}
        <ModuleLink href="/optimization">Optimization</ModuleLink> for gradient methods and convexity, <ModuleLink href="/probability">Probability</ModuleLink> and{' '}
        <ModuleLink href="/statistics">Statistics</ModuleLink> for the likelihoods, priors and sampling behind every model,{' '}
        <ModuleLink href="/information-theory">Information Theory</ModuleLink> for entropy and the cost of being wrong,{' '}
        <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> for agents that learn from reward rather than labelled examples, and{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the floating-point arithmetic all of this runs on.
      </p>
    </ModuleOverviewLayout>
  );
}
