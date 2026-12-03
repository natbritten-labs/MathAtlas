import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ComputationGraphDemo } from '@/components/MachineLearning/Backpropagation/ComputationGraphDemo';
import { ChainRuleVisualizer } from '@/components/MachineLearning/Backpropagation/ChainRuleVisualizer';
import { TinyNetTraining } from '@/components/MachineLearning/Backpropagation/TinyNetTraining';

export const metadata: Metadata = {
  title: 'Backpropagation is the Chain Rule | Machine Learning | MathAtlas',
  description:
    'Reverse-mode automatic differentiation on a computational DAG. Watch gradients flow backward, then train a tiny neural network from scratch.',
};

export default function BackpropagationPage() {
  return (
    <MachineLearningPageLayout slug="backpropagation">
      <PageHeader title="Backpropagation is the Chain Rule" theme="cyan">
        <p>
          Training a network takes millions of derivatives. Backpropagation gets them all in
          two passes through the network, and the only math it uses is the chain rule.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Computation Graph & Reverse Pass"
          description="Adjust the inputs, then animate the backward pass. Each highlighted edge shows the local derivative being multiplied, and the orange grad badges collect the chain-rule product."
          theme="cyan"
        />
        <ComputationGraphDemo />
        <DeepDive title="Two passes through a graph" accentColor="emerald">
          <p>
            Every neural network is a long composition of differentiable
            operations: matrix multiplications, additions, and pointwise
            nonlinearities like sigmoid or tanh, stacked layer after layer.
            Training requires the gradient of the final loss with respect to
            every parameter — millions or billions of partial derivatives.
            Computing them naively, one parameter at a time, would be
            unaffordable. Backpropagation is the trick that makes it cheap.
          </p>
          <p>
            The trick is the chain rule applied to a computational graph. A
            deep network is a directed acyclic graph of operations: each node
            is one elementary computation, and the edges carry values forward.
            The chain rule says ∂(f∘g)/∂x = f&apos;(g(x)) &middot; g&apos;(x).
            Backpropagation extends this to the whole graph by traversing it
            backward, multiplying local Jacobians along every edge. The
            forward pass costs one graph traversal; the backward pass costs
            another. Two passes give you every gradient.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Computational DAG:</strong> a directed acyclic graph
              where each node is an elementary differentiable operation and
              edges carry intermediate values. Every neural network is one
              of these.
            </li>
            <li>
              <strong>Forward pass:</strong> evaluate every node in
              topological order. Each node stores its data value.
            </li>
            <li>
              <strong>Backward pass:</strong> seed the output node&apos;s
              gradient as 1. Walk the topological order in reverse. At each
              node, push (upstream grad &times; local derivative) onto every
              parent. After one reverse traversal, every node holds
              ∂L/∂(its value).
            </li>
            <li>
              <strong>Reverse-mode automatic differentiation:</strong> the
              algorithmic name for backpropagation. It costs roughly the
              same as a single forward pass, regardless of how many input
              parameters the network has. That asymmetric cost is why deep
              learning works at all.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="The Chain Rule Visualized"
          description="Slide x and watch the points on h, g, and f move together. The three derivatives below multiply to give the gradient backprop would compute."
          theme="cyan"
        />
        <ChainRuleVisualizer />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Chain rule:</strong> ∂(f∘g)/∂x = f&apos;(g(x)) &middot; g&apos;(x).
              For a chain f∘g∘h, the derivative df/dx is just the product
              f&apos;(g(h(x))) &middot; g&apos;(h(x)) &middot; h&apos;(x). For a graph,
              we sum products of edge derivatives over all paths from output
              to input — but we never have to enumerate those paths
              explicitly.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Training a Tiny Neural Network"
          description="Pick XOR or two moons and press Train. Each step is plain gradient descent, with backprop supplying the gradient; watch the decision boundary bend to fit."
          theme="cyan"
        />
        <TinyNetTraining />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Gradient descent — still:</strong> backprop just
              produces the gradient. The actual update θ ← θ − η &middot;
              ∂L/∂θ is exactly the rule from the Loss Landscapes lesson.
              Training a neural network is rolling a ball down a (very
              high-dimensional) loss surface.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>A neural network is a directed acyclic graph of differentiable operations.</li>
          <li>Backprop applies the chain rule to the whole graph by walking its edges in reverse.</li>
          <li>One forward and one backward traversal give every parameter&apos;s gradient.</li>
          <li>Reverse-mode autodiff costs about one forward pass, however many parameters there are.</li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
