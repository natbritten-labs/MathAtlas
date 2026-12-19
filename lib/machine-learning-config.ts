/**
 * Machine Learning Module Configuration
 *
 * How does a machine learn from examples, and what is going on inside a neural network or a
 * language model? Every model in the module trains live in the browser, on code in
 * lib/machine-learning/: least squares, gradient-based optimisers, logistic regression, k-NN,
 * trees and forests, kernel machines, PCA, a hand-written MLP and CNN, word embeddings,
 * attention, a BPE tokeniser and character-level language models.
 */
import type { LessonInfo } from './lesson-navigation';

export const MACHINE_LEARNING_PAGES: LessonInfo[] = [
  {
    slug: 'learning-from-examples',
    title: 'Learning from Examples',
    shortTitle: 'Learning',
    description:
      'Drag a line until it fits, then let gradient descent do it. Fit curves of any degree to noisy points and hold some back as a test, and watch how more data changes what can be learned',
    demoCount: 3,
  },
  {
    slug: 'loss-landscapes',
    title: 'Loss Landscapes and Gradient Descent',
    shortTitle: 'Loss Landscapes',
    description:
      'Roll downhill on a loss surface with a step size you choose, find the exact step at which descent blows up, race momentum and Adam along a narrow valley, and map which minimum each starting point falls into',
    demoCount: 3,
  },
  {
    slug: 'linear-regression',
    title: 'Linear Regression',
    shortTitle: 'Regression',
    description:
      'Least squares as a projection in the space of all data, the normal equations and gradient descent arriving at the same line, and what squared error does with an outlier',
    demoCount: 3,
  },
  {
    slug: 'classification',
    title: 'Classification',
    shortTitle: 'Classification',
    description:
      'Logistic regression trained live on points you place, why cross-entropy beats squared error for probabilities, and the difference between a classifier that is accurate and one that is calibrated',
    demoCount: 3,
  },
  {
    slug: 'overfitting-and-generalisation',
    title: 'Overfitting and Generalisation',
    shortTitle: 'Overfitting',
    description:
      'Training error against test error as a model grows, the bias–variance split measured by refitting, ridge penalties chosen by cross-validation, and double descent with random features',
    demoCount: 3,
  },
  {
    slug: 'nearest-neighbours-and-trees',
    title: 'Nearest Neighbours and Trees',
    shortTitle: 'Neighbours & Trees',
    description:
      'Classify by asking the neighbours, grow a decision tree one split at a time on points you place, and average many randomised trees into a random forest with its own built-in test',
    demoCount: 3,
  },
  {
    slug: 'kernels',
    title: 'Kernels and Support Vector Machines',
    shortTitle: 'Kernels',
    description:
      'Lift data into more dimensions until a flat cut separates it, compute the same inner products without ever lifting, and train a support vector machine whose margin rests on a few points',
    demoCount: 3,
  },
  {
    slug: 'pca',
    title: 'Principal Component Analysis',
    shortTitle: 'PCA',
    description:
      'Turn a direction until the spread along it is greatest and find the covariance eigenvector, then run PCA on real handwritten digits and rebuild them from a few components',
    demoCount: 3,
  },
  {
    slug: 'neural-networks',
    title: 'Neural Networks',
    shortTitle: 'Neural Networks',
    description:
      'One neuron draws one line. Many neurons add up to any curve. Train a small network on spirals and rings and watch its decision regions bend into shape',
    demoCount: 3,
  },
  {
    slug: 'backpropagation',
    title: 'Backpropagation',
    shortTitle: 'Backprop',
    description:
      'Step the chain rule backwards through a computation graph node by node, check every gradient against finite differences, and see why gradients vanish in deep sigmoid networks',
    demoCount: 3,
  },
  {
    slug: 'convolutions-equivariance',
    title: 'Convolutions and Equivariance',
    shortTitle: 'Convolutions',
    description:
      'Slide filters over handwritten digits, shift the input and watch the output shift with it, and train a tiny convolutional network that learns its own filters',
    demoCount: 3,
  },
  {
    slug: 'embeddings',
    title: 'Embeddings',
    shortTitle: 'Embeddings',
    description:
      'Train word vectors live from text, measure which words end up close, and test the famous king − man + woman analogy honestly, including when it fails',
    demoCount: 3,
  },
  {
    slug: 'attention-and-transformers',
    title: 'Attention and Transformers',
    shortTitle: 'Attention',
    description:
      'Attention as a soft lookup, a head built by hand that links pronouns to nouns, why attention needs to be told word order, and a transformer block with live numbers and real parameter counts',
    demoCount: 4,
  },
  {
    slug: 'language-models',
    title: 'Language Models',
    shortTitle: 'Language Models',
    description:
      'Build a BPE tokeniser on text you type, train n-gram and neural character models on Alice in Wonderland, sample with temperature, top-k and top-p, and compute what the scaling laws predict',
    demoCount: 4,
  },
  {
    slug: 'information-theory',
    title: 'Information Theory in Machine Learning',
    shortTitle: 'Information',
    description:
      'Entropy as average surprise, cross-entropy as entropy plus KL divergence, and why fitting in one direction of KL covers every mode while the other picks one',
    demoCount: 3,
  },
  {
    slug: 'manifold-hypothesis',
    title: 'The Manifold Hypothesis',
    shortTitle: 'Manifolds',
    description:
      'Unroll a Swiss roll with Isomap where PCA fails, run t-SNE on digits and see what its pictures do and do not show, and estimate how many dimensions data really has',
    demoCount: 3,
  },
];
